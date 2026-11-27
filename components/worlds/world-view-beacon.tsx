'use client'

import { useEffect, useRef } from 'react'
import { trackEvent } from '@/services/analytics'

/**
 * Fires `world_viewed` once per mount for a world story page. `view` marks
 * which rendering of the story the visitor is on (walk / read / watch) so the
 * funnel can compare engagement across forms. Referrer/ref attribution is
 * captured when present (?ref= is how embeds and Flynn links arrive).
 */
export function WorldViewBeacon({
  worldSlug,
  view,
  genre,
  surface = 'worlds',
}: {
  worldSlug: string
  view: 'walk' | 'read' | 'watch'
  genre?: string | null
  /** 'worlds' for standalone worlds, 'game-scene' when the same views render a game's bundled scene. */
  surface?: 'worlds' | 'game-scene'
}) {
  const fired = useRef(false)

  useEffect(() => {
    if (fired.current) return
    fired.current = true
    const ref = new URLSearchParams(window.location.search).get('ref')
    trackEvent('world_viewed', {
      worldSlug,
      view,
      genre: genre ?? undefined,
      referrer: ref ?? undefined,
      surface,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}
