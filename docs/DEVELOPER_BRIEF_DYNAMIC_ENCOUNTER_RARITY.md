# Developer brief — Dynamic encounter rarity

**Creative:** Babuni  
**First version:** 2026-11-27, ChatGPT (GPT-6.2). **Revised:** 2026-12-04 with Babuni, Claude Code (Claude Opus 5.5); decision D-078.  
**Status:** Approved for implementation. Release follows Babuni's usual play-test and approval.

## What changed in the revision (2026-12-04)

- **No difficulty is changed.** The old step "normalize Nereval's Sanctuary 19001 and Hearthguard Sanctuary 19444 to D1" is withdrawn. They stay D2 (they are chained special content) and can roll rare like everything else, becoming D3.
- **Reward:** no new formula. Rare = authored difficulty + 1, and the existing difficulty scaling does the rest (+1 difficulty, +1 reward step; D1→D2 doubles, D2→D3 is ×1.5).
- **The 4-action cap goes.** Difficulty N always needs N actions, without any upper limit.
- **Presentation:** difficulty triangles in the encounter's corners with a tooltip, instead of a separate "rare frame".

## 1. The rarity roll

When the actual next geographic encounter is prepared, the server rolls once: 1 in 20 (for example a d20 showing 20) makes this appearance **rare**, with effective difficulty = authored difficulty + 1. Otherwise it plays at its authored difficulty.

- Applies to every geographic encounter in every expansion, including scripted geographic follows and the sanctuary chains. Atranor (1) and Level Up (2) are excluded.
- Do not change any authored difficulty, regional selection weights, entitlement checks or item rarity. No new encounter or solution IDs.
- Roll exactly once, after the encounter's identity is chosen and before action rolls or reward calculation, at the point where the real next encounter is committed (`server/src/services/encounterGenerator.ts`, `prepareNextEncounter` and the place where the next draw is actually fixed). Not on a discarded candidate or preview.
- Cover initial play, random continuation, explicit travel, geographic follows, room lineage, solo and party, and bots. A genuinely new appearance of the same ID gets its own roll.
- Store the rarity and effective difficulty in the authoritative snapshot (`server/src/types/encounter.ts`, `encounterSnapshot.ts`, persistence, client contracts) and the room lineage. Never mutate the shared static records. Reload, reconnect, retries, joining a room, restarts or a retried commit must not reroll or duplicate rewards. Everyone in a shared appearance sees the same rarity and difficulty.
- Encounters already prepared or active before the release keep their stored difficulty and count as normal.

## 2. Difficulty N needs N actions — remove the cap

Babuni's rule: an encounter of difficulty N needs N actions. Each action is a solution (item or skill) or a die, in any mix. A slot can be used again and again: after an item is spent, the slot refills from the inventory, or another charge of the same item is used. A difficulty 20 encounter would need 20 actions. There is no upper limit.

The code still caps this at four. All of these must go:

- `EncounterDifficulty = 1 | 2 | 3 | 4` in `server/src/engine/types.ts`.
- `MAX_SOLUTION_SET_SIZE = 4` and the clamp in `solutionSetSize()` in `shared/src/solutionSet.ts`.
- The extra-roll arrays sized from that cap in `encounterRollGenerator.ts`, and anything else you find on the way.

Today five Keldor encounters are authored above D3 (D4, D5, D6, D7), and the D5–D7 ones are cut down to four actions. After the change they need their full count, and a rare D7 needs eight.

Keep the four visible slots and the existing combining/averaging rules for a set's roll. Check per-action rolls, slot refills, inventory and charge spending, all-dice sequences, persistence and the UI with long sequences (D7, D8, and a test at D20).

## 3. Difficulty and reward

> **Implementation note (2026-12-04):** success rewards were never scaled by difficulty in the code. Babuni chose that a rare appearance gives one more reward item; losses, actions and the roll penalty follow the effective difficulty as below.

Use the effective difficulty everywhere the authored difficulty is used today: number of actions, dice-fill rolls, essence costs, failure losses (`applyFailurePenaltyToInventoryState`, `essenceCostForOutcome`), reward uses (`scaledUses` in `inventoryService.ts`) and client-visible state. That is the whole reward rule: +1 difficulty means +1 reward step under the existing scaling. Do not add a multiplier, double-apply scaling or reward a failure. Normal encounters must behave exactly as before.

## 4. Difficulty triangles (replaces the "rare frame")

The encounter picture gets small triangles in its corners that mirror the triangle already there. They show the difficulty:

| Difficulty | Triangles |
| --- | --- |
| 1 | top left |
| 2 | top left, top right |
| 3 | top left, top right, bottom left |
| 4 | all four corners |

- Above 4 there are no more corners: propose a minimal way to show D5 and up (for example a small number by the triangles) for Babuni's review.
- Hovering a triangle (long press on a phone) shows a tooltip: the difficulty, that it was raised if the appearance is rare, and what it means, for example "Difficulty 3 — this encounter needs 3 solutions and gives 3 rewards." Word it so it is true under the actual reward scaling.
- Shown from the start, before the first action, in solo and in parties. Keep the encounter artwork and the solution/item rarity frames as they are. No other UI redesign.

## 5. Acceptance

Test: deterministic RNG (one result in 20 is rare), repeated appearances roll independently, rarity independent of action dice; normal and rare D1, D2 (the sanctuaries), D4 and D7; full D7, D8 and D20 sequences with refilled slots, mixed inventory and dice, and all dice; Atranor and Level Up excluded; unlocked and inactive expansions; room participants; reconnect and resume; retried commits; legacy active snapshots; no change to normal encounters' rewards or losses. Confirm no authored difficulty changed. Check the triangles and tooltip on desktop and phone (screenshots per Babuni's global screenshot rule).

Run `npm run release:check` (and `npx tsc -b` in `client`). Document per `AGENTS.md`: DEVLOG, CHANGELOG, ROADMAP, a D-078 reference; release when the gate passes, per the usual workflow.
