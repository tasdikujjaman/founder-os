import { NextResponse } from 'next/server'
import { decayMemories } from '@/lib/memory-engine'

export async function POST() {
  await decayMemories()
  return NextResponse.json({ success: true })
}