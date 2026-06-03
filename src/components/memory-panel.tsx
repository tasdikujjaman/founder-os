'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Brain, ArrowRight } from 'lucide-react'

interface Memory {
  id: string
  content: string
  importance_score: number
  tags: string[]
}

export default function MemoryPanel() {
  const [memories, setMemories] = useState<Memory[]>([])
  const router = useRouter()

  useEffect(() => {
    fetch('/api/memories')
      .then(r => r.json())
      .then(d => setMemories((d.memories || []).slice(0, 10)))
      .catch(() => {})
  }, [])

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800">
        <Brain className="w-4 h-4 text-blue-400" />
        <p className="text-sm font-medium text-zinc-100">Memory Bank</p>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent">
        {memories.length === 0 && (
          <div className="p-4 text-xs text-zinc-500">No memories saved yet.</div>
        )}
        <div className="space-y-1 p-3">
          {memories.map(m => (
            <div key={m.id} className="bg-zinc-800/50 rounded-lg px-3 py-2.5 border border-zinc-800">
              <p className="text-xs text-zinc-300 leading-relaxed line-clamp-2">{m.content}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex-1 h-1 bg-zinc-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${Math.min(m.importance_score * 10, 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-zinc-500">{m.importance_score?.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-zinc-800 p-3">
        <button
          onClick={() => router.push('/memory-dashboard')}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors py-2 rounded-lg hover:bg-zinc-800"
        >
          View all in Memory Dashboard
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
