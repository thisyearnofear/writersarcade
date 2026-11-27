'use client'

import { useRouter } from 'next/navigation'
import { trackEvent } from '@/services/analytics'

/**
 * "Illustrate this story" — the free-to-paid continuation of the adaptation
 * engine. A standalone world costs nothing and never will; the paid pipeline
 * (drawn panels, playable comic, minting) starts here. The world prompt
 * prefills /generate's pasted-copy path so the same writing becomes the game —
 * for worlds built from a pasted article that means the full text carries
 * across with no re-typing.
 */
export function IllustrateStoryCta({ slug, prompt }: { slug: string; prompt: string }) {
  const router = useRouter()

  const handleClick = () => {
    trackEvent('world_adaptation_started', {
      worldSlug: slug,
      promptChars: prompt.length,
      surface: 'worlds',
    })
    // The slug, not the text: article-length prompts would blow URL length
    // limits, and the slug gives the generate flow a durable attribution join.
    router.push(`/generate?source=text&world=${encodeURIComponent(slug)}&ref=world-${slug}`)
  }

  return (
    <div className="mt-10 rounded-2xl border border-brand/30 bg-brand/5 p-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand">Keep going</p>
      <h2 className="mt-2 font-serif text-2xl font-bold text-white">Illustrate this story</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/60">
        Turn it into a playable comic with drawn panels, music, and a world you
        can step into — the full adaptation. Your text carries across as-is.
      </p>
      <button
        onClick={handleClick}
        className="mt-4 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition hover:bg-brand/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Illustrate this story →
      </button>
    </div>
  )
}
