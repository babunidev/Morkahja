# Encounter-specific item audit — 2026-12-08

## Closure — 2026-12-14

All 25 retrospective item designs approved and released by beta.107; eight prior category corrections released in beta.108. Final source audit confirms 120/120 geographic encounters each have one distinct named item, with matching normalized category and family. The final approved changes to 10082 Rosethorn Locket (Find) and 10237 Flameheart Amulet (Aid) are in the next-release data. See the [final production closure](CONTENT_PRODUCTION_LEDGER.md#final-management-closure--2026-12-14). All prior statuses and pending rows below are historical, not active assignments. Existing owned item types and release checks remain a developer compatibility task; no player data changed.

**Creative:** Babuni · **Management:** ChatGPT (GPT-6.2) · **Status:** Catalog audit complete; 25 correction assignments and category correction scope approved; individual designs and integration pending.

## Management authorization — 2026-12-08

Babuni approves the full retrospective 25-item correction queue and the five original shared-item associations to retain. The dedicated **Chat 07 — Encounter Items** may develop these 25 new items across all six families, one at a time, independently of the geographic production rounds. The queue is authorized; the specific new item designs, names, descriptions, reserved IDs and icon requirements still need individual creative approval before integration. No new encounters, new skills, changes to other expansions or narrative rewrites are authorized by this queue. Existing source records and player ownership remain intact until safe developer integration.

Babuni also authorizes correction of the eight flagged nonzero Slot B category mismatches. Straightforward source-backed category corrections no longer require a separate management approval; verify the meaning of the complete solution slots and compatible existing skills before making developer-ready correction specifications. Do not blindly match an obsolete type or collapse distinct alternatives. Category authorization does not authorize a global taxonomy migration, catalog-wide item retyping or unrelated mechanical changes. The single Slot A exception (20052) remains a placement review, not a mandatory move, because Slot B is normally preferred rather than universally required. Key-only fallback type 0 on 20032, 20098 and 20119 remains untouched. Source data is not changed by this approval note.

### Authorized category corrections (developer handoff pending)

| Encounter | Current B fallback | Current named item type | Required review |
| --- | ---: | ---: | --- |
| 20084 Mystical Vale | 6 | 20 | Preserve the K clue and intended Find lane; resolve legacy Travel item coherently rather than restoring retired Travel as a target category. Preserve the existing catalog item until a safe correction is specified. |
| 20091 Nagar Berserk | 30 | 10 | Verify Combat vs legacy Hunt alternatives in all four slots; align the named Combat item and compatible fallback without silently removing distinct alternatives. |
| 20092 Nagar Boar | 30 | 10 | Same Combat/Hunt review. |
| 20093 Bonecrusher | 30 | 10 | Same Combat/Hunt review. |
| 20094 Nagar Humpback | 30 | 10 | Same Combat/Hunt review. |
| 20095 Nagar Razorback | 30 | 10 | Same Combat/Hunt review. |
| 20096 Thunderhoof | 30 | 10 | Same Combat/Hunt review. |
| 20107 Silver Wolf | 30 | 26 | Reconcile the Help/Aid item and existing hunting/combat alternatives with the approved scene and legacy classification. |

20070 remains a separate unresolved Find/Purge classification review. The existing original items in 20119, 20189, 20232, 20241 and 20249 must be retained; do not make replacement items for those five under this queue.

### Retrospective production tracker — 25 approved assignments

| Encounter | Family | Item specification | Creative approval | Artwork | Integration / verification |
| --- | --- | --- | --- | --- | --- |
| 20033 — Wild Bloodfang | Combat / Ambush (legacy Hunt) | [10250 Thicket Rattle](encounter-item-drafts/20033.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20034 — Menacing Goldhorn | Combat | [10251 Horncatcher](encounter-item-drafts/20034.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20194 — The Upward Stream | Combat / Purge | [10252 Stillwater Comb](encounter-item-drafts/20194.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20195 — The Echoing Pillar | Combat / Purge | [10253 Hushfork](encounter-item-drafts/20195.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20196 — The Borrowed Shadow | Combat / Purge | [10254 Dawnwick Snuffer](encounter-item-drafts/20196.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20197 — The Unquenched Iron | Combat / Purge | [10255 Emberdraw Tongs](encounter-item-drafts/20197.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20001 — Lovely Meadows | Trick / Open Lock | [10360 Meadowlock Pick](encounter-item-drafts/20001.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20002 — Enchanted Glades | Trick / Open Lock | [10361 Runewake Disc](encounter-item-drafts/20002.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20004 — Mystic Grass | Trick / Climb | [10362 Stonegrip Gloves](encounter-item-drafts/20004.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20005 — Seraphic Plains | Trick / Climb | [10363 Pillar Wedge](encounter-item-drafts/20005.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20068 — Fey Greens | Trick / Climb | [10364 Bloomwoven Sling](encounter-item-drafts/20068.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20071 — Arcane Meadows | Trick / Climb | [10365 Boughcatcher](encounter-item-drafts/20071.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20080 — Dreamy Valley | Trick / Climb | [10366 Petalstep Staff](encounter-item-drafts/20080.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20088 — Mesmerizing Hillsides | Trick / Climb | [10367 Windstead Harness](encounter-item-drafts/20088.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.105 |
| 20211 — A Fox Among the Reeds | Aid / Heal | [10424 Reedmender Balm](encounter-item-drafts/20211.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.106 |
| 20212 — The Fading Current | Aid / Heal | [10425 Tideweave Compress](encounter-item-drafts/20212.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-08 | On `main` 2026-12-08; released in 0.9.0-beta.106 |
| 20220 — Against the Wind | Aid / Aid | [10426 Galehold Anchor](encounter-item-drafts/20220.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.106 |
| 20225 — Bread Beneath the Open Sky | Aid / Nurture | [10427 Fellowship Loaf](encounter-item-drafts/20225.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.106 |
| 20235 — A Promise in Passing | Social / Speechcraft | [10488 Wayfarer's Almanac](encounter-item-drafts/20235.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |
| 20243 — The Empty Place | Social / Inspiration | [10489 Remembrance Vessel](encounter-item-drafts/20243.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |
| 20244 — Beyond the Familiar | Social / Inspiration | [10490 Cloudshaper Prism](encounter-item-drafts/20244.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |
| 20250 — Rhythm in Stone | Social / Performance | [10491 Thunderstones](encounter-item-drafts/20250.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |
| 20011 — Magic Source | Learn | [Vortex Lens](encounter-item-drafts/20011.md); 10508 reserved by Management 2026-12-08 | Approved 2026-12-08; design recorded by Chat 05 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |
| 20074 — Mysterious Cube | Learn / Learn | [10509 Glyphweaver's Folio](encounter-item-drafts/20074.md) — specification committed | Approved 2026-12-08 | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |
| 20012 — Hidden Market | Trade | [10572 — Lanterncut Amber](encounter-item-drafts/20012.md) | Approved 2026-12-08; specification recorded | Final, by Babuni 2026-12-09 | On `main` 2026-12-09; released in 0.9.0-beta.107 |

Update the existing tracker row after every approval or handoff. Store new item specifications in `docs/encounter-item-drafts/<encounterID>.md` (separate from historical encounter drafts); check worldwide IDs, all current reservations, approved specifications and artwork prefixes before allocation. Reserve within the relevant family range with Management coordination; 10248 remains held and 10249 is already assigned to 20198. Use an existing suitable skill category, normally C with primary ID 0, and a named dedicated item normally B. Preserve other meaningful slots and verify any migration before approval. Never allocate a retired ID or overwrite concurrent work.

The [approved item rule](CONTENT_COMPLETION_PLAN.md#2026-12-08--one-individual-item-per-encounter-approved) requires an individually designed named primary item for each geographic encounter, normally in slot B, and shared existing skills. This is not an exclusive-use mechanic. This audit checks all 234 encounter records and 267 solution records in the source snapshot; universal Atranor (1) and Level up! (2) excluded from the geographic counts. Production corrections are scoped to Expansion 0; all other expansions, including inactive records, are read-only reference evidence.

Source: main commit [85a86e2e](https://github.com/babunidev/Morkahja/commit/85a86e2ef1cca1c43343efc604c3e5da7b365bd4), encounter blob `18779e5544c61533ef7713b1329526a547252688`, solution blob `3eb76ee346120e310e8c6c32397059df9e347315`. Compared named primary IDs in A/B/C/D against inventory type 2 in the solution catalog and counted distinct encounter IDs worldwide, not ordinary category-based matching. Type 0 is no category fallback, not proof of a defect. Nonzero fallback differences may be deliberate and require semantic review. Unique IDs prove only current assignment, not original authorship; proposed keep/replace choices use available studio records and existing associations, not a complete historical provenance audit. No binary art inspection or runtime tests performed.

## Coverage

| Scope | Geographic | Unique item | Shared item | No item | Outside B | Nonzero type difference | No fallback |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vale | 78 | 48 | 25 | 5 | 1 | 8 | 3 |
| Other expansions | 154 | 95 | 23 | 36 | 14 | 13 | 12 |
| Worldwide | 232 | 143 | 48 | 41 | 15 | 21 | 15 |

Findings overlap. No geographic record has more than one named inventory-type-2 item. In the Vale 72 have a named B item, one A item, five none. Of 25 shared-item Vale encounters, propose keeping five original associations (20119 Sage Key, 20189 Windward Bulwark, 20232 Wordkeeper's Stone, 20241 Storyspark Tiles, 20249 Meadow Drum), replacing the other twenty and creating five missing items. The proposed 25 new items require 25 individual icons; no IDs allocated yet. Keep items shared with other expansions in their other existing associations; do not edit expansion data. Any remaining ambiguity about original ownership is resolved individually before approval.

## Approved correction queue — Ethera's Vale

| Chat | New items | Encounter IDs |
| --- | ---: | --- |
| Combat | 6 | 20033, 20034, 20194, 20195, 20196, 20197 |
| Trick | 8 | 20001, 20002, 20004, 20005, 20068, 20071, 20080, 20088 |
| Aid | 4 | 20211, 20212, 20220, 20225 |
| Social | 4 | 20235, 20243, 20244, 20250 |
| Learn | 2 | 20011, 20074 |
| Trade | 1 | 20012 |

Continue the eight unfinished Batch C encounter/item pairs under the new rule. Retrospective queue does not add geographic encounters or reopen narratives. Each correction requires a new item specification, ID check, creative approval, icon approval, safe developer integration and verification; existing items, ownership and ordinary category matching remain intact. 20033 is raw Hunt and legacy intent requires reconciliation; verify its intended subtype before allocating item type. 20052 has a unique Rokur Crossbow in A; review rather than automatically move it. 20032, 20098 and 20119 have a key-only B slot (type 0); preserve unless a change is approved. Review the nonzero fallback differences individually (particularly the legacy Nagar slots and 20084/20107); 20070's provisional Find classification also needs separate review. No automatic taxonomy migration.

## Every current Vale encounter

| ID | Encounter | Expansion | Source family/subtype | Named item (catalog type; slot fallback) | Other primary references (exp/slot) | Findings | Proposed disposition |
| --- | --- | ---: | --- | --- | --- | --- | --- |
| 19001 | Nerevals Sanctuary | 0 | Aid/Heal | B: 10245 Healing Dewdrop Pendant (22; fallback 22) | — | Unique B item | Retain; origin not independently proven |
| 19444 | Hearthguard Sanctuary | 0 | Aid/Nurture | B: 10239 Hearthguard Stew (34; fallback 34) | — | Unique B item | Retain; origin not independently proven |
| 20001 | Lovely Meadows | 0 | Trick/OpenLock | B: 10136 Sage Key (8; fallback 8) | 20119 (0/B) | Shared | New individual item — approved assignment |
| 20002 | Enchanted Glades | 0 | Trick/OpenLock | B: 10228 Arboreal Cipher Ring (8; fallback 8) | 20178 (1001/B) | Shared | New individual item — approved assignment |
| 20004 | Mystic Grass | 0 | Trick/Climb | B: 10071 Climbing Gear (14; fallback 14) | 20044 (1001/B), 20088 (0/B) | Shared | New individual item — approved assignment |
| 20005 | Seraphic Plains | 0 | Trick/Climb | B: 10211 Seeker's Grapnel (14; fallback 14) | 20071 (0/B), 20161 (1001/B) | Shared | New individual item — approved assignment |
| 20011 | Magic Source | 0 | Learn/Learn | — | — | No item | New individual item — approved assignment |
| 20012 | Hidden Market | 0 | Trade/Trade | — | — | No item | New individual item — approved assignment |
| 20032 | Rare Treasurechest | 0 | Trick/OpenLock | B: 10069 Mystical Key (8; fallback 0) | — | No category fallback | Review intentional key-only slot; preserve until approved |
| 20033 | Wild Bloodfang | 0 | Combat/Hunt | — | — | No item | New individual item — approved assignment |
| 20034 | Menacing Goldhorn | 0 | Combat/Combat | — | — | No item | New individual item — approved assignment |
| 20051 | Nagar Charger | 0 | Combat/Hunt | B: 10105 Sturdy Net (30; fallback 30) | — | Unique B item | Retain; origin not independently proven |
| 20052 | Nagar Elder | 0 | Combat/Combat | A: 10106 Rokur Crossbow (10; fallback 10) | — | Outside B | Review slot placement |
| 20068 | Fey Greens | 0 | Trick/Climb | B: 10167 Faewoven Ladder (14; fallback 14) | 20042 (1005/B), 20080 (0/B) | Shared | New individual item — approved assignment |
| 20070 | Enigmatic Prairies | 0 | Trick/Purge | B: 10082 Rosethorn Locket (28; fallback 28) | — | Unique B item | Retain; origin not independently proven |
| 20071 | Arcane Meadows | 0 | Trick/Climb | B: 10211 Seeker's Grapnel (14; fallback 14) | 20005 (0/B), 20161 (1001/B) | Shared | New individual item — approved assignment |
| 20074 | Mysterious Cube | 0 | Learn/Learn | — | — | No item | New individual item — approved assignment |
| 20080 | Dreamy Valley | 0 | Trick/Climb | B: 10167 Faewoven Ladder (14; fallback 14) | 20042 (1005/B), 20068 (0/B) | Shared | New individual item — approved assignment |
| 20081 | Arcadian Hills | 0 | Trick/Find | B: 10090 Arcadian Keyflower (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20083 | Enchanted Gardens | 0 | Trick/Find | B: 10093 Enchanted Sunstone (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20084 | Mystical Vale | 0 | Trick/Travel | B: 10094 Wisperwind Flute (20; fallback 6) | — | Nonzero type difference | Review fallback compatibility |
| 20085 | Bucolic Dale | 0 | Trick/Find | B: 10095 Blue Runestone (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20086 | Captivating Downs | 0 | Trick/Find | B: 10096 Fairyseer Compass (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20087 | Radiant Heath | 0 | Trick/Find | B: 10097 Radiant Quill (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20088 | Mesmerizing Hillsides | 0 | Trick/Climb | B: 10071 Climbing Gear (14; fallback 14) | 20004 (0/B), 20044 (1001/B) | Shared | New individual item — approved assignment |
| 20089 | Magical Glens | 0 | Trick/Find | B: 10099 Echohorn (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20090 | Ethereal Glades | 0 | Trick/Find | B: 10100 Glademyst Geode (6; fallback 6) | — | Unique B item | Retain; origin not independently proven |
| 20091 | Nagar Berserk | 0 | Combat/Combat | B: 10102 Grimnir Boltcaster (10; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20092 | Nagar Boar | 0 | Combat/Combat | B: 10103 Baneglaive (10; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20093 | Bonecrusher | 0 | Combat/Combat | B: 10104 Banebow (10; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20094 | Nagar Humpback | 0 | Combat/Combat | B: 10107 Titanpike (10; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20095 | Nagar Razorback | 0 | Combat/Combat | B: 10108 Hornbane (10; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20096 | Thunderhoof | 0 | Combat/Combat | B: 10109 Stormtamer (10; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20098 | Common Chest | 0 | Trick/OpenLock | B: 10110 Sunstone Key (8; fallback 0) | — | No category fallback | Review intentional key-only slot; preserve until approved |
| 20107 | Silver Wolf | 0 | Combat/Protect | B: 10119 Wolfsbane Elixir (26; fallback 30) | — | Nonzero type difference | Review fallback compatibility |
| 20108 | Shena Alpha | 0 | Combat/Stealth | B: 10120 Forest Cloak (36; fallback 36) | — | Unique B item | Retain; origin not independently proven |
| 20110 | Mother Wolf | 0 | Combat/Stealth | B: 10124 Whisper Cloak (36; fallback 36) | — | Unique B item | Retain; origin not independently proven |
| 20119 | Simple Treasure | 0 | Trick/OpenLock | B: 10136 Sage Key (8; fallback 0) | 20001 (0/B) | Shared; No category fallback | Retain here — approved; remove duplicate elsewhere |
| 20185 | Earthsinger's Challenge | 0 | Social/Performance | B: 10235 Melody of Stonara (42; fallback 42) | — | Unique B item | Retain; origin not independently proven |
| 20186 | Melody's Bloomwalker | 0 | Social/Performance | B: 10236 Nereval's Cascades (42; fallback 42) | — | Unique B item | Retain; origin not independently proven |
| 20187 | Ember's Journeykindler | 0 | Aid/Inspiration | B: 10237 Flameheart Amulet (40; fallback 40) | — | Unique B item | Retain; origin not independently proven |
| 20188 | Mystic Hearth's Seal | 0 | Combat/Purge | B: 10238 Arcanist's Lodestone (28; fallback 28) | — | Unique B item | Retain; origin not independently proven |
| 20189 | Zephyr's Embrace | 0 | Aid/Protect | B: 10240 Windward Bulwark (26; fallback 26) | 20220 (0/B) | Shared | Retain here — approved; remove duplicate elsewhere |
| 20190 | Veilwalker | 0 | Trick/Stealth | B: 10241 Whisperstep Boots (36; fallback 36) | — | Unique B item | Retain; origin not independently proven |
| 20191 | Slumbering Ogru | 0 | Trick/Stealth | B: 10242 Shadowstep Boots (36; fallback 36) | — | Unique B item | Retain; origin not independently proven |
| 20192 | Nereval Elite | 0 | Social/Speech | B: 10243 Aquatic Emblem (18; fallback 18) | — | Unique B item | Retain; origin not independently proven |
| 20193 | Joyful Riverkeeper | 0 | Aid/Nurture | B: 10247 Evergrove Berries (34; fallback 34) | — | Unique B item | Retain; origin not independently proven |
| 20194 | The Upward Stream | 0 | Combat/Purge | B: 10087 Verdani Whip (28; fallback 28) | 20078 (1001/B) | Shared | New individual item — approved assignment |
| 20195 | The Echoing Pillar | 0 | Combat/Purge | B: 10200 Stormqueller Amulet (28; fallback 28) | 20149 (1001/B) | Shared | New individual item — approved assignment |
| 20196 | The Borrowed Shadow | 0 | Combat/Purge | B: 10159 Heartstone Torch (28; fallback 28) | 20141 (1003/B) | Shared | New individual item — approved assignment |
| 20197 | The Unquenched Iron | 0 | Combat/Purge | B: 10214 Chillshard Gauntlet (28; fallback 28) | 20164 (1001/B) | Shared | New individual item — approved assignment |
| 20210 | The Fractured Hand | 0 | Aid/Heal | B: 10376 Mender's Mineral Paste (22; fallback 22) | — | Unique B item | Retain; origin not independently proven |
| 20211 | A Fox Among the Reeds | 0 | Aid/Heal | B: 10014 Soothing Wrap (22; fallback 22) | 20015 (1009/B), 20016 (1005/B), 20018 (1009/B) | Shared | New individual item — approved assignment |
| 20212 | The Fading Current | 0 | Aid/Heal | B: 10013 Healing Elixir (22; fallback 22) | 20014 (1009/B) | Shared | New individual item — approved assignment |
| 20213 | Breath of Glass | 0 | Aid/Heal | B: 10381 Harmonic Mending Crystal (22; fallback 22) | — | Unique B item | Retain; origin not independently proven |
| 20218 | The Wayward Wheel | 0 | Aid/Protect | B: 10377 Roadkeeper's Lever (26; fallback 26) | — | Unique B item | Retain; origin not independently proven |
| 20219 | Across the Shallows | 0 | Aid/Protect | B: 10379 Wayfarer's Lifeline (26; fallback 26) | — | Unique B item | Retain; origin not independently proven |
| 20220 | Against the Wind | 0 | Aid/Protect | B: 10240 Windward Bulwark (26; fallback 26) | 20189 (0/B) | Shared | New individual item — approved assignment |
| 20225 | Bread Beneath the Open Sky | 0 | Aid/Nurture | B: 10075 Verdani Sourdough (34; fallback 34) | 20056 (1009/B), 20123 (1003/B) | Shared | New individual item — approved assignment |
| 20226 | The First Shoots | 0 | Aid/Nurture | B: 10380 Springwater Flask (34; fallback 34) | — | Unique B item | Retain; origin not independently proven |
| 20227 | A Bowl of Earth | 0 | Aid/Nurture | B: 10382 Stonegrain Blend (34; fallback 34) | — | Unique B item | Retain; origin not independently proven |
| 20232 | Where Two Roads Meet | 0 | Social/Speech | B: 10440 Wordkeeper's Stone (18; fallback 18) | 20235 (0/B) | Shared | Retain here — approved; remove duplicate elsewhere |
| 20233 | A Name Upon the Wind | 0 | Social/Speech | B: 10441 Resonance Pendant (18; fallback 18) | — | Unique B item | Retain; origin not independently proven |
| 20234 | A Bend in the Road | 0 | Social/Speech | B: 10447 Deliberation Slate (18; fallback 18) | — | Unique B item | Retain; origin not independently proven |
| 20235 | A Promise in Passing | 0 | Social/Speech | B: 10440 Wordkeeper's Stone (18; fallback 18) | 20232 (0/B) | Shared | New individual item — approved assignment |
| 20240 | The Unfinished Carving | 0 | Social/Inspiration | B: 10442 Firstwork Token (40; fallback 40) | — | Unique B item | Retain; origin not independently proven |
| 20241 | A Tale Without an Ending | 0 | Social/Inspiration | B: 10443 Storyspark Tiles (40; fallback 40) | 20244 (0/B) | Shared | Retain here — approved; remove duplicate elsewhere |
| 20242 | The First Journey | 0 | Social/Inspiration | B: 10444 Farshore Ribbon (40; fallback 40) | — | Unique B item | Retain; origin not independently proven |
| 20243 | The Empty Place | 0 | Social/Inspiration | B: 10217 Spiritkindle Amulet (40; fallback 40) | 20167 (1001/B) | Shared | New individual item — approved assignment |
| 20244 | Beyond the Familiar | 0 | Social/Inspiration | B: 10443 Storyspark Tiles (40; fallback 40) | 20241 (0/B) | Shared | New individual item — approved assignment |
| 20249 | The Meadow Orchestra | 0 | Social/Performance | B: 10445 Meadow Drum (42; fallback 42) | 20250 (0/B) | Shared | Retain here — approved; remove duplicate elsewhere |
| 20250 | Rhythm in Stone | 0 | Social/Performance | B: 10445 Meadow Drum (42; fallback 42) | 20249 (0/B) | Shared | New individual item — approved assignment |
| 20251 | The Fox and the Moon | 0 | Social/Performance | B: 10448 Wayfarer's Fox (42; fallback 42) | — | Unique B item | Retain; origin not independently proven |
| 20256 | The Grain of Stone | 0 | Learn/Learn | B: 10504 Stone Listener (2; fallback 2) | — | Unique B item | Retain; origin not independently proven |
| 20257 | A Memory in Water | 0 | Learn/Learn | B: 10505 Memoryglass (2; fallback 2) | — | Unique B item | Retain; origin not independently proven |
| 20260 | The Ember Caravan | 0 | Trade/Trade | B: 10568 Skyforged Ingot (4; fallback 4) | — | Unique B item | Retain; origin not independently proven |
| 20261 | Waters of Distant Lands | 0 | Trade/Trade | B: 10570 Reedbound Flask (4; fallback 4) | — | Unique B item | Retain; origin not independently proven |
| 20262 | Threads of the Wind | 0 | Trade/Trade | B: 10571 Meadowspun Thread (4; fallback 4) | — | Unique B item | Retain; origin not independently proven |

## All other geographic records — read-only cross-expansion reference

| ID | Encounter | Expansion | Source family/subtype | Named item (catalog type; slot fallback) | Other primary references (exp/slot) | Findings |
| --- | --- | ---: | --- | --- | --- | --- |
| 19666 | Tangled Depths | 1001 | Trick/Protect | B: 10073 Simple Torch (26; fallback 26) | — | Unique B item |
| 19667 | Blackwood Guardian | 1001 | Trick/Purge | B: 10074 Runestone (28; fallback 28) | — | Unique B item |
| 19668 | The Hollow Choir | 1001 | Aid/Protect | — | — | No item |
| 19669 | The Weeping Mire | 1001 | Aid/Heal | — | — | No item |
| 19670 | Forgotten Procession | 1001 | Aid/Protect | — | — | No item |
| 19671 | Silent Throne | 1001 | Learn/Inspiration | — | — | No item |
| 19672 | Verdani’s Vigil | 1001 | Aid/Heal | — | — | No item |
| 20003 | Fae Pastures | 1999 | Trick/Find | B: 10006 Enchanted Guide (6; fallback 6) | — | Unique B item |
| 20006 | Aevis Chest | 1005 | Trick/OpenLock | B: 10028 Whisperwind Key (8; fallback 0) | — | No category fallback |
| 20007 | Aevis Lockbox | 1005 | Trick/OpenLock | B: 10029 Resonance Key (8; fallback 0) | — | No category fallback |
| 20008 | Grimnir Trunk | 1006 | Trick/OpenLock | B: 10030 Skyforge Key (8; fallback 0) | — | No category fallback |
| 20009 | Grimnir Vault | 1009 | Trick/OpenLock | B: 10031 Anchorstone Keystone (8; fallback 0) | — | No category fallback |
| 20010 | Verdani Casket | 1005 | Trick/OpenLock | B: 10032 Darkwood Key (8; fallback 0) | — | No category fallback |
| 20013 | Cauterized Rokur | 1008 | Aid/Heal | B: 10092 Emberheart Salve (22; fallback 22) | — | Unique B item |
| 20014 | Downed Aevis | 1009 | Aid/Heal | B: 10013 Healing Elixir (22; fallback 22) | 20212 (0/B) | Shared |
| 20015 | Weakened Grimnir | 1009 | Aid/Heal | B: 10014 Soothing Wrap (22; fallback 22) | 20016 (1005/B), 20018 (1009/B), 20211 (0/B) | Shared |
| 20016 | Ailing Verdani | 1005 | Aid/Heal | B: 10014 Soothing Wrap (22; fallback 22) | 20015 (1009/B), 20018 (1009/B), 20211 (0/B) | Shared |
| 20017 | Flameveil Emberheart | 1008 | Aid/Heal | B: 10246 Rokur Salve (22; fallback 22) | — | Unique B item |
| 20018 | Stonefist Ironwill | 1009 | Aid/Heal | B: 10014 Soothing Wrap (22; fallback 22) | 20015 (1009/B), 20016 (1005/B), 20211 (0/B) | Shared |
| 20019 | Ashen Revenant Witch | 1008 | Combat/Purge | A: 10024 Moonshadow Daggers (10; fallback 10) | — | Outside B |
| 20020 | Ashen Revenant Seer | 1008 | Combat/Combat | A: 10025 Tidecaller Staff (10; fallback 10) | 20030 (1008/A) | Outside B; Shared |
| 20021 | Blightwraith Huntress | 1005 | Combat/Combat | A: 10020 Earthshaker Pickaxe (10; fallback 10) | 20024 (1005/A) | Outside B; Shared |
| 20022 | Crumblegheist Mage | 1011 | Combat/Combat | A: 10019 Windwhisper Bow (10; fallback 10) | — | Outside B |
| 20023 | Tempestwailer Wildheart | 1009 | Combat/Combat | A: 10022 Gilded Flamehammer (10; fallback 10) | 20028 (1009/A) | Outside B; Shared |
| 20024 | Blightwraith Rootrot | 1005 | Combat/Combat | A: 10020 Earthshaker Pickaxe (10; fallback 10) | 20021 (1005/A) | Outside B; Shared |
| 20025 | Crumblegheist Roughian | 1011 | Combat/Combat | A: 10035 Aetherglaive (10; fallback 10) | 20026 (1011/A) | Outside B; Shared |
| 20026 | Crumblegheist Barbarian | 1011 | Combat/Combat | A: 10035 Aetherglaive (10; fallback 10) | 20025 (1011/A) | Outside B; Shared |
| 20027 | Tempestwailer Stormcaller | 1005 | Combat/Combat | A: 10023 Pyroclast Javelin (10; fallback 10) | — | Outside B |
| 20028 | Tempestwailer Seductress | 1009 | Combat/Combat | A: 10022 Gilded Flamehammer (10; fallback 10) | 20023 (1009/A) | Outside B; Shared |
| 20029 | Blightwraith Occultist | 1005 | Combat/Combat | A: 10021 Stonecrusher Mace (10; fallback 10) | — | Outside B |
| 20030 | Ashen Revenant Warlock | 1008 | Combat/Combat | A: 10025 Tidecaller Staff (10; fallback 10) | 20020 (1008/A) | Outside B; Shared |
| 20031 | Pantheon Temple | 1005 | Learn/Learn | — | — | No item |
| 20035 | Ohgar Skorpo | 1012 | Combat/Combat | — | — | No item |
| 20036 | Liani Shadowwolf | 1005 | Combat/Combat | — | — | No item |
| 20037 | Flytrap Grotto | 1013 | Combat/Combat | — | — | No item |
| 20038 | Inferno Duck | 1013 | Combat/Combat | A: 10089 Glacial Halberd (10; fallback 10) | — | Outside B |
| 20039 | Eldertree Grove | 1005 | Trick/Climb | — | — | No item |
| 20040 | Shadowed Hollow | 1005 | Trick/Climb | — | — | No item |
| 20041 | Sunlit Dell | 1005 | Trick/Climb | — | — | No item |
| 20042 | Enchanted Hollow | 1005 | Trick/Climb | B: 10167 Faewoven Ladder (14; fallback 14) | 20068 (0/B), 20080 (0/B) | Shared |
| 20043 | Sylvan Sanctuary | 1005 | Trick/Climb | — | — | No item |
| 20044 | Darkwood Thicket | 1001 | Trick/Climb | B: 10071 Climbing Gear (14; fallback 14) | 20004 (0/B), 20088 (0/B) | Shared |
| 20045 | Tranquil Glade | 1005 | Trick/Climb | — | — | No item |
| 20046 | Feral Hollow | 1005 | Trick/Climb | — | — | No item |
| 20047 | Moonlit Oasis | 1005 | Trick/Climb | — | — | No item |
| 20048 | Grimnir Steps | 1005 | Trick/Climb | — | — | No item |
| 20049 | Firefly Brook | 1005 | Trick/Climb | — | — | No item |
| 20050 | Blackwood Portal | 1001 | Trick/OpenLock | B: 10012 Shadowgate Key (8; fallback 0) | — | No category fallback |
| 20053 | Exhausted Verdani | 1007 | Aid/Heal | — | — | No item |
| 20054 | Drained Aevis | 1009 | Aid/Heal | — | — | No item |
| 20055 | Wounded Grimnir | 1011 | Aid/Heal | — | — | No item |
| 20056 | Venerable Grimnir | 1009 | Aid/Nurture | B: 10075 Verdani Sourdough (34; fallback 34) | 20123 (1003/B), 20225 (0/B) | Shared |
| 20057 | Verdani Child | 1013 | Aid/Nurture | — | — | No item |
| 20058 | Aevis Lady | 1009 | Aid/Nurture | — | — | No item |
| 20059 | Rokur Blacksmith | 1008 | Aid/Nurture | — | — | No item |
| 20060 | Verdani Treasury | 1005 | Trade/Trade | — | — | No item |
| 20061 | Frostwind Junkyard | 1006 | Trade/Trade | — | — | No item |
| 20062 | Market of Aetherion | 1004 | Trade/Trade | — | — | No item |
| 20063 | Ancient Inscription | 1012 | Learn/Learn | — | — | No item |
| 20064 | Altar of Umbrael | 1007 | Learn/Learn | — | — | No item |
| 20065 | Zeelai Feline | 1009 | Combat/Purge | B: 10085 Stellaris Amulet (28; fallback 28) | — | Unique B item |
| 20066 | Thirsty Grimnir | 1012 | Aid/Nurture | B: 10077 Crystal Clear Elixir (34; fallback 34) | — | Unique B item |
| 20067 | Ferocious Silvermane | 1005 | Combat/Combat | — | — | No item |
| 20069 | Celestial Fields | 1999 | Trick/Find | B: 10081 Meadow Star (6; fallback 6) | — | Unique B item |
| 20072 | Tranquil Wilds | 1999 | Trick/Find | B: 10084 Lullaby Pendant (6; fallback 6) | — | Unique B item |
| 20073 | Celestial Cairn | 1005 | Learn/Learn | — | — | No item |
| 20075 | Grumpy Fence | 1001 | Trade/Trade | — | — | No item |
| 20076 | Aevis Merchant | 1009 | Trade/Trade | — | — | No item |
| 20077 | Quicksilver Quagmire | 1013 | Learn/Learn | — | — | No item |
| 20078 | Unhinged Gobbl | 1001 | Combat/Purge | B: 10087 Verdani Whip (28; fallback 28) | 20194 (0/B) | Shared |
| 20079 | Fearfeaster Gobbl | 1001 | Combat/Purge | B: 10088 Grimnir Runeblade (28; fallback 28) | — | Unique B item |
| 20082 | Alluring Fens | 1013 | Trick/Find | B: 10091 Alluring Lantern (6; fallback 6) | — | Unique B item |
| 20097 | Yowler | 1010 | Combat/Combat | B: 10126 Whispering Cowl (32; fallback 18) | — | Nonzero type difference |
| 20099 | Cliffs of Sarga | 1010 | Trick/Find | B: 10111 Echosight Amulet (6; fallback 6) | — | Unique B item |
| 20100 | Mountain Pass | 1006 | Trick/Find | B: 10112 Peakfinder Prism (6; fallback 6) | — | Unique B item |
| 20101 | Rocks of Ohgar | 1012 | Trick/Find | B: 10113 Ohgar Sunstone (6; fallback 6) | — | Unique B item |
| 20102 | Frostwind Slopes | 1006 | Trick/RareFind | B: 10114 Frostfire Mantle (32; fallback 14) | — | Nonzero type difference |
| 20103 | Strange Boulder | 1006 | Trick/Find | B: 10115 Whispergem (6; fallback 6) | — | Unique B item |
| 20104 | Sudden Rockslide | 1006 | Aid/Protect | B: 10116 Avalanche Aegis (32; fallback 26) | — | Nonzero type difference |
| 20105 | The Giant | 1011 | Trick/Find | B: 10117 Beacon Amulet (6; fallback 14) | — | Nonzero type difference |
| 20106 | Sarga Lioness | 1010 | Combat/Combat | A: 10118 Crescent Blade (10; fallback 10) | — | Outside B |
| 20109 | Embersnout | 1006 | Combat/Stealth | B: 10121 Frostweave Cloak (36; fallback 36) | — | Unique B item |
| 20111 | Young Redeye | 1999 | Combat/Find | B: 10125 Divining Locket (6; fallback 6) | — | Unique B item |
| 20112 | Cursed Silvermane | 1001 | Combat/Combat | B: 10127 Moonlight Fang (10; fallback 10) | — | Unique B item |
| 20113 | Cursed Liani | 1001 | Social/Speech | B: 10128 Amulet of Truth (18; fallback 18) | — | Unique B item |
| 20114 | Liani Guardian | 1005 | Social/Speech | B: 10130 Verdant Staff (18; fallback 18) | — | Unique B item |
| 20115 | Liani Predator | 1005 | Combat/Hunt | B: 10131 Serpentine Bow (10; fallback 30) | — | Nonzero type difference |
| 20116 | Aradia's Perch | 1013 | Combat/Combat | B: 10132 Aradias Whisper (10; fallback 10) | — | Unique B item |
| 20117 | Thunderfly Matriarch | 1005 | Combat/Hunt | B: 10134 Stormweaver Net (30; fallback 30) | — | Unique B item |
| 20118 | Firecrest Bloodbeak | 1001 | Combat/Hunt | B: 10135 Duskwhisper Crossbow (30; fallback 30) | — | Unique B item |
| 20120 | Bronze Vault | 1006 | Trick/OpenLock | B: 10137 Frostwind Key (8; fallback 0) | — | No category fallback |
| 20121 | Frost Strider | 1006 | Trick/Climb | B: 10138 Frostbite Hook (14; fallback 14) | — | Unique B item |
| 20122 | Rocky Tundra | 1014 | Trick/Warmth | B: 10139 Embrace Cloak (26; fallback 26) | — | Unique B item |
| 20123 | Everwinter Trading Post | 1003 | Trade/Nurture | B: 10075 Verdani Sourdough (34; fallback 34) | 20056 (1009/B), 20225 (0/B) | Shared |
| 20124 | Frostfang Alpha | 1003 | Combat/Stealth | B: 10141 Frostcloak (36; fallback 36) | — | Unique B item |
| 20125 | Raided Verdani Village | 1007 | Aid/Travel | B: 10142 Harmony Lyre (20; fallback 18) | — | Nonzero type difference |
| 20126 | Disheartened Rokur | 1008 | Social/Inspiration | B: 10143 Cry of Valor (20; fallback 40) | — | Nonzero type difference |
| 20127 | Eternal Twilight Grove | 1005 | Aid/Travel | B: 10144 Lullaby Locket (20; fallback 40) | — | Nonzero type difference |
| 20128 | Grimnir Rebels | 1009 | Aid/Travel | B: 10145 Emberflame Chalice (20; fallback 40) | — | Nonzero type difference |
| 20129 | Everwinter Treasurechest | 1003 | Trick/OpenLock | B: 10147 Frostflame Key (8; fallback 8) | — | Unique B item |
| 20130 | Everwinter Guardian | 1003 | Social/Speech | B: 10148 Frostwalker Charm (18; fallback 18) | — | Unique B item |
| 20131 | Everwinter Cave | 1003 | Trick/Find | B: 10149 Frostfire Compass (6; fallback 6) | — | Unique B item |
| 20132 | Frostbite Fergus | 1003 | Aid/Find | B: 10150 Glacier Goulash (6; fallback 34) | — | Nonzero type difference |
| 20133 | Kaldric of Nekalos | 1003 | Combat/Purge | B: 10151 Spirit Orb (28; fallback 28) | — | Unique B item |
| 20134 | Seal of Nekalos | 1003 | Learn/Learn | B: 10152 Key of Enlightenment (2; fallback 2) | — | Unique B item |
| 20135 | Frostlace | 1003 | Combat/Combat | — | — | No item; Other named primary; B:10153 |
| 20136 | Lost Souls of Everwinter | 1003 | Aid/Inspiration | B: 10154 Lantern of Eldric Tales (40; fallback 40) | — | Unique B item |
| 20137 | The Shattered Seer | 1003 | Aid/Heal | B: 10155 Loom of Unity (22; fallback 22) | — | Unique B item |
| 20138 | Skyreach Peak | 1003 | Trick/Climb | B: 10156 Frostweaver Hook (14; fallback 14) | — | Unique B item |
| 20139 | Lyria of Nekalos | 1003 | Combat/Combat | B: 10157 Atranor's Lament (10; fallback 10) | — | Unique B item |
| 20140 | Misthowl | 1003 | Aid/Inspiration | B: 10158 Luminous Etherchain (40; fallback 40) | — | Unique B item |
| 20141 | Winterwisp Warden | 1003 | Combat/Combat | B: 10159 Heartstone Torch (28; fallback 28) | 20196 (0/B) | Shared |
| 20142 | Frostfall Cascade | 1003 | Trick/Climb | B: 10160 Glacier Grapnel (14; fallback 14) | — | Unique B item |
| 20143 | Frostforged Vault | 1003 | Trick/OpenLock | B: 10161 Frostweavers Everkey (8; fallback 8) | — | Unique B item |
| 20144 | The Scholar | 1003 | Learn/Learn | B: 10162 Codex of Lost Echoes (2; fallback 2) | — | Unique B item |
| 20145 | Spirit Stag | 1003 | Aid/Heal | B: 10163 Celestial Salve (22; fallback 22) | — | Unique B item |
| 20146 | Eldritch Stronghold | 1001 | Trick/OpenLock | B: 10164 Cursed Heartkey (8; fallback 0) | — | No category fallback |
| 20147 | Ironclad Reliquary | 1001 | Trick/OpenLock | B: 10165 Obsidian Veilkey (8; fallback 0) | — | No category fallback |
| 20148 | Luminous Enclave | 1001 | Trade/Trade | B: 10166 Heartshade Locket (4; fallback 4) | — | Unique B item |
| 20149 | Tempest Fury | 1001 | Combat/Purge | B: 10200 Stormqueller Amulet (28; fallback 28) | 20195 (0/B) | Shared |
| 20150 | Timberclaw Wretch | 1001 | Combat/Purge | B: 10201 Verdant Heart Lance (28; fallback 28) | — | Unique B item |
| 20151 | Auraglow Mireling | 1001 | Combat/Purge | B: 10202 Gleam Net (28; fallback 28) | — | Unique B item |
| 20152 | Echowraith Skulker | 1001 | Combat/Purge | B: 10203 Shattershield Lantern (28; fallback 28) | — | Unique B item |
| 20153 | Lumbering Necrobrute | 1001 | Combat/Stealth | B: 10204 Whispercloak Dagger (36; fallback 36) | — | Unique B item |
| 20155 | Blightwatcher Raven | 1001 | Combat/Hunt | B: 10205 Shadowstalker Bow (30; fallback 30) | — | Unique B item |
| 20156 | Twilight Whisper Grove | 1001 | Trick/Find | B: 10206 Lumina Compass (6; fallback 6) | — | Unique B item |
| 20157 | Enigmas End | 1001 | Trick/Find | B: 10207 Guiding Star Pendant (6; fallback 6) | — | Unique B item |
| 20158 | Path of Despair | 1001 | Trick/Find | B: 10208 Beacon of Hope (6; fallback 6) | — | Unique B item |
| 20159 | Gloomroot Expanse | 1001 | Trick/Find | B: 10209 Sunseeker Lantern (6; fallback 6) | — | Unique B item |
| 20160 | Wraithbone Pathway | 1001 | Trick/Find | B: 10210 Echoes Compass (6; fallback 6) | — | Unique B item |
| 20161 | Skullstone Pass | 1001 | Trick/Climb | B: 10211 Seeker's Grapnel (14; fallback 14) | 20005 (0/B), 20071 (0/B) | Shared |
| 20162 | Sageglow Clearing | 1001 | Learn/Learn | B: 10212 Loreseeker's Lantern (2; fallback 0) | — | No category fallback |
| 20163 | Emberlost Wraith | 1001 | Combat/Purge | B: 10213 Frostveil Blade (28; fallback 28) | — | Unique B item |
| 20164 | Flamecrazed Wanderer | 1001 | Combat/Purge | B: 10214 Chillshard Gauntlet (28; fallback 28) | 20197 (0/B) | Shared |
| 20165 | Gloomthorn Sentinel | 1001 | Combat/Combat | B: 10215 Radianceflare Torch (10; fallback 10) | — | Unique B item |
| 20166 | Stormshriek Harbinger | 1001 | Combat/Combat | B: 10216 Galebreaker Shield (10; fallback 10) | — | Unique B item |
| 20167 | Skyshard Guardian | 1001 | Aid/Inspiration | B: 10217 Spiritkindle Amulet (40; fallback 40) | 20243 (0/B) | Shared |
| 20168 | Skyheart Drifter | 1001 | Aid/Protect | B: 10218 Celestial Cloak (26; fallback 26) | — | Unique B item |
| 20169 | Meadowheart Lostling | 1001 | Aid/Protect | B: 10219 Dawnwhisper Pendant (26; fallback 26) | — | Unique B item |
| 20170 | Forestwander Sproutling | 1001 | Aid/Protect | B: 10220 Sunsong Amulet (26; fallback 26) | — | Unique B item |
| 20171 | Fringebound Escapee | 1001 | Aid/Heal | B: 10221 Nourishroot Pouch (22; fallback 34) | — | Nonzero type difference |
| 20172 | Skylore Scholar | 1001 | Aid/Nurture | B: 10222 Etherfruit Satchel (34; fallback 34) | — | Unique B item |
| 20173 | Verdantweave Envoy | 1001 | Aid/Protect | B: 10223 Guardian Wisp Lantern (26; fallback 26) | — | Unique B item |
| 20174 | Flameheart Purifier | 1001 | Aid/Protect | B: 10224 Emberward Cloak (26; fallback 26) | — | Unique B item |
| 20175 | Cinderheart Vanguard | 1001 | Aid/Inspiration | B: 10225 Emberlight Medallion (40; fallback 40) | — | Unique B item |
| 20176 | Frostclaw Behemoth | 1003 | Combat/Combat | B: 10226 Solstice Flareblade (10; fallback 10) | — | Unique B item |
| 20177 | Shadowmarket Mystic | 1001 | Trade/Trade | B: 10227 Arcanist's Glinting Bauble (4; fallback 4) | — | Unique B item |
| 20178 | Sylvan Rune Gateway | 1001 | Trick/OpenLock | B: 10228 Arboreal Cipher Ring (8; fallback 0) | 20002 (0/B) | Shared; No category fallback |
| 20179 | Roarback Mauler | 1001 | Combat/Hunt | B: 10229 Beast Charm (18; fallback 10) | — | Nonzero type difference |
| 20180 | Gloomweaver Colossus | 1001 | Combat/Combat | B: 10230 Dawnbreaker Lance (10; fallback 0) | — | No category fallback |
| 20181 | The Archive of Echoes | 1004 | Trick/Speech | B: 10231 Echoing Compass (18; fallback 18) | — | Unique B item |
| 20182 | Aetherion Forge | 1004 | Aid/Inspiration | B: 10232 Ember Shard Anvil (40; fallback 26) | — | Nonzero type difference |
| 20183 | Harmonic Concert | 1004 | Social/Performance | — | — | No item; Other named primary; B:10233 |
| 20184 | Garden of Elements | 1004 | Aid/Inspiration | B: 10234 Harmony Orb (40; fallback 40) | — | Unique B item |
