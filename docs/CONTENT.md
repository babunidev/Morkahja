# Morkahja — Content, Lore and Provenance

**Author:** Babuni.dev  
**Scope:** Inventory of content systems from the repository and the dated original devlog. This is not a claim to have validated all files or established complete world canon.

## Game-content families

- **Encounters and solutions:** the original journal begins with LudusOccursus/LudusSolutio data organization (May 16, 2026); later implementation includes solution IDs, reward previews, encounter outcomes and expansion gating.
- **Character and progression:** avatars, portraits and frames, death handling, inventory, achievements, gems, rewards and unlockable expansions.
- **Events and social content:** SCRIBES activity feed, friends, achievement notifications, world updates and donation-related entries.
- **Illustration and presentation:** encounter illustrations, UI frames, backgrounds, dashboard controls, seasonal loading logos and icons.
- **Audio:** dashboard and in-game playlists, music controls and effects; preserve music contributor attribution.
- **Supporting records:** original May–June log at the end of `docs/DEVLOG.md`, source comments, tests, game data, and Git commits.

## Canonical racial descriptions

The four peoples' canonical appearance and physiology are maintained in [MorkahjaWorld](https://github.com/babunidev/MorkahjaWorld/blob/main/Races/Races_Index.md). The [downstream racial canon review](RACIAL_CANON_REVIEW.md) documents the 2 December 2026 source-text corrections, the asset inventory and the limits of visual verification. Gameplay metadata does not establish anatomy.

## Creative provenance

Babuni.dev is the world and game project's original author and creative director. Individual imported content items should retain any separately evidenced illustrator, composer or other third-party credit. The original journal supplies dated **development evidence**, not a license to invent lore or to assign unrecorded writing to AI.

## Portfolio publishing requirements

For each featured encounter, illustration, mechanic or worldbuilding entry, record: title, content source and path, what the visitor is seeing, evidence date or version when documented, author/contributor credits, rights and whether behavior was actually tested. Original journal entries should be summarized with links rather than replaced. Do not expose player accounts, production database data, authentication materials, private chats or credentials.

## Unresolved

A full canon index, rights inventory, approved visual gallery, playable deployment status and historical authorship of individual reconstructed assets require separately sourced review.

## 2026-10-31 — Publication boundaries

The existing standard documentation is the project source for the future portfolio connection. See [publication preparation](PUBLISHING.md). Preserve contributor credits, canonical-source boundaries and original journals. No private findings, live records or secret values are copied into the portfolio.

## Encounter prose revision — 2026-11-16

The game reads encounter descriptions from `server/game/encountersdata.json`. With the earlier revision already reaching `20052`, I approved completing the remaining 140 narrative encounters in the same cinematic style (D-042). Codex (GPT-6; exact model variant not recorded) supplied the new prose and verification, preserving gameplay fields and the established early passages. The [revision record](ENCOUNTER_REVISION.md) documents coverage, length variation, and verification limits. No production deployment is claimed.
