# Morkahja — Developer Brief: Alpha Player Achievement

**Date:** 2026-12-07  
**Status:** Built and released 2026-12-07 (0.9.0-beta.100); live records not yet checked  
**Scope:** Achievement progression, technical reliability, permanent rank closure and player communication.

## 1. Design intention

Alpha Player is a special achievement dedicated to the early adventurers who help shape Morkahja through active participation, testing, experimentation, feedback and introducing new players to the world.

The achievement is deliberately generous. Those who dedicate their time to Morkahja during its early development should receive a meaningful, permanent advantage in their daily gem rewards.

Avatar deaths are intentionally rewarded because they represent participation, experimentation and exposure to the game's systems. The generous gem rewards, limited availability and permanent global closure are fundamental design decisions, not balance defects.

Alpha Player should become a lasting distinction between those who experienced Morkahja during its early development and those who arrived later.

## 2. Preserve existing progression and rewards

The existing thresholds, titles and daily gem bonuses remain unchanged.

| Rank | Title | Required points | Daily gem bonus |
|---|---|---:|---:|
| I | Initiate | 20 | +20 |
| II | Seasoned Survivor | 40 | +40 |
| III | Worldwalker | 80 | +60 |
| IV | Legendborn | 160 | +80 |

Existing progression sources remain unchanged.

| Activity | Alpha Player points |
|---|---:|
| Avatar level-up | +1 |
| Avatar death event | +1 |
| Completed Gift of the Gods through a soul-link | +5 |

All rewards remain part of the Hearth Blessing, claimable after playing 42 encounters within the same UTC day.

The theoretical maximum daily reward across all current achievements remains 120 gems.

## 3. New progression source: achievement rank-ups

Every newly earned rank in another achievement grants one additional Alpha Player point.

This introduces smaller, more frequent progression milestones alongside avatar development, deaths and soul-links.

| Achievement | Points per newly earned rank | Maximum available points |
|---|---:|---:|
| Adventurer | +1 | 4 |
| Firestarter | +1 | 4 |
| Blessed | +1 | 4 |
| Combatant | +1 | 4 |
| Trickster | +1 | 4 |
| Helper | +1 | 4 |
| Envoy | +1 | 4 |
| Contributor | +1 | 4 |
| Spiritguide | +1 | 4 |
| Homecoming | +1 | 3 |
| **Total** | | **39** |

The rule should automatically apply to future achievement chains.

### Progression rules

- Advancing from rank 0 to rank I grants one point.
- Advancing from rank I to rank II grants one point.
- Crossing multiple previously unearned ranks simultaneously grants one point for each rank crossed.
- Alpha Player's own rank-ups must never grant Alpha Player points.
- Multiple legitimate progression sources may contribute during the same gameplay event.
- No additional points are granted once Alpha Player is globally sealed.

### Examples

| Event | Alpha Player points |
|---|---:|
| Avatar levels up | +1 |
| Avatar levels up and unlocks a Firestarter rank | +2 |
| Encounter unlocks Adventurer and Combatant ranks | +2 |
| Soul-link gift also unlocks a Spiritguide rank | +6 |
| Contributor advances directly from rank I to rank III | +2 |
| Alpha Player advances to Worldwalker | +0 |

### Duplicate prevention

Each achievement rank may contribute to Alpha Player only once per account.

Reconnecting, refreshing the achievement panel, replaying an event, restarting the server or re-earning a rank following threshold changes must not grant duplicate points.

Use durable server-side tracking and transactional persistence where necessary.

**Implementation assumption requiring confirmation:** The new progression source applies prospectively. Previously earned achievement ranks are not automatically awarded retroactive Alpha Player points. Existing earned ranks should establish the initial baseline for duplicate prevention.

## 4. Repair the Legendborn restriction

Only the first 100 player accounts to legitimately reach Legendborn may obtain rank IV.

The current implementation contains a potential inconsistency between stored achievement rank and ranks recalculated from numerical progress.

A player may reach 160 points but fail to secure a Legendborn place. Subsequent rank calculations can nevertheless interpret those points as rank IV.

### Required corrections

- Make the legitimately awarded Alpha Player rank authoritative.
- Numerical progress alone must never grant Legendborn.
- Ensure a player account can occupy only one Legendborn place.
- Reserve a Legendborn place and persist the awarded rank atomically.
- Prevent concurrent requests from exceeding the global limit.
- Prevent lost progress when multiple qualifying events occur simultaneously.
- Prevent a server interruption from consuming a place without awarding the corresponding rank.
- Ensure progress cannot change after global closure.

The achievement panel, player profile, available avatar titles, SCRIBES announcements and daily gem rewards must all agree on the player's legitimately earned rank.

### Global state initialization

Review `alphaPlayerGlobalLock.ts`.

