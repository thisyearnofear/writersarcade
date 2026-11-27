# Architecture

## Overview

writersarcade is the adaptation engine for published writing: a specific article, essay or post becomes a playable story, comic, film and walkable world — views of one adaptation — with provenance and revenue flowing back to the writer. On-chain rails (writer coins on Base, MUSD on Mezo) are invisible settlement behind the credits economy. Strategy and positioning: [VISION.md](./VISION.md).

## System Architecture

### Dual-Product System

```
Article URL
  │
  ├─ Quick Games (MVP)
  │   └─ Generate → Play → Mint
  │
  └─ Asset Marketplace
      └─ Decompose → Edit/Compose → Generate → Mint
```

### Technology Stack

**Frontend**: Next.js 16 (App Router) + TypeScript + TailwindCSS + Framer Motion  
**Web3**: wagmi + viem + RainbowKit / WalletConnect  
**Backend**: Next.js API routes + Prisma + PostgreSQL  
**AI**: OpenAI/Anthropic (ai-sdk); Venice AI + Modal + Netmind (image generation)  
**Storage**: IPFS (Pinata primary, Grove metadata fallback)  
**Access Control**: Inco confidential compute (on-chain encrypted secret panels via euint256 handles + attested decrypt)  
**Impact**: Hypercerts (AT Protocol impact certificates) — deprecated / not actively maintained

### Project Structure

```
writarcade/
├── app/                    # Next.js App Router
│   ├── api/                # API routes (environment-agnostic)
│   ├── mini-app/           # Farcaster mini-app
│   └── games/              # Web app routes
├── components/             # Shared React components
├── contracts/              # Solidity contracts (Foundry)
│   └── openzeppelin-contracts/  # Vendored OpenZeppelin source (build artifact)
├── docs/                   # Architecture, features, roadmap

├── domains/                # Business logic by domain
│   ├── games/              # Game generation & management
│   ├── assets/             # Asset creation & marketplace
│   ├── payments/           # Payment processing (Strategy Pattern + Factory)
│   ├── content/            # Article processing
│   └── users/              # User management
├── hooks/                  # Custom React hooks
│   └── useMezoBalance.ts   # On-chain MEZO balance detection
├── lib/                    # Cross-cutting infrastructure
│   ├── basepaint/          # Daily Challenge & BasePaint source layer
│   ├── config.ts           # Central config (API keys, feature flags)
│   ├── contracts.ts        # On-chain contract helpers
│   ├── daily-challenge/    # Daily Challenge session & modifier logic
│   ├── integrations/       # Third-party integration modules
│   │   ├── etherfuse.ts    # Fiat onramp (credits) — deprecated
│   │   ├── hypercerts.ts   # Impact certificates — deprecated
│   │   ├── superrare.ts    # NFT collectibles — deprecated
│   │   └── tenderly.ts     # Transaction simulation
│   ├── paragraph-sdk.ts    # Paragraph.xyz article fetching
│   ├── wallet/             # Wallet abstraction + chain config
│   └── writer-coins.ts     # Writer coin registry & pricing
├── prisma/                 # Database schema
├── public/                 # Static assets
├── scripts/                # Operational scripts
│   ├── deploy/             # Deployment scripts (Base, Mezo, API, goldsky)
│   ├── cron/               # Daily challenge cron + systemd unit
│   ├── maintenance/        # Data migrations, repairs, debugging tools
│   └── ci/                 # CI helpers, git hooks, setup verification
└── services/               # Domain-adjacent services moved from lib/
    ├── analytics.ts        # Event tracking
    ├── auth.ts             # Authentication helpers (actor resolution)
    ├── error-handler.ts    # User-facing error formatting
    └── rate-limit.ts       # API rate limiting
```

### API Response Standardization

API routes use `lib/api-response.ts` helpers (`ok`, `fail`, `notFound`, `unauthorized`, `paginated`, `forbidden`, `serverError`) for consistent JSON contracts. Money-moving routes (`/api/credits/spend`, `/api/payments/verify`) have been migrated to these helpers and return stable machine-readable `code` values (e.g. `SPEND_CONFLICT`, `PAYMENT_HASH_CONFLICT`). Remaining routes are being migrated incrementally.

