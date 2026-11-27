import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { config } from '@/lib/config'
import { DioramaLoader } from '@/components/scene/diorama-loader'
import { SceneGate } from '@/components/scene/scene-gate'
import { WorldStoryHeader } from '@/components/worlds/world-story-header'
import { WorldViewBeacon } from '@/components/worlds/world-view-beacon'
import { BUNDLED_SCENE_PAYMENT_REF } from '@/lib/scene-billing'
import type { ScenePlan } from '@/domains/games/services/scene-planner.service'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

interface ScenePageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ScenePageProps): Promise<Metadata> {
  const { slug } = await params
  const game = await prisma.game.findUnique({
    where: { slug },
    select: { title: true, scene: { select: { thumbnailUrl: true, sceneJson: true } } },
  })
  if (!game) return {}
  const sceneTitle = (game.scene?.sceneJson as { title?: string } | null)?.title
  const title = sceneTitle ? `${sceneTitle} — 3D world` : `${game.title} — 3D world`
  const images = game.scene?.thumbnailUrl ? [game.scene.thumbnailUrl] : undefined
  return {
    title,
    openGraph: { title, images },
    twitter: { card: 'summary_large_image', title, images },
  }
}

/**
 * Walk — the game's bundled scene as a step-in world. One object model: the
 * same ScenePlan also renders as panels (./comic) and title cards (./film)
 * through the shared view switcher. The pending/payment gate lives here; the
 * other two views redirect here when there is no completed scene yet.
 */
export default async function GameScenePage({ params }: ScenePageProps) {
  const { slug } = await params

  if (!config.features.sceneDiorama) notFound()

  const game = await prisma.game.findUnique({
    where: { slug },
    include: { scene: true },
  })
  if (!game) notFound()

  const scene = game.scene
  const ready = scene?.status === 'completed' && scene.sceneJson
  const sceneTitle = ready
    ? ((scene.sceneJson as { title?: string }).title ?? game.title)
    : game.title

  return (
    <div className="flex h-screen flex-col bg-black">
      <WorldViewBeacon worldSlug={game.slug} view="walk" genre={game.genre} surface="game-scene" />
      <WorldStoryHeader
        slug={game.slug}
        title={sceneTitle}
        prompt={game.tagline}
        ready={Boolean(ready)}
        active="walk"
        basePath={`/games/${game.slug}/scene`}
        backHref={`/games/${game.slug}`}
        backLabel={game.title}
      />
      <main className="min-h-0 flex-1">
        {ready ? (
          <DioramaLoader
            scene={scene.sceneJson as unknown as ScenePlan}
            slug={slug}
            hasThumbnail={Boolean(scene.thumbnailUrl)}
          />
        ) : (
          <SceneGate
            slug={slug}
            status={scene?.status ?? 'idle'}
            error={scene?.error}
            bundled={scene?.paymentRef === BUNDLED_SCENE_PAYMENT_REF}
          />
        )}
      </main>
    </div>
  )
}
