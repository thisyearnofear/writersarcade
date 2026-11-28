# Prompt → World — writersarcade

> **Strategic frame (see [VISION.md](./VISION.md)):** this is a hackathon
> writeup for the AI 3D Scene Generation / Victoria VR / Meta VR Start work.
> The durable asset is the schema-contract planner and the Walk/Read/Watch
> rendering of one `ScenePlan` — infrastructure for the adaptation spine.
> The hands-first WebXR layer is timeboxed competition work: after judging it
> becomes a flag-gated *view* of existing worlds, not a surface with its own
> roadmap. The Tripo asset-library opportunity below is endorsed independent
> of the contest — it is reusable spine infrastructure.

**Describe a place in plain language. Walk into it as an explorable 3D world.**

Live demo: https://writersarcade.vercel.app/worlds/a-lighthouse-on-a-cliff-at-dusk-its-beam-sweepi-l2vt
Code: https://github.com/thisyearnofear/writersarcade
Track: **AI 3D Scene Generation**

---

## The problem

Turning a sentence into a 3D scene is easy. Turning it into a *scene you can
explore* — with places to visit, objects that carry story, characters who
answer back, and a thread that leads somewhere — is not. Most "text-to-3D"
demos generate a mesh and stop. The result is a static object, not a place.

The other half of the problem is reachability. The tools that do generate
interactable scenes are research pipelines: a local notebook, a GPU, a
multi-step CLI. A writer with an article and no engineering time cannot use
any of them.

## What we built

Open the lighthouse. The sentence that made it is on the screen. Step in and
walk. The goal card carries Read and Watch for the same plan. Click a glowing
object and it checks off. Talk to the keeper. Type a second sentence — “make
it night and add the missing ship” — and a new world opens. The lighthouse at
this link stays. If that call fails, nothing changes.

That is the product. One sentence in, a walkable diorama out. No account, no
wallet, no credits, no GPU. The same lighthouse sentence opens the saved
world immediately. A different sentence still plans a new one.

Walk, Read, and Watch are three views of that one plan: the diorama, a comic
strip of its beats, and a title-card cut of the same sentences. Reading and
watching call no model and spend no credits.

The pipeline underneath is a **contract, not a prompt**:

```
plain-language prompt
  → ScenePlannerService   one structured-output call → validated ScenePlan
  → repair pass           clamps drift, recovers missing asset keys
  → ScenePlan JSON        zones, objects, NPCs, interactables, objective
  → React Three Fiber     walkable scene, click-to-inspect, talk-to-NPC
```

The LLM never emits geometry. It composes inside a Zod schema with enums and
bounds — mood, ground type, palette, object categories, primitives — and the
renderer assembles deterministically. A fixed 303-model CC0 asset library
(Kenney) supplies the visuals; anything unmatched falls back to a primitive
that is shaped by category.

(The game pipeline additionally runs a critique-and-revise pass — a second
structured call that scores the plan against the story and repairs it. The
standalone prompt path skips it deliberately: it would double a 50-second
wait, and the repair pass already covers the failure modes we measured.)

