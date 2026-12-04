# Developer brief — World map refinement (D-076)

**Creative:** Babuni  
**Date:** 2026-12-04. Written by Claude Code (Claude Opus 5.5) from Babuni's review of the map (D-076).  
**Status:** Approved direction. The outlines below are proposals; Babuni reviews screenshots before release.

## Objective

Babuni approved the map's placements, with four refinements. Three places that are only a dot today become small regions of their own, the way Shattered Peaks is a small region in the north. Sunstone Oasis moves into the desert.

The map is drawn from data: `client/src/ui/game/worldMap/worldMapData.ts` (`MAP_REGIONS`, `MAP_SITES`, `MAP_PATHS`, `REGION_EXPANSIONS`), drawn by `WorldMap.tsx` with `worldMapGeometry.ts`. The drawing rules are in the file header: straight lines only, no curves, no right angles, and triangles are the only symbols. Map units: x grows east (0–1000), y grows south (0–1160).

## 1. Sunstone Oasis into the Desert of Ohgar

Today the oasis site sits at `[506, 1108]`, below the desert's south edge (`[598, 1046]`–`[470, 1052]`). Babuni: it lies at the south end of the desert, inside it.

- Extend the `ohgar` outline a little to the south, for example `… [598, 1046], [548, 1098], [470, 1094], [372, 1014] …`, and put the oasis just inside the new south end, around `[512, 1074]`.
- `road-south` ends at the oasis, so move its last point with it.

## 2. Rotwood: its own small region between Evergrove and the Swamp of Karrhu

Today Rotwood is a site at `[674, 878]`. Babuni: the land between the swamp and the forest, between Evergrove and the Swamp of Karrhu and close to Eldertree Forest, leaning toward the swamp.

- New region `rotwood`, for example: `[[700, 680], [790, 672], [832, 742], [802, 822], [722, 842], [674, 792], [672, 722]]`. It fills the gap bounded by the Vale (south-east edge), Karrhu (south edge), Eldertree (east edge) and Evergrove (north edge).
- Border `wild`, terrain `cursed-forest` (rotting wood on the swamp's edge), small density (about 8).
- Remove the separate Rotwood site; the region label carries the name.
- `road-southeast` crosses it; that's fine.

## 3. Stormrift: its own small region south of Celesterra

Today Stormrift is a site at `[92, 1034]`. Babuni: just south of Celesterra, close to the Desert of Ohgar.

- New region `stormrift`, for example: `[[92, 1000], [200, 994], [298, 986], [338, 1040], [300, 1100], [180, 1112], [98, 1080]]`, between Celesterra's south edge and Ohgar's west edge.
- Border `wild`. Terrain is your proposal, based on the archive entry in `Places/Unplaced_Lands.md` (for example `mountain` for a storm-torn rift).
- Remove the separate site; the region label carries the name.

## 4. Deepstone Hollow: its own small region between Frostwind, Karrhu and Emberfrost

Today Deepstone Hollow is a site at `[632, 236]`, at the edge of Everwinter. Babuni: between the Frostwind Mountains, the Swamp of Karrhu and Emberfrost.

- New region `deepstone`, for example: `[[642, 252], [702, 240], [742, 310], [726, 394], [662, 412], [630, 340]]`, in the gap east of Frostwind, west of Emberfrost and north of Karrhu.
- Border `hidden` (a vault under the stone), terrain `underground`, small density.
- Remove the separate site; the region label carries the name.
- `road-northeast` passes through it; that's fine.
- Encounter 20008 Grimnir Trunk (Frostwind, 1006) names Deepstone in its text; it stays in Frostwind, which now borders the Hollow.

## 5. What the new regions are in the game

- **Not travel targets yet.** None of the three has encounters or a regional expansion. `travelTargetFor()` gives expansion 0 for a region missing from `REGION_EXPANSIONS`, which would send a tap into Ethera's Vale. Make a tap on them do nothing (or show the name only), and add a test.
- If Babuni later gives them encounters, they become regional expansions like the other ten (D-063/D-064). That's not part of this task.

## 6. Checks

- No region overlaps another: run the existing `worldMap.test.ts` checks (label inside the land, symbols inside and apart) for the new regions, and add an overlap check between neighbours.
- Every encounter marker in `encounterLocations.ts` still lies inside its own region, not inside one of the new ones. Move any marker that falls into a new region back into its land and say which.
- Labels don't collide with neighbouring labels or sites (Embermire near Deepstone, the Verdani oasis-gardens near Rotwood).
- Screenshots of the whole map and of each changed corner, desktop and phone, in Babuni's screenshot folder. Babuni reviews the shapes before release.
- Update `docs/WORLD_MAP.md` (the place table and a dated note), then DEVLOG, CHANGELOG and ROADMAP (tick the four D-076 items). `npm run release:check` and `npx tsc -b` in `client`.
