import { prisma } from '@/lib/database'

/**
 * Server-side counterpart to the client `trackEvent` in services/analytics.ts.
 * Writes into the same `ProductAnalyticsEvent` table so purchase completions —
 * which settle in webhooks and payment routes, not the browser — appear in the
 * funnel alongside client-side events.
 *
 * Analytics must never block or fail a money-moving route: all errors are
 * swallowed after logging.
 */
export async function trackServerEvent(
  event: string,
  properties?: Record<string, string | number | boolean | null>,
  path?: string,
): Promise<void> {
  try {
    await prisma.productAnalyticsEvent.create({
      data: { event, properties, path },
    })
  } catch (error) {
    console.error('[analytics:server-side] Failed to persist event:', event, error)
  }
}
