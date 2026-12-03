# Ethera's Vale — content production ledger

## Active Round 2 queue — 2026-12-03

**Current management gate — 2026-12-03, 13:22 CET:** Batch A CLOSED (10/10 creatively approved and recorded); Batch B OPEN (2/10 already approved: 20002 and 20257). Remaining authorized tasks: Combat 20197; Aid 20213, 20220, 20227; Social 20235, 20244, 20251; Trade 20262. Work one at a time; stop at Batch B boundary. Batch C and conditional 20266 remain held. Preserve pending Trick classification reconciliation, 20226 skill/map review, and 20210 missing-icon integration. No game-data change.

Follow the [active Round 2 batch table](CONTENT_PRODUCTION_ROUNDS.md#active-round-2-production--2026-12-03), which supersedes historical allocations below. Batch A is open for Social (20234, 20243, 20250), Aid (20212, 20219, 20226), Combat (20196), Trade (20261). Learn (20256) follows recorded reviews of 20011/20074. Trick: 20001 Lovely Meadows and 20002 Enchanted Glades conversion specifications creatively approved 2026-12-03. Both conversion reviews recorded; the Trick-specific direction to continue did not open other batches. Management classification-path confirmation is still required before either game revision. Conditional new Open Lock reservation 20266 belongs only to Trick; hold until Management confirms classifications. 20265 remains held. Later batches require Management's confirmation. Record progress in the existing rows, not duplicate records.

Round 1: 12/13 integrated; 20210 held for missing approved icon 10376. Current geographic source count 59, planned Round 1 count 60. Conditional Round 2 target 86 (26 new, two conversions); final 120 unchanged. All existing solution reservations and approved skill limits remain in force.

| ID | Family | Subtype task | Concept / reserved solution IDs | Drafted | Approved | Committed | Verified | Artwork |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 20266 | Trick | Open Lock | Conditional Batch C reservation; no concept or solution allocated | — | — | — | — | — |

**Creative:** Babuni · **Coordinator:** 00 Management · **Baseline:** 2026-11-25, [e8f09155](https://github.com/babunidev/Morkahja/commit/e8f091557463a505b63490003f359563c8922b92). See [completion plan](CONTENT_COMPLETION_PLAN.md).

Reservations are not game records or creative approval. Existing records are committed legacy content; studio revisions are unapproved. New tasks are queued, not drafted. The approved 120 target includes 118 random and two scripted records, excludes system events 1 and 2. Re-read main and check IDs worldwide before each commit. Use original IDs for revisions, reuse suitable solutions first, record allocated solution IDs beside tasks before committing. Do not overwrite concurrent work, allocate another family's IDs, or create placeholder JSON. Management alone reassigns unused reservations.

## ID reservations

**Skill policy (2026-12-03):** One unrestricted general skill per solution category, at most one skill for each race and each role in that category. These are limits, not requirements to fill all race/role slots. Learn and Trade follow the same principle; Haggling (10002) remains the sole general Trade skill. Reuse broad existing skills before proposing additions; ordinary actions do not need separate abilities. Items can be situation-specific. Skills are normally secondary category solutions with primary ID 0; a named primary skill is an exceptional, individually approved narrative decision (for example a genuinely specific linguistic ability), not a standard assignment. Do not add a role/race restriction to a general skill or create new skills to fill artwork or encounter quotas. ID 10569 is withdrawn and held, not reusable; 10378 is retired from source (2026-12-03) and held; 10446 is reserved for the single general Performance skill. Historical artwork approvals remain evidence, not an instruction to integrate retired skills. See [review](DEVELOPER_BRIEF_ROUND_1_SKILL_REVIEW.md).


**Current management allocation (2026-11-27):** 47 existing + 73 new = 120 geographic encounters. See the [reassessment in the completion plan](CONTENT_COMPLETION_PLAN.md#2026-11-27--management-reassessment). The 71 reservations below reflect the earlier baseline; current Round 1 tasks remain valid, but later Combat/Trick reservations and any new allocations are pending reconciliation of subtype and conversion decisions. Do not start affected later-round tasks on the old counts.


| Chat | Encounter IDs inclusive | Solution IDs inclusive |
| --- | --- | --- |
| 01 Combat | 20194–20206 | 10248–10311 |
| 02 Trick | 20207–20209 | 10312–10375 |
| 03 Aid | 20210–20231 | 10376–10439 |
| 04 Social | 20232–20255 | 10440–10503 |
| 05 Learn | 20256–20259 | 10504–10567 |
| 06 Trade | 20260–20264 (20265 held as unused reserve) | 10568–10631 |

64 solution IDs per family are a coordination choice, not a content quota. Unused in the pinned worldwide catalogs; unpublished local/branch work not checked. Preserve committed IDs; retire unused reservations if scope changes.

## Production briefs

**Approved dynamic rarity (2026-11-27):** all 120 geographic base-game records are authored at difficulty 1. Every eligible geographic appearance across expansions has a server-owned independent 5% chance to become rare, raising effective difficulty by one, increasing rewards and showing a distinct frame. No authored rare slots or fixed D2 allocations. The two existing sanctuaries remain D2 in data until the developer normalizes them; preserve links. See [developer brief](DEVELOPER_BRIEF_DYNAMIC_ENCOUNTER_RARITY.md). No change to existing solution/item rarity. Historical rare/D2 notes in review rows are not assignments.

Approved production targets: nine encounters per subtype in each of Combat, Trick, Aid and Social. Learn and Trade remain six each. The existing classification mix is a working audit, not approval of individual revisions. Trick must review twelve Find candidates for six Open Lock and six Climb revisions, retaining all IDs and engraved clues; the three new Trick reservations remain Climb.

| Chat | Priorities |
| --- | --- |
| 01 Combat | Review repeated Nagar charges and mixed lanes; favor Purge and nonviolent Ambush (tracking, concealment, interception, evasion). Preserve Hearthguard link. |
| 02 Trick | Review repetitive Find landscapes and chests; preserve engraved clues. Three new Climb drafts; approved target 9 each Find/Open Lock/Climb. Propose six Find-to-Open-Lock and six Find-to-Climb revisions after review; individual selections and prose remain unapproved. |
| 03 Aid | Distinguish healing injury, practical aid/protection and nurturing food/rest/growth. Preserve both sanctuaries. |
| 04 Social | Draft Speechcraft, Inspiration and approved Performance; review two legacy Performance candidates. Performance writing is unblocked; game-data classification and numeric types await migration. Nine encounters per subtype is approved; individual classifications remain subject to review. |
| 05 Learn | Distinct observation/study/discovery, not generic treasure; preserve cube and elemental-current mysteries. |
| 06 Trade | Roads, caravans, exchanges; no player trading or new mechanics. Review existing Hidden Market (20012), approved base-game Trade; five new tasks. Map correction approved and committed; expansion 1004 protected. |

One task at a time: consult both repositories, follow the current round in [staged production](CONTENT_PRODUCTION_ROUNDS.md), review its earliest unfinished task, record concept, place, element and solution IDs, draft, obtain approval, recheck main, commit authorized text/metadata, verify. Existing review tasks precede new tasks unless blocked or redirected by Management. Rotate across families each round; use the explicit round ID allocation instead of exhausting one entire family's reservations. The [expansion assignment manifest](CONTENT_EXPANSION_ASSIGNMENTS.md) and [regional developer brief](DEVELOPER_BRIEF_REGIONAL_EXPANSIONS.md) are separate; no new expansion encounter production here. Coordinate the [Climb developer brief](DEVELOPER_BRIEF_CLIMB_CONVERSIONS.md) with Chat 02 and reassess counts after review. Artwork independent; no gameplay implementation.

**Base-game scope after D-063/D-064 (2026-11-26):** the Vale now has 51 geographic records (49 random, two scripted). Babuni's Evergrove review returned 20033 Wild Bloodfang (Combat / Hunt) and 20191 Slumbering Ogru (Trick / Stealth) to the Vale; their review rows are below (added 2026-11-26). Four letterless Find encounters are set aside in 1999 (D-066), so the base game has 45 random encounters with nine Find. Every other out-of-Vale record belongs to its regional expansion.

## Existing review ledger

All rows have legacy prose and artwork references in source; artwork quality/file availability unverified. All remain open for studio creative review. Classifications below are proposals where they differ from current data. A map placement is not proof of precise canon. The 49 rows contain 47 D1 and two D2, 47 random and two scripted. The additional existing Trade record 20012 is included by approved scope correction; its map pin is approved and corrected. Worldwide primary and follow references resolve; no Vale row exceeds one primary item.

| ID | Title | Proposed family/subtype | Primary ID / fallback type by slot | D / follow / reward type×amount | Review recommendation |
| --- | --- | --- | --- | --- | --- |
| 20034 | Menacing Goldhorn | Combat / Combat | A:—/10; B:—/30; C:—/29; D:—/9 | 1 / — / 2×1 | Charge pattern overlaps other Nagar; distinguish purpose. |
| 20033 | Wild Bloodfang | Combat / Combat (now Combat / Hunt) | A:—/10; B:—/30; C:—/29; D:—/9 | 1 / — / 2×1 | **Back in the Vale 2026-11-26 (D-064):** Bloodfang is a Nagar, and the archive places the Nagar in Ethera's Vale. A fourth Nagar charge beside Goldhorn, Charger and the rest; give it a distinct situation (its horns, the silenced wood), not another charge. Hunt is a legacy subtype: fold into Combat or Ambush on review. No primary item. |
| 20051 | Nagar Charger | Combat / Ambush | A:—/10; B:10105/30; C:—/29; D:—/9 | 1 / — / 2×1 | Net and tracking fit interception; distinguish from generic charge. |
| 20052 | Nagar Elder | Combat / Combat | A:10106/10; B:—/30; C:—/29; D:—/9 | 1 / — / 2×1 | Age and caution should affect opportunity, not just another charge. |
| 20091 | Nagar Berserk | Combat / Combat | A:—/10; B:10102/30; C:—/29; D:—/9 | 1 / — / 2×1 | Weapon 10/fallback 30; repeated charge. |
| 20092 | Nagar Boar | Combat / Combat | A:—/10; B:10103/30; C:—/29; D:—/9 | 1 / — / 2×1 | Weapon 10/fallback 30; emergence and pause vary scene. |
| 20093 | Bonecrusher | Combat / Combat | A:—/10; B:10104/30; C:—/29; D:—/9 | 1 / — / 2×1 | Weapon 10/fallback 30; preserve bone-white form and broken branch. |
| 20094 | Nagar Humpback | Combat / Combat | A:—/10; B:10107/30; C:—/29; D:—/9 | 1 / — / 2×1 | Weapon 10/fallback 30; distinguish obstruction from other charges. |
| 20095 | Nagar Razorback | Combat / Combat | A:—/10; B:10108/30; C:—/29; D:—/9 | 1 / — / 2×1 | Weapon 10/fallback 30; distinct obstacle turn. |
| 20096 | Thunderhoof | Combat / Combat | A:—/10; B:10109/30; C:—/29; D:—/9 | 1 / — / 2×1 | Weapon 10/fallback 30; measured tremor; previous D2/rare suggestion superseded. |
| 20107 | Silver Wolf | Combat / Ambush | A:—/10; B:10119/30; C:—/29; D:—/9 | 1 / — / 2×1 | Wolfsbane Elixir 10119 type 26, fallback 30; purpose and evasion need review. |
| 20108 | Shena Alpha | Combat / Ambush | A:—/10; B:10120/36; C:—/35; D:—/9 | 1 / — / 2×1 | Vigilant alpha, concealment; Keldor boundary. |
| 20110 | Mother Wolf | Combat / Ambush | A:—/10; B:10124/36; C:—/35; D:—/9 | 1 / — / 2×1 | Defensive mother and cubs; evasion rather than hunting cubs. |
| 20188 | Mystic Hearth's Seal | Combat / Purge | B:10238/28; C:—/27 | 1 / 19444 / 2×1 | Canon barrier; preserve follow 19444. |
| 20190 | Veilwalker | Combat / Ambush | B:10241/36; C:—/35 | 1 / — / 2×1 | Currently Trick/Stealth; preserve immense scale and evasion. |
| 20191 | Slumbering Ogru | Combat / Ambush (now Trick / Stealth) | B:10242/36; C:—/35 | 1 / — / 2×1 | **Back in the Vale 2026-11-26 (D-064):** the archive's eastern-Vale Ogru asleep under a willow. Shadowstep Boots 10242, the same stealth lane as Veilwalker (20190); evasion and the slipping gold coin make it nonviolent Ambush. Preserve the snore, the willow and that a sleeping Ogru is no sign of the Ravage. |
| 20001 | Lovely Meadows | Trick / Find (source); Open Lock specification approved | B:10007/6; C:—/5 (source); proposed B:10136/8; C:—/7 | 1 / — / 2×1 | [Approved specification](encounter-drafts/20001.md) 2026-12-03: bronze compartment in a moss-covered boulder; reuse Sage Key and Open Lock. Source and map preserved; Management confirmation and integration pending. Replacement painting creatively approved 2026-12-03; verified local WebP (see specification); existing game image unchanged. Source references checked; no runtime tests. |
| 20002 | Enchanted Glades | Trick / Find (source); Open Lock specification approved | B:10005/6; C:—/5 (source); proposed B:10228/8; C:—/7 | 1 / — / 2×1 | [Approved specification](encounter-drafts/20002.md) 2026-12-03: raised footbridge with runic bronze lock; reuse Arboreal Cipher Ring and Open Lock. Source and map preserved; replacement painting `enchanted_glades.webp` creatively approved 2026-12-03 (local WebP verified, upload pending); Management confirmation and integration pending. Source references checked; no runtime tests. |
| 20003 | Fae Pastures | Trick / Find | B:10006/6; C:—/5 | 1 / — / 2×1 | Enchanted Guide; laughter distinctive; keep fae mystery. |
| 20004 | Mystic Grass | **Trick / Climb (committed `77f4aaee`, 2026-11-26)** | B:10071/14; C:—/13 | 1 / — / 2×1 | Approved Round 1 revision: scramble up the rock heap to the pillar; Climbing Gear. Mystic Map 10008 no longer referenced. |
| 20005 | Seraphic Plains | **Trick / Climb (committed `77f4aaee`, 2026-11-26)** | B:10211/14; C:—/13 | 1 / — / 2×1 | Approved Round 1 revision: high recess in the tallest pillar; Seeker's Grapnel. Seraphic Map 10009 no longer referenced. |
| 20032 | Rare Treasurechest | Trick / Open Lock | B:10069/—; C:—/7 | 1 / — / 3×1 | Mystical Key; no same-lane fallback; title does not determine dynamic rarity; Seraphic vs Sepharic spelling. |
| 20068 | Fey Greens | **Trick / Climb (committed `77f4aaee`, 2026-11-26)** | B:10167/14; C:—/13 | 1 / — / 2×1 | Approved Round 1 revision: carved ledge high on the sanctuary rock; Faewoven Ladder. Whistle Reed 10080 no longer referenced. |
| 20069 | Celestial Fields | Trick / Find | B:10081/6; C:—/5 | 1 / — / 2×1 | Meadow Star; treasure rumor lacks concrete opportunity. |
| 20070 | Enigmatic Prairies | Trick / Find | B:10082/28; C:—/5 | 1 / — / 2×1 | Rosethorn Locket type 28 canon barrier-piercing; do not retag blindly; replace primary or approve Purge scene. |
| 20071 | Arcane Meadows | **Trick / Climb (committed 2026-11-26)** | B:10211/14; C:—/13 | 1 / — / 2×1 | Approved Round 2 revision: the glint high on the old tree's bough over the hollow; Seeker's Grapnel. Whistle of Harmony 10083 no longer referenced. |
| 20072 | Tranquil Wilds | Trick / Find | B:10084/6; C:—/5 | 1 / — / 2×1 | Lullaby Pendant implies sanctuary; sleeping fox scene does not fit; possible Nurture only after approval. |
| 20080 | Dreamy Valley | **Trick / Climb (committed 2026-11-26)** | B:10167/14; C:—/13 | 1 / — / 2×1 | Approved Round 2 revision: fallen stone fills the passage, the way lies over it; Faewoven Ladder. Dreamy Lyre 10086 no longer referenced. |
| 20081 | Arcadian Hills | Trick / Find | B:10090/6; C:—/5 | 1 / — / 2×1 | Arcadian Keyflower; A clue; ensure item helps. |
| 20083 | Enchanted Gardens | Trick / Find | B:10093/6; C:—/5 | 1 / — / 2×1 | Enchanted Sunstone; H clue, dusk energy. |
| 20084 | Mystical Vale | Trick / Find | B:10094/6; C:—/5 | 1 / — / 2×1 | Wisperwind Flute type 20 despite fallback 6; K clue; review instrument purpose. |
| 20085 | Bucolic Dale | Trick / Find | B:10095/6; C:—/5 | 1 / — / 2×1 | Blue Runestone; J clue; avoid invented effects. |
| 20086 | Captivating Downs | Trick / Find | B:10096/6; C:—/5 | 1 / — / 2×1 | Fairyseer Compass; O clue and abnormal distances; preserve fae uncertainty. |
| 20087 | Radiant Heath | Trick / Find | B:10097/6; C:—/5; D:—/39 | 1 / — / 2×1 | Radiant Quill and fallback 39; M clue; lore specifies glowing water/tablet absent in scene. |
| 20088 | Mesmerizing Hillsides | **Trick / Climb (committed 2026-11-26)** | B:10071/14; C:—/13 | 1 / — / 2×1 | Approved Round 2 revision: the tall rock in the hollow with its shelf of flowers; Climbing Gear. Mesmerizing Windchime 10098 no longer referenced. |
| 20089 | Magical Glens | Trick / Find | B:10099/6; C:—/5 | 1 / — / 2×1 | Echohorn and A clue; preserve repeated A; distinguish from 20081. |
| 20090 | Ethereal Glades | Trick / Find | B:10100/6; C:—/5 | 1 / — / 2×1 | Glademyst Geode; luminous glade, weak treasure cue; avoid duplicating 20089. **R clue added 2026-11-26** (Babuni): the glow reveals a carved R on a sunken stone, completing MORKAHJA; preserve it. |
| 20098 | Common Chest | Trick / Open Lock | B:10110/—; C:—/7 | 1 / — / 2×2 | Sunstone Key and separate skill lane; ordinary chest repeats 20119. |
| 20111 | Young Redeye | Trick / Find | A:—/10; B:10125/6; C:—/5; D:—/9 | 1 / — / 2×1 | Currently Combat; playful pup, Divining Locket detects treasure but no treasure cue; review combat lanes and possible peaceful family. |
| 20119 | Simple Treasure | Trick / Open Lock | B:10136/—; C:—/7 | 1 / — / 2×2 | Sage Key and separate skill lane; repeated meadow chest. |
| 19001 | Nerevals Sanctuary | Aid / Heal | B:10245/22; C:—/21 | 2 / — / 2×3 | Scripted D2; seal responds to healing; preserve 20192 link; clarify what can be healed. Replacement painting creatively approved 2026-12-03; local WebP verified; binary upload pending. |
| 19444 | Hearthguard Sanctuary | Aid / Nurture | B:10239/34; C:—/33 | 2 / — / 3×2 | Scripted D2 in current data, normalize to authored D1 in developer handoff; already-open shelter; stew fits. |
| 20187 | Ember's Journeykindler | Aid / Aid | A:—/26; B:10237/40; C:—/39; D:—/25 | 1 / — / 2×1 | Flameheart Amulet lore supports vitality but type 40; review Aid lane and other references. |
| 20189 | Zephyr's Embrace | Aid / Aid | A:—/10; B:10240/26; C:—/25; D:—/9 | 1 / — / 2×1 | Windward Bulwark type 26 fits protection; combat alternative justified. |
| 20193 | Joyful Riverkeeper | Aid / Nurture | B:10247/34; C:—/33 | 1 / — / 2×1 | Berries fit appetite; Social only if intent changes. |
| 20185 | Earthsinger's Challenge | Social / Performance (candidate) | A:—/40; B:10235/18; C:—/17; D:—/39 | 1 / — / 2×1 | Artistic challenge/flute; type 40 vs fallback 18; Performance category approved; individual reclassification pending. |
| 20186 | Melody's Bloomwalker | Social / Performance (candidate) | A:—/18; B:10236/40; C:—/39; D:—/17 | 1 / — / 2×1 | Dance invitation and flute type 40; Performance category approved; individual reclassification pending. |
| 20192 | Nereval Elite | Social / Speechcraft | B:10243/18; C:—/17 | 1 / 19001 / 2×1 | Aquatic Emblem, guardian's mark; keep distinct from healing seal and preserve follow 19001. |
| 20011 | Magic Source | Learn / Learn | B:—/2; C:—/1 | 1 / — / 1×2 | Magical fount; learning not guaranteed awakening; location interpretive. Round 1 review accepted 2026-12-03; earlier small-fount revision approved in principle but superseded by newer vortex canon; preserve current source and reconcile Learn-focused ending separately. |
| 20074 | Mysterious Cube | Learn / Learn | B:—/2; C:—/1 | 1 / — / 1×2 | Cube origin/purpose and exact location unresolved in lore. Round 1 preservation review approved 2026-12-03; retain narrative and existing gameplay metadata. Replacement painting creatively approved 2026-12-03; local WebP verified; binary upload pending. |

| 20012 | Hidden Market | Trade / Trade | B:—/4; C:—/3 | 1 / — / 2×1 | Approved base-game eligibility; no primary item, existing Trade lanes fit. Preserve underground market narrative; western Vale map pin approved and committed. Reviewed and preservation creatively approved 2026-12-03; retain current canon-aligned text and map. |

### Cross-record findings

- Nine Nagar/Goldhorn scenes dominate Combat; vary situations, not creature names. Twenty-one Find candidates, three locked chests and no Climb dominate Trick. Preserve M, O, R, K, A, H, J, A clues (they spell MORKAHJA; R added to 20090 on 2026-11-26) without inventing their meaning.
- Primary/fallback same-lane type differences (not automatically errors): 20068:B 10080(6)/20; 20084:B 10094(20)/6; 20091:B 10102(10)/30; 20092:B 10103(10)/30; 20093:B 10104(10)/30; 20094:B 10107(10)/30; 20095:B 10108(10)/30; 20096:B 10109(10)/30; 20107:B 10119(26)/30; 20185:B 10235(40)/18. Primary IDs and fallback types are distinct; review intention before edits.
- Six Climb skills and six Climb items, seven Purge skills and fourteen Purge items, one Trade skill and two Trade items exist worldwide. Reuse after reading complete records. Hunting/Stealth solutions require semantic review (Melodic Persuasion 10056 is HuntingSkill; Backstab 10065 is StealthSkill). No global migration here.
- Aetherion is canonically within the Vale. The earlier audit found six city-label records in the vale polygon: 20012 was mislabelled, while 20062 and 20181–20184 belong to expansion 1004, all D2. Include 20012 in the base-game baseline; the five city records remain protected. The approved pin [405, 552] replaces [520, 572] in both CSV and generated map entry, with the Ethera's Vale label. The precise underground layout remains unspecified. Geography and expansion gating differ.
- Lore: [Vale](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Etheras_Vale.md), [Vale landmarks](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Vale_Landmarks.md), [Aetherion](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Aetherion.md), [city landmarks](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Aetherion_Landmarks.md), [Nagar](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Nagar.md), [wolves](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Wolves_and_Liani.md), [Nereval](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Nerevals_Sanctuary.md), [Hearthguard](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Hearthguard_Sanctuary.md), [relics](https://github.com/babunidev/MorkahjaWorld/blob/main/Objects/Relics_and_Enigmas.md).

## New tasks

71 active reservations at the approved 120 target. ID 20265 remains held by Management as an unused reserve, not an active task; other families and solution reservations are unchanged.

Provisional sequencing; author all new Vale geographic encounters at difficulty 1. No rare or D2 designations; dynamic rarity is a separate engineering task. Dashes indicate not started. Record existing revisions with original IDs in this table when authorized. Verification means actual source/static checks after commit.

| Reserved ID | Family | Subtype task | Concept / reserved solution IDs | Drafted | Approved | Committed | Verified | Artwork |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 20194 | Combat | Purge | [The Upward Stream](encounter-drafts/20194.md); 10087 existing item, 10193 existing skill; Enchanted Glades, Water | 2026-11-26 | 2026-12-03 | Game data integrated 2026-12-03 (as specified; Expansion 0, difficulty 1, random) | `npm run release:check` passed locally 2026-12-03; not tried in the browser; released in 0.9.0-beta.92 | Painting `the_upward_stream.webp` uploaded, SHA-256 matches the specification; existing solution icons reused |
| 20195 | Combat | Purge | [The Echoing Pillar](encounter-drafts/20195.md); 10200 existing item, 10171 existing skill; Seraphic Plains, Air | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (as specified; Expansion 0, difficulty 1, random) | `npm run release:check` passed locally 2026-12-03; not tried in the browser; released in 0.9.0-beta.92 | Painting `the_echoing_pillar.webp` uploaded, SHA-256 matches the specification; existing solution icons reused |
| 20196 | Combat | Purge | [The Borrowed Shadow](encounter-drafts/20196.md); 10159 existing item, 10185 existing skill; road near Dreamy Valley, Void | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20196.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified; repository upload pending (see specification). Existing solution icons reused. |
| 20197 | Combat | Purge | [The Unquenched Iron](encounter-drafts/20197.md); 10214 existing item, 10078 existing skill; northern trade road, Fire | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20197.md) | Specification and ID checks; not runtime | Corrected encounter painting creatively approved 2026-12-03 (nails and hammer); verified replacement local WebP (see specification), binary upload pending; existing solution icons reused |
| 20198 | Combat | Purge | — | — | — | — | — | — |
| 20199 | Combat | Purge | — | — | — | — | — | — |
| 20200 | Combat | Purge | — | — | — | — | — | — |
| 20201 | Combat | Purge | — | — | — | — | — | — |
| 20202 | Combat | Ambush | — | — | — | — | — | — |
| 20203 | Combat | Ambush | — | — | — | — | — | — |
| 20204 | Combat | Ambush | — | — | — | — | — | — |
| 20205 | Combat | Ambush | — | — | — | — | — | — |
| 20206 | Combat | Combat | — | — | — | — | — | — |
| 20207 | Trick | Climb | — | — | — | — | — | — |
| 20208 | Trick | Climb | — | — | — | — | — | — |
| 20209 | Trick | Climb | — | — | — | — | — | — |
| 20210 | Aid | Heal | [The Fractured Hand](encounter-drafts/20210.md); 10376 new item, 10033 / 10059 / 10179 existing skills; western trade road near Lovely Meadows, Earth | 2026-11-26 | 2026-12-03 | Game data integrated 2026-12-03 (as specified; Expansion 0, difficulty 1, random) | `npm run release:check` passed locally 2026-12-03; not tried in the browser | Painting `the_fractured_hand.webp` and icon `10376_menders_mineral_paste.webp` uploaded; SHA-256 match the specification |
| 20211 | Aid | Heal | [A Fox Among the Reeds](encounter-drafts/20211.md); 10014 existing item, 10033 / 10055 / 10059 existing skills; southern Vale riverbank, Nature | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (as specified; Expansion 0, difficulty 1, random) | `npm run release:check` passed locally 2026-12-03; not tried in the browser; released in 0.9.0-beta.92 | Painting `a_fox_among_the_reeds.webp` uploaded, SHA-256 matches the specification; existing solution icons reused |
| 20212 | Aid | Heal | [The Fading Current](encounter-drafts/20212.md); 10013 existing item, 10033 / 10055 / 10059 existing skills; northern streambank, Water | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20212.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified; repository upload pending (see specification). Existing solution art reused |
| 20213 | Aid | Heal | [Breath of Glass](encounter-drafts/20213.md); 10381 new item, 10033 / 10059 / 10168 existing skills; Arcane Meadows, Air | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20213.md) | Specification and ID checks; not runtime; exact map point pending | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending. Solution 10381 artwork creatively approved 2026-12-03; local WebP verified, binary upload pending |
| 20214 | Aid | Heal | — | — | — | — | — | — |
| 20215 | Aid | Heal | — | — | — | — | — | — |
| 20216 | Aid | Heal | — | — | — | — | — | — |
| 20217 | Aid | Heal | — | — | — | — | — | — |
| 20218 | Aid | Aid | [The Wayward Wheel](encounter-drafts/20218.md); 10377 new item, 10072 / 10182 / 10177 existing skills; 10378 withdrawn and retired from the catalog 2026-12-03; eastern trade road, Force | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (Help (3) / Protect, as specified) | `npm run release:check` passed locally 2026-12-03; not tried in the browser; **not deployed** | Painting and 10377 icon uploaded; hashes match. 10378 record and icon removed 2026-12-03 after reference checks (local DB, production catalog); icon kept in Git history |
| 20219 | Aid | Aid | [Across the Shallows](encounter-drafts/20219.md); 10379 new item, 10072 / 10182 / 10177 existing skills; western stream crossing, Water | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20219.md) | Specification and ID checks; not runtime; Aid taxonomy migration pending | Replacement encounter painting creatively approved 2026-12-03; local WebP verified (252,402 bytes; SHA-256 ed74428a…); binary upload pending (see specification); solution 10379 icon creatively approved 2026-12-03; local WebP verified; repository upload pending. |
| 20220 | Aid | Aid | [Against the Wind](encounter-drafts/20220.md); 10240 existing item, 10072 / 10177 / 10182 existing skills; northern hillside, Air | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20220.md) | Specification and ID checks; not runtime; exact map point and Aid taxonomy migration pending | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending; existing solution art reused |
| 20221 | Aid | Aid | — | — | — | — | — | — |
| 20222 | Aid | Aid | — | — | — | — | — | — |
| 20223 | Aid | Aid | — | — | — | — | — | — |
| 20224 | Aid | Aid | — | — | — | — | — | — |
| 20225 | Aid | Nurture | [Bread Beneath the Open Sky](encounter-drafts/20225.md); 10075 existing item, 10076 / 10196 / 10169 / 10180 / 10189 existing skills; southern trade road, Core | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (as specified; Expansion 0, difficulty 1, random) | `npm run release:check` passed locally 2026-12-03; not tried in the browser; released in 0.9.0-beta.92 | Painting `bread_beneath_the_open_sky.webp` uploaded, SHA-256 matches the specification; existing solution icons reused |
| 20226 | Aid | Nurture | [The First Shoots](encounter-drafts/20226.md); 10380 new item, 10076 existing general skill; southern Vale near Fey Greens, Nature; Nurture wording/suitability review pending | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20226.md) | Specification and ID checks; not runtime; exact map point and skill review pending | Initial encounter painting approval withdrawn (leg/hoof anatomy); replacement `the_first_shoots_revised.webp` creatively approved 2026-12-03, local WebP verified, binary upload pending; item 10380 artwork creatively approved 2026-12-03; local WebP verified, binary upload pending |
| 20227 | Aid | Nurture | [A Bowl of Earth](encounter-drafts/20227.md); 10382 new item, 10076 / 10180 existing skills; Bucolic Dale, Earth | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20227.md) | Specification and ID checks; not runtime; exact map point pending | Pending: encounter and 10382 |
| 20228 | Aid | Nurture | — | — | — | — | — | — |
| 20229 | Aid | Nurture | — | — | — | — | — | — |
| 20230 | Aid | Nurture | — | — | — | — | — | — |
| 20231 | Aid | Nurture | — | — | — | — | — | — |
| 20232 | Social | Speechcraft | [Where Two Roads Meet](encounter-drafts/20232.md); 10440 new item, 10129 existing skill; near Lovely Meadows, Core | 2026-11-26 | 2026-11-27 | Game data integrated 2026-12-03 (Social family 6 since 2026-12-03) | `npm run release:check` passed locally 2026-12-03; local content API and image serving checked; not tried in the browser; **not deployed** | Encounter painting `where_two_roads_meet.webp` and solution icon `10440_wordkeepers_stone.webp` uploaded to the repository 2026-12-03; Git blob hashes match the approved exports |
| 20233 | Social | Speechcraft | [A Name Upon the Wind](encounter-drafts/20233.md); 10441 new item, 10043 existing skill; Enchanted Glades, Air | 2026-11-27 | 2026-11-27 | Game data integrated 2026-12-03 (Social family 6 since 2026-12-03) | `npm run release:check` passed locally 2026-12-03; local content API and image serving checked; not tried in the browser; **not deployed** | Encounter painting `a_name_upon_the_wind.webp` and solution icon `10441_resonance_pendant.webp` uploaded to the repository 2026-12-03; Git blob hashes match the approved exports |
| 20234 | Social | Speechcraft | [A Bend in the Road](encounter-drafts/20234.md); 10447 new item, 10129 existing skill; Arcane Meadows, Nature | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20234.md) | Specification and ID checks; not runtime | Encounter painting approved and committed 2026-12-03; solution 10447 icon creatively approved 2026-12-03; local WebP verified; repository upload pending. |
| 20235 | Social | Speechcraft | [A Promise in Passing](encounter-drafts/20235.md); 10440 existing item, 10129 existing skill; Captivating Downs, Core | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20235.md) | Specification and ID checks; not runtime | Corrected encounter painting v2 approved 2026-12-03; original superseded; local WebP verified 1024 × 1024 RGB, 253,076 bytes; binary upload pending; existing solution artwork reused |
| 20236 | Social | Speechcraft | — | — | — | — | — | — |
| 20237 | Social | Speechcraft | — | — | — | — | — | — |
| 20238 | Social | Speechcraft | — | — | — | — | — | — |
| 20239 | Social | Speechcraft | — | — | — | — | — | — |
| 20240 | Social | Inspiration | [The Unfinished Carving](encounter-drafts/20240.md); 10442 new item, 10146 and 10046 existing skills; Bucolic Dale, Earth | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (Social family 6 since 2026-12-03) | `npm run release:check` passed locally 2026-12-03; local content API and image serving checked; not tried in the browser; **not deployed** | Encounter painting `the_unfinished_carving.webp` and solution icon `10442_firstwork_token.webp` uploaded to the repository 2026-12-03; Git blob hashes match the approved exports |
| 20241 | Social | Inspiration | [A Tale Without an Ending](encounter-drafts/20241.md); 10443 new item, 10146 and 10044 existing skills; Arcadian Hills, Fire | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (Social family 6 since 2026-12-03) | `npm run release:check` passed locally 2026-12-03; local content API and image serving checked; not tried in the browser; **not deployed** | Encounter painting `a_tale_without_an_ending.webp` and solution icon `10443_storyspark_tiles.webp` uploaded to the repository 2026-12-03; Git blob hashes match the approved exports |
| 20242 | Social | Inspiration | [The First Journey](encounter-drafts/20242.md); 10444 new item, 10146 existing skill; Mesmerizing Hillsides, Water | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 (Social family 6 since 2026-12-03) | `npm run release:check` passed locally 2026-12-03; local content API and image serving checked; not tried in the browser; **not deployed** | Encounter painting `the_first_journey.webp` and solution icon `10444_farshore_ribbon.webp` uploaded to the repository 2026-12-03; Git blob hashes match the approved exports |
| 20243 | Social | Inspiration | [The Empty Place](encounter-drafts/20243.md); 10217 existing item, 10146 existing skill; Fey Greens, Spirit | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20243.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending; existing solution artwork reused |
| 20244 | Social | Inspiration | [Beyond the Familiar](encounter-drafts/20244.md); 10443 existing item, 10146 existing skill; Seraphic Plains, Air | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20244.md) | Specification and ID checks; not runtime | Corrected encounter painting creatively approved 2026-12-03; local WebP verified (SHA-256 `334f1e4b5e36c73bbec8e38693531f311bb328f0fce242b278c5d1b0f0562124`); binary upload pending; existing solution artwork reused |
| 20245 | Social | Inspiration | — | — | — | — | — | — |
| 20246 | Social | Inspiration | — | — | — | — | — | — |
| 20247 | Social | Inspiration | — | — | — | — | — | — |
| 20248 | Social | Inspiration | — | — | — | — | — | — |
| 20249 | Social | Performance | [The Meadow Orchestra](encounter-drafts/20249.md); 10445 new item, 10446 general Performance skill (formerly Ensemble Playing; renamed in game data 2026-12-03); Radiant Heath, Core | 2026-12-03 | 2026-12-03 | Game data integrated 2026-12-03 with new Performance types 41 (skill) / 42 (item); Social family 6 since 2026-12-03 | `npm run release:check` passed locally 2026-12-03; not tried in the browser; **not deployed** | Painting `the_meadow_orchestra.webp` and icons `10445_meadow_drum.webp`, `10446_ensemble_playing.webp` uploaded 2026-12-03; Git blob hashes match |
| 20250 | Social | Performance | [Rhythm in Stone](encounter-drafts/20250.md); 10445 existing item, 10446 existing skill; Lovely Meadows, Earth | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20250.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified (254,466 bytes; SHA-256 a54477b8…); binary upload pending (see specification); existing solution artwork reused |
| 20251 | Social | Performance | [The Fox and the Moon](encounter-drafts/20251.md); 10448 Wayfarer's Fox new item, 10446 existing skill; Magical Glens, Spirit | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20251.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending; item 10448 creatively approved 2026-12-03, local WebP verified, binary upload pending; Social Batch B creative work complete |
| 20252 | Social | Performance | — | — | — | — | — | — |
| 20253 | Social | Performance | — | — | — | — | — | — |
| 20254 | Social | Performance | — | — | — | — | — | — |
| 20255 | Social | Performance | — | — | — | — | — | — |
| 20256 | Learn | Learn | [The Grain of Stone](encounter-drafts/20256.md); 10504 Stone Listener new item; 10001 existing skill; near Lovely Meadows, Earth | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20256.md) | Source catalog and reservation checks; not runtime | Revised encounter painting creatively approved 2026-12-03; local WebP verified (246,956 bytes; SHA-256 a4f6c89f…); binary upload pending (see specification); item 10504 creatively approved 2026-12-03, local WebP verified, binary upload pending |
| 20257 | Learn | Learn | [A Memory in Water](encounter-drafts/20257.md); 10505 Memoryglass new item; 10001 existing skill; northern Vale stream, Water | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20257.md) | Source catalog and reservation checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending; item 10505 icon creatively approved 2026-12-03, local WebP verified, binary upload pending; Learn-specific Batch B authorization |
| 20258 | Learn | Learn | — | — | — | — | — | — |
| 20259 | Learn | Learn | — | — | — | — | — | — |
| 20260 | Trade | Trade | [The Ember Caravan](encounter-drafts/20260.md); 10568 new item, 10002 Haggling existing skill; 10569 withdrawn; northern trade road, Fire | 2026-11-26 | 2026-12-03 | Game data integrated 2026-12-03 (as specified; Expansion 0, difficulty 1, random) | `npm run release:check` passed locally 2026-12-03; not tried in the browser; released in 0.9.0-beta.92 | Painting `the_ember_caravan.webp` uploaded, SHA-256 matches the specification and 10568 icon (`10568_skyforged_ingot.webp`) |
| 20261 | Trade | Trade | [Waters of Distant Lands](encounter-drafts/20261.md); 10570 new item, 10002 Haggling existing skill; eastern stream near Celestial Fields, Water | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20261.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending. Solution 10570 artwork creatively approved 2026-12-03; local WebP verified, binary upload pending |
| 20262 | Trade | Trade | [Threads of the Wind](encounter-drafts/20262.md); 10571 new item, 10002 Haggling existing skill; Mesmerizing Hillsides, Air | 2026-12-03 | 2026-12-03 | [Specification only](encounter-drafts/20262.md) | Specification and ID checks; not runtime | Encounter painting creatively approved 2026-12-03; local WebP verified (see specification), binary upload pending; solution 10571 artwork creatively approved 2026-12-03; local WebP verified, binary upload pending |
| 20263 | Trade | Trade | — | — | — | — | — | — |
| 20264 | Trade | Trade | — | — | — | — | — | — |


