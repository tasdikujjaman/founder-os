'use client'
import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <main className="flex-1">
        <section className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
          <h1 className="text-5xl md:text-7xl font-bold max-w-3xl leading-tight tracking-tight">
            FounderOS
            <span className="block text-2xl md:text-3xl mt-4 text-zinc-400 font-normal">
              remembers every decision your startup has ever made - and stops you from repeating mistakes.
            </span>
          </h1>
          <p className="mt-6 text-zinc-500 max-w-lg text-lg leading-relaxed">
            Every decision, every insight, every lesson - preserved and surfaced
            when it matters most.
          </p>
          <Link
            href="/auth"
            className="mt-10 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-lg font-medium transition-colors"
          >
            Get Started
          </Link>
        </section>

        <section className="px-6 pb-32 max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
          {[
            {
              title: 'Perfect Memory',
              desc: 'Every decision you make is saved and recallable. No more forgotten lessons or repeated mistakes.',
            },
            {
              title: 'Smart Recall',
              desc: 'When you ask a question, FounderOS surfaces relevant past decisions - context you need, exactly when you need it.',
            },
            {
              title: 'Co-founder Instinct',
              desc: 'Get blunt, honest reactions to your decisions. FounderOS calls out risks like a real co-founder would.',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-700 transition-colors"
            >
              <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
              <p className="text-zinc-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
