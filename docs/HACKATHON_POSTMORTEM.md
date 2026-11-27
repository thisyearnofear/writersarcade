# Hackathon Post-Mortem — Mezo Buildathon & AI Builder Hackathon 2026

> Written Nov 27, 2026, after both results landed. We entered both and placed
> in neither. This is the honest accounting of what won, why it won, and what
> is actually transferable — as opposed to what was never winnable in the
> first place. Feeds [VISION.md](./VISION.md) principle 5 (hackathons as
> timeboxed R&D) with evidence.

## TL;DR

The two losses are **different in kind**, and confusing them is the biggest
risk of this exercise:

- **Mezo was never winnable.** It is a DeFi-chain buildathon judged by the
  chain's core team, and every winner in both waves built protocol-depth
  DeFi for crypto-native users. A consumer media product using MUSD as a
  payment rail was structurally out of scope — no execution quality would
  have fixed that. The lesson is about *entry selection*, not craft.
- **The VR hack was winnable and we lost it on merit.** The track (AI 3D
  scene generation) was literally our product surface. The winners beat us
  on the judges' actual criteria — impact, generalizability, editing depth,
  and proof the output *works* — and the post-mortem there is about product
  substance, much of which transfers directly to the roadmap.

---

## Part 1 — Mezo Buildathon (Wave 1: did not place · Wave 2: did not place)

### What won