```ts
import { ok, fail, notFound, unauthorized, paginated } from '@/lib/api-response'

// Success
return ok({ gameId: '...' })

// Error with status and machine-readable code
return fail('Insufficient credits', 402, { code: 'INSUFFICIENT_CREDITS' })

// Paginated list
return paginated(items, total, { limit, offset })
```

### Request Deduplication

`lib/request-dedup.ts` provides in-process promise sharing for single-instance routes:

```ts
const data = await deduplicate('games:featured', () =>
  prisma.game.findMany({ where: { featured: true } })
)
```

For serverless environments where multiple Vercel instances may process the same paid generation concurrently, `lib/generation-lock.ts` adds a **Postgres-backed shared lock** (`GenerationLock`):

```ts
import { withSharedGenerationLock } from '@/lib/generation-lock'

const gameData = await withSharedGenerationLock(lockKey, () => GameAIService.generateGame(...))
```

- Deterministic lock key per request (mode, URL, genre, difficulty, actor, payment id)
- Waiters poll until the owner completes or the lease expires
- Completed results are retained for 24h, so duplicate requests return the cached result without re-running AI
- Expired or failed locks can be safely taken over by a new request

### AI Generation Caching + Dedup

`lib/ai-cache.ts` provides:
- `buildGenerationCacheKey()` — deterministic key from URL + genre + difficulty + mode, scoped to `actorId` or a specific `paymentId` so paid generations cannot collide or duplicate
- `getCachedGeneration()` / `setCachedGeneration()` — 24h TTL in-process cache via shared `lib/cache.ts`
- `deduplicateGeneration()` — cross-instance deduplication using `withSharedGenerationLock`, so concurrent identical requests across Vercel instances share one AI generation

### Latency Monitoring

`lib/latency-monitor.ts` provides:
- `monitorLatency(route, handler)` — wraps route handlers with timing instrumentation
- `reportLatency()` — logs p50/p95/p99 from the 10K-sample ring buffer
- `getLatencyStats()` — returns raw stats for dashboards

### Domain Layer

**`domains/games/`** - Quick Games flow  
- `game-ai.service.ts` - AI orchestration (article → game)
- `game-database.service.ts` - Persistence
- `image-generation.service.ts` - Multi-provider image generation
- Types in `domains/games/types.ts`

**`domains/assets/`** - Asset Marketplace  
- Asset CRUD, marketplace discovery
- Game composition from marketplace assets

**`domains/payments/`** - Centralized payment logic (Strategy Pattern + Factory)
- `PaymentCostService` - Pricing and revenue splits
- `strategies/` - Multi-chain payment strategies
    - `writer-coin.strategy.ts` - Base Mainnet WriterCoin payments
    - `musd.strategy.ts` - Mezo Matsnet MUSD payments via Splitter contract
- `services/payment-strategy-factory.service.ts` - Singleton factory for DI: `PaymentStrategyFactory.getInstance().getStrategy(token)`

**`domains/content/`** - Article processing  
- `ContentProcessorService` - Fetching and cleaning articles

**`domains/users/`** - User management  
- Farcaster profiles, attribution, user menus

### Shared Infrastructure (`lib/`)

**`lib/wallet/`** - Unified wallet abstraction  
- `WalletProvider` interface
- Farcaster Mini App wallet + Browser wallets (RainbowKit/Wagmi)
- `detectWalletProvider()` returns unified interface
- Support for Mezo Matsnet (Chain ID 31611)

- Client-side wallet signing (no platform keys)

**`lib/daily-challenge/inco.ts`** - Inco confidential compute
- On-chain encryption of secret panels (chunked) and Wordle answers via `@inco/lightning-js`
- Attested decrypt via wallet client (no WASM, no backend proxy)
- Inco fee reads from Lightning singleton (`0x4b9911b0191B0b6a6eA8F2Ed562e20Cff5AC8624`)
- Access control enforced by Inco covalidators (`e.allow(handle, nftOwner)`)

