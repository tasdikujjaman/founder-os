'use client'
import { useParams } from 'next/navigation'
import Chat from '@/components/chat'

export default function ExistingChatPage() {
  const params = useParams()
  const id = params.id as string

  return <Chat key={id} conversationId={id} />
}