**The world has working logic, not just geometry.** Every scene carries a
goal derived from its own premise ("find the three keys to understanding why
the station stopped"). A quest card stays on screen: the goal, each thread
by name, and who you can talk to. Objective objects glow. Clicking one
checks it off. Clicking a character opens their dilemma. Finding every
objective completes the world.

**You can walk into it, and you can change it.** "Step in" is a first-person
view on a normal laptop: WASD, mouse look (Q and E turn if the browser will
not lock the pointer), the same click-to-inspect. Esc returns to orbit. A
headset still gets the WebXR entry when the browser reports one. Under the
title, a second prompt reshapes the world ("make it night and add the missing
ship") — one more structured call through the same repair path. On the
lighthouse that opens a new world, so this demo link stays. On any other
world it replaces the plan in place. The scene you are looking at stays up
until the new plan validates, so a failed reshape never blanks it.

## Four decisions that made it work

**1. The schema is the interface.** We tried free-form descriptions first;
the model invented objects that had no position, no size, and no category.
Constraining the vocabulary — `mood: dawn|day|dusk|night`, `ground:
grass|sand|snow|stone|water|meadow|void`, eight primitives, six categories
— moved the failure mode from "renders nothing" to "renders slightly wrong",
which is repairable.

**2. Repair drift, don't reject it.** Structured output does not reliably
honour numeric bounds. Anthropic (via fal) returned `y: -3` for a field
capped at `min(0)`, and six objectives for a field capped at five. Each
violation failed the whole parse and discarded a 40–60 second generation. A
repair pass now clamps numbers, truncates arrays, coerces unknown enum
values, and recovers a missing asset key from the object's own name —
*before* validation — while the schema the model sees stays strict, so the
model is still guided correctly.

**3. Derive the goal from the premise.** The planner is instructed to emit a
concrete objective from the story's central conflict, with
`objectiveIds` pointing at clickable objects. This is what separates a
diorama from a place: there is something to *do*.

**4. Measure, don't assume.** Our first two asset packs looked like they
would fix the "everything is a coloured box" problem. Measuring across 32
generated worlds showed they did not — coverage moved 55% → 51%. The gain was
diversity (40 → 67 distinct models used), not coverage. It took a
measurement-driven fix (the label-matching recovery pass) to move the number
that actually mattered.

## Engineering notes

**The model layer.** Every previously configured LLM route was rejected by
its provider (no subscription, invalid key, exhausted balance), which left
story generation failing in production. fal's `any-llm` became the primary
route. It is not OpenAI-compatible, so we borrow the AI SDK's OpenAI
provider and translate the wire format in a custom `fetch`: messages → a flat
prompt, `response_format` as a JSON string, fal's cumulative SSE → OpenAI
delta chunks, and `$ref` inlining (Anthropic rejects refs pointing outside
`$defs`).

**Rendering.** Image-based lighting is rendered *locally* from lightformers
via a cube camera, so the scene has something to reflect without downloading
an HDR — it works offline and in a sandboxed judging environment. Camera
distance is solved in screen space against the real viewport aspect, with
percentile clipping so one stray prop cannot shrink the scene.

**Assets.** Seven Kenney CC0 packs, 303 models. Adding the packs alone did
*not* raise coverage — the model simply had more to choose from and used it
(67 distinct models instead of 40), but the share of objects using a real
model stayed at ~53%. The fix was a recovery pass: when the planner names an
object but omits its asset key ("safety rail", "exit sign"), we match the
label against the manifest and recover the key. Coverage went 53% → 61%, and
an object the model hallucinated a key for is replaced rather than dropped.

**Loading states.** Generation takes 40–60 seconds. Instead of a spinner we
flick through a title reel of real artefact covers — comics, worlds, films
the platform has actually produced. The wait becomes a preview of the
product. One shared component, now used by the prompt surface, the game
generation overlay and the in-game 3D world gate.

## Hands-first VR (Meta VR Start update, Nov 2026)

The diorama is now a hands-first seated experience on Meta Quest via WebXR —
an additive layer over the same scene graph, not a port. Desktop orbit, Step
in, quest cards, NPC dialogue and thumbnail capture are unchanged outside a
session.

**Architecture.** `@react-three/xr` wraps the existing Canvas tree in a
single shared store (`components/scene/xr-store.ts`, kept on `globalThis` —
dev bundlers can instantiate the module twice, which would otherwise hand
the Enter VR button and the `<XR>` tree different stores). In-session, the
`Tabletop` group recentres the world and shrinks it to a ~1.1 m model village
floating at chest height 55 cm in front of the viewer — every prop stays
inside arm's reach, the airplane-seat test by design. `VRPlacard` is the
in-world counterpart of the DOM cards: goal + threads, inspected object, NPC
dialogue, completion state, and a "Leave VR" pinch target (DOM does not
render inside a headset). OrbitControls, the intro camera sweep and
thumbnail capture are disabled while `presenting`.

**Interaction.** A pinch lands on the same R3F pointer events a mouse click
uses (`onClick`, `onPointerMissed`), so glowing-object inspection, NPC
dialogue and quest-thread tracking work in-headset with no parallel input
layer — the competition's "hands-first end to end" requirement reuses the
code judges already saw working with a mouse.

**Emulator verification (IWER, localhost).** Two gotchas worth recording:
desktop Chrome ships a deviceless native `navigator.xr` that makes IWER
refuse to install its emulated runtime — the store force-installs it
(`installRuntime({ forceInstall: true })`) once the emulator device lands;
and the IWER DevUI starts **paused** — its session `requestAnimationFrame`
never fires until "activate play mode" is clicked, which presents as a black
headset view. With play mode on, we verified in-browser: session enter/exit
through our own button, both hands registered as `tracked-pointer` input
sources, the tabletop world, and the placard. Pinch-select was exercised
against the DevUI pose controls but pixel-perfect aiming in the emulator is
fiddly — worth a hardware pass before submission.

## What is real, and what is next

Live and working: plain language → explorable 3D world with a goal, an
objective, interactive objects and talking characters; a desktop first-person
walk; a follow-up sentence that reshapes the same world; one scene plan read
three ways — walked, read as a comic, watched as title cards; a shared
title-reel loading state; and the hands-first WebXR tabletop described above,
with a working session lifecycle on both the IWER emulator and any
`immersive-vr`-capable browser. The walk judges can use without a headset is
the "Step in" control.

Grass, meadow, sand, snow, stone, and water grounds use a baked tileable
PBR set (color, roughness, normal), tinted by the scene mood so a night
world does not sit on a noon lawn. Structure
and landmark fallbacks use oak, and props use iron; flora and characters
stay flat color.

Next: procedurally or AI-forged models for subjects with no CC0 equivalent
(the remaining ~39% of objects are still primitives), and per-object voice. A
reshape of the lighthouse saves a new world, so the demo link keeps the
scene this writeup describes.

## Tripo asset-expansion opportunity (verified Nov 26, 2026)

The Tripo account accessible through the existing Clawdy API key currently shows **18,900 credits available and
0 frozen** through the v3 balance endpoint. Do not commit the key or treat
that number as a budget constant; re-check `GET /v3/account/balance` before
batch work. Tripo's Agentic Canvas Workflow Challenge closed **Nov 27, 2026
at 23:59 UTC** — WritersArcade entered (see below). The durable product win
is not the contest — it is using the existing balance once to close the
scene planner's asset gap permanently.

### Account tiers verified in-product (Nov 27, 2026, via signed-in web session)

- The **web Studio account (`papaandthejimjams`) is on the Free plan**:
  200 monthly credits, **no Commercial Use, no Private Models**, 1 concurrent
  task, 15 exports (H2.5 only). The pricing page: **Pro £8/mo billed yearly**
  (£15 monthly) with 3,000 monthly credits, commercial use and private models;
  Max £28/mo yearly with 25,000 credits.
- **The Clawdy API-key account (18,900 credits) is almost certainly a
  different account** — the web account shows only the free 200. The licence
  follows whichever account generates the assets, so the API account's tier
  must be verified before any batch spend (`GET /v3/account/balance` plus
  whatever plan endpoint the v3 API exposes).
- Approximate per-asset credit costs from the in-product FAQ: HD generation
  15 (H2.5/H3.0/H3.1; 100 for H3.5), retopology 5, Smart UV 20, texture 10 —
  **~50 credits per production-ready asset** all-in. A curated ~100-asset
  library ≈ 5,000 credits.
- Partner code **K8FBC3** (Profile → Redeem Code): 500 bonus credits plus up
  to 60% off a first subscription, valid through Dec 31, 2026 — relevant if
  Pro is needed for commercial rights.

### Agentic Canvas — entered Nov 27, 2026, first-hand learnings

Entry submitted at ~23:44 UTC (15 min before deadline): **"Text-to-WebGLB:
Stylized Prop Production Line for Browser Game Worlds"**, use case game-dev,
public share link to a live canvas building a weathered lighthouse beacon
lamp. Judging Dec 2, 2026. What the first run taught:

- **Control mode gates every stage behind a confirmation click** — the agent
  drafts a step plan, executes one node, then waits. For deadline work,
  budget a click per node; there is no fire-and-forget mode visible in the
  default UI.
- **The agent self-revises — into a loop, if you let it.** Our run's first
  Smart Mesh output was rejected by the agent itself as insufficiently
  low-poly; it redrew the concept and regenerated — then did it again, and
  again. Three concept redraws later it had burned credits and wall-clock on
  aesthetic perfectionism while retopology, texturing, PBR and export sat
  untouched, one generation hard-failed mid-loop, and at 6 steps the agent
  went idle with the pipeline half-built. Self-revision is the behavior the
  judges reward, but it has no internal stopping rule.
- **Control mode means you are the producer, not the audience.** A single
  chat directive — "use the most recent successful mesh, proceed to
  retopology, do not redraw the concept again" — broke the loop immediately
  and the agent complied. Left alone, the agent optimizes quality on the
  first asset in the chain; shipping requires a human enforcing the
  definition of done. For batch library work this is the key operational
  fact: budget active supervision per asset, not fire-and-forget.
- **Generations can hard-fail** ("Generation failed. Please try again" on a
  Smart Mesh node). Failed tasks are refunded, but the retry is not always
  automatic — the canvas may sit idle until told how to proceed.
- **GLB export is subscription-gated — this is the real free-tier wall.**
  Our pipeline completed end-to-end through PBR (concept → Smart Mesh →
  retopology → texture → material maps, all visible in the shared canvas),
  but the final GLB export refused: "GLB export did not finish because it
  requires a subscription." The free tier's "15 exports (H2.5 only)" does
  not cover a retopologized PBR pipeline output. Consequence for the asset
  library: the credit math was never the constraint — **the export gate is
  what forces Pro (£8/mo yearly) before a single production asset can leave
  the tool**. Even the pilot cannot complete on free. The one exception to
  test later: whether a plain H2.5-tier generation (no retopology/PBR chain)
  exports within the free 15 — if so, low-fidelity background props could
  still be prototyped free, but anything production-quality cannot.
- **The node chain for our pipeline**: Generate Image (concept gate) →
  Smart Mesh → retopology → texture generation → PBR material maps → GLB
  export. The concept-image-first ordering is the cheap quality filter —
  2D iteration before any 3D credits are spent.
- **Share links are separate from the project URL** and must be explicitly
  set to "Anyone with the link" — the default is private. The submission
  form (Tally) validates the originality checkbox strictly; clicking the
  label text does not check it, the input itself must be clicked.
- **A 24-hour Canvas premium trial activates on first use** — relevant for
  batch-throughput planning.
- The web free tier's 200 credits ≈ 4 production-ready assets; canvas node
  costs mirror the equivalent Studio features, and failed tasks are refunded.
- Remaining weakness of the entry: no screenshot/video was uploaded to the
  form (time ran out fighting the checkbox validation); the share link
  itself carries the evidence.

**Tactical strategy:**

- **Do not generate per player or per world at runtime.** Generation latency,
  licensing questions, and cost would become part of the user path. Use
  Tripo once to build a curated expansion library, then serve static GLBs
  like the existing Kenney pack.
- **Start with one pilot asset** for a subject that currently falls back to
  a primitive. Prove prompt → GLB → compression → manifest registration →
  renderer placement before any batch spend. Note the pilot itself requires
  Pro: the Nov 27 run proved GLB export of a production pipeline output is
  subscription-gated, so even a single pilot asset cannot leave Tripo on
  the free tier.
- **Batch only high-frequency gaps.** First target list should come from
  planner misses and common prompt subjects: expressive NPCs, signage,
  vehicles, furniture, market/food objects, artifacts, and interior props.
  Avoid one-off objects that only fit a single demo world.
- **Price in supervision, not just credits.** The Nov 27 canvas run showed
  the agent loop-revising the first asset until a human intervened. Batch
  cost per asset is therefore credits *plus* a supervision round — plan for
  an operator (human or scripted) confirming stage gates and enforcing
  "good enough, proceed" per asset, or the library timeline stretches
  unpredictably.
- **Bake and compress.** Keep the offline guarantee: assets are committed or
  otherwise statically served, never fetched from Tripo at play time. Measure
  every accepted GLB after quantization/texture resize; reject or regenerate
  anything that cannot fit the scene budget.
- **Keep the fallback contract.** `assetKey` remains optional, primitives
  remain the guaranteed fallback, and planner repair must never depend on a
  Tripo asset existing.
- **Access without exposing the key.** Use `TRIPO_API_KEY` as a server-only
  secret in `.env.local` or the deployment environment. The owner already has
  a working Tripo key configured for Clawdy; copy that value through the
  private secret path or create a new key in Tripo Console. Never commit it
  and never expose it through `NEXT_PUBLIC_` — generation must run in a
  server route, script, or offline asset job, not browser code.
- **Confirm plan/license before production use.** Tripo free-tier outputs are
  described as public/non-commercial; the API balance alone does not prove
  commercial rights. Verify the subscription tier in Tripo Studio before
  shipping generated assets in paid user worlds.

The entered workflow is a narrow original pipeline — **scene asset gap →
concept/reference → Smart Mesh → retopology/Smart UV/PBR → compressed GLB →
manifest registration** — not a template and not the whole prompt-to-world
product. For future canvas waves: the same pipeline, re-run per asset
category, is the reusable batch template the library strategy needs.

## Licence and attribution

Application code: MIT. All 3D models are Kenney, CC0 (public domain) —
credits in `THIRD_PARTY_NOTICES.md`. Ground maps, and the oak and iron maps
on fallback primitives, were generated in PBRgen under a Pro commercial
licence and shipped as static files; the app does not call PBRgen when a
judge opens a world. Design prior art is credited in
`docs/DIORAMA_RESEARCH.md` (three.ws, SceneTeller, SceneCraft, Holodeck,
OptiScene).