The existing first-row initialization requires particular attention. An absent database row can result in `Number(undefined)` being interpreted as a defined lock timestamp. Additionally, selecting a nonexistent row with `FOR UPDATE` does not provide the required protection against concurrent initialization.

Ensure the global state exists reliably before attempting transactional locking.

### Existing player records

Audit existing Alpha Player records and global state before deploying the correction.

Preserve legitimate Legendborn awards, earned ranks and accumulated progress. Identify inconsistencies without silently resetting achievements, revoking legitimate rewards or reopening the achievement.

Any ambiguous historical records requiring manual correction must be reported to Babuni.

## 5. Permanent global closure

When the 100th Legendborn place is awarded, the entire Alpha Player achievement chain closes permanently for everyone.

This is intentional.

Every participating player retains their legitimately earned rank, titles and daily gem bonus forever.

Players below Legendborn must not experience their achievement as unfinished. Their final earned rank becomes their personal maximum rank.

### Achievement presentation after closure

| Earned rank at closure | Final presentation | Permanent daily bonus |
|---|---|---:|
| Initiate | Completed — Initiate | +20 |
| Seasoned Survivor | Completed — Seasoned Survivor | +40 |
| Worldwalker | Completed — Worldwalker | +60 |
| Legendborn | Completed — Legendborn | +80 |

After closure:

- Display the player's final rank as completed.
- Fill the achievement progress bar completely for players with an earned rank.
- Remove unreachable next-rank requirements.
- Remove partially filled progression indicators.
- Preserve the appropriate rank artwork and title.
- Retain the player's actual historical progress internally.
- Never grant an unearned rank merely to complete the presentation.
- Hide the achievement from accounts that never earned a rank.

A Worldwalker with 137 points should see a completed Worldwalker achievement, not an unfinished journey toward Legendborn.

The player's historical accomplishment is the focus, not what remained beyond reach.

## 6. Communicate the value of Alpha Player

The achievement's value must be understandable without requiring players to discover its mechanics independently.

Players should understand:

- Why Alpha Player exists.
- Which activities contribute to progression.
- That every rank grants a permanent daily gem bonus.
- That only 100 players can become Legendborn.
- That the entire achievement closes when those places are filled.
- That earned rewards remain available after closure.
- That the bonus is collected through the daily Hearth Blessing.

### Proposed achievement introduction

*The first adventurers of Morkahja help shape a world still finding its form. Through their journeys, discoveries, trials and the souls they guide into these lands, they leave a lasting mark upon its history.*

*Every Alpha Player rank grants an additional 20 gems whenever the Hearth Blessing is claimed. Only the first 100 adventurers to become Legendborn will reach the highest rank, earning a permanent bonus of 80 gems per claim.*

*When the hundredth Legendborn rises, the achievement is sealed. Every rank earned before that moment remains yours forever.*

### Proposed progression tooltip

Earn Alpha Player points through avatar level-ups, deaths, completed soul-links and newly earned achievement ranks.

- Avatar level-up: +1
- Avatar death: +1
- Completed soul-link gift: +5
- New achievement rank: +1

Every rank grants 20 additional gems with your Hearth Blessing.

### Proposed completed achievement text

*Your place among the early adventurers of Morkahja is forever remembered. The Alpha Player achievement has been sealed, and your earned rank and its blessings remain yours.*

The achievement should communicate recognition and opportunity clearly, without intrusive reminders, artificial urgency or unnecessary promotional pressure.

## 7. Technical implementation

Review the following source files before making changes.

### Server achievement domain

- `server/src/domain/achievements/alphaPlayerAchievement.ts`
- `server/src/domain/achievements/alphaPlayerProgress.ts`
- `server/src/domain/achievements/alphaPlayerGlobalLock.ts`
- `server/src/domain/achievements/achievementEngine.ts`
- `server/src/domain/achievements/achievementPersistence.ts`
- `server/src/domain/achievements/achievementTitleSources.ts`
- `server/src/domain/achievements/achievementDailyReward.ts`
- `server/src/domain/achievements/dailyRewardService.ts`
- `server/src/domain/achievements/firestarterProgress.ts`
- `server/src/domain/achievements/spiritguideProgress.ts`
- `server/src/domain/achievements/homecomingProgress.ts`
- `server/src/domain/achievements/soulLinkGift.ts`

### Services and shared contracts

- `server/src/services/achievementService.ts`
- `server/src/services/gameEventService.ts`
- `shared/src/contracts.ts`

### Client

- `client/src/ui/dashboard/AchievementPanel.tsx`
- Relevant achievement notifications, avatar title selection and player profile components.

Use a shared, authoritative server-side mechanism for awarding the new achievement rank-up points.

Do not rely exclusively on SCRIBES unlock announcements as the progression source. The existing announcement handlers can report only the highest rank reached during a multi-rank advancement. SCRIBES should communicate an accomplishment, not determine entitlement to progression.

