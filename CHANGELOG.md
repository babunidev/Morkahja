# Morkahja — changelog

## 2027-01-01 — 0.9.0-beta.111: steadier server, names and player search

- **Verification (2027-01-01):** `release:check` passed locally on a throwaway PostgreSQL 16 (client 73 tests, server 196). The production build and the dev server over https were opened in headless Chrome, up to a newly created journey. Claude Code (Claude Opus 5.6).
- **Development tools (2027-01-01):** Update Vite from 8.0.13 to 8.4.6 with its bundler (lockfile only, same major version). Claude Code (Claude Opus 5.6).
- **Names (2027-01-01):** New player names and new avatar names are saved with at most 32 characters, single spaces and no control characters, as the avatar editor already did; the sign-up and creation fields stop at the same length. Stored names stay as they are, and editing the portrait or frame of an avatar with a longer stored name no longer counts as renaming it.
- **Player search (2027-01-01):** An exact player id comes before a name; an empty legacy record still leads to the account that carries its name. Of several players with one name, one with an avatar comes first, then the oldest. New names cannot start with `player_`, and the sign-up screen says so. Six tests added. Claude Code (Claude Opus 5.6).
- **Server (2027-01-01):** Requests that cannot be read (broken or too large JSON, an unsupported encoding, a missing body) are answered with a matching 4xx instead of 500. They are logged with method, path and status only. New tests start the real server process. Claude Code (Claude Opus 5.6).
- **Server (2027-01-01):** The API listens on `127.0.0.1` by default; `MORKAHJA_API_HOST` names another address. Local, phone and proxied use work without a change. The process now ends with an error when it cannot listen, instead of reporting that it runs. Claude Code (Claude Opus 5.6).
- **Security (2027-01-01):** Refine the authentication request limits: a full table drops its oldest entry instead of refusing new players, used-up budgets are kept longest, and an IPv6 connection counts as one client by its /64 network. The allowance stays 25 requests a minute per action. Replaces one limiter test and adds three. Claude Code (Claude Opus 5.6).
- **Security (2027-01-01):** Harden request body parsing: the API and the Stripe webhook accept only uncompressed bodies, which is all that browsers, the bots and Stripe send. Update `body-parser` to 2.4.0 with its own dependencies; no other package changes. Three tests added, including a signed webhook body. Claude Code (Claude Opus 5.6).
- **Documentation (2027-01-01):** at Babuni's request, rewrite passages that describe their own server setup as general descriptions. Dates, decisions, results and attribution are unchanged; the original details are kept in the git-ignored `docs/private/OPERATIONS.md`. Claude Code (Claude Opus 5.6).
- **Security (2026-12-27):** Harden authentication request limits with bounded memory, expired-entry cleanup and fixed server-defined operation budgets. Preserve existing per-client request allowances; add three regression tests. ChatGPT (GPT-6.2), CI verification pending; no deployment or player-data change.

## 2026-12-25 — 0.9.0-beta.110: the recovery key explanation before a new journey

- **Sign-up (Babuni's direction):** some new players did not understand the recovery key. Ticking "I understand that my Morkahja recovery key is required" now opens the Recovery Key window instead of ticking the box; only its new centred **I understand** button ticks it. Closing the window leaves the box empty; unticking works as before. The Info button still opens the same window. The window's text is larger (1.08rem, was 0.92rem) and split into short paragraphs, with the key points underlined in gold: the file is the only way back into the account, keep a copy somewhere safe, losing it loses the account and avatars for good. It also says the key can be downloaded again in Settings on the same device. Claude Code (Claude Opus 5.5).
- **Verification:** client typecheck (`npx tsc -b`) and client tests (73) passed. Not looked at in a browser before the release; no screenshot.

## 2026-12-25 — 0.9.0-beta.109: final Ethera's Vale balance

- Release the final Vale balance from 2026-12-14 as 0.9.0-beta.109, with a patch note. Owned copies of the two retyped items need no conversion: encounters read the kind from the catalog by item id; the stored copy only affects inventory sort order. The base-game Find count in `regionalExpansions.test.ts` updated from 7 to 9 to match the balance. Claude Code (Claude Opus 5.5).

- Record BrowserGames.cc non-publication and removal of its portfolio backlink (documentation only; ChatGPT, GPT-6.2).

- Close Ethera's Vale encounter production: reconcile eight encounter records and two named items, restore exact 27/27/27/27/6/6 family balance, nine primary and eighteen accepting encounters per principal kind, preserve intentional D2 sanctuary exceptions, and document future legacy-identifier cleanup. Source catalog and map-row checks passed; runtime/release checks and owned-item compatibility remain pending. ChatGPT (GPT-6.2).

- Update organic outreach records with ApexWebGaming and PBBG submissions, BrowserMMORPG article moderation, portfolio Play button and directory scope (documentation only; ChatGPT, GPT-6.2).

- Record initial directory listings and the approved portfolio voting and newsletter layout (documentation only; no game code changes).

- Record the organic marketing and SEO plan (documentation only).
- Document the proposed Morkahja World Library and add its next steps to the roadmap (documentation only).

## 2026-12-10 — 0.9.0-beta.108: two kinds of solution for every Vale encounter (D-093), final Vale look

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; record in `docs/DEPLOYMENT.md`.

- **Every Vale encounter takes two kinds of solution** (D-093), except Learn and Trade. The second kind comes from the same group (Combat, Trick, Aid or Social) and is accepted as an item or a skill in the two free slots. Within each group every kind is now accepted by nearly the same number of encounters (17 to 19). Three Nagar boars take Purge instead of Ambush, and four encounters that took a kind from another group now take one from their own. Decided by Babuni, built by Claude Code (Claude Opus 5.5).
- **Ethera's Vale fixes** (approved by Babuni). The Lovely Meadows map site moves east, from [392, 530] to [562, 567], among the encounters that name it. New elements: Nagar Humpback (20094) Earth, Bonecrusher (20093) Force, Fey Greens (20068) Nature. Seven items get a kind that encounters take: Frostfire Mantle (10114) and Avalanche Aegis (10116) Aid (26), Whispering Cowl (10126) Ambush (36), Harmony Lyre (10142) Performance (42), Cry of Valor, Lullaby Locket and Emberflame Chalice (10143–10145) Inspiration (40), instead of the unused types 32 and 20. Copies already in inventories keep their stored type. Claude Code (Claude Opus 5.5).
- **Final look at Ethera's Vale; eight solution categories corrected** (approved by Babuni). The six Nagar boars now take their named Combat weapon in a Combat-item slot and Ambush items in the other; Silver Wolf's Wolfsbane Elixir is an Ambush item and Mystical Vale's Wisperwind Flute a Find item, so each fits its encounter's slots. Typos fixed (Seraphic Plains in Rare Treasurechest, Nereval's Sanctuary), and three map points moved inside the Vale or apart from a neighbour (20194, 20203, 20235). Claude Code (Claude Opus 5.5).
- **Content records:** the specifications, ledger and item audit now say that the 11 encounters, the Magic Source text and the 11 items of 9 December are released in 0.9.0-beta.107. Claude Code (Claude Opus 5.5).

## 2026-12-09 — 0.9.0-beta.107: Ethera's Vale complete, eleven new encounters and 11 new items

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; record in `docs/DEPLOYMENT.md`.

- **New encounter, painting by Babuni.** The Weight of Nothing (20255, Performance, Core), Captivating Downs, with Player's Sash (10460) as its named item. Added by Claude Code (Claude Opus 5.5).
- **Content records:** recorded replacement painting approval and verified local WebP export for The Weight of Nothing (20255); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New encounter, painting by Babuni.** The Water's Melody (20254, Performance, Water), Fae Pastures, with Ripplechime Bowl (10457) as its named item. Added by Claude Code (Claude Opus 5.5).
- **Content records:** recorded replacement painting approval and verified local WebP export for The Water's Melody (20254); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New encounter, painting by Babuni.** The Song Between the Stones (20253, Performance, Fire), Enchanted Gardens, with Embervoice Horn (10454) as its named item. Added by Claude Code (Claude Opus 5.5).
- **Content records:** recorded replacement painting approval and verified local WebP export for The Song Between the Stones (20253); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New encounter, painting by Babuni.** Salt for the Road (20264, Trade, Nature), Arcadian Hills, with the new item Salt of Evergrove (10574), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Little Piece of Sky (20263, Trade, Earth), Radiant Heath, eastern Vale, with the new item Dawnvein Quartz (10573), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **Content records:** creative approval and verified local WebP export for Salt for the Road (20264); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Lanterncut Amber (10572, Trade) is now the named item of Hidden Market (20012), which had no named item before. Added by Claude Code (Claude Opus 5.5).
- **Content records:** creative approval and verified local WebP export for A Little Piece of Sky (20263); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Glyphweaver's Folio (10509, Learn) is now the named item of Mysterious Cube (20074), which had no named item before. Added by Claude Code (Claude Opus 5.5).
- **Magic Source (20011), new text by Babuni.** The encounter now uses its approved revised narrative; painting, map point and rules are unchanged. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Vortex Lens (10508, Learn) is now the named item of Magic Source (20011), which had no named item before. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Art of Possibility (20248, Inspiration, Core), Lovely Meadows, with Inventor's Links (10459) as its named item. Added by Claude Code (Claude Opus 5.5).
- **Content records:** creative approval and verified local WebP export for The Art of Possibility (20248); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New encounter, painting by Babuni.** Between the Winds (20259, Learn, Air), flowering hills near Arcane Meadows, with the new item Currentweaver Kite (10507), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Garden Yet to Grow (20247, Inspiration, Nature), Arcane Meadows, with Dreamseed Pendant (10456) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Patient Flame (20258, Learn, Fire), northern hills of the Vale, with the new item Ember Gauge (10506), also painted by Babuni; it rewards two skills. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Feast Beneath the Rain (20246, Inspiration, Fire), Celestial Fields, with Hearthlight Garland (10453) as its named item. Added by Claude Code (Claude Opus 5.5).
- **Content records:** recorded creative approval and verified local WebP export for A Feast Beneath the Rain (20246); binary upload and encounter integration pending. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Thunderstones (10491, Performance) is now the named item of Rhythm in Stone (20250), in place of Meadow Drum, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Cloudshaper Prism (10490, Inspiration) is now the named item of Beyond the Familiar (20244), in place of Storyspark Tiles, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Place in the Story (20239, Speechcraft, Earth), Seraphic Plains, with Legacy Inscription (10458) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Remembrance Vessel (10489, Inspiration) is now the named item of The Empty Place (20243), in place of Spiritkindle Amulet, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Wayfarer's Almanac (10488, Speechcraft) is now the named item of A Promise in Passing (20235), in place of Wordkeeper's Stone, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **Content records:** the specifications, ledger and item audit now say that the 20 encounters and 27 items of 8 and 9 December are released in 0.9.0-beta.106. Claude Code (Claude Opus 5.5).

## 2026-12-09 — 0.9.0-beta.106: twenty new Ethera's Vale encounters, 27 new items, the shuffle shows possible rewards (D-089)

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; record in `docs/DEPLOYMENT.md`.

- **New encounter, painting by Babuni.** The Keeper of the Crossing (20238, Speechcraft, Water), Enchanted Glades, with Accordweaver's Cord (10455) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Marks Beneath the Polish (20237, Speechcraft, Core), Tranquil Wilds, with Reconciliation Seal (10452) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Table of Four (20231, Nurture, Core), Mystical Vale, with Fourfold Seasoning (10394) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Taste of Home (20230, Nurture, Water), Fey Greens, with Oasiswater Essence (10391) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Player's Sash (10460, Performance) is in the catalog; its encounter The Weight of Nothing (20255) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Inventor's Links (10459, Inspiration) is in the catalog; its encounter The Art of Possibility (20248) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Legacy Inscription (10458, Speechcraft) is in the catalog; its encounter A Place in the Story (20239) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Ripplechime Bowl (10457, Performance) is in the catalog; its encounter The Water's Melody (20254) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Fellowship Loaf (10427, Nurture) is now the named item of Bread Beneath the Open Sky (20225), in place of Verdani Sourdough, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Galehold Anchor (10426, Aid) is now the named item of Against the Wind (20220), in place of Windward Bulwark, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **20238 — The Keeper of the Crossing:** recorded revised painting approval and verified local WebP; binary upload pending. Narrative and gameplay unchanged.

- **20237 — The Marks Beneath the Polish:** recorded painting approval and verified local WebP; binary upload pending.

- **20231 — The Table of Four:** recorded painting approval and verified local WebP; binary upload pending.

- **20230 — A Taste of Home:** recorded revised painting approval and verified local WebP; binary upload pending.

- **New encounter, painting by Babuni.** A Little More Honey (20229, Nurture, Fire), Mesmerizing Hillsides, with Emberblossom Honey (10388) as its named item. Added by Claude Code (Claude Opus 5.5).
- **20229 — A Little More Honey:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New item, artwork by Babuni.** Tideweave Compress (10425, Heal) is now the named item of The Fading Current (20212), in place of Healing Elixir, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Hearth Against the Cold (20224, Aid, Fire), Fae Pastures, with Hearthkeeper's Tinder (10393) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Reedmender Balm (10424, Heal) is now the named item of A Fox Among the Reeds (20211), in place of Soothing Wrap, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **20224 — A Hearth Against the Cold:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** A Sky Held Still (20267, Open Lock, Arcana), central-western Vale, with the new item Celestial Spindle (10318), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** Letters to Distant Homes (20223, Aid, Air), Arcane Meadows, with Courier's Folio (10390) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Broken Enclosure (20206, Combat, Nature), Bucolic Dale, with the new item Flockwarden's Crook (10261), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **20223 — Letters to Distant Homes:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New item, artwork by Babuni.** Dreamseed Pendant (10456, Inspiration) is in the catalog; its encounter The Garden Yet to Grow (20247) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** Where the Roads Meet (20222, Aid, Earth), Tranquil Wilds, with Stonewright's Plumb (10387) as its named item. Added by Claude Code (Claude Opus 5.5).
- **20222 — Where the Roads Meet:** recorded revised painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New item, artwork by Babuni.** Accordweaver's Cord (10455, Speechcraft) is in the catalog; its encounter The Keeper of the Crossing (20238) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Embervoice Horn (10454, Performance) is in the catalog; its encounter The Song Between the Stones (20253) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Hearthlight Garland (10453, Inspiration) is in the catalog; its encounter A Feast Beneath the Rain (20246) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Weight of Years (20217, Heal, Earth), Lovely Meadows, with Quartzbind Poultice (10392) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Reconciliation Seal (10452, Speechcraft) is in the catalog; its encounter The Marks Beneath the Polish (20237) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **20217 — The Weight of Years:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** When the Blossoms Close (20216, Heal, Water), Enchanted Glades, with Bloomrest Tincture (10389) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Canvas of Air (20252, Performance, Air), Ethereal Glades, with the new item Silkdancer's Fan (10451), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **20216 — When the Blossoms Close:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** The Wayfarer's Perch (20208, Climb, Air), northern Vale, with Rungwright's Loop (10314) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Hundredth Crossing (20245, Inspiration, Air), Mystical Vale, with the new item Milestone Clasp (10450), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **20208 — The Wayfarer's Perch:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** Where the Road Ends (20207, Climb, Earth), western Vale near Bucolic Dale, with Bankwalker's Treads (10313) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Rules of Play (20236, Speechcraft, Core), Dreamy Valley, with the new item Fairplay Marker (10449), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **20207 — Where the Road Ends:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **20206 — The Broken Enclosure:** recorded painting approval and verified local WebP; binary upload pending. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New item, artwork by Babuni.** Fourfold Seasoning (10394, Nurture) is in the catalog; its encounter The Table of Four (20231) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Hearthkeeper's Tinder (10393, Aid) is in the catalog; its encounter A Hearth Against the Cold (20224) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Quartzbind Poultice (10392, Heal) is in the catalog; its encounter The Weight of Years (20217) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Oasiswater Essence (10391, Nurture) is in the catalog; its encounter A Taste of Home (20230) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Courier's Folio (10390, Aid) is in the catalog; its encounter Letters to Distant Homes (20223) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Season Behind Glass (20205, Open Lock, Nature), near Captivating Downs, with Bloomglass Key (10317) as its named item. Added by Claude Code (Claude Opus 5.5).
- **20205 — A Season Behind Glass:** recorded approved glass garden pavilion painting, verified WebP export and pending binary upload. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New item, artwork by Babuni.** Bloomrest Tincture (10389, Heal) is in the catalog; its encounter When the Blossoms Close (20216) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Emberblossom Honey (10388, Nurture) is in the catalog; its encounter A Little More Honey (20229) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** Among the Golden Grasses (20203, Ambush, Nature), Tranquil Wilds, with Fieldcall Whistle (10259) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Stonewright's Plumb (10387, Aid) is in the catalog; its encounter Where the Roads Meet (20222) follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **20203 — Among the Golden Grasses:** recorded approved quail painting without visible footprints or loose feather, verified WebP export and pending binary upload. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** The Thornbound Wings (20215, Heal, Nature), Arcadian Hills, with the new item Featherweave Dressing (10386), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **Content records:** the specifications, ledger, item audit and roadmap now say that the content of 8 December is released in 0.9.0-beta.105. Claude Code (Claude Opus 5.5).

## 2026-12-08 — 0.9.0-beta.105: tutorial (D-092), solution shuffle (D-089), eleven new Ethera's Vale encounters and 29 new items

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; record in `docs/DEPLOYMENT.md`.

- **The solution shuffle shows what the encounter can give.** A level-up shows the skills the avatar can still learn and the essences of its own element, Atranor those essences, and every other encounter its kind of reward (skills, items or rare rewards) and the essences a good roll can add. Server and client share one rule for it (`shared/src/possibleRewards.ts`); what is rolled and won is unchanged. Asked for by Babuni, built by Claude Code (Claude Opus 5.5).
- **Solution shuffle while waiting for the result** (continues D-089). After the used solution, the die or the level-up skill has disappeared into the encounter, random solutions pop up in its middle one after another, each drifting a little to another side before it fades, until the reward or the lost essence leaves. Only an effect: the timers and results are unchanged, and it is skipped with reduced motion. Idea by Babuni, built by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Nameless Letter (20201, Purge, Spirit), Ethereal Glades, with Clearwake Beads (10260) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** The Fragrance of Morning (20228, Nurture, Air) in the Celestial Fields, with the new item Morningbloom Infusion (10385), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **Tutorial tips fade in and out** (D-092), with the same fade as the rest of the game, instead of popping up. Asked for by Babuni, built by Claude Code (Claude Opus 5.5).
- **20201 — The Nameless Letter:** recorded approved Aevis messenger painting, verified WebP export and pending binary upload. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** The Weight of Silk (20200, Purge, Earth) on the Mesmerizing Hillsides, with Stoneweave Powder (10258) as its named item. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** A Place for the Rain (20221, Aid, Water) in the central Vale, with the new item Thatchbinder's Needle (10384), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **20200 — The Weight of Silk:** recorded approved Grimnir painting with engraved mineral scalp, verified WebP export and pending binary upload. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New encounter, painting by Babuni.** The Embersmith's Rest (20214, Heal, Fire) in the southeastern Vale, with the new item Stillfire Compress (10383), also painted by Babuni. Added by Claude Code (Claude Opus 5.5).
- **20215 — The Thornbound Wings:** approved distant Arcadian Hills landscape with no visible birds; recorded verified WebP export and pending binary upload. Documentation only; narrative and gameplay unchanged. ChatGPT (GPT-6.2) and ChatGPT image generation (model version not recorded).

- **New item, artwork by Babuni.** Windstead Harness (10367, Climb) is now the named item of Mesmerizing Hillsides (20088), in place of Climbing Gear, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Petalstep Staff (10366, Climb) is now the named item of Dreamy Valley (20080), in place of Faewoven Ladder, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Boughcatcher (10365, Climb) is now the named item of Arcane Meadows (20071), in place of Seeker's Grapnel, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **Pillar Wedge (10363):** Babuni's newer version of the picture replaces the first one. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Bloomwoven Sling (10364, Climb) is now the named item of Fey Greens (20068), in place of Faewoven Ladder, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **The Silent Bell (20204):** Babuni's corrected painting replaces the first one. Added by Claude Code (Claude Opus 5.5).

- **Encounter production (2026-12-08):** approved 20206 The Broken Enclosure and dedicated item 10261 Flockwarden's Crook; all 120 geographic encounter concepts and 25 retrospective item designs creatively complete. Closed Round 3 and recorded final quality/integration handoff. Documentation only; no source activation, artwork, runtime tests or deployment. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Pillar Wedge (10363, Climb) is now the named item of Seraphic Plains (20005), in place of Seeker's Grapnel, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **New encounter, painting by Babuni.** Between the Antlers (20202, Ambush, Nature) in the Bucolic Dale, with Meadowveil Balm (10257) as its named item. It keeps the engine's Hunt subtype, like Wild Bloodfang. Added by Claude Code (Claude Opus 5.5).
- **Seven new items in the catalog, artwork by Babuni.** Meadowveil Balm (10257), Stoneweave Powder (10258), Fieldcall Whistle (10259), Clearwake Beads (10260), Bankwalker's Treads (10313), Rungwright's Loop (10314) and Bloomglass Key (10317). Their encounters follow later. Added by Claude Code (Claude Opus 5.5).
- **Four new encounters, paintings by Babuni.** In Ethera's Vale, drawn at random, each with its own new item: The Silver Cocoon (20199, Purge, Silverbane Shears 10256), The Silent Bell (20204, Open Lock, Bellkeeper's Crescent 10316), The Hanging Hollow (20209, Climb, Hollowgrip Gauntlets 10315) and The Sleeping Waterwheel (20266, Open Lock, Millkeeper's Key 10312). Added by Claude Code (Claude Opus 5.5).
- **Three new items, artwork by Babuni.** Meadowlock Pick (10360, Open Lock) is now the named item of Lovely Meadows (20001), Runewake Disc (10361, Open Lock) of Enchanted Glades (20002) and Stonegrip Gloves (10362, Climb) of Mystic Grass (20004). Sage Key, Arboreal Cipher Ring and Climbing Gear stay in the game. Added by Claude Code (Claude Opus 5.5).
- **Social content (2026-12-08):** recorded approved 20255 The Weight of Nothing and dedicated item 10460 Player's Sash; Social creative allocation complete at 27/27 working coverage. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20248 The Art of Possibility and dedicated item 10459 Inventor's Links. Inspiration creative allocation complete; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20231 The Table of Four and dedicated item 10394 Fourfold Seasoning; Aid creative allocation complete at 27/27 working coverage. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20224 A Hearth Against the Cold and dedicated item 10393 Hearthkeeper's Tinder. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Trick content (2026-12-08):** recorded approved 20267 A Sky Held Still and dedicated item 10318 Celestial Spindle, existing Open Lock skills and artwork direction. All allocated Trick creative assignments complete (working 27/27, conditional on legacy reconciliation). Documentation only; no data, art, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20217 The Weight of Years and dedicated item 10392 Quartzbind Poultice. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10509 Glyphweaver's Folio for 20074 Mysterious Cube; all 25 retrospective designs creatively approved, documentation only for this item, artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20239 A Place in the Story and dedicated item 10458 Legacy Inscription, existing Speechcraft skill and artwork direction. Speechcraft creative coverage complete. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10491 Thunderstones for 20250 Rhythm in Stone; all four Social retrospective designs approved, documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20230 A Taste of Home and dedicated item 10391 Oasiswater Essence; Aid Round 3 Batch B creative assignments complete. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Combat content (2026-12-08):** recorded approved 20201 The Nameless Letter and dedicated item 10260 Clearwake Beads; existing Purge skills reused. Final Purge assignment complete; specification only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20254 The Water's Melody and dedicated item 10457 Ripplechime Bowl, existing Performance skills and artwork direction. Social Batch B complete. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20223 Letters to Distant Homes and dedicated item 10390 Courier's Folio. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10490 Cloudshaper Prism for 20244 Beyond the Familiar; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).


- **Encounter production (2026-12-08):** opened final Round 3 Batch C; Batch B open at 7/10. Documentation only; no data or deployment. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10489 Remembrance Vessel for 20243 The Empty Place; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10488 Wayfarer's Almanac for 20235 A Promise in Passing; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10427 Fellowship Loaf for 20225 Bread Beneath the Open Sky; all four Aid retrospective designs approved, documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Combat content (2026-12-08):** recorded approved 20203 Among the Golden Grasses and dedicated item 10259 Fieldcall Whistle; existing Ambush skills reused via legacy 29/30 types pending reconciliation. Combat Batch B writing complete. Specification only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Combat content (2026-12-08):** recorded approved 20200 The Weight of Silk and dedicated item 10258 Stoneweave Powder; existing Purge skills reused. Specification only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20238 The Keeper of the Crossing and 20247 The Garden Yet to Grow, with dedicated primary items 10455 Accordweaver's Cord and 10456 Dreamseed Pendant and existing skill categories. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Trade content (2026-12-08):** recorded approved 20264 Salt for the Road and dedicated item 10574 Salt of Evergrove, existing Haggling and artwork handoff. Six of six Trade encounter concepts and individual item designs approved; artwork and integration remain separate. ChatGPT (GPT-6.2); documentation only, no runtime tests or deployment.

- **Encounter items (2026-12-08):** recorded approved 10426 Galehold Anchor for 20220 Against the Wind; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10425 Tideweave Compress for 20212 The Fading Current; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Trick content (2026-12-08):** recorded approved 20205 A Season Behind Glass and dedicated item 10317 Bloomglass Key, existing Open Lock skills and artwork direction. Documentation only; no data, art, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10424 Reedmender Balm for 20211 A Fox Among the Reeds; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20216 When the Blossoms Close and dedicated item 10389 Bloomrest Tincture. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10367 Windstead Harness for 20088 Mesmerizing Hillsides; all eight Trick retrospective designs approved, documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10366 Petalstep Staff for 20080 Dreamy Valley; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).


- **Encounter production (2026-12-08):** verified all eleven Round 3 Batch A creative approvals and opened Batch B for its ten reserved encounters; Batch C remains held. ChatGPT (GPT-6.2); documentation only, no game data or deployment.

- **Combat content:** approved 20202 Between the Antlers and dedicated item 10257 Meadowveil Balm; existing Ambush-compatible skills reused via legacy 29/30 types pending reconciliation. Combat Batch A writing complete. Specification and artwork handoff only. ChatGPT (GPT-6.2); no runtime tests or deployment.

- **Encounter items (2026-12-08):** recorded approved 10365 Boughcatcher for 20071 Arcane Meadows; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20253 The Song Between the Stones and dedicated primary item 10454 Embervoice Horn, existing Performance skill category and artwork direction. Social Round 3 Batch A creative assignments complete. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20229 A Little More Honey and dedicated item 10388 Emberblossom Honey; Aid Round 3 Batch A creative assignments complete. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10364 Bloomwoven Sling for 20068 Fey Greens; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Encounter items (2026-12-08):** recorded approved 10363 Pillar Wedge for 20005 Seraphic Plains; documentation only, artwork and integration pending. ChatGPT (GPT-6.2).

- **Combat content:** approved 20199 The Silver Cocoon and dedicated item 10256 Silverbane Shears; existing Purge skills reused. Specification and artwork handoff only. ChatGPT (GPT-6.2); no runtime tests or deployment.

- **Social content (2026-12-08):** recorded approved 20246 A Feast Beneath the Rain and dedicated primary item 10453 Hearthlight Garland, existing Inspiration skill category and artwork direction. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20222 Where the Roads Meet and dedicated item 10387 Stonewright's Plumb. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Trick content (2026-12-08):** recorded approved 20204 The Silent Bell and dedicated item 10316 Bellkeeper's Crescent, existing Open Lock skills and artwork direction. Documentation only; no data, art, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Trade content (2026-12-08):** recorded approved 20263 A Little Piece of Sky and dedicated item 10573 Dawnvein Quartz, existing Haggling and artwork handoff. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20237 The Marks Beneath the Polish and dedicated primary item 10452 Reconciliation Seal, existing Speechcraft skill category and artwork direction. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20215 The Thornbound Wings and dedicated item 10386 Featherweave Dressing. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Millkeeper's Key (10312, Open Lock) is in the catalog; its encounter 20266 The Sleeping Waterwheel follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **Trick item correction (2026-12-08):** recorded approved 10362 Stonegrip Gloves for 20004 Mystic Grass, preserving Climbing Gear and other associations. Updated retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Emberdraw Tongs (10255, Purge) is now the named item of The Unquenched Iron (20197), in place of Chillshard Gauntlet, which stays in the game. Added by Claude Code (Claude Opus 5.5).

- **Final encounter production (2026-12-08):** closed Round 2 creative gate, opened Round 3 Batch A, recorded final 11/10/9 batches, reconciled encounter and candidate item reservations, and documented final quality/integration phase. ChatGPT (GPT-6.2); documentation only, no game data or deployment.

- **Trick item correction (2026-12-08):** recorded approved 10361 Runewake Disc for 20002 Enchanted Glades, preserving Arboreal Cipher Ring and other associations. Updated retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Trick content (2026-12-08):** recorded approved 20209 The Hanging Hollow and dedicated Hollowgrip Gauntlets, candidate 10315 held for Management confirmation; existing Climb skills. Documentation only; no data, art, runtime tests or deployment. ChatGPT (GPT-6.2).

- **New encounter, painting by Babuni.** The Unraveling Ward (20198, Combat/Purge, Arcana) near Captivating Downs, with Wardbreaker Chisel as its named item; it is drawn at random in Ethera's Vale. Added by Claude Code (Claude Opus 5.5).
- **New item, artwork by Babuni.** Dawnwick Snuffer (10254, Purge) is now the named item of The Borrowed Shadow (20196), in place of Heartstone Torch, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **Tips and tutorial (D-092).** Small pop-up tips lead a player from the welcome to the first encounter, which gets a transparent overlay with labels; later ones explain the first result, lost essence, Atranor, level-up, gems and the recovery file. Each shows once, closes with one tap and has the "Tips and tutorial" check mark; the settings have "Show the tutorial again". No tips in a party or over an unlock card. A new avatar already has a fitting specialization and two equipped items after its skill choice; the first own choice of specialization stays free. All texts are in `client/src/ui/tutorial/tutorialTexts.ts`. Implemented by Claude Code (Claude Opus 5.5); covered by `tutorialState.test.ts` and `newAvatarReady.test.ts`, and played locally on desktop and phone size. Not released.
- **New item, artwork by Babuni.** Hushfork (10253, Purge) is now the named item of The Echoing Pillar (20195), in place of Stormqueller Amulet, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **Trick item correction (2026-12-08):** recorded approved 10360 Meadowlock Pick for 20001 Lovely Meadows, preserving Sage Key and its original association. Reallocated earlier candidates 10313/10314 to avoid concurrent 20207/20208 holds. Updated retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Trick content (2026-12-08):** recorded approved 20208 The Wayfarer's Perch and dedicated Rungwright's Loop, candidate 10314 held for Management confirmation; existing Climb skills. Documentation only; no data, art, runtime tests or deployment. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Stillwater Comb (10252, Purge) is now the named item of The Upward Stream (20194), in place of Verdani Whip, which stays in the game. Added by Claude Code (Claude Opus 5.5).
- **Trick content (2026-12-08):** recorded approved 20207 Where the Road Ends and dedicated Bankwalker's Treads, candidate 10313 held for Management confirmation; existing Climb skills. Documentation only; no data, art, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Combat item correction (2026-12-08):** recorded approved 10255 Emberdraw Tongs for 20197 The Unquenched Iron, preserving Chillshard Gauntlet and all other associations. Updated retrospective tracker and ledger; six Combat item designs now approved. Documentation only; artwork and integration pending for this item. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20228 The Fragrance of Morning and dedicated item 10385 Morningbloom Infusion; Aid Round 2 creative assignments complete. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **New item, artwork by Babuni.** Horncatcher (10251, Combat) is now the named item of Menacing Goldhorn (20034). As approved, Combat takes the main slots B and C and Ambush A and D; the four categories stay the same. Added by Claude Code (Claude Opus 5.5).
- **Social content (2026-12-08):** recorded approved 20252 A Canvas of Air and dedicated primary item 10451 Silkdancer's Fan, existing Performance skill category and artwork direction. Social Round 2 creative assignments complete. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20221 A Place for the Rain and dedicated item 10384 Thatchbinder's Needle. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Combat item correction (2026-12-08):** recorded approved 10254 Dawnwick Snuffer for 20196 The Borrowed Shadow, preserving Heartstone Torch and all other associations. Updated retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Social content (2026-12-08):** recorded approved 20245 The Hundredth Crossing and dedicated primary item 10450 Milestone Clasp, existing Inspiration skill category and artwork direction. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Combat item correction (2026-12-08):** recorded approved 10253 Hushfork for 20195 The Echoing Pillar, preserving Stormqueller Amulet and all other associations. Updated retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **New items, artwork by Babuni.** Thicket Rattle (10250, Ambush) is now the named item of Wild Bloodfang (20033). Wardbreaker Chisel (10249, Purge) is in the catalog; its encounter 20198 follows with its painting. Added by Claude Code (Claude Opus 5.5).
- **Combat item correction (2026-12-08):** recorded approved 10252 Stillwater Comb for 20194 The Upward Stream, preserving Verdani Whip and all other associations. Updated retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

## 2026-12-08 — 0.9.0-beta.104: level-up like a used solution (D-089), 24 revised Ethera's Vale stories, server fixes

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; full `npm run release:check` passed (client 69, server 175). Record in `docs/DEPLOYMENT.md`.

- **Ethera’s Vale (2026-12-08)** — Revised the English stories for 24 existing encounters. Updated three additional story specifications pending assets and integration. ChatGPT and Codex contributed the writing and checks (exact models unrecorded).

- **Combat item correction (2026-12-08):** recorded approved 10251 Horncatcher for 20034 Menacing Goldhorn, proposed slot alignment and retrospective tracker/ledger updates. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **The game survives a database restart.** A lost PostgreSQL connection, idle or in the middle of a transaction, is logged and replaced instead of ending the API; system updates had restarted it this way. Implemented by Claude Code (Claude Opus 5.5), covered by `databaseConnectionLoss.test.ts` and tried on the local backend with a database restart.
- **Avatar creation checked on the server.** A new avatar needs a real race and role and a portrait that fits them; a fallen avatar returning as the same soul keeps its look. The limit of three living avatars also holds for requests at the same time. Selecting an avatar that does not exist answers 404. Existing avatars stay as they are. Approved by Babuni; implemented by Claude Code (Claude Opus 5.5), covered by `avatarCreation.test.ts`, one avatar created in the local game.
- **Level-up like a used solution (D-089).** The picked skill rolls, rises with its number, flies into the level-up picture and comes out again together with the essences when the timer ends, with the same movement and timing as a used solution. It no longer lies there locked. Direction: Babuni; implemented by Claude Code (Claude Opus 5.5), checked in the local browser on desktop and phone sizes and with a reload in between.
- **Combat item correction (2026-12-08):** recorded approved 10250 Thicket Rattle for 20033 Wild Bloodfang and updated the retrospective tracker and ledger. Documentation only; artwork and integration pending. ChatGPT (GPT-6.2).

- **Trick content (2026-12-08):** recorded 20266 The Sleeping Waterwheel and dedicated item 10312 Millkeeper's Key, existing Open Lock category and artwork direction. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Learn content (2026-12-08):** recorded approved 20011 Magic Source vortex narrative reconciliation and Vortex Lens item design; handed candidate ID 10508 to Chat 07 for final allocation in the retrospective tracker. No game data, artwork, mechanics or deployment changes. ChatGPT (GPT-6.2).

- **Trade item correction (2026-12-08):** recorded approved 10572 Lanterncut Amber for 20012 Hidden Market in the retrospective specification and tracker. Existing encounter, map, painting and Haggling unchanged; icon and developer integration pending. ChatGPT (GPT-6.2); documentation only, no runtime tests or deployment.

- **Social content (2026-12-08):** recorded approved 20236 The Rules of Play and dedicated primary item 10449 Fairplay Marker, existing Speechcraft skill category and artwork direction. Documentation only; no catalog, assets, runtime tests or deployment. ChatGPT (GPT-6.2).

- **Aid content (2026-12-08):** recorded approved 20214 The Embersmith's Rest and new individual primary item 10383 Stillfire Compress, existing Heal skills and artwork direction. Updated production records; no game data, assets, mechanics, runtime tests or deployment changes. ChatGPT (GPT-6.2).


- **Encounter item corrections (2026-12-08):** recorded Babuni's approval of the 25 retrospective assignments and authorization of the eight category corrections in the [audit](docs/ENCOUNTER_ITEM_AUDIT.md); added the dedicated Chat 07 tracker. No item designs, game data, assets, runtime tests or deployment changed. ChatGPT (GPT-6.2).
- **Learn content (2026-12-08):** reconciled approved 20258 The Patient Flame from its branch and recorded 20259 Between the Winds, with original primary items 10506 Ember Gauge and 10507 Currentweaver Kite and existing Learn skill category. Updated production records; no game data, assets, mechanics or deployment changes. ChatGPT (GPT-6.2).

- **Combat content (2026-12-08):** recorded approved 20198 The Unraveling Ward and new primary item 10249 Wardbreaker Chisel, existing Purge skill category and artwork specifications. ID 10248 held due to existing shield artwork. Combat Round 2 writing complete; no game data, assets, mechanics or deployment changes. ChatGPT (GPT-6.2).

- Audited all 234 encounter records (232 geographic) and 267 solution records; documented all named item references, proposed 25 Vale item corrections and recorded slot/fallback review needs in [ENCOUNTER_ITEM_AUDIT](docs/ENCOUNTER_ITEM_AUDIT.md). ChatGPT (GPT-6.2); documentation only, no runtime tests or deployment.

## 2026-12-08 — Individual encounter item policy (documentation only)

- Recorded the approved requirement for one newly designed named primary item per new geographic encounter, with existing skills reused; normal category matching remains unchanged.
- Applied the rule to unfinished Batch C and later rounds; tracked retrospective review of existing content without altering records or inventories.
- Documentation synchronization by ChatGPT (GPT-6.2); no runtime tests or deployment.

## 2026-12-07 — 0.9.0-beta.103: Legendborn frame (D-091)

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; full `npm run release:check` passed (client 69, server 173). Record in `docs/DEPLOYMENT.md`.

- **Legendborn frame (D-091).** Artwork by Babuni; frame 112, rewarded for an awarded Legendborn place. All eleven achievement frames are in.

## 2026-12-07 — 0.9.0-beta.102: achievement frames (D-091)

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; full `npm run release:check` passed (client 69, server 173). Record in `docs/DEPLOYMENT.md`.

- **Achievement frames, server (D-091).** An achievement's highest rank (Homecoming: rank III) gives the account its frame for good. The check runs after every rank-up and at server start, which also covers ranks already reached; Adventurer counts with today's thresholds, Legendborn only as an awarded place. Frames 102 to 111 with Babuni's artwork; Legendborn's frame follows. Creating an avatar with an owned frame is free. On existing avatars the first equip of each frame is free once, then 42 gems. The server refuses an edit that would cost more than the player saw. Direction and artwork: Babuni; implemented by Claude Code (Claude Opus 5.5), covered by `achievementFrames.test.ts`.
- **"New Frame Unlocked" (D-091).** Each new achievement frame gets its own screen in the main menu, with the avatar played last inside the frame, "Equip — free" and Continue. It comes back until it is answered, and follows waiting expansion cards one after another. The frame overview lists owned achievement frames with their current price; the others stay hidden. Direction: Babuni; implemented by Claude Code (Claude Opus 5.5), checked in the local browser on desktop and phone sizes.
- **Dice:** new description for Urbronze.

## 2026-12-07 — 0.9.0-beta.101: new dice artwork, founder package display and sale (D-088)

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; full `npm run release:check` passed (client 69, server 172). The founder sale started right after the release (`FOUNDER_SALE=on` in production since 2026-12-07, 21:07 UTC), on Babuni's go-ahead. Record in `docs/DEPLOYMENT.md`.

- **New dice artwork by Babuni.** Frostchalk, Urbronze, Ashmaw, Grimroot, Wellwater, Cloudbone and the founder die Confluence have new or revised pictures, now one matching set.
- **Founder package display (D-088).** After buying the Founder Package, the player sees a large thank you from Babuni with the founder frame and die, which stays until closed; other purchases keep their notice. If the package is granted while the Expansions menu is open, the lands below show as owned at once. Lands that are not open yet show their owner only "Coming soon", without a gem price. The profile hides the "Add" dice tile once every die sold in the shop is owned. Direction: Babuni; implemented by Claude Code (Claude Opus 5.5), checked in the local browser and with the client type check.

## 2026-12-07 — 0.9.0-beta.100: encounter rhythm (D-089), frame overview (D-091), Alpha Player (D-090), founder package switched off (D-088)

Player-facing patch note in `PatchNotesOverlay.tsx`. Released on Babuni's go-ahead; full `npm run release:check` passed (client 69, server 172) after a random failure in `roomService.test.ts` was fixed: a lucky dice roll could leave a level-up waiting. Record in `docs/DEPLOYMENT.md`.

- **Achievements "?" (D-090).** The help beside the Achievements title now says that ranks increase the gems of the Hearth Blessing and that the blessing has to be claimed. Corrected by Babuni; text by Claude Code (Claude Opus 5.5).
- **Alpha Player (D-090).** Each new rank in another achievement adds one Alpha Player point, once per account and rank (new table `alpha_player_rank_credits`). Legendborn now needs one of the 100 places: the awarded rank counts for the panel, titles, announcements and daily gems, never the points alone. Rank, point and place are saved in one transaction (`achievementAwards.ts`), so parallel events lose nothing, and a missing global row no longer blocks every place. Reading achievements awards nothing any more. With the hundredth Legendborn the achievement closes: an earned rank shows as completed with a full bar, accounts without a rank no longer see it. Short texts by Babuni's direction: the card's "?" says only how Alpha Player progresses, a new "?" beside the Achievements title says that ranks reward gems, and no amounts, rank lists or places left are shown (`legendbornPlacesLeft` is gone from the API). Thresholds, titles and gems unchanged. `server/scripts/alpha-player-records.ts` reports the records (read-only); its `correct` and `credit` steps for existing accounts are started by hand, and rank-ups from the credit are announced in the Scribes. Bots count like players. Direction: Babuni; brief: ChatGPT (GPT-6.2); implementation: Claude Code (Claude Opus 5.5). Verified with `alphaPlayerAwards.test.ts` (own database schema: parallel events, the race for the last place, closure, the script run twice), the other achievement tests, `playerChanges.test.ts`, both type checks, and headless Chromium at desktop and phone size, the closed card with a mocked answer. No live record read or changed.
- **Encounter rhythm finished (D-089), with older bugs in the same sequence fixed.** A second press on the die or solution just after it was used no longer starts it again; a choice that does not reach the server can be made again. A full solution set that was never sent (a reload in between) left the player stuck; it now resolves by itself. If continuing fails after the last item, the Continue arrow appears and tries again. In a party, a player who collected before the others had chosen blocked everyone; their Continue now follows as soon as the room takes it. A tab hidden while the next encounter appears no longer adds a wait after the line has ended. The wait after Continue has not grown: the old version holds the same two bounces of the arrow (compared in the code, not measured). Direction: Babuni and the manager session; implementation: Claude Code (Claude Opus 5.5). Verified with `roomContinue.test.ts`, `frameTimer.test.ts` and `encounterFrameGeometry.test.ts`, the client type check, and headless Chromium with local test players: failed requests, a reload, sets, reduced motion and a simulated hidden tab at phone size, travel, Atranor and a party of two.
- **An existing avatar keeps what the server has stored (D-091).** Saving or selecting it no longer changes its name, race, role, portrait, frame or creation date. Only Edit avatar changes name, portrait and frame, so a second device with an old copy no longer undoes a paid edit. Direction: Babuni's D-091 and the manager session; implementation: Claude Code (Claude Opus 5.5). Verified with `avatarEditService.test.ts`, `founderSale.test.ts`, `avatarDeathService.test.ts`, the other server test files that save avatars (26 files in all) and both type checks.
- **Frame names and same soul (D-091).** All 100 frames have their approved names (`docs/data/frame_names.csv`), shown in the frame overview. Race corrected: frame 64 is for Verdani; 58, 61, 62 and 69 are for Grimnir. A fallen avatar that returns as the same soul keeps its frame, whatever the frame rules say: `POST /avatar` takes `sameSoulOf`, and the server accepts it only for the player's own deceased avatar with the same frame, portrait, race and role, once per fallen avatar (`returnedAs`). Direction: Babuni; implementation: Claude Code (Claude Opus 5.5). Verified with `avatarDeathService.test.ts`, `avatarEditService.test.ts`, `founderSale.test.ts`, `gameData.test.ts`, both type checks, and headless Chromium: the overview at desktop and phone size with a founder test account, and one "Same Soul" return at desktop size.
- **Frame overview (D-091, stage 3).** "Change" beside the frame in Create avatar and Edit avatar opens a scrollable overview of every frame the avatar may use, each with its current portrait inside; it replaces the arrows. Choosing one closes the overview and only previews it. Edit avatar shows each frame's gems. `frameRace` and `frameRole` now count, in the shared rule (`mayUseFrame`) and on the server, for creating and editing; an avatar keeps the frame it already has. A new avatar whose race or role changes gets another frame only when its frame no longer fits; random choices and the bots follow the rule too. Optional `frameName` in the data, shown when present. Prices unchanged. Direction: Babuni; implementation: Claude Code (Claude Opus 5.5). Verified with `avatarEditService.test.ts`, `founderSale.test.ts`, both type checks and headless Chromium at desktop and phone size.
- **Adventurer balance:** doubled the cumulative encounter requirements to 200 / 400 / 800 / 1,600; updated threshold regression assertions. Titles, gem bonus per rank and existing rank reconciliation are unchanged.
- **Dice artwork:** Babuni's new Frostchalk (the default die) replaces the old picture, and Babuni's founder die replaces the placeholder (D-088).
- **Two timers per encounter (D-089).** The golden line runs around the whole picture: it opens at the region plate and shrinks down both sides to the bottom centre. Timer 1 runs from the click that leaves a result until the next solutions can be used, timer 2 from using a solution until the result can be clicked. Rewards and losses leave later and land when they can be clicked. Cause of the extra line: for one frame the old result was shown on the next encounter and started a timer there. Direction: Babuni; implementation: Claude Code (Claude Opus 5.5). Verified with `frameTimer.test.ts`, `encounterFrameGeometry.test.ts`, `roomContinue.test.ts`, `npx tsc -b` and 30 encounters in headless Chromium at desktop size; phone size, party, reduced motion and hidden tab not checked yet.
- **Founder package (D-088), switched off.** With `FOUNDER_SALE=on` the Expansions menu starts with the Founder Package (€19.99, 100 copies; neither the shop nor the API shows a number); once it is sold out, with the Complete Package (€14.99). Without the switch there is no entry and the server refuses new checkouts for both; a paid checkout is always granted. The package gives every expansion now and later, all dice, the founder die and the founder frame. One per account; a started checkout holds its copy for about half an hour. New endpoint `GET /player/package-offer`. Frame and die are Babuni's art; both names are working names. Direction: Babuni; implementation: Claude Code (Claude Opus 5.5). Verified with `founderSale.test.ts` (fake Stripe), the commerce, avatar edit and atomic write tests, both type checks, a Stripe test-mode session that was opened and expired without a payment, and headless Chromium at desktop and phone size.
- **`frameType` decides who may use a frame:** 1 everyone, 2 founders, 1002 (frame 31) everyone, any other number nobody. Creation, Edit avatar, random frames, the bots and the server share `shared/src/avatarFrames.ts`. The founder frame is frame 101. The server now also refuses a new avatar picture name that is not a plain file name, and a frame without data.
- **Bundles (D-088):** the server sells `bundle_complete` as "Complete Package" at the new €14.99 Stripe price. A new checkout for the All Expansions Bundle is refused (404 `UNKNOWN_SKU`); earlier buyers keep everything, and a checkout already started is still granted. The Stripe test catalog script matches. Covered by `catalog.test.ts` and `stripeFulfillment.test.ts`. Claude Code (Claude Opus 5.5).

## 2026-12-07 — 0.9.0-beta.99: solution swap (D-087), specialization fix (D-056), world map refinement (D-076), Grimnir encounters in Celesterra

Player-facing patch note in `PatchNotesOverlay.tsx`. Released 2026-12-07, 16:54 UTC on Babuni's go-ahead; full `npm run release:check` passed (client 61, server 156). Record in `docs/DEPLOYMENT.md`.

- **Documentation:** decision D-088 (founder package and complete package, not built yet) and the roadmap for it.
- **Encounters moved to Celesterra:** Weakened Grimnir (20015), Stonefist Ironwill (20018), Venerable Grimnir (20056) and Grimnir Rebels (20128) belong to Celesterra (1009) instead of the Fyrskar Mountains (1010), with new map points. Babuni's decision: the Fyrskar Mountains are the Rokur homeland. Celesterra now has 12 encounters, Fyrskar 3. Claude Code (Claude Opus 5.5).
- **Swap the solution in a slot (D-087).** A slot suggests its named solution, then an equipped item, then the avatar's remembered choice, then a random one that stays the same for the encounter (before: the lowest ID). A small symbol at the top left of the icon, or a right click, opens the Skillbook or Inventory with only the possible replacements; the named solution can be swapped out and back. A swap never rerolls, changes only its own slot and is refused once the slot is used. New endpoint `POST /room/swap-solution`; the choice is saved as `inventory.rememberedSolutions`. Locked picks of a set are now replayed exactly. Direction: Babuni; implementation: Claude Code (Claude Opus 5.5). Verified with `solutionSwap.test.ts`, `solutionSwapRoom.test.ts`, the related solution and equipment tests, both type checks, and played through in headless Chromium at desktop and phone size.
- **Fix (D-082):** a spent Ambush slot refills across Hunt and Stealth.
- **Fix: the specialization's +1 (D-056) now counts in the result.** In rooms, which is how the game is played, the final roll left it out since 2026-11-23, although the rolls shown for a set included it. Found and fixed by Claude Code (Claude Opus 5.5) while building D-087; covered by `specializationRoom.test.ts`, which failed before the fix.
- **Documentation:** decision D-087 and the developer brief for swapping the solution in a slot (not built yet); finished D-081 roadmap items ticked.
- **World map (D-076):** Sunstone Oasis lies inside the Desert of Ohgar, at its south end. Rotwood, Stormrift and Deepstone Hollow are small regions of their own instead of sites. They are not travel targets: on the travel map they are red like every closed land, they don't light up, and a tap does nothing (`travelTargetFor` returns null for a land without an expansion, where it used to lead into Ethera's Vale). `worldMap.test.ts` now also checks that no lands overlap. Direction: Babuni; outlines and implementation: Claude Code (Claude Opus 5.5). Verified with the map test and `npx tsc -b` in `client`; Babuni approved the shapes.

## 2026-12-04 — 0.9.0-beta.98: permanent skills and progression (D-081), Ambush (D-082), free equipment changes (D-085), racial skill categories

Released on Babuni's go-ahead after the local play-test; the conversion of existing avatars and the Stealth-to-Ambush specialization move run at server start in the same step. Database download taken beforehand (2026-12-04 20:11). Full `npm run release:check` passed before the release (data, typecheck, client 61/61, server 145/145 test files). Version 0.9.0-beta.98 and patch note in `PatchNotesOverlay.tsx`. **Released** 2026-12-04 at 22:27 UTC (backend `d2a3cdda`, frontend `20261204-222712`; see `docs/DEPLOYMENT.md`).

- **Direction:** Babuni, in `docs/DEVELOPER_BRIEF_PERMANENT_SKILLS.md`, D-081 and D-082, with play-test feedback relayed by the manager session. Implemented by Claude Code (Claude Opus 5.5) unless marked ChatGPT (GPT-6.2).
- **XP:** unchanged up to level 10, then 3,577 × (level − 9) per level (`AvatarProgression.ts`). No level cap.
- **Permanent skills:** each avatar has 12 racial and 4 role skills to learn (`shared/src/permanentSkills.ts`, `server/src/services/permanentSkillService.ts`). A learned skill (`permanent: true`) stays in the skillbook at 0 charges, shown greyed; its charges are the level and return at 03:00 Stockholm time, lazily on read and idempotently under the row lock, never lowering a skill (max(current, level)). Neutral skills are unchanged. Learned skills count for the specialization roster even when spent.
- **Creation:** no random skills (still 5 random items and the essences). "Choose 3 skills", any 3 of the 16, before specialization and equipment; `POST /avatar/:avatarId/skills` validates and grants them. A room refuses an avatar whose choice is pending (409 `SKILLS_NOT_CHOSEN`).
- **Selection screen** (creation, reset, level-up): icons at the game's solution size in the skillbook's style, grouped by family, rows centred, a marked skill ringed; one live heading in a bottom bar between Back and Accept counting down to "Ready"; no "racial"/"role" wording; the skillbook's tooltip body and width (`SOLUTION_TOOLTIP_WIDTH_PX`, 220), also for avatar creation's race and role tooltips.
- **Level-up:** the choice is any skill that can still be learned (families with none left hidden), in the same grid, then rolled as before. Every learned skill gets the new level's charges added to what it has left, uncapped (level 2 → 3 with 2 left: 5); the new skill starts at the new level's charges; a repeated commit changes nothing. The roll brings floor(total / 5) essences (0–4) of the race's element. A level-up drawn before the avatar's skills changed is drawn again, also in a reused room (`levelUpChoicesStale`, `redrawStaleLevelUpChoices`).
- **Improvised Weapon (10062)** stays a Combat item in the data (the change to a skill is undone, Babuni 2026-12-04). It is one of the Warrior's four role choices; once chosen it lives in the items as a permanent item (`PERMANENT_ITEM_IDS` in `shared/src/permanentSkills.ts`): it fills Combat item slots, has charges equal to the level with the 03:00 restoration and level-up growth, stays at 0, is never lost to Misery or 7–8 item losses, and is covered by the admin restore. A start-up step (`movePermanentItemsForAllAvatars`, idempotent) moves one learned into the skillbook to the items. Tests: `permanentItem.test.ts`.
- **Existing avatars kept:** a start-up conversion (`convertAvatarsToPermanentSkills`, idempotent, one transaction per avatar, a failure stops the start) removes only racial and role skills and the old random Improvised Weapon item (choosable again in the reset); level, XP, other items, essences and looks stay. Each gets one free reset: "Choose N skills", N = min(16, level + 2); at level 14 and up all 16 are marked. Bots take N random skills and keep their fixed levels.
- **Specializations:** Performance (41) is a specialization. **Ambush (D-082):** Hunt (29/30) and Stealth (35/36) are one category; `shared/src/solutionCategory.ts` is used by slot matching, slot faces and preview, the specialization bonus, held types and free changes; labels "Ambush Skill/Item"; one Ambush specialization (29); stored Stealth specializations convert at start-up for free (`convertStealthSpecializationsToAmbush`). Type numbers in the data and in inventories are unchanged.
- **Racial skill categories (ChatGPT, GPT-6.2):** Aevis: Gale Seeker (10170) keeps Ambush with a tracking-and-concealment description, Echoes of the Azure (10044) Inspiration → Performance, Whispered Veil (10176) Stealth → Inspiration. Grimnir: Lustrous Gaze (10174) renamed Stoneveil Pursuit (Ambush), Shadowstone Blend (10181) renamed Resonant Touch, Stealth → Performance. All four races now have one skill in each of the twelve categories (48/48). IDs, icons and base uses unchanged.
- **Avatar overview:** the specialization button says only "Change" (or "Choose"); free changes and gem cost stay in the picker. Its text is never smaller than the skillbook tooltip as it appears in the game: the stage's fit scale is a CSS variable (`--morkahja-stage-scale`, 1 inside the stage and on a phone), and `SKILLBOOK_TOOLTIP_TEXT_SIZE`/`SKILLBOOK_TOOLTIP_WIDTH` (`client/src/ui/common/tooltipSize.ts`) scale `GAME_TOOLTIP_FONT_SIZE` and the 220 px width by it. Measured on a test player: 17.04 px at 1440×900, 20.45 px at 1920×1080, 10.92 px at 390×844, the same in the skillbook and the card. The "Free slot" tag and the Equipment heading use it too.
- **"?" help tips** (everywhere) have the skillbook tooltip's frame, width and text size, and stay inside the avatar card's frame (`data-help-tip-bounds`) or the window: shifted sideways and shown below the "?" when there is no room above.
- **Fix:** in the skillbook, inventory and the equipment choice, moving straight from one icon to the next no longer brings the old tooltip back for a second fade (`shownTooltip.ts`).
- **Admin:** `POST /game-data/admin/avatars/:playerId/:avatarId/restore-skills` and `POST /game-data/admin/avatars/restore-skills` restore learned skill charges by hand (`docs/ARCHITECTURE.md`).
- **Equipment changes (D-085, replacing D-057's "only an empty slot"):** equipment can be changed freely, at any time, in the avatar overview and in the game, solo and in a party. During an adventure the change waits for the next encounter (`pendingEquipped`, made active where the next encounter is committed); the current encounter keeps the active equipment. A full slot can be tapped to change it; the waiting item shows half over the slot's corner, without a label (the "?" tip explains it), and can be changed again or taken back. D-056's swap rule is back: the item arriving gets one charge, the item leaving loses one when the change activates (on its last charge it disappears; a permanent item stays at 0), so swapping back and forth gains nothing and a change taken back costs nothing. A permanent item stays equipped at 0. `POST /avatar/:avatarId/equipment` accepts `solutionId: null` to take a waiting change back. Tests: `equipment.test.ts`, `equipmentRoom.test.ts` (solo and party), client `equipmentSlots.test.ts`.
- **Verification:** `npm run release:check` passed at each step, last at `34f48b43` (client 61/61, server 139/139 test files); `npx tsc -b` in client. Browser runs on a local test player (Playwright), desktop and phone screenshots. Source-data checks for the category changes in ChatGPT. Details in `docs/DEVLOG.md`.

## 2026-12-04 — Ripplesong Dance artwork

- **Babuni's direction:** the new painting of a Verdani dancing on water for Ripplesong Dance (10198), the Verdani Performance skill.
- **Artwork:** `client/public/game/solutionimages/10198_step.webp` replaced (512 × 512 RGBA, frameless as before; SHA-256 `164dd49b…`). Name, data and other files unchanged.
- **Release:** live 2026-12-04, about 19:03 UTC. A frontend update and a regular `release` (backend `faed8589`, docs and this image only) did not change the picture, because the live server serves solution images from the admin upload folder (`/var/www/morkahja-subpath/uploads/Morkahja/game/solutionimages/`) ahead of the release. The new file was copied there, as an admin upload would; the live file now matches the repository copy (SHA-256 `164dd49b…`). Claude Code (Claude Opus 5.5).


## 2026-12-04 — Bots play only when called, at fixed levels (D-080)

- **Diagnosis (production, 4 December):** the bots were not stuck in a loop but dead. All three avatars had fallen (`AVATAR_FAILED` when Babuni called them at 05:33 UTC; again at the 18:33 restart), 40 deaths in the current log. A fallen bot sat in its dead avatar's room and did nothing for its shifts; production logs only notable events, so only "shift over" showed. The dead avatar was found only when a call failed or the bots restarted.
- **Play only when called:** `server/scripts/bot-adventurers.ts` has no shifts and no own adventures; a bot waits on the welcome screen and answers Call for help, then returns there when the room ends, the caller leaves or the room stands still for 3 minutes.
- **No progression:** `server/src/services/botAccountService.ts` marks an account as a bot (`bot.fixedLevel` on the player) through `POST /player/bot`, guarded by a key derived from `DATABASE_URL` (`MORKAHJA_BOT_KEY` overrides; `ecosystem.config.cjs` hands the key, not the URL, to the bots). It sets each living avatar to that level with no experience. For a bot, `computeParticipantOutcome` keeps level, experience and inventory unchanged (no rewards, losses, spent charges, Level Up or Atranor) and the room XP bonus is skipped (`PreparedCommitBundle.frozen`). Levels: Varrokh 5, Sylvaen 7, Thalyss 9.
- **Tests:** `server/src/services/botAccount.test.ts`: the key check, refused registrations, the level set, and a success, a Misery and a dice Misery that leave level, experience and inventory unchanged.
- **Verification:** `npm run release:check` passed (client 59/59, server 115/115 test files); `npx tsc -b` in client passed; one bot run locally: marked at level 5, waiting for a call. Claude Code (Claude Opus 5.5).

## 2026-12-04 — Verdani skill reclassifications (released with the D-080 bot release, 2026-12-04 18:49 UTC)

- Melodic Persuasion (10056): Hunting/Ambush (29) → Inspiration (39); revised description. Shadowsong Step (10198): Stealth/Ambush (35) → Performance (41), renamed Ripplesong Dance with a dance description. Nature's Whisper (10192) remains Ambush. IDs, icon references and charges unchanged.
- Source-data verification: JSON parses; exactly five intended fields changed, all twelve Verdani core categories represented once, no direct encounter references to the revised IDs. Replacement dance artwork, lore synchronization, runtime checks and deployment pending. ChatGPT (GPT-6.2).

## 2026-12-04 — Rokur Thunderous Roar reclassification (released with the D-080 bot release, 2026-12-04 18:49 UTC)

- Thunderous Roar (10051) changes from Speechcraft (17) to Performance (41), with a revised description emphasizing rhythmic vocal performance. Inferno Eloquence (10187) remains Speechcraft. ID, icon, inventory and reward types and base uses are unchanged.
- Source-data verification: JSON parses; only the two intended fields differ; Rokur retains twelve skills with one Speechcraft and one Performance; no direct encounter references to 10051. Runtime tests and deployment pending. ChatGPT (GPT-6.2).

## 2026-12-04 — 0.9.0-beta.97: rare encounters, roll outcomes, party pause

- **Released together, approved by Babuni after the local play-test:** D-078 (rare appearances, no action cap, difficulty triangles), D-079 (essences from 16, two from 20, three at 26; items on 7–8) and D-075 (only the Lore pauses a party). Entries below.
- **Version** `0.9.0-beta.97` (client); a patch note in `PatchNotesOverlay.tsx`. Claude Code (Claude Opus 5.5).

## 2026-12-04 — Three essences at the top reachable total (D-079 revision; local, not released)

- **Babuni's change:** three essences on `TOP_ROLL_TOTAL` (26 today) and above, instead of 27, which cannot be reached; 20–25 give two. `essenceRewardCount` in `shared/src/diceInterpreter.ts` compares with `TOP_ROLL_TOTAL`, so the threshold follows that constant.
- **Tests:** `rollOutcomeRewards.test.ts` checks 25 → two, 26 and 27 → three, and that the threshold is the constant.
- **Verification:** `npm run release:check` passed (client 59/59, server 114/114 test files); `npx tsc -b` in client passed. **Not released**. Claude Code (Claude Opus 5.5).

## 2026-12-04 — Only the Lore pauses a party (D-075; local, not released)

- **Rule:** `participantBlocksAdvance` (`server/src/services/roomService.ts`, authoritative; mirrored in `client/src/ui/game/roomContinue.ts`): an open Lore always blocks the room's advance; an open Inventory or Skillbook blocks it only while that player's choice state is `choosing` or `ready` (a set still being put together). Before, all three blocked always.
- **Tests:** `server/src/services/partyPause.test.ts` (3) and `client/src/ui/game/partyPause.test.ts` (1); the pause-and-resume case in `roomService.test.ts` now uses an open Lore, since an Inventory after the choice no longer pauses.
- **Verification:** `npm run release:check` passed (client 59/59, server 114/114 test files); `npx tsc -b` in client passed. **Not released**. Claude Code (Claude Opus 5.5).

## 2026-12-04 — Roll outcomes: essences from 16, items on 7–8 (D-079; local, not released)

- **Rewards:** a successful total of 16–19 gives one essence, 20–26 two (each further one drawn at random, so the same or different), 27 or higher three (`essenceRewardCount` in `shared/src/diceInterpreter.ts`, applied in `withProsperityEssenceReward`). The first is still the essence drawn with the snapshot. The own-element essence on 24+ (`ownElementEssenceBonus.ts`) is unchanged, on top. The outcome tiers (Fortune, Prosperity, follows, experience) are unchanged.
- **Losses:** 7–8 lose items instead of essences, `scaledUses(1, difficulty)` charges, equipped items protected (D-056); 3–6 lose essences; 9–12 nothing; Misery unchanged (`failureLossKind`, `applyFailurePenaltyToInventoryState`). A 7–8 failure no longer counts as an essence cost, so it cannot queue Atranor.
- **Client:** the pre-resolution reward preview shows the snapshot essence from 16 up. No other client text described the old rule (patch notes are history; a new note comes with the release).
- **Tests:** `server/src/services/rollOutcomeRewards.test.ts` (7 tests); `systemEventInventory.test.ts` now rolls a realistic 24 (its fixture total of 96 would now earn three essences) and expects two essences plus the own-element one.
- **Verification:** `npm run release:check` passed (client 58/58, server 111/111 test files); `npx tsc -b` in client passed. Local stack restarted; **not released**. Claude Code (Claude Opus 5.5).

## 2026-12-04 — Rare appearances, no action cap, difficulty triangles (D-078; local, not released)

- **Rarity roll:** when the real next encounter is prepared (first encounter, next encounter, follows, travel, party advance), the server rolls once: 1 in 20 makes the appearance rare at authored difficulty +1 (`server/src/engine/encounterRarity.ts`). Stored in the snapshot as `rare` and `authoredDifficulty`; the shell and all party slots share one roll; a reseeded appearance keeps its stored rarity; snapshots from before count as normal. Atranor (1) and Level Up (2) are excluded. No authored difficulty changed.
- **Reward (Babuni's choice, 2026-12-04):** a rare appearance gives one more reward item on a success. The brief assumed difficulty scaled rewards; it only scales actions, the roll penalty and failure losses, which follow the effective difficulty.
- **No action cap:** `EncounterDifficulty` is any number; `MAX_SOLUTION_SET_SIZE` and the clamp in `solutionSetSize()` are gone (a 1000-pick sanity limit guards the request); further-copy and dice rolls are generated for the whole set; the room's dice-fill check no longer stops at 4. Hovering stacks taller than four are pressed into the height of four.
- **Difficulty triangles:** the corner triangle mirrored inward, one per step (top left, top right, bottom left, bottom right), the number by the first from difficulty 5 up, brighter gold when rare; tooltip on hover or long press (`client/src/ui/game/blocks/DifficultyTriangles.tsx`).
- **Verification:** `npm run release:check` passed (client 58/58, server 104/104 test files, including 24 new rarity tests and 3 triangle tests); `npx tsc -b` in client passed. Screenshots in `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-12-04/`. Committed to main, local stack restarted; **not released** (Babuni tests locally first). Claude Code (Claude Opus 5.5).

## 2026-12-04 — Rarity brief revised; D-078 and D-079 (documentation only)

- **Babuni's decisions:** rare appearances at +1 difficulty with existing reward scaling, no authored difficulty changed, the four-action cap removed, difficulty triangles with a tooltip (D-078); essences on successful 16–19 (one), 20–26 (two) and 27 (three), item loss on 7–8, essence loss on 6 and lower (D-079, not implemented).
- **`docs/DEVELOPER_BRIEF_DYNAMIC_ENCOUNTER_RARITY.md`** rewritten to match; the sanctuary D1 normalization withdrawn. Roadmap updated.
- No game, data or release change. Claude Code (Claude Opus 5.5).


## 2026-12-04 — Decisions D-075 to D-077 and the next weeks (documentation only)

- **Babuni's decisions:** only the Lore pauses a party; Inventory and Skillbook stop pausing once the player has chosen (D-075, not implemented). Map placements approved with four refinements: Sunstone Oasis, Rotwood, Stormrift, Deepstone Hollow (D-076, not implemented). Dark red panel background, solution frames, element symbols and rare items kept; complete package planned for week 50, tutorial for week 51, the Bard for Q1/Q2 2027 (D-077).
- **Roadmap (`docs/ROADMAP.md`):** a new "Planned weeks" section at the top; the four reviews ticked; the fourth-role section moved to the end. Earlier the same day: 20210 integration, the Envoy release (beta.90) and the Soul Link release (beta.86) ticked as done (`c9621c3f`).
- No game, data or release change. Claude Code (Claude Opus 5.5).


## 2026-12-03 — Expansion unlock card scrolls again (0.9.0-beta.96)

- **Babuni's report:** after Homecoming unlocked Celesterra, the unlock card cut off its text and could not be scrolled.
- **Cause:** the card's scroll area (`client/src/ui/dashboard/ExpansionUnlockReveal.tsx`) was a CSS grid. Its only item, the card with `overflow: hidden`, was shrunk to the visible height and clipped its own text, so the scroll area had nothing to scroll. The scroll area is now a plain block, so the card keeps its full height and the area scrolls.
- **Verification:** reproduced the layout in headless Chromium: visible/scrollable height 265/265 px before, 265/908 px after. `npx tsc -b` in client passed. Claude Code (Claude Opus 5.5).


## 2026-12-03 — Encounters stay open (D-074, documentation only)

- **Babuni's decision:** encounter texts describe what *can* be done, not what *must* be done; any fitting skill category, item or idea may answer a scene. Recorded as D-074 in `docs/DECISIONS.md`.
- Closed the 20226 Nurture wording review without change: 10076 and the race-specific culinary skills keep their text. Updated the 20226 specification and the roadmap. No game data or release. Claude Code (Claude Opus 5.5).


## 2026-12-03 — Round 2 Batches A and B in the game (0.9.0-beta.95)

- **Babuni's direction:** check the downloads and drafts once more, keep the approved stone-bowl icon for 10382 and change the item text to match, then integrate and release.
- **18 new encounters (`server/game/encountersdata.json`), all Expansion 0, difficulty 1, random, as in their approved specifications:** Combat / Purge 20196 The Borrowed Shadow, 20197 The Unquenched Iron; Aid 20212 The Fading Current and 20213 Breath of Glass (Heal), 20219 Across the Shallows and 20220 Against the Wind (legacy Protect), 20226 The First Shoots and 20227 A Bowl of Earth (Nurture); Social 20234 A Bend in the Road and 20235 A Promise in Passing (Speech), 20243 The Empty Place and 20244 Beyond the Familiar (Inspiration), 20250 Rhythm in Stone and 20251 The Fox and the Moon (Performance); Learn 20256 The Grain of Stone and 20257 A Memory in Water (reward skills ×2); Trade 20261 Waters of Distant Lands and 20262 Threads of the Wind.
- **Ten new items (`server/game/solutiondata.json`), one use each:** 10379 Wayfarer's Lifeline, 10380 Springwater Flask, 10381 Harmonic Mending Crystal, 10382 Stonegrain Blend (text now "a small stone bowl…" to match the approved icon), 10447 Deliberation Slate, 10448 Wayfarer's Fox, 10504 Stone Listener, 10505 Memoryglass, 10570 Reedbound Flask, 10571 Meadowspun Thread. Uses were unspecified for 10447, 10448, 10504 and 10505; set to one like the others.
- **Open Lock revisions:** 20001 Lovely Meadows (B 10136/8) and 20002 Enchanted Glades (B 10228/8), C 0/7, with the approved narratives and replacement paintings, as cleared by Management. IDs, map points, element, difficulty and reward unchanged; 10007 and 10005 stay in the catalog.
- **Artwork:** 17 new paintings, two replaced paintings and ten icons copied from the downloads; every SHA-256 matches its approval record (the 20234 painting was already committed).
- **Map:** 18 new pins. Ten specifications had no point, so I placed them beside the place each one names; 20257 moved from the proposed [548, 510] to [540, 497] because it sat on 20212. All interpretive; rows added to `docs/data/encounter_locations.csv`.
- **Counts:** the Vale has 78 geographic records (76 random, two scripted), 65 % of 120; base-game Find encounters drop from nine to seven. Tests and classification-script overrides updated.
- **Verification:** `npm run release:check` passed first time (static data, typecheck, client 55/55, server 80/80); `npx tsc -b` in client passed after the patch note. Not tried in the browser. Claude Code (Claude Opus 5.5).


## 2026-12-03 — A Bowl of Earth artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 20227 in the encounter specification, production ledger and development log. All twenty Batch A/B encounter paintings are creatively approved. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Trick classification handoff (documentation only)

- Confirmed management classification of approved 20001 and 20002 Open Lock revisions and opened 20266 for creative drafting; preserved legacy classification holds for 20070/20084.
- Checked catalog references, solution types and map placements. No game data, assets, runtime tests or deployment changes.

## 2026-12-03 — Round 2 Batch C gate (documentation only)

- Closed Batches A/B creative production and opened Batch C for Combat, Aid and Social; Trick reservation remains conditional.
- Recorded current source count, pending artwork and 10382 visual discrepancy. No gameplay or asset changes.
- Verification: GitHub catalog and ledger review; no runtime tests or deployment.

## 2026-12-03 — Stonegrain Blend icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10382 in the artwork standard, encounter specification, production ledger and development log. Flagged the bowl versus pouch discrepancy for reconciliation. No binary upload, game data, gameplay or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Aid encounter 20227 specification (documentation only)

- Recorded approved A Bowl of Earth and Stonegrain Blend (10382), existing Nurture skills and artwork direction. Completed Aid Batch B encounter specifications and updated production and decision documents. ChatGPT (GPT-6.2). No game data, assets, skill text, mechanics or deployment changes.

## 2026-12-03 — Threads of the Wind corrected artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 20262 after correcting the duplicated fingertip, in the encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Against the Wind artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 20220 in the encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Meadowspun Thread icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10571 in the artwork standard, encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — The Fox and the Moon artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 20251 in the encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Reedbound Flask icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10570 in the artwork standard, encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Beyond the Familiar corrected artwork approval (documentation only)

- Recorded creative approval of corrected journal painting and verified local WebP metadata in specification, ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).


## 2026-12-03 — Three more artworks approved

- **Babuni's direction:** check the downloads against the ledger and approve the images found there that had no approval yet.
- **Checked:** 29 files from 13:00 on, duplicate "(1)" copies included. 25 already had their approval recorded with a matching SHA-256 (or are the committed 20234 painting), three are approved below, and one is the superseded Springwater Flask.
- **Approved and recorded now (documentation only):**
  - 20226 The First Shoots: replacement painting `the_first_shoots_revised.webp` with corrected Verdani legs and hooves (SHA-256 `d62a66fe…`). The withdrawn first painting stays out.
  - 20257 A Memory in Water: item icon `10505_memoryglass.webp` (`9c3e6940…`, 512 × 512, transparent outside the circle).
  - 20002 Enchanted Glades: replacement painting `enchanted_glades.webp` for the Open Lock revision (`7e1efba7…`). The game keeps its current picture until that revision is integrated.
- **Not approved:** the older `10380_springwater_flask.webp` (`21eb19eb…`). The approved icon is the later copy `10380_springwater_flask (1).webp` (`1e57ab6d…`).
- **Still missing from the downloads:** the 20251 The Fox and the Moon painting and the 10570 icon for 20261.
- Updated the specifications' status lines and approval sections and `docs/CONTENT_PRODUCTION_LEDGER.md`. No game data, upload or release. Claude Code (Claude Opus 5.5).


## 2026-12-03 — Stone Listener icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10504 in the artwork standard, encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Wayfarer's Fox icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10448 in the artwork standard, encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — A Promise in Passing corrected artwork approval (documentation only)

- Recorded creative approval of corrected notebook painting v2 and superseded the initial painting; verified local WebP metadata in specification, ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — The Grain of Stone artwork approval (documentation only)

- Recorded creative approval of the revised Grimnir painting and verified local WebP metadata in the encounter specification, production ledger and development log. Binary upload and item 10504 artwork pending. No game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — A Bend in the Road (20234)

Added the approved encounter painting at `client/public/game/encounterimages/a_bend_in_the_road.webp`. Artwork produced with ChatGPT image generation.

## 2026-12-03 — Harmonic Mending Crystal icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10381 in the artwork standard, encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Rhythm in Stone artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata in the encounter specification, production ledger and development log. Binary upload pending; no game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — A Promise in Passing artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 20235 in the encounter specification, production ledger and development log. Binary upload pending; no game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Springwater Flask icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10380 in the artwork standard, encounter specification, production ledger and development log. Binary upload pending; no game data, asset or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — The First Shoots artwork approval withdrawn (documentation only)

- Recorded rejection of the initial painting due to leg and hoof anatomy. Replacement awaiting creative approval; no asset or game-data change. ChatGPT (GPT-6.2).

## 2026-12-03 — The First Shoots artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata in the encounter specification, production ledger and development log. Binary upload and item 10380 artwork pending. No game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Across the Shallows replacement artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata of the replacement painting in the specification, production ledger and development log. Binary upload pending; no game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Across the Shallows artwork approval (documentation only)

- Recorded creative approval of corrected continuous-rope painting and verified local WebP metadata in specification, ledger and development log. Binary upload pending; no game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Aid encounter 20220 specification (documentation only)

- Recorded approved Against the Wind, existing Windward Bulwark (10240) and Aid skills, and artwork direction. Updated production and decision documents. ChatGPT (GPT-6.2). No game data, assets, mechanics or deployment changes.

## 2026-12-03 — Combat encounter 20197 specification (documentation only)

- Added approved The Unquenched Iron specification and artwork handoff in the production ledger. Reuses Chillshard Gauntlet and Purge Magic; no new solution IDs. Combat Batch B writing complete. No encounter activation, game data, artwork or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Threads of the Wind specification (documentation only)

- Recorded approved encounter 20262 and reserved Trade item 10571 Meadowspun Thread, existing Haggling skill assignment and artwork handoff in production tracking. Both Round 2 Trade writing assignments recorded. No game data, assets, mechanics or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — The Fractured Hand completes Round 1

- **Babuni's direction:** supplied the approved icon for 10376, the item that had held 20210 back.
- **Encounter 20210 The Fractured Hand (`server/game/encountersdata.json`):** Help / Heal, Earth, Expansion 0, difficulty 1, random, reward items ×1. Slot B is **new item 10376 Mender's Mineral Paste** (Heal item 22, one use), slot C the Heal skill category (21). Text as in the specification. Map [435, 535], western trade road near Lovely Meadows.
- **Artwork:** `the_fractured_hand.webp` (SHA-256 `3860dce7…`) and `10376_menders_mineral_paste.webp` (`549af585…`, 512 × 512 RGBA), both matching their approval records.
- **Counts:** the Vale has 60 geographic records (58 random, 2 scripted), 50 % of 120. All thirteen Round 1 encounters are in the game. Tests, the map and the classification-script overrides were updated.
- **Verification:** `npm run release:check` passed on the second run (client 55/55, server 80/80). The first run hit the known intermittent `roomService.test.ts:621` failure. Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.94 (2026-12-03, 12:29 UTC).

## 2026-12-03 — Aid encounter 20213 specification (documentation only)

- Recorded approved Breath of Glass and Harmonic Mending Crystal (10381), existing Heal skills and artwork direction; updated production and decision documents. ChatGPT (GPT-6.2). No game data, assets, mechanics or deployment changes.

## 2026-12-03 — Wayfarer's Lifeline icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10379 in the production ledger, specification and solution image standard. Binary upload pending; no game data or release changes.

## 2026-12-03 — Round 2 Batch B gate (documentation only)

- Recorded completion of Batch A creative production and opened Batch B; two Batch B specifications already approved.
- Preserved existing reservations, classification and integration holds. No game data or assets changed.
- Verification: GitHub catalog and ledger review; no runtime tests or deployment.

## 2026-12-03 — Deliberation Slate icon approval (documentation only)

- Recorded creative approval and verified local WebP metadata for 10447 in the production ledger, specification and solution image standard. Binary upload pending; no game data or release changes.

## 2026-12-03 — Aid encounter 20226 specification (documentation only)

- Recorded approved The First Shoots and Springwater Flask (10380), existing Nurture skill category, and a separate proposed general skill wording review. Completed Aid Batch A encounter specifications. Updated production and decision documents. ChatGPT (GPT-6.2). No game data, assets, skill text, mechanics or deployment changes.

## 2026-12-03 — The Fading Current artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata in specification, ledger and development log. Binary upload pending; no game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Aid encounter 20219 specification (documentation only)

- Recorded approved Across the Shallows and Wayfarer's Lifeline (10379) with existing Aid skills; updated production and decision documents. ChatGPT (GPT-6.2). No game data, assets, mechanics or deployment changes.

## 2026-12-03 — The Borrowed Shadow artwork approval (documentation only)

- Recorded creative approval and verified local WebP metadata in specification, ledger and development log. Binary upload pending; no game data, assets or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (image model version not recorded).

## 2026-12-03 — Enchanted Glades specification (documentation only)

- Recorded creative approval of the 20002 Open Lock conversion specification; updated ledger, completion plan, decisions, roadmap and development log.
- Preserved both current Find records, map locations, solutions and artwork; Management confirmation pending. Source references checked; no runtime tests or deployment.

## 2026-12-03 — Round 2 Learn writing (documentation only)

- Recorded approved 20257 A Memory in Water specification, reserved item 10505 Memoryglass and existing skill 10001.
- Updated ledger, completion plan, roadmap, decisions and development log. Both Round 2 Learn writing assignments recorded; no game data, art, mechanics or deployment changes.
- Verification: GitHub catalog/reservation checks; no runtime tests.

## 2026-12-03 — Aid encounter 20212 specification (documentation only)

- Added approved The Fading Current specification and artwork handoff. Reuses Healing Elixir (10013) and existing Heal skills; no new solutions.
- Updated ledger, completion plan, roadmap, decision record and development log. No game data, assets, mechanics or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Combat encounter 20196 specification (documentation only)

- Added approved The Borrowed Shadow specification and artwork handoff in the production ledger. Reuses Heartstone Torch and Purifying Cleanse; no new solution IDs. Combat Batch A writing complete. No encounter activation, game data, artwork or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Waters of Distant Lands specification (documentation only)

- Recorded approved encounter 20261 and reserved Trade item 10570 Reedbound Flask, existing Haggling skill assignment and artwork handoff in production tracking. No game data, assets, mechanics or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Lovely Meadows specification (documentation only)

- Recorded creative approval of the 20001 Open Lock conversion specification and updated the ledger, decisions, roadmap and development log.
- Preserved the current Find record, map, solutions and artwork; Management confirmation pending. Source references checked; no runtime tests or deployment.

## 2026-12-03 — Learn content specification (documentation only)

- Recorded Round 1 Learn reviews and the approved 20256 The Grain of Stone specification with reserved Learn item 10504 Stone Listener and existing skill 10001.
- Updated ledger, decision record, roadmap and development log; no game data, assets, mechanics or deployment changes.
- Verification: GitHub catalog/reservation review; no runtime tests.

## 2026-12-03 — Round 2 content coordination (documentation only)

- Published active Round 2 batch assignments, synchronized the completion plan and ledger, and recorded conditional Trick reservation 20266.
- Preserved Round 1 approvals and the held 20210 integration; no game data, artwork, gameplay or release changes.
- Verification: GitHub catalog and reservation review; no runtime tests.

**Author:** Babuni.dev

## 2026-12-03 — Social encounter 20251 specification (documentation only)

- Added approved The Fox and the Moon specification and production ledger entry, reserving Performance item 10448 and reusing skill 10446. All three Social Batch B specifications recorded. No game data, artwork changes or activation. ChatGPT (GPT-6.2).


## 2026-12-03 — Social encounter 20244 specification (documentation only)

- Added approved Beyond the Familiar specification and production ledger entry, reusing existing Inspiration item 10443 and skill 10146. No new solution, game data, artwork changes or activation. ChatGPT (GPT-6.2).


## 2026-12-03 — Social encounter 20235 specification (documentation only)

- Added approved A Promise in Passing specification and production ledger entry, reusing existing Speechcraft item 10440 and skill 10129. No new solution, game data, artwork changes or activation. ChatGPT (GPT-6.2).


## 2026-12-03 — Social encounter 20250 specification (documentation only)

- Added approved Rhythm in Stone specification and production ledger entry, reusing existing Performance item 10445 and skill 10446. All three Social Batch A specifications recorded. No new solution, game data, artwork changes or activation. ChatGPT (GPT-6.2).


## 2026-12-03 — Social encounter 20243 specification (documentation only)

- Added approved The Empty Place specification and production ledger entry, reusing existing Inspiration item 10217 and skill 10146. No new solution or game data, artwork changes or activation. ChatGPT (GPT-6.2).


## 2026-12-03 — Social encounter 20234 specification (documentation only)

- Added approved A Bend in the Road specification and recorded its reserved item and artwork handoff in the production ledger. Reuses Convincing Speech without modification. No encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-12-03 — Smooth encounter fade-in after a level up or Atranor (0.9.0-beta.93)

- **Babuni's report:** after a level up, the next encounter didn't fade in as usual.
- **Cause:** during a normal encounter the server has already prepared the next one, so the client preloads its picture. During a system event (level up, Atranor) the next encounter is drawn only when Continue is pressed, so its picture can't be preloaded. The 1-second cross-fade then started while the picture was still loading: the old picture faded out over an empty frame and the new one popped in.
- **Fix (`client/src/ui/game/blocks/EncounterImageBlock.tsx`):** the cross-fade starts only once the new picture is loaded and decoded (`HTMLImageElement.decode()`), or after at most 2.5 s, so a slow connection never holds the game. Applies to every new encounter picture; no server change.
- **Version:** 0.9.0-beta.93 with a patch note.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). The fade itself was not checked in a browser. Claude Code (Claude Opus 5.5).


## 2026-12-03 — Five more Round 1 encounters

- **Babuni's direction:** a developer brief (prepared with ChatGPT) to integrate the remaining six approved Round 1 encounters.
- **Encounters (`server/game/encountersdata.json`), all Expansion 0, difficulty 1, random, reward items ×1, slot B the named item and slot C its skill category:**
  - 20194 The Upward Stream: Combat / Purge, Water, Verdani Whip 10087 (28) / Purge skill (27), map [594, 626].
  - 20195 The Echoing Pillar: Combat / Purge, Air, Stormqueller Amulet 10200 (28) / 27, map [405, 649].
  - 20211 A Fox Among the Reeds: Help / Heal, Nature, Soothing Wrap 10014 (22) / Heal skill (21), map [550, 665].
  - 20225 Bread Beneath the Open Sky: Help / Nurture, Core, Verdani Sourdough 10075 (34) / Nurture skill (33), map [494, 617].
  - 20260 The Ember Caravan: Trade, Fire, **new item 10568 Skyforged Ingot** (Trade item 4, one use) / Trade skill (3), so Haggling 10002 solves it, map [503, 511]. Appraisal 10569 not added.
- **Held:** 20210 The Fractured Hand. Its painting is here, but the approved icon for its new item 10376 Mender's Mineral Paste is not on this computer, so neither is in the game yet.
- **Artwork:** five paintings in `client/public/game/encounterimages/` and `10568_skyforged_ingot.webp` in `solutionimages/`. Every SHA-256 matches its approval record; all decode as real WebP (paintings 1024 × 1024 RGB, 241–249 KiB; icon 512 × 512 RGBA, nothing opaque outside the circle).
- **Map:** five points in `encounterLocations.ts` and `docs/data/encounter_locations.csv`, as proposed in the specifications, inside Ethera's Vale.
- **Counts:** the Vale has 59 geographic records (57 random, 2 scripted) plus the two system events. `regionalExpansions.test.ts` updated (61 and 57) and checks that all twelve integrated Round 1 encounters are in the base pool.
- **Classification script:** `scripts/assign-encounter-element-subtype.mjs` has overrides for all twelve Round 1 encounters. A trial run showed it would change 118 values set later in the Admin, so its output was discarded and it should not be run as it is.
- **Verification:** `npm run verify:static-data` and `npm run release:check` passed (client 55/55, server 80/80). There is no `test:encounter` script. Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.92 (2026-12-03, 11:32 UTC).


## 2026-12-03 — Pickup and essence lines levelled

- **Babuni's report:** the sound effects, above all when picking up rewards (essences and skills most of all), are far louder than the ambiance and music.
- **Measured (EBU R128 integrated loudness, ffmpeg `ebur128`):** the 22 pickup and loss lines range from −26.4 to −7.7 LUFS. The loudest are the essences Aerisara (−7.7), Nereval (−8.2), Stonara (−10.4) and Solriel (−10.8), and skill lines 4 (−9.5) and 2 (−10.6). At the default sliders the music plays at about −32 LUFS and the ambiance at about −38; the loud lines landed at about −30, above both.
- **Fix (`client/src/ui/sfx.ts`):** each line has its measured loudness in `VOICE_LOUDNESS_LUFS`. `voiceGain` plays it at a gain that brings it to −18 LUFS, which is about −40 at the default slider, near the ambiance and below the music. Quiet lines are raised by at most +6 dB. The loudest essence drops by 10 dB, typical essences by 4–8 dB and the two loud skill lines by 7–9 dB; addItem2, addItem3 and Ordius go up by 6 dB. Loss lines get the same treatment. The sound files are unchanged, and the sound-effect slider works as before.
- **Tests:** `client/src/ui/sfx.test.ts` checks that every pickup and loss line has a measurement and ends at or below the target.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Not listened to in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.91 (2026-12-03, 11:16 UTC).


## 2026-12-03 — The three music encounters take Performance solutions

- **Babuni's direction:** "Just do what makes sense" for the solutions of the three encounters that moved to Social / Performance.
- **Encounters (`server/game/encountersdata.json`):** 20183 Harmonic Concert, 20185 Earthsinger's Challenge and 20186 Melody's Bloomwalker now have the same slot pattern as The Meadow Orchestra: slot B is their own instrument as primary item, with Performance item type 42; slot C takes Performance skill type 41; slots A and D are empty. Before, they mixed Inspiration (39/40) and Speechcraft (17/18) slots. Difficulty, texts, pictures and expansions are unchanged.
- **Items (`server/game/solutiondata.json`):** the instruments 10233 Zephyrstring Lyre, 10235 Melody of Stonara and 10236 Nereval's Cascades change from Inspiration item (40) to Performance item (42). Each one is the primary item of only its own encounter. Slot matching reads the type from the catalog, so instruments players already own become Performance items too, and they no longer fit Inspiration slots. Other music-named items (Whistle Reed, Dreamy Lyre, Harmony Lyre and others) keep their types, because they serve Find, Travel and other jobs.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.90 (2026-12-03, 10:18 UTC).


## 2026-12-03 — Envoy: an achievement for Social encounters

- **Babuni's decision:** Social (family 6) gets its own encounter achievement like Combatant, Trickster and Helper. Titles approved: chain **Envoy**; ranks **Kind Voice**, **Storyteller**, **Heartspeaker**, **Kindred Soul**, at most two words each because players can wear them as avatar titles.
- **Server:** new chain `envoy` in `server/src/domain/achievements/encounterSolveAchievements.ts` for encounter type 6, with the same thresholds (50 / 250 / 1,000 / 5,000) and bronze/silver/gold overlays. It appears in the achievement list and snapshots (`achievementService.ts`), adds 1 gem per rank to the daily reward like the other chains (`achievementDailyReward.ts`, `dailyRewardService.ts`; maximum with every chain maxed rises from 116 to 120, still under the 300 cap), its titles become selectable avatar titles automatically, and the Scribes feed shows its icon.
- **Client:** the achievement panel shows progress as "social encounters".
- **Icon:** placeholder `client/public/UI/04_ACHIEVEMENTS/im_glyph_social.webp` (512 × 512 RGBA), made by Claude Code from the Helper glyph's outer ring with a drawn speech and music bubble. To be replaced by a painted glyph.
- **Effect on progress:** solving a Social encounter now counts towards Envoy, no longer towards Trickster or Helper. Progress already earned in those chains is kept. Between beta.89 (09:54 UTC) and beta.90 (10:18 UTC), solving one of the six new Social encounters counted towards no achievement, and the eight older ones still counted towards Trickster or Helper; that progress stays as it is.
- **Tests:** `encounterSolveAchievements.test.ts` checks that type 6 maps to Envoy, its titles and the two-word limit; `dailyRewardService.test.ts` includes Envoy.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.90 (2026-12-03, 10:18 UTC).


## 2026-12-03 — Eight existing encounters move to Social

- **Babuni's direction:** approved ChatGPT's (GPT-6.2) Social review: eight of the seventeen older Speech and Inspiration encounters are about talking, encouraging or making music, so they move to Social. The other nine stay where they are; the review defers their changes to the expansions' own reviews, and Misthowl (20140) to the Everwinter review.
- **Game data (`server/game/encountersdata.json`):** family 6 (Social) for 20113 Cursed Liani, 20114 Liani Guardian, 20130 Everwinter Guardian and 20192 Nereval Elite (Speech, were Trick), 20126 Disheartened Rokur (Inspiration, was Help), and 20183 Harmonic Concert, 20185 Earthsinger's Challenge and 20186 Melody's Bloomwalker (subtype now Performance, were Help / Inspiration). IDs, texts, pictures, expansions, difficulty, follow-ups and slots are unchanged.
- **Slots not changed:** the three music encounters still accept Inspiration (39/40) and Speechcraft (17/18) kinds, and their instruments 10233, 10235 and 10236 are still Inspiration items (40). Moving them to Performance 41/42 is left for Babuni to decide.
- **Result:** Ethera's Vale now has 3 Speechcraft, 3 Inspiration and 3 Performance Social encounters. Solving one of the eight no longer counts towards Trickster or Helper.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.90 (2026-12-03, 10:18 UTC).


## 2026-12-03 — Social is encounter family 6

- **Babuni's decision:** Social becomes a real encounter family, next to Combat, Trick, Aid, Learn and Trade.
- **Engine (`server/src/engine/types.ts`):** `EncounterType.Social = 6`. The system events keep 66 and 77.
- **Game data (`server/game/encountersdata.json`):** the six new Social encounters move from their stand-in families to 6: 20232 and 20233 (were Trick 2), and 20240, 20241, 20242 and 20249 (were Help 3). Subtypes and slots are unchanged. The older Speech and Inspiration encounters are not moved; that is left for Babuni to decide.
- **Achievements:** Social has no achievement chain yet, like Learn and Trade. Solving one of the six no longer counts towards Trickster or Helper. A chain needs a glyph and four rank titles from Babuni.
- **Subtype script (`scripts/assign-encounter-element-subtype.mjs`):** family 6 falls back to `Speech`.
- **Admin tool (babuni.admin):** see its own changelog. It offers "6 — Social" and a Social group of solution types (17/18, 39/40, 41/42).
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.89 (2026-12-03, 09:54 UTC).


## 2026-12-03 — Round 1 skill clean-up in game data: Burdenlight retired, 10446 renamed Performance

- **Babuni's direction:** one general skill per solution category, at most one per race and per role; reuse broad existing skills such as Helping Hand and Haggling instead of creating new ones (Round 1 skill review, f58e105, and its developer brief).
- **Burdenlight (10378) retired:** removed from `server/game/solutiondata.json`, and its unused icon from `client/public/game/solutionimages/` (kept in Git history at 2274a972). Checked first: no encounter names 10378 (20218 slot C is type 25 with primary 0, so Helping Hand and the other Aid skills solve it); a scan of every table in the local database found no reference; production runs 3ac28169, whose catalog never had 10378, so no player owns it. ID 10378 stays retired.
- **10446 renamed:** "Ensemble Playing" → **Performance**, with the general description from the revised 20249 specification. ID, type 41, 3 uses, reward category 1 and icon `10446_ensemble_playing.webp` unchanged.
- **Appraisal (10569):** confirmed absent from the catalog; not integrated.
- **Docs:** 20218 and 20249 specifications, production ledger, solution image standard, completion plan and roadmap updated; earlier 2026-12-03 entries annotated.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.89 (2026-12-03, 09:54 UTC).


## 2026-12-03 — Performance solution types; The Meadow Orchestra in the base game

- **Babuni's decision:** Performance gets its own solution type numbers ("just make a number").
- **Engine (`server/src/engine/types.ts`):** new solution types **41 Performance Skill** and **42 Performance Item**, the next free pair after Inspiration (39/40). New encounter subtype `Performance`. The "Type: …" labels (`client/src/ui/game/blocks/solutionTypeLabels.ts`) and the subtype script (`scripts/assign-encounter-element-subtype.mjs`) know them. Slot matching works the same way for every number, so no game logic changed. They are a different field from the race reward categories 40–43 (`mSolutionRewardType`).
- **Encounter 20249 The Meadow Orchestra:** added word for word from its specification, with difficulty 1, expansion 0, reward Items × 1, slot B 10445 / type 42 and slot C type 41. The family is Help (3) until the engine has Social. New item 10445 Meadow Drum (type 42, 1 use) and new skill 10446 Ensemble Playing (type 41, reward category 1, 3 uses; renamed to Performance later the same day, see above). The approved painting and both icons were copied unchanged and match their recorded hashes. Map point [630, 530] on the Radiant Heath, an interpretive placement. The existing instruments keep their types. No Performance specialization was added.
- **Tests:** the base-game count goes to 56 and the base-game draw to 52; 20249 is in the draw check.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.89 (2026-12-03, 09:54 UTC).


## 2026-12-03 — Consolidate Round 1 skill specifications (documentation only)

- Recorded one general skill per category and at most one per race/role; reuse skills by default. Revised 20218 and 20260 to reuse existing skills, broadened 10446 to Performance and documented safe retirement of integrated 10378. No game JSON, engine, player data or deployment changes. ChatGPT (GPT-6.2).


## 2026-12-03 — Appraisal icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10569 (512 × 512 RGBA, 75,530 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Skyforged Ingot icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10568 (512 × 512 RGBA, 77,490 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Six Round 1 encounters in the base game: five Social, one Aid

- **Babuni's direction:** developer brief "Integrate Approved Encounters": bring the creatively approved Round 1 encounters, their items and the approved artwork from Babuni's downloads into the game, and check the ledger for more that are ready.
- **Encounters (`server/game/encountersdata.json`):** 20232 Where Two Roads Meet, 20233 A Name Upon the Wind (Speechcraft); 20240 The Unfinished Carving, 20241 A Tale Without an Ending, 20242 The First Journey (Inspiration). The narrative and titles are copied word for word from the approved specifications. Each one has difficulty 1, expansion 0, reward Items × 1 and no follow-up. Slot B holds the new item, slot C the skill type, and the existing skills are reused unchanged. 20242 was not in the brief; the ledger showed its painting and icon approved, so it is included. **20218 The Wayward Wheel** (Aid) was approved while this work was under way and had all its files, so it is included as well, as Help (3) / `Protect`, the legacy class its specification names. It gets a new item, 10377 Roadkeeper's Lever (type 26, 1 use), and a new skill, 10378 Burdenlight (type 25, 3 uses), both as specified (Burdenlight was retired later the same day, see above). Its map point [640, 557] is the one proposed in the specification.
- **Items (`server/game/solutiondata.json`):** 10440 Wordkeeper's Stone and 10441 Resonance Pendant (Speechcraft item, type 18); 10442 Firstwork Token, 10443 Storyspark Tiles and 10444 Farshore Ribbon (Inspiration item, type 40). The Social approvals left uses open; they get **1**, like every existing item of those types. Frameless icons.
- **Temporary classification:** the engine has no Social family yet. Speechcraft records use Trick (2) / `Speech`, and Inspiration records use Help (3) / `Inspiration`, as the brief says. The specifications and ledger keep Social as the creative classification for the later migration.
- **Artwork:** five paintings (`client/public/game/encounterimages/`, 1024 × 1024 opaque RGB, 240–249 KiB) and five icons (`client/public/game/solutionimages/`, 512 × 512, transparent outside the circle), copied unchanged. Their Git blob hashes match the hashes recorded in the specifications. `a_name_upon_the_wind` and `a_tale_without_an_ending` came from the `_canon` and `_revised` downloads, the ones whose hashes the specifications record.
- **Map (`docs/data/encounter_locations.csv`, `client/src/ui/game/worldMap/encounterLocations.ts`):** all five are in Ethera's Vale, each near the place its specification names and about as far from its neighbours as the other Vale markers usually are (the median distance). The engraved-letter encounters 20081 and 20085 and the climbing encounter 20088 keep their own spots. These are interpretive placements by Claude Code, not canon.
- **Tests (`server/src/services/regionalExpansions.test.ts`):** the base-game count rises from 49 to 55, and the base-game draw from 45 to 51. A new check makes sure all six new encounters are in that draw.
- **Not included:** 20249 The Meadow Orchestra (Performance types not implemented, and its item and skill have no artwork). 20210 The Fractured Hand: its painting is in Babuni's downloads, but the 10376 icon file is not. 20194, 20195, 20211 and 20260 still wait for their paintings.
- **Verification:** `npm run release:check` passed (static data, typecheck, client 55/55, server 80/80). Three earlier runs each failed one timing- or chance-dependent server test that passes on its own: `roomService` twice (a random system event instead of an encounter) and `playerChanges` once (a database wake-up took over 1 s). After 20218 was added, `release:check` passed again (client 55, server 80). Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.89 (2026-12-03, 09:54 UTC).


## 2026-12-03 — Approve encounter 20218 painting (documentation only)

- Recorded creative approval of The Wayward Wheel remake and verified local 1024 × 1024 RGB WebP (255,046 bytes (249.07 KiB)) in the draft and ledger. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload and activation remain pending. No game data or release changes.

## 2026-12-03 — Ensemble Playing icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10446 (512 × 512 RGBA, 75,762 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Burdenlight icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10378 (512 × 512 RGBA, 77,810 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Approve encounter 20211 painting (documentation only)

- Recorded creative approval and verified local 1024 × 1024 RGB WebP (251,122 bytes) for A Fox Among the Reeds in the encounter draft and ledger. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload and activation remain pending. No game data or release changes.

## 2026-12-03 — Roadkeeper's Lever icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10377 (512 × 512 RGBA, 77,480 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Approve encounter 20195 painting (documentation only)

- Recorded creative approval and verified local 1024 × 1024 RGB WebP (247,032 bytes) for The Echoing Pillar in the encounter draft and ledger. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload and activation remain pending. No game data or release changes.

## 2026-12-03 — Approve encounter 20260 painting (documentation only)

- Recorded creative approval and verified local 1024 × 1024 RGB WebP (249,894 bytes) for The Ember Caravan in the encounter draft and ledger. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload, solution artwork and activation remain pending. No game data or release changes.

## 2026-12-03 — Approve encounter 20194 painting (documentation only)

- Recorded creative approval and verified local 1024 × 1024 RGB WebP (255,440 bytes) for The Upward Stream in the encounter draft and ledger. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload and activation remain pending. No game data or release changes.

## 2026-12-03 — Aid encounter 20225 specification (documentation only)

- Added approved Bread Beneath the Open Sky specification and artwork handoff in the production ledger. Reuses existing Verdani Sourdough and Nurture skills. All four new Round 1 Aid specifications are recorded. No game data, artwork, activation or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Meadow Drum icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10445 (512 × 512 RGBA, 78,404 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Approve encounter 20210 painting (documentation only)

- Recorded creative approval and verified local 1024 × 1024 RGB WebP (247,330 bytes (241.53 KiB)) for The Fractured Hand in the encounter draft and ledger. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload and activation remain pending. No game data or release changes.

## 2026-12-03 — Aid encounter 20218 specification (documentation only)

- Added approved The Wayward Wheel specification, reserved Roadkeeper's Lever and Burdenlight, and artwork handoff in the production ledger. Three of four new Round 1 Aid specifications are recorded. No game data, artwork, activation or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Nerevals Sanctuary painting approval (documentation only)

- Recorded creative approval of the replacement painting for encounter 19001 and verified local 1024 × 1024 RGB WebP (244,766 bytes; hashes recorded in the ledger). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Binary replacement pending; no narrative, gameplay, game data or release changes.


## 2026-12-03 — Solution 10376 and 10444 artwork approvals (documentation only)

- Recorded creative approval and verified local 512 × 512 RGBA WebPs for Mender's Mineral Paste (75,216 bytes) and Farshore Ribbon (78,274 bytes) in the production ledger, encounter specifications and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary uploads pending; no game data, runtime or deployment changes.

## 2026-12-03 — Approve encounter 20249 painting (documentation only)

- Recorded creative approval of The Meadow Orchestra painting in the encounter draft and production ledger. Verified the local 1024 × 1024 opaque RGB WebP (253,994 bytes; hashes recorded in the draft). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Binary upload, solution artwork, Performance support and activation remain pending. No game data or release changes.

## 2026-12-03 — Aid encounter 20211 specification (documentation only)

- Added approved A Fox Among the Reeds specification and artwork handoff in the production ledger. Reuses existing Soothing Wrap and Heal skills. Both new Round 1 Heal specifications are recorded. No game data, artwork, activation or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Combat encounter 20195 specification (documentation only)

- Added approved The Echoing Pillar specification and artwork handoff in the production ledger. Reuses Stormqueller Amulet and Winds Cleansing; no new solution IDs. Both new Round 1 Combat specifications are recorded. No encounter activation, game data, artwork or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Mysterious Cube painting approval (documentation only)

- Recorded creative approval of the replacement painting for encounter 20074 and verified local 1024 × 1024 RGB WebP (240,718 bytes; hashes recorded in the ledger). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Binary replacement pending; no narrative, gameplay, game data or release changes.


## 2026-12-03 — Approve encounter 20242 painting

- Recorded creative approval of The First Journey painting in the encounter draft and production ledger. Verified the local 1024 × 1024 opaque RGB WebP (245,906 bytes; hashes recorded in the draft). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Documentation only; binary upload, activation and runtime verification remain pending. No game data or release changes.

## 2026-12-03 — Round 1 Trade specification (documentation only)

- Recorded preservation approval for Hidden Market (20012), added approved The Ember Caravan (20260) specification with Skyforged Ingot (10568) and Appraisal (10569), and updated production tracking. No game data, artwork, mechanics or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Storyspark Tiles icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10443 (512 × 512 RGBA, 78,768 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Combat encounter 20194 specification (documentation only)

- Added approved The Upward Stream specification and artwork handoff in the production ledger. Reuses Verdani Whip and Cleansing Wave; no new solution IDs. No encounter activation, game data, artwork or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Aid encounter 20210 specification (documentation only)

- Added approved The Fractured Hand specification, reserved Mender's Mineral Paste item and artwork handoff in the production ledger. No encounter activation, game data, artwork or deployment changes. ChatGPT (GPT-6.2).

## 2026-12-03 — Approve revised encounter 20241 painting

- Recorded creative approval of the revised A Tale Without an Ending painting in the encounter draft and production ledger, following corrections to the hand gesture and human-looking listener. Verified the local 1024 × 1024 opaque RGB WebP (250,218 bytes; hashes recorded in the draft). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Documentation only; binary upload, solution 10443 artwork, activation and runtime verification remain pending. No game data or release changes.

## 2026-12-03 — Social encounter 20249 specification (documentation only)

- Added approved The Meadow Orchestra specification, reserved item and skill, and artwork handoff in the production ledger. All six new Round 1 Social specifications are recorded. Performance engine support remains pending; no encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-12-03 — Tempestwailer Wildheart painting approval (documentation only)

- Recorded creative approval of the replacement painting for encounter 20023 and verified local 1024 × 1024 RGB WebP (246,060 bytes; hashes recorded in the ledger). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Binary replacement pending; no narrative, gameplay, game data or release changes.


## 2026-12-03 — Firstwork Token icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10442 (512 × 512 RGBA, 75,250 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Social encounter 20242 specification (documentation only)

- Added approved The First Journey specification and recorded its reserved solution and artwork handoff in the production ledger. No encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-12-03 — Aevis Lady painting approval (documentation only)

- Recorded creative approval of the replacement painting for encounter 20058 and verified local 1024 × 1024 RGB WebP (254,734 bytes; hashes recorded in the ledger). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Binary replacement pending; no gameplay, game data or release changes.


## 2026-12-03 — Resonance Pendant icon approval (documentation only)

- Recorded creative approval and verified local WebP for solution 10441 (512 × 512 RGBA, 79,658 bytes) in the production ledger, encounter specification and solution image standard. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model version not recorded). Binary upload pending; no game data, runtime or deployment changes.

## 2026-12-03 — Approve encounter 20240 painting

- Recorded creative approval of The Unfinished Carving's oil painting in the encounter draft and production ledger. Verified the local 1024 × 1024 opaque RGB WebP (246,604 bytes; hashes recorded in the draft). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Documentation only; binary upload, solution 10442 artwork, activation and runtime verification remain pending. No game data or release changes.

## 2026-12-03 — Social encounter 20241 specification (documentation only)

- Added approved A Tale Without an Ending specification and recorded its reserved solution and artwork handoff in the production ledger. No encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-12-03 — Social encounter 20240 specification (documentation only)

- Added approved The Unfinished Carving specification and recorded its reserved solution and artwork handoff in the production ledger. No encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-12-03 — Approve encounter 20233 painting

- Recorded creative approval of the canon-based oil painting for A Name Upon the Wind in the encounter draft and production ledger. Verified the local 1024 × 1024 opaque RGB WebP (250,328 bytes; hashes recorded in the draft). ChatGPT (GPT-6.2) and ChatGPT image generation (exact image model version not recorded). Documentation only; binary upload, solution 10441 artwork, activation and runtime verification remain pending. No game data or release changes.

## 2026-12-03 — Close the racial appearance review

- Recorded creative-confirmed completion of local artwork revisions and reconciled downstream review and roadmap with commit `05798c4` and the final world canon. No image, game data, gameplay or release changes in this documentation pass. ChatGPT (GPT-6.2). Revised image binaries and remaining duplicate cleanup not independently verified on the remote.

## 2026-12-03 — Five new Rokur portraits; 35 old encounter pictures removed

- **Babuni's direction:** the five portraits that had files but no catalog entry should be choosable in game; the 35 encounter pictures nothing used are old and can go.
- **Portraits (`server/game/portraits.json`):** entries 682–686 added as male Rokur Warriors (`avatarRace` 4, `avatarRole` 3, `avatarGenderID` 1, `avatarType` 1): Krogoran (48 gems), Throgion (45), Drakoriks (50), Vrakoriks (53), Krogoriso (52). Race, role and gender were read from the artwork (fire-bodied, unarmed brawlers, matching 679–681); the names follow the existing Rokur stems and the gem prices sit in the range of the other bought portraits — both are Claude's picks, for Babuni to change. 685 and 686 are still on the separate portrait revision list.
- **Encounter pictures (`client/public/game/encounterimages/`):** 35 files deleted (the `im_encounter_…`, `trick_climb_forest_…` and other unreferenced pictures, including the duplicates `2_flytrap_grotto` and `raw_encounter_forest_sylvansanctuary`). No encounter, expansion or code referenced them.
- **Visual review register (`docs/data/racial_visual_review.csv`):** the 35 deleted pictures' rows removed; 682–686 now carry race Rokur and their catalog ID. 685 and 686 keep their "reviewed ambiguity" status (horn-like projections, skull-like face).
- **Verification:** `node scripts/verify-static-game-data.mjs` passes; `npm test` passes (client 55, server 80); the local `/game-data/status` reports 687 portrait entries and the content the client loads ends with 686. Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.89 (2026-12-03, 09:54 UTC).


## 2026-12-03 — Integrate approved creative review into encounter text

- Aligned eleven encounter descriptions (19001, 20011, 20012, 20040, 20041, 20050, 20093, 20134, 20151, 20153, 20192) with approved canon, including portal approach, Magic Source, crystalline seal, Necrobrute, Bonecrusher, sanctuary admission and peoples terminology. Preserved all non-text fields; JSON comparisons passed. Recorded creative resolution and deferred art review. ChatGPT (GPT-6.2). No mechanics, art, runtime tests or deployment changes.

## 2026-12-02 — Complete visual inventory inspection

- Inspected final 35 encounter paintings and matched source blob SHAs ([f2f0bff](https://github.com/babunidev/Morkahja/commit/f2f0bff7c812aa1e392c98ca5c82cfaf0bc9c93a)): 32 compatible, three ambiguous. Reconciled register totals: 923/923 inspected, 861 compatible, 62 ambiguous, zero pending. Updated report and roadmap; creative review remains open. ChatGPT (GPT-6.2). Documentation only; no artwork, assignments, game data, runtime tests or deployment changes.

## 2026-12-02 — Inspect further encounter paintings and seals

- Matched original WebP blob SHAs and recorded 26 compatible and six ambiguous findings ([60a7c7c](https://github.com/babunidev/Morkahja/commit/60a7c7c8da59af5834da4c65a04790cd532d2c0b)). Cumulative 888/923 inspected, 829 compatible, 59 ambiguous, 35 pending. One unregistered painting remains unassigned. Updated report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, assignments, game data, runtime tests or deployment changes.

## 2026-12-02 — Inspect 32 more encounter paintings

- Matched original WebP blob SHAs and recorded 27 compatible and five ambiguous findings ([a2c5242](https://github.com/babunidev/Morkahja/commit/a2c52426d5fce1642db0b97994203b8171939a10)). Cumulative 856/923 inspected, 803 compatible, 53 ambiguous, 67 pending. Fourteen unregistered paintings remain unassigned. Updated report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, assignments, game data, runtime tests or deployment changes.

## 2026-12-02 — Inspect the next 32 encounter paintings

- Matched original WebP blob SHAs and recorded 27 compatible and five ambiguous findings ([d5a6d6a](https://github.com/babunidev/Morkahja/commit/d5a6d6a6cdd0aab7cf37bdbcb3c476516d714e26)). Cumulative 824/923 inspected, 776 compatible, 48 ambiguous, 99 pending. Recorded duplicate Flytrap Grotto blob; both files retained. Updated report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, assignments, game data, runtime tests or deployment changes.

## 2026-12-02 — Inspect 32 additional encounter paintings

- Matched original WebP blob SHAs and recorded 25 compatible and seven ambiguous findings ([49788a4](https://github.com/babunidev/Morkahja/commit/49788a43f15f4f7083bdddd79e59252d9393fd64)). Cumulative 792/923 inspected, 749 compatible, 43 ambiguous, 131 pending. Updated report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, assignments, game data, runtime tests or deployment changes.

## 2026-12-02 — Continue encounter painting inspections

- Recorded individual inspection of 16 pending paintings, source blob SHA checks and 13 linked catalog comparisons ([007aa38](https://github.com/babunidev/Morkahja/commit/007aa389e6a7488618c39e91edcd920c5424626e)). Added 14 compatible and two ambiguous findings; cumulative 760/923 inspected, 724 compatible, 36 ambiguous, 163 pending. Updated review report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, assignments, game data, runtime tests or deployment changes.

## 2026-12-02 — Inspect extra portraits and high-priority encounters

- Individually inspected five unregistered portraits and all 53 remaining high-priority encounter paintings, verified original blob SHAs and compared linked encounters with catalog text. Recorded 47 compatible and 11 ambiguous additional findings in [the register](docs/data/racial_visual_review.csv) ([77d9c46](https://github.com/babunidev/Morkahja/commit/77d9c46d1907ee0bc950c52780fe39d51137f012)). Cumulative 744/923 inspected, 710 compatible, 34 ambiguous, 179 pending. ChatGPT (GPT-6.2). Documentation only; no racial assignments, artwork, game data, runtime tests or deployment changes.

## 2026-12-02 — Complete Aevis portrait audit

- Individually inspected and recorded 169 remaining registered Aevis portraits, matching original WebP blob SHAs. Aevis coverage is 173/173 (158 compatible, 15 ambiguous); all 681 registered racial portraits are now inspected. Cumulative 686/923 inspected, 663 compatible, 23 ambiguous, 237 pending. Noted identical blob for portraits 213 and 218 without changing either entry. Updated [visual register](docs/data/racial_visual_review.csv), review report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, game data, runtime tests or deployment changes.

## 2026-12-02 — Complete Verdani portrait audit

- Individually inspected and recorded 164 remaining registered Verdani portraits and reassessed portrait 9, matching original WebP blob SHAs. Verdani coverage is 168/168 (163 compatible, five ambiguous: 9, 365, 366, 423 and 516). Cumulative 517/923 inspected, 509 compatible, eight ambiguous, 406 pending. Updated [visual register](docs/data/racial_visual_review.csv), review report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, game data, runtime tests or deployment changes.

## 2026-12-02 — Complete Grimnir portrait audit

- Individually inspected and recorded all 137 remaining registered Grimnir portraits, matching original WebP blob SHAs. Grimnir coverage is 168/168 (166 compatible, two ambiguous: 118 and 192). Cumulative 353/923 inspected, 349 compatible, four ambiguous, 570 pending. Updated [visual register](docs/data/racial_visual_review.csv), review report and roadmap. ChatGPT (GPT-6.2). Documentation only; no artwork, game data, runtime tests or deployment changes.

## 2026-12-02 — Continue Grimnir portrait audit

- Inspected 27 additional Grimnir portraits and rechecked IDs 83 and 192 against the original WebP files and registered blob SHAs. All 27 new inspections and 83 are compatible on visible evidence; 192 remains ambiguous. Updated [visual register](docs/data/racial_visual_review.csv), report and roadmap: 216/923 inspected, 213 compatible, three ambiguous, 707 pending. ChatGPT (GPT-6.2). Documentation only; no artwork, game data, runtime tests or deployment changes.

## 2026-12-02 — Complete Rokur portrait audit

- Individually inspected and recorded the remaining 166 registered Rokur portraits (blob SHAs checked); all 172 registered Rokur portraits now assessed as compatible on visible evidence. No discernible ice anatomy or clear visual contradiction found. Updated [visual register](docs/data/racial_visual_review.csv), review report and roadmap. Cumulative 189/923 inspected, 185 compatible, four ambiguous, 734 pending. ChatGPT (GPT-6.2). Documentation only; no artwork, source data, runtime tests or deployment changes.

## 2026-12-02 — Racial canon in game descriptions

- Revised encounter prose (20059, 20066, 20165, 20192), solution descriptions (10169, 10174, 10179, 10180, 10189, 10196), expansion descriptions (1007, 1009, 1010), and four avatar race descriptions. JSON parsed, exact intended field changes checked and committed content read back; avatar source unchanged outside the four description lines. Stonefist Ironwill's female identity confirmed; game text already correct. Added [review report](docs/RACIAL_CANON_REVIEW.md) and 923-asset register (23 inspected; 900 pending). ChatGPT (GPT-6.2). No game mechanics, assets, player data, runtime tests or deployment changes.

## 2026-12-01 — Rokur fire-only anatomy

- Corrected the prose of encounter 20126, Disheartened Rokur, to describe condensed fire and volcanic-looking surfaces rather than the retired anatomy. JSON parsed and compared; other encounter data unchanged. Recorded D-072 and pending visual review. ChatGPT (GPT-6.2). No runtime tests, artwork changes or deployment.

## 2026-11-27 — No browser context menu in the app

- **Babuni's report:** a right-click opens the browser's menu inside the app.
- **Fix (`client/src/ui/protectedImage.ts`):** the global `contextmenu` guard in `useProtectedImages` now blocks the browser menu everywhere in the app, not only on images and backgrounds; text fields (`input`, `textarea`, `select`, `contenteditable`) keep it for copy and paste.
- **Verification:** `npx tsc -b` in `client` clean. Not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.88 (2026-11-27, 13:35 UTC).


## 2026-11-27 — Bots answer Call for help while adventuring, and after a fallen avatar

- **Babuni's report (on beta.87):** three heard the call, nobody came.
- **Cause (production bot log):** at 11:51 UTC only Varrokh was resting; its avatar had fallen in the shift before, so `POST /room/help/respond` was refused with 403 `AVATAR_FAILED`. The bot made a new avatar but did not answer again. Sylvaen and Thalyss were adventuring and only looked for calls while resting, although the server invites them (a solo room does not count as busy).
- **Fix (`server/scripts/bot-adventurers.ts`):** an adventuring bot looks for a pending call every 5 s between encounters, leaves its room and joins. A call refused because of a fallen avatar is answered again after making a new avatar; any other refusal (e.g. `ROOM_FULL`) marks that call so it is not retried.
- **Verification:** local run with a scripted caller in a fresh room: the resting Varrokh joined within a second and Thalyss left its adventure to join (first run); in the second run Sylvaen and Thalyss joined; the third bot got `ROOM_FULL` once (a room holds three). Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.88 (2026-11-27, 13:35 UTC).


## 2026-11-27 — Social encounter 20233 specification (documentation only)

- Added approved A Name Upon the Wind specification and recorded its reserved solution and artwork handoff in the production ledger. No encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-11-27 — Wordkeeper's Stone artwork approval (documentation only)

- Recorded creative approval and local WebP verification for solution 10440 in the production ledger, encounter specification and solution image standard. Asset upload remains pending; no game data, artwork files or deployment changed. ChatGPT (GPT-6.2); ChatGPT image generation (exact model version not recorded).

## 2026-11-27 — Encounter 20232 painting approval (documentation only)

- Records creative approval of Where Two Roads Meet and local verification of `where_two_roads_meet.webp` (1024 × 1024 RGB WebP, 254936 bytes). Binary upload pending; no game data, runtime or deployment changes. ChatGPT (GPT-6.2); ChatGPT image generation (exact image model not recorded).


## 2026-11-27 — Results keep running behind panels; bot adventurers freed and on shifts (D-071)

- **Babuni's direction:** opening the Inventory during a reward must not pause it; after a long stay in the Inventory the rewards should be ready to collect at once. The bots must be freed, know the level-up, and play in shifts so they are often free to be called: Varrokh 7 min play / 7 min rest, Sylvaen 9 / 5, Thalyss 5 / 9.
- **Results (`ResultBlock.tsx`, `rewardFlyAnimation.ts`):** the result's sequence (spent solution and dice flights, rewards emerging, level-up choices) now starts from `resultStarted` (result visible and faded in) instead of `resultShown`, which also required no panel to be open; before, the Inventory, Skillbook, Lore, avatar overview or map held the whole sequence and restarted it on closing. While a panel covers a result, `setResultBehindPanel` hides its flyers (`[data-morkahja-icon-flyer]`), which keep flying and show again when the panel closes. The lore gem's flight to the avatar badge (`overPanels`) stays visible. Collecting and Continue still need the panel closed.
- **Bots (`server/scripts/bot-adventurers.ts`):** cause of the stuck Varrokh on production: its room listed a level-up offer on a normal result, and the bot retried `POST /room/level-up/choice` (409 `INVALID_ROOM_STATE`) every 3 s instead of pressing Continue. The bot now chooses a level-up reward only in the `system_event` itself and presses Continue when the choice is refused with 409. Behaviors `always`/`helper`/`drift` replaced by clock-based shifts in a staggered 14-minute cycle (Varrokh plays minutes 0–7, Sylvaen 5–14, Thalyss 7–12), so at least one bot is always adventuring and one resting; a shift ends after the current encounter; while resting every bot answers Call for help. `BOT_SHIFT_SCALE` shortens the shifts for testing; `DRIFT_ROUNDS`/`DRIFT_REST_MINUTES` removed.
- **Verification:** `npm run release:check` passed (client 55/55, server 80/80). Bots run twice against the local backend with fresh test accounts in the session scratchpad: level-ups chosen and continued, and with `BOT_SHIFT_SCALE=0.1` all three alternated play and rest for about 3 minutes without an error (a first run showed the bots leaving a paused solo room every tick during rest, fixed). Answering Call for help not exercised. The legacy stuck room itself could not be reproduced locally. The Inventory change was not tried in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.87 (2026-11-27, 10:43 UTC); on production no 409 errors since the bots restarted, Varrokh played from 10:49 without a stuck report.


## 2026-11-27 — Messages at the top lead into their menu (D-070)

- **Babuni's direction:** a tap on a message at the top should open the matching content: the Soul Link message the Soul Link, the support message Expansions or the dice, and so on for every message shown there.
- **Server:** new `openMenuAction` (`{ type: 'open_menu', menus }`, targets `soul_link`, `expansions`, `dice_shop`, `settings`) on Scribes entries, from `resolveOpenMenuAction` in `gameEventService.ts`, for the player's own messages: Soul Link message → `soul_link`; support message and received gems → `expansions` or `dice_shop`; opened homeland → `expansions`; key reminder → `settings` (where the key is downloaded).
- **Client:** the Scribes toast in `App.tsx` becomes clickable on the dashboard and opens one of the menus at random through `Dashboard`'s new `menuRequest` prop; `FriendsOverlay` (`startWithSoulLink`) and `ExpansionsOverlay` (`startWithDiceShop`) open their Soul Link or dice shop on top at once. In the Scribes feed the same entries get a button per menu (Soul Link, Expansions, Dice, Settings). During an encounter the toast stays a plain message, since the dashboard menus are not there.
- **Verification:** `npm run release:check`: client 55/55; server 79/80 on the first run (`roomService.test.ts:621` got a `system_event` instead of `active_encounter`, a random next encounter; passed three times alone and in a full server rerun 80/80). New `server/src/services/messageMenuLinks.test.ts`. Typecheck clean. Not seen in the browser. Claude Code (Claude Opus 5.5). **Released** in 0.9.0-beta.87 (2026-11-27).


## 2026-11-27 — Dashboard updates by change signal instead of fixed polling (D-069)

- **Babuni's direction:** asked how heavy Morkahja is on the server and whether a WebSocket would help; approved the proposed first two steps (pause polling in a hidden tab, replace the 5–10 s polls with a waiting request). SSE/WebSocket deferred.
- **Server:** new `server/src/db/playerChanges.ts` (per-player and feed counters, in-process like `roomChanges.ts`) and `GET /player/changes?boot=&player=&feed=` (`playerChangesController.ts`), which answers at once if the counters differ or the boot id changed, otherwise on a change or after 25 s. Signals: `setPlayer`, `setAvatar`, `deleteAvatar`, `setProgression` (direct and after COMMIT in `withDocumentTransaction`), `setRoomInvitation` (to the invited player), `saveAchievementProgress` (only when rank, progress or unlock really changed, since reading achievements re-saves some), `appendGameEvent` (global/friends events wake the feed, others their player). New `setPlayer` option `quiet` for bookkeeping writes; used by the session heartbeat and `touchPlayerInteraction`.
- **Client:** new `client/src/api/playerChangesWatcher.ts` (testable core) and `playerChanges.ts` (one watcher per page). The achievement/Scribes toast check and help invitations in `App.tsx`, the Scribes and achievement markers in `Dashboard.tsx`, and the open Scribes feed in `ActivityFeedOverlay.tsx` refresh on a signal instead of every 5 or 10 s. No requests in a hidden tab, one refresh of everything on return, a 60 s safety refresh while visible, feed refreshes at least 3 s apart. `fetchAchievements` and `fetchRecentActivity` share one in-flight request, so App and Dashboard no longer fetch the same thing twice.
- **Verification:** `npm run release:check` passed (client 55/55, server 79/79). New tests `server/src/db/playerChanges.test.ts` (against local PostgreSQL) and `client/src/api/playerChangesWatcher.test.ts`. Local backend restarted; `/player/changes` answers 401 without a session on :3000 and through Vite (on 5174, as 5173 was held by another project). Toasts and markers not yet seen in the browser. Claude Code (Claude Opus 5.5).
- **Limitations:** signals are in-process (single PM2 process); a write through a transaction's raw `query` is not announced and waits for the 60 s safety refresh. **Released** in 0.9.0-beta.87 (2026-11-27); `/Morkahja/api/player/changes` answers 401 without a session on production.


## 2026-11-27 — Social encounter 20232 specification (documentation only)

- Added approved Where Two Roads Meet specification and recorded its reserved solution and artwork handoff in the production ledger. No encounter activation, game data or artwork changes. ChatGPT (GPT-6.2).


## 2026-11-27 — Clarify dynamic rarity action counts (documentation only)

- Clarified that effective difficulty N requires N actions through reusable/refillable solution slots or dice; no four-action design cap. Updated rarity handoff and management records. ChatGPT (GPT-6.2).


## 2026-11-27 — Dynamic encounter rarity direction (documentation only)

- Replaced fixed encounter rarity and difficulty quotas with an approved 5% chance of a rare appearance at +1 effective difficulty, with increased rewards and a distinct frame. Authored Vale difficulty is 1. Added developer handoff; no game data or runtime changes. ChatGPT (GPT-6.2).


## 2026-11-27 — Revised encounter production allocation (documentation only)

- Recorded 47 existing and 73 new geographic encounters needed at the unchanged 120 target. Flagged later Combat/Trick reservations for reconciliation; no new IDs, reclassifications or game data changed. ChatGPT (GPT-6.2).


## 2026-11-26 — six essence charges, Soul Link sharing and welcome gift, the expansion unlock card, Alpha Player explained (D-068)

- **Released** in 0.9.0-beta.86 (2026-11-26, 11:32 UTC).
- **Babuni's direction:** the game is too hard, so start with six essence charges and return with two of each god; a Share button for the Soul Link's direct link; a Soul Link message in the dashboard's message pool, never during play; Aetherion as the welcome gift for players who come through a Soul Link; a real unlock moment for an expansion (red LOCKED band, green UNLOCKED, then read, Proceed); soul links also count toward Alpha Player, with a "?" that explains it; the inviter's name when opening an invite; a list of everyone linked to you.
- **Essences (`shared/src/deathEncounter.ts`, `server/src/services/inventoryService.ts`):** `ATRANOR_ESSENCE_CHARGES` 1 → 2 (dice return, Atranor item and gem sacrifice); new `STARTING_ESSENCE_CHARGES = 2` for a new avatar's three own-god essences. Existing avatars are unchanged. The portrait shows five essence slots, so the sixth charge sits in the Inventory.
- **Soul Link gift (`soulLinkGift.ts`):** on the gift day the newcomer is granted Aetherion (1004) in the same transaction, recorded as `soulLink.welcomeGift` (`aetherion` or `owned`); after commit the inviter gets a Spiritguide point and `ALPHA_PLAYER_POINTS_PER_SOUL_LINK` (5) Alpha Player points. Alpha progress moved to `alphaPlayerProgress.ts` (`addAlphaPlayerProgress(playerId, amount)`); level-ups and deaths still add 1.
- **Soul Link window (`SoulLinkOverlay.tsx`):** Share button (`navigator.share`, else clipboard, "Link copied"); new texts saying what both sides receive; today's progress for your own link ("Today: you 17/42 · Ayla 42/42", or "Gift delivered"); the list **Souls linked to you**. `GET /player/soul-link` now returns `linkedSouls`, `encountersToday` and `encountersRequired` (`getSoulLinkStatus`, `listSoulLinkers`).
- **Invite landing:** public `GET /player/soul-link/invite?inviter=` (before the auth middleware, under the sign-in rate limit) returns the inviter's name; the sign-in screen shows "… invites you to Morkahja …". The join toast mentions Aetherion.
- **Expansion unlock card (`ExpansionUnlockReveal.tsx`):** single-expansion unlocks (gems, Stripe single purchase, Homecoming, welcome gift) add the id to `pendingExpansionReveals`; the dashboard polls `GET /player/expansions/reveals` (every 15 s and right after a gem unlock) and shows one card at a time; Proceed calls `POST /player/expansions/reveals/seen`. Bundles add no card. With reduced motion the card opens readable.
- **Alpha Player:** visible from the start while not sealed; the card's "?" (`HelpTip`, follows the Tips setting) explains points, ranks, gems and the first-100 rule; the label shows "N of 100 Legendborn places left" (`legendbornPlacesLeft` in the achievement DTO).
- **Daily message pool:** `support_appreciation_nudge` carries `topic` `support` or `soul_link` (random each day; Soul Link text and the Spiritguide icon); the client holds it back during an encounter and shows it in the dashboard.
- **Defaults chosen by the AI** (Babuni said "go ahead" without picking): 5 Alpha points per link; nothing extra when the newcomer already owns Aetherion; the whole pool dashboard-only; existing avatars not topped up.
- **Verification:** `npm run release:check` passed (client 54/54, server 78/78); `tsc -b` clean; no new ESLint errors in the changed client files (older ones in `App.tsx`, `OnboardingGateway.tsx`, `SoulLinkOverlay.tsx` remain). New and updated tests: `initialInventory.test.ts` (six starting charges), `soulLinkGift.test.ts` (Aetherion, reveal queue, Proceed, `owned`, Alpha 5 and 10 points, Soul Link status), Atranor tests now expect two charges per god. In the local game with seeded test players (removed afterwards): the sign-in screen with the inviter's name (phone 390×844), the unlock card's three phases and Proceed (phone), the Soul Link window with Share, both texts and two linked souls (desktop 1280×800), Share copying `…/?soul=<id>` with "Link copied", and the Alpha Player "?" text. Screenshots `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-soul-*.png`, `…-expansion-unlock-*.png`, `…-alpha-player-help-desktop.png`. Not seen: a phone's share menu, a gift day reached in play, a Homecoming or Stripe unlock showing the card. Claude Code (Claude Opus 5.5).
- **Known limitation:** Alpha Player progress is still saved by read–modify–write without a row lock; a level-up and a soul-link gift at the same moment could lose points.

## 2026-11-26 — Fix: "Free slot" tag after collecting a reward with both slots filled (released in 0.9.0-beta.85)

- **Babuni's report:** the "Free slot" tag showed after picking a solution although no slot was free.
- **Cause:** `inventoryWithCollected` (`client/src/ui/game/collectedInventory.ts`) shows a collected reward before the server commits it, from a copy of the inventory that left out `equipped`. While a collected reward was on screen, both slots looked empty, so the tag (and the card's empty slots) appeared until the next encounter.
- **Fix:** the copy keeps the equipped items. New test in `collectedInventory.test.ts`. Claude Code (Claude Opus 5.5).
- **Verification:** the test file passes (6/6); the full release check is in the beta.85 release entry. A pick of a solution in the local game did not show the tag before or after the fix; the collected-reward case was found in the code, not reproduced on screen.

## 2026-11-26 — specializations only for skills the avatar has, and a free change for each new type

- **Released** in 0.9.0-beta.85 (2026-11-26, 08:57 UTC).
- **Babuni's direction:** a specialization can be chosen only for a type of skill the avatar has, so at the start only the types of its random starting skills. Every new one it gets gives a free change; they add up ("Free ×7").
- **Rules (`shared/src/specialization.ts`):** `heldSpecializationTypes` (skills with a charge left), `choosableSpecializations` (held types plus the current one, which stays even when its skills run out), `specializationFreeChanges` (stored free changes plus every held type the avatar has not had before). The first choice stays free; a change uses a free change first and otherwise costs 1 gem. The avatar remembers the types it has had (`specializationTypesSeen`), so a type lost and found again gives no second free change.
- **Server:** `chooseAvatarSpecialization` reads the authoritative inventory row in the same transaction, refuses a type the avatar holds no skill of (`SPECIALIZATION_NOT_HELD`), and stores the seen types and the remaining free changes with the choice. New avatars record their starting types; at start-up, avatars without a record get one from what they hold now (`syncSpecializationProgressForAllAvatars`), so existing avatars earn free changes only for types new from then on. The avatar data carries `specializationFreeChanges`.
- **Client:** the picker shows only the choosable types, with a line "Only the types of skill … has. Every new type of skill gives a free change." and "Free change · N left" in place of the gem cost; the avatar card's button reads "Change · Free ×N". The "?" text says the same.
- **Interpretation to check:** "a new one" is read as a new *type* of skill (a new specialization becoming available), not every new skill.
- **Verification:** `npm run release:check` passed (client 53/53, server 78/78; `specializationService.test.ts` rewritten for held types, free changes, lost-and-found types, the start-up record and new avatars). In the local game with a new test avatar (desktop 1280×800): the first picker offered Find, Heal and Nurture only; after two new skill types were added to its inventory in the local database, the card read "Change · Free ×2", the picker showed the two new types, and changing to Climb left one free change and no gem spent. Screenshots `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-specialization-held-*.png`. A skill found in real play was not seen. Claude Code (Claude Opus 5.5).

## 2026-11-26 — one size for every solution picture

- **Released** in 0.9.0-beta.85 (2026-11-26, 08:57 UTC).
- **Babuni's direction:** every solution, on phone and desktop, the same size as in the Inventory, and the equipment slots the same size as well.
- **Before (measured in the local game, 1280×800 / 390×844):** in-game Inventory and encounter row 78 / 70 px; the menu's item picker 106 / 68; equipment slots 57 / 58 in the starting-equipment frame, 92 / 62 on the menu's avatar card, 72 / 64 on the in-game card; level-up choices and result rewards 64 design px, lost items 52 (an essence 60).
- **Change:** `client/src/ui/common/solutionSize.ts` derives one size from the in-game Inventory (the encounter art's width, five pictures, the grid's gap and side padding) and sets it as a CSS variable on the document (real pixels, following the stage's scale) and on the game stage (design pixels; `PortraitStage.tsx`). Equipment slots (`AvatarPartyDetailsCard.tsx`), the level-up choices (`LevelUpChoiceBar.tsx`), result rewards and losses (`ResultBlock.tsx`) use it; the menu's item picker (`AvatarSelectionPanel.tsx`) is as wide as the in-game Inventory, so its grid gives the same size. The encounter row keeps its own fit to its layer (69 px on a 390 phone). The small essence circles around the avatar portrait are not solution slots and stay as they were.
- **Verification:** `npm run release:check` passed (client 53/53, server 78/78); `tsc -b` clean. Measured again in the local game with new test avatars: every solution picture and equipment slot 78 px at 1280×800, 70 at 390×844 (encounter row 69), 105 at 1920×1080. Screenshots `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-sizes-before-*.png` and `…-sizes-after-*.png`. Level-up choices and result rewards were not seen on screen. Claude Code (Claude Opus 5.5).

## 2026-11-26 — starting equipment in a small frame, and a quiet "Free slot" tag

- **Released** in 0.9.0-beta.85 (2026-11-26, 08:57 UTC).
- **Babuni's direction:** a new player did not understand the item picker that opened straight away. Show the two slots first, in a small frame with a short explanation and the "?", titled like "choose your starting equipment", where the slots can be tapped. In the game, no popup when an item is used up: a small "Free slot" notice on the avatar that blinks a little, so players notice it by themselves; when they open the avatar card, the notice moves from the avatar to the free slot and hovers and pulses there.
- **Main menu (`StartEquipmentPanel.tsx`, `AvatarSelectionPanel.tsx`):** after the specialization, if a slot is free and an item could fill it, the frame **Choose your starting equipment** shows both slots with an explanation, the Equipment "?" and a hint line. Tapping a free slot opens the inventory ("Choose an item · slot N"); after picking, the frame shows again with that item in its slot. **Continue** goes on to the avatar card with Play. The inventory no longer opens by itself, and the next slot no longer asks on its own.
- **In the game (`GameEnvironment.tsx`, `PartyZone.tsx`, `AvatarPanel.tsx`):** the automatic inventory after an item broke is removed. While a slot is free and an item could fill it, a **Free slot** tag in the Morkahja colours blinks softly at the top of the local avatar. Opening the avatar card moves it: the tag flies from the avatar to the free slot and keeps hovering and pulsing on the slot's lower edge. The card's notice line says "Your equipped item is used up. Tap the free slot to equip a new one." after an item ran out in play, otherwise "A slot is free. Tap it to equip an item." The main-menu avatar card shows the same tag on its free slot.
- **Shared pieces:** `FreeSlotTag.tsx` (`FreeSlotAvatarTag`, `FreeSlotSlotTag`); `EquipmentSection` and `OverviewEquipment` take `freeSlotIndex`. With reduced motion the tag neither blinks nor flies.
- **Verification:** `npm run release:check` passed (client 53/53, server 78/78); `tsc -b` clean; ESLint clean on the two new files, no new errors in the changed files. In the local game with new test avatars (desktop 1280×800 and phone 390×844): the frame after the specialization, one slot filled through the inventory and back to the frame, Continue to the card, then in the game the tag on the avatar and its flight into the card's free slot, measured frame by frame and in a mid-flight screenshot (`~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-start-equipment-*.png`, `…-free-slot-*.png`). An item actually running out in play, and with it the "used up" wording, was not seen. Claude Code (Claude Opus 5.5).

## 2026-11-26 — before the world, choose a specialization and equip two items

- **Released** in 0.9.0-beta.85 (2026-11-26, 08:57 UTC).
- **Babuni's direction:** after creating an avatar, tapping it to enter the game first asks for a specialization, then for two items to equip; the item question comes back whenever an equipment slot is empty, for example after an item broke. Simple, a small picker is enough.
- **Main menu (`AvatarSelectionPanel.tsx`):** tapping the active avatar opens the specialization picker first if it has none; after choosing (or Back), the inventory opens as "Equip an item · slot 1", then "· slot 2", for each empty slot an item in the inventory can fill; then the avatar card with Play. Closing a picker skips that step. An avatar with a specialization and both slots filled opens its card directly, as before.
- **In the game (`GameEnvironment.tsx`):** when an equipped item breaks, the next encounter opens the inventory as "An item broke · equip another" for that slot, if another item can fill it; picking one equips it and closes the inventory without opening the avatar card.
- **Helper:** `nextEmptyEquipSlot` (`client/src/ui/avatar/equipmentSlots.ts`) with `equipmentSlots.test.ts`.
- **Verification:** `npm run release:check` passed (client 53/53, server 78/78). In the local game a new Verdani test avatar got the specialization picker first, then the two item questions, then its card with both items and Play (`~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-prompt-*.png`). The in-game question after a broken item was not seen in the browser (an item has to run out in play). Local backend and Vite restarted. Claude Code (Claude Opus 5.5).

## 2026-11-26 — Backups are downloaded, not kept on the server

- **Babuni's direction:** no more backups on the server; download them to the computer instead.
- **Change (server tool `morkahja-deploy`, outside the repository):** `backup` now prepares one download only; `prune` removes old server-side copies and, after a release, the uploads. Rollback keeps working (it never restored the database). The new tool is staged on the server for Babuni to install with `sudo`. Today's uploaded release files (326 MB) were removed. Documented in `docs/DEPLOYMENT.md`. Claude Code (Claude Opus 5.5).
- **Verification:** `bash -n` syntax check; checksum of the staged file matches (`f88bd7d5…`). Not yet run on the server.

## 2026-11-26 — Released: 0.9.0-beta.84

- **Released** 2026-11-26 at 06:26 UTC, approved by Babuni ("I guess we can release it like that now"): `main` at `3e85a44c`, frontend `20261126-062614`, backup `20261126-062610`. It carries every entry below down to the beta.83 release: the regional expansions and coming-soon lands, the Evergrove review and the Grimnir Vault in Celesterra, all six Climb conversions, Homecoming with the three open homelands and their messages, nine Find with all eight letters (MORKAHJA), the bundle rule, the Vale's weather as a stand-in and the avatar-card fix. Live script contains `0.9.0-beta.84`; see `docs/DEPLOYMENT.md`.
- **Version and patch notes:** 0.9.0-beta.84 in every `package.json`, `package-lock.json` and `PatchNotesOverlay.tsx` (`3e85a44c`).

## 2026-11-26 — nine Find, the Vale's weather as a stand-in, a message for each opened homeland

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** Find should be nine, of course; play the Vale's weather in every land without its own recordings for now; after the Homecoming achievement, show a separate notification for each homeland it unlocks.
- **Nine Find:** a seeded random draw brought 20001 Lovely Meadows and 20002 Enchanted Glades back from 1999 "Set aside" to the base game. Set aside now: 20003, 20069, 20072, 20111. The base game has 45 random encounters, nine of them Find, all eight letter encounters among them.
- **Weather:** `ambiancePackForLand` (`client/src/ui/music/ambianceLibrary.ts`) plays a land's own recordings, or the Vale's (pack 0) while it has none: the homelands, the coming regions and Urcogor. Keldor, Everwinter, Aetherion, Atranor and the level-up keep their own. Before, such a land faded the bed out.
- **Homeland message:** when Homecoming opens a homeland, a private Scribes entry follows the achievement: "Celesterra, the homeland of the Aevis and the Grimnir, is unlocked. You can now travel there." (`homeland_opened`, `recordHomelandOpenedEvent`). It shows as a toast after the achievement toast has gone, one homeland per toast.
- **Ledger:** review rows for 20033 Wild Bloodfang (proposed Combat; a fourth Nagar charge to distinguish) and 20191 Slumbering Ogru (proposed nonviolent Ambush, Shadowstep Boots, as Veilwalker).
- **Verification:** `homecoming.test.ts` checks one private message per homeland, in order, and its wording; `regionalExpansions.test.ts` nine Find; `ambianceLayout.test.ts` the Vale's weather for lands without recordings. `npm run release:check` passed (client 52/52, server 78/78). Local backend and Vite restarted. Claude Code (Claude Opus 5.5).

## 2026-11-26 — Ethereal Glades carries the missing R

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's finding:** the letter clues spell MORKAHJA, but the R was missing. No encounter, archive or Git history ever had one. Babuni's direction: add it to one of the Find encounters without a letter, written creatively into the text.
- **Change (20090 Ethereal Glades):** one new paragraph after the pale radiance spreads over the forest floor: "Where it reaches a flat stone half-sunk among the flowers, the glow settles into old grooves worn almost smooth. For a moment they shine clearly, as if lit from within: a single carved letter, R." The rest of the text, the slots, the picture and the reward are unchanged; the painting already has a large mossy stone among glowing flowers. The base game now holds all eight letters: M (20087), O (20086), R (20090), K (20084), A (20081), H (20083), J (20085), A (20089).
- **Verification:** `regionalExpansions.test.ts` reads the carved letter of each of the eight encounters and checks that they spell MORKAHJA and stay in the base game. `npm run release:check`: static data, typecheck, build and client 52/52 passed; server 77/78 on the first run, where `roomService.test.ts` failed once while the local backend was running against the same database; it then passed three times on its own and the full server suite passed 78/78. Local backend and Vite restarted. Claude Code (Claude Opus 5.5).

## 2026-11-26 — Developer report for 00 Management

- `docs/REPORT_DEVELOPMENT_2026-11-26.md`: the day's results, catalog counts, Babuni's decisions D-063 to D-066, commits, tests actually run and open items. Documentation only. Claude Code (Claude Opus 5.5).

## 2026-11-26 — six Find encounters set aside; Fey Greens is Verdani work; every region decided (D-066)

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the base game has too many Find encounters: set six aside at random, so they are never drawn but can come back when the base game grows; every encounter with a letter in its text stays in the base game. Fey Greens' sanctuary is Verdani work, not faun. The region placements are decided, so they are no longer "review".
- **Set aside:** a seeded random draw among the seven Find encounters without a letter clue set aside 20001 Lovely Meadows, 20002 Enchanted Glades, 20003 Fae Pastures, 20069 Celestial Fields, 20072 Tranquil Wilds and 20111 Young Redeye; 20090 Ethereal Glades stays. They are in the new catalog entry 1999 "Set aside" (inactive, not listed, no price), unchanged otherwise and still at their Vale places on the map. All seven letter encounters stay: 20081 A, 20083 H, 20084 K, 20085 J, 20086 O, 20087 M, 20089 A. The base game's random pool is now 43 encounters; Trick in the base game: Find 7, Climb 6, Open Lock 3 (plus 20084 classified Travel).
- **Fey Greens (20068):** "faun craftsmanship" became "Verdani craftsmanship", as the world archive's Vale landmarks have it.
- **Regions decided:** `docs/CONTENT_EXPANSION_ASSIGNMENTS.md` lists every row as "Region decided by Babuni (2026-11-26)" with its final land (the eight changed rows name what they replaced) and the current counts; `docs/data/encounter_locations.csv` marks the 79 rows "Approved region" ("the exact point on the map is a placement, not canon").
- **Verification:** `regionalExpansions.test.ts` checks the set-aside group is never drawn and every letter encounter is in the base game; `npm run release:check` passed (client 52/52, server 78/78). Local backend and Vite restarted. Claude Code (Claude Opus 5.5).

## 2026-11-26 — Travel's random pick tested for every land

- **Babuni's direction:** whenever I travel, the encounter must be a random one from the pool of the land I travel to.
- **Finding:** already so: `selectEncounterInExpansion` draws at random from the destination expansion's encounters (ids from 20001, held ones excluded), skipping recently played ones while others are left. No code changed.
- **Test:** `regionalExpansions.test.ts` now checks, for the Vale, Keldor, Everwinter, Aetherion and the three homelands, that a trip can give each encounter of the pool, never one from elsewhere, and skips a recent one. Server suite passes. Claude Code (Claude Opus 5.5).

## 2026-11-26 — earned homelands are open to play

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's report:** with Homecoming earned, travel to the homeland did not work; the encounters already there should be playable now.
- **Cause:** the three homelands were still inactive ("coming soon"), and since D-063 an inactive expansion stays closed even to an account that owns it.
- **Change:** 1007 Evergrove, 1009 Celesterra and 1010 Fyrskar are active (`server/game/expansiondata.json`). Whoever earned one through Homecoming, or owns a bundle, draws its encounters by chance and can travel there (a tenth of its gem price: 8 gems for Evergrove and Celesterra, 5 for Fyrskar). Everyone else sees "You have not unlocked …" and the Homecoming card; gems still cannot buy a homeland. Existing encounters: Evergrove 3, Celesterra 8, Fyrskar 7. No regional ambiance recordings exist for them yet, so their weather bed fades out there. The other seven regions stay coming soon.
- **Verification:** `regionalExpansions.test.ts` updated (the homelands open, an earned Evergrove adds its encounters to the draw and to travel, the other regions stay closed); `npm run release:check` passed (client 52/52, server 78/78). In the local game a new Verdani test account with Evergrove earned travelled there for 8 gems and arrived at 20053 Exhausted Verdani with the Evergrove plate (`~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-homeland-travel-*.png`). Local backend and Vite restarted. Claude Code (Claude Opus 5.5).

## 2026-11-26 — Homecoming shows the way to 100; first title Rootseeker

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** each rank title is worn as an avatar title, so the first should not be named like the achievement; show the progress toward the first 100 encounters from the first encounter on.
- **Change:** rank 1 is now **Rootseeker** (then Hearthfriend, Child of Morkahja). The panel's bar counts the encounters of the account's best avatar whose homeland is still closed, 0–100 (`loadHomecomingState`), shown as "37 / 100 encounters with one avatar", with "· 1 of 3 homelands" once one is earned, and "Every homeland reached" at the end; it appears after the first encounter. The rank still counts homelands.
- **Verification:** `homecoming.test.ts` extended (99 of 100 shown before the first homeland, nothing on the way when no avatar can open another); `npm run release:check` passed (client 52/52, server 78/78). In the local game, a new Grimnir test avatar set to 37 encounters showed the Homecoming card with "37 / 100 encounters with one avatar" (`~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-homecoming-progress-desktop.png`). Local backend and Vite restarted. Claude Code (Claude Opus 5.5).

## 2026-11-26 — Find-to-Climb Round 2

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** apply the second three Climb conversions.
- **Change:** 20080 Dreamy Valley, 20071 Arcane Meadows and 20088 Mesmerizing Hillsides carry the prose of `docs/CLIMB_CONVERSIONS_ROUND_2.md`; slot B Faewoven Ladder 10167, Seeker's Grapnel 10211 and Climbing Gear 10071 with any climbing item (type 14) as fallback, slot C any Climb skill (13), subtype Climb; elements kept (Arcana, Nature, Air) and protected in `scripts/assign-encounter-element-subtype.mjs`. The base game now has six Climb encounters; Find 15, Open Lock 3. Ledger updated.
- **Verification:** `npm run verify:static-data` and `npm run release:check` passed (client 52/52, server 78/78). Claude Code (Claude Opus 5.5).

## 2026-11-26 — Homecoming opens the three homelands (D-065)

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** Evergrove, Celesterra and the Fyrskar Mountains are not bought but earned: one avatar that has played 100 encounters opens its people's homeland, once. A visible achievement with three ranks; existing avatars count, progress counts from now; homelands can only be earned, or come with the complete package, which is not offered yet. The other seven lands stay gem-bought.
- **Achievement:** `homecoming` (`server/src/domain/achievements/homecomingAchievement.ts`, `homecomingProgress.ts`), ranks Homecoming, Hearthfriend, Child of Morkahja for one, two and three homelands; icon the unused `im_glyph_monthly_reward.webp`. After each played encounter the avatar's own count is checked; at 100 its race's homeland joins the account's expansions and `homecoming` on the player records it, under the player row lock, so it counts once. At every server start each avatar that already has 100 encounters earns its homeland. Like every other chain, each rank adds 1 gem to the Hearth Blessing (up to 3).
- **Catalog:** `mExtensioHomelandOf` on 1007 Evergrove (Verdani), 1009 Celesterra (Aevis, Grimnir) and 1010 Fyrskar (Rokur). Unlocking a homeland with gems is refused (`HOMELAND_NOT_FOR_SALE`); its gem price remains only for the travel cost. The Expansions menu shows "Homeland. Opened by Homecoming: 100 encounters with a Verdani" and no unlock buttons; the achievement panel counts homelands.
- **Tests:** new `homecoming.test.ts` against local PostgreSQL: 99 encounters are not enough, 100 open Evergrove once even with two parallel checks, Celesterra opens for a Grimnir and not again for an Aevis, the start-up check gives a Rokur with 230 encounters Fyrskar, three ranks, gems refused. `npm run release:check` passed in full (client 52/52, server 78/78). Expansions menu checked in the local game (`~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-homecoming-shop-*.png`). Claude Code (Claude Opus 5.5).

## 2026-11-26 — the in-game avatar card shows what was used again

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's report:** what was used in this encounter no longer showed on the avatar card in the game.
- **Cause:** since the card gained the specialization line and the statistics row, the "Used" and "Roll" sections sat below the card's visible height, in a scroll area without a scrollbar; at 1280 × 800 only "Used" peeked out, with a doubled divider above it.
- **Fix:** `ChoiceDetailSections` has a `columns` layout, used by the in-game card (`GameEnvironment.tsx`): Used and Roll side by side in one row under the statistics, without their own dividers. The avatar tooltip in the round keeps the stacked layout.
- **Checked in the local game** (headless Chromium, new test players, a dice roll, 1280 × 800 and 390 × 844): "Used Dice" and "Roll 13" visible next to each other above the card's bottom row. Client typecheck and build passed. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-used-in-overview-*.png` (the first two show the problem and a layout attempt). Claude Code (Claude Opus 5.5).

## 2026-11-26 — placements decided, ten regions listed as coming soon, bundles own every expansion, Climb Round 1 (D-064)

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** do the Evergrove review as recommended; the Grimnir Vault goes to Celesterra, the Grimnir homeland, with its text fitted; the Climb drafts are good to go; set gem prices by comparing the lands' sizes against Aetherion (small), Everwinter (medium) and Keldor (big), note how many encounters each should hold, and list the regions as not available yet, with artwork if possible and no money price; bundle buyers get every expansion, also later ones.
- **Placements (`8491dd82`):** 20010, 20016, 20021, 20024 and 20029 to Eldertree Forest (1005, now 27 encounters); 20033 Wild Bloodfang and 20191 Slumbering Ogru back to Ethera's Vale (49 random base-game encounters); Evergrove keeps 20053, 20064 and 20125. 20009 Grimnir Vault to Celesterra (1009), its text now set "high in the mountains of Celesterra" below a drifting Grimnir Skyland instead of Deepstone Hollow near Everwinter; nothing is held any more. New map points inside each land. World archive (MorkahjaWorld `4ab7c82`): the vault's account moved to Celesterra's page, Deepstone Hollow points to it, the Verdani Casket lies in Eldertree Forest.
- **Climb Round 1 (`77f4aaee`):** 20068 Fey Greens, 20005 Seraphic Plains and 20004 Mystic Grass carry the approved prose of `docs/CLIMB_CONVERSIONS_ROUND_1.md`, slot B their climbing item (Faewoven Ladder 10167, Seeker's Grapnel 10211, Climbing Gear 10071) with any climbing item (type 14) as fallback, slot C any Climb skill (13), subtype Climb; their elements and subtypes are protected in `scripts/assign-encounter-element-subtype.mjs`. Round 2 drafts (20080, 20071, 20088) in `docs/CLIMB_CONVERSIONS_ROUND_2.md`, not applied.
- **Coming soon (`eece25b3`):** the ten regions are in the Expansions menu, still inactive, with a gem price only: big lands 75 gems with about 40 encounters planned (Evergrove, Celesterra, Swamp of Karrhu), medium 50 with about 20 (Eldertree, Frostwind, Emberfrost, Fyrskar, Ohgar, Rocky Tundra), small 25 with about 10 (Shattered Peaks). Shop texts from the world archive. Banners are cut from each land's own encounter painting (1456 × 816 WebP in `client/public/UI/03_DASHBOARD/expansions/`), stand-ins until real artwork. A coming-soon card now shows its gem price; the static check requires the banner files.
- **Bundles (`c6461366`):** `bundle_expansions_all` and `bundle_complete` grant every expansion in the catalog and mark the account `allExpansions`; at each server start, marked accounts and earlier buyers found in `purchases` receive expansions added since. Neither bundle is offered in the game's shop yet.
- **Verification:** `npm run release:check` passed in full (static data, typecheck and build, client 52/52, server 77/77 with the extended `regionalExpansions.test.ts` and `stripeFulfillment.test.ts`). Expansions menu checked in the local game on desktop and phone: fourteen cards, the ten regions as coming soon with banner, text and gem price. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-regions-expansions-*.png`. Claude Code (Claude Opus 5.5).

## 2026-11-26 — the base game is Ethera's Vale; ten regional expansions, closed (D-063)

- **Released** 2026-11-26 at 06:26 UTC in 0.9.0-beta.84 (see `docs/DEPLOYMENT.md`). No region is active, priced or listed.
- **Babuni's direction:** the [regional migration brief](docs/DEVELOPER_BRIEF_REGIONAL_EXPANSIONS.md) and the [79-encounter manifest](docs/CONTENT_EXPANSION_ASSIGNMENTS.md): the base game is Ethera's Vale with Atranor and Level up; every out-of-Vale encounter moves to a named regional expansion, closed until approved; 20127 Eternal Twilight Grove moves to Eldertree Forest; 20009 is not given to Everwinter without review.
- **Data:** 78 encounters carry their region's ID (1005 Eldertree 22, 1006 Frostwind 9, 1007 Evergrove 10, 1008 Emberfrost 7, 1009 Celesterra 7, 1010 Fyrskar 7, 1011 Shattered Peaks 5, 1012 Ohgar 4, 1013 Karrhu 6, 1014 Rocky Tundra 1). Ten inactive catalog entries with only ID, name, `mExtensioActive: false` and `mExtensioListed: false`; no price, reward, text or art was invented. 20009 Grimnir Vault stays in expansion 0 but is held out of every draw. `docs/data/encounter_locations.csv` and `encounterLocations.ts` follow; 20127 got a point inside Eldertree Forest ([490, 854]).
- **Closing the regions:** a draw needs the expansion to be unlocked **and** active (`encounterAvailability.ts`), so even an account listing a future region gets nothing from it; held encounters are never drawn, by chance or by travel. An expansion without a whole-number gem price cannot be unlocked. On the map every land but the Vale is its expansion; a closed one says "… is not open to travellers yet." with only Back (before, those lands counted as the base game and could be travelled to). The Expansions menu hides unlisted entries. The static-data check now fails on an active expansion without a price and on a written follow into another expansion.
- **World archive** (MorkahjaWorld `3962553`, `8f5b8ca`): the grove's page names Eldertree Forest; Eldertree Forest lists the grove. **Babuni Admin** (`11b6eb7`): "Add expansion" started on ID 1010, switched on, and would have overwritten Fyrskar; it now starts switched off on the next free ID.
- **Reports:** [implementation report with the Evergrove review](docs/REPORT_REGIONAL_EXPANSIONS_2026-11-26.md) and [Climb Round 1 drafts](docs/CLIMB_CONVERSIONS_ROUND_1.md) (drafts only, no data change). Claude Code (Claude Opus 5.5).
- **Verification:** `npm run release:check` passed in full (static data, typecheck and build, client 52/52, server 77/77 with the new `regionalExpansions.test.ts`); babuni.admin 146/146. Local game in headless Chromium (desktop and phone): closed lands, Keldor's offer and the Expansions menu as above. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-26/2026-11-26-regions-*.png`.

## 2026-11-26 — Regional migration and Climb developer briefs (documentation only)

- Recorded approved Eternal Twilight Grove destination in Eldertree Forest, corrected planned regional counts, and added regional migration and Find-to-Climb developer briefs. No game data, map, lore archive or activation changes. ChatGPT (GPT-6.2).


## 2026-11-26 — Staged encounter production and expansion planning (documentation only)

- Added three-round production schedule, six Find-to-Climb review candidates and a 79-record regional expansion assignment manifest. No individual reclassification, expansion activation or encounter data changes. ChatGPT (GPT-6.2).


## 2026-11-26 — Rare encounter content quota (documentation only)

- Recorded approval of six rare geographic encounters, one per family, and added a designation tracker. No individual rarity assignments, engine changes or draw probabilities implemented. ChatGPT (GPT-6.2).


## 2026-11-26 — Encounter subtype quotas (documentation only)

- Recorded approval of nine geographic encounters per principal-family subtype, and documented Trick's twelve required revision candidates. No individual reclassifications or data changes. ChatGPT (GPT-6.2).


## 2026-11-26 — Performance category (documentation only)

- Approved Performance as the third Social solution category and unblocked its creative drafting tasks. Existing classifications, IDs, engine support and game data unchanged. ChatGPT (GPT-6.2).


## 2026-11-25 — Base-game encounter target (documentation only)

- Recorded approval of 120 geographic encounters: 27 per principal family and six each for Learn and Trade. Updated the completion plan, production ledger and roadmap. Existing reservations and game data unchanged. ChatGPT (GPT-6.2).


## 2026-11-25 — Deploy tool cleans up after itself

- `morkahja-deploy` gains a `prune` phase that also runs after every successful release and frontend release. It keeps the live frontend and the previous one, the `node_modules` copy needed for a rollback and the newest five backups, and removes older releases, `node_modules.pre-*` and `.failed-*` copies, release bundles in `/var/tmp`, older staging dumps and `prev-*` upload folders. Before, every release left a full release, a copy of `node_modules` and a bundle behind (about 15 GB). Documented in `docs/DEPLOYMENT.md`. The tool lives on the server; Babuni installs the new version with `sudo`. Tested locally against a copy of the server's folder layout. Claude Code (Claude Opus 5.5).

## 2026-11-25 — Hidden Market map placement

- Corrected encounter 20012 from the Aetherion city pin to western Ethera's Vale near the western trade road; synchronized CSV and generated map entry. Encounter data and expansion 1004 records unchanged. Source checks only; not deployed. ChatGPT (GPT-6.2).


## 2026-11-25 — Hidden Market scope correction (documentation only)

- Recorded approved base-game Trade eligibility for encounter 20012 outside Aetherion; adjusted planning counts and active Trade reservations, preserved expansion 1004 and documented a proposed map correction. No game data, map files or deployment changes. ChatGPT (GPT-6.2).


## 2026-11-25 — Development screenshots in the journal (documentation only)

- `docs/DEVLOG.md`: 45 entries from 12 to 24 November 2026 now show the development screenshots taken that day, 124 in all. The images are web-sized WebP copies served from the babuni.dev server's media folder (`https://www.babuni.dev/screenshots/morkahja-rpg/…`), not stored in Git; on babuni.dev the journal shows them as small thumbnails that open large. Screenshots with QR codes or a local network address were left out. No code changed. Claude Code (Claude Opus 5.5).

## 2026-11-25 — Fourth-role direction (documentation only)

- Recorded Babuni's approved direction for Bard as the fourth playable role, Mage's Aid emphasis, and the Warrior/Combat, Rogue/Trick, Mage/Aid, Bard/Social affinities. Artisan remains a possible future role; Guardian was not selected. ChatGPT (GPT-6.2) researched the game and lore and synchronized the planning documents. No gameplay, game data, canon or release changes.

## 2026-11-25 — Encounter studio coordination (documentation only)

- Recorded approved Ambush terminology; synchronized completion plan and added shared production ledger with existing-content review, family briefs, provisional reservations and separate draft/approval/commit/verification/artwork tracking. No game data, gameplay, expansion or deployment changes.


## 2026-11-25 — Base game content planning (documentation only)

- Added the Ethera's Vale [content completion plan](docs/CONTENT_COMPLETION_PLAN.md), source audit, proposed quotas, correction ledger and local work checklist; linked the roadmap and recorded creative direction and AI contribution. No gameplay or release changes.

## 2026-11-24 — Released: 0.9.0-beta.83

- **Released** 2026-11-24 at 11:09 UTC, approved by Babuni: `main` at `ed675740`, frontend `20261124-110948`, backup `20261124-110945`. It carries every entry below down to the beta.82 release: the player choices (equipment, specialization, Edit avatar, travel with its wait), Accept and Back as word buttons, the round fix that kept undoing avatar changes, the soul-link rule and QR invite (D-062), the Main menu button and the charge-back flight. Live script contains `0.9.0-beta.83`; see `docs/DEPLOYMENT.md`.
- **Release notes for the docs:** `docs/DEPLOYMENT.md` now says to pack the contents of `client/dist` with `index.html` at the archive root; a first upload with a `dist/` folder was refused by the script before anything changed.

## 2026-11-24 — the Soul Link QR code in Morkahja's colours

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** make the QR code in our colours, the yellow and the red.
- **Change (`SoulLinkOverlay.tsx`):** the code is dark red (`#4a0505`) on the game's gold (`#ffcc66`), in a dark red border with a thin gold line around it. Dark squares on a light background with high contrast, so phone cameras can still read it.
- **Checked in the local game** (headless Chromium, 390 × 844): the window shows the new colours, and the invite link still linked a new test player. Not scanned with a real phone yet. Client typecheck and build passed. Screenshot: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-soul-link-qr-colors-phone.png`.

## 2026-11-24 — an equipped item that gets its charge back flies home

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** when an equipped item is used and gets its charge back, it flies toward the encounter, but only halfway; then it takes a curve and flies back into the inventory.
- **Change:** `playUsedSolutionsIntoEncounter` (`rewardFlyAnimation.ts`) takes `returnToInventory` per flight. Such a flight rises halfway toward the encounter picture, keeps going a little, bends in a curve (eight points of a quadratic curve) down into the Inventory button, shrinking to its size, with a green glow, and the Inventory button shakes as it lands; it is 500 ms longer than a normal flight. `ResultBlock.tsx` marks a flight for return when the server's `equipmentRegain` (already in each outcome since D-056) lists that item: one entry per use, so an item used twice in a set returns only for the use that earned it. Single solutions and solution sets both do it; dice and other solutions fly into the encounter as before.
- **Checked in the local game** (headless Chromium, 1280 × 800): the flight started directly in the game page from a solution slot, slowed down ten times for the screenshots, rose toward the encounter, turned and landed in the backpack. A real round with an equipped item and a roll of 12 or more was not played in the browser (the roll is random). Client typecheck and build (`npx tsc -b`) passed. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-charge-back-flight-slow-desktop-6.png` to `-11.png` (the earlier `charge-back-flight-*` frames missed the flyer because they were taken too slowly).

## 2026-11-24 — the game's Home button is a "Main menu" button

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** change the Home button to a main menu button.
- **Change:** in the game, the round Home picture (`im_button_home.webp`) on the avatar card (`GameEnvironment.tsx`) and in the avatar details (`AvatarPanel.tsx`) is now a red-and-gold word button **Main menu** (`WordButton`, as Accept and Back in D-061), labelled "Back to the main menu" for screen readers. What it does is unchanged: it leaves the rooms and returns to the main menu. The dashboard keeps its own centre button.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the card shows Main menu at the bottom left and no Home picture; pressing it returned to the main menu. Client typecheck and build (`npx tsc -b`) passed. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-main-menu-button-*.png`.

## 2026-11-24 — soul links pay only when both play 42 encounters a day; a Soul Link QR code (D-062)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** a soul link counts only when the new player has played 42 encounters, and the soul-linked player also played 42 encounters that same day; it counts once a day. The Soul Link window gets a QR code: someone who starts the game from it is connected to the one who showed it, and the soul link is made as soon as they are logged in.
- **Gift rule (`server/src/domain/achievements/soulLinkGift.ts`):** the Gift of the Gods (+1 Spiritguide progress for the soul-linked player) no longer comes with the linker's next Hearth Blessing claim. It is paid on the first UTC day on which both players have 42 encounters (`dailyReward.encountersPlayed`), still once per link, and a soul-linked player receives at most one gift a day (`soulLinkGiftDay` on the player document). It is checked when either player reaches 42 encounters (`recordDailyEncounterPlayed`) and right after a link is made. Both player rows are locked in id order in one transaction; the Spiritguide point is written after the commit. Links made before this change and not yet paid follow the new rule.
- **QR invite:** `SoulLinkOverlay.tsx` shows a QR code (new dependency `qrcode-generator` 2.0.4, MIT, drawn as SVG) of the game address with `?soul=<player id>`. `client/src/ui/dashboard/soulLinkInvite.tsx` stores that parameter when the game opens, removes it from the address bar, and once a logged-in player reaches the main menu or the game it calls `POST /player/soul-link` with `invite: true`. The server then also adds the newcomer to the inviter's friends, so both see each other. A player who already has a soul link keeps it and the invite is dropped. The window's explanation now reads "The Adventurer you link your soul to receives the Gift of the Gods on the first day you both play 42 encounters!"
- **Tests:** server tests 76/76 against local PostgreSQL passed, including the new `soulLinkGift.test.ts`: the rule's cases, and against PostgreSQL two newcomers linked to one main account reaching 42 at the same time (with parallel deliveries) pay exactly one gift that day and the second the next day.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the QR code in the Soul Link window; a second player opening the game with the invite link and creating an account was soul-linked to the first, both had each other as friends, the address bar lost `?soul=`, and the toast "Your soul is linked to … You are friends now." appeared. The QR picture itself was not scanned with a phone. Locally it points at `localhost`, so a phone cannot open it; on the live game it carries the live address. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-soul-link-*.png`.

## 2026-11-24 — the travel wait says only "You cannot travel right now"

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** show "You cannot travel right now" without the explanation; put the explanation in a "?" tip that appears only when Tips and tutorial is on.
- **Change (`TravelPrompt.tsx`):** the waiting box shows "You cannot travel right now." with a `HelpTip` beside it ("After a journey you play three encounters before the next one. Play N more encounters first.") and only Back. `HelpTip` already hides itself when tips are off.
- **Verification:** `npx tsc -b` in `client` (typecheck and Vite build) passed. In the local game (Playwright, desktop 1280×800 and phone 390×844): after a trip, a tap on a land showed the sentence; hover or tap on the "?" opened the explanation; with tips turned off the "?" was gone.

## 2026-11-24 — gem-cheating review; a round no longer undoes avatar changes; a flaky test

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** check the security against cheating, especially getting gems, then the bugs that are reported (the open ones in `docs/ROADMAP.md`).
- **Gem review (source read, no live test):** grants (lore gem, top roll, daily reward, Stripe) and spends (dice, expansions, travel, specialization, avatar edit, sacrifice, donation) are decided and checked on the server inside one transaction holding the player row lock; claim keys keep each grant to one. No cheat path found. Hardened: `unlockPlayerExpansion` refuses an expansion whose price is not a whole number of 0 or more (admin-data mistake; before, it could add gems or set the balance to NaN); `requireAdminAuth` compares the key in constant time (new `adminAuthMiddleware.test.ts`). Left open as a design question: soul links from fresh accounts can raise a main account's daily reward (see `docs/ROADMAP.md`).
- **Bug fix (`encounterGenerator.ts`):** the room commit saved the avatar copy taken when the roll was prepared, undoing a title, name, portrait, frame or specialization changed before Continue. `commitPreparedOutcome` now reads the current avatar under its lock and applies only the round's fields (`avatarAfterRound`: level, experience, inventory cache, last played, last encounter, and the failed state after Atranor). Equipment was already safe (`patchOpenOutcomeInventory`). New `roundKeepsAvatarChanges.test.ts` plays a round, changes the avatar in between and checks the change stays; it fails on the old code.
- **Test fix (`roomService.test.ts`):** the check at line 571 accepted only a new encounter after Continue, while the dice roll can lead to a level-up or Atranor; it now accepts a system event and checks that the room left the played encounter.
- **Verification:** `npm run typecheck` and server tests 75/75 against local PostgreSQL passed.

## 2026-11-24 — a wait after each trip; Accept and Back as word buttons (D-061)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** travel works as built (price, destinations, blocked during Atranor and level-ups), and after a trip the avatar has to play three encounters before the next one, so travel opens every fourth encounter; tapping a land meanwhile says that travel is not possible right now instead of asking. And everywhere in the game the green check becomes a red-and-gold **Accept** button and the red round picture a matching **Back** button.
- **Travel wait:** `shared/src/travel.ts` (`TRAVEL_COOLDOWN_ENCOUNTERS` = 3, `encountersUntilTravel`). `travelToExpansion` reads the avatar's `encountersCompleted` (Atranor and level-ups do not raise it) in its transaction (room, progression, then player), refuses `TRAVEL_COOLDOWN`, and on a trip stores `travelAllowedAt[avatarId]` = completed + 3 on the player document together with the gems. New `GET /room/travel` (`travelStatus`) gives the encounters left; the map loads it when it opens. `TravelPrompt.tsx` then shows "You cannot travel right now. After a journey you play three encounters before the next one. Play 3 more encounters first." with only Back; a locked land can still be looked at.
- **Buttons:** new `client/src/ui/common/WordButton.tsx` (`AcceptButton`, `BackButton` on `PanelButton`); used in `AvatarCreation.tsx` (creation and edit, and the gem question), `SpecializationPicker.tsx` (and its gem question) and `TravelPrompt.tsx`. No game screen shows `im_button_yes.webp` or `im_button_delete.webp` any more (checked in the page).
- **Tests:** `roomTravel.test.ts` checks the wait: 3 encounters right after a trip, refused, 1 left after two, free after three, refusals cost nothing. Server tests 74/74, client tests 52/52, `npm run typecheck` and `verify:static-data` passed.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): a trip, then a tap on Eldertree Forest showing the wait with only Back; the creation, the specialization picker and its gem question, and the edit's gem question with the word buttons. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-travel-wait-*.png` and `2026-11-24-buttons-*.png`.

## 2026-11-24 — changing the specialization asks before spending gems

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** ask the player whether they want to spend the gems when they change their specialization.
- **Change (`SpecializationPicker.tsx`):** when the chosen specialization costs gems, the green check opens "Do you want to spend 1 [gem] to become Combat?" over the picker, in the avatar edit's box with its no and yes buttons (`UI/02_AvatarCreation/im_button_delete.webp` and `im_button_yes.webp`). No closes the question and keeps the picker open; yes sends the change as before. The free first choice and keeping the current one ask nothing.
- **Checked in the local game** (headless Chromium, a new local test player, 1280 × 800): the free first choice (Stealth) went through without a question; the change to Combat asked; No left the picker open with Stealth kept; Yes sent the change, which the server refused with "Not enough gems." because the new test player had none. Screenshot: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-specialization-spend-question-desktop-2.png`.
- **Verification:** `npm run typecheck` passed.

## 2026-11-24 — travel on the world map (D-056)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** build travel from the player-choices concept: a land lights up under the pointer, lands not unlocked are red, a tap asks "Travel to … ? It costs … gems. Are you sure?", a locked land offers to show its expansion, a region is its expansion (the base game costs 1 gem, an expansion a tenth of its price), the encounter is swapped, never during Atranor or a level-up, a host takes the room along and a guest leaves it.
- **Shared:** new `shared/src/travel.ts` (`travelCost`: Keldor 8, Everwinter 5, Aetherion 3, the base game 1).
- **Server:** `selectEncounterInExpansion` (`encounterGenerator.ts`); `travelToExpansion` and `POST /room/travel` (`roomService.ts`, `roomController.ts`, `roomRoutes.ts`), refusing `NOT_IN_GAME`, `UNKNOWN_DESTINATION` (also the inactive 1002), `REGION_LOCKED`, `TRAVEL_DURING_EVENT`, `TRAVEL_AFTER_CHOICE` and `INSUFFICIENT_GEMS`; `createRoom` takes a destination for a guest's new room. **Timing as built:** only while nobody in the room has chosen, so an outcome already known cannot be escaped by travelling (Claude Code's choice, for Babuni to confirm; the concept said "any time").
- **Client:** `WorldMap.tsx` highlights the land under the mouse, fills locked lands in red, and turns a tap (not a drag or pinch) into a pick; `worldMapData.ts` maps lands to expansions (`travelTargetFor`); new `TravelPrompt.tsx`; `EncounterImageBlock.tsx` loads the player's expansions when the map opens, travels, applies the new room and closes the map, or opens `ExpansionsOverlay` over the game (new `focusExpansionId` and `zIndex`, drawn on the page) for a locked land; travel refusals have player-facing texts in `httpErrorMessage.ts`.
- **Tests:** new `server/src/services/roomTravel.test.ts` (not in the game, locked, unknown and inactive destinations; two trips at once with one gem, exactly one goes through; a new base-game encounter, not the one left; Everwinter for 5 gems; refused after a choice and from Atranor, at no cost; a host travels with the guest; a guest leaves for a room of their own). `worldMap.test.ts` checks which land leads where. Server tests 73/73, client tests 52/52, `npm run typecheck` and `verify:static-data` passed.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the map zoomed out with a land lit up and the locked lands red; Keldor's question and the Expansions menu opened on Keldor over the game, closing back to the map; Eldertree's question, the refusal without gems, then, after giving the test player 3 gems in the local database, the trip: the map closed, the encounter changed (20087 → 20016 and others) and one gem was spent. The first in-game Expansions menu sat under the game's buttons; it is now drawn on the page. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-travel-*.png`.

## 2026-11-24 — Edit avatar; type 25 is Aid (D-056)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`). The code went in with commit `87e05463`, which another session committed together with its own change; `d9b42a5a` holds these records.
- **Babuni's direction:** an **Edit** button under the portrait in the main menu's avatar card, with the buttons' hover and press, opens the edit mode from the concept; not in the game, where the avatar card keeps no Edit and no specialization button. And: the skill called Warmth is type 25, which is aid; correct the specialization list if so.
- **Aid correction:** the data has the skill "Warmth" (10140) in type 25 with Helping Hand, Defensive Stance, Zephyr's Embrace, Grimnirs Aid, Ember Aid and Harmonious Aid; type 37 ("Warmth") is only a name in the code, used by no skill, item or encounter. `shared/src/specialization.ts`: type 25 is now **Aid** (new draft description), Warmth (37) is removed, so there are fourteen; `specializationSkillPhrase` writes "an Aid skill". `solutionTypeLabels.ts`: "Aid Skill" and "Aid Item" for 25 and 26 (were "Help").
- **Edit avatar:** new `shared/src/avatarEdit.ts` (`avatarEditCost`: the new portrait's `avatarGems`, the new frame's `frameGem`, 50 for a new name; file-name parsing, name normalisation, at most 32 characters). New `POST /avatar/:avatarId/edit` (`server/src/services/avatarEditService.ts`): the new portrait must keep the current one's race, role and gender (or, for an avatar whose portrait is not in the data, its race and role); unknown portraits and frames, an empty name, failed avatars and too few gems are refused; the server prices the change and charges it with the avatar and then the player row locked in one transaction; no change costs nothing. Client: `AvatarCreation.tsx` has an edit mode ("EDIT AVATAR"; race, role and gender cut away; Frame and Portrait arrows; a tap on the avatar shows the next portrait of the same kind; the name kept across portraits; "Cost 70" with the gem or "No changes" between Cancel and Agree; Agree asks "Do you want to spend 70 [gem]?" when it costs gems; a refusal shows above the price). `AvatarOverview.tsx` shows the Edit `PanelButton` under the portrait when the menu passes `onEdit`; `AvatarSelectionPanel.tsx` opens the edit in the card's place and updates the avatar after saving. `GemCost` can leave out the word "Cost".
- **Tests:** new `server/src/services/avatarEditService.test.ts` (refusals that change nothing, a free unchanged save, a free portrait, portrait plus frame for 63 gems, a rename refused without enough gems, and two renames sent at once with gems for one: exactly one goes through). Server tests 72/72, client tests 52/52, `npm run typecheck` and `verify:static-data` passed.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the Edit button, the edit screen, the next portrait and frame priced (70 and 62 gems), the question, the refusal without gems, then, after giving the test player 200 gems in the local database, a rename on top (120 and 112) saved with the balance down to 80 and 88; the in-game card without Edit or Change. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24/2026-11-24-avatar-edit-*.png` (the desktop question still shows the earlier wording "spend Cost 70"; the phone one shows the fixed "spend 62").

## 2026-11-24 — the in-game avatar card counts encounters again

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's report:** in the game the avatar card's statistics showed 0 encounters, while the main menu's card showed the right number.
- **Cause:** only `GET /avatars` (the menu) added `encountersPlayed` from the avatar's progression. The game takes its avatar from the room snapshot (`participantToDto` in `roomDtoMapper.ts`), which never carried it, so the card fell back to 0.
- **Fix:** the room snapshot loads each participant's progression with the avatar and sets `encountersPlayed`, so the count shows in the game and rises with each snapshot. A party member's details get it too.
- **Verification:** new `roomAvatarStats.test.ts` (an avatar with 7 completed encounters shows 7 in the room snapshot; without the fix it reads `undefined`), server tests 72/72 against local PostgreSQL and `npm run typecheck` passed. Not looked at in the game.

## 2026-11-24 — the level-up has its own ambiance

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the level-up's ambiance pieces are in; they play in the level-up, without breaks, like Atranor's.
- **Files:** Babuni's sixteen pieces (`levelup_a1`–`d4`, four per stage; A and D 30 s, B and C 25 s) were copied (the Downloads folder left unchanged) into the ambiance drop folder, and `copy-ambiance.ts` leveled them to −38 LUFS into `client/public/UI/Ambiance/levelup/stageA`–`stageD`. The 229 existing clips came out unchanged.
- **Behaviour:** with pieces in its land, the level-up encounter (id 2) now gets `LEVEL_UP_AMBIANCE_PACK` (prepared earlier today): 3 s after it loads the bed crossfades into a level-up piece of the stage the cycle goes on with, every piece crossfades into the next, and returning to the region crossfades back.
- **Verification:** client tests 52/52 (`ambianceLayout.test.ts` and `ambianceDrop.test.ts` count 245 clips and four level-up pieces per stage) and `npm run typecheck` passed. Not heard in the game.

## 2026-11-24 — a red-yellow gem for the top roll (D-060)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** every roll of the highest possible total, 26 today, rewards one red-yellow gem, the way the lore gem is rewarded and in the same place. With the lore gem too, a small 2 in the items' hexagon shows next to the gem. If the highest total changes, this number changes with it.
- **Shared:** `TOP_ROLL_TOTAL` (26) and `isTopRoll` in `diceInterpreter.ts`.
- **Server:** new `services/topRollGem.ts` grants the gem with the roll's commit: in a round's commit, when a player leaves with a rolled outcome, and in a system event (Atranor, the level-up). The claim key `top-roll:<snapshot>[:<encounter>]:<player>` uses the same claim record and row lock as the lore gem, so a roll pays once and the lore gem is separate. `grantPlayerYellowRedGemsInTransaction` takes a `source`, and the feed event says `top_roll`.
- **Client:** `useTopRollGemShown` (`partyParticipantChoiceBadge.tsx`) is true while the avatar shows a top roll (for the own avatar once the roll's numbers have landed) and until the round moves on. `LoreGemAvatarBadge` counts the lore gem and this one, and shows the count in `SolutionChargeBadge`'s hexagon when it is 2. A lore gem picked up while the top-roll gem already shows flies in to join it. Used on the own avatar (`AvatarPanel.tsx`) and on party members (`PartyMemberSlot.tsx`).
- **Verification:** `npm run typecheck`, client tests 52/52 and server tests 70/70 (local PostgreSQL) passed. The new `topRollGem.test.ts` ties 26 to the bonuses; `topRollGemGrant.test.ts` checks no gem on a 25, one gem when two commits race on a 26, a separate lore gem, and Atranor and a chained level-up counting apart. Not checked in the game: a 26 was not rolled there, so neither the commit wiring nor the badge with its 2 has been seen.

## 2026-11-24 — no breaks in Atranor and the level-up

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** Atranor has no breaks; every piece crossfades into the next, so it is one intense moment. The next piece is chosen the same way as everywhere else. The same holds for the level-up, whose ambiance pieces are coming.
- **Change:** new `continuousStep` (`ambianceCycle.ts`) keeps the step's next stage and count but makes the gap a crossfade with no rest. `AmbianceBed.tsx` applies it in lands where `ambianceLandIsContinuous` (`ambianceDrop.ts`) is true: Atranor and the new `LEVEL_UP_AMBIANCE_PACK` (998, folder `UI/Ambiance/levelup`, drop names `levelup_<stage><n>`). The crossfade is the one stage C → D already used: the old piece falls over its last 2 s while the new one rises over 1 s. `App.tsx` gives the level-up encounter (id 2) its own land only once it has pieces; until then the level-up's ambiance is unchanged.
- **Verification:** client tests 51/51 (`ambianceCycle.test.ts` checks every stage's continuous step, `ambianceDrop.test.ts` the level-up names and folder) and `npm run typecheck` passed. Not heard in the game.

## 2026-11-24 — Atranor has its own ambiance

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** a set of ambiance pieces for Atranor. On arriving in Atranor the bed crossfades, by the stage it is in, to one of these pieces, and they play only in Atranor.
- **Files:** Babuni's sixteen 30-second pieces were copied (the Downloads folder left unchanged) into the ambiance drop folder as `atranor_a1`–`a4` (the four "Seamless ambient loop" files, taken as stage A), `atranor_b1`–`b4`, `atranor_c1`–`c4` and `atranor_d1`–`d4`. `copy-ambiance.ts` leveled them to −38 LUFS into `client/public/UI/Ambiance/atranor/stageA`–`stageD`, four pieces each; the 213 existing clips came out unchanged.
- **Change:** `ambianceDrop.ts` reads `atranor_<stage><n>` names and files them under `ATRANOR_AMBIANCE_PACK` (999, a land outside the expansion numbers) in the `atranor` folder. `App.tsx` gives Atranor's encounter (id 1) that land, so arriving in Atranor is a change of land: 3 s later the bed crossfades into an Atranor piece of the stage the cycle goes on with, and leaving Atranor crossfades back to the region's own bed the same way. No other encounter plays these pieces.
- **Verification:** client tests 51/51 (`ambianceDrop.test.ts` and `ambianceLayout.test.ts` check the names, folders and 229 clips) and `npm run typecheck` passed. Not heard in the game.

## 2026-11-24 — the ambiance waits three seconds

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the ambiance starts 3 seconds after entering the game, and when an encounter from another region loads, the two regions crossfade 3 seconds after the change.
- **Change (`ambianceCycle.ts`, `AmbianceBed.tsx`):** new `AMBIANCE_START_DELAY_MS` (3000). A bed that starts from silence waits that long before its first piece fades in. On a change of region the old region keeps playing through the wait; then the old one fades out over 2 s while the new one fades in over 1 s, as before. Changing region again during the wait starts the wait over. Encounters in the same region still leave the bed alone.
- **Verification:** client tests 51/51 (`ambianceCycle.test.ts` checks the 3 s) and `npm run typecheck` passed. Not heard in the game.

## 2026-11-24 — the avatar card counts items and skills, not charges

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the avatar card's statistics count each item and each skill the avatar holds once, not their charges added up.
- **Change:** new `client/src/ui/avatar/avatarStats.ts` (`distinctHeld`: different solution ids with charges left); `AvatarOverview.tsx` uses it for Items and Skills. Essences are still counted by charge, as before (each charge is one essence).
- **Tests:** new `avatarStats.test.ts`. Client tests 52/52 and `npm run typecheck` passed.
- **Checked in the local game** (headless Chromium, a new local test player): the card shows 5 items and 5 skills; the avatar's inventory in the local database holds 5 items with 5 charges and 5 skills with 17 charges (the card showed 17 skills before). Screenshot: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24-avatar-card-stats-distinct.png`.

## 2026-11-24 — a slightly bigger name on the avatar card

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the name a tiny bit bigger; with that the avatar card is done for now.
- **Change (`AvatarOverview.tsx`):** the name's size went from `clamp(1.2rem, 4.6vw, 1.55rem)` to `clamp(1.32rem, 5vw, 1.72rem)`, in the main menu and in the game.
- **Checked in the local game** (1280 × 800 and 390 × 844): `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24-avatar-card-name-*.png`. Client tests 51/51 and `npm run typecheck` passed.

## 2026-11-24 — tooltip fixes, XP inside its bar, the avatar card grows out of the avatar

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`). The code went in with commit `93519c29` ("Atranor plays its own ambiance"), which another session committed together with these changes; this entry documents them.
- **Babuni's direction:** the "?" tooltips use the solution tooltips' text size; in the game the equipped items' tooltips open upward; the statistics sit a little lower so the head has room; the experience number goes inside a thicker experience bar; the avatar card zooms in a little slower when the avatar is tapped.
- **"?" tooltips (`HelpTip.tsx`):** padding, font size (0.78 rem) and line height (1.25) of the encounter's solution tooltips (`encounterTooltipFrameStyle`).
- **Equipped items in the game:** their tooltips are measured against the in-game avatar card (`AVATAR_OVERVIEW_PANEL_SELECTOR`, `data-morkahja-avatar-overview`) instead of the whole game screen. Tooltips open toward the middle of their bounds; the card sits in the top half of the screen, so they opened downward, and the slots are now at the card's bottom edge, so they open upward. Checked: the tooltip's bottom at 376 px over a slot starting at 362 px (desktop), 420 over 408 (phone).
- **Experience (`AvatarOverview.tsx`):** one bar, 18–22 px high, with "XP 0/7" centred inside it in light bold text with a shadow; the separate line under it is gone, in the menu and in the game. The menu's head row has 6–12 px more room below it.
- **Opening the card in the main menu:** it had no opening animation and appeared at once. It now grows out of the tapped avatar in 560 ms (closing into the avatar stays 380 ms) while the backdrop darkens. The effect cancels its animations when it is cleaned up, because React runs it twice while developing and the second run otherwise measured the card mid-animation and animated from full size to full size. Measured: 341 px wide at 17 ms, 516 px at about 400 ms, 520 px at rest.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the menu card with the XP bar, the "?" tooltip, an item equipped in the game and its tooltip. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24-avatar-card-xp-*.png`, `2026-11-24-avatar-card-help-size-*.png`, `2026-11-24-ingame-equipped-tooltip-*.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed.

## 2026-11-24 — the avatar card in rows; the round menu fades the avatars and closes on a tap elsewhere

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the plate on top says "Avatar", and the name stands big above the level, with the title. In the main menu: the specialization on the left (heading, the chosen one, its button) with its description on the right; below it the equipment on the left and Play on the right. In the game: Home at the bottom left, with the buttons' hover and press, and the equipment at the bottom right. Opening the round menu fades the avatars out like closing it fades them in, and a tap anywhere else closes the menu, as well as its centre.
- **Avatar card (`AvatarOverview.tsx`):** `AVATAR_CARD_PLATE` ("Avatar") on the frame's plate in both places; the name in Breathe Fire at 1.2–1.55 rem under the title. The menu's specialization is a two-column row; the right column shows the chosen one's description from `shared/src/specialization.ts`, or a short hint before a choice. `AvatarOverviewFooter` is now a row with `left` and `right` and is the size container for `OverviewEquipment` (`EquipmentSection` with `inRow`), so the slots keep the Inventory's size beside the button. `GameEnvironment.tsx`: Home is a `PanelButton`, and the equipment moved from the in-game card's body to its bottom row.
- **Round menu (`Dashboard.tsx`, `AvatarSelectionPanel.tsx`):** `visibility` joined the avatar selection's 420 ms transition, so hiding it fades it out instead of making it vanish at once. While the menu is open and none of its panels is, a `pointerdown` outside the menu closes it (with the button sound); a tap inside an open panel such as Settings leaves it open.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the menu card before and after a choice, both "?" tooltips, the picker, the settings box, the in-game card. The round menu: the avatars' opacity read every 90 ms after opening (0.98, 0.53, then hidden at 0); a tap beside the menu closed it and brought the avatars back; the centre still opens and closes it; a tap inside Settings left it open. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24-avatar-card-rows-*.png` and `2026-11-24-nav-open-avatars-fading.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed.

## 2026-11-24 — the Play button enters the world from the avatar card

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the game needs its Play button somewhere: at the bottom right of the main menu's avatar card, instead of the green check.
- **Change (`AvatarOverview.tsx`):** `OverviewEnterButton` shows `UI/03_DASHBOARD/im_button_play.webp` (the former main-menu Play button, removed with D-058) at 76–104 px, larger than the round footer buttons, with the panel buttons' hover glow and the press pulse. It still enters the world the same way. The specialization picker keeps its green check, which confirms a choice there.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the card with Play at the bottom right, and Play entering the world. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-24-avatar-card-play-*.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed.

## 2026-11-23 — the round menu no longer closes by itself; the avatar card's new head

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the round menu in the main menu closed by itself after the second use; check that it works as intended. In the main menu's avatar card the portrait goes to the left at its size, with the title, level, race and role and the experience bar beside it, so everything moves up; specialization first, equipment under it; every button behaves like the game's buttons.
- **Fix (`Dashboard.tsx`):** since the avatars became the main menu (D-058), an effect opened the avatar selection whenever it was hidden. Opening the round menu hides the avatars, so the effect brought them straight back, and their return closed the menu: depending on timing the menu and the avatars were open together, the menu could not be closed with its own button, or it closed by itself. The effect now waits while the round menu is open, and the menu marks itself open before it hides the avatars. Closing the menu (Home) brings the avatars back as before. Found in the local game with a script that pressed the centre button four times and read the menu's and the avatars' state every 150 ms: before the fix both stayed open after every press; after it each press opened or closed the menu, and the menu stayed open through Settings, Profile, Settings, Achievements and Settings, each opened and closed.
- **Avatar card (`AvatarOverview.tsx`):** in the main menu a head row: the portrait on the left (same size), the title, the level line, the experience bar and the XP beside it, left-aligned. Then the statistics, the specialization, and the equipment under it. The game's card is unchanged (no portrait; the specialization line under the level).
- **Button behaviour:** the specialization's Choose/Change button, the fifteen roster buttons and the settings' Tips and tutorial box now use `PanelButton` (press pulse, hover glow, the hand cursor); the "?" buttons (`HelpTip`) get the same pulse and glow.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the card before and after a choice, both "?" tooltips, the picker, the settings box on and off, the card with tips off; the in-game card. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-overview-layout-*.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed. The server was not changed.

## 2026-11-23 — "?" help for specialization, a Tips and tutorial setting, gem prices (D-059)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** no text above the specialization's button, a "?" instead, like Equipment's; a "Tips and tutorial" check mark in the settings that turns all "?" helps off (more tips are coming); "Cost 1" and the red-yellow gem icon wherever a price in gems shows, also on the Change button; in the menu's avatar card the green check at the bottom right and more room for the specialization; the help tooltips bigger and as readable as the item and skill tooltips, and no text smaller than those.
- **Client:** new `HelpTip.tsx` (the "?" and its tooltip, up to 300 px wide, in the item tooltip's text size; hidden when tips are off), used by Equipment and Specialization; the help text for Specialization explains the +1 and the price. New `tips.ts` (the setting, kept in the browser) and `settings/TipsToggle.tsx` (a framed check box under the sound sliders). New `GemCost.tsx` ("Cost 1" + `im_gems.webp`, "Free" at 0), used on the Change button and in the picker. The overview's specialization section shows only the heading with its "?", the chosen name and Choose or Change; the "+1 to every roll…" line and the "first choice is free" note are gone. The menu card's green check is at the bottom right (`AvatarOverviewFooter` `align="end"`). The overview's and the picker's small texts (level line, XP, statistics, notices, the skill count, "current") use the item tooltip's size as their minimum. In the game the overview's rows sit closer together, so the larger text still fits the panel over the picture.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): both "?" tooltips, the overview before and after a choice, the picker's "Cost 1" with the gem, the settings check mark turned off and the overview without any "?" after a reload; the in-game overview with the specialization line and its "?". Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-tips-*.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed. The server was not changed.
- **Note:** `npx tsc -p client` checks nothing, because `client/tsconfig.json` only references other configs; `npm run typecheck` (`tsc -b`) is the check that counts.

## 2026-11-23 — the specialization picker as a roster

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the names are short and the description was small beside a long list. The description goes on top, a line below it, then the specializations as a roster of three in a row, five rows, with thicker buttons and a bigger font.
- **Change (`SpecializationPicker.tsx`):** the body is one column: the selected one's name, description (larger, up to 420 px wide), "+1 to every roll with a … skill" and the avatar's skill count, with room for the longest description so the roster does not move; then a divider that reaches the frame; then a 3-column grid of the fifteen, each button 38–46 px tall with centred text at 0.82–0.98 rem, "current" under the current one's name.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the picker before and after a choice, the refused paid change. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-specialization-roster-*.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed.

## 2026-11-23 — specialization (D-056)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** build the specialization from the player-choices concept, and bring the concept up to date with the changes made after it (no Play button, no selection modes, the avatar overview). The rules are Babuni's (D-056): one skill type per avatar, +1 to every roll with a skill of that type in any slot, chosen and changed only in the main menu, the first choice free, every change 1 gem.
- **Shared (`shared/src/specialization.ts`, new):** the fifteen specializations with Claude Code's draft descriptions, `solutionRollBonus` (a rare item's +1 plus the specialization's +1 for a skill, inventory type 1, of that type), `specializationChangeCost`, `readAvatarSpecialization`.
- **Server:** the avatar document stores `specialization`; `GET /avatars` and room participants carry it. `encounterResolver.ts` adds the bonus wherever it added the rare bonus: single solutions, each pick of a set and the revealed set picks (`roomService.ts`). New `POST /avatar/:avatarId/specialization` (`specializationService.ts`): locks the avatar and then the player row in one transaction, refuses unknown types, failed avatars and too few gems (`INSUFFICIENT_GEMS`), and charges nothing for the first choice or for choosing the current one again.
- **Client:** the overview's "Coming soon" became the Specialization section, with **Choose** or **Change · 1 gem** in the main menu. New `SpecializationPicker.tsx` opens in the overview's place: the list on the left, the description, the +1 and the avatar's skill count of that type on the right, red back, green confirm, the price and any refusal between them. In the game the overview shows one line under the level (the panel over the picture had no room lower down). The solution tooltips' d20+n, the roll on a chosen solution and the roll's math on the portrait (`rollBreakdown.ts`) include the +1, read from each participant's avatar.
- **Docs:** `docs/PLAYER_CHOICES.md` rewritten where D-057 and D-058 replaced the first draft (the selection modes are gone; where Edit opens is now open); D-056's status updated.
- **Tests:** new `server/src/engine/specializationRoll.test.ts` (+1 for a primary and a secondary skill of the type, none for another type, for an item or for the dice, +2 for a rare one, each set pick and its reveal) and `server/src/services/specializationService.test.ts` (free first choice, free repeat, refusals, and two changes sent at once with one gem: exactly one goes through and the balance ends at 0); two cases in `rollBreakdown.test.ts`.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): the overview without and with a specialization, the picker, the free first choice, a paid change refused without gems, the choice kept after a reload. In the game, with the specialization set to a skill type shown in the encounter, that skill's tooltip went from d20+2 to d20+3 while an item beside it stayed the same, and the in-game overview shows the line. For that check the test avatar's specialization was set directly in the local database. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-specialization-*.png`.
- **Verification:** server tests 68/68, client tests 51/51, `npm run typecheck` and `verify:static-data` passed.
- **Limitations:** a paid change has not been made with real gems in the game (the test players had none; the server test covers it). The fifteen descriptions are drafts for Babuni. Warmth (37) has no skill in the game data, so it gives nothing yet. The API does not stop a change while a set's picks are already revealed in an open encounter; the client offers the change only in the main menu.

## 2026-11-23 — a button sound when an avatar is tapped in the menu

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** tapping an avatar gives a short button sound as feedback, the sound the other buttons use.
- **Change:** `handleSelect` in `AvatarSelectionPanel.tsx` plays `DEFAULT_BUTTON_SOUND` (`sfx_button_press.mp3`) on every accepted tap in the main menu's avatar selection: an avatar below (the swap), the active avatar (its overview or the death overlay) and an empty slot (the creation). Taps ignored during a glide or the enter transition stay silent. The in-game avatar already played this sound.
- **Checked in the local game** (headless Chromium, new local test player, sounds counted in the page): each of those four taps played `sfx_button_press.mp3` once. Not heard with real speakers.
- **Verification:** client tests 51/51 and `npm run typecheck` passed. The server was not changed and its tests were not run again.

## 2026-11-23 — an empty slot moves into the big place for a new avatar

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** a tapped empty slot moves into the big place while the avatar creation is open, so the new avatar appears there. The two avatars below the big one stand closer together.
- **Change (`AvatarSelectionPanel.tsx`):** tapping an empty slot below makes it the active slot (`emptyActiveIndex`), glides it into the big place (the 420 ms swap; taps wait until it ends), then opens the creation. Cancel glides the former active avatar back. A created avatar becomes the active one (`morkahja:active-avatar`); the empty slot gives up the big place only once the refreshed avatar list holds it, so the old active avatar does not flash back in between. The swap glide now also tracks empty slots. The lower row is centred with a gap of `clamp(16px, 5vw, 48px)` instead of being pushed to the edges.
- **History:** most of this was written in an earlier session that a crash interrupted before it was tested or committed. Claude Code (Claude Opus 5.5) then added the waiting for taps and the flicker fix, and tested and committed it.
- **Checked in the local game** (headless Chromium, new local test players, 1280 × 800 and 390 × 844): one avatar, an empty slot tapped mid-glide and with the creation open, cancel, and a second avatar created, which stays big. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-empty-slot-swap-*.png`.
- **Verification:** client tests 51/51 and `npm run typecheck` passed. Server tests 65/66: `roomService.test.ts` failed once at line 571 (a random system event after Continue where the test expects the next encounter), then passed 4 runs in a row on its own. This flaky test was already there and has nothing to do with this change, which touches only the client.

## 2026-11-23 — dividers reach the frame

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the lines between the parts of the avatar screen and of the inventory connect all the way to the frame.
- **Change:** `frameDividerStyle` and `TooltipDivider` take a CSS length as bleed. New `PANEL_SIDE_PADDING` and `panelEdgeDividerBleed` in `client/src/ui/game/blocks/decorativeFrameShared.ts` give the bleed from the content to the panel's edge, where the frame's inner line lies. The avatar overview (`AvatarOverview.tsx`, the avatar selection's card and the in-game card) and the inventory's list dividers (`SolutionGridOverlay.tsx`) use it. In the avatar selection's card the side padding moved from the panel into its scroll box and footer, since the scroll box clipped the longer lines.
- **Checked in the local game** (headless Chromium, throwaway local test player): at 1280 × 900 and 390 × 844 every divider's ends land on the frame edge (avatar selection 380/900 and 16/374 px; in-game card and inventory 401/879 and 11/379 px). Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-dividers-reach-frame-*.png`.
- **Verification:** client tests 51/51 and the client typecheck passed. Tooltip dividers are unchanged.

## 2026-11-23 — level-up choices show their type

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the tooltip of each ability offered at a level-up shows what type of ability it is.
- **Change:** the level-up choice tooltip in `ResultBlock.tsx` adds "Type: …" under the quantity, with the same names as the inventory and skillbook tooltips (for example "Combat Skill"). The type names moved from `SolutionGridOverlay.tsx` to the new `client/src/ui/game/blocks/solutionTypeLabels.ts`, shared by both. Other reward and loss tooltips are unchanged.
- **Verification:** client tests 51/51 and the client typecheck passed. Not seen at a real level-up.

## 2026-11-23 — the inventory in three lists

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the inventory sorts its items into separate lists: normal items on top, rare items below them, the essences at the bottom, divided by the line the tooltips use.
- **Change:** new `client/src/ui/game/blocks/inventorySections.ts` splits the entries by the shared rarity rule (`isRareSolution`, D-054) and essence type 15; each list keeps the former order (by solution type, then name), and an empty list is left out, so no line stands alone. `SolutionGridOverlay.tsx` draws each list as its own grid of five, with `frameDividerStyle` between them. Only the inventory; the skillbook is unchanged.
- **Tests:** new `inventorySections.test.ts`. Client tests 51/51, client typecheck passed.
- **Checked in the local game** (headless Chromium, throwaway local test player with normal items and essences, no rare item): `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-inventory-sections-desktop.png` and `-phone.png`. The rare list was not seen with a real rare item.

## 2026-11-23 — a better Skillbook button sound

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the Skillbook button plays `sfx_skillbookbutton_press.mp3`, which sounds better, and the former `skillbook.mp3` is deleted.
- **Change:** `SKILLBOOK_SOUND` in `client/src/ui/sfx.ts`; `client/public/UI/SFX/skillbook.mp3` removed. The new file was already in `client/public/UI/SFX`, unused. It still plays at nine tenths of the volume like the other footer buttons; it was not leveled to the level-up sound as the other effect files were.
- **Verification:** client tests passed (`sfx.test.ts` checks the name and that the file is an MP3). Not heard in the game.

## 2026-11-23 — three skill pickup lines

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** some of Makaya's lines for taking a skill did not sound good; only `addSkill1`, `addSkill2` and `addSkill4` stay.
- **Change:** `ADD_SKILL_SOUNDS` in `client/src/ui/sfx.ts` chooses at random among those three; `addSkill3` and `addSkill5`–`addSkill10` are removed from `client/public/UI/SFX`. Babuni had removed them from the build output `client/dist`, which is rebuilt from `client/public`; the three kept files there are identical to the source ones.
- **Verification:** client tests passed (`sfx.test.ts` checks the three names and that each file exists and is an MP3). Not heard in the game.

## 2026-11-23 — the avatars are the main menu, and an avatar overview (D-058)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** no Play button. The active avatar, the one played last, stands big where Play was, and the other two sit under it, left and right. A tap on one of them makes it the active one, and the two swap places. A tap on the active avatar opens its overview, as big as the avatar creation: everything about the avatar, statistics, the two equipment slots and room for the specialization to come. Red goes back, and green starts the game: the card shrinks into the big avatar, then the usual enter transition. The same overview opens in the game when the avatar is tapped. The equipment slots are the same size as the solutions and the Inventory pictures.
- **Main menu (`Dashboard.tsx`, `AvatarSelectionPanel.tsx`):** the Play button and its handlers are gone; the avatars open as soon as the dashboard shows (with the loading wheel while they are prepared). The active avatar is the one last tapped (kept in the browser, `morkahja:active-avatar`), otherwise the one with the latest `lastPlayedAt`. The other avatars and empty slots stay below it; an empty slot still opens the creation. Swapping glides each avatar from its old place to its new one (420 ms). A failed avatar becomes active like any other; tapping the active one still opens the death overlay.
- **Overview (new `ui/avatar/AvatarOverview.tsx`):** portrait, title and name, level, race and role, the experience bar, statistics (encounters played, item, skill and essence charges), the equipment slots with the "?", a "Specialization: coming soon" space, and in the game what was used and rolled. In the menu it is a panel the size of the avatar creation with the green check; green shrinks it into the active avatar (380 ms) before entering. In the game it lies over the encounter picture like the Inventory (new `blocks/AvatarOverviewBlock.tsx`), with the name on the plate (a tap closes it), no portrait, and Home. The small details card no longer opens for the local avatar.
- **Look, second round (Babuni, same day):** the in-game panels (Inventory, Skillbook, Lore and the avatar overview) use the menu overview's dark red background instead of the parchment picture, as a trial (`blocks/gamePanelBackground.ts`). The menu overview is framed like an encounter (`DecorativeEdgeFrame`, the name on its plate) instead of a plain border. No back button any more: the menu overview closes on a tap beside it, the in-game one on a tap anywhere outside it (the avatar still toggles it). The name heading is gone, since the plate shows it. The "?" help opens upward in the game tooltip frame, drawn on the page itself so neither the panel nor the Home button cuts it off; a tap opens it on a phone (the browser's mouse events after a touch no longer close it at once).
- **Slot size (`AvatarPartyDetailsCard.tsx`):** each equipment slot is a fifth of its row with the Inventory grid's gap (the formula the encounter's solutions use).
- **Server:** `GET /avatars` adds `encountersPlayed` (the progression's `encountersCompleted`) to each avatar.
- **Verification (local, Podman PostgreSQL):** server tests 66/66, client tests 50/50, `npm run typecheck` passed. In the local game (Playwright, new test players, desktop 1280×800 and phone 390×844): the menu without avatars and with three, a swap mid-glide and settled, the overview, equipping from it, the card shrinking on green, entering the game, and the overview in the game. Not checked: returning home from the game to the new menu, a failed avatar as the active one, the creation from an empty slot in the new layout.

## 2026-11-23 — one avatar card opened by a tap; equipment only into empty slots (D-057)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** no hover tooltip on the avatar; a tap opens one card with everything, in the game (Home at the bottom) and in the avatar selection (the green check that starts the game). The equipment slots live in that card. An item goes only into an empty slot, at any time; a full slot stays until its item breaks. The game prefers the equipped item.
- **Rules:** `equipItemInInventoryState` refuses a full slot (`SLOT_OCCUPIED`); the swap, which cost the leaving item a charge, is gone. `POST /avatar/:avatarId/equipment` no longer refuses while choosing (`CHOICE_OPEN` removed); a change made while an outcome waits for Continue still goes into that outcome. Where a slot accepts several items, `slotFaces`, `allocateSolutionSet` and the refill take an equipped item first, then the lowest id; the server's resolver and set reveal and the client's slot pictures pass the equipped ids.
- **Client:** `AvatarPartyDetailsCard` shows name, level, race and role, experience, the Equipment title with a "?" help and two slots: an empty slot opens the inventory to choose an item, after which the card opens again; a full slot shows the item tooltip on hover or a long press. After a roll it lists the names of everything used and the roll's math (`participantChoiceDetails` now returns `usedNames`). `AvatarPanel` has no hover tooltip and no Equipment button. In the avatar selection a tap on an avatar opens the card (anchored toward the screen's middle like the inventory tooltips; a tap outside closes it), the green check enters the world, and the avatars' hover tooltip is gone (the empty slot's "Create avatar" stays). The Equipment mode, the "Choose your avatar" banner, the selection's Equipment button and `EquipmentCard` are removed; `shownEquipmentSlots` moved to `ui/avatar/equipmentSlots.ts`.
- **Tests:** `equipment.test.ts` now checks the refusal of a full slot, filling the other slot, a broken slot being free, and the equipped item preferred for a slot face and a refill; `equipmentRoom.test.ts` checks a full slot refused in the room and an equip after the choice kept through Continue.
- **Verification (local, Podman PostgreSQL):** server tests 66/66, client tests 50/50, `npm run typecheck` passed. In the local game (Playwright, new test players, desktop 1280×800 and phone 390×844): the card from the right and the left avatar, equipping from the selection, the full slot's tooltip (desktop), entering with the green check, the card in the game, equipping the second slot during an encounter, and the server's slots afterwards. Not checked: the long press on a phone, a set with several used items, the preference seen in a real encounter.

## 2026-11-23 — equipment, two item slots (D-056)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** two equipment slots for items. Equipping adds one charge that belongs to the slot. A use with a total of 12 or higher gives the charge back, 20 or higher two, judged by each use's own roll. Hardship and Misery cannot take equipped charges. There is no unequip: equipping another item into an occupied slot takes one charge from the item that leaves. Equipping is possible in the avatar selection and, in the game, once the choice in the current encounter is made.
- **Shared rule (new `shared/src/equipment.ts`):** two slots, thresholds 12 and 20, `isEquippableSolution` (not skills, essences or Atranor items; the Frostbane Glaive and Zephyrstring Lyre in the essence inventory can be equipped), `normalizeEquipmentSlots`.
- **Storage:** the slots are `inventory.equipped` (two solution ids or `null`), so they travel with every inventory write. Inventories without the field are unchanged.
- **Server (`inventoryService.ts`):** `equipItemInInventoryState` (swap rule, errors `INVALID_EQUIPMENT_SLOT`, `NOT_EQUIPPABLE`, `NOT_IN_INVENTORY`, `ALREADY_EQUIPPED`); `spendUsedSolutionsState` spends each used charge and adds the regain for an equipped item; Misery's item loss skips equipped items; an equipped item with no charge left frees its slot (`pruneBrokenEquipment`). The resolver now returns each use's own roll (`usedSolutionRolls`), and results carry `equipmentRegain`.
- **Endpoint:** `POST /avatar/:avatarId/equipment` `{ slot, solutionId }` (new `equipmentService.ts`), in one transaction with row locks. It refuses with `CHOICE_OPEN` while the avatar's room or paused solo run is still choosing. When an outcome is already prepared and waiting for Continue, the change is also written into that prepared outcome (`patchOpenOutcomeInventory` in `roomService.ts`), because Continue writes the prepared inventory.
- **Client:** new `EquipmentCard`. The avatar selection has an **Equipment** button. In that mode the Play button gives way to a "Choose your avatar" banner, the chosen avatar moves aside and the card shows in the middle. A slot opens the avatar's inventory to choose from. In the game, the avatar details have an **Equipment** button that opens the card over the encounter, and a slot opens the Inventory panel in a pick mode. The card is locked with "Make your choice in this encounter first." while choosing. Picking: tap to see the tooltip and tap again to pick; a click picks on desktop, where hovering shows the tooltip.
- **Tests:** new `server/src/services/equipment.test.ts` (thresholds, slots, equippable kinds, equip and swap charges, last-charge removal, regain per use including a set, break at zero, Misery protection) and `equipmentRoom.test.ts` (with PostgreSQL: equip outside a room, refused while choosing, regain from a 14, equip after the choice kept through Continue).
- **Verification (local, Podman PostgreSQL `morkahja-db`):** server tests 66/66, client tests 49/49, `npm run typecheck` (shared, server, client build) passed. In the local game (Playwright, a new test player, desktop 1280×800 and phone 390×844): the selection flow, the picker with only equippable items, equipping (the server reported the item in slot 1 with its extra charge), and the locked in-game card while choosing. Not played: a regain shown during a real turn, equipping in the result window from the game screen (covered by the room test), a swap in the UI.
- **Not yet:** the regained charge has no animation on the equipped item; bots do not equip (by design).

## 2026-11-23 — Atranor's sound, and witnesses see the tribunal's judgment

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** Babuni's own sound for Atranor plays when the event begins, like the level-up sound, for every player in the room. The other players are told that they are witnessing the judgment of the fallen avatar's tribunal, with the avatar's name.
- **Sound:** `client/public/UI/SFX/atranor.mp3` (Babuni's file, 192 kbps MP3), `ATRANOR_SOUND` in `client/src/ui/sfx.ts`. `shouldPlayAtranorSound` in `client/src/ui/game/levelUpSoundCue.ts` fires once per Atranor snapshot, for the judged avatar and the witnesses; `GameEnvironment.tsx` plays it at once when the event appears (the level-up sound keeps its delay).
- **Witness message:** `witnessWaitingLabel` in `client/src/ui/game/witnessSystemEventDisplay.ts`: in Atranor "Witnessing the Ignis Council's judgment of Rokoran…", by the avatar's race's element; "the gods'" for an unknown race. A level-up keeps "Witnessing Rokoran's fate…". The tribunal names are in `shared/src/essenceElements.ts` (`ELEMENT_TRIBUNALS`, `tribunalForRace`).
- **Tests:** Atranor cases in `levelUpSoundCue.test.ts` (once, for actor and witness, not on a level-up); new `witnessSystemEventDisplay.test.ts`.
- **Verification:** client tests 50/50; client and server typechecks passed. Not heard or seen in a group yet.

## 2026-11-23 — encounter solutions as big as in the inventory

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the solutions shown in an encounter should be the same size as in the inventory, a little bigger, using the space so the pictures read better.
- **Change (`client/src/ui/game/blocks/SolutionBlock.tsx`):** the fixed 64 px size is gone. Each solution and the dice now fill their column of the five, with the inventory grid's gap `clamp(2px, 0.5vw, 4px)` (was 6 px). The actions layer is a CSS size container, and the size is `calc((100cqi - 4 × gap) / 5)`. A hovering pick's offset and the stack step of further copies (0.72 of a picture, was 46 px) follow the size.
- **Measured in the local game (headless Chromium, throwaway local test player):** at 1280 × 900 a solution's frame grew from 83 to 88 screen px, the same as the inventory's 88; at 390 × 844 from 64 to 69, the inventory's being 70. Screenshots: `~/Pictures/Development Screenshots/MorkahjaWebApp/2026-11-23-encounter-solutions-fill-column-*.png`.
- **Verification:** client tests 49/49 and the client typecheck passed. ESLint on `SolutionBlock.tsx` shows the same problems as before. A pick, a set's hovering stack and the flight to the result were not watched at the new size.

## 2026-11-23 — Atranor returns with the gods of the avatar's own element (D-055)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** an essence from Atranor comes from the avatar's own element's gods, by the roll: 7 gives one, 14 the second god's as well, 20 the third as well. Using an Atranor item always gives all three. Babuni's answers to Claude Code's questions: 7 becomes the survival line (it was 9, the Fate tier); an Atranor item still rolls to survive; each essence brings one charge; the gem sacrifice after a failed Atranor gives all three.
- **Shared rule (`shared/src/deathEncounter.ts`):** `isAtranorSurvivalRoll` (total 7 or more) and `atranorEssenceGodCount` (1 at 7, 2 at 14, 3 at 20 or more, 3 with an Atranor item, 0 below 7). The old tier helpers `isDeathEncounterSurvivalOutcome` and `deathEncounterEssenceUses` are removed.
- **Server (`encounterGenerator.ts`):** both resolution paths decide Atranor survival and death by the total. A return adds that many different essences of the avatar's element, one charge each (new `server/src/engine/atranorEssenceReward.ts`); an avatar without an element gets different essences of any element. An Atranor item (solution type 77) among the used solutions means all three. `applyFortuneSacrificeReward` now grants all three.
- **Client (`visibleEncounterRewards.ts`, `ResultBlock.tsx`):** Atranor's rewards show by the total, one charge each.
- **Note:** an Atranor item rolls d20+6 (primary +5, rare +1, D-054), so its lowest total is 7, and with the new line it always survives.
- **Tests:** new `server/src/engine/atranorEssenceReward.test.ts` (survival line, god counts, the item, distinct picks, no element); `atranorSystemEvent.test.ts` now expects the three fire gods for its Rokur instead of one essence with three charges; a client case for Atranor rewards by total.
- **Verification (local, Podman PostgreSQL):** server tests 64/64, client tests 49/49, `npm run typecheck` passed. Not played.

## 2026-11-23 — balance pass, lower roll bonuses, a rare item's +1, an own essence on 24 or higher (D-054)

- **Released** 2026-11-24 at 11:09 UTC in 0.9.0-beta.83 (see `docs/DEPLOYMENT.md`).
- **Babuni's direction:** the game is a little too easy. The primary slot goes from +7 to +5, every secondary solution from +5 to +2, and the dice stays at +0. Rare items add +1 to every roll made with them. A total of 24 or 25 always brings one extra essence of the avatar's own element on top of the encounter's rewards, and the 25's own extra reward is removed. Babuni's answers to Claude Code's questions: the essence is certain, not a chance; a 26 (a rare primary item on a natural 20) also earns it, so the rule is "24 or higher"; rare means the items with the rare frame.
- **Slot bonuses (`shared/src/diceInterpreter.ts`):** `PRIMARY_SOLUTION_ROLL_BONUS` 5, `SECONDARY_SOLUTION_ROLL_BONUS` 2. The highest new total is 25 on a primary slot and 22 on a secondary slot. `displayRollAsD20` now uses a fixed `HIGHEST_STORED_ROLL_TOTAL` of 27, so totals stored with the old +7 still show as they were, and anything above 27 is still read as an old 1–100 roll.
- **Rare items (new `shared/src/solutionRarity.ts`):** `isRareSolution` is the rule the rare frame already used: the four Atranor items (type 77), the Frostbane Glaive and Zephyrstring Lyre (kept in the essence inventory) and the Titanpike (legendary icon). Essences are not rare. `client/src/ui/common/solutionFrameLook.ts` now uses the shared rule. `server/src/engine/encounterResolver.ts` adds `RARE_SOLUTION_ROLL_BONUS` (+1) to the roll of a pick whose item is rare, as a primary or an alternative, in a set too; the snapshot's stored totals still hold only the slot bonus. The client adds the same +1 to the solution tooltip's notation (a rare primary shows `d20+6`) and to the portrait's roll breakdown (`rollBreakdown.ts`).
- **Own-element essence (`server/src/engine/ownElementEssenceBonus.ts`):** a successful normal encounter with a total of 24 or higher always adds one random essence of the avatar's element. The one-in-five chance on 25 or higher (D-053) is gone.
- **The 25's extra item is removed:** `server/src/engine/roll25Reward.ts` and its test are deleted, and `encounterGenerator.ts` no longer adds a normal item on a 25 or two extra charges when the row is full (D-038). The `rewardChargeBonus` field stays in the contracts so stored results still read.
- **Tests:** dice tests and the client breakdown tests use the new bonuses; new resolver cases for a rare primary, a rare alternative and a rare pick in a set; the essence-bonus test now checks 24, 25 and 26 and no chance roll; `systemEventInventory.test.ts` now expects the essence its forced high roll always earns. That test used to fail at random about one run in five, because of the old 20% chance.
- **Verification (local, Nobara, PostgreSQL in Podman `morkahja-db`):** server tests 59/59 and client tests 49/49 passed; `npm run typecheck` (shared, server, client build) passed. ESLint on `SolutionBlock.tsx` reports the same 4 errors and 2 warnings as before the change. Not played in a browser.
- **Known limitations:** an encounter already dealt before the deploy keeps the totals rolled with +7/+5, because the rolls are stored when the encounter is created. The portrait breakdown of such an old result may show other numbers. The Patch notes overlay is not updated yet.

## 2026-11-21 — Essences of the avatar's own element (D-053), bigger grid pictures; 0.9.0-beta.82

- **Version and patch notes:** 0.9.0-beta.82 in every `package.json`, `package-lock.json` and `PatchNotesOverlay.tsx`.
- **Released** 2026-11-21 at 23:45 UTC as 0.9.0-beta.82 (`main` at `f553de4d`, frontend `20261121-234508`, backup `20261121-234506`); see `docs/DEPLOYMENT.md`.

### Essences of the avatar's own element (D-053)

- **Babuni's direction:** avatars start with essences of their own gods' element; essences of other elements are lost faster (two per loss, the last one alone); a total of 25 or higher has a 20% chance of an extra essence of the avatar's element. Babuni chose "25 or higher" and "other elements first" when asked.
- **Elements:** new `shared/src/essenceElements.ts` holds the essence-to-element table (moved from `client/src/ui/common/solutionFrameLook.ts`, which now re-exports it) and the races' elements from the world-building archive: Rokur fire, Verdani water, Aevis air, Grimnir earth.
- **Starting essences (`inventoryService.ts`, `buildInitialAvatarSeedIds`):** the three starting essences come from the avatar's element only, so a new avatar holds its three gods' essences.
- **Losses (`consumeEssenceLossesState`):** on Hardship and Misery, each essence loss takes two essences of other elements while two or more are left, the last one alone, and only then one of the avatar's own. Both encounter paths in `encounterGenerator.ts` pass the avatar's element (`ownElementForAvatar`). Without an element the old random loss applies.
- **Bonus (`server/src/engine/ownElementEssenceBonus.ts`):** a successful normal encounter with a total of 25 or more adds, one time in five, a random essence of the avatar's element to the rewards, on top of the prosperity essence and a 25's item (D-038). The client shows it like any reward essence.
- **Tests:** new `server/src/services/essenceElementRules.test.ts` (starting essences for all four races, the loss order and exception, Hardship/Misery, the bonus thresholds). `systemEventInventory.test.ts` now expects the faster loss: its fire avatar with air essences loses 4 essences, not 2, on a Misery at difficulty 2.
- **Verification:** all server tests (63) and client tests (49) passed, server and shared typecheck and the client build passed. After a restart of the local backend, a new Rokur and a new Verdani (throwaway test player) started with Fyraan, Solriel, Khaotys and with Nereval, Sylvanus, Aerisara. Losses and the bonus not played; existing avatars keep their essences.

### Bigger pictures in the inventory and skillbook

- **Babuni's direction:** the solution pictures in the Inventory and Skillbook grid should be a little bigger and use the panel's width, with a little space left between the frame and the pictures.
- **Change (`SolutionGridOverlay.tsx`):** the 72 px cap on each picture is gone, so a picture fills its column; the gap between the five columns went from `clamp(8px, 2vw, 14px)` to `clamp(2px, 0.5vw, 4px)` and the side margin inside the frame from `clamp(14px, 4vw, 28px)` to `clamp(5px, 1.2vw, 7px)` (a first step to 4–8 px gaps and 8–12 px margins was still too small for Babuni: "as big as possible"). The row gap is now only the buttons' own 4 px above and below.
- **Effect, measured in the local game (headless Chromium):** at a 1280 × 900 window a picture grew from 72 to 88 screen px; at a 390 × 844 phone from 63 to 70. The cells now fill the panel; the round frame stays inset in its cell so an essence's corner pieces fit, and with five columns those corners nearly touch. A larger panel (a tall window) gains more, since nothing caps the size any more.
- **Verification:** client tests (49) and the production build passed; screenshots of both panels on desktop and phone size with a throwaway local test player. Babuni saw the first step locally ("slightly better already") and approved the release of the second.

## 2026-11-21 — Remade pictures marked in the game data; reward tooltips wait for arrival; items no longer cut off; panel titles on the plate; 0.9.0-beta.81

- **Version and patch notes:** 0.9.0-beta.81 in every `package.json`, `package-lock.json` and `PatchNotesOverlay.tsx`.
- **Released** 2026-11-21 at 15:50 UTC as 0.9.0-beta.81 (`main` at `94a121e1`, frontend `20261121-155018`, backup `20261121-155015`); see `docs/DEPLOYMENT.md`.

- **Inventory and Skillbook titles on the plate (Babuni's direction):** the panel's title no longer stands inside the panel; it is on the plate on the frame's top edge, where the region name opens the world map, reading "Inventory" or "Skillbook". Clicking the plate closes the panel (Babuni's choice). The panel's frame now sits just outside its clipped box (`SolutionGridOverlay.tsx`, `panelFrameLayerStyle`), so the plate is whole instead of half covered, and the encounter's own region plate steps aside while a panel is open (`EncounterImageBlock.tsx`). `DecorativeEdgeFrame` takes `regionButtonLabel` for a plate that does something other than the map ("Close the inventory"); `GameEnvironment` passes `onClosePanels`. Checked on a throwaway preview page with the real panels over a region plate (screenshots, and a click on "Close the skillbook" closed it); typecheck and client tests passed. Not yet tried in the game.

- **Older pictures less zoomed (Babuni: items were cut off):** pictures with a painted frame were zoomed 1.3× inside the drawn frame, which cut into the items themselves (a potion's sides, keys, weapons). Now 1.12× (`PAINTED_FRAME_ZOOM`): most of the painted rim still sits under the frame, and items inside it stay whole. Items painted breaking out of their old frame into the corners (Titanpike, the torch, Everglaive) can only be whole once remade. Remade pictures are not zoomed. Checked on the preview page with real pictures at 72 and 120 px.

- **Reward tooltips (Babuni's direction):** after a roll, a reward's slot in the result bar was already in place (invisible) while the die or used solution hovered and flew and the reward flew in, so a mouse resting where the die was rolled opened the reward's tooltip early. A reward now takes no pointer (no tooltip, no tap) until its flyer has landed and it fades in; from then on it is hoverable before it can be collected. `rewardShown` in `ResultBlock.tsx`; losses already behaved this way. Typecheck and client tests passed; not yet tried in a played encounter.

- **Babuni's direction ("fix that"):** a remade solution picture should show whole under the drawn frame without a code change per picture. A solution record now carries `mSolutionIconFrameless: true` for a remade picture without a painted frame; the game reads it from the content it already loads (`solutionFrameLookFor`, `solutionFrameIndex.ts`; several solutions sharing a picture count it frameless if any of them says so). `FRAMELESS_SOLUTION_ICONS` is gone.
- **Data:** every picture remade so far is marked in `server/game/solutiondata.json`, 24 solutions in all: the first eight (10001–10006, 10246, 10247), the 14 Babuni uploaded between 14:59 and 15:50 before the editor ticked the mark (Shadowgate Key, three maps, Hearthguard Stew, Arcanist's Lodestone, Windward Bulwark, two pairs of boots, Aquatic Emblem, Healing Dewdrop Pendant, Aeriel's Soar, Aetheria's Star, Aerisara's Breath), and Healing Elixir and Flameheart Amulet, which the admin tool already marked on upload at 16:08 (its first real use). Its commit `5b03bfa4` also took the first eight marks along from the uncommitted working tree.
- **Babuni Admin:** picking a new picture in the solution editor ticks the flag, and a checkbox shows and changes it; saving writes it live, to MorkahjaWebApp and to GitHub like any edit (babuni.admin CHANGELOG).
- Also removed a needless `useMemo` in `SolutionImage` that the React Compiler lint refused.
- **Verification:** client tests 49 passed (`solutionFrameLook.test.ts` checks the flag, the zoom and that the first eight are marked; tier tests no longer depend on which pictures are remade), `tsc -b`, lint of the frame files and `verify:static-data` passed; the local game server serves the eight flags. Live needs a release, since the live code still reads the old list.

## 2026-11-21 — Drawn frames on every solution picture, charges on the picture; 0.9.0-beta.80

- **Frames (Babuni's design):** remade solution pictures come without a painted frame; the game draws one in the encounter frame's language, made round. Standard (skills and simple items): a 2 px line on the picture's edge, a 1.5 px line with random gaps, a 0.8 px line (scaled with the picture's size). Essence: four corner pieces with 45° cut corners and an element plate in each (fire, water, air, earth, by the god's tribunal in the pantheon). Rare: an outer ring broken at eight points, a ring of beads, diamonds on the sides and points on the corners. Files: new `client/src/ui/common/SolutionFrame.tsx`, `solutionFrameLook.ts`, `solutionFrameIndex.ts`.
- **Which pictures (Babuni: the frame is part of the UI, on top of every item, not part of the item graphics):** every solution picture is two layers, the picture clipped round and the drawn frame on top. Pictures not yet remade are zoomed 1.3× inside the frame so their painted laurel rim is cut away; icons in `FRAMELESS_SOLUTION_ICONS` (now `skill_learn`, `skill_buy`, `skill_lockpick`, `skill_search`) are shown whole. Rare is a proposal: the Atranor items (type 77), non-essences in the essence inventory, and icons named legendary or epic.
- **Where:** `SolutionImage` replaces the solution `<img>` in `SolutionBlock.tsx`, `SolutionGridOverlay.tsx`, `ResultBlock.tsx`, `LevelUpChoiceBar.tsx`, `EssenceSlotsRing.tsx` and `partyParticipantChoiceBadge.tsx`. The solution bar's round icon shell no longer clips, so an essence's corners show. Pictures in flight (rewards, losses, uses, landings), the used solution hovering over its slot, the starfield and the avatar's inflow carry the same frame; the drawing is shared SVG markup in `solutionFrameMarkup.ts` (`createSolutionPictureElement` for the plain-DOM flights).
- **Charges on the picture (Babuni's direction):** a small hexagon plate at the bottom right of each picture shows how many charges the player holds, in the inventory and skillbook grid (`item.uses`) and on the encounter's solution choices (the matched item's charges; none on an unavailable choice or while a refill brings in another item). Nothing shows at 0. `SolutionChargeBadge` in `SolutionFrame.tsx`, a `charges` prop on `SolutionImage`.
- **Pictures:** `skill_learn`, `skill_buy`, `skill_lockpick` (Open Lock, 10004) and `skill_search`, `10247_pouch`, `tool_map_enchanted_glades`, `tool_map_fae_pastures` and `10246_jar` are Babuni's remade, frameless pictures (committed by the admin tool, now in main) and listed in `FRAMELESS_SOLUTION_ICONS`.
- **One checkout, one branch (Babuni's direction):** local main fast-forwarded to GitHub main (14 commits, admin pictures and the D-051 artwork standard; this frame decision is D-052). The admin tool's side checkout `~/Projects/Morkahja-content-commits` and every branch other than `main` were removed locally and on GitHub, after checking that their work was already in main; the admin tool now commits saves here on main (babuni.admin CHANGELOG).
- **Frames in flight, checked in a browser:** a reward flight run through the real flight code (`playIconFlightToElement`) carries the frame (headless Chromium, mid-flight screenshot). An earlier look showed bare pictures in flight because the Vite dev server had kept stale copies of the changed files after the working tree was set aside and restored for a pull; touching the files made it reload them.
- **Version and patch notes:** 0.9.0-beta.80 in every `package.json`, `package-lock.json` and `PatchNotesOverlay.tsx`.
- **Released** 2026-11-21 at 13:52 UTC as 0.9.0-beta.80 (commit `60f9558b`, frontend `20261121-135249`, backup `20261121-135246`); see `docs/DEPLOYMENT.md`.
- **Dev preview:** `client/dev/solution-frames.html` (served by the Vite dev server only; not part of the build).
- **Verification:** client tests 49 passed (new `solutionFrameLook.test.ts`: every essence in `solutiondata.json` has an element), `tsc -b` passed, no lint findings in the new files. Preview page with real solution data (standard, essences, rare items, old and remade pictures) at 72 and 120 px. Not yet checked in a played encounter or on a phone.

## 2026-11-21 — Solution artwork redesign standard (documentation only)

- Added `docs/SOLUTION_IMAGE_STANDARD.md` (D-051): 512 × 512 frameless circular WebP illustrations, transparent outer canvas, fully contained objects for items, and full-circle compositions for abilities. Source and lore checks are required before each replacement.
- Recorded the planned per-solution review in `docs/ROADMAP.md`, with corresponding design, decision and development notes. **No game icon was replaced, tested or deployed** by this documentation update.

## 2026-11-19 — Room updates arrive at once; no leftover inactivity code; bots keep a player's pace; 0.9.0-beta.79

- **Room updates (Babuni's direction: "smoother multiplayer, still low performance"):** the game screen no longer asks for its room every 3 s (every 0.25 s while watching someone else's level-up or Atranor). It keeps one waiting request open; the server answers the moment the room looks different to that player, or after 25 s. Every saved room bumps an in-process counter (`server/src/db/roomChanges.ts`), announced after COMMIT and never for a rolled-back save; `GET /room/active` takes `wait=<version>&room=<roomId>` and returns a `version` (a hash of what the player sees). Without `wait` it answers at once as before, so the bots and older clients are unaffected. Files: `roomChanges.ts`, `postgresDocumentStore.ts`, `roomController.ts`, `shared/src/contracts.ts`, `client/src/api/http.ts`, `GameEnvironment.tsx`; new test `roomChanges.test.ts`.
- **Leftovers removed (Babuni's direction: nobody is marked inactive or disconnected; players leave a room themselves):** the idle-kick system switched off on 1 June 2026 (`ROOM_INACTIVITY_ENABLED`, `INACTIVITY_MS`) is gone, with `disconnectedAt` and the "re-engage after inactivity" paths that could bring a participant back into play. Only a fallen avatar (`disengaged`) is left out of a party now. Four tests of the old behavior were removed. Files: `roomService.ts`, `roomDtoMapper.ts`, `RoomParticipant.ts`, `roomConstants.ts`, `roomService.test.ts`.
- **Bots, found in the production log:** a bot that joined during someone else's level-up pressed Continue every 3 s and was refused (`WITNESS_READONLY`, 240 times in the log, e.g. 22:20–22:21 UTC on 18 November in Babuni's room). A witness now waits for the room to reach `waiting_continue`. The bots also think and read results a little faster (4–6.5 s and 6.3–7.5 s, were 4.5–9 s and 6.9–10 s), still never faster than the game's own animations allow; in a party everyone waits for the slowest Continue. File: `server/scripts/bot-adventurers.ts`.
- **Not changed (left for Babuni):** Lore, Inventory and the Skillbook still hold a party's advance while one of them is open (a pause, from June). A player who closes the tab without choosing stays in the party, and the others wait until they leave.
- **Verification:** `npm run release:check` passed (client 48, server 56). In the local game (own backend on port 3100 and client on 5174, test player ChoiceTester with local bots Sylvaen and Thalyss): a Call for help, both bots joined during a level-up and witnessed without errors; over 9 encounters at a player's pace a round took 13–16 s, and the next encounter followed my Continue after 4–6 s (7–9 s with the old bot pace); the screen heard each change within a fraction of a second and made 65 room requests in 150 s. Not tried: two real people, a phone, the production proxy.
- **Version 0.9.0-beta.79** (Babuni approved the release on 2026-11-19). Patch notes in `PatchNotesOverlay.tsx`. **Released** 2026-11-19 00:38 UTC from `e0bd2837`; the live script `index-CKl0A5U4.js` contains `0.9.0-beta.79`; backup `20261119-003759`. See `docs/DEPLOYMENT.md`.

## 2026-11-18 — Every use hovers first; roll numbers fly into the avatar; "Make your choice" banner; 0.9.0-beta.78

- **Hover before the flight (Babuni's direction):** a single solution or a single die now rises from its place and hovers with its roll for the time a set's last pick does (0.3 s rise, 0.7 s read), then flies into the encounter. Rewards and losses wait for it. Files: `rewardFlyAnimation.ts` (`riseAndHover`), `ResultBlock.tsx` (`flyAfterHover`, `spentFlightDurationMs`).
- **Numbers into the avatar (Babuni's direction):** as solutions or dice fly into the encounter, their roll numbers fly down into the middle of the avatar and shrink away (0.7 s); only then does the total grow on the avatar. A set's numbers go together. From the commit until they arrive the own avatar holds its roll back, at most 5 s (`avatarRollHold.ts`, which replaces `levelUpRollHold.ts`; `flyRollNumbersToAvatar`, `hoverRollNumbers`). The own avatar no longer shows the chosen die or solution before the roll; party members still do.
- **The big number (Babuni's direction):** grows in (0.48 s) and then stands still; Babuni removed the pulse after seeing it. Files: `partyParticipantChoiceBadge.tsx`, `index.css`.
- **Level-up pick (Babuni's direction):** instead of bouncing it plays the solution's use animation mirrored (1.73 s), shows its roll for 0.7 s, and its number flies into the avatar; the pick then stays a moment over the result fading in, so it does not dim. File: `LevelUpChoiceBar.tsx`.
- **"Make your choice" banner (Babuni's design):** replaces the "Choose your reward" title. A slim deep-red (`#330000`) band runs across the picture from frame to frame, pointed where it meets the frame, and rises 45° into a plate in the middle like the region plate; three gold lines run around it (thick on the edge, broken, thin further out) and meet the frame at 45°. Files: new `ChoiceBanner.tsx`; `encounterFrameGeometry.ts` (`bannerLine`, `bannerFieldPath`).
- **Found while testing:** the level-up hand-over to the result never happened in development, because the bar's "still mounted" flag was cleared by React's test mount and its own state change cancelled the hand-over; both fixed before commit.
- **Verification:** client tests (48), server tests (55), typecheck and build passed. In the local game (own servers on ports 3100/5174, test account ChoiceTester), frame by frame: the plain die hovering with 6, flying, its 6 travelling into the avatar and the big 6 growing; a single solution doing the same with 13; a level-up pick with the mirrored animation, its 20 flying into the avatar and four rolled rewards growing out around it (the server's prepared result matched); the banner up close. Not watched: a solution set's numbers flying into the avatar, phone size, a party member's view.
- **Version 0.9.0-beta.78** (Babuni approved the release on 2026-11-18). It carries everything since `52952f0e`: the level-up choice (D-049) with its pick-first order, the avatar roll, the hover and number flights, the banner, and the timing fixes for losses and rewards. Patch notes in `PatchNotesOverlay.tsx`. **Released** 2026-11-18 21:56 UTC from `56df7ccc`; the live script `index-CV1qERzG.js` contains `0.9.0-beta.78`; backup `20261118-215634`. See `docs/DEPLOYMENT.md`.

## 2026-11-18 — Level-up: pick first, the pick rolls; the roll stands big on the avatar (released in 0.9.0-beta.78)

- **Level-up order (Babuni's direction, D-049 amended):** the three choices replace the die from the start. Picking one moves it to the middle of the bar, where it bounces while it rolls (at least 1.2 s), shows the roll for 1.3 s, and stays as the first reward while the rolled rewards grow out of the encounter around it. Nothing else shows the roll meanwhile (`levelUpRollHold.ts`). Files: new `client/src/ui/game/blocks/LevelUpChoiceBar.tsx`; `EncounterImageBlock.tsx`, `ResultBlock.tsx` (`levelUpPickedFirstId`), `SolutionBlock.tsx` (a hidden bar is no longer clickable under a panel); server `roomService.ts` (`chooseLevelUpReward` rolls when called before the roll; `submitChoice` passes the pick), `roomDtoMapper.ts` (`levelUpChoiceIds` on the encounter), `shared/src/contracts.ts`; bots pick before the roll (`bot-adventurers.ts`).
- **Roll on the avatar (Babuni's direction):** the image of the used solution or die is gone from the portrait; the roll stands big in its middle. The avatar's tooltip now ends with two sections: the used solution (name and text, or "Dice") and "Roll N" with the roll's parts. Party members, whose portraits have no tooltip, keep these as the big number's own tooltip. Files: `partyParticipantChoiceBadge.tsx` (`participantChoiceDetails`, `ChoiceDetailSections`), `AvatarPanel.tsx`.
- **Verification:** server tests (55, including a new case in `systemEventLeaveOnce.test.ts`: the encounter offers three choices before the roll, an unknown one is refused, the pick rolls and the rewards are one per 5 plus the pick, it resolves exactly once), client tests (48), typecheck and production build passed. In the local game (own backend on port 3100, test account ChoiceTester): choices before any roll, the pick showing 14, then three rewards around it; a solution set's big "2" on the avatar with "Dice" and "Roll 2 / 5 − 1 / 1 − 1" in its tooltip. Not tried: the bots' new pick-first path in a running game, phone size, a party member watching.

## 2026-11-18 — A loss waits for the die; hovering rolls hide under panels (released in 0.9.0-beta.78)

- **Loss after the die (Babuni's report):** when a roll lost something, the lost essence flew into its slot while the rolled die was still flying into the encounter. Losses now start once the die (or the used solution) has flown in and vanished, as the rewards already did. File: `ResultBlock.tsx` (`spentFlightDurationMs`, used before `playLossRevealFlights`).
- **Hovering rolls under panels (Babuni's report):** in an encounter needing several solutions, the committed set with its rolls stayed visible over Lore, Inventory, Skillbook and the map. The solution bar now hides completely while one of them is open (`panelOpen` in `SolutionBlock.tsx`, set by `EncounterImageBlock.tsx`).
- **Rewards after the die (Babuni's report):** rewards also started to grow out while the die was still flying (they waited 80% of the flight). Rewards and losses now share one wait: the die's 0.7 s face, the whole 0.9 s flight, and for a solution set 0.12 s for each further icon. The level-up choices appear after the same full flight.
- **Hover on the level-up choices (Babuni's report):** the three choices lacked the game's usual hover (lift, brighten, gold glow); they now use it like the solutions and rewards.
- **Verification:** client tests (48), the typecheck and the production build passed. Not yet watched in the game: Babuni's own local server was running and did not know the test account, so it was left alone.

## 2026-11-18 — Level-up reward choice (D-049, released in 0.9.0-beta.78)

- **Change (Babuni's design, D-049):** after the level-up roll the player chooses one of three rewards from the avatar's race and role types, shown in the solution bar under "Choose your reward" with the usual tooltips (hover, or long press on touch). The roll now adds one rolled reward per 5 on the d20 (none below 5, four with a 20, the fourth being a rare type-15 item); the rolled rewards and the pick then emerge together. The bots pick at random. Files: `server/src/services/encounterGenerator.ts` (`levelUpRolledRewardCount`, `levelUpChoiceIdsForAvatar`, the choice in the prepared outcome), `roomService.ts` (`chooseLevelUpReward`, Continue waits for the pick, stepping away keeps it open), `roomController.ts`, `roomRoutes.ts` (`POST /room/level-up/choice`), `types/encounter.ts`, `RoomParticipant.ts`, `shared/src/contracts.ts`, `client/src/api/http.ts`, `ResultBlock.tsx`, `EncounterImageBlock.tsx`, `server/scripts/bot-adventurers.ts`.
- **Room sweep fix (D-048):** the "superseded" rule compared every room with every other room; on the local database with 2,269 open rooms the start-up sweep ran for over a minute, and the server waited for it before listening. The newest room per avatar is now grouped once and joined (495 ms on the same data), and the sweep starts after the server listens. Production had 19 rooms, so it was not yet affected.
- **Tests:** new `levelUpChoice.test.ts` (roll bands; three different race or Warrior rewards that avoid the rolled ones). `pendingLevelUpRewards.test.ts`: Continue refused before the pick, a reload keeps the same three, the pick resolves it. `systemEventInventory.test.ts`: the chosen reward is in the inventory; its forced level-up roll changed from 96 to 12, because a 20 or more always adds an essence and that made the essence check fail at random. `systemEventLeaveOnce.test.ts`: with the pick made the old double-resolution guarantees hold; with the pick still open, leaving or going away keeps the choice and it later resolves exactly once.
- **Verification:** server tests (55), client tests (48), typecheck and production build passed. In the local game (Playwright, a test account): the roll, then three choices with the title, the tooltip on hover, a pick after a roll of 11 giving three rewards and after a roll of 4 giving only the pick, the choice still there after a reload, and the same at phone size (390 × 844). A local bot rolled, chose "Breath of the Horizon" and continued. A party with a witness watching another player's level-up was not tried.

## 2026-11-18 — Closed and abandoned rooms are removed (D-048, released, server only)

- **Why:** rooms were never deleted. A closed room stayed in the database marked `closed`, and rooms of avatars that died before the death clean-up existed stayed open forever (Thalyss alone was listed in seven from 11–12 Nov).
- **Change (Babuni's direction, D-048):** saving a room as closed deletes it. `sweepAbandonedRooms` removes rooms stored as closed by older releases, open rooms without a living avatar in them, solo rooms whose avatar is in a newer room (only the newest can be returned to), and rooms nobody has looked at for 30 days; the server runs it at start and every six hours and logs the counts. A living avatar's paused solo room younger than 30 days stays. Files: `server/src/db/postgresDocumentStore.ts`, `server/src/server.ts`; test `server/src/services/roomCleanup.test.ts`.
- **Counted first** on the restored backup `20261118-013627` (285 rooms; sha256 and row counts matched the server, so that backup is proven too; the copy was deleted): 220 closed, 0 without a living avatar, 16 superseded (Sylvaen 9, Thalyss 7), 30 untouched since June–September; 19 stay.
- **Verification:** the new test (closed in and outside a transaction; each sweep reason; a 29-day paused room and an older shared room kept; a dry run deletes nothing) and all server tests (54) passed; the typecheck passed. The local backend started and logged "Removed 1 abandoned room(s): 0 closed, 1 without a living avatar, 0 untouched for 30 days".
- **Released** 2026-11-18 02:37 UTC from `52952f0e` (client unchanged at 0.9.0-beta.77). The first live sweep removed 266 rooms: 220 closed, 0 without a living avatar, 16 superseded, 30 untouched, as counted. The bots played on afterwards.

## 2026-11-18 — Rooms stuck after the choice move on again (released, server only)

- **Problem:** the backup of 18 Nov 00:56 UTC (restored into a throwaway `postgres:18` container; sha256 and row counts matched the server) shows Varrokh's room at `active_encounter` with Varrokh `ready_to_continue` and a prepared result since 16 Nov 11:54 UTC (beta.75), and Thalyss's room at `active_encounter` with Thalyss `resolved` and Continue pressed since 12 Nov 16:22 UTC. Both were alone, engaged and with nothing open. Running the current room code against that copy, the poll left both rooms as they were and Continue was refused (`INVALID_ROOM_STATE`), so nothing could ever move them again. Which older code path left them so was not found.
- **Change:** `tickRoom`, which every poll of the active room runs, now moves a room that is still `active_encounter` while every engaged participant is past choosing (`ready_to_continue` or `resolved`) on to `waiting_continue`, inside a row-locked transaction; the usual rules then apply, so a room where everyone has pressed Continue advances at once. File: `server/src/services/roomService.ts` (`isStrandedActiveEncounter`, `releaseStrandedActiveEncounter`).
- **Verification:** against the copy, Varrokh's room went to `waiting_continue` and his Continue started a new encounter; Thalyss's room went straight to a new encounter. New regression cases in `roomService.test.ts` for both shapes. Server tests (53), client tests (48) and the server typecheck passed. The restored copy was deleted afterwards. Thalyss is also still listed in seven abandoned rooms from 11–12 Nov; those are left alone.
- **Released** 2026-11-18 01:36 UTC from `50c403d7` (client unchanged at 0.9.0-beta.77). Thalyss finished 7 rounds at 01:38:49 UTC; Varrokh logged no stuck line in the following five minutes.

## 2026-11-18 — A bot stuck in its own room leaves and starts over (released, server only)

- **Problem:** on production Thalyss (the on-and-off bot) had not finished a 7-round session since at least 16 Nov 22:56 server time: no "played 7 rounds" line across two restarts and about 20 hours, and no error line either, so it was waiting in a room that never moved. Babuni remembers playing in its room earlier. A restart with `morkahja-deploy bots-start` on 18 Nov 00:38 UTC did not help (still no session 7 minutes later). The room itself was not inspected; reading production data was not authorised.
- **Change (Babuni's direction: "make him leave and start over"):** Varrokh and Thalyss now watch their own room. When nothing visible (room state, everyone's choice and Continue) has changed for 3 minutes (`STUCK_MINUTES`) while another player is in it, the bot logs where it was stuck, leaves, and starts a new room; Thalyss also starts a new 7-round session. Alone, it only logs the stuck state once, because leaving a solo room just pauses it and the bot would come straight back. The 3 minutes count again after Thalyss's rest. File: `server/scripts/bot-adventurers.ts` (`leftStuckRoom`, `roomFingerprint`, shared with Sylvaen's help check).
- **Verification (local backend, Thalyss only, verbose):** with the default 3 minutes, 6 rounds over two sessions and a rest played without the rule firing; with `STUCK_MINUTES=0.05` the solo report fired once per state and play went on. The leave-and-start-over path with another player in the room was **not** exercised; it uses the same leave calls as Sylvaen's "giving up and leaving", which works in production. The script is outside the server typecheck.
- **Released** 2026-11-18 00:56 UTC from `dfcc262f` (backend and bots; the client is unchanged at 0.9.0-beta.77). **Found right after:** both Varrokh and Thalyss were stuck alone in their own rooms, which stay at `active_encounter` after the bot's choice (Varrokh `ready_to_continue`, Thalyss `resolved` with Continue pressed). So Varrokh was stuck too, and the cause is not a second player. Not yet fixed; the rooms were not inspected.

## 2026-11-17 — A spent slot refills from the same kind, a single die flies in, no quick repeats; 0.9.0-beta.77

- **Change (Babuni's direction, D-045):** in an encounter that needs several solutions, a slot whose item has no charge left now refills from another item of the slot's alternative type in the inventory, so one encounter can use several items of the same kind. The slot shows the item it will take next. The slot's own item is used while it has charges; refills go lowest id first and never take an item shown in another slot; a refill rolls in the alternative range (50–100) with its own roll per copy. Picks already locked keep their item and roll. This replaces D-019's "a different item is not substituted". Files: `shared/src/solutionSet.ts` (server and client share it), `SolutionBlock.tsx`; tests `server/src/engine/solutionSetRefill.test.ts`, and two older tests updated to the new rule.
- **Loading screen:** the version (`Version 0.9.0-beta.76`) sits at the bottom, as in Settings. File: `LoadingScreen.tsx`.
- **No quick repeats (D-047):** an encounter that was just played waits for at least three others before it can be drawn again; the fourth encounter after it is the earliest it can return. Each room keeps its last three random encounters (`recentEncounterIds`, also in the solo checkpoint; a new room starts with the avatar's last encounter). The land roll is unchanged; inside the chosen land the recent ones sit out. Written follow-ups, Atranor and the level-up are exempt, and a land with nothing else left still draws. Files: `server/src/services/encounterGenerator.ts` (`ENCOUNTER_REPEAT_GAP`, `recentAfter`), `roomService.ts`, `soloRoomCheckpointService.ts`, `EncounterRoom.ts`; tests in `regionEncounterSelection.test.ts`.
- **A single die flies in (D-046):** in an encounter that needs one solution, the rolled die now shows its number where it was rolled for 0.7 s, then flies into the encounter like a solution, and the rewards wait for it. Before, it faded out with the other buttons. Files: `rewardFlyAnimation.ts` (`showDieFace`, `takeCommittedSingleDiceFlight`), `ResultBlock.tsx`. Checked in the local game: the number appeared at 1.9 s, the die took off at 2.6 s and had vanished by 3.5 s, then the rewards emerged.
- **Weather test cycle (local only):** on the dev server, with `localStorage['morkahja.ambiance.cycleTest'] = '1'`, the weather steps A → B → C → D → A, one piece each with no break. Babuni heard every stage with it and asked for the normal weather back, so it is off by default. The dev server logs each piece's land and stage to the browser console. Not in production builds (checked in `dist`).
- **Version 0.9.0-beta.77** (D-015, D-044–D-047). The Admin encounter edits on main, through 20085 (Bucolic Dale), go out with this release. **Deployed** 2026-11-17 03:39 UTC from `885f2b41`; the live script is `index-uoDAD45A.js` and contains `0.9.0-beta.77`; health and content return 200; backup `20261117-033915` restored with matching counts.
- **Verification:** client tests (48) and server tests (53) passed; the typecheck and production build passed. The loading screen shows the version at phone size. Babuni played a refill locally after restarting the backend.

## 2026-11-17 — The plate names the encounter's own land (0.9.0-beta.77, deployed)

- **Change (Babuni's direction, D-044):** the plate on the encounter frame now names the land where the encounter happens, from Babuni's placement list, not only the expansion. Base-game stories set elsewhere show their land, such as Swamp of Karrhu, Fyrskar Mountains or Eldertree Forest; the six Aetherion encounters say Aetherion; Atranor says Atranor; the level-up keeps the land already shown. Encounters missing from the list fall back to the expansion name. The music and weather still follow the expansion. Files: `client/src/ui/game/regionName.ts`, `worldMap/encounterLocations.ts` (regenerated with each land's name), `EncounterImageBlock.tsx`.
- **Verification:** client tests passed (48), including the plate rules. In the local game, Venerable Grimnir (a base-game encounter) shows "Fyrskar Mountains". Deployed with 0.9.0-beta.77.

## 2026-11-17 — World map, region plate, encounter name on arrival, weather, fades on iOS, cursors; 0.9.0-beta.76

- **Region plate (Babuni's design, D-043):** a slim six-sided plate sits on the middle of the encounter frame's top edge, half on the frame and half on the picture, and names the region: Ethera's Vale for the base game, otherwise the expansion's name from the catalog in title case (The Cursed Forest of Keldor, Everwinter Valley, Aetherion). Gold `#ffcc66` in the title font on dark red `#330000`. The frame's top lines rise 45° around it, run over it and come down again; below the edge the same lines close around it. Files: `encounterFrameGeometry.ts`, `LineFrame.tsx`, `DecorativeEdgeFrame.tsx`, `ui/game/regionName.ts`.
- **Encounter name on arrival (D-043):** when an encounter loads, its name fades in over 1.3 s, stays 0.7 s and fades out over 1.3 s. Hovering still shows it. Files: `EncounterImageBlock.tsx`, `EncounterHeader.tsx`, `titleIntro.ts`.
- **Ambiance stage cycle (D-043):** changing land no longer restarts the cycle at stage A. The piece a new land cuts off counts as played, and the new land crossfades in with the stage that comes next (`handoffRunFor` in `ambianceCycle.ts`, `AmbianceBed.tsx`).
- **World map (D-044):** clicking the region plate on the encounter frame covers the picture with a map of Morkahja, opened on the land of the current encounter, marked by a pulsing octagon of frame lines with four triangles overlapping it and pointing to the middle; clicking the plate again or Escape closes it, and Lore, the inventory or the skillbook replace it. Drag to move, wheel or pinch to zoom; the view cannot leave the map. Its own cursor is four gold triangles around a ruby that pull in, with the gem turning gold, while dragging (`client/public/UI/Cursor/move*.png`, AI-drawn like the arrow). Gold ground, dark red lines, straight angled lines only and triangles as the only symbols, with borders layered like the frame's lines. Placements follow Babuni's notes and the MorkahjaWorld archive; see [the placement record](docs/WORLD_MAP.md). The marker sits where each encounter happens, from Babuni's list of all 203 encounters (`docs/data/encounter_locations.csv`, converted to `encounterLocations.ts`); the highlighted land follows that list, Aetherion encounters sit on the city, and Atranor and the level-up show no marker. Files: `client/src/ui/game/worldMap/` (`worldMapData.ts`, `worldMapGeometry.ts`, `WorldMap.tsx`, test), `DecorativeEdgeFrame.tsx` (plate as a button), `EncounterImageBlock.tsx`, `index.css`.
- **Morkahja cursor (D-043):** a gold arrow with a dark red outline and a small ruby, and for anything clickable the same arrow with a gold spark and a gold gem; 32 px with 2x versions for sharp screens, the click point at the tip. The images are an AI-made placeholder design (Claude Code drew them as SVG and rendered them to PNG), not commissioned art. One set of rules in `index.css` applies them everywhere, including the elements that set `pointer`/`default` inline; text fields keep the system cursor; over something with a tooltip (`help`, the reward items) the arrow carries a gold question mark (`help.png`); touch screens show none. Files: `client/public/UI/Cursor/`, `client/src/index.css`.
- **Weather chances (D-043):** every stage now plays 1–4 pieces before the next stage is rolled (was calm 3–7, wind 1–7, approach always 1, storm 2–4); the approach can now last several pieces. When a calm run (stage A) ends, the chance of wind (stage B) is now 50% (was 20%). With both changes a storm begins on average about 21 pieces after a calm run starts (about 34 with only the 50%, about 68 before). A storm now follows about one calm run in five instead of one in twelve; on average a storm comes after about 4.5 calm runs instead of about 11. File: `ambianceCycle.ts`.
- **Breaks and fades (D-043):** the shortest break between pieces is now 0 s, for the dashboard music (was 6 s), the encounter music and the ambiance (both were 7 s); the longest stay 14 s and 21 s. Every music piece now fades in over 1 s and fades out over its last 2 s (it used to start at full volume and stop at its end). The ambiance keeps 1 s in and 2 s out, and music leaving a screen fades out over 2 s (was 0.42 s). Files: `musicTiming.ts`, `MusicEngine.tsx`, `ambianceCycle.ts`.
- **Fades and volume on iPhone and iPad (D-043):** iOS ignores an audio element's volume, so fades and volume sliders did nothing there and pieces started and stopped at full volume. Where a browser ignores it, music, ambiance and sound effects now play through a Web Audio gain node that carries the volume; other browsers keep plain elements. The audio starts on the first tap and resumes after an interruption on the next tap; the audio session is set to `playback` where Safari offers it, so the silent switch behaves as before. Files: `ui/audioGain.ts`, `MusicEngine.tsx`, `AmbianceBed.tsx`, `sfx.ts`.
- **Version 0.9.0-beta.76** (D-015, D-043, D-044). The Admin encounter edits on main, through 20079 (Fearfeaster Gobbl), go out with this release. **Deployed** 2026-11-17 02:07 UTC from `83801ca8`; the live script is `index-D2Rp-wjO.js` and contains `0.9.0-beta.76`; health and content return 200; backup `20261117-020740` restored with matching counts.
- **Verification:** client tests passed (48), including new tests for the region names, the map's no-right-angle rule and its placements, the tab geometry and the stage handoff. The production client build typechecked. Headless Chromium against the local dev server, with a fresh local test account: the plate reads "Ethera's Vale" at desktop and phone size, and the title's opacity rose to 1 by about 1.3 s and was 0 by about 3.3 s. An expansion plate, the stage handoff and the new fades were not seen or heard in play. In a separate test page in headless Chromium: land changes crossfaded over 1 s with plain elements and with the gain route forced on (`localStorage['morkahja.audio.webAudioGain'] = '1'`), the element's own volume stayed at 1 on that route, and the audio engine stayed suspended until a click and then ran. Not tried on an iPhone or iPad.

## 2026-11-16 — Encounter prose revision (deployed 2026-11-16)

- Rewrote the 140 remaining narrative encounters, `20053`–`20193` (the catalog has no `20154`), as present-tense scenes that stop before the player's choice. Preserved named characters, locations, engraved-letter clues, and encounter purposes.
- Preserved earlier revised descriptions through `20052`, the special encounter chain, Atranor, and the level-up label. Corrected the stray word `удар` to `strike` in `20025`.
- No changes to IDs, titles, images, solutions, rewards, difficulties, expansion assignments, elements, subtypes, or follow-on links.
- Verification: static game-data validation and whitespace checks passed; a complete before/after comparison confirmed all 203 records and every non-text value are unchanged. See the [revision record](docs/ENCOUNTER_REVISION.md). Production display was not tested before release. **Deployed** 2026-11-16 22:56 UTC from `a25ed410` with the unchanged client `0.9.0-beta.75` (`index-CKrypy23.js`); the live `encountersdata.json` matches `main` byte for byte, and health and content return 200. The revised paragraphs were not read in the live game.

## 2026-11-15 — An Atranor item is spent, and the previous stack stays gone; 0.9.0-beta.75

- **Fix (Babuni's report and direction, D-041):** using a resurrection item in Atranor brought the life back and left the item in the inventory. The item is now spent, as a solution is spent in any other encounter. The dice in Atranor still spends nothing.
- **Fix (Babuni's report, D-041):** solution stacks from the encounter that just ended were still hovering on Atranor and on a level-up. The stack disappears when it flies into the encounter, and a system event does not bring it back.
- **Version 0.9.0-beta.75** (D-015, D-041). Encounter wording already on main, through Sylvan Sanctuary, goes out with this release.
- **Verification:** client tests passed (45). The Atranor inventory test passed, including an Elixir charge that is gone after a successful return and a system event that opens with no locked stack. The server typecheck passed. A played turn was not watched before release. **Deployed** 2026-11-15 06:09 UTC from `a6865336`. The live script is `index-CKrypy23.js` and contains `0.9.0-beta.75`. Health and content return 200. See `docs/DEPLOYMENT.md`.

## 2026-11-15 — Dice show their rolls and fly in; 0.9.0-beta.74

- **Change (Babuni's direction, D-038, D-039, D-040):** in an encounter that needs more than one solution, a die shows its number when it arrives and then flies into the encounter with the solutions. Dice from an encounter that just ended no longer stay on screen when Atranor or a level-up begins. A hovering die or solution no longer glows, and a stack of dice stays upright. A finished total of 25 adds one extra normal item; when the encounter already grants five rewards, one of those gains two charges. The weather fades from one land into the next: the new land rises over one second while the old land falls over two.
- **Version 0.9.0-beta.74** (D-015, D-038, D-039, D-040). Encounter wording already on main, through Eldertree Grove, goes out with this release.
- **Verification:** client tests passed (45), including the die face, the upright slot and the land overlap. The system-event reset and the 25-reward rule passed. The production client build typechecked. A played turn of this set was not watched before release. **Deployed** 2026-11-15 05:44 UTC from `2c60b1e4`. The live script is `index-6iFa0pcB.js` and contains `0.9.0-beta.74`. Health and content return 200. See `docs/DEPLOYMENT.md`.

## 2026-11-15 — Each die in a set rises after its spin; 0.9.0-beta.73

- **Change (Babuni's direction, D-037):** in an encounter that needs more than one solution, the dice spun in place and then resolved. One press now fills one missing place. The spin finishes, that die rises and hovers, and another press pushes it up, as a solution does. The set resolves when every place is filled. Each die is still its own roll. An encounter that needs one solution is unchanged.
- **Version 0.9.0-beta.73** (D-015, D-037). Encounter wording already on main, through Ashen Revenant Warlock, goes out with this release.
- **Verification:** the client tests passed (44), including `diceSetStep.test.ts`, and the production client build typechecked. The rise was not watched in a played turn. **Deployed** 2026-11-15 04:50 UTC from `c9d6d144`. The live script is `index-DBbMl_0_.js` and contains `0.9.0-beta.73`. Health and content return 200. See `docs/DEPLOYMENT.md`.

## 2026-11-15 — Aetherion has weather; 0.9.0-beta.72

- **Change (Babuni's direction):** the edited recordings for Aetherion, the city, expansion 1004, cover all four stages. The game files them as expansion 4: 12 in stage A, 16 in B, 12 in C and 12 in D. The copies in the game were brought to about −38 LUFS. The drop folder was left as edited. Urcogor is the land still without recordings.
- **Version 0.9.0-beta.72** (D-015, D-032).
- **Verification:** the client tests passed, including that expansion 1004 uses the recordings filed as 4. The game copies measured −38.6 to −37.9 LUFS. They were not heard through a cycle. **Deployed** 2026-11-15 04:10 UTC from `89afb765`, then the encounter wording through Tempestwailer Wildheart at 04:12 UTC from `1b443c8e`. The live script is `index-BmfdD2gh.js` and contains `0.9.0-beta.72`. Health, content, and the weather for the base game, Keldor, Everwinter and Aetherion return 200. See `docs/DEPLOYMENT.md`.

## 2026-11-15 — Unreleased: the dice and a solution last the same time; 0.9.0-beta.71

- **Timing (Babuni's direction, D-036):** tapping a solution or the dice played for different lengths. The solution wiggle was 1.5 s, its roll was committed at 1.8 s, and the dice spin was 1.35 s. Both base animations now last 1.73 s, and the roll is committed when that animation ends. The rise after a set pick, the wait after the last roll, and the hover bob are unchanged.
- **Fix:** a clickable Scribes notice is a button, so the browser's gray face showed as a square behind the dark panel. The button now has no face and no border of its own.
- **Version 0.9.0-beta.71** (D-015, D-036). The local run script is on this line as well. Everwinter Valley below remains 0.9.0-beta.70.
- **Verification:** client tests and the client typecheck, recorded with this step. The animations were not watched in a played turn. Shipped 2026-11-15 inside 0.9.0-beta.72.

## 2026-11-15 — Unreleased: the new weather is Everwinter Valley; 0.9.0-beta.70

- **Change (Babuni's direction):** the recordings just filed as expansion 2 belong to Everwinter Valley, expansion 1003. The drop-folder names are now `3stage`, and the game copies live in folder 3. Urcogor has no recordings. The loudness is unchanged.
- **Version 0.9.0-beta.70** (D-015, D-032).
- **Verification:** the client tests passed, including that expansion 1003 uses the recordings filed as 3 and expansion 1002 has none. They were not heard through a cycle. Shipped 2026-11-15 inside 0.9.0-beta.72.

## 2026-11-15 — Unreleased: Urcogor Ravage has weather; 0.9.0-beta.69

- **Change (Babuni's direction):** the edited recordings for expansion 1002, Urcogor Ravage, cover all four stages. The game files them as expansion 2: 16 in stage A, 16 in B, 12 in C and 13 in D. The copies in the game were brought to about −38 LUFS, from −56.7 to −12.7 in the edited files. The drop folder was left as edited. Everwinter and Aetherion still have none.
- **Version 0.9.0-beta.69** (D-015, D-032).
- **Verification:** the client tests passed, including that expansion 1002 uses the recordings filed as 2. The game copies measured −38.4 to −37.1 LUFS. They were not heard through a cycle. Corrected the same night, and the Everwinter filing shipped 2026-11-15 inside 0.9.0-beta.72.

## 2026-11-15 — Each solution and each die rolls on its own; 0.9.0-beta.68

- **Change (Babuni's direction, D-035):** an encounter of difficulty 2 asks for two separate rolls. Each chosen solution, including a second charge of the same item, plays its animation, rises, and hovers with its own roll. Each gap the dice fills is its own spin and its own roll, so the dice with no solution at difficulty 2 spins twice. The outcome is still the average.
- **Version 0.9.0-beta.68** (D-015, D-035).
- **Verification:** `encounterResolver.test.ts` and `solutionSetChoice.test.ts` passed, including two separate dice faces averaged with the solution. Client tests passed (43), including two different dice lines in the portrait breakdown. The client typecheck passed. Not played through in a browser. **Deployed** 2026-11-15 03:37 UTC from `dccf8797` (PR #51). The live script is `index-6jYw6G_W.js` and contains `0.9.0-beta.68`. Health, content, the level-up sound, the dice, the backpack and call for help return 200. See `docs/DEPLOYMENT.md`.

## 2026-11-15 — Unreleased: Keldor plays the expansion 1 weather; 0.9.0-beta.67

- **Fix (Babuni's direction):** Roarback Mauler is in the Cursed Forest of Keldor. That land is stored as expansion 1001, and the weather recordings are filed as expansion 1, so the bed stayed silent. Keldor now plays those recordings. Urcogor, Everwinter and Aetherion still have none.
- **Version 0.9.0-beta.67** (D-015, D-032).
- **Verification:** the client tests passed, including that expansion 1001 uses the recordings filed as 1. The bed was not heard through a cycle. Shipped 2026-11-15 inside 0.9.0-beta.68.

## 2026-11-15 — One line: the weather bed, the region, and the roll; 0.9.0-beta.66

- **Change (Babuni's direction, D-033, D-034):** the tested main line and the two pieces built on top of it are one checkout. A random next encounter stays in the expansion just left, including expansion 0, when a d20 rolls 1–14. A 15–20 leaves for another unlocked expansion. Encounters inside the chosen side stay equally likely. A written follow still wins, and only after a successful Fortune or Prosperity. If the chosen side has no encounters, the other side is used. After a level-up or Atranor, the region is the encounter that led there. The picture preloaded for the next encounter uses the same roll. The tooltip on the solution or die above the portrait grows a second frame underneath. That frame shows the d20 face and then the modifiers, so a primary 23 reads `16 + 7` and a primary 11 at difficulty 2 reads `5 + 7 − 1`. A set shows one line for each solution, and the die once for each gap it filled. Inventory, the skillbook and lore play at nine tenths; call for help is unchanged.
- **Version 0.9.0-beta.66** (D-015, D-033, D-034). The weather bed below remains 0.9.0-beta.64. D-032 stays the weather decision. The region is D-033 and the portrait breakdown is D-034, because both had been written as D-032 on separate lines.
- **Verification:** on this merged tree, `regionEncounterSelection.test.ts`, `diceInterpreter.test.ts`, and `solutionSetChoice.test.ts` passed. Client tests passed (43), including the roll breakdown and the weather stages. The client typecheck passed. The tooltip was not hovered in a played turn, and a region stretch was not played. Shipped 2026-11-15 inside 0.9.0-beta.68.

## 2026-11-15 — Unreleased: inventory, skillbook and lore 10% quieter; 0.9.0-beta.65

- **Change (Babuni's direction):** the inventory, the skillbook and lore play at nine tenths of the volume they had. Call for help is unchanged.
- **Version 0.9.0-beta.65** (D-015).
- **Verification:** the client tests passed, including the footer scale. The client typecheck passed. The buttons were not compared by ear. Shipped 2026-11-15 inside 0.9.0-beta.68.

## 2026-11-15 — Unreleased: a weather bed, and quieter effects; 0.9.0-beta.64

- **Change (Babuni's direction, D-032):** the encounter music rests 7–21 seconds. A weather bed plays under it for the encounter's expansion: stage A is 3–7 pieces, then a 20 percent chance of stage B; stage B is 1–7 pieces, then an even chance of stage A or one stage C piece; stage C usually fades into stage D (2–4 pieces that overlap); stage D then returns to stage B or stage A. Pieces fade in over one second and out over two. The bed has its own settings slider, starting at full. Expansion 0 and expansion 1 have recordings. A land with none fades out and stays quiet. Using a solution plays one of eight lines. Every effect plays at nine tenths of the effects slider; the solution lines and the reward lines play at nine tenths of that again.
- **Version 0.9.0-beta.64** (D-015, D-032). The local steps on `fix/mobile-centering` had reused 59–67, which were already live as other work, so this release takes the next free number.
- **Verification:** client tests passed (42) on this release branch, including the stage handoffs and a walk of 4,000 steps through all four stages. One local base-game encounter requested a stage A file. Wind, approach, storm and the return after the quiet were not heard. Shipped 2026-11-15 inside 0.9.0-beta.68.

## 2026-11-14 — Released: every effect sits with the level-up sound; 0.9.0-beta.63

- **Change (Babuni's direction, D-031):** the effects were still uneven. The solution opening was very low, and the essence lines stood out above it. Every effect, the dice included, is now leveled with the level-up sound. The level-up recording itself is unchanged. This replaces the earlier target of sitting a little under the button (D-028).
- **Version 0.9.0-beta.63** (D-015, D-031).
- **Verification:** measured before and after. The level-up sound's loudest moment is about −4 dB. Most other effects now land from about −8 dB to −10 dB in that same brief window, and their peaks sit near full scale. A few sharp recordings, including Aerisara, remain a step under that because the peak was already at the ceiling. Client tests passed (37). CI `verify` passed on PR #47. **Deployed** 2026-11-14 23:35 UTC from `1073bd45`; the live script is `index-8HvdfyEK.js` and contains `0.9.0-beta.63`. The live solution, essence, dice, level-up, horn and item sounds return 200. Not listened to in a played turn. See `docs/DEPLOYMENT.md`.

## 2026-11-14 — Released: the horn reaches five free adventurers; 0.9.0-beta.62

- **Change (Babuni's direction, D-030):** one Call for help chooses up to five adventurers who are online and not in a room. Friends fill those places first. Each chosen adventurer already received a Scribes line and a notice at the top; on the dashboard that notice now plays the horn, and the horn waits a minute before it can play again. A group of three dims the button, and the tooltip says the group is full.
- **Version 0.9.0-beta.62** (D-015, D-030).
- **Verification:** `helpRecipients.test.ts` passed. Five eligible friends leave no place for a stranger, and two friends are filled out to five. The notice was not watched on a second screen. **Deployed** with 0.9.0-beta.63 on 2026-11-14 23:35 UTC from `1073bd45`. See `docs/DEPLOYMENT.md`.

## 2026-11-14 — Released: backpack, skillbook and call for help have their own sounds; 0.9.0-beta.61

- **New (Babuni's direction, D-029):** the backpack, the skillbook and Call for help play `backpack.mp3`, `skillbook.mp3` and `callforhelp.mp3`. Lore keeps its own sound. Call for help had been as loud as a shout; it was brought down with the other new lines, a little under the ordinary button.
- **Version 0.9.0-beta.61** (D-015, D-029).
- **Verification:** the client sound test names the three files and checks they are mp3s. Loudness measured: backpack already sat with the button; skillbook's spike and the call-for-help shout were brought down. Not listened to in a played turn. **Deployed** with 0.9.0-beta.63 on 2026-11-14 23:35 UTC from `1073bd45`. The later level match raises these with the other effects. See `docs/DEPLOYMENT.md`.

## 2026-11-14 — Released: Makaya's lines sit a little under the older sounds; 0.9.0-beta.60

- **Change (Babuni's direction, D-028):** the new reward, essence and essence-loss lines were louder than the older effects, and uneven with each other. The older effects are unchanged. Each new line was brought to one level, about 3 dB under the button, and spikes that still jumped past the button were held down. The loudest takes, Aetheria and Ordius, had been about as loud as the level-up sound.
- **Version 0.9.0-beta.60** (D-015, D-028).
- **Verification:** measured before and after. The button's active level is −25 dB; the new lines now sit from about −27 dB to −32 dB, and their peaks stay at or under the button's peak. Not listened to in a played turn. **Deployed** with 0.9.0-beta.63 on 2026-11-14 23:35 UTC from `1073bd45`. The later level-up match (D-031) replaces this loudness. See `docs/DEPLOYMENT.md`.

## 2026-11-14 — Released: rolls are a d20 again; 0.9.0-beta.59

- **Change (Babuni's direction, D-027):** each lane rolls 1–20. A primary solution adds 7, a secondary adds 5, and the die adds 0. Difficulty then subtracts one less than its level, including on the die. The number shown is that total, so a natural 20 with a primary solution shows 27. One and two are Misery, three to eight Hardship, nine to twelve Fate, thirteen to eighteen Fortune, and nineteen or higher Prosperity. A total below 1 is Misery. The solution and die tooltips name the roll beside the title, such as `d20+5` or `d20-1`. An encounter still in progress on the old 1–100 scale receives a fresh total when the choice is committed. A result already showing a number above 27 still reads as its old d20 face.
- **Version 0.9.0-beta.59** (D-015, D-027).
- **Verification:** client tests passed (37). Server tests passed (41) on local PostgreSQL, including dice totals, solution sets, Atranor, and room follow. Server typecheck passed. CI `verify` passed on PR #48. **Deployed** 2026-11-14 21:08 UTC from `e2aaa790`; the live script is `index-Bwd_WBuF.js` and contains `0.9.0-beta.59` and `d20+7`. A roll was not played on the live game. See `docs/DEPLOYMENT.md`.

## 2026-11-14 — Released: Makaya's voice for rewards, essence losses and the gods; 0.9.0-beta.58

- **New (Babuni's direction):** taking a reward plays one of Makaya's lines. A skill uses `addSkill1`–`addSkill10`. An item, the lore gem or an Atranor item uses `addItem1`–`addItem3`. A god's essence plays that god's line, chosen by the solution id, which stays with the essence: 10010 Aeriel's Soar, 10011 Aetheria's Star, 10026 Ordius Balance, 10027 Ferrumis Sturdiness, 10036 Umbrael's Beyond, 10037 Stonara's Might, 10038 Solriel's Radiance, 10039 Khaotys Whirlwind, 10040 Fyraan's Flame, 10122 Nereval's Flow, 10123 Sylvanus Seed, 10244 Aerisara's Breath. Tapping a lost essence plays one of `looseEssence1`–`looseEssence4`. Other losses keep the button and continue sounds.
- **Content kept:** the Grimnir Trunk wording already on `main` (`83057282`) went out with this release. A later Grimnir Vault edit (encounter 20009) was not in the release. The same wording is on `main` as `18d4b414` and is still the uncommitted file on the server.
- **Version 0.9.0-beta.58** (D-015, D-026).
- **Verification:** client tests passed, 37 including the id-to-god mapping. The production client build typechecked. CI `verify` passed on PR #46. **Deployed** 2026-11-14 18:13 UTC; the live script is `index-ZkolctZo.js` and contains `0.9.0-beta.58` and `essenceFyraan`. The live item, essence and essence-loss files return 200. Not checked by playing a reward on the live game. See `docs/DEPLOYMENT.md`.

## 2026-11-14 — Released: the item in a slot is the one that is used; 0.9.0-beta.57

- **Fix:** one item could be the icon of two solution slots, and tapping a slot could spend a different item. On The Scholar the Codex of Lost Echoes (type 2, named by slot B) also appeared in slot A, which only accepts type 18. The icon was matched with the type stored on the inventory row; spending used the catalog type and, for an alternative, the lowest id of that type. A slot now has one face (`slotFaces` in `shared/src/solutionSet.ts`): the named item is claimed first, an item already claimed is not the face of another slot, and the type is the catalog type. A tap spends that item. Another copy of the same slot spends another charge of the same item, and a different item is not substituted.
- **Content kept:** encounter descriptions already edited on the live server (`encountersdata.json`) are included so this release does not revert them, including Fae Pastures and Mystic Grass, which were rewritten while the release was waiting.
- **Version 0.9.0-beta.57** (D-015).
- **Verification:** `encounterResolver.test.ts` and `solutionConsumption.test.ts` passed. Two different items no longer complete two copies of one slot. The Scholar-shaped case places the codex only in slot B, rejects it for slot A, and spends two charges of the codex when slot B is chosen twice. Server and client typechecks passed. CI `verify` passed on PR #45. **Deployed** 2026-11-14 16:24 UTC from `1aedfe76`; the live script is `index-CHf9aQfm.js` and contains `0.9.0-beta.57`. See `docs/DEPLOYMENT.md`. Not checked on screen in production.

## 2026-11-14 — Released: each solution of a set reveals its roll as it arrives; 0.9.0-beta.56

- **Set picks revealed one at a time (Babuni's direction, D-025):** in an encounter that needs several solutions, each tap plays the usual solution animation on its slot, then the solution rises to hover (the newest lowest, pushing the earlier ones up) and its roll appears as it arrives. A tap during an animation is ignored. The set goes in 0.7 s after the last roll appears; a set finished by the dice shows the dice roll with the result for 1 s, then flies in.
- **Locked picks (Babuni's choice):** a revealed pick cannot be put back. The new `POST /room/set-pick` locks one pick, checks it against the inventory and the set size, and returns all locked picks with their rolls; the picks are stored on the participant and in the solo checkpoint (a reload brings them back, rolls shown), sent only to the player themself, and the final choice resolves exactly the locked picks whatever the client sends (`revealSolutionSetPicks` in the resolver uses the same allocation as the resolution).
- **Roll font:** the rolls on hovering solutions and on the dice use the result font of the avatar's roll (`.morkahja-result-outcome`, Breathe Fire) instead of Georgia.
- **Version 0.9.0-beta.56** (D-015). Patch notes line updated.
- **Verification:** `npm run release:check` passed on Nobara with local Podman PostgreSQL (client 36/36, server 41/41; `solutionSetChoice.test.ts` now locks two picks, refuses a third the inventory cannot cover, and checks that the final choice resolves the locked picks with the dice). Local headless Chromium on an encounter needing three: frame log of each tap (1.8 s animation, rise, roll after 0.3 s), the earlier solution sliding up, a tap during an animation ignored; reload with two locked picks restored them with rolls; the third completed the set (three Magic Missiles flew in, avatar 16). CI `verify` passed on PR #43. **Deployed** 2026-11-13 23:13 UTC (2026-11-14 local time) from `151a6e89` (PR #43); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: legal texts in About Us, Scribes in one voice, lore gem on the avatar, set rolls; 0.9.0-beta.55

- **About Us (Babuni's direction):** the footer has Privacy Policy and Terms of Service on the left and Donation on the right, all in the same panel button style; the two texts open above About Us, and closing them (button or tapping beside) returns to it.
- **Solution sets show each roll (Babuni's direction and report, D-024):** every chosen copy now hovers as its own icon, stacked upward above its slot, showing the item it really is. Before, one icon stood for all copies of a slot and showed only the first copy's picture, so a copy taken from an alternative item of the same type looked like a swap when the flyers left; and the hovering icons were matched against the inventory again after the commit, which can change at that moment. The match is now frozen when the set is committed. Once the server reveals the result, each hovering solution shows its own roll (as on the d20), and the dice shows its roll when it finished the set; they stay readable for 1.3 s, then fly in, and the rewards follow as before. The server sends `pickRolls` and `diceFillRoll` with the result, only after the commit (resolver, prepared result, DTO). Tapping a hovering copy puts that copy back.
- **Lore gem on the avatar (Babuni's report and design, D-023):** with five rewards, a collected lore gem had no place left in the result row and stuck halfway into the picture. Now the gem picked up in the Lore window flies to the top left of the avatar (across from the choice badge) and waits there; when the round continues (the room advances or a system event such as a level-up starts), it moves into the middle of the avatar and fades away. Party members who share the gem show it on their own avatars. The gem no longer appears among the result's rewards or counts as something to collect. Server rules are unchanged: the gem is granted when the round is committed, as before (`LoreGemAvatarBadge.tsx`, `loreGemPickup.ts`).
- **Scribes rewritten (Babuni's direction, D-022):** the support lines speak for one person, not a team: gem donations go "to Babuni", the purchase and daily support lines thank in Babuni's voice ("it gives me more time for this world"). The key reminder uses the game's wording ("your key is your journey, and without it nothing can be restored"). "Adventure started" reads "sets out on an adventure"; the Atranor line ends with a full stop; gems are "Yellow Red Gems" as elsewhere. A reader's own entries are told to them ("You unlocked the … achievement. Congrats!", "You claimed the Hearth Blessing.", "Your Hearth Blessing is full …"); the admin console keeps the third person. Removed texts and filters for Scribe types that are never written (`spell_obtained`, `help_called`, `room_created`, `encounter_started`). Game moments keep the avatar's name and account matters the player's, as before.
- **Panel buttons:** the shared panel button style (Close, Website, Contact, Donation, the new ones) gets 10 px side padding, so longer labels no longer touch the frame.
- **Version 0.9.0-beta.55** (D-015). Patch notes line added.
- **Verification:** `npm run release:check` passed on Nobara with local Podman PostgreSQL (client 36/36, server 41/41). Local headless Chromium at 1280×900 and 390×844: the three buttons fit on one row (Privacy Policy and Terms of Service left, Donation right), each text opens, and closing it keeps About Us open. Scribe texts covered by `achievementScribes.test.ts`, including the reader's own entries. Solution sets played locally on an encounter needing three: three copies of Magic Missiles hovered stacked, showed 17, 13 and 19 (rolls 85, 65, 95), flew in as three Magic Missiles, and the avatar showed 16 (average 82); one copy plus the dice showed 17 and 8 and averaged to 11. New resolver test for the per-pick and dice rolls. Lore gem played locally on a fixture with a claimable gem and five rewards: the gem flew to the avatar (landed 0.9 s after the pickup), all five rewards sat in the row, and on Continue the gem moved into the avatar and faded over 0.8 s. CI `verify` passed on PR #41. **Deployed** 2026-11-13 22:42 UTC from `94cee3ed` (PR #41); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: smooth fades, menus that open when ready, About Us, new terms and privacy policy; 0.9.0-beta.54

- **Solutions (D-020):** while the chosen solution, set or dice plays, the other choices fade out over 0.7 s instead of vanishing with the bar afterwards (`SolutionBlock.tsx`).
- **Menus open when ready:** the dashboard menus (Scribes, Settings, Friends, Profile, Achievements, Expansions, and the panels opened from them) and the in-game Lore, Inventory and Skillbook open once the pictures inside are decoded, capped at 3 s; Friends and Scribes also wait for their first list. The opening button pulses meanwhile (`ui/transitions/menuReadiness.ts`). Menus no longer catch clicks while still invisible.
- **Avatar menu:** each avatar slot, including a newly created avatar, fades in once its pictures are decoded.
- **Tooltips:** all game tooltips fade in and out over 200 ms (before 120–160 ms); the avatar and choice-badge tooltips, which appeared and vanished at once, now fade too.
- **Inventory on phones:** a tap shows an item's tooltip and a second tap hides it; the long press and the emulated mouse/focus events after a touch, which made it flicker, are no longer used there. The whole grid cell is the touch target, and the panel title no longer covers the top of the first row.
- **About Us:** the Babuni.dev and Nikita Malko paragraphs were rendered twice (once by a block meant only for the costs card); now once. Claude named among the tools.
- **About Us, costs card replaced (Babuni's direction):** the "Operational Costs" card with its figures is gone. In its place, "Keeping Morkahja Alive" says, in Babuni's voice, that the game is made by one person who pays for everything personally and does not earn money yet; that donations are very welcome and in-game purchases even more so, since revenue could one day help attract an investor; that support buys more time for the game; and that anyone curious about the details can write to babuni@babuni.dev (with a Contact button that opens the mail app).
- **Contacts (Babuni's direction):** the privacy policy's contact email is now support@babuni.dev (was an old Gmail address); its effective date (27 May 2026) is unchanged. The donation panel says "Donate directly to Babuni".
- **About Us, author card (Babuni's direction):** the card shows Babuni's name as "Alexander Ludwig aka Babuni" instead of "Babuni.dev", with a Website button to https://www.babuni.dev/.
- **Terms of Service and Privacy Policy rewritten (Babuni's review decisions, D-021):** effective 13 November 2026; run by Alexander Ludwig aka Babuni, Sweden, contact support@babuni.dev ("Babunigaming" removed). Both now say the same about the key ("your key is your key": it restores the journey on any device; without it nothing can be restored). The privacy policy adds purchases (what the server records, card data only at Stripe), Stripe as payment provider with its US transfers, one-sided friend links and what friends see, retention (accounts until deletion, purchase records seven years, web server logs with IP addresses 14 days as configured on the server), the right to complain to IMY, and the server location (Hetzner, Finland). The terms are rewritten in a warmer first-person tone, link the project's documentation and journal on babuni.dev, set the age to 18+ with children only together with a parent or guardian, promise an on/off setting if mature content is ever added, and soften refunds to "normally final; write to me and we will find a fair solution", without limiting consumer rights. No extra step was added before Stripe checkout.
- **Welcome screen:** "Restore Existing Journey" is now "Use Your Key"; the Settings hint refers to it.
- **Patch notes:** "Full changelog" opens the babuni.dev living grid on Morkahja's Changelog (`https://www.babuni.dev/#project=morkahja-rpg&bloom=big&read=changes`).
- **Version 0.9.0-beta.54** (D-015). Patch notes lines added.
- **Verification:** `npm run release:check` passed on Nobara with local Podman PostgreSQL (game data, typecheck and build, client 36/36, server 41/41). Local headless Chromium against a local server: frame logs show the other solutions fading 1 → 0.35 → 0 over 0.7 s while the chosen one stays; Lore and Friends pulse their button until ready, then fade in; About Us shows each paragraph once; phone emulation: a tap shows the inventory tooltip, it stays, a second tap hides it, and taps at a cell's corner reach the item. The deep link opened the Changelog module on the live website. Not checked on a real phone or a slow connection. CI `verify` passed on PR #39. **Deployed** 2026-11-13 21:27 UTC from `14f7bf6d` (PR #39); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: encounters that need several solutions; 0.9.0-beta.53

- **Feature (Babuni's design, D-019):** an encounter of difficulty N needs N solutions, chosen one at a time. A tapped solution rises and hovers above its slot (×2, ×3 for further copies of the same slot); tapping a hovering one puts it back. The last one needed completes the set, and all of them fly into the encounter from where they hover. With too few, the dice completes the set (its tooltip says how many it rolls for). Before, a slot needed N copies of its own item and one tap played them with one roll.
- **Rules:** each chosen solution rolls on its own; the rolls are averaged, with the dice roll counted once per missing solution, and the average decides the outcome on the usual table. Primary items are allocated first, then alternatives of the slot's type. Per-copy rolls are generated with each new encounter (`extraRolls`, never sent to clients); encounters created before this reuse the slot's roll for every copy. Choices without a set (older clients, the bots) still mean "this slot, as many copies as needed".
- **Server:** `/room/choice` accepts `picks` and `diceFill`; malformed sets are refused with `INVALID_SOLUTION_SET`, and a set the inventory cannot cover fails without spending anything, as an unavailable slot did before.
- **Tests:** resolver cases for the average, the dice fill, invalid and uncovered sets, allocation order and old snapshots; a new PostgreSQL room test (`solutionSetChoice.test.ts`) submits a set with the dice through the room and checks the roll, the spent items and the stored choice. Three existing room fixtures that force a roll for slot A now also fix the per-copy rolls (`extraRolls: undefined`), because a second copy otherwise rolls on its own.
- **Version 0.9.0-beta.53** (D-015). Patch notes line added.
- **Verification:** `npm run release:check` passed on Nobara with local Podman PostgreSQL (game data, typecheck and build, client 36/36, server 41/41). Played locally in headless Chromium against a local server and database, on an encounter set to need three solutions: A, A again (×2), put one back, A, then B completed the set (rolls 80, 70, 75 → 75, success); one Magic Missiles and the dice for two (80, 30, 30 → 47, Disengage). Frame log: the solution row stays until the dice finishes and the flyer starts exactly where the solution hovered. Phone emulation (390×844) shows two hovering solutions inside the picture. Not checked on a real phone, in a party with other players, or in Firefox/Safari. CI `verify` passed on PR #37. **Deployed** 2026-11-13 17:53 UTC from `c6e6dd20` (PR #37); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: no flash before solution and reward flights; 0.9.0-beta.52

- **Fix (Babuni's bug report):** spent solutions and rewards flashed for a moment in the top-left corner of the encounter before flying. Every flying icon is a fixed-position image added at `left: 0; top: 0` with no transform; its start position was only applied once the image had loaded and two frames had passed, and it was visible in the meantime. Flyers are now created hidden and shown in the same step that applies their first keyframe (`rewardFlyAnimation.ts`), with no added delay. This covers all flights built on the same helper: spent solutions, rewards growing out of the encounter, rewards to the Inventory/Skillbook/avatar, items into solution slots, loss bubbles and arrivals, and essences into their slots.
- **Version 0.9.0-beta.52** (D-015). Patch notes line added.
- **Verification:** a headless Chromium harness (Playwright, desktop 1280×900 and phone emulation 390×844 at 3×) ran all six flight kinds and checked every painted frame for a visible flyer near the top-left: 10 such frames before the fix, 0 after. `npm run release:check` passed on Nobara with local Podman PostgreSQL (game data, typecheck and build, client 36/36, server 40/40). Not checked in the running game, on a real phone, or in Firefox/Safari. CI `verify` passed on PR #35. **Deployed** 2026-11-13 16:37 UTC from `e12c2fec` (PR #35); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: Atranor items are not essences; 0.9.0-beta.51

- **Fix (Babuni's report and direction, D-018):** a collected Atranor Dragontooth flew into an essence slot and then vanished from it. Atranor items (solution type 77) share the essences container (inventory type 3) with real essences (type 15), and the result screen sent every reward of that container into a slot, while the slots show only real essences. Now only real essences fly into slots; Atranor items fly to the Inventory button (`ResultBlock.tsx`).
- **Fix (server):** Hardship and Misery took a random charge from the whole essences container, so an Atranor item could be lost in place of an essence. Now only real essences are lost (`inventoryService.ts`). With no essence left, nothing is lost from that container and the Atranor items stay for Atranor; the death check already counted only real essences.
- **Version 0.9.0-beta.51** (D-015). Patch notes line added.
- **Verification:** `npm run release:check` passed on Nobara with local Podman PostgreSQL (game data, typecheck and build, client 36/36, server 40/40; new server assertions for a Dragontooth beside an essence and alone). Not checked on screen. **Deployed** 2026-11-13 07:17 UTC from `49fb6809` (PR #33); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: essence slots keep their own essences; 0.9.0-beta.50

- **Fix (reported by Babuni after the beta.49 release):** after losing an essence, the remaining slots showed different essences than before; a gained essence also changed pictures in the next encounter. The server's inventory was right: a local run of a new avatar (API only) lost exactly the reported essence and kept the other two. The slots were wrong in two ways: each slot showed "the n-th essence in the inventory list", and a loss always emptied the outermost slot, not the one holding the lost essence, so the remaining essences shifted into other slots. The slots also counted inventory entries instead of charges, so a second charge of an essence already held (stacked as ×2) lost its slot on the next encounter.
- **Now** each slot remembers its essence (`client/src/ui/game/essenceSlots.ts`). A loss empties the slot holding that essence; one lost from the inventory beyond the five slots flies from the Inventory button and leaves the slots as they are (before, a slot always emptied). Refills bring essences not already in a slot, and a collected essence keeps the slot it flew into. Party members' rings count charges as well (`EssenceSlotsRing.tsx`, `ResultBlock.tsx`).
- **Version 0.9.0-beta.50** (D-015). Patch notes line added.
- **Verification:** client typecheck, tests (36, including both reported cases) and production build passed. **Not checked on screen**: no browser play-through of a loss or a gained essence. **Deployed** 2026-11-13 06:35 UTC from `5022cde9` (PR #31); see `docs/DEPLOYMENT.md`.

## 2026-11-13 — Released: 0.9.0-beta.43 to beta.49 live

- **Deployed** to https://www.babuni.dev/Morkahja/ at 05:59 UTC from `main` at `ccc6cb20` (PR #29): the entries below marked "Unreleased" from beta.43 to beta.49 are now live, backend and frontend together. Backup `20261113-055919` taken before the release (restore not yet proven). Details in `docs/DEPLOYMENT.md`.

## 2026-11-13 — Unreleased: choice badge in the top-right corner of the avatar; 0.9.0-beta.49

- **Change (Babuni's direction):** the badge showing the solution or dice a player used, with the roll, moved from the bottom-right to the top-right corner of the portrait, since the bottom edge now holds the essence slots (`partyParticipantChoiceBadge.tsx`).
- **Version 0.9.0-beta.49** (D-015).
- **Verification:** client typecheck, tests (32) and production build passed; headless Chrome at 412 × 915 after a dice roll shows the badge at the top right, clear of the essence slots. **Not deployed.**

## 2026-11-13 — Unreleased: essence slots on the avatar; 0.9.0-beta.48

- **New (Babuni's direction): the avatar's lives are five essence slots on the bottom edge of its round portrait**, one at the bottom centre and two on each side, instead of a row in the details card (`client/src/ui/avatar/EssenceSlotsRing.tsx`, removed `EssenceLivesRow.tsx`). Party members show theirs the same way, without animations.
- **The local avatar's slots have their own timing** (`client/src/ui/game/essenceSlots.ts`): slots fill from the centre outward and empty from the outside in. A lost essence now flies to the loss row from its slot, which stays empty for the rest of the encounter (it used to come from the middle of the avatar). When the next encounter begins, empty slots are refilled from the inventory while it holds more essences, each flying from the Inventory button into its slot. A collected essence flies into a free slot; with all five filled it goes to the Inventory button as before. The server's inventory is unchanged; the slots are a view of it.
- **Version 0.9.0-beta.48** (D-015). Patch notes line added.
- **Verification:** client typecheck, tests (32, three new for the slot rules) and production build passed. Headless Chrome at 412 × 915: the ring shows on the portrait (a test avatar with three essences: three filled, two empty sockets). Traced through a round with an essence loss: the slot emptied as the loss arrived (3 → 2) and the count followed on collecting. **Not seen on screen:** the refill at the next encounter and a collected essence flying into a slot, since the test avatar had no essences beyond its slots; both rules are covered by the unit tests. **Not deployed.**

## 2026-11-13 — Unreleased: avatar details open like a tooltip; 0.9.0-beta.47

- **Change (Babuni's direction): the avatar details card is framed and anchored like the game tooltips.** Clicking your avatar or a party member opened an unframed card laid over the portrait. It now opens in `AnchoredGamePopover` (`GameTooltip.tsx`): the tooltip frame, placed by the same rule as the item tooltips (toward the middle of the game screen; for the centred avatar above it with the gold marker in the middle of the edge, for a side slot anchored by a corner), fading in, and staying until closed so its Return home or Kick button works. The placement code is shared with the tooltips (`placeNearTrigger`). A divider separates the name from the details.
- **Fix:** `TooltipDivider` now stretches inside centring layouts (it shrank to a stub there).
- **Version 0.9.0-beta.47** (D-015). Patch notes line added.
- **Verification:** client typecheck, tests (29) and production build passed. Headless Chrome at 412 × 915 and 1400 × 900: the solo avatar's card opened above the portrait, centred, with the marker in the middle of its bottom edge. A side slot could not be checked: the local helper bots only answer Babuni's account, so the test player had no party member. **Not deployed.**

## 2026-11-13 — Unreleased: undo and redo in avatar creation; 0.9.0-beta.46

- **New (Babuni's direction, a feature brought back): undo and redo in Create Avatar.** Subtle round buttons with curved arrows sit left (undo) and right (redo) of the name. Every action saves the combination of portrait, frame and name in one list: a race, role or sex, randomizing (portrait and frame together are one step) and the frame arrows. Typing a name changes the current step without adding steps. A change made after stepping back is inserted right after the current step and the later steps are kept, so redo still reaches them (Babuni: "it still keeps these changes inside this gap, and I go forward to the next stuff that I did afterwards"). Logic in `client/src/ui/avatar/creationHistory.ts` with tests.
- **Version 0.9.0-beta.46** (D-015). Patch notes line added.
- **Verification:** client typecheck, tests (29, three new) and production build passed. Headless Chrome at 412 × 915: three randomizations, two undos, a race change (inserted), two redos reaching the later steps, one undo; portrait, frame and name followed each step and the buttons were disabled at the ends. **Not deployed.**

## 2026-11-13 — Unreleased: a divider under every tooltip title; 0.9.0-beta.45

- **Change (Babuni's direction): every game tooltip separates its title from its text with the frame divider**, as the reward tooltips did (the line plus a gapped line, its ends meeting the tooltip frame). Shared as `TooltipDivider` in `GameTooltip.tsx` and used by solutions (including the dice and "not in inventory"), rewards and losses (now always under the title, also without a description), Inventory and Skillbook items, the menu buttons, the avatar preview, Continue and the party tooltips (`encounterTooltip.tsx`).
- **Fix:** the dice and "not in inventory" tooltips had their own 6 px padding, so their text sat on the tooltip frame's lines; their padding now clears the frame.
- **Version 0.9.0-beta.45** (D-015).
- **Verification:** client typecheck, tests (26) and production build passed. Headless Chrome: long-press tooltips at 412 × 915 (a solution, a solution not in inventory, the dice, the menu buttons, the avatar, Continue) and Inventory and Skillbook item tooltips at 1400 × 900 all show the divider. Reward and loss tooltips were not reached in this run. **Not deployed.**

## 2026-11-13 — Unreleased: the frame timer counts two phases; 0.9.0-beta.44

- **Change (Babuni's direction): the timer on the encounter frame's bottom line counts whole phases, not single animations.** Before, each animation restarted the line at full length (the actions appearing, then the solutions flying in; the roll, then the used solution's flight, the rewards, the losses, the wait to collect). Now there are two lines per encounter: from the encounter appearing until its solutions can be used (they wobble), and from using a solution or the dice until the rewards, losses or Continue arrow can be used (they wobble). Each step re-plans when its phase ends and the line is re-timed from its current length, never restarted (`planFramePhase`/`endFramePhase` in `client/src/ui/game/frameTimer.ts`; drawn with the Web Animations API in `DecorativeEdgeFrame.tsx`). A first guess (`RESULT_READY_ESTIMATE_MS`) covers the wait for the server's result; the last step sets the real end.
- **Checked (website):** babuni.dev's living grid reads nothing from the address (no hash or query parameters), so no link can open the grid at the Morkahja project with its changelog reader. The patch notes keep linking to the project's changelog page; a deep link is a request for the website.
- **Version 0.9.0-beta.44** (D-015). Patch notes text for the timer updated.
- **Verification:** client typecheck, tests (26, the timer test rewritten for phases) and production build passed. Headless Chrome at 1400 × 900, the line traced every 200 ms: rolling the dice gave one line shrinking for about 5.8 s until the rewards could be collected (before: three restarts); the next encounter gave one line until its solutions were ready. In that trace the next encounter's line started about 2.2 s after Continue, when the new encounter appeared. **Not deployed.**

## 2026-11-13 — Unreleased: hover seams fixed, framed title picker, Friends fixes, 0.9.0-beta.43

- **Fix (Babuni's report): lines across buttons when they grow on hover.** The simple frame was a nine-slice `border-image` with its background baked in; Chrome drew faint seams between the slices, most visibly when scaled. It is now drawn as CSS background layers (four corner images, solid lines and `repeating-linear-gradient` gapped lines) over the element's own background, cut to the octagon with `clip-path` (`simpleFrame.ts`). The hover glow moved from the scaled visual to the button around it, so it follows the cut corners. Two clipped glows that no longer showed were replaced: important Scribes entries get a brighter frame, the selected die keeps its gold frame.
- **Fix (Babuni's report): hover glows cut off in Create Avatar.** The scrolling body now reaches almost to the panel edge with the spacing moved inside it, so a hovered race, role or sex button has room for its growth and 14 px glow (the glow passes under the frame lines). The layout is unchanged.
- **Fix (Babuni's report): friend entries wider than the Friends panel.** A framed element at 100 % width added its padding on top; the simple frame now includes padding and border in an element's size. The Soul Link, Back, Join and add-friend buttons now grow and glow on hover like Close.
- **New (Babuni's direction): framed title picker.** The profile's title `<select>`, whose open list the browser drew in its own style, is replaced by `client/src/ui/common/FramedSelect.tsx`: a smaller framed button and a framed list in the same colours, opening below (or above when there is no room), with keyboard support (arrows, Enter, Escape) and closing on an outside click or scroll.
- **Patch notes:** "Full changelog" now opens the changelog page on babuni.dev (`https://www.babuni.dev/projects/morkahja-rpg/changes/`) instead of GitHub. That page is built from the repository's changelog by the website and currently shows the state of `main` at `7af69cd3`. Two notes added for this step.
- **Checked, not changed (website):** the Morkahja page on babuni.dev links to the game (`https://www.babuni.dev/Morkahja/`) only as the bare address, without a "Play" label; that belongs to the website.
- **Version 0.9.0-beta.43** (one development step after beta.42, D-015).
- **Verification:** client typecheck, tests (26) and production build passed. Headless Chrome: hovered Close at 1400 × 900 before (seams) and after (clean); Friends with three friends (local bots) at 412 × 915 fits; the title list opened at 412 × 915 and 1400 × 900; race and role hover glows in Create Avatar at 1400 × 900. **Not deployed.**

## 2026-11-13 — Unreleased: simple frame on buttons, fields and cards; dividers; patch notes; version 0.9.0-beta.42

- **Change (Babuni's direction): a simple frame on everything inside the panels.** Buttons, text fields, the title selector, cards (friends, avatars, achievements, expansions, dice, credits, Scribes entries), badges and the party slot menu options lose their rounded gold borders and get the simple frame: the frame's solid line with one gapped line around it, cut corners and small corner triangles. It is a nine-slice SVG border image with the background baked in (`client/src/ui/common/simpleFrame.ts`, `simpleFrameStyle`), so only the styles changed; hover glows follow the cut shape. Green "unlocked" and "last played" cards keep their colour.
- **Change: bars with cut corners.** The achievement progress bars, the music and sound sliders and the avatar XP bar are small simple frames, with the fill cut to match.
- **Change: dividers join the frame.** Footer and section dividers (Achievements, Expansions, Dice shop, About us, Donation, Settings, Patch notes, Terms, Privacy, Friends, reward tooltips) are a line plus a gapped line, ending in small triangles that meet the panel frame's inner line (`frameDividerStyle`).
- **Fix (Babuni's report): the Friends list ran past the panel on phones.** Like the welcome screen before, the panels were 92 % of the screen plus their padding; every framed panel now includes its padding and fits inside the screen margin (the desktop size is unchanged).
- **Patch notes:** a new entry for everything since 0.9.0-beta.2.2 (June 2026), written for players from this changelog, and a "Full changelog" link to `CHANGELOG.md` in the public repository. The version moved from the title into the subtitle so it no longer wraps on phones.
- **Version 0.9.0-beta.42 (Babuni's direction, D-015):** the beta number counts development steps. 0.9.0-beta.2.2 reads as 22; since then there are 20 steps (the 19 changelog entries since June that changed the game, its deployment or its tests, plus this one). Updated in all `package.json` files, `package-lock.json`, the Stripe app info and `docs/ARCHITECTURE.md`; the historical root `DEVLOG.md` keeps its old version.
- **Verification:** client typecheck, tests (26) and production build passed. Headless Chrome screenshots at 412 × 915 (Settings, Friends, Profile, Achievements, Expansions, Patch notes, Create Avatar) and 1400 × 900 (Settings, Friends): the Friends row fits, frames and dividers render. Not checked on screen: the Donation, Dice shop, About us and Soul link panels and the in-game party menu and kick button. **Not deployed.**

## 2026-11-13 — Unreleased: one line frame for panels, menus and tooltips

- **Change (Babuni's direction): every framed panel and tooltip now uses the encounter's frame, a little thinner.** The rounded gold borders are replaced by the same lines as around the encounter picture (a line, a line with random gaps, a thin line, a small gap and an outer line), with cut-off corners and small corner triangles, drawn inside the element's edge. One shared component, `client/src/ui/common/LineFrame.tsx`, draws the lines and the background cut to the octagon with its shadow; the encounter frame now uses the same drawing code. Two sizes: panels (lines 1.5 / 1.5 gapped / 0.75 / 0.75 px) and tooltips (1 / 1 gapped / 0.6 / 0.75 px), defined in `encounterFrameGeometry.ts`.
- **Where:** all main-menu overlays (Settings, Patch notes, About us, Friends, Soul link, Profile, Scribes, Achievements, Expansions, Dice shop, Donation), Create Avatar, the welcome panel, Terms, Privacy, Recovery key info, Room full, game messages; the game tooltips (solutions, dice, rewards, Continue, menu buttons, avatar, Inventory and Skillbook items, party badges), the option tooltips in Create Avatar, the main-menu button tooltips, the avatar slot tooltips, the donation tooltip and the party slot menu. Buttons, inner cards and the avatar death screen keep their look.
- **Tooltip marker:** the gold corner bracket became a bright line along the tooltip's cut corner with the diamond on it; tooltip padding grew so text clears the lines. The Settings footer now sits inside the frame.
- **Verification:** client typecheck, tests (26, including a new check that both sizes keep the encounter's line order and parallel corner cuts) and production build passed. Screenshots in headless Chrome at 412 × 915 (Settings, Friends, Profile, Expansions, Create Avatar, solution and menu tooltips via long press) and 1400 × 900 (main-menu tooltips). **Not deployed.**

## 2026-11-13 — Unreleased: bigger avatar when alone, clearer selection in avatar creation

- **Change (Babuni's direction): the avatar grows when playing alone.** With no one else in the encounter, the avatar uses the party strip's free height, from just below the solutions to just above the bottom buttons, and the empty side slots share the rest (`PartyZone.tsx`, sized with container units). On a 412 × 915 phone it grew from 131 to 195 px wide; on desktop it now stays clear of the solutions (176–180 px wide in the scaled stage, before 192 px overlapping them). With party members the slots are unchanged.
- **Change: the avatar in Create Avatar is sized by its frame.** The frame is the outermost image (700 px; the portrait is 600 px inside it), so the box now follows the frame, with room for the 6 % grow on hover or press; the frame no longer reaches past the panel.
- **Change (Babuni's direction): clearer selection in Create Avatar.** A selected race, role or sex gets a 1 px gold ring just outside it, a ring with random gaps around that (a different pattern per option, the same every time), and the existing glow over both.
- **Verification:** client typecheck, tests (25, including the gapped ring) and production build passed. Headless Chrome at 360 × 740, 412 × 915 and 1400 × 900: avatar creation centred without scrolling, frame at least 29 px inside the panel, rings shown on the selected options; in the game the solo avatar measured clear of the solutions and the bottom buttons. **Not deployed.**

## 2026-11-12 — Unreleased: avatar creation rearranged and fitted to the screen

- **Change (Babuni's layout):** the Create Avatar panel now has one settings block on top (the four races across the full width, the three roles below, then Frame and Male/Female side by side) and below it the avatar, with its name directly on top, as big as the remaining space allows and reaching down between Cancel and Accept in the bottom corners (`AvatarCreation.tsx`). The avatar sizes itself with container units, so it stays square on any screen; the frame image is scaled from the centre so it no longer pushes the panel into scrolling.
- **Fix:** the panel was off-centre on phones (92 % of the screen plus its own padding, the same cause as the welcome panel); it now fits inside the screen margin and fills a phone screen.
- **Checked against the standalone version:** its avatar creation is identical apart from asset paths and how game data is loaded, so no avatar-creation changes were missed in the port. The standalone's avatar selection has an extra "join with avatar" path for nearby sessions, which belongs to its offline multiplayer and was not taken.
- **Verification:** client typecheck, tests (24) and production build passed. Headless Chrome at 360 × 740, 412 × 915 and 1400 × 900: equal left and right margins, nothing scrolls, races and roles fill the width, and accepting created the avatar in its slot (a local test player). **Not deployed.**

## 2026-11-12 — Unreleased: welcome screen on phones, and https for testing on a phone

- **Fix (reported by Babuni on a phone):** the welcome panel ("Welcome, Adventurer!" and the New Journey form) sat off-centre and ran past the right edge on phones: its width was 86 % of the screen plus its own padding, more than the space inside the screen margin. It now includes its padding and fits the screen (`OnboardingGateway.tsx`).
- **Found while testing on a phone:** opened from the local network as `http://192.168.x.x:5173/`, the page is not a secure context, so the browser offers no Web Crypto and creating or restoring a journey failed with a misleading "Check the backend connection". Production is https and not affected. New `npm run dev:phone` serves the dev client over https with a local self-signed certificate (never committed), and the welcome screen now says when a secure connection is missing.
- **Verification:** client typecheck and tests (24) passed. Headless Chrome at 412 × 915 over the network address: on http, `isSecureContext` false and no `crypto.subtle` (the cause confirmed); on https, the panel fits on both screens and creating a journey saved a session and opened the dashboard (a local test player). **Not deployed.**

## 2026-11-12 — Unreleased: line frame around the encounter, with a wait timer

- **Change (Babuni's design):** the long bar graphics around the encounter picture are replaced by thin gold lines drawn in SVG: from the picture outward a 2 px line, a 2 px line with random gaps, a 1 px line, a small gap and an outer line. Small triangles fill the picture's corners and every line cuts its corners at the same angle, so the frame is octagonal (`DecorativeEdgeFrame.tsx`, geometry in `encounterFrameGeometry.ts`). The gaps are random but seeded, so they stay the same between renders. The Inventory, Skillbook and Lore overlays use the same frame. On narrow screens the picture is 22 px narrower so the frame fits on screen.
- **New: the bottom line is a timer (Babuni's direction).** While the player has to wait for an animation, a bright line fades in on the bottom edge and shrinks from both ends toward the element being waited for, ending when the game is ready for the next action (`client/src/ui/game/frameTimer.ts`). It covers: the actions appearing at the start of an encounter and solutions flying into their slots (toward the dice), the dice roll, using a solution (toward that solution), the used solution's flight and rewards arriving (toward the rewards), losses arriving (toward the losses), the wait until rewards and losses can be collected (toward them) and the Continue arrow appearing. When two waits overlap, the line follows the one that ends last.
- **Verification:** client typecheck, tests (24, including new geometry and timer tests) and production build passed. In headless Chrome at 1400 × 900 and 412 × 915, the frame was screenshotted, and the timer was traced every 200 ms through whole rounds: dice roll (1.35 s), reward arrival (about 1 s), losses (about 1 s), the wait until collecting (about 3 s), and the next encounter's actions appearing; each shrank toward its target and ended on time. **Not deployed.**

## 2026-11-12 — Unreleased: one tooltip style across the game screen

- **Change (Babuni's direction):** the inventory tooltip style now applies across the game screen through one shared component (`client/src/ui/game/GameTooltip.tsx`): solutions (the dice in the middle slot gets the centred variant), rewards and losses in the result, a new "Continue to the next encounter" tooltip on the Continue arrow, short descriptions for Get help ("Call nearby adventurers to help!"), Inventory ("The items you carry"), Skillbook and Lore, and the avatar's name and level as a preview. Every game tooltip opens toward the middle of its bounds (the encounter picture; the whole game screen for the menu and avatar), is anchored by a corner or edge with the gold marker, appears after a 350 ms hover delay (touch keeps its long press) and fades in and out. The Inventory and Skillbook tooltips got the same hover delay.
- **Fix: a long press also pressed the button on touch screens.** Releasing a long press fires `pointerup` and `pointerleave` before `click`, and `pointerleave` cleared the "long press" flag, so the click went through: holding a solution to read its tooltip would use it, and holding Lore, Call for help or the avatar opened or triggered them. The flag now survives the release and expires after a second (`useTooltipReveal.ts`); long presses on rewards and losses no longer collect them.
- **Fix: scroll bars inside tooltips (reported by Babuni).** Solution, inventory and party-member tooltips had a height cap with `overflow: auto`; the gold marker sits just outside the frame, so even the short dice tooltip showed scroll bars. The cap is gone and the tooltips size to their text (`SolutionBlock.tsx`, `SolutionGridTooltipPanel.tsx`, `encounterTooltip.tsx`).
- **Verification:** client tests (19) and production build passed. In headless Chrome at 412 × 915 with touch long presses: the dice and a middle-slot reward showed centred tooltips, the menu and avatar tooltips stayed inside the game screen, all with markers, and after the long presses the Lore panel and avatar details stayed closed and help was not called. Headless Chrome cannot emulate a mouse hover, so the desktop hover path (delay before showing) was not observed by AI. **Not deployed.**

## 2026-11-12 — Unreleased: inventory tooltips open toward the centre and stay in the picture

- **Change (Babuni's direction):** Inventory and Skillbook tooltips were placed above an item (or below if needed) and clamped only to the panel, which reaches under the frame, so they could slide under the frame or be cut off. They now open toward the middle of the picture (right of an item on the left, above an item in the lower half, and so on), anchored by the tooltip's nearest corner a short diagonal distance from the item's centre, with a gold corner bracket and marker in the tooltip's title colour pointing at the item. An item in the middle column (Babuni's follow-up, since a corner there pointed at a neighbouring item) gets a tooltip centred on it, above or below, with the gold marker in the middle of the top or bottom edge. They stay at least 14 px inside the encounter picture, flipping or clamping when needed (`placeTooltipTowardCenter` in `client/src/ui/hooks/anchoredTooltip.ts`, used by `SolutionGridOverlay`). Positions account for the scaled desktop stage, and a tooltip is shown only once placed. Tooltips fade in and out over 120 ms (Babuni's direction); moving to another item fades the old one out while the new one fades in.
- **Verification:** new unit tests for the placement (including the middle column); in headless Chrome the first, middle and last Inventory and Skillbook items at 1400 × 900, 412 × 915 and 360 × 780 showed tooltips fully inside the picture, opening toward its centre. Client tests (19) and production build passed; the middle item's tooltip measured equally far from both sides (100 px on desktop, 96 px at 412 wide). **Not deployed.**

## 2026-11-12 — Unreleased: game screen centred on phones and desktop

- **Fix (Babuni's report):** on phones the game screen was anchored to the left and cut off on the right, and the pop-up notifications sat off-centre. The layout grid's column grew to the party strip's width (three 148 px slots and gaps, 464 px), wider than a phone; phone browsers then also widened the page, which moved the fixed-position notifications. The grid column is now capped at the stage width (`minmax(0, 1fr)` in `gameScreenLayout.ts`), the party slots share the screen width on phones (desktop keeps 148 px), and the action menu's buttons may shrink when the row is narrower than 378 px. The same overflow had placed the desktop game about 37 design pixels (48 screen pixels at 1400 × 900) right of centre; it is now centred.
- **Verification:** measured in headless Chrome with a local test player at 360 × 780, 412 × 915 and 1400 × 900: every zone spans the screen (phones) or sits equally far from both edges (desktop, 447 px each side), the menu fits, and a Call-for-help notification is centred (14 px from each edge at 360 wide). Client typecheck, tests and production build passed. Real phones not yet tested. **Not deployed.**

## 2026-11-12 — Unreleased: collected items show in the inventory at once

- **Fix (Babuni's report):** a collected reward only appeared in the Inventory or Skillbook from the next encounter, because the server adds rewards and removes losses when the round is committed, on Continue, and the panels showed the server's inventory. The game screen now keeps the rewards and losses collected from the current result and shows them on top of the server's inventory in the Inventory and Skillbook panels and the avatar's essence row (`client/src/ui/game/collectedInventory.ts`). It applies only while the same encounter is shown; the next encounter's committed inventory then takes over, so nothing is counted twice. Solution availability and the server's records are unchanged. The lore gem is not an inventory item and is left out. New tests in `collectedInventory.test.ts`.
- **Verification:** client typecheck, tests (14) and production build passed. **Not deployed.**

## 2026-11-11 — Deployed: level-up event no longer plays twice; lore gem flies to the avatar (`main` at `e78cde2f`, PR #26)

- **Fix: a level-up event could be played twice, with its rewards granted twice.** Choosing in a system event and then leaving a solo adventure, or only going away (page reload, switching tab or window), committed the event on the leave path (`commitParticipantOutcomeOnLeave`) but left the room on it, so the player could play the same event again on return. That path also added the room XP bonus to the level-up event. When the player stays listed in the room, the leave and away paths now defer the system event, and `resolveSystemEventLeftByActor` resolves it through the same routine as Continue, once, and moves the room on (`server/src/services/roomService.ts`). Found from Babuni's report; the event log showed it for Babuni's local avatar and an early bot. New test `server/src/services/systemEventLeaveOnce.test.ts` (leave and away) fails on the old code and passes now.
- **Lore gem (Babuni's direction):** a collected lore gem flies onto the avatar portrait instead of into the inventory, since gems belong to the player, not the inventory.
- **Verification:** `NODE_OPTIONS=--throw-deprecation npm run release:check` passed (9 client, 40 server tests). Released on 2026-11-11 at 08:04 UTC with Babuni's approval; see `docs/DEPLOYMENT.md`. Duplicate rewards players received before the fix were not reverted.

## 2026-11-11 — Deployed: standalone game screen and bot adventurers (`main` at `a40a6c5c`)

- Merged as PR #24 and released to production with backend and frontend together; the bot adventurers Varrokh, Sylvaen and Thalyss run on the server as `morkahja-bots`. `morkahja-deploy` gained `bots-status`, `bots-start` and `bots-stop`, and its backend update now fast-forwards a checked-out `main` (the first attempt failed and rolled back on its own). Details and evidence in `docs/DEPLOYMENT.md`.

## 2026-11-11 — Game screen layout from the standalone version (branch `feat/standalone-layout`, merged as PR #24)

- **Game screen:** three zones on one fixed 9:16 design canvas (390 × 693) scaled as a unit, instead of the 61.8 / 38.2 split: the encounter picture in a decorative edge frame (58%), a party strip (30%) and an action menu (12%) with Get help, Inventory, Lore and Skillbook. Ported from Babuni's standalone desktop version (August–September 2026), which was copied from web commit `77062a42`.
- **Details:** the encounter title appears when hovering the picture instead of in a header strip; Lore, Inventory and Skillbook panels open inside the frame with a title; avatar details open as a card beside the party slot; essences show as up to five "lives" under the avatar; solution icons fly from the Inventory or Skillbook button into their slots, and the button gives a small kick; the same sound effect no longer restarts while still playing; avatar tooltips show title and name on separate lines.
- **Result presentation (Babuni's direction, 2026-11-11):** the result shows only rewards, losses and Continue; the outcome word (Fate, Prosperity, …), the roll number and the dice icon are gone, since the roll already shows below. As the result appears, the used solution flies from its slot into the middle of the encounter picture and shrinks to nothing. Losses arrive from where they were kept, an essence from the middle of the avatar and an item or skill from its Inventory or Skillbook button, to their place in the loss row; on Continue they still rise and fade away, and rewards still fly into the inventory (`client/src/ui/game/rewardFlyAnimation.ts`, `ResultBlock.tsx`).
- **Leaner result (Babuni's direction):** the result's background bar is gone. The result now uses the solution bar's place and five-column grid, which is hidden while a result shows: rewards (and an earned lore gem) sit in the A–D solution slots at solution size, Continue sits in the middle where the dice slot is, and losses float just above. More than four rewards, as on some level-ups, continue in a row above the bar.
- **Rewards grow out of the encounter (Babuni's direction):** rewards start as a point in the middle of the encounter picture and grow while travelling to their slots, the reverse of a used solution; after a used solution they emerge just as it vanishes. Continue appears once rewards and losses have landed, and if the animation is interrupted the rewards simply show.
- **Collect to continue (D-011):** when a result holds rewards or losses for the player, there is no Continue arrow. Each item is tapped to collect it, a reward flying into the Inventory or Skillbook and a loss rising away, and collecting the last one continues the round exactly as Continue did (if continuing fails, the items return). With nothing to collect, and when watching another player's turn, the Continue arrow appears as before.
- **Result slot order and ready wobble (Babuni's direction):** rewards, an earned lore gem and then losses share the solution bar's five places, filled middle first: 3, 2, 4, 1, 5 (2, 4, 1, 5 when the Continue arrow holds the middle); more than five continue in a row above. When they become collectable, each gives the solutions' short "ready" wobble once, slot by slot.
- **Fix: endless render loop on the game screen (crashed a Chrome tab).** `PartyZone` stored each slot's "details open" flag in a new object even when nothing changed, and the party slot and avatar panel reported that flag from an effect that re-ran whenever they received a new inline callback; together that re-rendered forever ("Maximum update depth exceeded", about 527,000 times between 01:39 and 04:01 on 2026-11-11), until Chrome stopped the tab (renderer SIGILL). The setter now keeps the same object when unchanged, and the children report only when the flag itself changes. The loop came with the layout port from the standalone version.
- **Fix: the spending animation replayed when collecting.** Continuing re-renders the result with the server's final values (and can switch between result variants), which reset the component's memory of what had played. Spending, loss-arrival and reward-emergence animations are now remembered per encounter outside the component (`claimAnimationOnce` in `rewardFlyAnimation.ts`) and play once. A remaining case, the spending animation at the start of the next encounter with that encounter's solution image, came from the result briefly holding the previous roll and slot while the encounter id was already the new one; result animations are now tied to the action the player actually committed in that encounter (`recordCommittedAction`, recorded by the solution bar at commit).
- **Smoother landings:** every flight that ends on a real object (solutions into slots, rewards out of the encounter, losses to the row) now arrives, fades its glow while the real item fades in underneath, then fades out over it; items are revealed one by one as their own flyer lands instead of all at once.
- **Smoother transitions:** solutions landing in their slots no longer flicker; the flyer stays fully visible while the slot icon fades in underneath, then is removed. A used solution lifts off gently, and its slot icon hides the moment the flyer takes over, so only one icon shows. All flights now use the icons' on-screen size, since the game stage is scaled and the flyers are not, which removes a size jump on landing.
- **Bot adventurers on the live server (D-012):** the test bots became permanent residents with names in the world's style: **Varrokh** (Rokur Warrior, always adventuring), **Sylvaen** (Verdani Mage, waits and answers Call for help) and **Thalyss** (Aevis Rogue, plays seven rounds, rests five minutes and helps meanwhile). Their avatars take the portrait's own name, like the creation screen's default. The script is now `server/scripts/bot-adventurers.ts`; it still refuses `NODE_ENV=production` unless `BOT_ALLOW_PRODUCTION=1` is set, and `ecosystem.config.cjs` runs it next to the API as `morkahja-bots` with only that opt-in and the local API address (no database or `.env` secrets). `MORKAHJA_BOTS=0` in `.env` leaves them out.
- **Action menu order (Babuni's direction):** Get help, Inventory, Skillbook, Lore, from left to right.
- **Kept from the web version, not taken from the standalone:** Call for help (now in the action menu), the Friends-only slot setting, lore gem rewards and the waiting star, multiplayer witness and kick logic, reward visibility rules, and all server, payment and recovery features. Removed the now-unused `PlayerHub`, `EncounterFooter` and `EncounterHeaderSeam`.
- **Fix: Call for help skipped players with a paused solo adventure.** Leaving a solo adventure only pauses its room, and the player stays listed as its participant, so help invitations treated them as busy for good. This also stranded helpers: when a caller left, the helper was alone and its own leave only paused that room. A player now counts as busy only when their presence points at the room or the room is a party with someone else engaged (`isPlayerBusyInRoom` in `server/src/services/roomService.ts`). New test `server/src/services/helpInviteAvailability.test.ts` fails on the old rule and passes on the new one. Found while Babuni's Call for help reached none of the waiting test bots.
- **Multiplayer test helper:** `server/scripts/bot-adventurers.ts` (development only; refuses `NODE_ENV=production`) runs three bot players, each a normal account that signs up through the session challenge handshake, creates its avatar through `POST /avatar` with a real portrait and frame, and plays only through the web client's `/room` and `/session` endpoints. **Wanderbot** (Brakka, Rokur Warrior) always plays in its own room; **Watchbot** (Sylwen, Verdani Mage) waits on the welcome screen, answers Call for help and leaves when the caller leaves or the room ends; **Driftbot** (Kestra, Aevis Rogue) plays 7 rounds, then rests 5 minutes on the welcome screen, answering Call for help meanwhile. Separate accounts are needed because one account can be in only one room with one selected avatar. `BOT_FRIENDS=<names>` adds friends by name; `BOTS=<names>` runs a subset. Run with `cd server && BOT_FRIENDS=Babuni npx tsx scripts/bot-adventurers.ts`. In encounters every bot follows Babuni's simple rule: use an item if one solves it, otherwise a skill, otherwise roll the dice (system events always roll), choosing at random among several matches; availability comes from the web client's own `slotHasEnoughSolutionCharges`, with the content loaded from `/game-data/content`. Helpers also give up after 3 minutes without any change in the room (`HELP_STALE_MINUTES`), for callers who walked away before help arrived. Verified: Wanderbot kept its avatar look over three rounds; a simulated caller's Call for help brought Watchbot into the room, and Watchbot left when the caller left. A first version that wrote to the database directly lost its avatar look after a round and was replaced.
- **Verification:** `NODE_OPTIONS=--throw-deprecation npm run release:check` passed when the layout was first ported (9 client, 38 server tests); later server changes on this branch passed it with 39 server tests. Each later client change passed the client typecheck and tests, and the larger ones a production build. Babuni played the branch locally against the development bots and accepted the layout and the bots' behaviour; the result animations were tuned through several rounds of Babuni's feedback, which AI could not observe on screen. Mobile browsers and two real players have not been tested. Merged and deployed on 2026-11-11 (see above).

## 2026-11-11 — Deployed: game content from the server (`main` at `5e5481f7`)

- Production now runs `main` for both backend and frontend, so the server-owned game content from #18 is live: the client loads it from `/Morkahja/api/game-data/content`. The server's checkout is back on `main`.
- Added a server-side release command, `morkahja-deploy` (outside the repository), with `status`, `backup`, `release`, `rollback`, `frontend` and `frontend-rollback`. Its authorization covers only that command (D-009). See `docs/DEPLOYMENT.md`.
- **Verification:** backup restored with matching row counts; health gate and public checks passed; live content matches `server/game`, is gzip-compressed and answers `304` to a repeat request; a fresh browser reached the welcome screen. A played turn, multiplayer and Stripe were not verified by AI.

## 2026-11-10 — Test fix: random failures in `systemEventInventory.test.ts` and `roomService.test.ts`

- The level-up scenario in `server/src/services/systemEventInventory.test.ts` failed at random because it checked exact essence and spell counts while the encounters it used still granted randomly drawn rewards. A level-up's rewards are drawn when the encounter is created, from its own roll; a Prosperity draw can include an essence (seen in CI as 10 essence uses instead of 6). The normal encounter's random rewards could be an essence or spell 10001 itself (seen locally as 7 essence uses and as 3 charges of 10001 instead of 0).
- The test now gives that normal encounter no random rewards and removes essences from the pre-drawn level-up rewards. All assertions are unchanged. Game code is unchanged; granting an essence on a Prosperity level-up is existing behavior.
- `server/src/services/roomService.test.ts` (Continue past a disengaged participant) expected the next room state to be `active_encounter`, but it can legitimately be a level-up event (seen in CI on PR #22). It now accepts either state, as the file's other Continue checks already do, and also requires a new encounter snapshot. *Correction (2026-11-11): the original explanation here, that the next encounter is drawn at random and can be a system event, was wrong. A diagnostic run showed that in the failing case the avatar had already reached a new level in an earlier, random step of the test, and the owed level-up event is shown at the next opportunity, as designed.*
- **Verification:** `systemEventInventory.test.ts` passed 60 of 60 consecutive local runs (an earlier, partial fix failed 1 in 25); `roomService.test.ts` passed 30 of 30. Because the random cases are rare, these runs show the changes work but cannot prove every random path is covered. `NODE_OPTIONS=--throw-deprecation npm run release:check` passed (9 client, 38 server tests). Nobara, local Podman PostgreSQL.

## 2026-11-10 — One stream: all open work merged into `main`

- `main` now contains PR #18 (one copy of the game content, `ee960792`), PR #19 (serve the game from `/Morkahja/` plus the stalled-turn fix, `1d35f4a9`) and PR #20 (documentation readability, `a2a3ac2f`). The merged `feat/babuni-dev-subpath` branch was deleted. No other branches or pull requests remain open; the local `backup/main-before-cleanup` branch holds only June admin encounter edits that are already in `main`.
- **Not deployed:** production still runs backend `95fd5c5a` and frontend hotfix `0d217fc7`, which predate #18. The next release must upgrade backend and frontend together (see `docs/DEPLOYMENT.md`).
- **Verification:** `NODE_OPTIONS=--throw-deprecation npm run release:check` passed on `main` at `1d35f4a9` (Nobara, local Podman PostgreSQL); details in `docs/DEVLOG.md`. No application code changed in this step.

## 2026-11-10 — Deployed: serve the game from /Morkahja/ (branch `feat/babuni-dev-subpath`)

- **Subpath build:** `client/vite.config.ts` sets `base: '/Morkahja/'` for production builds and `vite preview` (override: `VITE_BASE_PATH`). Production `VITE_API_BASE_URL` defaults to `/Morkahja/api`. `vite preview` proxies that prefix to the local backend with the prefix stripped. Development still serves from `/`.
- **Asset URLs:** Added `client/src/assetUrl.ts`. All hard-coded `/UI/…` and `/game/…` paths in client source (about 40 files), dice art from `shared/src/diceCatalog.ts`, and server-provided feed and achievement icon paths now resolve beneath the deployed base. Server responses are unchanged.
- **PWA and social preview:** `client/public/manifest.webmanifest` uses relative `start_url`, `scope` and icon paths, which resolve to `/Morkahja/`. `client/socialPreview.ts` falls back to `https://www.babuni.dev/Morkahja` and points `og:image` at the existing `posterRaceSkills2.webp`; the previous `.png` reference had been returning 404.
- **Backend behind a proxy:** `server/src/config/trustProxy.ts` sets Express `trust proxy` (default `loopback`, override `TRUST_PROXY`). Without it, all players behind Nginx would share one per-IP rate-limit bucket for session challenge, bootstrap and heartbeat.
- **Deployment:** Added `deploy/nginx/morkahja-locations.conf.template` and rewrote `docs/DEPLOYMENT.md` with the discovered public infrastructure, environment variables, procedure, rollback and security assessment.
- **Tests:** Added `client/src/assetUrl.test.ts` (base handling, manifest scope, regression guard for unwrapped asset paths) and `server/src/config/trustProxy.test.ts`.
- **Verification:** `NODE_OPTIONS=--throw-deprecation npm run release:check` passed locally on Nobara against a disposable PostgreSQL 16 container. A local Nginx + headless Chrome run verified routing, assets, onboarding, logout, deep links, recovery-key restoration of the same player, and a committed encounter turn through `/Morkahja/api/`. Not yet merged into `main` at the time; merged later on 2026-11-10 as PR #19.
- **Fix: turns stalled after choosing a solution or dice (`0d217fc7`, hotfix deployed 2026-11-10):** Since #17 the server withholds encounter rolls until a choice is committed, but the client committed only once it knew the roll, so the choice was never sent and Continue stayed disabled. `SolutionBlock` now marks its reveal call as the commit phase (`client/src/ui/game/blocks/actionRevealPhase.ts`, with a unit test), and the existing server-resolution effect reveals the returned roll. Babuni reported the stall in production after the upgrade. The fix was verified by real UI clicks locally and live (solution, dice and a level-up system event) and deployed as a frontend-only release.
- **Deployed (2026-11-10):** Released to production at `https://www.babuni.dev/Morkahja/` from commit `95fd5c5a`, with Babuni's approval. The backend was upgraded from `77062a42` at the same time. The database backup was verified by restore, and live checks passed; see `docs/DEPLOYMENT.md`. Still open at the time: Stripe webhook URL, a real pre-migration account restore, and merging into `main` (all three were completed later on 2026-11-10; see `ROADMAP.md`).
- **Target host (2026-11-10):** At Babuni's decision the production address is `https://www.babuni.dev/Morkahja/`. The social-preview fallback, test URLs, Nginx template comments and deployment configuration were updated to match. No runtime path logic changed.

## 2026-11-10 — Documentation readability

- Moved the dated audit, test, pull request and gameplay status notes out of the front page into `docs/RELEASE_STATUS_HISTORY.md` and rewrote the entry as a game and project guide. No application, database or production changes.

## 2026-11-10 — Unreleased: one copy of the game content

- `server/game/*.json` is now the only copy of encounters, solutions, expansions, frames and portraits. The duplicate copies in `client/src/data/game` and `client/public/game` were removed; images stay in `client/public/game`.
- New public endpoint `GET /game-data/content` serves all content in one response with an ETag (`Cache-Control: no-cache`), so a returning browser gets `304 Not Modified` when nothing changed. The client loads it during the loading screen instead of building the JSON into the app; the main JavaScript bundle shrank from about 948 KB to 511 KB.
- The server re-reads a content file when its modification time changes (checked at most once per second) and keeps the last good copy if a file is invalid. Admin saves are written atomically. Content edits therefore reach players on their next page load, without a rebuild or restart. Running rooms keep their own encounter snapshots.
- `npm run verify:static-data` now checks the single source: structure, matching ids, references from encounters to solutions, follow-ups and expansions, image files, and that no client copy has been reintroduced.
- babuni.admin writes the JSON to `server/game` (separate change in that repository).
- **Verification:** see `docs/DEVLOG.md` (2026-11-10). **Not deployed.** Merged into `main` as PR #18 (`ee960792`) on 2026-11-10; deployed on 2026-11-11 (see above).

## 2026-11-04 — Unreleased: authentication, persistence and release-gate maintenance (PRs #5 and #6)

- **PR #5** (`security/one-time-session-challenges`): Added short-lived, single-use server-issued authentication challenges, bound to identity, device and registration/restoration purpose, with PostgreSQL-backed consumption and dual signatures. Updated client onboarding/recovery and authentication integration fixtures. **Open; not merged or deployed.**
- **PR #6** (`fix/atomic-player-avatar-writes`, based on PR #5): Replaced application-side read–merge–write in player/avatar document setters with PostgreSQL JSONB atomic UPSERT merges; serialized session lifecycle, daily encounter counters, reward-claim metadata, avatar/profile writes, purchases' unlocked-expansion initialization, friends and Wall of Fame operations where modified; added parallel persistence test coverage. **Open; not merged or deployed.**
- Added `npm run test:persistence --prefix server` to the server scripts and CI release gates. No gameplay or user-data migration was performed by this documentation change.
- **Verification:** Authentication and persistence tests passed on a separate Nobara/Podman PostgreSQL test worktree. GitHub Actions passed static-data verification, authentication/persistence, achievements, dice, and client build. Earlier CI failed on TypeScript errors; later PR #6 CI runs passed the complete typecheck.
- Corrected pre-existing server TypeScript diagnostics in encounter/solution test fixtures, typed progression test reads and the solo checkpoint type import. No gameplay-rule change. **GitHub Actions release-gates run #69 passed completely** at commit `c9a1c311` (static data, session auth, persistence concurrency, achievements, dice, client build, and typecheck).
- Corrected a room regression test that expected a late-joining guest to choose during the host's system event; the implemented state is `witnessing` for non-actors. Added the room regression suite to CI. **Verified:** GitHub Actions run #82 passed all steps, including `test:rooms`, at commit `d191729f`. Gameplay runtime behavior was unchanged.
- Corrected the solo-room rejoin test to count persisted `adventure_started` events for its own player and avatar instead of counting entries in the capped, mixed-visibility Scribes feed. Reused development databases can change the feed's visible event-type totals without changing the number persisted for one player. No gameplay behavior changed. **Verified in GitHub Actions release-gates run #84** (all steps passed at `feee2913`, including the room tests); Nobara integration rerun against the existing populated PostgreSQL database passed `roomService.test.ts`, `soloRoomCheckpointService.test.ts`, and `avatarDeathService.test.ts` on 4 November; the deprecation warning remains.
- Repaired three existing test entrypoints after the Nobara integrated-source run: the optional JSON encounter fixture now has an in-memory deterministic fallback; the lifecycle smoke test checks immediate next-encounter persistence rather than removed `clearEncounter` behavior and uses unique test IDs; client visible-reward tests run under the project's TypeScript aliases. Added all three to CI; gameplay runtime behavior is unchanged. **Verified in GitHub Actions run #87, attempt 2**, including the three new checks. Attempt 1 failed an intermittent pre-existing room-state assertion at `roomService.test.ts:1214`; the retry passed without a code change. Local integrated-source rerun remains pending.
- Isolated the intermittent guest-departure/rejoin test under a dedicated host avatar, removing interference from prior synthetic rooms that shared the original avatar and tied on `updatedAt`. Preserved the host advancement assertion, added room/focus/choice checks, and repeated the full room suite three times per CI run. Converted the encounter engine's transaction-client reads from overlapping `Promise.all` calls to sequential awaits without changing game rules, schema or room lookup. **Verified:** GitHub Actions runs [#93](https://github.com/babunidev/Morkahja/actions/runs/41884012574) and [#94](https://github.com/babunidev/Morkahja/actions/runs/41884344700) passed completely; room suite passed three times per run, and #94 additionally passed room and lifecycle checks with deprecations treated as errors. The PostgreSQL overlapping-query warning did not appear in either run. **Additional Nobara verification:** After merging the PR #6 update into `integration/priority-1`, the developer ran three room suites and the lifecycle test under `NODE_OPTIONS=--throw-deprecation`, plus the persistence suite and `release:check`; all passed without the overlapping-query warning. The placeholder-avatar diagnostic and non-blocking Vite size warning remain, and deployment has not occurred.
- **Priority 2 — Stripe fulfillment:** A signed, paid Checkout Session now claims its session ID and event ID, records the purchase, and applies the full entitlement bundle within one PostgreSQL transaction. Duplicate events and separate event IDs referring to the same session do not grant twice; a failure rolls back all grants and is retryable. Recognizes asynchronous payment success and recovers a legacy event claim lacking a purchase record. Added failure/retry/concurrency and cross-session replay tests. **Verified in CI run #105** with atomic rollback, replay and concurrent session fulfillment checks; no live Stripe payment was charged.
- **Priority 2 — Fate confidentiality:** Room and legacy encounter HTTP responses no longer transmit pre-rolled dice or reward IDs before the local player has a resolved choice. Other participants' unrevealed actions/results are also hidden from the viewer; system-event actor reward pools appear only after the actor rolls. **CI run #105 passed the redaction assertions.** The server retains its authoritative snapshot; the animation's browser presentation requires manual acceptance.
- **Priority 2 — Lore gems:** Server enforces the stored claimable-at timestamp, serializes room activation, and awards each player's lore gem under the same transaction as the room commit, with a player-specific claim key preventing duplicate currency grants. Preserved the existing shared-room gem semantics. **CI run #105 passed the early/parallel claim tests.**
- **Priority 2 — Concurrent joins:** Slot selection, room membership checks, and insertion now use a row-locked transaction; slot configuration, reengagement, room-offer seeding, and selected departure updates no longer overwrite a newer participant list. Added a parallel three-guest/two-slot regression test. **CI run #105 passed the concurrent-join checks.** **Nobara integrated automated retest (4 November):** Stripe commerce tests, room/lore security suite, encounter lifecycle, persistence and complete release check all passed. No overlapping PostgreSQL query warning was emitted. Cross-room same-player concurrency, actual signed Stripe test-mode webhook delivery and browser reveal animations are still unverified.
- **Observed but unchanged:** One browser session opened in multiple tabs can play different avatars. Its current behavior is intentionally retained pending later feature design and independent multi-avatar stress testing.


## 2026-10-26 — documentation foundation

- Added central concept, roadmap, agent rules, architecture, decisions and AI attribution documentation from the actual repository structure.
- Preserved the long original `DEVLOG.md` unchanged as primary historical evidence.
- No application code, secrets or runtime deployment was changed in this pass.

Historical change details are in [DEVLOG.md](docs/DEVLOG.md); do not reinterpret all entries as tested releases.

## 2026-10-27 — Documentation consolidation audit #30

- Expanded the concept, roadmap, README, architecture, decision history, collaboration method and derived development-history guide from the original dated root journal.
- Added missing `docs/DESIGN.md` and `docs/CONTENT.md` to document visual evolution and content provenance.
- Preserved the original `DEVLOG.md`, application code, game assets, contributor credits and historical notes unchanged.
- Static documentation inspection only; no new browser, server, release or production test was executed.

## 2026-10-31 — Publication preparation

Recorded Babuni.dev’s direction to publish the actual project after review and retire its separate documentation edition afterwards. Confirmed the existing standard document structure; added `docs/PUBLISHING.md`. No runtime or visibility changes.

## 2026-10-31 — Changed: publication decision record

- Recorded Babuni.dev’s open-development decision and verified current visibility in Decisions and Development journal; retained licensing, media-rights and deployment distinctions.


## 2026-11-09 — Proposed babuni.dev subpath deployment plan

- Added `docs/DEPLOYMENT.md` for the proposed `https://babuni.dev/Morkahja/` game address, including hosting alternatives, Vite/API/static-asset routing, PWA and Stripe settings, player recovery, verification and rollback.
- Added the target and uncompleted work to the roadmap and recorded the human-selected address in the decision history.
- Linked the deployment plan from the README and recorded the documentation work in the development guide.
- Static source inspection and documentation changes only. No application code, DNS, server, production database or Stripe settings were changed; no build or deployment test was run.

## Unreleased — 2026-11-04 — Achievement milestones

- **Encounter content policy (2026-12-08):** recorded Babuni's approved direction to develop an original item with each new geographic encounter and reuse existing skills. Updated production rules, review scope and decision record; no game data, assets, mechanics or deployment changes. ChatGPT (GPT-6.2).

### Changed — human–AI collaboration record (2026-11-19)
- Added a rule to `AGENTS.md` and `docs/DOCUMENTATION.md`: `docs/AI_COLLABORATION.md` takes no dated entries; contributions are recorded in the journal and changelog. Claude Code (Claude Opus 5.5).
- Rewrote `docs/AI_COLLABORATION.md` to the shared text used in all of Babuni's repositories: how Babuni works with AI, who did what (the tools and recorded models named in this project's records) and where the details are. The earlier, longer version stays in the Git history. Claude Code (Claude Opus 5.5).

### Changed — documentation moved into `docs/` (2026-11-19)
- Moved `CONCEPT.md` and `ROADMAP.md` into `docs/`. The separate root `DEVLOG.md` (May–June 2026) was merged unchanged into `docs/DEVLOG.md` as its final section, so the project has one development log. `CONTENT_LICENSE.md` stays in the root as a license file. The root keeps only `README.md`, `AGENTS.md`, `LICENSE` and `CHANGELOG.md`; links to the moved files and the documentation rules in `AGENTS.md` were updated. No code changed. Claude Code (Claude Opus 5.5).

- Stopped treating the first nonzero progress point as a Scribes achievement unlock; actual rank increases now trigger client notifications.
- Separated started achievement chains from earned avatar titles and Hearth Blessing bonuses. Daily payout now has one base gem plus the bonuses from achieved ranks.
- Realigned Firestarter/Pathfinder milestones: one avatar starts visible progress, two avatars earn Firestarter, three earn Pathfinder, followed by 15 and 30 combined levels.
- Firestarter ranks are never lowered: a rank earned under the earlier milestones is kept, while new rank-ups follow the revised ones. Legacy rank-4 decoding is retained and stale unlock timestamps are corrected.
- Added threshold, reward, title and Scribes notification regression tests; all 11 achievement tests passed in GitHub Actions run 41766029656. Overall CI remained blocked by an existing unavailable PostgreSQL endpoint in the session-auth test; no gameplay deployment is claimed.

## 2026-11-13 — License and rights

- Established MIT for original code and CC BY 4.0 for eligible original creative work, excluding music and external effects and updated repository documentation to explain the permission boundary.
- Updated the in-game terms to distinguish open licensing from live-service conduct rules.
- Preserved third-party authorship and external assets' separate terms. No gameplay or runtime verification is claimed.
