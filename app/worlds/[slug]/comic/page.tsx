import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { asStorySource, beatsFromScene } from '@/lib/story-beats'
import { WorldStoryHeader, WorldStoryPending } from '@/components/worlds/world-story-header'
import { WorldViewBeacon } from '@/components/worlds/world-view-beacon'
import { StoryComic } from '@/components/worlds/story-comic'
import { IllustrateStoryCta } from '@/components/worlds/illustrate-story-cta'

export const dynamic = 'force-dynamic'

interface WorldPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: WorldPageProps): Promise<Metadata> {
  const { slug } = await params
  const world = await prisma.world.findUnique({
    where: { slug },
    select: { title: true, prompt: true },
  })
  if (!world) return {}
  return {
    title: `${world.title} — read`,
    description: world.prompt.slice(0, 200),
  }
}

export default async function WorldComicPage({ params }: WorldPageProps) {
  const { slug } = await params
  const world = await prisma.world.findUnique({ where: { slug } })
  if (!world) notFound()

  const source = world.status === 'completed' ? asStorySource(world.sceneJson) : null
  const ready = Boolean(source)

  return (
    <div className="flex h-screen flex-col bg-black">
      <WorldViewBeacon worldSlug={world.slug} view="read" genre={world.genre} />
      <WorldStoryHeader
        slug={world.slug}
        title={world.title}
        prompt={world.prompt}
        ready={ready}
        active="read"
      />
      <main className="min-h-0 flex-1 overflow-y-auto">
        {source ? (
          <>
            <StoryComic slug={world.slug} beats={beatsFromScene(source, { prompt: world.prompt })} />
            <div className="mx-auto w-full max-w-2xl px-4 pb-10">
              <IllustrateStoryCta slug={world.slug} prompt={world.prompt} />
            </div>
          </>
        ) : (
          <WorldStoryPending status={world.status} error={world.error} />
        )}
      </main>
    </div>
  )
}
