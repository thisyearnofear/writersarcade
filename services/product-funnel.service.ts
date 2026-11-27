import { prisma } from '@/lib/database'

export const FUNNEL_EVENT_NAMES = [
  'article_preview_started',
  'article_preview_succeeded',
  'payment_started',
  'payment_succeeded',
  'game_generated',
  'play_clicked',
  'story_completed',
  'share_clicked',
  'ownership_clicked',
  'make_another_clicked',
] as const

export type FunnelEventName = typeof FUNNEL_EVENT_NAMES[number]

export const WORLD_EVENT_NAMES = [
  'world_build_started',
  'world_build_succeeded',
  'world_build_failed',
  'world_viewed',
  'world_step_in',
  'world_reshape_submitted',
  'world_adaptation_started',
] as const

export type WorldEventName = typeof WORLD_EVENT_NAMES[number]

export const PURCHASE_EVENT_NAMES = [
  'credits_purchase_started',
  'credits_purchased',
] as const

export type PurchaseEventName = typeof PURCHASE_EVENT_NAMES[number]

const SEGMENTED_EVENTS = [
  'game_generated',
  'story_completed',
  'share_clicked',
  'world_viewed',
  'world_build_succeeded',
  'credits_purchased',
] as const

export interface ProductFunnelReport {
  window: {
    days: number
    start: string
    end: string
  }
  events: Record<FunnelEventName, number>
  /** Ratios of persisted event volumes, not unique-user/session conversion. */
  conversion: {
    previewSuccessRate: number | null
    paymentSuccessRate: number | null
    generationFromPaymentRate: number | null
    playStartRate: number | null
    completionRate: number | null
  }
  expansion: {
    shareClicks: number
    ownershipClicks: number
    makeAnotherClicks: number
  }
  /** Prompt→world surface: the free, no-account entry point. */
  worlds: {
    events: Record<WorldEventName, number>
    buildSuccessRate: number | null
    /** Share of completed builds that produced at least one view. */
    viewRate: number | null
    /** Share of views that stepped into first-person. */
    stepInRate: number | null
    /** Share of views that continued into the paid adaptation pipeline —
     *  the free→paid conversion this surface exists to produce. */
    adaptationRate: number | null
    /** Views split by rendering (walk / read / watch). */
    viewsByForm: Record<string, number>
  }
  /** Credit economy: what was bought, on which rail. */
  purchases: {
    events: Record<PurchaseEventName, number>
    completionRate: number | null
    byRail: Record<string, { count: number; credits: number; amountCents: number }>
    totalCredits: number
    totalAmountCents: number
  }
  /** Key events split by acquisition/usage dimension — answers "which
   *  source/medium converts", the question the vision doc says every
   *  prioritization decision reads from. */
  segments: {
    bySurface: Record<string, Record<string, number>>
    shareByChannel: Record<string, number>
    viewsByReferrer: Record<string, number>
  }
}

function rate(numerator: number, denominator: number): number | null {
  return denominator > 0 ? Number((numerator / denominator).toFixed(4)) : null
}

function increment(table: Record<string, number>, key: string, by = 1) {
  table[key] = (table[key] ?? 0) + by
}

export class ProductFunnelService {
  static async getReport(days: number, now = new Date()): Promise<ProductFunnelReport> {
    const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)

    const countsPromise = prisma.productAnalyticsEvent.groupBy({
      by: ['event'],
      where: { occurredAt: { gte: start, lte: now } },
      _count: { _all: true },
    })

    // Segmentation reads the properties JSON, which groupBy can't aggregate —
    // pull the rows for segmented events and reduce in memory. Volumes are
    // small (hundreds/day at most); if that changes this becomes a raw query.
    const segmentedRowsPromise = prisma.productAnalyticsEvent.findMany({
      where: {
        occurredAt: { gte: start, lte: now },
        event: { in: [...SEGMENTED_EVENTS] },
      },
      select: { event: true, properties: true },
    })

    const [rows, segmentedRows] = await Promise.all([countsPromise, segmentedRowsPromise])

