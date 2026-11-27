'use client'

import dynamic from 'next/dynamic'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ThemeWrapper } from '@/components/layout/ThemeWrapper'
import { Header } from '@/components/layout/header'
import { ErrorBoundary } from '@/components/error/ErrorBoundary'
import { CardSkeleton } from '@/components/effects'
import { DailyChallengeSubnav } from '@/components/daily-challenge/daily-challenge-subnav'
import { BasePaintTrack } from '@/components/basepaint/basepaint-track'
import { WalletProviders } from '@/components/providers/WalletProviders'
import { WalletLoadingFallback } from '@/components/providers/WalletLoadingFallback'
import { getBasePaintDay } from '@/lib/daily-challenge/daily-challenge-ui'
import { Sparkles, ArrowLeft } from 'lucide-react'

type PaymentPath = 'writercoin' | 'musd'

const GameGenerator = dynamic(
  () => import('@/domains/games/components/game-generator-form').then(m => m.GameGeneratorForm),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    ),
  }
)

function paymentPathFromParam(value: string | null): PaymentPath | undefined {
  if (value === 'musd' || value === 'writercoin') {
    return value
  }
  return undefined
}

/**
 * World→game handoff: when the "Illustrate this story" continuation arrives
 * with ?world=<slug>, fetch that world's prompt and prefill the pasted-copy
 * path with it. The form mounts only once the fetch settles, because
 * initialSourceText is read at mount. Failure degrades to an unprefilled form —
 * the continuation is a convenience, never a blocker.
 */
