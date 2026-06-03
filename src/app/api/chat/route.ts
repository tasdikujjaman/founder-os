import { NextRequest, NextResponse } from 'next/server'
import { retrieveMemories, storeMemory, detectConflict } from '@/lib/memory-engine'
import { qwen } from '@/lib/qwen'
import { createConversation, saveMessage } from '@/lib/conversations'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { message, conversationId } = await req.json()

    // Create conversation if new
    let convId = conversationId
    if (!convId) {
      const conv = await createConversation(user.id, message)
      convId = conv.id
    }

    // Save user message
    await saveMessage(convId, 'user', message)

    // Proactive contradiction check — retrieve top 3 similar memories and check for contradiction
    let contradictionWarning = ''
    try {
      const contradictionMemories = await retrieveMemories(message, 3, user.id)
      if (contradictionMemories.length > 0) {
        const contradictionCheck = await qwen.chat.completions.create({
          model: 'qwen-plus',
          messages: [
            {
              role: 'system',
              content: `You detect if a user message contradicts their past decisions. Reply only with JSON: {"contradiction": boolean, "memory_content": string | null, "reason": string | null}
- "contradiction": true if the message is heading toward a decision that directly contradicts a stored memory
- "memory_content": the exact content of the contradicted memory (null if no contradiction)
- "reason": a brief explanation of the contradiction (null if no contradiction)`
            },
            {
              role: 'user',
              content: `User message: "${message}"\n\nStored memories:\n${contradictionMemories.map((m: any) => `- ${m.content}`).join('\n')}`
            }
          ]
        })
        const parsed = JSON.parse(contradictionCheck.choices[0].message.content || '{}')
        if (parsed.contradiction) {
          contradictionWarning = `Before I answer — you previously decided "${parsed.memory_content || ''}". Keep that in mind.`
        }
      }
    } catch {
      // proactive check failed silently — don't block the response
    }

    // Classify intent
    let intent = 'question'
    let tags: string[] = []
    try {
      const classifyResponse = await qwen.chat.completions.create({
        model: 'qwen-plus',
        messages: [
          {
            role: 'system',
            content: 'Classify this founder message. Reply only with JSON: {"intent": "remember" | "question" | "thought", "tags": string[]}\n- "remember": ONLY explicit firm decisions or lessons ("we decided", "we are going to", "we learned that", "we chose")\n- "thought": vague uncertain statements ("maybe", "I think we should", "what if we")\n- "question": everything else including greetings, analysis requests, casual conversation'
          },
          { role: 'user', content: message }
        ]
      })
      const parsed = JSON.parse(classifyResponse.choices[0].message.content || '{}')
      intent = parsed.intent || 'question'
      tags = parsed.tags || []
    } catch {
      // classification failed — default to question
    }

    let response = ''
    let memoriesUsed: any[] = []

    if (intent === 'remember') {
      try {
        const conflict = await detectConflict(message, user.id)
        if (conflict?.conflict) {
          const conflictResponse = contradictionWarning
            ? `${contradictionWarning}\n\nThis contradicts something you decided before: ${conflict.reason}. Want to overwrite it?`
            : `This contradicts something you decided before: ${conflict.reason}. Want to overwrite it?`
          await saveMessage(convId, 'assistant', conflictResponse, 'conflict', [])
          return NextResponse.json({
            response: conflictResponse,
            intent: 'conflict',
            conversationId: convId
          })
        }
      } catch {
        // conflict detection failed — proceed without it
      }

      try {
        await storeMemory(message, tags, user.id)
      } catch {
        // memory storage failed — continue
      }

      try {
        const reactionResponse = await qwen.chat.completions.create({
          model: 'qwen-plus',
          messages: [
            {
              role: 'system',
              content: 'You are a blunt, experienced co-founder reviewing decisions. Respond like a smart friend texting back - short, direct, conversational. No dashes, no bullet points, no headers. Just 2-3 sentences of honest reaction. Call out risks plainly. Ask one follow-up if it matters.'
            },
            { role: 'user', content: message }
          ]
        })
        response = reactionResponse.choices[0].message.content || ''
      } catch {
        response = ''
      }

      const finalReaction = contradictionWarning ? `${contradictionWarning}\n\n${response}` : response
      await saveMessage(convId, 'assistant', finalReaction, 'remember', [])
      return NextResponse.json({
        response: finalReaction,
        intent: 'remember',
        conversationId: convId
      })
    } else {
      try {
        const memories = await retrieveMemories(message, 5, user.id)
        memoriesUsed = memories || []

        const memoryContext = memoriesUsed.length
          ? `Past decisions and context:\n${memoriesUsed.map((m: any) => `- ${m.content} [importance: ${m.importance_score?.toFixed(1)}, recalled ${m.access_count}x]`).join('\n')}`
          : 'No relevant past decisions found.'

        const chatResponse = await qwen.chat.completions.create({
          model: 'qwen-plus',
          messages: [
            {
              role: 'system',
              content: `You are a blunt co-founder with perfect memory. Talk like a smart friend - short sentences, no bullet points, no dashes, no bold text, no checkmarks. Just plain conversational prose. 2-4 sentences max unless they ask for detail. When using a past memory, mention which decision you are drawing from and why it matters. Call out contradictions plainly. Never flatter.

${memoryContext}`
            },
            { role: 'user', content: message }
          ]
        })
        response = chatResponse.choices[0].message.content || ''
      } catch {
        response = 'Sorry, I hit an issue processing that. Could you try again?'
      }

      if (contradictionWarning) {
        response = `${contradictionWarning}\n\n${response}`
      }
    }

    await saveMessage(convId, 'assistant', response, intent, memoriesUsed)

    return NextResponse.json({ response, intent, memoriesUsed, conversationId: convId })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Internal server error' }, { status: 500 })
  }
}
