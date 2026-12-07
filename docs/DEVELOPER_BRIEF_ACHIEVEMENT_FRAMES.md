# Morkahja — Developer Brief: Avatar Frames & Achievement Rewards

**Date:** 2026-12-07  
**Creative direction:** Babuni  
**Status:** Approved concept — implementation pending

## 1. Objective

Transform avatar frames into a more meaningful cosmetic collection, connecting achievement progression with permanent visual rewards.

Every completed achievement rewards a unique avatar frame. Players should be able to celebrate their accomplishments, discover their available frames and freely explore different appearances before deciding which frame to equip.

The existing sequential frame selection is to be replaced with a visual, scrollable frame overview in Avatar Creation and Avatar Edit.

The artwork for the new achievement frames is being developed separately by Babuni.

## 2. Achievement frame rewards

Every achievement chain rewards one unique avatar frame upon reaching its highest rank.

| Achievement | Required rank title | Rank |
|---|---|---:|
| Adventurer | Trailblazer | IV |
| Firestarter | Fateforger | IV |
| Blessed | Divine Gambler | IV |
| Combatant | Warlord Eternal | IV |
| Trickster | Master of Paradox | IV |
| Helper | Beacon of Aid | IV |
| Envoy | Kindred Soul | IV |
| Contributor | Patron | IV |
| Spiritguide | Elder | IV |
| Homecoming | Child of Morkahja | III |
| Alpha Player | Legendborn | IV |

**Total: 11 new collectible frames.**

Final frame IDs, names, artwork and individual gem costs will be supplied through the artwork and content production process.

Future achievement chains should be able to reward additional frames through the same system.

### Ownership rules

- Achievement frames are permanently unlocked for the entire player account.
- All existing and future avatars on that account can use them.
- Achievement frames have no race or role restrictions.
- Avatar death or deletion does not remove unlocked frames.
- Changes to achievement thresholds do not revoke previously granted frames.
- Unlocking a frame does not automatically equip it.
- Equipping a frame requires its configured gem cost.

### Alpha Player exception

The Alpha Player frame is exclusively awarded to the first 100 players who legitimately achieve Legendborn.

Players whose lower Alpha Player rank becomes their personal maximum after global closure do not qualify for the frame.

The reward must rely on the authoritative Legendborn award, not numerical Alpha Player progress or the completed appearance of the achievement card.

## 3. Retroactive rewards

Players who have already completed achievements before the introduction of achievement frames must receive their corresponding rewards.

The server should reconcile existing achievement records with frame entitlements.

This process must be:

- Automatic.
- Idempotent.
- Server-authoritative.
- Safe across server restarts and concurrent requests.
- Independent of the avatar currently selected.

Each previously earned frame receives its own unlock presentation.

For example, a player who has completed Adventurer, Firestarter and Homecoming receives three separate frame unlock screens, presented sequentially.

Do not combine them into a single summary notification.

Once granted, ownership is permanent. Reconnecting, refreshing or receiving the same achievement event again must not duplicate the reward.

Where historical completion cannot be reliably established, report the discrepancy rather than silently granting or denying a frame.

## 4. Frame unlock presentation

Introduce a dedicated frame unlock screen using the existing Morkahja visual language.

The presentation should feel like receiving a meaningful collectible reward rather than reading a system notification.

### Content

The screen displays:

- Heading: **New Frame Unlocked**
- The frame's individual name.
- The currently selected avatar's portrait inside the newly unlocked frame.
- The achievement responsible for the reward.
- The gem cost of equipping the frame.
- An option to equip the frame immediately.
- An option to continue without equipping it.

### Example

**New Frame Unlocked**

*Trailblazer*

[Current avatar portrait displayed inside the new frame]

Awarded for reaching the highest rank of Adventurer.

**Equip — 30 gems**

**Continue**

The name and cost above are illustrative, not approved catalog values.

### Equipping behavior

Pressing Equip immediately applies the frame to the selected avatar and deducts its configured gem cost.

The operation must use the same authoritative eligibility, pricing and transaction rules as Avatar Edit.

If the player has insufficient gems, the frame remains unlocked and can be equipped later. Continuing never costs gems.

If no active avatar is selected, the reward can still be acknowledged, using the frame artwork alone. Immediate equipping is unavailable until an eligible avatar exists.

### Multiple rewards

When several frames are unlocked, present them one at a time.

The player may equip or dismiss each frame independently. Equipping one does not prevent the remaining unlock screens from appearing.

Unlock notification acknowledgement must be persisted so that unacknowledged rewards survive disconnections, while acknowledged rewards do not repeatedly appear.

Do not interrupt an active encounter or its result sequence. Present pending rewards at an appropriate existing interface boundary.

