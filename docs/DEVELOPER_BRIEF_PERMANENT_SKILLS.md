# Developer brief — Permanent skills and character progression

**Project:** Morkahja  
**Creative:** Babuni  
**Status:** Approved design direction (Babuni, 2026-12-04), awaiting implementation. Audit notes from Claude Code (Claude Opus 5.5) at the end; open questions there must be answered before the reset.  
**Scope:** Character creation, skillbook, level-up encounters, experience progression and daily skill restoration.  
**Source:** brief pasted by Babuni on 2026-12-04 (prepared with ChatGPT); text kept, broken chart residue and the interactive prototype markup removed.

## 1. Design philosophy

Character levels represent accumulated experience, learned abilities and endurance rather than raw statistical power.

- **Items:** expendable resources acquired during adventures.
- **Skills:** permanently learned abilities that restore their charges daily.
- **Essences:** divine resources that sustain a character's life.

Players should feel comfortable using learned skills without fearing their permanent loss. Character development should emerge naturally through adventuring rather than encouraging players to rush towards higher levels. There are no level-based dice bonuses, damage multipliers or maximum character level.

## 2. Experience progression

Keep the existing exponential progression until level 10. From level 10, each further level needs an increasing multiple of 3,577 XP.

```ts
export function experienceRequiredForNextLevel(level: number): number {
  if (!Number.isInteger(level) || level < 1) {
    throw new Error(`Invalid avatar level: ${level}`);
  }
  return level < 10 ? 7 * 2 ** (level - 1) : 3577 * (level - 9);
}
```

| Target level | XP for this level | Cumulative XP |
| --- | ---: | ---: |
| 2 | 7 | 7 |
| 3 | 14 | 21 |
| 4 | 28 | 49 |
| 5 | 56 | 105 |
| 6 | 112 | 217 |
| 7 | 224 | 441 |
| 8 | 448 | 889 |
| 9 | 896 | 1,785 |
| 10 | 1,792 | 3,577 |
| 11 | 3,577 | 7,154 |
| 12 | 7,154 | 14,308 |
| 13 | 10,731 | 25,039 |
| 14 | 14,308 | 39,347 |
| 15 | 17,885 | 57,232 |
| 16 | 21,462 | 78,694 |
| 20 | 35,770 | 200,312 |
| 30 | 71,540 | 754,747 |

XP awarded for regular encounters stays unchanged.

## 3. Permanent skill structure

Each race eventually has exactly twelve racial skills, one per core solution category. Each role adds four role skills, distributed by the role's identity rather than evenly.

| Family | Solution categories |
| --- | --- |
| Combat | Combat, Purge, Ambush |
| Trick | Find, Open Lock, Climb |
| Aid | Heal, Aid, Nurture |
| Social | Speechcraft, Inspiration, Performance |

Every character therefore has sixteen available permanent skills: twelve racial and four role skills. The Warrior's **Improvised Weapon** becomes a permanent role skill instead of an item. Learn and Trade stay outside the racial and role distribution.

**Separate content assignment:** the racial skill audit (one skill per category, including Performance) is creative work, separate from the mechanical implementation.

## 4. Character creation

A new screen after the existing avatar creation: **Choose your skills**. The player selects exactly two racial skills and one role skill. Starting skills are no longer random. The character starts at level 1 with three learned permanent skills, one charge each. Creation completes only after the server validates and accepts the selection.

## 5. Skill selection interface

One reusable component for character creation and level-up encounters.

- Skills grouped by **family** (Combat, Trick, Aid, Social), with the category under each skill icon; counters "Racial 2/2" and "Role 1/1".
- Existing circular solution artwork and tooltip system; hover, or inspect on a touchscreen, shows description and mechanics.
- Already learned skills stay visible at level-up but cannot be selected again.
- The server validates every selection against race, role and learned skills.

Illustrative layout (Verdani Mage; names provisional until the content audit): Combat — Tidal Strike (Combat), Cleansing Wave (Purge), Shadowsong Step (Ambush), Magic Missiles (Purge, role); Trick — Ripple Sight (Find), Morph Lock (Open Lock), Rivulet Ascension (Climb), Dimension Door (Find, role); Aid — Healing Waters (Heal), Harmonious Aid (Aid), Aquaflavor Elixir (Nurture), Arcane Healing (Heal, role); Social — Harmonys Breath (Speechcraft), Nature's Whisper (Inspiration), a Performance skill, Arcane Speechcraft (Speechcraft, role).

## 6. Daily skill charges

Maximum daily charges of every permanent skill = the character's level (L). Learned skills = min(16, L + 2).