function WorldPrefilledGenerator({
  worldSlug,
  fallbackPrompt,
  ...formProps
}: {
  worldSlug: string | null
  fallbackPrompt?: string
  initialUrl?: string
  initialSourceKind?: 'article' | 'text'
  initialPaymentPath?: 'musd' | 'writercoin'
  initialMode?: 'story' | 'wordle'
  initialBasePaintDay?: number
  initialDailyChallenge?: boolean
}) {
  const [worldPrompt, setWorldPrompt] = useState<string | null>(null)
  const [settled, setSettled] = useState(!worldSlug)

  useEffect(() => {
    if (!worldSlug) return
    let cancelled = false
    fetch(`/api/worlds/${encodeURIComponent(worldSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (cancelled) return
        const prompt = body?.data?.prompt ?? body?.prompt
        if (typeof prompt === 'string' && prompt) setWorldPrompt(prompt)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSettled(true)
      })
    return () => {
      cancelled = true
    }
  }, [worldSlug])

  if (!settled) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  }

  return <GameGenerator {...formProps} initialSourceText={worldPrompt ?? fallbackPrompt} />
}

function GeneratePageContent() {
  const searchParams = useSearchParams()
  const urlParam = searchParams.get('url')
  const payParam = paymentPathFromParam(searchParams.get('pay'))
  const isWordleMode = searchParams.get('mode') === 'wordle'
  const isTextSource = searchParams.get('source') === 'text'
  // Prefilled copy — lets a 3D world be turned into a comic/film without
  // re-typing the prompt.
  const promptParam = searchParams.get('prompt')
  const worldParam = searchParams.get('world')
  const sourceParam = searchParams.get('source')
  const isDailyChallenge = searchParams.get('daily') === '1'
  const isBasePaintSource = sourceParam === 'basepaint' || sourceParam === 'daily'
  const dayParam = searchParams.get('day')
  const basePaintDay = dayParam ? Number.parseInt(dayParam, 10) : isBasePaintSource ? getBasePaintDay() : undefined
  const flynnSmsHref = process.env.NEXT_PUBLIC_FLYNN_IMESSAGE
    ? `sms:${process.env.NEXT_PUBLIC_FLYNN_IMESSAGE}?&body=${encodeURIComponent('Turn this article into a game: ')}`
    : undefined

  return (
    <ErrorBoundary>
      <div className="max-w-4xl mx-auto px-4">
        {isBasePaintSource && basePaintDay && !Number.isNaN(basePaintDay) ? (
          <>
            <Link
              href="/basepaint"
              className="mb-4 inline-flex items-center gap-1.5 text-xs text-brand hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Daily Challenge
            </Link>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/40 px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              <span className="text-xs font-bold uppercase tracking-widest text-brand">
                Daily Challenge · BasePaint Day {basePaintDay}
              </span>
            </div>
            <h1 className="mb-2 text-center font-serif text-3xl font-bold text-foreground sm:text-4xl">
              {isDailyChallenge ? "Generate today's daily game" : 'Create from BasePaint'}
            </h1>
            <p className="mx-auto mb-6 max-w-lg text-center text-sm text-muted-foreground">
              {isDailyChallenge
                ? "Your on-chain modifier hand is ready. Pick genre and difficulty, then generate — today's BasePaint canvas is the shared source."
                : `BasePaint Day ${basePaintDay} is your story seed. Customize and generate a comic from today's canvas theme.`}
            </p>
          </>
        ) : (
          <>
            <h1 className="mb-2 text-center font-serif text-3xl font-bold text-foreground sm:text-4xl">
              {isWordleMode ? 'Create a word puzzle' : 'Create your game'}
            </h1>
            <p className="mx-auto mb-2 max-w-md text-center text-sm text-muted-foreground">
              {isWordleMode
                ? 'Paste a Paragraph article URL to create a free word puzzle. No wallet needed.'
                : isTextSource
                  ? 'Paste your copy — AI turns it into a playable story and a walkable 3D world.'
                  : 'Paste a Paragraph article URL. AI turns it into a playable 5-panel comic.'}
            </p>
            {flynnSmsHref || !isWordleMode ? (
              <p className="mx-auto mb-6 max-w-md px-4 text-center text-xs text-muted-foreground sm:mb-8">
                {!isWordleMode && (
                  <a
                    href="/generate?mode=wordle"
                    className="underline decoration-dotted underline-offset-2 hover:text-foreground"
                  >
                    Free word puzzle
                  </a>
                )}
                {!isWordleMode && flynnSmsHref && <span aria-hidden="true"> · </span>}
                {flynnSmsHref && (
                  <a
                    href={flynnSmsHref}
                    className="underline decoration-dotted underline-offset-2 hover:text-foreground"
                  >
                    Text the link to Flynn
                  </a>
                )}
              </p>
            ) : (
              <div className="mb-6 sm:mb-8" />
            )}
          </>
        )}

        <WalletProviders fallback={<WalletLoadingFallback showHeader={false} className="min-h-[50vh] py-12"><CardSkeleton /><CardSkeleton /></WalletLoadingFallback>}>
          <WorldPrefilledGenerator
            worldSlug={worldParam}
            fallbackPrompt={promptParam || undefined}
            initialUrl={urlParam || undefined}
            initialSourceKind={isTextSource ? 'text' : undefined}
            initialPaymentPath={payParam}
            initialMode={isWordleMode ? 'wordle' : undefined}
            initialBasePaintDay={isBasePaintSource && basePaintDay && !Number.isNaN(basePaintDay) ? basePaintDay : undefined}
            initialDailyChallenge={isDailyChallenge}
          />
        </WalletProviders>
      </div>
    </ErrorBoundary>
  )
}

function GenerateChrome({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams()
  const sourceParam = searchParams.get('source')
  const isDailyPath = sourceParam === 'basepaint' || sourceParam === 'daily' || searchParams.get('daily') === '1'

  return (
    <>
      {isDailyPath && <BasePaintTrack />}
      <Header />
      {isDailyPath && <DailyChallengeSubnav />}
      <main id="main-content" className="flex-1 py-8 sm:py-12">
        {children}
      </main>
    </>
  )
}

export default function GeneratePage() {
  return (
    <ThemeWrapper theme="arcade">
      <div className="flex min-h-screen flex-col">
        <Suspense
          fallback={
            <>
              <Header />
              <main className="flex-1 py-8 sm:py-12">
                <div className="mx-auto max-w-4xl space-y-4 px-4 py-12">
                  <CardSkeleton />
                  <CardSkeleton />
                </div>
              </main>
            </>
          }
        >
          <GenerateChrome>
            <GeneratePageContent />
          </GenerateChrome>
        </Suspense>
      </div>
    </ThemeWrapper>
  )
}