## 5. New frame selection overview

Replace the existing sequential frame browsing with a dedicated visual frame picker.

Use the same reusable picker in:

- Avatar Creation.
- Avatar Edit.

### Interaction flow

1. The player presses Change beside the avatar frame.
2. The frame overview opens.
3. The player scrolls through all eligible frames.
4. Every frame displays the avatar's currently selected portrait inside it.
5. The player selects a frame.
6. The overview closes immediately.
7. The player returns to Avatar Creation or Avatar Edit with the selected frame displayed.
8. The player can reopen the overview or confirm the avatar's appearance.

Selecting a frame is a preview action. It must not deduct gems or permanently change an existing avatar until the player confirms the change.

### Visual layout

Use a compact, vertically scrollable grid of circular, fully rendered avatar previews.

Each entry displays:

- The selected avatar portrait.
- The corresponding frame.
- The frame's name.
- Its applicable gem cost.
- A subtle indication of the currently selected frame.

Use responsive column counts based on available space:

| Layout | Proposed columns |
|---|---:|
| Narrow mobile screen | 2 |
| Standard layout | 3 |
| Wider layout | 4 |

The exact column count should be determined through visual testing within the existing game interface.

Frames must remain large enough to appreciate their individual details.

Preserve the scroll position when reopening the picker during the same editing session, where practical.

### Back behavior

Closing the overview without selecting a frame retains the previous selection.

Cancelling Avatar Edit retains the avatar's original appearance and gem balance.

## 6. Frame availability and compatibility

The frame overview displays only frames the account is entitled to use and that are compatible with the avatar.

The existing race, role and entitlement restrictions remain relevant.

| Frame category | Availability |
|---|---|
| General frames | All avatars |
| Race-specific frames | Matching race |
| Role-specific frames | Matching role |
| Achievement frames | Accounts owning the frame; all races and roles |
| Founder frame | Founder accounts; all races and roles |
| Other restricted frames | According to their configured eligibility |

Locked achievement and Founder frames are not displayed in the selection overview.

Insufficient gem balance does not hide an otherwise available frame. Its price remains visible, and the player cannot confirm an unaffordable purchase.

The existing equipped frame remains available to its avatar under the established legacy-frame preservation rule.

Review both client-side filtering and server-side validation. Race and role compatibility must not rely exclusively on the client.

## 7. Frame names and catalog data

Introduce an individual name for every frame in the game.

The current repository catalog contains 100 registered frames, including the Founder frame. Each of these must receive a distinct, appropriate name.

The 11 new achievement frames bring the collection to 111 registered frames, assuming no parallel catalog additions.

### Naming principles

Names should reflect the frame's appearance, materials, cultural origin, elemental identity or thematic meaning.

- Preserve Morkahja's established mythology.
- Use concise, memorable names.
- Avoid generic numbered names.
- Avoid unnecessary repetition.
- Distinguish frames with similar visual appearances.
- Review names alongside their actual artwork.

Achievement frame names may reflect their corresponding titles, but they do not have to be identical.

All naming remains subject to creative approval.

### Catalog extension

Extend the existing frame catalog rather than introducing a separate parallel catalog.

Current data fields:

```json
{
  "frameID": 1,
  "frameGem": 42,
  "frameRace": 0,
  "frameRole": 0,
  "frameType": 1
}
```

Proposed achievement frame structure:

```json
{
  "frameID": 102,
  "frameName": "Trailblazer",
  "frameGem": 30,
  "frameRace": 0,
  "frameRole": 0,
  "frameType": 3,
  "frameAchievement": "adventurer"
}
```

The example ID, type value, name and cost are provisional.

The developer should verify available identifiers and extend the established data conventions without conflicting with Founder frames or existing restricted frame types.

Use stable achievement IDs for reward associations, not display names.

## 8. Gem costs and transactions

Maintain the distinction between unlocking a frame and equipping it.

| Operation | Gem cost |
|---|---|
| Completing an achievement | None |
| Receiving its frame entitlement | None |
| Opening the frame overview | None |
| Previewing a frame | None |
| Acknowledging an unlock | None |
| Equipping a different frame | Configured `frameGem` |
| Keeping the currently equipped frame | None |
| Equipping the same unlocked frame on another avatar | Configured `frameGem` |

Frame ownership does not waive future equipping costs.

The existing Avatar Edit price calculation already supports charging for changed frames, portraits and names. Extend and reuse this implementation.

The server must validate:

- Account ownership.
- Avatar ownership and active status.
- Frame availability.
- Race and role compatibility.
- Authoritative frame price.
- Sufficient gem balance.

Gem deduction and frame application must occur within the same transaction.

