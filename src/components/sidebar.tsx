'use client'
import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Plus, Trash2, ChevronUp, Brain, Settings, LogOut, User, MessageSquare, AlertTriangle } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'

interface Conversation {
  id: string
  title: string
  updated_at: string
}

export default function Sidebar() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [userEmail, setUserEmail] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<{ id: string; show: boolean }>({ id: '', show: false })
  const [mounted, setMounted] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => { setMounted(true) }, [])

  const match = pathname.match(/^\/chat\/(.+)$/)
  const activeId = match ? match[1] : null

  function fetchConversations() {
    fetch('/api/conversations')
      .then(r => r.json())
      .then(d => setConversations(d.conversations || []))
      .catch(() => {})
  }

  useEffect(() => {
    fetchConversations()
  }, [pathname])

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setUserEmail(data.user.email)
    })
  }, [])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handleDeleteClick(e: React.MouseEvent, id: string) {
    e.stopPropagation()
    setDeleteDialog({ id, show: true })
  }

  async function confirmDelete(deleteMemories: boolean) {
    const { id } = deleteDialog
    setDeleteDialog({ id: '', show: false })
    try {
      const res = await fetch(`/api/conversations/${id}?deleteMemories=${deleteMemories}`, { method: 'DELETE' })
      if (!res.ok) return
      setConversations(prev => prev.filter(c => c.id !== id))
      if (activeId === id) router.push('/chat')
    } catch {}
  }

  async function handleLogout() {
    setMenuOpen(false)
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <div className="w-60 bg-zinc-900 border-r border-zinc-800 flex flex-col h-screen shrink-0">
      <div className="p-4 border-b border-zinc-800">
        <p className="text-sm font-semibold text-zinc-100">FounderOS</p>
        <p className="text-xs text-zinc-500 mt-0.5">Decision memory system for startups</p>
      </div>

      <div className="p-3">
        <button
          onClick={() => router.push('/chat')}
          className="w-full flex items-center gap-2 text-sm px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New conversation
        </button>
      </div>

      {conversations.length > 0 && (
        <div className="px-4 pb-1">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Chat History</p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto min-h-0 px-3 space-y-0.5">
        {conversations.map(c => (
          <div
            key={c.id}
            className={`group flex items-center rounded-lg transition-colors cursor-pointer ${
              mounted && activeId === c.id ? 'bg-zinc-700' : 'hover:bg-zinc-800/60'
            }`}
            onClick={() => router.push(`/chat/${c.id}`)}
          >
            <MessageSquare className="w-3.5 h-3.5 ml-3 shrink-0 text-zinc-500" />
            <button className="flex-1 text-left px-2 py-2 text-sm truncate text-zinc-400 transition-colors">
              {c.title}
            </button>
            <button
              onClick={(e) => handleDeleteClick(e, c.id)}
              className="opacity-0 group-hover:opacity-100 p-1 mr-1.5 rounded hover:bg-zinc-600 text-zinc-500 hover:text-red-400 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="relative border-t border-zinc-800" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="w-full flex items-center gap-2 px-4 py-3 text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 transition-colors"
        >
          <User className="w-4 h-4 shrink-0" />
          <span className="flex-1 truncate text-left">{userEmail || 'Account'}</span>
          <ChevronUp className={`w-4 h-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`} />
        </button>

        {menuOpen && (
          <div className="absolute bottom-full left-0 right-0 mb-1 mx-2 bg-zinc-800 border border-zinc-700 rounded-xl overflow-hidden shadow-xl z-50">
            <div className="px-4 py-2.5 border-b border-zinc-700">
              <p className="text-xs text-zinc-400 truncate">{userEmail}</p>
            </div>
            <button
              onClick={() => { router.push('/memory-dashboard'); setMenuOpen(false) }}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
            >
              <Brain className="w-4 h-4" />
              Memory Dashboard
            </button>
            <button
              onClick={() => { router.push('/settings'); setMenuOpen(false) }}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-700 transition-colors"
            >
              <Settings className="w-4 h-4" />
              Settings
            </button>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-700 transition-colors border-t border-zinc-700"
            >
              <LogOut className="w-4 h-4" />
              Log out
            </button>
          </div>
        )}
      </div>

      {deleteDialog.show && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setDeleteDialog({ id: '', show: false })}>
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-5 max-w-xs w-full mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 rounded-full bg-red-900/50 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-red-400" />
              </div>
              <p className="text-sm font-semibold text-zinc-100">Delete Chat</p>
            </div>
            <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
              This conversation may contain saved decisions. What would you like to do?
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => confirmDelete(true)}
                className="w-full text-sm px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium transition-colors"
              >
                Delete chat with memory
              </button>
              <button
                onClick={() => confirmDelete(false)}
                className="w-full text-sm px-4 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                Delete only chat
              </button>
              <button
                onClick={() => setDeleteDialog({ id: '', show: false })}
                className="w-full text-sm px-4 py-2.5 rounded-lg text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
