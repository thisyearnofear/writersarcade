import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockGroupBy = vi.fn()

const mockFindMany = vi.fn()

vi.mock('@/lib/database', () => ({
  prisma: {
    productAnalyticsEvent: {
      groupBy: (...args: unknown[]) => mockGroupBy(...args),
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}))

describe('ProductFunnelService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFindMany.mockResolvedValue([])
  })

  it('aggregates launch funnel events and calculates rates', async () => {
    mockGroupBy.mockResolvedValue([
      { event: 'article_preview_started', _count: { _all: 100 } },
      { event: 'article_preview_succeeded', _count: { _all: 80 } },
      { event: 'payment_started', _count: { _all: 50 } },
      { event: 'payment_succeeded', _count: { _all: 40 } },
      { event: 'game_generated', _count: { _all: 36 } },
      { event: 'play_clicked', _count: { _all: 30 } },
      { event: 'story_completed', _count: { _all: 15 } },
      { event: 'share_clicked', _count: { _all: 12 } },
      { event: 'ownership_clicked', _count: { _all: 5 } },
      { event: 'make_another_clicked', _count: { _all: 7 } },
      { event: 'unrelated_event', _count: { _all: 99 } },
    ])

    const { ProductFunnelService } = await import('@/services/product-funnel.service')
    const report = await ProductFunnelService.getReport(30, new Date('2026-08-07T12:00:00.000Z'))

    expect(report.events.article_preview_started).toBe(100)
    expect(report.events.game_generated).toBe(36)
    expect(report.events).not.toHaveProperty('unrelated_event')
    expect(report.conversion).toEqual({
      previewSuccessRate: 0.8,
      paymentSuccessRate: 0.8,
      generationFromPaymentRate: 0.9,
      playStartRate: 0.8333,
      completionRate: 0.5,
    })
    expect(report.expansion).toEqual({
      shareClicks: 12,
      ownershipClicks: 5,
      makeAnotherClicks: 7,
    })
    expect(report.window.start).toBe('2026-07-08T12:00:00.000Z')
  })

  it('returns null rates when a denominator has no events', async () => {
    mockGroupBy.mockResolvedValue([])

    const { ProductFunnelService } = await import('@/services/product-funnel.service')
    const report = await ProductFunnelService.getReport(7, new Date('2026-08-07T00:00:00.000Z'))

    expect(report.conversion).toEqual({
      previewSuccessRate: null,
      paymentSuccessRate: null,
      generationFromPaymentRate: null,
      playStartRate: null,
      completionRate: null,
    })
  })

  it('aggregates worlds funnel, purchases, and segments', async () => {
    mockGroupBy.mockResolvedValue([
      { event: 'world_build_started', _count: { _all: 20 } },
      { event: 'world_build_succeeded', _count: { _all: 15 } },
      { event: 'world_build_failed', _count: { _all: 5 } },
      { event: 'world_viewed', _count: { _all: 30 } },
      { event: 'world_step_in', _count: { _all: 12 } },
      { event: 'world_reshape_submitted', _count: { _all: 3 } },
      { event: 'credits_purchase_started', _count: { _all: 8 } },
      { event: 'credits_purchased', _count: { _all: 6 } },
    ])
    mockFindMany.mockResolvedValue([
      { event: 'world_viewed', properties: { view: 'walk', surface: 'worlds' } },
      { event: 'world_viewed', properties: { view: 'read', surface: 'worlds', referrer: 'flynn' } },
      { event: 'world_viewed', properties: { view: 'walk', surface: 'worlds', referrer: 'flynn' } },
      { event: 'share_clicked', properties: { channel: 'twitter', surface: 'game' } },
      { event: 'share_clicked', properties: { channel: 'farcaster', surface: 'game' } },
      { event: 'credits_purchased', properties: { rail: 'fiat', credits: 100, amountCents: 1000 } },
      { event: 'credits_purchased', properties: { rail: 'musd', credits: 110, amountCents: 1000 } },
    ])

    const { ProductFunnelService } = await import('@/services/product-funnel.service')
    const report = await ProductFunnelService.getReport(30, new Date('2026-11-27T12:00:00.000Z'))

    expect(report.worlds.events.world_build_started).toBe(20)
    expect(report.worlds.buildSuccessRate).toBe(0.75)
    expect(report.worlds.stepInRate).toBe(0.4)
    expect(report.worlds.viewsByForm).toEqual({ walk: 2, read: 1 })

    expect(report.purchases.completionRate).toBe(0.75)
    expect(report.purchases.byRail.fiat).toEqual({ count: 1, credits: 100, amountCents: 1000 })
    expect(report.purchases.byRail.musd).toEqual({ count: 1, credits: 110, amountCents: 1000 })
    expect(report.purchases.totalCredits).toBe(210)

    expect(report.segments.shareByChannel).toEqual({ twitter: 1, farcaster: 1 })
    expect(report.segments.viewsByReferrer).toEqual({ direct: 1, flynn: 2 })
    expect(report.segments.bySurface.world_viewed).toEqual({ worlds: 3 })
  })
})

