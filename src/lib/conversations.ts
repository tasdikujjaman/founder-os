import { supabase } from './supabase'

export async function createConversation(userId: string, firstMessage: string) {
  const title = firstMessage.slice(0, 50) + (firstMessage.length > 50 ? '...' : '')
  const { data, error } = await supabase
    .from('conversations')
    .insert({ title, user_id: userId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getConversations(userId: string) {
  const { data } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  return data || []
}

export async function getMessages(conversationId: string) {
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
  return data || []
}

export async function saveMessage(
  conversationId: string,
  role: string,
  content: string,
  intent?: string,
  memoriesUsed?: any[]
) {
  await supabase.from('messages').insert({
    conversation_id: conversationId,
    role,
    content,
    intent,
    memories_used: memoriesUsed || []
  })
  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId)
}