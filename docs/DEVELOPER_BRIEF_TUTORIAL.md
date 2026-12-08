# Developer brief: tips and tutorial (D-092)

**Date:** 2026-12-08. **Direction:** Babuni. **Brief and draft texts:** Claude Code (Claude Opus 5.5), manager session. Babuni still reads the texts; keep them together in one file so they are easy to change.

## Rules

- Small pop-ups in the game's own style that say the next step. Short sentences, no unnecessary numbers.
- Every tip has the "Tips and tutorial" check mark and closes with one tap. Unticking it turns all tips off, through the existing setting (`client/src/ui/tips.ts`).
- Everyone sees the tips until they turn them off, existing players too. Each tip appears once, at the first moment it fits.
- Settings get "Show the tutorial again", which also turns the tips back on.
- Seen tips are remembered in the browser, like the setting.
- One tip at a time. Unlock cards come first. A tip never uses up a player's time in an encounter or holds up a party; nothing is blocked after it closes.
- "Tap" on touch screens, "mouse over" or "click" with a mouse.

## Ready to accept

After a new avatar's three skills, the specialization picker opens with a fitting type already selected (one the avatar has a skill for), so Accept is enough. Then both equipment slots are already filled with two different starting items, and Continue is enough. Both can be changed as today, for free where it is free today. The avatar must really have them afterwards, also if the player leaves in between. The three skills stay the player's own choice. Bots are unchanged.

## The first steps

| Moment | Text |
|---|---|
| First time in the main menu, no avatar | **Welcome to Morkahja!** Choose a slot and create your first avatar. |
| First time in the main menu, with an avatar | **Welcome to Morkahja!** Little tips will show you around. |
| First avatar creation | Labels on the screen. Race: *Who are your people?* Role: *How do you face the world?* Portrait and Frame: *Choose your look.* Name: *What will they call you?* Accept: *Begin your journey.* |
| First skills | Choose the skills your avatar starts with. They refill every night. |
| First specialization | Your avatar is especially good at one kind of skill. One is already chosen. Keep it or pick another. |
| First equipment | These two items are ready for your journey. Keep them, or tap a slot to change one. |
| After that | **Your avatar is ready!** Enter the world. (The button that enters the world glows.) |

## The first encounter

One transparent overlay over the whole game screen, with a short label at each place. One tap closes it. Timer 2 cannot start before the player uses a solution, so nothing is lost while reading; in a party with others, show it at the next encounter played alone.

| Place | Label |
|---|---|
| Encounter picture | Mouse over the picture to see its title. (Touch: Tap the picture to see its title.) |
| Region plate | Open the map here. |
| Solutions | Use an item or a skill. |
| Die | Roll the die only when you have nothing else. |
| Inventory, Skillbook | Your items. / Your skills. |
| Lore | Read the lore! |
| Call for help | Call others to help you. |

## Later, the first time it happens

| Moment | Text |
|---|---|
| First result | The higher the roll, the better the outcome. Tap what you find to collect it. |
| First lost essence | Essences are your lives. Don't lose them all! |
| First time in Atranor | Your essences are gone, and you stand in Atranor. Roll well to return to life. An Atranor item brings back more essences. |
| First level-up | You grew stronger! Choose a new skill. |
| First gem | Gems open new lands, dice and frames. Claim your Hearth Blessing under Achievements for more. |
| First return to the main menu after playing | Keep your recovery file safe. It is the only way back to your account. |

Check each text against the actual rules and report what isn't true.

## Checks

A test for "once, until turned off, and again after the reset". The whole first journey with a new local account, on desktop and phone size, with screenshots of each tip. An existing account, tips turned off, and a reload in the middle.
