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

Every character therefore has sixteen available permanent skills: twelve racial and four role skills. The Warrior's **Improvised Weapon** is chosen like a role skill but stays an item: it lives in the items, fills Combat item slots, and follows the permanent rules (Babuni, 2026-12-04; the earlier wording here, "a permanent role skill instead of an item", was never intended and its data change is undone). Learn and Trade stay outside the racial and role distribution.

**Separate content assignment:** the racial skill audit (one skill per category, including Performance) is creative work, separate from the mechanical implementation.

## 4. Character creation

A new screen after the existing avatar creation: **Choose 3 skills**. The player selects any three of the sixteen racial and role skills, in any mix (revised by Babuni, 2026-12-04; it was two racial and one role). Starting skills are no longer random. The character starts at level 1 with three learned permanent skills, one charge each. Creation completes only after the server validates and accepts the selection.

## 5. Skill selection interface

One reusable component for character creation and level-up encounters.

- Skills grouped by **family** (Combat, Trick, Aid, Social), with the category under each skill icon, at the skillbook's size and in its five columns. The heading is only "Choose N skills" (with "N left to choose" under it); the screen never says "racial" or "role" (Babuni, 2026-12-04).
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
2. For every previously learned skill, the new level's charges **added** to the charges it has left, with no cap (revised by Babuni, 2026-12-04; it was +1 up to the level).
3. The new level's charges for the new skill.
4. Essence charges determined by the dice roll.

Babuni's example: level 2 → 3, a skill with 2 charges left has 5 (2 + 3); the new skill starts with 3. Level 5 → 6: Healing Waters 0 → 6, Tidal Strike 2 → 8, Arcane Healing 4 → 10, Morph Lock 5 → 11, new skill 6. The daily restoration at 03:00 fills a skill up to the level but never lowers one that holds more.

The level-up shows only the skills that can still be learned, grouped by family and centred; a family with none left is hidden (Babuni, 2026-12-04).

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

## 12. Existing avatars: kept, with a free skill reset (revised 2026-12-04, D-081)

**Replaces the avatar reset.** Babuni decided to keep every existing avatar: they belong to real people who created them, and some played. Each existing avatar instead gets its structure changed and **one free skill reset**.

- **Kept:** level, XP, items, essences, achievements, portrait, frame and everything else on the avatar.
- **Removed:** the racial and role skills it holds today (from the old random start and level-ups). Neutral skills (Learn, Trade, encounter rewards) stay as they are.
- **The Improvised Weapon** item of existing Warriors is removed with them; they can choose it again in the free reset, and it comes back into their items as a permanent item.
- **XP:** for avatars at level 10 or higher the new requirement is a little lower; if their stored XP already reaches it, let them level up normally (with the skill choice), don't clamp.

**The skill selection on an avatar without learned skills.** Whenever an avatar has no learned permanent skills (a converted avatar, or after a skill reset), the game shows the same "Choose your skills" screen as avatar creation, before play:

- Header "Choose N skills", with N = min(16, level + 2).
- All of the avatar's racial and role skills, grouped by family, with the category under each icon and the usual tooltips.
- Tapping a skill marks it (an extra frame or similar highlight); tapping again unmarks it. A counter shows how many are left.
- An **Accept** button, active when exactly N are marked. The server validates and grants them with full charges (= level).
- Then, as after avatar creation, the avatar goes on to specialization and equipment (a specialization that no longer matches a held skill type is cleared, D-067).
- The mix (confirmed by Babuni, 2026-12-04): at creation any 3 (section 4, revised the same evening). On a reset the choice is free: any N from the racial and role pool together (at most 12 racial and 4 role). At level 14 and up N = 16, so all skills are granted and the screen only confirms.

**Skill reset as a feature, later:** the same flow as a paid option for any avatar (wrong choice, remaking an avatar), for gems or money. Not part of tonight: only the free reset for existing avatars, built so a paid reset can reuse it.

**Bots:** they keep their avatars too. When a bot avatar has no learned skills, it picks N at random itself, without the screen.

**Before the conversion runs on production:** Babuni takes a database download through the admin tool (Babuni is adding it there). The conversion must be one idempotent migration in the release step, safe to run twice, with no dump left on the server.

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
11. Release with the conversion of existing avatars (free skill reset) in the same step, after Babuni's database download.

## 14. Acceptance checklist

- XP through level 10 unchanged; above 10 matches the table; excess XP carries over.
- Creation requires exactly three skills of the avatar's sixteen, in any mix; no other race's or role's skills selectable.
- Permanent skills stay at zero charges; neutral skills stay consumable.
- Restoration at 03:00 Stockholm, also for offline characters; concurrent requests cannot duplicate charges or rewards.
- Level-ups add the new level's charges to every learned skill, uncapped; new skills get the new level's charges; learned skills are not offered again; the restoration never lowers charges.
- Level-up essences only of the character's element; Atranor and level-up sequencing still work.
- Levelling continues after all sixteen skills; reload/disconnect cannot duplicate a skill acquisition.
- Converted avatars keep level, XP, items and essences, lose only their racial/role skills, and see the selection screen once; active rooms and references stay valid; running the conversion twice changes nothing.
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
2. First answer: reset everything, no announcement, no compensation. **Revised the same evening (D-081): keep the avatars, convert them with a free skill reset** (section 12).
3. Backup: Babuni will add a database download to the admin tool, so the backup goes straight to Babuni's computer before the conversion.
4. The bots keep their avatars (D-080 fixed levels) and pick their skills at random.
5. Level 1 stays as it is (about three encounters to level 2); no balancing needed now.
6. Level-up essences are spread at random among the three gods of the character's element.

**Tonight:** stages 1–10 and the conversion can be built and play-tested locally tonight. The release with the conversion (stage 11) needs Babuni's go-ahead and the database download first.
