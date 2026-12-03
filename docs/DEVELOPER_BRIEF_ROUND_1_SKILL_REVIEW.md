# Developer brief — Round 1 skill consolidation

**Creative:** Babuni · **Date:** 2026-12-03  
**Status:** Creative revision approved; local catalog cleanup done 2026-12-03 (10378 retired, 10446 renamed; see CHANGELOG). Not released.

## Rule

One unrestricted general skill per solution category, at most one skill for each race and each role in that category. These are limits, not requirements to fill all race/role slots. Learn and Trade follow the same principle; Haggling (10002) remains the sole general Trade skill. Reuse broad existing skills before proposing additions; ordinary actions do not need separate abilities. Items can be situation-specific. Skills are normally secondary category solutions with primary ID 0; a named primary skill is an exceptional, individually approved narrative decision (for example a genuinely specific linguistic ability), not a standard assignment. Do not add a role/race restriction to a general skill or create new skills to fill artwork or encounter quotas.

## Required changes

| Encounter | Current creative direction | Data |
| --- | --- | --- |
| 20218 The Wayward Wheel | Helping Hand (10072) and existing Aid skills; withdraw Burdenlight (10378) | Preserve B 10377/type 26; C primary 0/type 25. Already integrated in source. |
| 20260 The Ember Caravan | Haggling (10002); withdraw Appraisal (10569) | Preserve B 10568/type 4; C primary 0/type 3. Do not integrate 10569 or upload its icon. |
| 20249 The Meadow Orchestra | General Performance (10446; formerly Ensemble Playing), new foundational category only | Preserve B 10445 and C primary 0/category Performance. Use revised draft text/name and approved existing icon 10446_ensemble_playing.webp. No numeric type until approved implementation. |

The approved narrative and item artwork are unchanged. The other ten Round 1 encounter specifications already reuse existing skills. All thirteen have zero primary skill IDs; no primary skill exception is approved in this pass. A Name Upon the Wind may thematically suit Voice of the Breeze (10043), but its current Speechcraft category lane is retained.

## Safe retirement of 10378

Read both repositories' instructions and current source. At e980a7e6, 10378 is a general type-25 skill, reward type 1, three uses, integrated with 20218 and its icon; the prior integration report says not deployed. There is no named primary reference in the encounter catalog. Do not assume there are no persisted copies: check the local and any affected deployed catalogs, avatar inventory, reward claims, skillbook, prepared/active snapshots, room/session data and other references before removal. If unused and never released, remove the redundant source catalog entry and confirm it is no longer obtainable. If any copies or persisted references exist, preserve them and prepare a safe migration/retirement plan with evidence before deleting or changing existing player holdings; do not invent conversion rates, erase data or silently repurpose the ID. Keep 10378 and 10569 reserved/retired, not reusable; retain historical artwork and approval records (remove unused runtime asset only if safe and desired). No need to alter encounter 20218's slots. Check 10569 remains absent; do not grant it. Avoid changing unrelated rules or adding a new skill type.

## Legacy audit findings (separate review)

The existing catalog already contains duplicate group/type combinations: general Aid Helping Hand (10072) and Warmth (10140), plus the new pending-retirement Burdenlight (10378); general Purge Magic (10078) and Purifying Cleanse (10185); Rokur Speechcraft Thunderous Roar (10051) and Inferno Eloquence (10187). Hunt and Stealth will also require careful group reconciliation when Ambush migration is approved. These are not instructions to delete established abilities. Existing skill ownership, race/role reward grouping and specialization must be preserved until explicit migration decisions. Empty race/role slots are not a mandate to create skills.

## Verification

Recheck all IDs, category slots, reward groups, persisted references and artifact paths; run applicable npm run verify:static-data, npm run typecheck, npm test and npm run release:check. Verify 20218 can be solved with the existing Aid skill category and Haggling works for Trade. Record actual changes, ownership checks, tests, and pending cases in ledger, roadmap, changelog and DEVLOG. Do not deploy without separate approval.

ChatGPT (GPT-6.2) reviewed the source and revised specifications. No runtime tests, player data changes or catalog retirement were performed by the Encounter Studio.