## Existing base-game encounter artwork — approved replacements

20074 — Mysterious Cube: creative approval 2026-12-03; destination `client/public/game/encounterimages/mysterious_cube.webp`. 1024 × 1024 opaque RGB WebP, 240,718 bytes (235.08 KiB), verified by reopening with Pillow and checking RIFF/WEBP signature. SHA-256 `00affe76e9d4c349590784b275369d470bf73b47eedab7ec9cbc2fac92b5e72a`; Git blob SHA-1 `0d85c871b3500d2723e6e1c11ca9fbb2ff5e705c`. Original remote blob at review: `10eabf4d9a731325b9269b611edc70b19f526ede`. The replacement remains local. The cube's scale, golden light and particular markings are artistic interpretations; its origin, purpose and exact location remain unknown. Full repository and three-painting review was performed after generation, before recording approval. Artwork approval only, not a change to the Learn review or quota.

19001 — Nerevals Sanctuary: creative approval 2026-12-03; destination `client/public/game/encounterimages/nerevals_sanctuary.webp`. 1024 × 1024 opaque RGB WebP, 244,766 bytes (239.03 KiB), verified by reopening with Pillow and checking RIFF/WEBP signature. SHA-256 `5298de1da4cf8c703982de9787e5c2e731e2e59fcb39564b19b2197ec528258c`; Git blob SHA-1 `c8ed35b5019b5e5a7693bc2dd970815e5ae49be4`. Original remote blob at review: `256aae834a2442f789cf639cd249aceede8d6873`. Replacement remains local. The dark central restoration mark, blue runes and guardian beside the sealed door are present. Guardian's appearance, staff and leaf-like central glyph are artistic interpretations; the guardian differs visibly from the horned, armored figure in linked encounter 20192, a continuity limitation. The river's mark and healing requirement remain distinct. Full source and three-painting reference review followed generation. Artwork approval only; no gameplay, difficulty or follow-link changes.

