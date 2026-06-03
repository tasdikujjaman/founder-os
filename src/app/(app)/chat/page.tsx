'use client'
import { useRouter } from 'next/navigation'
import Chat from '@/components/chat'

export default function NewChatPage() {
  const router = useRouter()

  function handleConversationCreated(id: string) {
    router.replace(`/chat/${id}`)
  }

  return (
    <Chat key="new" conversationId={null} onConversationCreated={handleConversationCreated} />
  )
}
