'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User } from 'lucide-react'

export default function SettingsPage() {
  const [email, setEmail] = useState('')
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setEmail(data.user.email)
    })
  }, [])

  return (
    <div className="flex-1 overflow-y-auto bg-zinc-950">
      <div className="max-w-lg mx-auto p-6">
        <h1 className="text-xl font-bold text-zinc-100 mb-6">Settings</h1>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
            <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
              <User className="w-5 h-5 text-zinc-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-100">{email || 'Account'}</p>
              <p className="text-xs text-zinc-500">Signed in</p>
            </div>
          </div>

          <p className="text-sm text-zinc-500">More settings coming soon.</p>
        </div>
      </div>
    </div>
  )
}
