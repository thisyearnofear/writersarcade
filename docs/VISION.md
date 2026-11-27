# WritersArcade — Vision, Positioning & Strategy

> **Status: the north-star doc.** Last major revision: Nov 27, 2026, after a
> landscape scan of the prompt-to-game, world-generation, AI-media, publisher
> tooling and messaging-agent markets (sources at the bottom). Feature and
> hackathon docs describe *what exists*; this doc decides *what gets built and
> why*. When a hackathon doc or feature plan conflicts with this doc, this doc
> wins.

## North star

**Published prose is latent interactive IP.** Every article, essay and post is
a game, a comic, a film and a world waiting to happen — and the writer should
own a piece of what it becomes.

WritersArcade is **the adaptation engine**: it takes a *specific* piece of
writing and faithfully transforms it into playable, readable, watchable and
walkable forms, with provenance back to the source and revenue flowing back to
the writer.

## The product spine

One object model. Everything hangs off it:

```
Source            Adaptation               Forms                  Distribution         Economy
────────          ──────────────────────   ────────────────────   ──────────────────   ─────────────────
article URL /     one validated contract   game  (interactive     embeds + ?ref        credits are the
pasted prose /    (ScenePlan/StoryPlan:    comic player)          share links          only user-facing
marketing copy →  beats, characters,  →    comic (Read view)  →   Flynn (messaging) →  currency; chains
any text          zones, objects, NPCs,    film  (Watch view)     Farcaster/social     are settlement
                  objective)               world (Walk view)      open web / OG        rails, invisible
                                           (VR = view of world)                        to the reader
```

Principles of the spine:

1. **The Adaptation is the asset.** Comic, film, world and VR are *views* of
   one adaptation, never separate pipelines. `lib/story-beats.ts` already
   compiles a `ScenePlan` into ordered beats — Read/Watch render existing
   data without a model call. Finish this direction: one plan type, every
   game automatically gets every form.
2. **Adaptation fidelity is the differentiator.** The output is visibly *made
   from this text*, not generated from a vibe. Attribution to the writer is
   product surface, not metadata.
3. **Forms are ordered by leverage, not spectacle.** Interactive story first
   (cheap, fast, core), film second (the share object — video is commoditized,
   buy the cheapest adequate provider), world third (the wow — expensive, a
   differentiator), VR last (demo surface only, additive or absent).
4. **Crypto is invisible settlement.** Credits are the only user-facing
   currency (1 credit = $0.10). Base/writer-coins/Mezo are rails behind the
   same credits abstraction. A reader should never need to know a chain exists.

## Landscape evidence (Nov 2026 scan)

What the market scan established — each item links to its source:

**Prompt-to-game is a red ocean with funded incumbents.**
- Astrocade: **10M monthly players, 220M monthly sessions, 100k+ games**,
  $56M from Sequoia/Nvidia/Google AI Futures, iOS launched, MCP server so
  coding agents publish into its feed. Positions itself as "a new kind of
  YouTube" for interactive content. ([GamesBeat, Oct 2026](https://gamesbeat.com/astrocade-hits-10m-monthly-players-for-its-ai-assisted-ugc-casual-games-platform/))