    const allEventNames = [...FUNNEL_EVENT_NAMES, ...WORLD_EVENT_NAMES, ...PURCHASE_EVENT_NAMES] as const
    const counts = Object.fromEntries(allEventNames.map((event) => [event, 0])) as Record<string, number>
    for (const row of rows) {
      if (row.event in counts) {
        counts[row.event] = row._count._all
      }
    }

    const events = Object.fromEntries(
      FUNNEL_EVENT_NAMES.map((event) => [event, counts[event]]),
    ) as Record<FunnelEventName, number>

    const worldEvents = Object.fromEntries(
      WORLD_EVENT_NAMES.map((event) => [event, counts[event]]),
    ) as Record<WorldEventName, number>

    const purchaseEvents = Object.fromEntries(
      PURCHASE_EVENT_NAMES.map((event) => [event, counts[event]]),
    ) as Record<PurchaseEventName, number>

    // --- segmentation ---
    const bySurface: Record<string, Record<string, number>> = {}
    const shareByChannel: Record<string, number> = {}
    const viewsByReferrer: Record<string, number> = {}
    const viewsByForm: Record<string, number> = {}
    const purchasesByRail: Record<string, { count: number; credits: number; amountCents: number }> = {}
    let totalCredits = 0
    let totalAmountCents = 0

    for (const row of segmentedRows) {
      const props = (row.properties ?? {}) as Record<string, unknown>
      const surface = typeof props.surface === 'string' ? props.surface : 'unknown'

      if (!bySurface[row.event]) bySurface[row.event] = {}
      increment(bySurface[row.event], surface)

      if (row.event === 'share_clicked' && typeof props.channel === 'string') {
        increment(shareByChannel, props.channel)
      }

      if (row.event === 'world_viewed') {
        const view = typeof props.view === 'string' ? props.view : 'unknown'
        increment(viewsByForm, view)
        const ref = typeof props.referrer === 'string' && props.referrer ? props.referrer : 'direct'
        increment(viewsByReferrer, ref)
      }

      if (row.event === 'credits_purchased') {
        const rail = typeof props.rail === 'string' ? props.rail : 'unknown'
        if (!purchasesByRail[rail]) purchasesByRail[rail] = { count: 0, credits: 0, amountCents: 0 }
        purchasesByRail[rail].count += 1
        const credits = typeof props.credits === 'number' ? props.credits : 0
        const amountCents = typeof props.amountCents === 'number' ? props.amountCents : 0
        purchasesByRail[rail].credits += credits
        purchasesByRail[rail].amountCents += amountCents
        totalCredits += credits
        totalAmountCents += amountCents
      }
    }

    return {
      window: {
        days,
        start: start.toISOString(),
        end: now.toISOString(),
      },
      events,
      conversion: {
        previewSuccessRate: rate(events.article_preview_succeeded, events.article_preview_started),
        paymentSuccessRate: rate(events.payment_succeeded, events.payment_started),
        generationFromPaymentRate: rate(events.game_generated, events.payment_succeeded),
        playStartRate: rate(events.play_clicked, events.game_generated),
        completionRate: rate(events.story_completed, events.play_clicked),
      },
      expansion: {
        shareClicks: events.share_clicked,
        ownershipClicks: events.ownership_clicked,
        makeAnotherClicks: events.make_another_clicked,
      },
      worlds: {
        events: worldEvents,
        buildSuccessRate: rate(worldEvents.world_build_succeeded, worldEvents.world_build_started),
        viewRate: rate(worldEvents.world_viewed, worldEvents.world_build_succeeded),
        stepInRate: rate(worldEvents.world_step_in, worldEvents.world_viewed),
        adaptationRate: rate(worldEvents.world_adaptation_started, worldEvents.world_viewed),
        viewsByForm,
      },
      purchases: {
        events: purchaseEvents,
        completionRate: rate(purchaseEvents.credits_purchased, purchaseEvents.credits_purchase_started),
        byRail: purchasesByRail,
        totalCredits,
        totalAmountCents,
      },
      segments: {
        bySurface,
        shareByChannel,
        viewsByReferrer,
      },
    }
  }
}
