# Hackathons Archive

> **Status: archived.** Everything here is past hackathon submission history preserved for reference. Not actively maintained.
>
> **Policy (since Nov 27, 2026):** hackathons are timeboxed R&D, not roadmap — enter only when the build is something the product spine already needs, and make a documented kill/keep decision within two weeks of judging. See [VISION.md](./VISION.md#strategy-principles), principle 5.
>
> **Post-mortem (Nov 27, 2026):** what won the Mezo Buildathon and the AI Builder Hackathon, why we lost both, and the transferable lessons — [`HACKATHON_POSTMORTEM.md`](./HACKATHON_POSTMORTEM.md).
>
> **Flynn, the Photon iMessage agent, is mothballed as of Nov 27, 2026** (zero measured usage at nonzero recurring cost). Agent logic kept; revival path documented in [`docs/IMESSAGE_AGENT.md`](./IMESSAGE_AGENT.md).

## 1. BasePaint Hackathon (Aug 1–8, 2026)

**What it was:** Daily Challenge staged a featured writer's Paragraph article inside today's BasePaint canvas. Everyone played the same world each day; each player drew a private hand of five encrypted modifier cards held in Inco vaults on Base mainnet.

**Built:** Dual-source Daily (Paragraph auto-pick + BasePaint world), vision-grounded comics, encrypted modifier deck + NFT-gated panels migrated to on-chain Inco vaults, VPS cron, landing-page rebuild. 42 commits.

**Live residue:** Daily Challenge (`/basepaint`) still exists as a product surface. Tech reference: [`docs/BASEPAINT.md`](./BASEPAINT.md).

## 2. Inco Summer Game Jam 2026 (Inco Prize Track)

**What it was:** Confidential-compute game loop — encrypted 52-card modifier deck (`e.shuffledRange`), per-player 5-card hands via `allow(player)`, FHE gradient scoring (10 | 6 | 3 | 1), player-initiated `completeAndReveal()`, NFT-gated encrypted epilogues in `SecretPanelVault`.

**Tech reference:** See the Inco section above in [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md).

## 3. Mezo Hackathon, MUSD track (Apr–May 2026)

**What it was:** Bitcoin-backed MUSD payments on Mezo Matsnet (chainId 31611): `MUSDStrategy`, atomic on-chain splits, Mezo Passport + MUSD UI, `useMezoBalance` + "MEZO Holder" badge, one-click pay flow, `/mezo/analytics` dashboard.

**Contracts (Mezo testnet, chainId 31611):**
- `MezoPaymentSplitter` `0x32D0356f533cC429F94Db73f383bBb21a459E16b` (superseded)
- `MezoBoostedSplitter` v2 `0x56Ee5A3f122da00B635DdbB319708e24450aEB89` (superseded)
- `MezoBoostedSplitter` v3 `0x5eEb15C32F54B242B07B5Dc23859a3DC71D0C592` (live — `payForGeneration` + `payAndMintGame` + on-chain MEZO-holder boost)
- `GameNFTMezo` `0xb6001687e4700843e0a04a442031525f669465e7`

**Revived for Mezo Buildathon Wave 1 (Oct 2026):**
- `MUSDStrategy` now calls `payForGeneration` for `generate-game` (was wrongly
  routing through `payAndMintGame` with placeholder metadata, which failed the
  verifier's function check).
- `PaymentFlow` surfaces the MEZO-holder boost when `useMezoBalance().isHolder`.
- New "Buy credits with MUSD" onramp: `POST /api/credits/purchase-musd`
  verifies a plain `MUSD.transfer(treasury, amount)` on Mezo testnet or
  mainnet and grants 10 credits per 1 MUSD, idempotent by tx hash
  (`Payment.transactionHash` + `CreditTransaction.externalRef`). UI lives in
  `components/ui/buy-credits.tsx` for connected wallets.
- Mainnet deploy: `scripts/deploy/deploy-mezo-mainnet.sh` (needs deployer
  funded with mainnet BTC for gas).

**Wave 1 result (Nov 5, 2026):** did not place. Top 5 were all
protocol-depth projects (4 DeFi on veBTC/MUSD-vault/veMEZO primitives +
Mezonk prediction markets with contract-locked MUSD). Judges = Mezo core
team; they reward MUSD held/routed through contracts, not checkout rails.

**Wave 2 result (Nov 24, 2026):** did not place again, despite shipping
`ArcadeMusdFloat` (the credit float moved on-chain). 163 projects judged;
all 15 prize slots went to protocol-depth DeFi (Feasy, a BTC savings vault,
took the highest score). Consumer applications did not place in either wave.
**Kill/keep decision:** MUSD rail stays live as a payment option behind
credits; all further Mezo-specific depth frozen unless externally funded.
Strategy and outcome detail: [`MEZO_BUILDATHON_W2.md`](./MEZO_BUILDATHON_W2.md).

**Lesson (now encoded in [VISION.md](./VISION.md) principle 5):** two waves,
two misses, same reason — sponsor-judged hackathons reward ecosystem depth,
not user value. Hackathon builds are timeboxed R&D that must serve the
product spine first.

## 4. CDR Hackathon by Story Protocol (May 27–Jun 5, 2026, $3k)

**What it was:** Move "Secret Panel" logic from Lit Protocol to Story Confidential Data Rails — TEE-backed vaults (`promptVaultUuid`), `tokenGate` on the Game NFT contract, unlock on completed 5-panel session + exact `nftTokenId` ownership. Superseded by Inco.

## 5. Sponsor Targets (deprecated, never live product)

| Sponsor | Track | Prize | What was built |
|---------|-------|-------|----------------|
| Etherfuse | General | $1,000 USD | Fiat onramp → game credits — deprecated |
| SuperRare | General + Startups | $1,400 USDC | NFT collectibles for game artifacts — deprecated |
| Arbitrum | General + Startups | $1,030 USDC | Base integration (existing) |
| Bitso | General | $1,100 USDC | Stablecoin payments via Etherfuse USDC — deprecated |

## 6. What stays live (not archived)

- **Flynn / Photon iMessage agent** — [`docs/IMESSAGE_AGENT.md`](./IMESSAGE_AGENT.md). Live PM2 `flynn-imessage`.
- **Daily Challenge as a product feature** — `/basepaint`, Inco vaults, VPS cron. Description in [`docs/FEATURES.md`](./FEATURES.md).
- **Inco vaults as infrastructure** — contract addresses in [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md).