- Rosebud: 1M+ creators, 2.5M games, browser-native, X-playables, Steam export.
- Roblox (Build), Meta (Horizon Create/Studio) and Google (Playground) all
  shipped prompt-to-game between July–Oct 2026.
  ([Naavik, prompt-to-game platform analysis](https://naavik.substack.com/p/prompt-to-game-is-here-which-platforms))
- **Implication: do not compete on "prompt → generic game."** These platforms
  have feeds, distribution and data flywheels we cannot match. They also all
  share the same gap: *no source text, no author, no adaptation fidelity*.

**World generation is commoditizing fast.**
- World Labs Atlas/Marble: public API turning text/images/video into navigable
  3D worlds, splat→mesh export, Blender integration. Meta WorldGen and Google
  Genie target the same space. ([worldlabs.ai/atlas](https://worldlabs.ai/atlas))
- Meta's own VR-on-ramp is now a *web pipeline* (v0 + WebXR scaffolding) — our
  browser-native, no-install bet is validated, but even Meta treats WebXR as a
  scaffold, not a moat. ([Meta dev blog](https://developers.meta.com/vr/blog/build-for-meta-vr-with-v0-by-vercel/))
- **Implication: the world renderer is not the moat.** What the world is *made
  from* (a specific writer's text, with its beats and voice) is. Asset quality
  matters (the ~39% primitive-object gap the Tripo library addresses) but as
  polish, not as core technology.

**AI video is a commodity input.**
- Prices collapsing (median 8s clip ~$0.87 and falling); native audio is table
  stakes; Sora's shutdown proves providers churn.
  ([agentscamp comparison](https://agentscamp.com/guides/comparisons/best-ai-video-generators-2026))
- **Implication:** our provider-independent fallback chain
  (`fal H3 → Runware → Luma → Replicate`) is the correct architecture. Video is
  the share-object upsell; never a core investment.

**Standalone AI comic tools are dying.**
- Dashtoon Studio — the best-known story→comic tool — **shut down Aug 2026**,
  pivoting to AI video micro-drama. ([TabStory](https://www.tabstory.net/blog/dashtoon-studio-shut-down-alternatives-2026))
- **Implication:** comics do not sustain a business alone. Ours is a *view* of
  the adaptation, not the product — correct as designed.

**The validated, paying market is publisher engagement.**
- Three Noodles sells white-label "article → interactive games/quizzes"
  embedded at **AP, News Corp, USA Today/Gannett, PBS**. ([threenoodles.com](https://threenoodles.com/))
- Tempora Studio sells newsroom-games-as-SaaS on the traffic-collapse premise:
  Google referrals to publishers fell **−33% YoY** and **69% of news searches
  end with zero clicks**. Publishers need owned habit loops; games are the
  proven format (NYT Games is the archetype). ([tempora.studio](https://tempora.studio/))
- **Implication:** "turn articles into games for publishers" is a market with
  demonstrated buyers. Their formats are shallow (quizzes/polls) — no
  narrative depth, no persistent artifact, no ownership, no worlds. That gap
  is ours. Even while consumer-first, a small number of publisher pilots is
  the cheapest test of willingness-to-pay.

**Messaging-native distribution is validated but gatekeeper-taxed.**
- Consumer agents are moving into SMS/iMessage/WhatsApp; Spectrum exists
  precisely to multiplex those channels from one agent loop. iMessage carries
  platform fees and Apple gatekeeper risk.
  ([MarkTechPost on Photon Spectrum](https://www.marktechpost.com/2026/04/22/photon-releases-spectrum-an-open-source-typescript-framework-that-deploys-ai-agents-directly-to-imessage-whatsapp-and-telegram/))
- **Implication:** Flynn's *behavior* (text a link, get a playable story back)
  is validated. The iMessage *channel* is the fragile part. Flynn is mothballed
  (zero usage at nonzero cost) — the agent logic stays, revival goes to
  WhatsApp/Telegram first, gated on cost-per-attributed-play.
  See [IMESSAGE_AGENT.md](./IMESSAGE_AGENT.md).

**Platform risk upstream: Paragraph is pivoting.**
- Paragraph absorbed Mirror, and its own positioning has shifted toward a
  B2B "media engine for companies" (AI-generated posts/newsletters/campaigns).
  Writer coins exist but are not the center of the company's future.
  ([paragraph.com](https://paragraph.com/articles/writer-coins))
- **Implication:** treat Paragraph as *one source adapter*, not the platform.
  The adaptation engine must accept any URL or pasted prose as a first-class
  source (it mostly does — keep it that way, and do not deepen
  Paragraph-specific coupling).

## Positioning

| Cluster | What they do | What they lack | Our edge |
|---|---|---|---|
| Astrocade / Rosebud / Roblox Build / Horizon Create | prompt → generic hypercasual game + feed | No source text, no author, no fidelity, no writer economics | Adaptation: output made *from* a specific text, provenance + revenue to the writer |
| Hidden Door | licensed author-IP story worlds | Closed studio model, big-IP deals, not self-serve, not articles | Self-serve, any article, minutes not contracts |
| Three Noodles / Tempora Studio | publisher B2B engagement games | Shallow formats (quizzes), no artifact, no ownership, no worlds | Narrative depth + persistent ownable artifact + multi-form rendering |
| World Labs / Meshy / Tripo | world/object generation tech | No narrative, no authorship, no distribution | We consume this layer as a commodity input |
| AI comic tools | story → comic rendering | Dying standalone (Dashtoon), no interactivity, no economy | Comic is one view; the adaptation economy is the product |

**The moat is the adaptation contract**: a specific piece of writing,
faithfully transformed into multiple forms, with provenance and revenue
flowing back to the writer. Everything else — models, meshes, video, chains —
is a swappable input.

## Strategy principles

1. **One front door.** Collapse `/studio`, `/generate` and the `/worlds`
   creation surface into one flow: paste a URL or text → preview → generate.
   `/worlds` survives as the *world view* of an artifact and the no-account
   demo — not as a competing product identity.
2. **One object model.** Game generation and world generation produce/consume
   the same plan type. No new form ships unless it renders the adaptation
   contract.
3. **One economy.** Credits are the single user-facing currency. No new chain
   integration without a paying or granting counterparty. sMUSD vault yield /
   prize tournaments stay frozen unless explicitly funded.
4. **Distribution beats modality.** The constraint is not another output
   format — the production audit (Nov 9: 51 games, 2 total plays) says the
   constraint is proven demand. Embeds, `?ref=` attribution, Resonance
   analytics and share objects are core product, not marketing.
5. **Hackathons are timeboxed R&D, not roadmap.** Enter only when the build
   is something the spine already needs (the Tripo asset-library plan is the
   model: the contest is incidental, the asset pipeline is the prize). Every
   hackathon surface gets a documented kill/keep decision within two weeks of
   judging. Evidence base: [HACKATHON_POSTMORTEM.md](./HACKATHON_POSTMORTEM.md) —
   what won the Mezo Buildathon and AI Builder Hackathon 2026, and why we
   placed in neither.
6. **Measurement before expansion.** One funnel — starts → completions →
   shares → creations → purchases — sliced by source and form, drives every
   prioritization decision. Instrument first, then build.

## What we are not doing

- A consumer game feed or generic prompt-to-game platform (Astrocade's war).
- World-generation technology (World Labs' war) — we consume it.
- DeFi depth: treasury yield loops, prize tournaments, ve-token mechanics.
- VR-first or headset-dependent experiences — VR is an optional view.
- A standalone comic generator.
- New sponsor/chain surfaces that do not render the adaptation contract.

## Consolidation decisions (Nov 27, 2026)

- **Flynn: mothballed, not deleted.** iMessage dependency (Photon managed
  lines) was a recurring cost with zero measured usage. Agent logic stays in
  `apps/imessage-agent/`; the revival path is documented in
  [IMESSAGE_AGENT.md](./IMESSAGE_AGENT.md). First revival target if the core
  loop proves out: WhatsApp/Telegram (no Apple tax), gated on a
  cost-per-attributed-play budget.
- **Mezo: concluded hackathon, frozen rail.** Wave 2 judging closed Nov 23.
  The MUSD rail stays live as a payment option behind credits;
  `ArcadeMusdFloat` remains the auditable float. No further Mezo-specific
  depth unless Mezo funds it. History: [HACKATHONS_ARCHIVE.md](./HACKATHONS_ARCHIVE.md).
- **Victoria VR / AI Builder + Meta VR Start: timeboxed.** The hands-first
  tabletop layer reuses the same scene graph — correct as additive. After
  judging, VR becomes a flag-gated view, not a surface with its own roadmap.
- **Tripo asset library: keep.** One-time batch generation of a curated GLB
  library closes the ~39% primitive gap and is reusable by every world. This
  is infrastructure for the spine, not contest work. Licensing must be
  verified before commercial use.
- **Daily Challenge / BasePaint / Inco: keep, do not expand.** The daily
  ritual is aligned retention surface, but no further investment until the
  funnel shows it drives return visits.

## Priority sequence

1. ✅ **Instrument the funnel end-to-end** — shipped Nov 28, 2026. Worlds +
   purchase tracking, server-side events, `/admin/funnel` dashboard with
   7/30/90-day windows. Every later decision reads from this.
2. ✅ **Unify the object model** — shipped Nov 28, 2026. One `ScenePlan` type
   already served both pipelines; now every game scene renders walk/read/watch
   through the shared views (`/games/[slug]/scene`, `/scene/comic`,
   `/scene/film`) at zero extra generation cost. Deliberately not done: merging
   the `World`/`GameScene` tables (lifecycle-different, additive-migration
   cost, nothing user-facing blocked).
3. ✅ **One front door** — core shipped Nov 28, 2026. `/worlds` accepts pasted
   articles (8k chars); "Illustrate this story" continues into `/generate` by
   world-slug handoff; `world_adaptation_started` measures the free→paid
   conversion. Remaining: conversion threading into the Game row (joinable by
   `promptText` for now), optional `World.sourceUrl` provenance column.
4. **Distribution hardening**: embeds, OG cards, `?ref=` attribution, share
   objects (the film montage is the strongest one — make it cheap and fast).
5. **Prove willingness-to-pay**: 1–2 publisher/creator pilots using the
   existing pipeline (white-label or semi-white-label). The market evidence
   says buyers exist; the question is whether our depth commands a premium
   over quiz-grade tools.
6. Only then: revive distribution agents (Flynn on cheaper channels) and
   expand ritual surfaces, each gated on funnel evidence.

> ⚠️ **Production blocker (found Nov 28, 2026):** `POST /api/worlds` returns
> 502 on every request in production — the free front door is down. GET
> endpoints and the DB are healthy; evidence points to the planner's paid
> provider credentials (missing or exhausted key in the Vercel prod env —
> consistent with earlier "insufficient credit" live-test failures), not code.
> Priorities 1–3 cannot convert anyone until this is fixed. Owner decision:
> re-fund the provider or consciously pause the free tier — do not pour
> distribution effort into a broken door.

## Sources

- [GamesBeat — Astrocade hits 10M monthly players](https://gamesbeat.com/astrocade-hits-10m-monthly-players-for-its-ai-assisted-ugc-casual-games-platform/) (Oct 2026)
- [Astrocade iOS launch + MCP](https://www.astrocade.com/blog/astrocade-now-on-ios)
- [Naavik — Prompt-to-game platforms](https://naavik.substack.com/p/prompt-to-game-is-here-which-platforms)
- [Rosebud](https://rosebud.ai/)
- [World Labs — Atlas](https://worldlabs.ai/atlas)
- [Meta — Build for Meta VR with v0](https://developers.meta.com/vr/blog/build-for-meta-vr-with-v0-by-vercel/)
- [AgentsCamp — AI video generator comparison 2026](https://agentscamp.com/guides/comparisons/best-ai-video-generators-2026)
- [TabStory — Dashtoon Studio shutdown](https://www.tabstory.net/blog/dashtoon-studio-shut-down-alternatives-2026)
- [Three Noodles](https://threenoodles.com/)
- [Tempora Studio](https://tempora.studio/)
- [MarkTechPost — Photon Spectrum](https://www.marktechpost.com/2026/04/22/photon-releases-spectrum-an-open-source-typescript-framework-that-deploys-ai-agents-directly-to-imessage-whatsapp-and-telegram/)
- [Paragraph — Writer Coins](https://paragraph.com/articles/writer-coins)
