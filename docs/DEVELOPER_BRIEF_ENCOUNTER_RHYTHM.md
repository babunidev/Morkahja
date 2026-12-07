# Developer brief — two timers per encounter, and results that land on time (D-089)

**Direction:** Babuni, 2026-12-07 (explained in German). **Written by:** Claude Code (Claude Opus 5.5), manager session. **Status:** built and released 2026-12-07 (0.9.0-beta.100). Babuni tests locally before any release.

## Why

Rewards and lost essences lie in position before they can be clicked, because the timer is still running. The player wants to click, nothing happens, and it feels clumsy. The timer itself is wanted: it gives the game its rhythm. So the timer stays, and the items arrive later.

## What Babuni decided

1. **Nothing lies there locked.** Rewards leave the encounter late enough that they land when the timer ends. Lost essences (and lost items) leave their slot or the inventory late enough that they land when the timer ends. From then on they can be clicked.
2. **The timer keeps running as it does now.**
3. **Exactly two timers per encounter, under all circumstances.** At the moment there are usually three: apparently one until the die appears, and another when the solutions fly up.
   - **Timer 1:** from the click that collects the reward, sends the loss away or presses Continue, until the solutions are in their slots and can be used. It covers everything in between: the item flying to the inventory, the arrow's animation, the new encounter appearing, the solutions and the die appearing, the solutions flying into their slots.
   - **Timer 2:** from using the solution until the player can click again. At that moment the rewards or losses are in position.
4. **The golden line frames the whole encounter.** It starts as a full line around the picture. It opens at the top centre, behind the region plate, and shrinks in both directions at once: along the top, down both sides, then along the bottom and together, as the bottom line does today.

## Details proposed by the manager session

Defaults: change them if the code or the look gives a good reason, and say so in the report.

- **Same length as now.** The total waiting time does not grow. Timer 1 starts earlier than today, so it lasts longer on screen without the player waiting longer.
- **Several rewards or losses** may start one after another but land together, so none lies there locked. The ready wobble plays on landing.
- **The last collected item starts timer 1**, when several have to be collected one by one.
- **Nothing to collect:** the Continue arrow follows the same rule. It is in place and usable when timer 2 ends.
- **Sets of several solutions:** timer 2 starts with the action that completes the set, not with each pick. The short lock between picks shows no timer.
- **Party:** while waiting for other players there is no known end, so no line runs. Timer 2 starts when the result is on its way.
- **Loading:** timer 1 starts before the next encounter has arrived, so its end is an estimate at first. A correction changes the speed from the current length. The line never jumps back to full and never ends before the solutions can be used.
- **First encounter, reload, travel, Atranor, level-up:** no click comes before them, so timer 1 starts when they appear. Never more than two timers here either.
- The line moves at an even speed along its whole path and passes the cut corners cleanly.

## Technical notes

- `client/src/ui/game/frameTimer.ts` already knows two phases (D-013, revision of 2026-11-13). Find out why three lines appear before changing the model: a phase key that changes with the snapshot, or a phase that ends and starts again, are the first places to look.
- Drawing: `DecorativeEdgeFrame.tsx` and `encounterFrameGeometry.ts`. Planning: `SolutionBlock.tsx` and `ResultBlock.tsx`. Flights: `rewardFlyAnimation.ts` and the loss animation.
- The server has its own lock (`actionReadyAt`, `ENCOUNTER_ACTION_ENABLE_DELAY_MS`). What looks usable must be accepted by the server.
- A hidden browser tab must not leave items missing or locked. Without animations (reduced motion), items simply appear when the timer ends.
- The timer line lies behind the region plate, the solutions, the die and the rewards, and takes no clicks.

## Tests

Narrow tests (D-084): two timers for a normal encounter, a loss, an empty result, a set, Atranor and a level-up; a correction never lengthens the line; landing time equals ready time for one and for five items; the line's geometry at full, half and nearly empty. Plus `npx tsc -b` in `client`. Screenshots of the line at three stages, desktop and phone, from test data.
