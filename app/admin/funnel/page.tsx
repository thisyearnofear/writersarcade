import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getActor } from '@/services/auth'
import { ProductFunnelService } from '@/services/product-funnel.service'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Product funnel',
  description: 'Creation, engagement, world and purchase funnel — the numbers every prioritization decision reads from.',
  robots: { index: false, follow: false },
}

function pct(value: number | null): string {
  return value === null ? '—' : `${Math.round(value * 100)}%`
}

function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-white/10 bg-white/5 p-5">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-white/60">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="text-sm text-white/70">
        {label}
        {hint && <span className="ml-2 text-xs text-white/40">{hint}</span>}
      </span>
      <span className="font-mono text-sm font-semibold text-white">{value}</span>
    </div>
  )
}

function BarTable({ rows, empty }: { rows: [string, number][]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-white/40">{empty}</p>
  const max = Math.max(...rows.map(([, v]) => v), 1)
  return (
    <div className="space-y-1.5">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center gap-3">
          <span className="w-28 truncate text-xs text-white/60">{label}</span>
          <div className="h-4 flex-1 overflow-hidden rounded bg-white/10">
            <div className="h-full rounded bg-brand" style={{ width: `${(value / max) * 100}%` }} />
          </div>
          <span className="w-10 text-right font-mono text-xs text-white">{value}</span>
        </div>
      ))}
    </div>
  )
}

export default async function AdminFunnelPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>
}) {
  const actor = await getActor()
  if (!actor) redirect('/')
  if (!actor.user.isAdmin) redirect('/')

  const { days: daysParam } = await searchParams
  const days = Math.min(Math.max(parseInt(daysParam ?? '30', 10) || 30, 1), 90)
  const report = await ProductFunnelService.getReport(days)

  const e = report.events
  const w = report.worlds
  const p = report.purchases

  const shareRows = Object.entries(report.segments.shareByChannel).sort((a, b) => b[1] - a[1])
  const refRows = Object.entries(report.segments.viewsByReferrer).sort((a, b) => b[1] - a[1])
  const formRows = Object.entries(report.worlds.viewsByForm).sort((a, b) => b[1] - a[1])

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Product funnel</h1>
          <p className="mt-1 text-sm text-white/50">
            Last {days} days · {new Date(report.window.start).toLocaleDateString()} →{' '}
            {new Date(report.window.end).toLocaleDateString()}
          </p>
        </div>
        <nav className="flex gap-2 text-xs">
          {[7, 30, 90].map((d) => (
            <Link
              key={d}
              href={`/admin/funnel?days=${d}`}
              className={
                d === days
                  ? 'rounded-full bg-white px-3 py-1 font-semibold text-black'
                  : 'rounded-full bg-white/10 px-3 py-1 text-white/70 hover:text-white'
              }
            >
              {d}d
            </Link>
          ))}
        </nav>
      </div>

      <div className="space-y-5">
        <Section title="Creation funnel — article/copy → playable story">
          <Row label="Preview started" value={e.article_preview_started} />
          <Row label="Preview succeeded" value={e.article_preview_succeeded} hint={`${pct(report.conversion.previewSuccessRate)} of starts`} />
          <Row label="Payment started" value={e.payment_started} />
          <Row label="Payment succeeded" value={e.payment_succeeded} hint={`${pct(report.conversion.paymentSuccessRate)} of starts`} />
          <Row label="Game generated" value={e.game_generated} hint={`${pct(report.conversion.generationFromPaymentRate)} of payments`} />
          <Row label="Play clicked" value={e.play_clicked} hint={`${pct(report.conversion.playStartRate)} of generated`} />
          <Row label="Story completed" value={e.story_completed} hint={`${pct(report.conversion.completionRate)} of plays`} />
        </Section>

        <Section title="Prompt → World — the free entry point">
          <Row label="Build started" value={w.events.world_build_started} />
          <Row label="Build succeeded" value={w.events.world_build_succeeded} hint={`${pct(w.buildSuccessRate)} of starts`} />
          <Row label="Build failed" value={w.events.world_build_failed} />
          <Row label="World viewed" value={w.events.world_viewed} />
          <Row label="Stepped in (first person)" value={w.events.world_step_in} hint={`${pct(w.stepInRate)} of views`} />
          <Row label="Reshape submitted" value={w.events.world_reshape_submitted} />
          <Row label="Illustrate this story clicked" value={w.events.world_adaptation_started} hint={`${pct(w.adaptationRate)} of views — the free→paid conversion`} />
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="mb-2 text-xs text-white/50">Views by form — which rendering do people use?</p>
            <BarTable rows={formRows} empty="No world views yet in this window." />
          </div>
        </Section>

        <Section title="Sharing & expansion">
          <Row label="Share clicked" value={e.share_clicked} />
          <Row label="Ownership clicked" value={e.ownership_clicked} />
          <Row label="Make another clicked" value={e.make_another_clicked} />
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="mb-2 text-xs text-white/50">Shares by channel</p>
            <BarTable rows={shareRows} empty="No shares yet in this window." />
          </div>
        </Section>

        <Section title="Purchases — the credit economy">
          <Row label="Purchase started" value={p.events.credits_purchase_started} />
          <Row label="Purchase completed" value={p.events.credits_purchased} hint={`${pct(p.completionRate)} of starts`} />
          <Row label="Total credits sold" value={p.totalCredits} />
          <Row label="Total revenue" value={dollars(p.totalAmountCents)} />
          {Object.keys(p.byRail).length > 0 && (
            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="mb-2 text-xs text-white/50">By rail</p>
              {Object.entries(p.byRail).map(([rail, data]) => (
                <Row
                  key={rail}
                  label={rail}
                  value={`${data.count}× · ${data.credits}cr · ${dollars(data.amountCents)}`}
                />
              ))}
            </div>
          )}
        </Section>

        <Section title="Attribution — where world viewers arrive from">
          <BarTable rows={refRows} empty="No attributed world views yet. ?ref= links (embeds, Flynn, shares) will appear here." />
          <p className="mt-3 text-xs text-white/40">
            Rows without a <code className="text-white/60">?ref=</code> parameter count as direct.
          </p>
        </Section>
      </div>

      <p className="mt-8 text-center text-xs text-white/30">
        JSON: <code>/api/admin/analytics/funnel?days={days}</code> · volume ratios, not unique-user conversion
      </p>
    </main>
  )
}