Never accept a client-supplied price as authoritative.

**Creation pricing clarification:** Avatar Creation currently has no appearance-change cost. The working proposal is to charge the configured price when initially equipping an achievement frame during creation, while preserving the existing free creation behavior for ordinary frames. Confirm this distinction before implementing it.

## 9. Technical integration

Review the current repository and existing frame, achievement and cosmetic entitlement systems before implementing changes.

### Existing source files

| Source | Responsibility |
|---|---|
| `server/game/frames.json` | Frame catalog and pricing |
| `shared/src/avatarFrames.ts` | Shared frame eligibility |
| `shared/src/avatarEdit.ts` | Avatar editing and price calculation |
| `server/src/services/avatarEditService.ts` | Transactional avatar appearance changes |
| `server/src/services/playerService.ts` | Player ownership and avatar creation |
| `server/src/services/gameData.ts` | Frame data definitions |
| `client/src/ui/avatar/AvatarCreation.tsx` | Creation and editing interface |
| `server/src/domain/achievements/` | Achievement progression and completion |
| `shared/src/contracts.ts` | Shared API contracts |

Extend the existing shared frame eligibility mechanism, `mayUseFrame`, to support achievement entitlements and consistent compatibility checks.

Preserve existing general, Founder and legacy frame behavior.

### Account data

Persist achievement frame ownership and pending unlock acknowledgements at account level.

Prefer extending the existing player document and cosmetic entitlement conventions over introducing a separate subsystem.

Frame ownership should remain independent of current achievement rank after the reward has legitimately been granted.

All award paths must use the same idempotent mechanism:

- Live achievement completion.
- Retroactive reward synchronization.
- Future achievement additions.

Do not use client notifications or SCRIBES announcements as authoritative proof of frame ownership.

### Alpha Player dependency

The Alpha Player technical corrections described in the separate developer brief must be completed and verified before enabling its exclusive frame reward.

Otherwise, the existing rank-recalculation flaw could potentially grant the frame to an account without a legitimate Legendborn place.

## 10. Implementation stages

### Stage 1 — Catalog preparation

- Review all existing frame records.
- Introduce the frame name field.
- Prepare and approve names for existing frames.
- Register the new achievement frame artwork.
- Configure approved frame IDs, costs and achievement associations.

### Stage 2 — Ownership and reward logic

- Implement permanent account-level entitlements.
- Connect achievement completion to frame rewards.
- Implement retroactive reward synchronization.
- Enforce Alpha Player exclusivity.
- Implement durable unlock acknowledgement.

### Stage 3 — Frame overview

- Build the reusable scrollable frame picker.
- Render live portrait and frame combinations.
- Integrate it into Avatar Creation and Avatar Edit.
- Implement selection, cancellation, pricing and eligibility behavior.

### Stage 4 — Unlock presentation

- Build the individual frame reward screen.
- Implement sequential reward presentation.
- Integrate immediate equipping.
- Handle insufficient gems and unavailable avatars.
- Integrate presentation with the existing game interface flow.

### Stage 5 — Verification and release

- Verify catalog integrity and artwork references.
- Run relevant server and client regression tests.
- Perform desktop and mobile layout testing.
- Verify retroactive reward behavior on test accounts.
- Complete the full release gate before deployment.

## 11. Acceptance criteria

### Achievement rewards

- [ ] Every achievement awards its corresponding frame at maximum rank.
- [ ] Homecoming awards its frame at rank III.
- [ ] Only legitimate Legendborn accounts receive the Alpha Player frame.
- [ ] Previously completed achievements grant their frames retroactively.
- [ ] Frames remain unlocked permanently.
- [ ] All compatible existing and future avatars can use unlocked frames.
- [ ] Duplicate events cannot create duplicate rewards.

### Frame overview

- [ ] Both Avatar Creation and Avatar Edit use the same picker.
- [ ] Only eligible frames appear.
- [ ] Race and role restrictions work correctly.
- [ ] Locked Founder and achievement frames are hidden.
- [ ] Every frame displays the avatar's selected portrait.
- [ ] Names and relevant costs are visible.
- [ ] Selecting a frame returns immediately to the previous screen.
- [ ] Previewing does not spend gems.
- [ ] The grid works on desktop and mobile.

### Unlock presentation

- [ ] Each newly unlocked frame receives an individual presentation.
- [ ] The selected avatar appears inside the frame.
- [ ] Multiple rewards are presented sequentially.
- [ ] Immediate equipping deducts the correct gem cost.
- [ ] Continuing does not spend gems.
- [ ] Insufficient funds do not remove ownership.
- [ ] Pending rewards survive reconnections.
- [ ] Acknowledged rewards are not shown repeatedly.
- [ ] Active encounters are not interrupted.

