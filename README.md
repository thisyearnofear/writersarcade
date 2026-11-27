# writersarcade

**The adaptation engine for published writing.** An article, essay or post becomes a playable story, a comic, a film and a walkable 3D world — four views of one faithful adaptation — with provenance back to the source and revenue flowing back to the writer. Readers start free with no wallet; credits are the only user-facing currency and chains are invisible settlement rails.

**Live**: https://writersarcade.vercel.app/ ·
[Walk the lighthouse](https://writersarcade.vercel.app/worlds/a-lighthouse-on-a-cliff-at-dusk-its-beam-sweepi-l2vt) ·
[Demo video](docs/demo/writersarcade-prompt-to-world.mp4)

## Quick start

```bash
pnpm install
cp .env.example .env.local  # Edit with your API keys
pnpm dev
# Open http://localhost:3000
```

To try the prompt-to-world surface with only a model provider key: `http://localhost:3000/worlds`. Full setup: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Documentation

Start with the vision — it decides what gets built and why. Everything else describes what exists.

| Doc | Purpose |
|-----|---------|
| [Vision & Strategy](docs/VISION.md) | **North star** — positioning, landscape evidence, what we are not doing, priority sequence |
| [Architecture](docs/ARCHITECTURE.md) | System design, tech stack, data models, smart contracts, Inco mechanics |
| [Features](docs/FEATURES.md) | Platform features, roadmap, integrations, video pipeline |
| [Creation UX](docs/CREATION_UX.md) | Creation contract — **Source → Story direction → Generate** — UX principles, mobile rules |
| [Development](docs/DEVELOPMENT.md) | Setup, commands, environment, API endpoints, troubleshooting |
| [Diorama research](docs/DIORAMA_RESEARCH.md) | Prompt-to-3D design notes, prior art, schema decisions |
| [BasePaint](docs/BASEPAINT.md) | Daily Challenge dual-source design, `lib/basepaint/` modules, ops routes |
| [iMessage Agent (Flynn)](docs/IMESSAGE_AGENT.md) | **Mothballed** — messaging-agent distribution thesis, revival path |
| [Hackathons Archive](docs/HACKATHONS_ARCHIVE.md) | Past hackathon history and lessons (BasePaint, Inco Jam, Mezo, CDR, sponsors) |
| [contracts/deploy.md](contracts/deploy.md) | Contract deployment guide and addresses |

---

**writersarcade**: one story, faithfully playable, readable, watchable and walkable — with the writer in the economics.