## Expansion encounter artwork — approved replacements

This register tracks existing expansion encounter paintings only; it does not change Ethera's Vale quotas or authorize narrative/gameplay changes.

| Encounter | Region | Asset | Creative approval | Integration |
| --- | --- | --- | --- | --- |
| 20058 — Aevis Lady | Celesterra (1009) | `client/public/game/encounterimages/aevis_lady.webp` | 2026-12-03 | Local WebP verified; binary upload pending. |
| 20023 — Tempestwailer Wildheart | Celesterra (1009) | `client/public/game/encounterimages/fight_corrupted_tempest_wildheart.webp` | 2026-12-03 | Local WebP verified; binary upload pending. |

20058: 1024 × 1024 opaque RGB WebP, 254,734 bytes (248.76 KiB), verified by reopening with Pillow and checking RIFF/WEBP signature. SHA-256 `ad75c6628b9b1af92fe90b9c5a49110b62def3a9579496c8029f9cded7de6cc8`; Git blob SHA-1 `ec922da695a25aa43ba09c6dceca7bb0bd2e79bd`. Remote original blob at review: `1b2a867eef54eebf41535477efe9a639fcd9b75e`. The approved replacement is not on the remote. See [development log](DEVLOG.md).

20023: 1024 × 1024 opaque RGB WebP, 246,060 bytes (240.29 KiB), verified by reopening with Pillow and checking RIFF/WEBP signature. SHA-256 `63e12fe2f426cb5b66fb472ff421aa3f6f8f8cecf85e5e7971e2b19d228bf490`; Git blob SHA-1 `691937a3a7c1b2d5661333479d7b3b688abc945b`. Remote original blob at review: `28a36d22b18d9b8288a596f4060f3aeaa6e4831a`. The approved replacement is not on the remote. Crimson hair and storm-swept terrain correct the earlier visual mismatch; the braced pose and violet effects are artistic interpretations rather than exact illustrations of the upright stance and dark currents described in the source. Full source and original image were checked after generation, not before. See [development log](DEVLOG.md).

## Verification

ChatGPT (GPT-6.2) parsed the pinned complete JSON catalogs, joined map assignments, checked primary and follow references, reviewed Vale slot and narrative findings against source lore and generated nonoverlapping reservations. No gameplay, JSON, art, expansion assignments, player data or deployment changed. Full creative approval, precise map review, runtime/static-data scripts and artwork checks remain outstanding.