Avoid circular dependencies, recursive rank-up processing and unnecessary architectural changes.

Ensure read-only achievement requests cannot create awards or reserve Legendborn places.

## 8. Required verification

### Progression

- [ ] Existing level-up progression remains unchanged.
- [ ] Existing death progression remains unchanged.
- [ ] Existing soul-link progression remains unchanged.
- [ ] Every other achievement grants one point per newly earned rank.
- [ ] Simultaneously earned ranks grant the correct total.
- [ ] Multiple legitimate progression sources accumulate correctly.
- [ ] Alpha Player cannot award points to itself.
- [ ] Previously credited ranks cannot award duplicate points.
- [ ] Concurrent events cannot overwrite earned points.

### Legendborn restriction

- [ ] Global state initializes correctly on a fresh database.
- [ ] The first 100 legitimate Legendborn awards succeed.
- [ ] A 101st Legendborn award is impossible.
- [ ] Concurrent attempts to claim the final place cannot exceed the limit.
- [ ] The same account cannot consume multiple places.
- [ ] Failed transactions do not consume places.
- [ ] Rank reconciliation cannot bypass the global restriction.
- [ ] Unauthorized Legendborn titles and rewards cannot be obtained.
- [ ] No Alpha Player progression occurs after closure.

### Player experience

- [ ] The achievement displays correct progression before closure.
- [ ] Each earned rank displays as completed after closure.
- [ ] Lower-ranked players retain their earned titles and bonuses.
- [ ] Unreachable rank requirements disappear.
- [ ] Players without an earned rank do not see an unfinished achievement.
- [ ] The client reflects global closure through the existing refresh mechanisms.
- [ ] Daily gem rewards remain consistent with the final earned rank.
- [ ] Maximum daily reward remains 120 gems.
- [ ] Other achievement chains continue functioning independently.

## 9. Documentation and delivery

Follow the repository's `AGENTS.md` and `docs/DOCUMENTATION.md`.

Record the approved design, technical implementation, verification evidence and deployment status in the appropriate project documents.

Run the relevant achievement regression tests, concurrency tests and server/client type checks. Complete the full release gate before deploying.

Preserve existing player data, achievement artwork, titles, thresholds and rewards unless separately authorized.

**Creative direction:** Babuni  
**Brief and source analysis:** ChatGPT (GPT-6.2)  
**Implementation:** Pending  
**Runtime verification:** Pending  
**Deployment:** Pending

---

**Core principle:** Alpha Player is not an ordinary progression achievement. It is a permanent expression of gratitude toward the adventurers who helped Morkahja become what it is.

---

## Audit against the code (2026-12-07)

Claude Code (Claude Opus 5.5), manager session. Read from source; no live record was inspected.

- **The initialization bug is worse than "potential".** Without a row in `achievement_global_state`, `tryClaimAlphaPlayerRank4Slot` gets `Number(undefined)`, treats the achievement as locked and never creates the row. So no place can be claimed at all.
- **The recalculation hides it.** `reconcileAchievementProgress` then lifts an account with 160 points to rank 4 without a place. If the live table has no row, every live Legendborn so far came this way. They were within the first 100, so the proposal is to give each of them a place in the correction, in the order they reached it where that is known. Report the list to Babuni first.
- **Lost points.** `addAlphaPlayerProgress` reads and then writes without a row lock (already on the roadmap since D-068).
- **Announcements.** The previous rank is also calculated from points, so announcements and stored rank can disagree.
- **120 gems is right:** 1 base + 36 (nine chains) + 3 (Homecoming) + 80.
- **Rank loss elsewhere.** Recalculation lowers ranks in other chains after a threshold change (Adventurer, 2026-12-07); Firestarter already keeps earned ranks. Duplicate prevention must therefore not depend on the current rank.
- **No retroactive points** is the brief's working assumption and is built that way, with the starting baseline stored so that Babuni can still decide otherwise.

## Babuni's answers (2026-12-07), overriding the text above

- **All achievement ranks count, also the ones already earned.** The total of an account's ranks in the other achievements is added to its Alpha Player points: once for existing ranks, then one point per new rank.
- **Earned Adventurer ranks are not kept** under the new thresholds. An account with 900 encounters loses Trailblazer.
- *Manager's reading:* the one-time credit uses the ranks after the new Adventurer thresholds. Every rank counts once per account, and points already given are never taken away. The credit goes through the normal Legendborn limit, accounts with the most points before the credit first.

## Babuni's correction to the player texts (2026-12-07), replaces section 6

- **The game explains how the achievement progresses, not what it gives.** No gem amounts, no overview of ranks and their points, no Legendborn places left, no notice that the achievement will close.
- **No unnecessary numbers.** The card shows the same progress line as the other achievements.
- **A small "?" beside the Achievements title** says that every achievement rank increases the gems of the Hearth Blessing, and that the blessing has to be claimed. It names no amount.
