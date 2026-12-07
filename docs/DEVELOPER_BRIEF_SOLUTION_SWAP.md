# Developer brief — swap the solution in a slot (D-087)

**Direction:** Babuni, 2026-12-07. **Written by:** Claude Code (Claude Opus 5.5), manager session. **Status:** built and released 2026-12-07 (0.9.0-beta.99). Babuni tests locally before any release.

## Why

When several solutions fit a slot, the game shows the named one, then an equipped one, then always the lowest ID. A player with two Ambush skills, one that refills every night and one learned in an encounter, cannot choose which one to spend.

## What Babuni decided

1. **Which solution a slot suggests:** the primary (named) solution, always first; then an equipped item; then the remembered choice; then a random one among everything that fits. Never simply the first one found.
2. **Swap symbol:** a small symbol in the **top left** corner of the solution icon, shown only when there is something to swap to. Top left rather than bottom left, so a thumb is less likely to hit it by accident on a phone.
3. **Opening the choice:** a right click on the solution, or a tap or click on the symbol. This is the game's first right-click feature.
4. **The choice:** a Skillbook screen (for skills) or an Inventory screen (for items) showing only what can replace this solution. Choosing one puts it in the slot.
5. **Every solution can be swapped**, the primary one too. The primary is still suggested first the next time.
6. **Not in the list:** solutions already shown in another slot.
7. **Remembered:** the choice is remembered for that type and suggested the next time, until the player chooses another.
8. **Also fix:** `refillFor` in `shared/src/solutionSet.ts` compares types with `===`, so a spent Ambush slot does not refill across Hunt and Stealth. Use `sameSolutionCategory` (D-082).

## Details proposed by the manager session

The first four were in the plan Babuni approved. The rest are defaults: change them if the code gives a good reason, and say so in the report.

- The random pick stays the same for the whole encounter; a reload does not change it.
- The memory belongs to the avatar, per solution category (`solutionCategory`). If the remembered solution is not available, the pick is random and the memory stays.
- A slot can be swapped until it has been used. Locked picks (D-025) keep their item and roll.
- Swapping never rerolls. A replacement for the primary counts as an alternative and uses the slot's existing secondary roll.
- The list also offers the primary after it was swapped out, so the player can go back. Going back does not change the memory.
- A slot without an alternative type has nothing to swap to.
- When a swapped-in solution runs out during a set, refill with the same order among alternatives; use the swapped-out primary only when no alternative is left.

## Technical notes

- `slotFaces`, `allocateSolutionSet` and `refillFor` are shared by client and server. Both must reach the same result, and the server decides: what the icon shows is what is spent. Check every caller, including the reveal of set picks, the final resolution and the older single-slot path in `server/src/engine/encounterResolver.ts`.
- `allocateSolutionSet` currently gives every pick the primary first. A swapped-out primary must not be spent that way.
- The random order must be stable while charges change during the encounter, for example seeded per encounter instance, avatar and slot.
- The server validates a swap: owned, has a charge, fits the slot, not shown in another slot, slot not used yet, encounter still open.
- Avatar data is JSONB. Save the memory under a row lock (AGENTS.md, concurrent writes). Existing avatars have no memory and need no conversion. Bots and older clients send no swap and must keep working.
- The symbol must not trigger the solution, its tooltip or the long press. The right click must not open the browser menu. Keep icon sizes and tooltips as in the game.
- In a party, an open choice screen follows D-075: it pauses the party only until that player has chosen their action.

## Tests

Narrow tests (D-084): order of suggestion; the random pick covers all candidates and stays stable; swapping an alternative and the primary; no duplicate across slots; locked picks unchanged; invalid swaps refused; memory saved, suggested and kept when unavailable; refill across Hunt and Stealth. Plus `npx tsc -b` in `client` and the server type check. Screenshots of the symbol and the choice screen, desktop and phone, from test data.
