import { supabase } from './supabase'
import { getEmbedding } from './qwen'

// Store a new memory
export async function storeMemory(content: string, tags: string[] = [], userId?: string) {
  const { data: existing } = await supabase
    .from('memories')
    .select('id')
    .eq('content', content)
    .single()

  if (existing) return existing

  const embedding = await getEmbedding(content)
  const record: Record<string, unknown> = { content, tags, embedding, importance_score: 5.0 }
  if (userId) record.user_id = userId
  const { data, error } = await supabase
    .from('memories')
    .insert(record)
    .select()
    .single()

  if (error) throw error
  return data
}

// Search memories by semantic similarity + importance
export async function retrieveMemories(query: string, limit = 5, userId?: string) {
  const embedding = await getEmbedding(query)

  const rpcParams: { query_embedding: number[]; match_count: number; p_user_id?: string } = {
    query_embedding: embedding,
    match_count: limit * 3,
  }
  if (userId) rpcParams.p_user_id = userId

  const { data, error } = await supabase.rpc('search_memories', rpcParams)

  if (error) throw error

  let results = (data || []).slice(0, limit)
  
  // Bump access count + last_accessed for retrieved memories
  if (results.length) {
    await supabase.rpc('promote_memories', {
      memory_ids: results.map((m: any) => m.id)
    })
  }

  return results
}

// Check if new memory conflicts with existing ones
export async function detectConflict(content: string, userId?: string) {
  const embedding = await getEmbedding(content)

  const rpcParams: { query_embedding: number[]; match_count: number; p_user_id?: string } = {
    query_embedding: embedding,
    match_count: 3,
  }
  if (userId) rpcParams.p_user_id = userId

  const { data } = await supabase.rpc('search_memories', rpcParams)

  let results = data || []

  if (!results.length) return null

  // Ask Qwen if there's a contradiction
  const { qwen } = await import('./qwen')
  const response = await qwen.chat.completions.create({
    model: 'qwen-plus',
    messages: [
      {
        role: 'system',
        content: 'You detect contradictions. Reply only with JSON: {"conflict": true/false, "reason": "..."}'
      },
      {
        role: 'user',
        content: `New memory: "${content}"\n\nExisting memories:\n${results.map((m: any) => m.content).join('\n')}`
      }
    ]
  })

  try {
    return JSON.parse(response.choices[0].message.content || '{}')
  } catch {
    return null
  }
}

// Decay: run periodically to reduce importance of unused memories
export async function decayMemories() {
  await supabase.rpc('decay_memories')
}