| Level | Learned skills | Charges per skill | Daily capacity |
| ---: | ---: | ---: | ---: |
| 1 | 3 | 1 | 3 |
| 2 | 4 | 2 | 8 |
| 3 | 5 | 3 | 15 |
| 4 | 6 | 4 | 24 |
| 5 | 7 | 5 | 35 |
| 6 | 8 | 6 | 48 |
| 7 | 9 | 7 | 63 |
| 8 | 10 | 8 | 80 |
| 9 | 11 | 9 | 99 |
| 10 | 12 | 10 | 120 |
| 11 | 13 | 11 | 143 |
| 12 | 14 | 12 | 168 |
| 13 | 15 | 13 | 195 |
| 14 | 16 | 14 | 224 |
| 15 | 16 | 15 | 240 |
| 20 | 16 | 20 | 320 |
| 30 | 16 | 30 | 480 |

This is maximum daily skill capacity, not a daily encounter limit. Permanent skills stay in the skillbook at zero charges; they cannot be used then, but are never removed for being empty. Neutral skills keep their existing consumable behavior.

## 7. Daily restoration

All permanent skill charges are restored at **03:00 Stockholm time** (IANA `Europe/Stockholm`, daylight saving included), server-authoritative.

- Also applies to offline characters.
- Unused charges do not accumulate.
- Permanent skills only.
- Idempotent and safe against concurrent requests.
- Reuse existing daily reset infrastructure where appropriate.

Example, level 5: Healing Waters 0/5 → 5/5, Tidal Strike 2/5 → 5/5, Arcane Healing 4/5 → 5/5, Morph Lock 1/5 → 5/5.

## 8. Level-up encounter

Keep the existing level-up encounter, artwork, sounds, atmosphere and dice animation. Replace its random item and skill rewards with permanent skill acquisition and essence rewards. The player freely chooses one unlearned skill from their racial and role pool. The level-up grants:

1. The selected skill, permanently.
2. +1 maximum charge for every previously learned skill.
3. +1 available charge for every previously learned skill.
4. Full charges for the new skill.
5. Essence charges determined by the dice roll.

A level-up never overwrites existing available charges with a full restoration. Example, level 5 → 6: Healing Waters 0/5 → 1/6, Tidal Strike 2/5 → 3/6, Arcane Healing 4/5 → 5/6, Morph Lock 5/5 → 6/6, new skill → 6/6. Daily restoration and level-up increases are separate mechanics.

## 9. Level-up essence rewards

| Roll | Essence charges | Chance on an unmodified d20 |
| --- | ---: | ---: |
| 1–4 | 0 | 20% |
| 5–9 | 1 | 25% |
| 10–14 | 2 | 25% |
| 15–19 | 3 | 25% |
| 20 | 4 | 5% |

All of the character's own element (Rokur Fire, Verdani Water, Aevis Air, Grimnir Earth). Formula: `Math.max(0, Math.min(4, Math.floor(roll / 5)))`. A level-up cannot fail; a low roll never removes essences or prevents skill acquisition.

## 10. Beyond level 14

No maximum level. Once all sixteen skills are learned, the selection phase is skipped; level-ups still add capacity, +1 available charge per skill and the essence roll. No other statistical bonuses.

## 11. Skill recovery through gameplay — deferred

Permanent skills recover only through daily restoration and level-ups for now. Recovery through favorable rolls or specialization may be considered after play-testing. Not part of this assignment.

## 12. Existing character reset

Babuni approved a complete avatar reset for the new system. All existing avatars are deleted so everyone starts with the new creation and progression. Run it as a separate, controlled deployment operation after implementation and verification. Keep player accounts and account-level data. Inspect dependencies (active rooms, equipment, inventories, progression, achievements, avatar references) before deletion. Back up the database first. No legacy skill conversion.

## 13. Stages

1. Inspect progression, inventory, skillbook and daily reset architecture.
2. Revised XP formula.
3. Permanent skill ownership and charge handling.
4. Server-authoritative daily restoration.
5. Reusable skill selection interface.
6. Skill selection in character creation.
7. Revised level-up encounter and essence rewards.
8. Progression after all skills are learned.
9. Integrate separately approved racial skill content revisions.
10. Verify the whole system; gameplay balancing.
11. Controlled avatar reset and deployment.

## 14. Acceptance checklist

- XP through level 10 unchanged; above 10 matches the table; excess XP carries over.
- Creation requires two racial and one role skill; no other race's or role's skills selectable.
- Permanent skills stay at zero charges; neutral skills stay consumable.
- Restoration at 03:00 Stockholm, also for offline characters; concurrent requests cannot duplicate charges or rewards.
- Level-ups add one charge without discarding charges; new skills get full charges; learned skills cannot be chosen again.
- Level-up essences only of the character's element; Atranor and level-up sequencing still work.
- Levelling continues after all sixteen skills; reload/disconnect cannot duplicate a skill acquisition.
- The reset leaves no invalid active references.
- Documentation reflects implemented and verified behavior.

