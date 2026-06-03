'use client'
import { useState, useEffect, useRef, useCallback } from 'react'
import MemoryPanel from './memory-panel'
import { X, Clipboard, RefreshCw, ChevronLeft, ChevronRight, Pencil, Check, Ban } from 'lucide-react'

interface Message {
  role: string
  content: string
  versions?: string[]
  currentVersion?: number
  editMode?: boolean
  editContent?: string
}

export default function Chat({ conversationId: initialConversationId, onConversationCreated }: { conversationId: string | null, onConversationCreated?: (id: string) => void }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null)
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId)
  const [showMemories, setShowMemories] = useState(false)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const editRefs = useRef<Map<number, HTMLTextAreaElement>>(new Map())

  useEffect(() => {
    setConversationId(initialConversationId)
    if (!initialConversationId) {
      setMessages([])
      setMessagesLoading(false)
      return
    }
    setMessagesLoading(true)
    fetch(`/api/conversations/${initialConversationId}`)
      .then(r => r.json())
      .then(d => setMessages((d.messages || []).map((m: any) => ({
        ...m,
        versions: [m.content],
        currentVersion: 0,
      }))))
      .finally(() => setMessagesLoading(false))
  }, [initialConversationId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const addAssistantResponse = useCallback((response: string, index?: number) => {
    setMessages(prev => {
      const next = [...prev]
      if (typeof index === 'number' && index >= 0 && index < next.length && next[index].role === 'assistant') {
        const msg = next[index]
        const versions = msg.versions || [msg.content]
        const newVersion = versions.length
        next[index] = {
          ...msg,
          content: response,
          versions: [...versions, response],
          currentVersion: newVersion,
        }
      } else {
        next.push({
          role: 'assistant',
          content: response,
          versions: [response],
          currentVersion: 0,
        })
      }
      return next
    })
  }, [])

  async function send(userMessage?: string, regenerateIndex?: number) {
    const msg = userMessage ?? input
    if (!msg.trim() || loading || regeneratingIndex !== null) return

    if (typeof regenerateIndex === 'number') {
      setRegeneratingIndex(regenerateIndex)
    } else {
      setInput('')
      setMessages(prev => [...prev, { role: 'user', content: msg }])
      setLoading(true)
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, conversationId })
      })
      if (res.status === 401) {
        window.location.href = '/auth'
        return
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `API returned ${res.status}`)
      }
      const data = await res.json()
      if (!conversationId && data.conversationId) {
        setConversationId(data.conversationId)
        localStorage.setItem('lastConversationId', data.conversationId)
        onConversationCreated?.(data.conversationId)
      }
      addAssistantResponse(data.response, regenerateIndex)
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Something went wrong'
      if (typeof regenerateIndex === 'number') {
        setMessages(prev => prev.map((m, i) => i === regenerateIndex ? { ...m, content: errMsg } : m))
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: errMsg, versions: [errMsg], currentVersion: 0 }])
      }
    }
    setLoading(false)
    setRegeneratingIndex(null)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  function copyContent(content: string, index: number) {
    navigator.clipboard.writeText(content)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  function navigateVersion(userIndex: number, direction: 'prev' | 'next') {
    const assistantIndex = userIndex + 1
    if (assistantIndex >= messages.length || messages[assistantIndex].role !== 'assistant') return
    setMessages(prev => prev.map((m, i) => {
      if (i !== assistantIndex) return m
      const versions = m.versions || [m.content]
      const cur = m.currentVersion ?? 0
      const next = direction === 'next' ? Math.min(cur + 1, versions.length - 1) : Math.max(cur - 1, 0)
      return { ...m, content: versions[next], currentVersion: next }
    }))
  }

  function toggleEdit(index: number) {
    setMessages(prev => prev.map((m, i) => {
      if (i !== index) return m
      if (m.editMode) return { ...m, editMode: false, editContent: undefined }
      return { ...m, editMode: true, editContent: m.content }
    }))
  }

  function saveEdit(index: number) {
    setMessages(prev => prev.map((m, i) => {
      if (i !== index) return m
      const newContent = m.editContent ?? m.content
      return { ...m, content: newContent, editMode: false, editContent: undefined }
    }))
  }

  function cancelEdit(index: number) {
    setMessages(prev => prev.map((m, i) => i !== index ? m : { ...m, editMode: false, editContent: undefined }))
  }

  function setEditContent(index: number, content: string) {
    setMessages(prev => prev.map((m, i) => i !== index ? m : { ...m, editContent: content }))
  }

  function getAssistantIndex(userIndex: number): number {
    return userIndex + 1 < messages.length && messages[userIndex + 1].role === 'assistant' ? userIndex + 1 : -1
  }

  function getVersionsInfo(assistantIndex: number) {
    if (assistantIndex < 0 || assistantIndex >= messages.length) return { versions: 1, current: 0 }
    const m = messages[assistantIndex]
    return { versions: m.versions?.length ?? 1, current: m.currentVersion ?? 0 }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-zinc-950 text-zinc-100 relative h-full">
      {showMemories && (
        <div className="absolute right-0 top-0 bottom-0 w-80 border-l border-zinc-800 bg-zinc-900 z-10 overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
            <p className="text-sm font-medium text-zinc-100">Memory Bank</p>
            <button onClick={() => setShowMemories(false)} className="text-zinc-400 hover:text-zinc-200 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <MemoryPanel />
        </div>
      )}

      <div className="border-b border-zinc-800 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xs font-bold text-white">F</div>
          <p className="text-sm font-medium text-zinc-100">FounderOS</p>
        </div>
        <button
          onClick={() => setShowMemories(!showMemories)}
          className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
            showMemories
              ? 'border-blue-600 text-blue-400 bg-blue-950'
              : 'border-zinc-700 text-zinc-400 hover:border-zinc-500'
          }`}
        >
          Memory Bank
        </button>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0 [&::-webkit-scrollbar]:hidden">
        {messagesLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex gap-1.5">
              <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:'0ms'}}/>
              <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:'150ms'}}/>
              <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:'300ms'}}/>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-xl font-bold text-white">F</div>
            <p className="text-zinc-300 font-medium text-lg">What did your startup decide today?</p>
            <p className="text-zinc-600 text-sm max-w-xs">Log decisions, experiments, and lessons. I'll remember everything and stop you from repeating mistakes.</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            {messages.map((m, i) => {
            const aiIdx = m.role === 'user' ? getAssistantIndex(i) : -1
            const vi = m.role === 'user' ? getVersionsInfo(aiIdx) : { versions: 1, current: 0 }

            return (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-2xl group/message">
                  <div className={`px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white rounded-2xl rounded-br-md'
                      : 'bg-zinc-800/50 border border-zinc-800 text-zinc-100 rounded-2xl rounded-bl-md'
                  }`}>
                    {m.editMode ? (
                      <textarea
                        ref={el => { if (el) editRefs.current.set(i, el) }}
                        className="w-full bg-transparent text-white resize-none focus:outline-none"
                        rows={4}
                        value={m.editContent ?? m.content}
                        onChange={e => setEditContent(i, e.target.value)}
                      />
                    ) : (
                      m.content
                    )}
                  </div>
                  {m.role === 'assistant' && (
                    <div className="flex items-center gap-1 mt-1.5 px-1 opacity-0 group-hover/message:opacity-100 transition-opacity">
                      <button onClick={() => copyContent(m.content, i)} className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors" title="Copy">
                        {copiedIndex === i ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}
                  {m.role === 'user' && (
                    <div className="flex items-center gap-1 mt-1.5 px-1 opacity-0 group-hover/message:opacity-100 transition-opacity justify-end">
                      <button onClick={() => copyContent(m.content, i)} className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors" title="Copy">
                        {copiedIndex === i ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                      </button>
                      <button onClick={() => toggleEdit(i)} className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors" title={m.editMode ? 'Cancel' : 'Edit'}>
                        {m.editMode ? <Ban className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                      </button>
                      {m.editMode ? (
                        <button onClick={() => saveEdit(i)} className="p-1 rounded hover:bg-zinc-800 text-green-500 hover:text-green-400 transition-colors" title="Save">
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        aiIdx >= 0 && (
                          <>
                            <button onClick={() => send(m.content, aiIdx)} disabled={regeneratingIndex === aiIdx} className="p-1 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors disabled:opacity-30" title="Regenerate">
                              <RefreshCw className={`w-3.5 h-3.5 ${regeneratingIndex === aiIdx ? 'animate-spin' : ''}`} />
                            </button>
                            <div className="flex items-center gap-0.5 ml-1 text-xs text-zinc-500">
                              <button onClick={() => navigateVersion(i, 'prev')} disabled={vi.current <= 0} className="p-0.5 rounded hover:bg-zinc-800 disabled:opacity-20 transition-colors" title="Previous version">
                                <ChevronLeft className="w-3 h-3" />
                              </button>
                              <span className="min-w-[2ch] text-center select-none">{vi.current + 1}/{vi.versions}</span>
                              <button onClick={() => navigateVersion(i, 'next')} disabled={vi.current >= vi.versions - 1} className="p-0.5 rounded hover:bg-zinc-800 disabled:opacity-20 transition-colors" title="Next version">
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            </div>
                          </>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-zinc-800/50 border border-zinc-800 px-4 py-3 rounded-2xl rounded-bl-md">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:'0ms'}}/>
                  <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:'150ms'}}/>
                  <span className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{animationDelay:'300ms'}}/>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}
      </div>

      <div className="border-t border-zinc-800 shrink-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-2 pb-3">
          <div className="flex gap-3 items-center">
            <textarea
              className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 resize-none focus:outline-none focus:border-zinc-500 transition-colors overflow-y-auto [&::-webkit-scrollbar]:hidden"
              rows={2}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Log a decision, or ask about a past one..."
            />
            <button
              onClick={() => send()}
              disabled={loading || regeneratingIndex !== null}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl text-sm font-medium transition-colors shrink-0"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