Wave 2, 163 projects, all 15 prize slots to DeFi ([announcement](https://x.com/MezoNetwork/status/2125295953330819311)):

| Place | Project | What it is |
|---|---|---|
| Top score | **Feasy** | BTC savings vault: pools BTC, borrows MUSD at Mezo's fixed rate, parks it in sMUSD, harvests the spread back into BTC. ERC-4626, rate-aware rebalancing, plus liquid veBTC/veMEZO sleeves. ([github](https://github.com/oynozan/feasy)) |
| Top 5 | **Doji** | Fixed-rate MUSD loans against locked veBTC with set repayment dates; lenders set rates, borrowers keep voting rights (also a Wave 1 winner) |
| Top 5 | **Janus** | Bribe market: veBTC holders bid MUSD for gauge votes (up to 5x boost), pay only after the boost lands; veMEZO holders pool locks and keep 90%. **Live on mainnet** |
| Top 5 | **Coil** | One-transaction leveraged MUSD troves in the user's own name, with a keeper that de-leverages near the redemption queue |
| Top 5 | **Deed** | Each MUSD loan becomes a vault NFT — sell the vault and the buyer takes collateral + debt; rescue auctions near liquidation |
| 2nd tier | mbLP, Microtrove, Lockless, TinyVault, Ferry, Mezher, Keel, Bustline, Envelope, Mezodot | All DeFi: lending, vaults, vote markets, leverage |

### Why they won and we didn't

1. **The judge is the buyer.** Mezo's core team judges, and what they are
   buying is *structural demand for MUSD/veBTC/veMEZO*: borrow volume,
   locked value, gauge utility. Every winner increases one of those numbers
   by construction. Our `ArcadeMusdFloat` held MUSD — passive custody, not
   demand. Nothing we built created a reason for anyone to borrow, lock, or
   vote.
2. **The winners' users are crypto-native.** veBTC holders, gauge voters,
   leverage traders. These users exist *today* on Mezo and have capital
   waiting. Our users (readers, writers) are not on Mezo and mostly don't
   know what a chain is — which is correct product design for us (crypto is
   invisible settlement) and exactly wrong for a chain buildathon.
3. **Depth compounds within a wave.** Feasy wasn't a contract — it was
   rate-aware rebalancing, oracle-bounded swaps, 7-day linearized payouts,
   plus a second liquid-veBTC product. Doji and Keel placed in *both* waves
   by going deeper each time. We spread the same hours across a float
   contract, bundling, Flynn concepts, and payment resilience — breadth in a
   contest that scores depth.
4. **Mainnet > testnet.** Janus was live on mainnet. We never deployed
   mainnet (scripts exist, gas unfunded). In a judging rubric about real
   protocol usage, that gap is disqualifying on its own.

### The honest verdict

We spent two waves learning what the first wave already told us: *"judges
reward MUSD held/routed through contracts, not checkout rails."* Wave 2's
strategy doc correctly diagnosed this and then tried to buy depth with
`ArcadeMusdFloat` — but a float is custody, and the winners were doing
**borrow/lend/vote market structure**. The distance between what we built
and what won was not incremental; it was categorical. The correct move after
the Wave 1 result was to walk away.

**Cost of the lesson:** two waves of build time on chain-specific depth
(splitter v2/v3, float contract, MEZO boost logic) that produces zero user
value in the product today.

**What we keep:** the MUSD rail as a payment option behind credits (costs
nothing to leave on), the payment-resilience work (receipt polling,
refunds, stall-aware fallback — that *is* product infrastructure), and the
receipt-level understanding of how ecosystem hackathons are scored.

---

## Part 2 — AI Builder Hackathon 2026 / Victoria VR (did not place)

### What won

€20k pool, judging criteria: **Impact 30%**, **Generalizability beyond the
demo 25%**, **Demo quality 25%**, **Technical depth 20%**
([winners announcement](https://www.victoriavr.com/news/ai-builder-hackathon-2026-meet-the-winners-building-the-future-of-ai-native-3d-8efc3eb7)):

| Place | Score | Project | What it is |
|---|---|---|---|
| 1st | 9.25 | **Theras AI** | Browser 3D world *editor*: natural language **plus traditional editing** — 700+ model library, terrain sculpting, reusable components, voice/file input, direct manipulation, Play mode |
| 2nd | 7.10 | **Sayplay** | Sentence → short playable 3D **game** with objectives/controls/rules. Predefined components + **deterministic game logic + automated checks so games are winnable**. Perfect Impact score. Share/replay/remix links |
| 3rd | 6.95 | **Aether** | Full world studio on its own open-source TS framework: generate/edit/test/share, direct manipulation, conversational editing — and an **automated playtesting bot that verifies a generated game can be completed** |
| 4th | 6.35 | **Refloor** | Vertical use case — home design: walk real rooms, open doors/cupboards, change materials, saved versions, undo, exports, **live collaboration** |
| 5th | 6.30 | **Draw3D** | Human-AI **iterative** CAD: sketches + voice + text refining step by step, bridging into FreeCAD/Blender — not one-shot generation |

### Why they won and we didn't

Score needed to place: **6.30**. We don't know our score, but the pattern of
what beat us is consistent across all five:

1. **Winners are editors; we submitted a generator.** Every single winner
   lets the user *directly manipulate* the result — terrain brushes,
   object dragging, material pickers, undo. Our only iteration path is
   another prompt (reshape). Judges weighing "Generalizability" (25%) saw
   tools people build with; we showed a slot machine that sometimes pays
   out a nice scene. This is the single biggest gap.
2. **Winners prove the output works; we assert it.** Sayplay uses
   deterministic logic + automated checks so games are winnable. Aether
   ships a *playtesting bot*. Our objective system is click-to-collect with
   no validation that a scene is traversable, completable, or coherent —
   and no measurement story. ("Measure, don't assume" was literally a
   section of our own writeup, applied to performance but not to gameplay.)
3. **Winners anchor a use case with a user; we anchored a technology.**
   Refloor = home design, Draw3D = CAD, Sayplay = casual games. Impact was
   30% of the score. Our submission led with "a writer with an article" in
   the problem statement — and then demonstrated a generic prompt-to-world
   demo with no article anywhere in it. **Our actual differentiation — the
   adaptation of a specific text — was absent from the submission.** We
   competed as a worse version of generic world builders instead of as the
   only adaptation engine.
4. **Asset richness is table stakes at the top.** Theras ships a 700+ model
   library. ~39% of our objects still render as primitives (the gap the
   Tripo plan addresses). At the top end, judges are comparing visual
   richness whether the rubric says so or not — it lands inside Demo
   Quality (25%).
5. **Gameplay depth.** Sayplay's games have objectives, controls, rules.
   Ours has glowing objects that check off. Even within "scene generation,"
   the winners' scenes *do* more.

### What we actually had that they didn't

Worth stating plainly, because it matters for the product even though it
didn't win the contest: the schema-contract planner (validated, repairable,
offline-capable), the no-account zero-friction entry, reshape-as-fork, and
Walk/Read/Watch as three renderings of one plan are genuinely unusual. None
of the winners do adaptation or multi-form rendering. The loss was not "our
technology is worse" — it was "we demonstrated a thin slice of a generic
surface instead of the thing that makes us different."

---

## Transferable lessons (both losses combined)

1. **Entry selection is the highest-leverage hackathon decision.** Before
   entering, ask: *is the judge the buyer, and are they buying what we
   naturally make?* Mezo: no, twice. Victoria VR: yes — and even then only
   if we present the product, not a tech demo. Rule: if the winning shape is
   predictable from the sponsor's incentives and it isn't our shape, don't
   enter.
2. **Never submit the generic version of the product.** If we enter a
   world-generation contest again, the demo is *article → world* — paste a
   real essay, watch it become a place, walk it, read it, watch it. That is
   a story no other entrant can tell. The lighthouse demo is a feature
   tour; adaptation is a narrative.
3. **Editing is not optional.** The market evidence (all five VR winners)
   and the product logic agree: one-shot generation impresses once, editing
   retains. The reshape prompt is the thin end — the roadmap version is
   direct manipulation of the ScenePlan (move objects, edit beats, rename
   characters) with the model as a collaborator, not a vending machine.
4. **Proof beats assertion.** Sayplay/Aether's validation story is
   transplantable at low cost: a headless "can the objective be completed"
   check over the ScenePlan graph before a world is marked completed, plus
   surfacing failure rates in the funnel we now instrument. Cheap, and it
   converts "it usually works" into a number.
5. **Depth within one surface beats breadth across surfaces.** Feasy went
   deep; winners of both contests shipped one polished loop. Our hackathon
   branches historically ship width (new chain, new modality, new surface).
   The funnel instrumentation shipped today exists precisely so the next
   depth-vs-breadth decision is made with data.

## Decision record (already encoded in VISION.md)

- Mezo: rail stays live, all depth frozen unless externally funded. ✅ correct, evidence now documented.
- VR hands: flag-gated view, no standalone roadmap. ✅ correct — none of the winners needed a headset to win a "VR" hackathon, which tells you where the value was.
- Tripo asset library: proceed — closes the primitive gap that is table stakes at the top end. ✅ confirmed by lesson 4.
- Editing/direct manipulation + completion validation: **promoted into the product roadmap** on the strength of this evidence (see VISION.md priority sequence — candidates for phases after funnel instrumentation).