**`lib/daily-challenge/`** - Daily Challenge server + client helpers (re-exports BasePaint I/O from `lib/basepaint/`)
- Modifier deck (`modifiers.json`); Inco vault session lifecycle
- Server-side modifier decrypt for AI prompts (`narrativeOperator` wallet)
- Session manager wallet client for `recordChoice` / deck shuffle
- Browser helpers: on-chain `startSession` / `completeAndReveal` via wagmi; localStorage session resume

**`lib/basepaint/`** - BasePaint source layer for Daily Challenge (and Create-from-canvas)
- Day math, theme REST, GraphQL stats/strokes/balances, vision prompts, `basepaint://day/N` tagging
- See [`docs/BASEPAINT.md`](./BASEPAINT.md)

**`lib/integrations/hypercerts.ts`** - Impact certificates  
- AT Protocol (AtpAgent) for PDS record creation
- Activity claims with contributors, measurements

**`lib/contracts.ts`** - On-chain helpers  
- WriterCoinPayment + GameNFT via viem (Base)
- MezoPaymentSplitter configuration (Mezo)
- Uses shared `cacheGet`/`cacheSet` from `lib/cache.ts` (consolidated, no duplicate `__splitCache`)

## Image Generation System

Multi-provider fallback chain ensures reliability:

| Provider | Status | Model | Env Var | Notes |
|----------|--------|-------|---------|-------|
| **Venice AI** | Primary | SD 3.5 | `VENICE_API_KEY` | 1024×1024, best quality |
| **Modal** | Fallback 1 | SDXL Turbo | `MODAL_IMAGE_GEN_URL` | Self-hosted, pay-per-use GPU |
| **Netmind** | Fallback 2 | FLUX.1-schnell | `NETMIND_API_KEY` | OpenAI-compatible API |
| **Pollinations** | Free tier | Flux | none | No key required, used as emergency fallback |

Endpoint: `POST /api/generate-image`. Timeout: 50s per provider, 60s total. Average 3–5s on primary.

Historical: HuggingFace (`api-inference.huggingface.co`) returned 410 in 2026; new router endpoint is chat-only. Lit Protocol `@lit-protocol/*` deps fully removed (superseded by Inco vaults).

## Data Models

```
User
├─ id, farcasterId, walletAddress (nullable)
├─ email (nullable), guestKey (nullable, unique)
├─ credits, totalCreditsPurchased
├─ isCreator, isAdmin
└─ createdAt

Game
├─ id, userId, articleUrl, title, genre, difficulty
├─ paymentId (nullable, unique) — one paid game per verified payment
├─ gameState (JSON), nftId (optional)
├─ secretPanelCiphertext (pre-encryption JSON; cleared after on-chain store)
├─ promptVaultUuid ("inco:<tokenId>" after mint)
├─ hypercertUri, hypercertCid
└─ createdAt

GenerationLock
├─ key (unique) — deterministic generation request key
├─ status: pending | completed | failed
├─ resultData (JSON) — cached generation result for duplicate/waiting requests
├─ expiresAt — lease expiration; can be taken over when stale
└─ createdAt, updatedAt

DailyChallenge
├─ id, day (unique), sourceType ("dual" | "basepaint" | …)
├─ sourceUrl (featured article when dual), basePaintDay
├─ theme, articleTitle, articleAuthor, palette, canvasUrl
└─ sessions → DailyChallengeSession

DailyChallengeSession
├─ id, challengeId, gameId, playerAddress
├─ incoSessionId (on-chain), score, rank, revealedModifierIds
└─ revealed, revealedAt

GamePlayEvent  (Resonance telemetry)
├─ id, gameId, sessionId
├─ type: 'started' | 'choice' | 'completed'
├─ panelIndex, choiceIndex, choiceText (nullable; only for 'choice')
├─ referrer, embedded
└─ playedAt

Asset
├─ id, userId, articleUrl, title
├─ assetData (JSON), type ('pack'|'character'|'mechanic'|'plot')
└─ createdAt

WriterCoin
├─ id, name, symbol, contractAddress
└─ publicationUrl
```

