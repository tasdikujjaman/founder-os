import { NextRequest, NextResponse } from 'next/server'
import { getMessages } from '@/lib/conversations'
import { supabase as admin } from '@/lib/supabase'
import { createClient } from '@/lib/supabase/server'

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const messages = await getMessages(id)
  return NextResponse.json({ messages })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { searchParams } = new URL(req.url)
  const deleteMemories = searchParams.get('deleteMemories') === 'true'

  await admin.from('messages').delete().eq('conversation_id', id)
  await admin.from('conversations').delete().eq('id', id)

  if (deleteMemories) {
    await admin.from('memories').delete().eq('user_id', user.id)
  }

  return NextResponse.json({ success: true })
}