### Security and compatibility

- [ ] Unauthorized frame selection is rejected server-side.
- [ ] Gem deduction and frame changes are atomic.
- [ ] Concurrent reward grants are safe.
- [ ] Existing avatars retain their appearance.
- [ ] Existing Founder entitlements remain intact.
- [ ] Existing frame identifiers and artwork references remain valid.
- [ ] No existing player data is lost.

## 12. Documentation

Follow `AGENTS.md` and `docs/DOCUMENTATION.md`.

Record approved decisions, implementation progress, test results, known limitations and deployment status according to the established repository workflow.

**Creative direction and artwork:** Babuni  
**Technical concept and developer brief:** ChatGPT (GPT-6.2)  
**Implementation:** Pending  
**Verification:** Pending  
**Deployment:** Pending

---

## Design principle

An achievement frame is a visible chapter of an adventurer's history. Its value lies in what it represents, not merely in its appearance. The frame collection should allow every avatar to carry a personal expression of the player's journey through Morkahja.

---

## Audit against the code (2026-12-07)

Claude Code (Claude Opus 5.5), manager session.

- **Race and role restrictions are new, not existing.** `frameRace` and `frameRole` are in the data (29 and 11 of the first 99 frames), but nothing reads them, so every avatar can choose every frame today. Enforcing them shortens the choice. An avatar keeps the frame it has.
- **`frameType` 3** is free for achievement frames (1 everyone, 2 founders, 1002 frame 31). The founder frame is 101, so 102 to 112 are free; 100 has a picture but no data.
- **The founder frame costs founders no gems** (D-088). That stays, although achievement frames cost gems.
- **Order matters for Adventurer.** With the new thresholds, an account between 800 and 1,599 encounters drops below Trailblazer as soon as its achievements are recalculated, and would then not get the frame retroactively. Babuni decides whether earned ranks are kept; settle it before the threshold change is released.
- **Stage 3 (the picker) can be built first.** Stages 2 and 4 follow the Alpha Player correction.
- **Open for Babuni:** names for the existing frames, gem costs of the new ones, and whether an achievement frame costs gems at avatar creation (working proposal: yes).
- **Artwork ready so far:** Trailblazer, Fateforger, Divine Gambler, Warlord Eternal.

## Babuni's answers (2026-12-07), overriding the text above

- **Avatar creation:** every unlocked frame is free, achievement frames included.
- **Existing avatars:** the first equip of each achievement frame is free, for one avatar. After that, equipping it on an avatar through Edit avatar costs its gems. The unlock screen offers the free equip. It stays available if the player presses Continue, and using the frame on a newly created avatar does not use it up (manager's reading).
- **Adventurer:** earned ranks are not kept under the new thresholds, so Trailblazer's frame needs 1,600 encounters, also retroactively. A frame once granted stays.
- **Names:** the manager session proposes names for the existing frames; Babuni approves them.
- **Names approved (2026-12-07):** all names in [frame_names.csv](data/frame_names.csv), including the founder frame's.
- **Races corrected:** frame 64 is Verdani; 58, 61, 62 and 69 are Grimnir. Frame 86 (Golden Gale) stays Aevis.
- **Same soul:** a fallen avatar that returns as the same soul is the same avatar and always keeps its frame.

## Build details for the achievement frames (2026-12-07)

Babuni asked to build the feature now; the last frames are almost done. IDs, names and cost are the manager's proposal and one-line data changes.

| Frame | Name | Achievement | Artwork by Babuni |
|---:|---|---|---|
| 102 | Trailblazer | Adventurer IV | `trailblazer_frame.webp` |
| 103 | Fateforger | Firestarter IV | `fateforger_frame.webp` |
| 104 | Divine Gambler | Blessed IV | `divine_gambler_frame.webp` |
| 105 | Warlord Eternal | Combatant IV | `warlord_eternal_frame.webp` |
| 106 | Master of Paradox | Trickster IV | `master_of_paradox_unwarped.webp` |
| 107 | Beacon of Aid | Helper IV | `beacon_of_aid_frame.webp` |
| 108 | Kindred Soul | Envoy IV | `kindred_soul_frame.webp` |
| 109 | Patron | Contributor IV | `patron_frame.webp` |
| 110 | Elder | Spiritguide IV | `elder_frame.webp` |
| 111 | Child of Morkahja | Homecoming III | `child_of_morkahja_slim_frame.webp` |
| 112 | Legendborn | Alpha Player IV | `legendborn_frame.webp` |

- Each costs 42 gems after its free first equip, the highest price a frame has today.
- A frame is added to the data once its picture exists. An account that reached the rank earlier then receives it through the same check.
