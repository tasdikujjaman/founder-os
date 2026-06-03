import { NextResponse } from 'next/server'
import { getConversations } from '@/lib/conversations'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const conversations = await getConversations(user.id)
  return NextResponse.json({ conversations })
}