## Smart Contracts

### Base Mainnet (Chain ID: 8453)

**GameNFT** (`NEXT_PUBLIC_GAME_NFT_MAINNET`)  
- ERC-721 for game NFT minting
- On-chain metadata storage
- ERC-2981 default royalties and collection `contractURI`
- Access-controlled minting through `MINTER_ROLE`

**WriterCoinPayment** (`NEXT_PUBLIC_WRITER_COIN_PAYMENT_MAINNET`)  
- Payments with configurable revenue splits
- Multi-coin support, reentrancy guards, pause control
- Pulls full mint cost, distributes shares, and refunds undistributed mint remainder

**SecretPanelVault** (`NEXT_PUBLIC_SECRET_PANEL_VAULT_ADDRESS`)  
- Base mainnet: [`0x36a3931f1acb69033f98e6eb8c3aa7d59cc6e5e8`](https://basescan.org/address/0x36a3931f1acb69033f98e6eb8c3aa7d59cc6e5e8)
- Multi-chunk encrypted secret panels + Wordle answers
- `VAULT_MANAGER_ROLE` held by server wallet (never commit private keys)

**DailyChallengeVault** (`NEXT_PUBLIC_DAILY_CHALLENGE_VAULT_ADDRESS`)  
- Base mainnet (v3 — per-panel FHE verdicts, gradient scoring, 2026-08-12): [`0xcc271a53e4286012f3289273fdaa32f66fa64a33`](https://basescan.org/address/0xcc271a53e4286012f3289273fdaa32f66fa64a33)
- Shared shuffled modifier deck, per-player sessions, encrypted scoring, self-reshuffling before deck exhaustion
- `narrativeOperator` = server wallet (decrypts cards for AI only); `SESSION_MANAGER_ROLE` on server wallet

### Inco Confidential Compute — Technical Reference

Two contracts power encrypted game mechanics on Base mainnet:

| Contract | Role |
|----------|------|
| `DailyChallengeVault` | Encrypted 52-card modifier deck, per-player sessions, gradient FHE scoring (10 \| 6 \| 3 \| 1 per panel), on-chain reveal |
| `SecretPanelVault` | Multi-chunk encrypted epilogue content, NFT-gated decryption |

**How it works:**

1. **Verifiably Fair Deck Shuffle** — `elist deck = e.shuffledRange(1, uint16(DECK_SIZE + 1), ETypes.Uint256)` creates an encrypted permutation of 52 cards whose order is hidden from everyone including the deployer.
2. **Private Hand Dealing** — `startSession(day)` deals 5 cards sequentially: `card.allow(msg.sender)` + `card.allow(narrativeOperator)`. Only the player and backend can decrypt.
3. **FHE Gradient Scoring** — Each choice scores against the hidden optimal via branch-free ring distance: `euint256 verdict = e.select(isHit, 10, e.select(distance == 1, 6, e.select(distance == 2, 3, 1)))`. Running total stays ciphertext; each panel's verdict is `allow()`-ed to the player for UI feedback.
4. **Player-Initiated Reveal** — `completeAndReveal(sessionId)` transitions all encrypted values to public state on-chain.
5. **NFT-Gated Secret Epilogues** — `SecretPanelVault` stores multi-chunk `euint256` handles; client-side `attestedDecrypt` proves ownership before releasing plaintext.

Without Inco these mechanics are impossible on a transparent blockchain (deck order, hidden hands, secret scoring, gated content). Full file map and Solidity excerpts are embedded above in this doc.

### Mezo Matsnet (Chain ID: 31611) — archived hackathon track

See [`docs/HACKATHONS_ARCHIVE.md`](./HACKATHONS_ARCHIVE.md#3-mezo-hackathon-musd-track-aprmay-2026--archived) for submission history. Contracts below remain in code for reference.

**MezoPaymentSplitter** (`0x32D0356f533cC429F94Db73f383bBb21a459E16b`)
- Bitcoin-backed MUSD payments for the Mezo Hackathon
- Atomic on-chain revenue splits (Platform / Writer / Creator)
- Native integration with MUSD token (`0x1189...Ac503`)

**MezoBoostedSplitter** 🆕
- v2 (`0x56Ee5A3f122da00B635DdbB319708e24450aEB89`, superseded)
- v3 — live (`0x5eEb15C32F54B242B07B5Dc23859a3DC71D0C592`): `payForGeneration` + `payAndMintGame` with 10% creator boost for MEZO holders (≥ 1 MEZO)

**GameNFTMezo** 🆕 (`0xb6001687e4700843e0a04a442031525f669465e7`)
- Open-mint ERC-721 for minting comics directly on Mezo (no MINTER_ROLE required)
- Users pay gas only; base64 data URI tokenURIs (no IPFS)
- Compiled with Foundry + OpenZeppelin v5.6.1

**ArcadeMusdFloat** (`0xfC7339D7Ca83381f27B6b1C3f59B81FC87aB20ba`) — live
- Holds the MUSD credit-economy float on-chain; `MEZO_TREASURY_ADDRESS` points here
- Plain `MUSD.transfer(float, amount)` top-ups; verified by Transfer event + sender binding
- `floatBalance()` is publicly auditable; owner `sweepMusd` moves funds (MUSD savings vault next)

### Revenue Splits (configurable per coin)

**Generation**: 60% Writer / 20% Platform / 20% Creator Pool  
**Minting**: 50% Creator / 15% Writer / 5% Platform (30% refunded to minter)

## Multi-Chain Architecture

**Base Mainnet** (Chain ID: 8453)  
- Writer Coins (ERC-20), GameNFT minting (access-controlled via MINTER_ROLE), revenue distribution
- WriterCoinPayment contract handles atomic pay + mint

**Mezo Matsnet** (Chain ID: 31611) — archived hackathon track
- MUSD payments, MEZO holder perks, Bitcoin-backed economy (reference only)
- GameNFTMezo (open mint — no role check, users pay only gas)
- Mint endpoint returns chainId dynamically; frontend auto-switches before mint tx


## Key Design Principles

1. **Unified API surface** - Both web app and mini-app use same endpoints
2. **Domain separation** - Quick Games vs Asset Marketplace share infrastructure
3. **Centralized payments** - All payment logic through `domains/payments`
5. **Non-blocking enrichment** - Inco secret panel storage, image generation, and Hypercerts run async post-creation
6. **Confidentiality by Design** - Secret panels and daily modifier cards use Inco confidential compute on Base mainnet
7. **Progressive disclosure** - Entry flow avoids wallet/chain/payment on first view. Users paste a URL or marketing copy → play a game → optionally connect wallet or buy credits for on-chain actions.
8. **Progressive identity** - Users can start anonymously (guest cookie), attach an email for continuity, and later link a wallet. Identities merge automatically so games and credits survive the upgrade.
9. **Loading/Error boundaries** - Every route segment has `loading.tsx` and `error.tsx` with shimmer skeletons and contextual error cards.

## Progressive Identity

Identity is resolved from HMAC-signed cookies on every request. Three cookie types are supported:

- `wallet_session` — signed wallet address (highest precedence)
- `user_session` — signed email-verified user id (`u:<userId>`)
- `guest_session` — signed anonymous guest id (`g:<guestKey>`)

`services/auth.ts:getActor()` returns the strongest available identity. When a guest verifies an email or connects a wallet, their games, credits, and payments are merged into the canonical account and the temporary identity is deleted.

## Resonance Telemetry

Gameplay events are stored in `GamePlayEvent` for creator analytics:

- `started` — logged once per (game, session) when the player begins
- `choice` — logged when the player picks one of the panel's enumerated options
- `completed` — logged when the player finishes the 5-panel story

Events carry `sessionId` for funnel analysis, `referrer`/`embedded` for attribution, and `panelIndex`/`choiceIndex`/`choiceText` for choice-split analytics.
