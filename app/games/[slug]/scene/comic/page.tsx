import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { config } from '@/lib/config'
import { asStorySource, beatsFromScene } from '@/lib/story-beats'
import { WorldStoryHeader } from '@/components/worlds/world-story-header'
import { WorldViewBeacon } from '@/components/worlds/world-view-beacon'
import { StoryComic } from '@/components/worlds/story-comic'

export const dynamic = 'force-dynamic'

interface SceneComicPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: SceneComicPageProps): Promise<Metadata> {
  const { slug } = await params
  const game = await prisma.game.findUnique({
    where: { slug },
    select: { title: true, tagline: true },
  })
  if (!game) return {}
  return {
    title: `${game.title} — read`,
    description: game.tagline.slice(0, 200),
  }
}

/**
 * Read — the game's bundled scene as comic panels. One object model: this is
 * the same beatsFromScene reading the standalone /worlds comic uses, over the
 * same ScenePlan type. Games generated before bundling (or with a scene still
 * pending) have no panels to read, so they go back to the walk view, which
 * owns the pending/payment gate.
 */
export default async function GameSceneComicPage({ params }: SceneComicPageProps) {
  const { slug } = await params

  if (!config.features.sceneDiorama) notFound()

  const game = await prisma.game.findUnique({
    where: { slug },
    include: { scene: true },
  })
  if (!game) notFound()

  const source =
    game.scene?.status === 'completed' && game.scene.sceneJson
      ? asStorySource(game.scene.sceneJson)
      : null
  if (!source) redirect(`/games/${slug}/scene`)

  return (
    <div className="flex h-screen flex-col bg-black">
      <WorldViewBeacon worldSlug={game.slug} view="read" genre={game.genre} surface="game-scene" />
      <WorldStoryHeader
        slug={game.slug}
        title={source.title || game.title}
        prompt={game.tagline}
        ready
        active="read"
        basePath={`/games/${game.slug}/scene`}
        backHref={`/games/${game.slug}`}
        backLabel={game.title}
      />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <StoryComic slug={game.slug} beats={beatsFromScene(source, { prompt: game.tagline })} />
      </main>
    </div>
  )
}
