'use client'
import { useEffect, useState, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Trash2 } from 'lucide-react'

interface Memory {
  id: string
  content: string
  importance_score: number
  access_count: number
  created_at: string
  tags: string[] | null
}

function getWeekKey(dateStr: string): string {
  const d = new Date(dateStr)
  const startOfYear = new Date(d.getFullYear(), 0, 1)
  const diff = d.getTime() - startOfYear.getTime()
  const week = Math.ceil((diff / 86400000 + startOfYear.getDay() + 1) / 7)
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`
}

function formatWeekLabel(weekKey: string): string {
  const [year, w] = weekKey.split('-W')
  const weekNum = parseInt(w)
  const jan1 = new Date(parseInt(year), 0, 1)
  const daysOffset = (weekNum - 1) * 7
  const startDate = new Date(jan1.getTime() + daysOffset * 86400000)
  const endDate = new Date(startDate.getTime() + 6 * 86400000)
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }
  return `${startDate.toLocaleDateString('en-US', opts)} - ${endDate.toLocaleDateString('en-US', opts)}`
}

function isThisWeek(dateStr: string): boolean {
  const now = new Date()
  const d = new Date(dateStr)
  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  return d >= startOfWeek
}

function importanceBorder(s: number): string {
  if (s >= 8) return 'border-l-blue-500'
  if (s >= 5) return 'border-l-yellow-500'
  return 'border-l-zinc-700'
}

export default function MemoryDashboard() {
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'timeline' | 'all'>('timeline')

  useEffect(() => {
    fetch('/api/memories')
      .then(r => r.json())
      .then(d => setMemories(d.memories || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/memories/${id}`, { method: 'DELETE' })
      if (!res.ok) return
      setMemories(prev => prev.filter(m => m.id !== id))
    } catch {}
  }

  const stats = useMemo(() => {
    if (!memories.length) return null
    const total = memories.length
    const mostRecalled = memories.reduce((best, m) =>
      (m.access_count || 0) > (best.access_count || 0) ? m : best
    )
    const avgImportance = memories.reduce((sum, m) => sum + (m.importance_score || 0), 0) / total
    const thisWeek = memories.filter(m => isThisWeek(m.created_at)).length
    return { total, mostRecalled, avgImportance, thisWeek }
  }, [memories])

  const distribution = useMemo(() => {
    const buckets = [
      { range: '0-2', count: 0 },
      { range: '2-4', count: 0 },
      { range: '4-6', count: 0 },
      { range: '6-8', count: 0 },
      { range: '8-10', count: 0 },
    ]
    memories.forEach(m => {
      const s = m.importance_score || 0
      if (s < 2) buckets[0].count++
      else if (s < 4) buckets[1].count++
      else if (s < 6) buckets[2].count++
      else if (s < 8) buckets[3].count++
      else buckets[4].count++
    })
    return buckets
  }, [memories])

  const timeline = useMemo(() => {
    const groups: Record<string, Memory[]> = {}
    memories.forEach(m => {
      const key = getWeekKey(m.created_at)
      if (!groups[key]) groups[key] = []
      groups[key].push(m)
    })
    return Object.entries(groups)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([week, items]) => ({
        week,
        label: formatWeekLabel(week),
        items: items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
      }))
  }, [memories])

  const filtered = useMemo(() => {
    return memories
      .filter(m => !search || m.content.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => (b.importance_score || 0) - (a.importance_score || 0))
  }, [memories, search])

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-950">
      <div className="max-w-4xl mx-auto p-6 space-y-8">
        <h1 className="text-xl font-bold text-zinc-100">Memory Dashboard</h1>

        {loading && (
          <p className="text-sm text-zinc-500 animate-pulse">Loading memories...</p>
        )}

        {!loading && memories.length === 0 && (
          <p className="text-sm text-zinc-500">No memories.</p>
        )}

        {!loading && memories.length > 0 && stats && (
          <>
            {/* Stats row */}
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Total Memories</p>
                <p className="text-3xl font-bold text-zinc-100 mt-1">{stats.total}</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Most Recalled</p>
                <p className="text-sm font-medium text-zinc-100 mt-2 truncate" title={stats.mostRecalled.content}>
                  {stats.mostRecalled.content}
                </p>
                <p className="text-xs text-zinc-500 mt-1">{stats.mostRecalled.access_count}x</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Avg Importance</p>
                <p className="text-3xl font-bold text-zinc-100 mt-1">{stats.avgImportance.toFixed(1)}</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
                <p className="text-xs text-zinc-500 uppercase tracking-wider font-medium">This Week</p>
                <p className="text-3xl font-bold text-zinc-100 mt-1">{stats.thisWeek}</p>
              </div>
            </div>

            {/* Importance distribution chart */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-zinc-100 mb-4">Importance Distribution</h2>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={distribution} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                  <XAxis
                    dataKey="range"
                    axisLine={{ stroke: '#27272a' }}
                    tickLine={false}
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#a1a1aa', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#27272a' }}
                    contentStyle={{
                      background: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      fontSize: '13px',
                      color: '#f4f4f5',
                    }}
                    labelStyle={{ color: '#a1a1aa' }}
                    formatter={(value: number) => [value, 'Memories']}
                  />
                  <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1 w-fit">
              <button
                onClick={() => setTab('timeline')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  tab === 'timeline'
                    ? 'bg-zinc-700 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Timeline
              </button>
              <button
                onClick={() => setTab('all')}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  tab === 'all'
                    ? 'bg-zinc-700 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                All Memories
              </button>
            </div>

            {tab === 'timeline' && (
              <div>
                <div className="space-y-6">
                  {timeline.map(({ week, label, items }) => (
                    <div key={week} className="relative">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0 z-10" />
                        <p className="text-xs font-medium text-zinc-400">{label}</p>
                      </div>
                      <div className="ml-5 pl-4 border-l border-zinc-800 space-y-2 relative -mt-5 pt-5">
                        {items.map(m => (
                          <div key={m.id} className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2.5">
                            <p className="text-sm text-zinc-100 leading-relaxed truncate">{m.content}</p>
                            <p className="text-xs text-zinc-500 mt-1">
                              {new Date(m.created_at).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'all' && (
              <div>
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search memories..."
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors mb-4"
                />
                <div className="space-y-3">
                  {filtered.map(m => {
                    const border = importanceBorder(m.importance_score || 0)
                    return (
                      <div
                        key={m.id}
                        className={`bg-zinc-900 border border-zinc-800 border-l-4 rounded-xl p-4 ${border}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-sm text-zinc-100 leading-relaxed flex-1 min-w-0">{m.content}</p>
                          <button
                            onClick={() => handleDelete(m.id)}
                            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-red-400 transition-colors shrink-0"
                            title="Delete memory"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="mt-3 space-y-2">
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-zinc-500 w-20 shrink-0">Importance</span>
                            <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all"
                                style={{ width: `${Math.min((m.importance_score || 0) / 10 * 100, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-zinc-400 w-8 text-right">{m.importance_score?.toFixed(1)}</span>
                          </div>
                          <div className="flex gap-4 text-xs text-zinc-500">
                            <span>Recalled: {m.access_count}x</span>
                            <span>
                              {new Date(m.created_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          {m.tags && m.tags.length > 0 && (
                            <div className="flex gap-1.5 flex-wrap">
                              {m.tags.map(t => (
                                <span key={t} className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-md">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {filtered.length === 0 && (
                    <p className="text-sm text-zinc-500">No memories match your search.</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