## 15. Code references

`server/src/domain/avatar/AvatarProgression.ts` (XP and levels), `server/src/services/inventoryService.ts` (skill ownership, charges, initial seed), `server/src/services/encounterGenerator.ts` (level-up rewards), `server/src/services/roomService.ts` (reward validation, resolution), `client/src/ui/game/blocks/LevelUpChoiceBar.tsx` (existing selection UI), `server/game/solutiondata.json` (skill definitions). Read `AGENTS.md` and `docs/DOCUMENTATION.md`; record the design in `docs/DECISIONS.md` and keep ARCHITECTURE, ROADMAP, DEVLOG and CHANGELOG in step.

---

## Audit against the code — 2026-12-04 (Claude Code, Claude Opus 5.5)

**Confirmed, fits the code:**

- XP: today's formula is `7 * 2 ** (level - 1)` (`AvatarProgression.ts`), so levels 1–10 are unchanged and the table's numbers check out.
- Skill pools: every race has 12 racial skills and every role 4 (`mSolutionRewardType` 37–43), so selection works with today's data. On `origin/main` Rokur and Verdani now cover all twelve categories; **Aevis and Grimnir** each still have two Ambush skills (types 29 and 35) and no Performance skill. That's the content audit and doesn't block the implementation.
- Racial and role skills only come from avatar creation and level-ups today (D-049 level-up choice), not from encounter rewards, so "permanent" doesn't collide with the reward pools. Verify while implementing.
- Failure losses (Misery, and 7–8 under D-079) take from the `items` container only, so permanent skills are already safe there.

**Must change in the code (beyond what the brief names):**

- `consumeSolutionFromInventoryState` removes a skill when its charges reach 0 (`splice`). Permanent skills must stay at 0/L; neutral skills keep being removed.
- Charges are one number per entry (`uses`). Permanent skills need max = level, derived from the level and not stored separately, plus the available charges and a stored restoration day.
- Daily things today run on the **UTC day** (`utcDay` in `dailyRewardService`, Soul Link and Scribes) and are applied lazily when read, not by a scheduled job. Restoration at 03:00 Stockholm is a new boundary. Lazy restoration on read, keyed by "Stockholm date shifted by 3 h", covers offline characters and is idempotent. Use a row lock or transaction, per AGENTS.md rule 5.
- The Warrior gets `WARRIOR_IMPROVISED_WEAPON_ID` added at creation as an item (type 10). It becomes a Combat role skill (type 9), which gives Warrior two Combat role skills (allowed).
- Specialization (D-067, "only for held skill types") then follows the learned skills. Check it still works with skills that sit at 0 charges.

**Not answered by the brief (decide before implementing):**

1. **Starting items and essences:** today a new avatar also gets 5 random items and essences (6 charges, D-068). The brief only names the three skills. Does that stay?
2. **The reset on a live game:** a deployment and the reset must happen in one step, because old avatars would break on the new code (no conversion). Players lose levels, inventories, avatar portrait/frame edits paid with gems (D-058), and Homecoming progress below 100 (homelands already earned are account-wide and stay). Tell the players in advance and/or compensate?
3. **The backup:** "back up the database first" conflicts with the rule of leaving no dumps on the server. Proposal: dump, copy it to Babuni's computer, delete it on the server.
4. **Bots:** the reset deletes the bots too. Their new fixed levels (5/7/9) should be created under the new system with valid learned skills (7/9/11 skills).
5. **Low levels:** at level 1 an avatar has 3 skill charges a day plus its items and dice. With D-078 rare appearances and no action cap, check that a new character can still play a day.
6. **Essence distribution among the element's three gods:** left to implementation; propose random among the three.

**Babuni's answers (2026-12-04):**

1. New avatars keep the 5 random items and 6 essence charges, alongside the three chosen skills.
2. The reset takes everything avatar-bound: levels, inventories, portraits, frames, edits, gems spent on them. No announcement and no compensation; it's a beta with very few players. Account purchases stay. (Whether to reset at all, or keep the avatars, is still being weighed; see the roadmap.)
3. Backup: Babuni will add a database download to the admin tool, so the backup goes straight to Babuni's computer.
4. The bots are recreated after the reset under the new system at their fixed levels.
5. Level 1 stays as it is (about three encounters to level 2); no balancing needed now.
6. Level-up essences are spread at random among the three gods of the character's element.

**Tonight:** stages 1–10 can be built and play-tested locally tonight, if all goes well. The reset and production deployment (stage 11) need Babuni's separate go-ahead at that moment, because they delete every avatar.
