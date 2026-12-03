# Racial canon — downstream content and visual review

**Creative:** Babuni  
**Date:** 2026-12-02  
**Status:** Canon and creative review complete; final artwork revisions author-reported complete locally. Remote revised binaries and release not verified.

The new foundation for my four peoples belongs in the game as well as in the world archive. ChatGPT (GPT-6.2) compared the approved racial decisions with the current game catalogs, avatar descriptions, and approved encounter drafts. The task was to correct established inconsistencies, not to change how encounters, avatars, items or progression work.

## Authority

- [64 racial decisions and nourishment supplement](https://github.com/babunidev/MorkahjaWorld/blob/main/docs/RACIAL_APPEARANCE_DECISIONS.md).
- [World-lore integration record](https://github.com/babunidev/MorkahjaWorld/blob/main/docs/RACIAL_CANON_INTEGRATION_PLAN.md).
- Canonical race articles: [Aevis](https://github.com/babunidev/MorkahjaWorld/blob/main/Races/Aevis.md), [Grimnir](https://github.com/babunidev/MorkahjaWorld/blob/main/Races/Grimnir.md), [Rokur](https://github.com/babunidev/MorkahjaWorld/blob/main/Races/Rokur.md), [Verdani](https://github.com/babunidev/MorkahjaWorld/blob/main/Races/Verdani.md).

## Text pass

The catalog scan covered all 203 encounter records, 247 solution records and 15 expansion definitions (including the set-aside entry), using racial and anatomical terms to identify passages needing contextual review. This was a targeted canon scan rather than a full literary rewrite. All four avatar descriptions and both approved encounter drafts were read. No new encounters or items were activated.

| Source | Changes | Commit |
| --- | --- | --- |
| [Encounters](../server/game/encountersdata.json) | 20059: remove unestablished Rokur perspiration; 20066: describe Grimnir mineral dehydration instead of sunburn; 20165: describe a withered elemental surface; 20192: keep the sanctuary within Ethera's Vale without inventing a woodland border with Evergrove. | [776db4f](https://github.com/babunidev/Morkahja/commit/776db4f617a77b80451b756e25bf26abbd90511c) |
| [Solutions](../server/game/solutiondata.json) | 10169 Celestial Brew, 10174 Lustrous Gaze, 10179 Mineral Mend, 10180 Lavastone Culinary, 10189 Caldera Culinary, 10196 Aquaflavor Elixir: align nourishment, gemstone eyes and mineral healing. | [f2dcf78](https://github.com/babunidev/Morkahja/commit/f2dcf786ec5aad961fba437f197988601c330e7e) |
| [Expansions](../server/game/expansiondata.json) | 1007 Evergrove shared origin, 1009 Celesterra regulated subterranean air, 1010 Fyrskar environmental counterbalance. | [834f500](https://github.com/babunidev/Morkahja/commit/834f5009f90b795ecb04ae6425944aa02ab1bc55) |
| [Avatar creation](../client/src/ui/avatar/AvatarCreation.tsx) | All four race descriptions aligned with the approved appearance, substance and homeland. | [d0a6717](https://github.com/babunidev/Morkahja/commit/d0a6717501feae564559a22147f66e81850407b4) |
| [20232](encounter-drafts/20232.md), [20233](encounter-drafts/20233.md) | Compatible specifications; no changes or activation. | — |

Encounter 20126 already describes living fire in the current catalog. The current text for 20018 describes Stonefist Ironwill as female. Babuni confirmed this identity during the review; the conflicting [world character entry](https://github.com/babunidev/MorkahjaWorld/blob/main/People/Travellers_and_Witnesses.md#stonefist-ironwill) was corrected in the world repository at [6552a16](https://github.com/babunidev/MorkahjaWorld/commit/6552a169b457a4bbd403695bb58ac1213c16962a). No game encounter gender change was needed.

Older faun/dworv terms in 20040–20041 and the relationship between the Nereval guardian's river mark and the healing rite remain distinct lore questions. The approved visual review did not settle them. No speculative geographical boundaries or exact body mechanisms were introduced.

## Artwork inventory and actual visual review

The complete [asset review register](data/racial_visual_review.csv) enumerates 923 existing WebP files in the two relevant directories, with source paths, blob SHAs, catalog associations, priorities, and review outcomes. It is an inventory, not evidence that every image has been viewed. The source snapshot is [d0a6717](https://github.com/babunidev/Morkahja/tree/d0a6717501feae564559a22147f66e81850407b4). All catalog-linked portrait and encounter WebP filenames were found.

| Population | Registered entries | Files | Visually inspected this pass |
| --- | ---: | ---: | ---: |
| Grimnir portraits | 168 | 168 | 4 |
| Verdani portraits | 168 | 168 | 4 |
| Aevis portraits | 173 | 173 | 4 |
| Rokur portraits | 172 | 172 | 6 |
| Extra portraits (682–686) | 0 | 5 | 0 |
| Encounter paintings | 203 encounters / 202 distinct filenames | 237 | 5 |
| Total files | — | 923 | 23 |

35 encounter paintings are not referenced by the present encounter catalog; five portrait files have no current portrait metadata. These are not necessarily unused elsewhere and were not deleted. The register preserves all entries, including unregistered assets, without activating or assigning them.

19 inspected images appear compatible on visible evidence; four are marked for closer review, not confirmed violations. The remaining 900 have not been individually inspected in this pass.

| Asset | Finding |
| --- | --- |
| [Disheartened Rokur](../client/public/game/encounterimages/disheartened_rokur.webp) | No discernible ice. Volcanic-looking surfaces are permitted for condensed fire. No replacement justified solely by the former description. |
| [Skyshard Guardian](../client/public/game/encounterimages/skyshard_guardian.webp) | Feathered headpiece and flowing atmospheric effects do not establish anatomical wings. |
| [Rokur Blacksmith](../client/public/game/encounterimages/rokur_blacksmith.webp) | Strong forge and body radiance despite the exhaustion described in the text. Review staging; not an established anatomical violation. |
| [Thirsty Grimnir](../client/public/game/encounterimages/thirsty_grimnir.webp) | Mineral plates and luminous gem-like eyes; consistent with dehydration. |
| [Stonefist / Wounded Grimnir](../client/public/game/encounterimages/help_heal_wounded_grimnir.webp) | Shared mineral-bodied image for 20018 and 20055. Both records are preserved; the painting is not itself the authority for the character's gender. |
| Portraits 83 and 192 | Bright, small eye details could read as irises. Inspect original artwork before authorizing a correction. |
| Portrait 9 | Blue surface pattern may read as scales or organic markings. Inspect original before classifying it as excluded fish-like anatomy. |

## Rokur portrait audit — completed 2026-12-02

All 172 registered Rokur portraits have now been individually inspected, including the six earlier samples. ChatGPT (GPT-6.2) retrieved the remaining 166 repository images, verified their blob SHAs against the inventory, visually assessed them and recorded individual findings in the [asset register](data/racial_visual_review.csv) ([commit 24d3085](https://github.com/babunidev/Morkahja/commit/24d308566b981533af7f10509c9d67e9b6afff14)). The IDs covered are 25–32 and 518–681.

**Result:** 172/172 compatible on visible evidence; no clear anatomical conflict or discernible ice anatomy. Warm and dark volcanic-looking surfaces, blue-grey or violet shading, humanoid and flame-like hair, pale and dark beards, varied muscular builds, ember eyes and regulated or vigorous flames are permitted visual variations. Portrait 599 depicts a snowy external environment rather than identifiable bodily ice. Portraits 659–660 are heavily muscular, a permitted individual variation. No replacement is warranted by the inspected visible anatomy alone. Cropped compositions cannot establish exact height, internal substance or unseen features.

| Population | Inspected | Total |
| --- | ---: | ---: |
| Grimnir portraits | 4 | 168 |
| Verdani portraits | 4 | 168 |
| Aevis portraits | 4 | 173 |
| Rokur portraits | 172 | 172 |
| Unregistered portraits | 0 | 5 |
| Encounter paintings | 5 | 237 |
| **Total** | **189** | **923** |

Cumulative outcomes: 185 compatible on visible evidence, four unresolved sample ambiguities, 734 pending. The initial-pass counts above are retained as historical evidence. No artwork or game data changed.

## Grimnir portrait audit — partial continuation, 2026-12-02

ChatGPT (GPT-6.2) retrieved and individually inspected 29 original Grimnir WebP files, verifying each blob SHA against the register. Of these, 27 had been pending (IDs 2–8 and 33–52); all appear compatible on visible evidence. Two earlier ambiguities were reassessed: 83 has irregular blue-gold gemstone reflections rather than a clearly defined iris and is now compatible; 192 retains an ambiguous violet eye detail. No anatomical conflict has been confirmed. Individual observations are recorded in the [register](data/racial_visual_review.csv) ([a3c5c89](https://github.com/babunidev/Morkahja/commit/a3c5c89fe2f2153ff7b48ecbfb8af417c1455c7a), status vocabulary normalized in [20d8a99](https://github.com/babunidev/Morkahja/commit/20d8a991fd9c052864c57fdb9e1e7a8f9be85bc4)).

| Population | Inspected | Total |
| --- | ---: | ---: |
| Grimnir portraits | 31 | 168 |
| Verdani portraits | 4 | 168 |
| Aevis portraits | 4 | 173 |
| Rokur portraits | 172 | 172 |
| Unregistered portraits | 0 | 5 |
| Encounter paintings | 5 | 237 |
| **Total** | **216** | **923** |

Cumulative outcomes: 213 compatible, three ambiguous, 707 pending. The 137 remaining Grimnir portraits are not yet inspected. The original source images were viewed at their repository resolution; no claim about unseen anatomy or internal substance is made. No artwork was altered.

## Grimnir portrait audit — completed 2026-12-02

ChatGPT (GPT-6.2) individually inspected all 137 remaining registered Grimnir portraits (IDs 53–82, 84–144 and 146–191), matching every original WebP blob SHA to the register. The [individual findings](data/racial_visual_review.csv) are committed at [09fe5a1](https://github.com/babunidev/Morkahja/commit/09fe5a100a8e29f764cbe7b577bb2da6c0b8d82e).

**Result:** All 168 registered Grimnir portraits have been inspected: 166 compatible on visible evidence, two ambiguous (118 and 192). Portrait 118 has circular golden eye details that may represent gemstone patterns or iris rings; 192 retains the earlier violet eye ambiguity. Neither establishes a clear canon violation. Matte, reflective, faceted, patterned and luminous eye surfaces; varied stone, metal and crystal textures; sculpted or fibrous hair and beards; and natural or incorporated adornments are consistent with decisions 19–28. Occluded features and exact height cannot be established from these compositions. No replacements are authorized or warranted by confirmed contradictions at this stage.

| Population | Inspected | Total |
| --- | ---: | ---: |
| Grimnir portraits | 168 | 168 |
| Verdani portraits | 4 | 168 |
| Aevis portraits | 4 | 173 |
| Rokur portraits | 172 | 172 |
| Unregistered portraits | 0 | 5 |
| Encounter paintings | 5 | 237 |
| **Total** | **353** | **923** |

Cumulative outcomes: 349 compatible, four ambiguous, 570 pending. The next registered portrait group is Verdani (164 pending); Aevis has 169 pending. No artwork or game data changed.

## Verdani portrait audit — completed 2026-12-02

ChatGPT (GPT-6.2) individually inspected all 164 remaining registered Verdani portraits and reassessed portrait 9, matching each original WebP blob SHA against the register. Newly reviewed IDs are 10–16, 358–407, 409–469 and 471–516. Individual observations are recorded in [the asset register](data/racial_visual_review.csv) ([a538d0a](https://github.com/babunidev/Morkahja/commit/a538d0a0558f215d2d6e0adf560479a22e20315d)).

**Result:** All 168 registered Verdani portraits have been inspected: 163 compatible on visible evidence, five ambiguous (9, 365, 366, 423 and 516). Portrait 9 retains its earlier ambiguity; 365 has overlapping rounded forms on exposed upper arm, 366 has dense overlapping reflective marks on the chest and face, 423 has a repeating pattern on the exposed abdomen, and 516 has a fine repeating forehead texture. These may represent scale-like anatomy or permitted botanical growth, organic markings and water reflections; none establishes a confirmed contradiction. Horns, antlers, pointed or rounded ears, varied skin coloration, organic garments, fluid hair and water effects are compatible with decisions 39–51. Occluded features, exact heights and lower-limb anatomy are not inferred from crops. No replacement is authorized.

| Population | Inspected | Total |
| --- | ---: | ---: |
| Grimnir portraits | 168 | 168 |
| Verdani portraits | 168 | 168 |
| Aevis portraits | 4 | 173 |
| Rokur portraits | 172 | 172 |
| Unregistered portraits | 0 | 5 |
| Encounter paintings | 5 | 237 |
| **Total** | **517** | **923** |

Cumulative outcomes: 509 compatible, eight ambiguous, 406 pending. Aevis has 169 pending registered portraits. No artwork or game data changed.

## Aevis portrait audit — completed 2026-12-02

ChatGPT (GPT-6.2) individually inspected all 169 pending registered Aevis portraits (IDs 18–24, 193–244, 246–308 and 310–356), matching each original WebP blob SHA against the register. Individual observations are committed in [the asset register](data/racial_visual_review.csv) ([4f123e6](https://github.com/babunidev/Morkahja/commit/4f123e623df7114ac2c3c1a387e5ec59ea467228)).

**Result:** All 173 registered Aevis portraits have been inspected: 158 compatible on visible evidence, 15 ambiguous. Rounded or insufficiently elongated visible ear outlines warrant review in IDs 19, 193, 208, 226, 253, 259, 265, 269, 274, 276, 278, 279, 288 and 332; some upper ear tips are partly obscured by hair. Portrait 255 has dark upward horn-like projections that could be stylized hair or adornment rather than anatomy. The canon describes elongated pointed ears as characteristic, with individual variation, so these observations are not automatically categorical violations. No clearly anatomical wings were identified; flowing wind sheets, crystal effects and clothing are not wings. Perceptible atmospheric hair and varied diffuse or humanoid eyes are consistent with the canonical article. Exact heights, occluded features and unseen anatomy remain unverified.

Portraits 213 and 218 share an identical original blob SHA. Both registered entries are counted as inspected assets; this duplicate is an inventory observation, not a canon violation. No replacement or removal is authorized.

| Population | Inspected | Total |
| --- | ---: | ---: |
| Grimnir portraits | 168 | 168 |
| Verdani portraits | 168 | 168 |
| Aevis portraits | 173 | 173 |
| Rokur portraits | 172 | 172 |
| Unregistered portraits | 0 | 5 |
| Encounter paintings | 5 | 237 |
| **Total** | **686** | **923** |

Cumulative outcomes: 663 compatible, 23 ambiguous, 237 pending. All 681 registered racial portraits have been inspected. The remaining inspections comprise five unregistered portraits and 232 encounter paintings. No artwork or game data changed.

## Extra portraits and high-priority encounter audit — 2026-12-02

ChatGPT (GPT-6.2) inspected five unregistered portraits (682–686) and all 53 remaining high-priority encounter paintings, verifying original WebP blob SHAs. The encounter paintings were compared with their linked records in [the encounter catalog](../server/game/encountersdata.json) and the approved racial anatomy. The individual findings are recorded in [the register](data/racial_visual_review.csv) ([77d9c46](https://github.com/babunidev/Morkahja/commit/77d9c46d1907ee0bc950c52780fe39d51137f012)).

The five unregistered portraits have fire-aligned appearances. IDs 682–684 appear compatible with Rokur appearance if that is their intended identity. IDs 685–686 show monstrous facial or horn-like features, leaving ordinary racial appearance versus corruption or adornment unresolved. No racial assignment, registration, activation or deletion was made.

Of the 53 encounter paintings, 44 show no clear conflict on visible evidence and nine warrant creative review. The latter are primarily staging and text-to-image discrepancies rather than confirmed racial anatomy violations.

| Asset | Finding |
| --- | --- |
| aevis_lady | Youthful-looking face and vivid effects versus elderly, faded appearance. |
| cinderheart_vanguard | Strong fissure and weapon glow versus depleted flame. |
| drained_aevis | Extensive luminous effects versus fading radiance. |
| fight_corrupted_tempest_wildheart | Dark green-blue hair and woodland versus crimson hair and storm-swept terrain. |
| flameheart_purifier | Broad flames around several trunks versus localized controlled fire. |
| help_heal_cauterized_rokur | Visible flame versus spent fire and thin smoke. |
| help_heal_downed_aevis | Extensive atmospheric effects versus nearly absent magic. |
| raided_verdani_village | Largely intact-looking settlement versus shattered and blackened homes. |
| skyheart_drifter | Strong luminous effects versus fragile fading radiance; ear partly obscured. |

Corrupted manifestations were assessed against their own descriptions, not treated as ordinary anatomy. Architectural and object paintings do not establish racial anatomy; distant or obscured details remain unverified. These are review observations, not author-approved replacements or changes to the lore.

| Population | Inspected | Total |
| --- | ---: | ---: |
| Grimnir portraits | 168 | 168 |
| Verdani portraits | 168 | 168 |
| Aevis portraits | 173 | 173 |
| Rokur portraits | 172 | 172 |
| Unregistered portraits | 5 | 5 |
| Encounter paintings | 58 | 237 |
| **Total** | **744** | **923** |

Cumulative outcomes: 710 compatible on visible evidence (including conditional assessments of three unregistered portraits), 34 ambiguous, 179 pending encounter paintings. All portrait files and all high-priority encounter paintings have been inspected. No artwork or game data changed.

## Remaining encounter audit — continuation, 2026-12-02

ChatGPT (GPT-6.2) individually inspected the next 16 pending encounter WebP files in register order, checking each source blob SHA and comparing the 13 catalog-linked paintings with their descriptions. Three unregistered paintings remain unassigned. The findings are recorded in [the asset register](data/racial_visual_review.csv) ([007aa38](https://github.com/babunidev/Morkahja/commit/007aa389e6a7488618c39e91edcd920c5424626e)): 14 compatible on visible evidence and two ambiguous staging observations.

- **arcadian_hills (20081):** flower-covered hills and standing stones match the setting, but the carved A central to the encounter is not clearly discernible.
- **blackwood_portal (20050):** the inscribed wooden door matches the description, but apparent steps or a path lead to it, unlike the described inaccessible elevated doorway.

The unregistered Verdani-like and Grimnir-like paintings appear compatible if those are their intended identities; the third depicts a winged insect-like creature in a grotto. No new identities or catalog links are established. Landscapes and creatures outside the four peoples were assessed for visible correspondence only, not for unshown anatomy. No clear racial contradiction was found in this batch.

Cumulative coverage: 760/923 assets inspected (686 portrait files and 74 encounter paintings), 724 compatible, 36 ambiguous and 163 pending. A subsequent retrieval attempt did not return inspectable images; those assets remain pending. No artwork, lore, gameplay, runtime or deployment changes.

## Remaining encounter audit — second continuation, 2026-12-02

ChatGPT (GPT-6.2) inspected 32 further pending encounter paintings in four batches of eight, matching every original WebP blob SHA to the [asset register](data/racial_visual_review.csv) ([49788a4](https://github.com/babunidev/Morkahja/commit/49788a43f15f4f7083bdddd79e59252d9393fd64)). Thirty linked paintings were compared with the encounter catalog. The special Atranor image (ID 1, absent from that catalog) was compared with the [canonical realm article](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Atranor.md), and the unregistered Crumblegheist Barbarian painting with the [corrupted peoples article](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Corrupted_Peoples.md). The latter remains unassigned. The results are 25 compatible on visible evidence and seven ambiguous, none a confirmed racial contradiction.

| Asset | Finding |
| --- | --- |
| bucolic_dale | Carved J and central marker not clearly discernible. |
| captivating_downs | Carved O and its focal stone not discernible. |
| combat_nagar_bonecrusher | Pale flank, horns and red eye fit, but rock-like plates and dorsal spikes differ from described white bristles; creature-design review. |
| dreamy_valley | The blocked passage and high opening between leaning boulders are not apparent. |
| enchanted_gardens | Carved H not clearly discernible. |
| enigmatic_prairies | Ancient tree and luminous moss-covered marker not apparent. |
| ethereal_glades | Carved R not clearly discernible. |

The landscape findings concern staging and visual clues, not new lore or racial anatomy. The Atranor painting shows the reflective dark plain, celestial sky, pillars and suspended landscapes consistent with the realm. The Crumblegheist's mineral fragments and heavy armor-like silhouette fit the corrupted manifestation if intended. No identity or catalog assignment was established.

Cumulative coverage: 792/923 (686 portrait files and 106 encounter paintings), 749 compatible, 43 ambiguous and 131 pending. No artwork, lore, gameplay, runtime or deployment changes.

## Remaining encounter audit — third continuation, 2026-12-02

ChatGPT (GPT-6.2) inspected 32 further pending encounter paintings in four batches of eight, matching each original WebP blob SHA to the [asset register](data/racial_visual_review.csv) ([d5a6d6a](https://github.com/babunidev/Morkahja/commit/d5a6d6a6cdd0aab7cf37bdbcb3c476516d714e26)). Twenty-six catalog-linked paintings were compared with their descriptions; six unregistered paintings were assessed without assigning identities. Relevant canonical articles include [Rokur](https://github.com/babunidev/MorkahjaWorld/blob/main/Races/Rokur.md), [Everwinter Figures](https://github.com/babunidev/MorkahjaWorld/blob/main/People/Everwinter_Figures.md), [Everwinter Beings](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Everwinter_Beings.md) and [Wolves and Liani](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Wolves_and_Liani.md). Results: 27 compatible on visible evidence and five ambiguous.

| Asset | Finding |
| --- | --- |
| feral_hollow | Plank-like entrance appears to close the natural hollow described in the text. |
| flamecrazed_wanderer | Corrupted Rokur appearance fits; extensive surrounding flames differ in intensity from the brief flames and smoldering touches described. |
| im_encounter_fight_embersnout | Unregistered alternative has a feline-like muzzle, elongated claws and less fiery coloration than the described Embersnout wolf, if intended. |
| im_encounter_fight_lianforestguardian | Unregistered green wolf has yellow rather than jade eyes, if intended as the Liani Guardian. |
| im_encounter_fight_lianpredator | Unregistered dark wolf with orange eyes differs from the emerald camouflage of the Liani Predator, if intended. |

The ice trolls are distinct creatures, and Frostlace's racial identity is not established by the world article. The unregistered wearied-Rokur painting has no clear anatomical ice; pale hair, cold environmental lighting and external fire do not establish an elemental contradiction. The linked Flytrap Grotto painting and the unregistered `2_flytrap_grotto` share an identical blob SHA. Both files are retained and no catalog assignment was changed. No confirmed racial contradiction was found.

Cumulative coverage: 824/923 (686 portrait files and 138 encounter paintings), 776 compatible, 48 ambiguous and 99 pending. No artwork, lore, gameplay, runtime or deployment changes.

## Remaining encounter audit — fourth continuation, 2026-12-02

ChatGPT (GPT-6.2) inspected 32 additional original WebP paintings in four batches of eight, matching each blob SHA to the [asset register](data/racial_visual_review.csv) ([a2c5242](https://github.com/babunidev/Morkahja/commit/a2c52426d5fce1642db0b97994203b8171939a10)). Seventeen normal catalog-linked paintings were compared with encounter descriptions. The special level-up image (ID 2) is absent from that catalog and was assessed for visible anatomy only. Fourteen unregistered paintings remain unassigned; comparisons where applicable used [Wolves and Liani](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Wolves_and_Liani.md), [Frostwind Landmarks](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Frostwind_Landmarks.md) and [Ohgar](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Ohgar.md). Results: 27 compatible on visible evidence and five ambiguous.

| Asset | Finding |
| --- | --- |
| im_encounter_fight_sarga_lioness | Unregistered tawny lioness has amber-orange rather than green eyes, if intended as Sarga Lioness. |
| im_encounter_fight_youngredeye | Unregistered wolf has brown-grey fur and amber-reddish eyes; the Redeye's russet coat and crimson eyes are not clear. |
| lumbering_necrobrute | Luminous blue eyes differ from the described empty dark sockets; no original Ogru identity established. |
| magic_source | Large portal-like vortex dominates the painting rather than the described small gently shimmering fount; no actual portal inferred. |
| magical_glens | Carved A on the focal mossy stone is not discernible. |

The linked Liani Guardian painting depicts the canonical emerald fur and jade-like eyes. The unregistered Giant painting depicts a rock monolith, consistent with the landmark if intended; the Walker image does not establish movement or a living giant. Kaldric and Lyria are depicted as spectral figures, not evidence of ordinary racial anatomy. No confirmed racial contradiction was found.

Cumulative coverage: 856/923 (686 portrait files and 170 encounter paintings), 803 compatible, 53 ambiguous and 67 pending. No artwork, lore, gameplay, runtime or deployment changes.

## Remaining encounter audit — fifth continuation, 2026-12-02

ChatGPT (GPT-6.2) inspected 32 additional original WebP paintings in four batches of eight, matching each blob SHA to the [asset register](data/racial_visual_review.csv) ([60a7c7c](https://github.com/babunidev/Morkahja/commit/60a7c7c8da59af5834da4c65a04790cd532d2c0b)). Thirty-one catalog-linked paintings were compared with descriptions; one unregistered forest sanctuary painting remains unassigned. Canon comparisons included [Relics and Enigmas](https://github.com/babunidev/MorkahjaWorld/blob/main/Objects/Relics_and_Enigmas.md), [Frostweaver Relics](https://github.com/babunidev/MorkahjaWorld/blob/main/Objects/Frostweaver_Relics.md), [Nagar](https://github.com/babunidev/MorkahjaWorld/blob/main/Creatures/Nagar.md) and [Vale Landmarks](https://github.com/babunidev/MorkahjaWorld/blob/main/Places/Vale_Landmarks.md). Results: 26 compatible on visible evidence and six ambiguous.

| Asset | Finding |
| --- | --- |
| mysterious_cube | Rough opaque-looking stone and irregular edges differ from the precise translucent cube with a nebulous core. |
| mystic_hearth_s_seal | Solid-looking engraved door panels rather than a woven magical veil revealing the hearth. |
| mystical_vale | Carved K and focal boulder not clearly discernible. |
| nerevals_sanctuary | Guardian not visible; the single unlit restoration symbol cannot be distinguished. |
| radiant_heath | Carved M and focal rock not clearly discernible. |
| seal_of_nekalos | Painting agrees with the canonical crystalline inscription table, but the separate upright crystal in the catalog wording is not discernible; retain both sources pending review. |

Additional brow horns on the Nagar Boar, Charger and Humpback are visible but do not establish another identity or a universal anatomical rule. The Spirit Stag's blue arrow and crystalline antlers, the Slumbering Ogru beneath the willow, and the linked Sarga Lioness's pale greenish eyes match their descriptions. The older faun/dworv terminology in Sunlit Dell and Shadowed Hollow remains a separately recorded lore question. No confirmed racial contradiction was found.

Cumulative coverage: 888/923 (686 portrait files and 202 encounter paintings), 829 compatible, 59 ambiguous and 35 pending. No artwork, lore, gameplay, runtime or deployment changes.

## Final encounter audit — inspection complete, 2026-12-02

ChatGPT (GPT-6.2) inspected the final 35 original WebP files in five batches (8, 8, 8, 8, 3), matching each blob SHA to the [asset register](data/racial_visual_review.csv) ([f2f0bff](https://github.com/babunidev/Morkahja/commit/f2f0bff7c812aa1e392c98ca5c82cfaf0bc9c93a)). Twenty-five catalog-linked paintings were compared with descriptions and relevant lore. Ten unregistered paintings remain unassigned. Results: 32 compatible on visible evidence and three ambiguous.

| Asset | Finding |
| --- | --- |
| the_hollow_choir | Face-like carvings and hanging wood fit the scene, but prominent trunks appear rooted at ground level rather than all trees suspended upside down. |
| trade_hidden_market | Broad market scene fits; individual merchant identities and the nature of the dragon-like figure remain unestablished. Older terminology is not sufficient to assign identities. |
| tranquil_wilds | Autumn landscape fits; the sleeping fox central to the encounter is not clearly discernible. |

The linked Sylvan Sanctuary image and unregistered raw_encounter_forest_sylvansanctuary share blob d6ac1bf6c1802494e868611ffca74ba50cec7eef; both remain preserved. The linked Young Redeye painting depicts russet fur and crimson eyes. Jorvald's Frostweaver identity does not establish a racial assignment. No confirmed racial contradiction was found in the final batch.

### Final inventory reconciliation

| Category | Compatible | Ambiguous | Pending | Total |
| --- | ---: | ---: | ---: | ---: |
| Portraits | 662 | 24 | 0 | 686 |
| Encounter paintings | 199 | 38 | 0 | 237 |
| Total | 861 | 62 | 0 | 923 |

Counts include prior sample-status inspections (19 compatible and 3 ambiguous) and subsequent reviewed-status inspections (842 compatible and 59 ambiguous). All 923 inventoried files are now inspected; this is completion of inspection, not creative approval or resolution of the 62 ambiguities. No artwork, lore, catalog assignments, gameplay, runtime or deployment changes. The local encounter 20232 painting remains outside this verified repository inventory.

## Remaining creative review

Review individual images using the register, checking the recorded blob SHA before relying on an earlier assessment. Prioritize Rokur, Grimnir eyes, Aevis ears and wings, Verdani fish-like anatomy, and catalog paintings that depict the four peoples or their corrupted manifestations. Blue flame is valid for Rokur, and cold surroundings are not anatomical ice. Gem-like patterns are valid for Grimnir; do not infer an iris from a highlight alone. Botanical markings, water effects and organic armor are valid for Verdani; wing-shaped air magic and feathered accessories do not necessarily imply Aevis wings. Head-and-shoulder crops cannot establish height or unseen limb anatomy.

Only an explicit visible conflict warrants a replacement proposal. Record ambiguity separately, preserve the original artistic intent, and obtain creative approval before replacement. New production should follow the canonical articles. No images were changed, generated or removed during this pass. The approved local painting for encounter 20232 is not claimed to have been uploaded or inspected here.

## Verification and release boundary

JSON was parsed before and after each catalog change; the expected text-only substitutions were compared against the parsed result, and committed files were read back. The AvatarCreation source was compared with the pre-edit version after masking the four description lines; all other source matched. Repository inventory was obtained from an untruncated recursive tree, and asset paths were compared against catalog entries. These are source checks, not a build, runtime test, deployment or device check. No mechanics, player data, avatar IDs, costs, rewards, encounter placements, item uses, maps, assets or deployment configuration changed. All 923 inventoried files have been inspected; 62 ambiguous findings remain open for creative review.


## Creative resolution and downstream text integration — 2026-12-03

The human creative answered all 36 core topics. The [approved decision record and artwork revision register](https://github.com/babunidev/MorkahjaWorld/blob/main/docs/CREATIVE_REVIEW_2026-12-03.md) distinguishes accepted artistic interpretations, required revisions and deferred local assignments. The inspection counts above are historical findings, not outstanding decision counts.

The canonical archive now defines exhaustion as weakened elemental control, Fauns as a Verdani manifestation, Dworv as a Grimnir culture, Fae as a collective designation, Giants and Gobbls as distinct peoples, and dragons and Dragonkin as exceptionally rare descendants of gods and their creations. Illustrations are primarily atmospheric rather than literal snapshots. No new anatomical rules were inferred from questionable portraits.

The catalog text was aligned for encounters 19001, 20011, 20012, 20040, 20041, 20050, 20093, 20134, 20151, 20153, 20192: Magic Source, Blackwood Portal, Seal of Nekalos, Lumbering Necrobrute, Bonecrusher, both Nereval sanctuary encounters, Hidden Market, Auraglow Mireling, Shadowed Hollow and Sunlit Dell. Text changes preserve all non-text fields. JSON parsed before and after; each modified string was uniquely substituted and parsed records compared with the intended text changes and all unchanged non-text fields. The river's mark and healing are independent in lore; this text-only revision does not implement a new mechanical admission check.

At the time of this text pass, 24 portraits and five encounter illustrations were queued for separate revision, and the 40 unregistered files and five duplicate pairs remained intact pending local review. No artwork, assignments, mechanics, player data, runtime tests or deployment changes. The visual CSV remains the historical inspection register; the linked creative record is authoritative for subsequent decisions.

## Final creative closure — 2026-12-03

The creative confirms completion of the remaining portrait and encounter illustration revisions locally. The original 24 portrait and five illustration findings are retained as historical review evidence. Commit [05798c4](https://github.com/babunidev/Morkahja/commit/05798c4b3dccaefef456c5cff5c426f7a1040af6) removed 35 unused encounter images and registered portraits 682–686 as Rokur, rather than deleting them. That commit did not include revised image binaries; the remaining duplicate cleanup and completed revised artwork are author-reported, not independently verified on the remote or released. See the [completed world review](https://github.com/babunidev/MorkahjaWorld/blob/e150ef9ef81511d7d92c8aa045a9ff60cbc55f68/docs/CREATIVE_REVIEW_2026-12-03.md).

The 15 optional lore topics are integrated in the world archive; no new game mechanics or artwork changes were made in this documentation pass. ChatGPT (GPT-6.2) rechecked the canonical sources and reconciled these records. The visual CSV retains inspection findings for surviving files, not a new inspection of the revised artwork.
