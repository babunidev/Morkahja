# Deployment plan — Morkahja under babuni.dev

**Status:** **Deployed 2026-11-10** at https://www.babuni.dev/Morkahja/ with Babuni's approval and verified live (see *Production deployment*). Babuni confirmed restoring their own pre-migration account. Open follow-ups: confirm the first real Stripe delivery at the new webhook URL, and merge the branch so the server can track `main` again.  
**Recorded:** 2026-11-09 (plan) · updated 2026-11-10 (implementation, discovery, local verification, production deployment)  
**Branch:** `feat/babuni-dev-subpath` (deployed commit `95fd5c5a`, not yet merged into `main`)  
**Target game URL:** https://www.babuni.dev/Morkahja/ (decided 2026-11-10; originally planned as `https://babuni.dev/Morkahja/`)

## Goal

Move the public game address from the former game domain to `https://www.babuni.dev/Morkahja/`, while keeping the main website at `https://www.babuni.dev/`.

Morkahja remains an independently deployable frontend and API beneath the website. The existing player database and game backend are retained. Nothing here authorizes a database reset, player-data migration or destructive deployment.

## Infrastructure discovered (2026-11-10, public read-only checks)

These observations come from public DNS lookups and unauthenticated HTTP(S) requests made from the development machine. No server was logged into and nothing was changed.

| Question | Finding |
| --- | --- |
| DNS provider | Porkbun nameservers. |
| `babuni.dev` (apex) | A records point to **Porkbun parking**. Plain HTTP returns a "Coming Soon" parking page (`Server: openresty`). **HTTPS fails at the TLS handshake**: no certificate is served for the apex. |
| `www.babuni.dev` | A separate host running `nginx/1.28.3 (Ubuntu)`. It serves the real website ("Babuni.dev — Projects, games, music and creative development") over HTTPS with a Let's Encrypt certificate whose only name is `www.babuni.dev`. |
| `/Morkahja/` on the website host | `https://www.babuni.dev/Morkahja/` and `/Morkahja/api/health` return Nginx 404. Nothing is routed yet. |
| Website security headers | Checked on 2026-11-10; hardening of the response headers was recorded as follow-up work. |
| Former game VPS, PostgreSQL, PM2 | *Superseded by the server inspection below.* **Not established from public checks.** The historical root `DEVLOG.md` describes a Hetzner VPS with Nginx serving `/var/www/morkahja`, PM2 `morkahja-api` on `127.0.0.1:3000`, and PostgreSQL on localhost. No server access details were available for this work, so it is unknown whether the game still runs on that VPS or shares a host with the website. |
| Stripe | *Superseded below.* **Not established from public checks.** The repository has live price IDs and a `/stripe/webhook` endpoint. Whether production has `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` set, and which webhook URL Stripe uses, needs the server `.env` and the Stripe dashboard. |

### Decision: serve the game from `www.babuni.dev`

`https://babuni.dev/` does not serve the website today. The apex goes to the registrar's parking service and has no certificate. Given the two options (point the apex at the website host, or use the existing `www` host), **Babuni chose `https://www.babuni.dev/Morkahja/` on 2026-11-10** (see D-006 in `DECISIONS.md`). No DNS change is required for this, and none was made.

What the decision implies:

- The browser origin is `https://www.babuni.dev`. That is a **different origin** from the apex `https://babuni.dev`. If the apex is later connected to the website, redirect it to `www` (for example a 301 of `https://babuni.dev/*` to `https://www.babuni.dev/*`) rather than serving the game on both names. Otherwise players would end up with separate browser storage, and so separate local identities, per name.
- Until then, `babuni.dev/Morkahja/` shows the parking page. Links and announcements should use the full `https://www.babuni.dev/Morkahja/` address.

The rest of this document uses `www.babuni.dev`.

### Server inspection (2026-11-10, with Babuni's authorization)

- **One host** runs the website, the game and its database. Nginx serves the website from a release-symlink directory. The Morkahja API runs under PM2 as a dedicated service user on port 3000, which `ufw` blocks from outside. PostgreSQL 18 is local.
- The former domain's Nginx site is still enabled and serves a June frontend build. It was left untouched.
- Before the cutover, production ran backend commit `77062a42` (16 June 2026), 31 commits behind `main`. It did not have the server-issued session challenges the current frontend uses, so **the backend had to be upgraded together with the frontend**. The server checkout had no unpublished game-data edits, only a modified `package-lock.json` and a `node_modules.bak` directory.
- **Stripe is enabled**: the secret key and webhook secret are both set.
- The website deploy account has no `sudo`. Root steps ran through a script started by Babuni with `sudo`.

## What the repository now does

Implemented on `feat/babuni-dev-subpath` (see `CHANGELOG.md` for the file list):

- **Vite base:** Production builds and `vite preview` use `base: '/Morkahja/'`. Development (`npm run dev:client`) still serves from `/` with the unchanged root API proxies. `VITE_BASE_PATH` overrides the base when needed.
- **Testing on a phone (local network):** `npm run dev:phone` runs the dev client over https with a self-signed certificate (`client/scripts/dev-cert.sh`, stored in the gitignored `client/.dev-cert/`, renewed when the computer's network address changes). Browsers create journey keys only on secure pages, so plain `http://<computer-ip>:5173/` cannot create or restore a journey. The phone shows a certificate warning once; accept it to continue. The backend runs as usual with `npm run dev:backend`.
- **API prefix:** Production builds default `VITE_API_BASE_URL` to `/Morkahja/api` (derived from the base). An explicit `VITE_API_BASE_URL`, including an empty string, still wins. `vite preview` forwards `/Morkahja/api/*` to `127.0.0.1:3000` with the prefix stripped, which makes a local subpath check possible.
- **Runtime asset URLs:** `client/src/assetUrl.ts` prefixes root-relative public paths (`/UI/…`, `/game/…`) with Vite's `import.meta.env.BASE_URL`. Every hard-coded asset path in client source now goes through it, including dice art from `shared/src/diceCatalog.ts` and asset paths sent by the server (Scribes feed `iconUrl`, achievement `baseIconUrl`/`rankOverlayUrl`). The helper leaves absolute, `data:` and `blob:` URLs alone and never double-prefixes. The server API contract is unchanged: it still sends root-relative public paths. A regression test fails if a new unwrapped `'/UI/…'` or `'/game/…'` literal appears in client source.
- **HTML, CSS, manifest:** Vite rewrites the favicon, Apple touch icon, manifest link and the CSS font `url()` to `/Morkahja/…` at build time. `manifest.webmanifest` uses relative `start_url`/`scope` (`./`) and icon `src`, which resolve to `https://www.babuni.dev/Morkahja/` from `/Morkahja/manifest.webmanifest`. A test asserts this.
- **Social preview:** The fallback site URL is now `https://www.babuni.dev/Morkahja`. The Open Graph image previously pointed to `posterRaceSkills2.png`, which was removed from the repository earlier and would have returned 404; it now points to the existing `posterRaceSkills2.webp` (600×801, `image/webp`).
- **Express behind the proxy:** `app.set('trust proxy', …)` now defaults to `loopback`, configurable with `TRUST_PROXY`. Without it, every request through Nginx appears to come from `127.0.0.1`. The per-IP limit of 25 requests per minute on `/session/challenge`, `/session/bootstrap` and `/session/heartbeat` would then be shared by **all** players. With heartbeats every 45 s, roughly 19 concurrent players would start receiving 429s, and three consecutive heartbeat failures log a player out. The default trusts `X-Forwarded-For` only when the direct peer is loopback, so remote clients still cannot spoof their address.
- **Nginx template:** `deploy/nginx/morkahja-locations.conf.template` contains `location` blocks to include in the existing website `server {}` block, with placeholders for the web root and API upstream.

No server routes, database schema, Stripe logic or game rules were changed.

### Not changed (deliberately)

- `client/src/ui/settings/PatchNotesOverlay.tsx` mentions the former domain in a historical release note. `client/src/ui/onboarding/PrivacyPolicyOverlay.tsx` listed an old contact email; neither is a URL the game loads. On 2026-11-13 Babuni chose new addresses and the privacy contact became support@babuni.dev (D-020).
- `client/public/UI/01_2_Agreement/menuBGplayerCreation.webp` is referenced by onboarding but has never been in the repository. It returns 404, and the CSS falls back to `menuBG.webp`. This predates the migration.

## Production configuration

### Frontend build (no secrets)

```sh
# From a checkout of the commit being deployed
npm ci
VITE_SITE_URL=https://www.babuni.dev/Morkahja \
VITE_API_BASE_URL=/Morkahja/api \
npm run build --prefix client
# Output: client/dist (index.html references /Morkahja/assets/...)
```

`VITE_API_BASE_URL` is already the production default; passing it explicitly documents intent.

### Server environment (`.env` beside `ecosystem.config.cjs`, never committed)

| Variable | Value | Notes |
| --- | --- | --- |
| `CLIENT_ORIGINS` | `https://www.babuni.dev` | Origins only, never paths. Same-origin requests do not need CORS; this mainly affects any cross-origin use. |
| `CLIENT_URL` | `https://www.babuni.dev/Morkahja` | Stripe returns players to `${CLIENT_URL}/?purchase=success…` / `?purchase=cancel`. |
| `TRUST_PROXY` | unset (`loopback`) | Set to the proxy's address/subnet only if Nginx runs on another host. |
| `MORKAHJA_API_HOST` | unset (`127.0.0.1`) | The address the API listens on. Set it only if the proxy runs on another host, together with `TRUST_PROXY`. Local and phone development need nothing: Vite forwards to the API on the same computer. |
| `FOUNDER_SALE` | `on` | Since 2026-12-07 (D-088). `off` stops new founder and complete package checkouts; restart the API afterwards. |
| `DATABASE_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PORT` | unchanged | Keep the existing production values. Do not copy them into the repository or documentation. |

### Stripe (only if enabled in production)

- Webhook endpoint: `https://www.babuni.dev/Morkahja/api/stripe/webhook` (Nginx strips the prefix, so Express still receives `/stripe/webhook`). Updating the endpoint in Stripe may issue a new signing secret; if so, update `STRIPE_WEBHOOK_SECRET`.
- Verify a test-mode checkout success and cancel return to `https://www.babuni.dev/Morkahja/?purchase=…`, and a signed webhook delivery.

### Nginx

Fill in `deploy/nginx/morkahja-locations.conf.template` on the server and `include` it inside the existing `server { server_name www.babuni.dev …; }` block (the HTTPS one that holds the current certificate). Don't commit the filled-in copy. It provides:

- `= /Morkahja` → 301 to `/Morkahja/` (query string preserved). `= /Morkahja/api` → 301 to `/Morkahja/api/`.
- `^~ /Morkahja/api/` → `proxy_pass http://127.0.0.1:3000/;`. The trailing slash replaces the matched prefix, so `/Morkahja/api/health` reaches Express `/health`. Method, body, query string and `Authorization` pass through. Being the longest `^~` prefix, it wins over the SPA location, so unknown API paths return Express JSON (401/404), never HTML.
- `^~ /Morkahja/` → `root <parent>` where `<parent>/Morkahja` is the current release. `/Morkahja/assets/` is immutable-cached. `/Morkahja/UI/` and `/Morkahja/game/` return a real 404 for missing files. The manifest is served as `application/manifest+json`. Everything else falls back to `/Morkahja/index.html` (no-cache).

**Header inheritance warning:** Nginx drops all `add_header` directives inherited from the `server` block in any location that sets its own `add_header`. The asset, manifest and index locations set `Cache-Control`. If the website's server block later adds security headers (HSTS, CSP), repeat them in these locations or move them into a shared `include`.

## Deployment procedure (as executed 2026-11-10; reusable)

Paths in `<angle brackets>` must be read from the actual server; do not guess them.

1. **Confirm the host and running code.** On the game host, record the backend checkout path and commit (`git -C <checkout> log -1 --oneline`, `git -C <checkout> status --short`), `pm2 describe morkahja-api`, and the active Nginx site file (`sudo nginx -T`). The frontend on this branch speaks the API of current `main`, including server-issued session challenges. **If production runs an older backend, the frontend and backend must be upgraded together.** The backend creates any missing tables at startup (`CREATE TABLE IF NOT EXISTS`, including `session_auth_challenges`); it does not reset or reseed data, but it is still a production change requiring approval.
2. **Back up the database off the host and prove the restore.**
   ```sh
   # On the host (credentials from the server .env, not typed into shell history)
   pg_dump --format=custom --file=morkahja-$(date +%Y%m%d-%H%M).dump "$DATABASE_URL"
   # Copy it off the server (e.g. scp to the Nobara machine), then restore into a throwaway container:
   podman run -d --rm --name morkahja-restore-check -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:55433:5432 docker.io/library/postgres:16
   pg_restore --no-owner --dbname=postgres://postgres:postgres@127.0.0.1:55433/postgres --create morkahja-<stamp>.dump
   # Compare row counts of players, avatars, sessions, purchases with production before trusting it.
   ```
   Never restore into, reset or reseed the production database.
3. **Identify persistent content.** `server/game/*.json` in the backend checkout is writable through the admin API (`/game-data/admin`), so treat that directory as persistent. Check `git -C <checkout> status` before any `git pull`, and back it up. Record any other upload or artwork directories found on the host.
4. **Stage the frontend as a new release, without deleting anything.**
   ```sh
   RELEASE=<releases-dir>/$(date +%Y%m%d-%H%M)-$(git rev-parse --short HEAD)
   mkdir -p "$RELEASE" && rsync -a client/dist/ "$RELEASE/"   # no --delete, fresh directory
   ```
   Keep `<releases-dir>` and `<parent>` outside the website's document root and outside any persistent content directory.
5. **Nginx.** Back up the active site file (`sudo cp <site-file> <site-file>.bak-<stamp>`). Install the filled-in template, add the `include`, run `sudo nginx -t`, and reload (`sudo systemctl reload nginx`) only if the test passes. Before the reload, point `<parent>/Morkahja` at the release: `ln -sfn "$RELEASE" <parent>/Morkahja`.
6. **Backend environment.** Update `.env` with the values above, then `pm2 restart morkahja-api --update-env`.
7. **Stripe.** Update the webhook endpoint if Stripe is enabled.
8. **Verify** (see checklist), from an external network and a fresh browser profile.

### Rollback

- Frontend: `ln -sfn <previous-release> <parent>/Morkahja` (or remove the include for a first deployment).
- Nginx: restore `<site-file>.bak-<stamp>`, `sudo nginx -t`, reload.
- Backend: restore the previous `.env` (and commit, if it was upgraded), `pm2 restart morkahja-api --update-env`.
- Stripe: restore the previous webhook URL/secret.
- **The database is not rolled back.** Restoring the backup is a separate, explicit decision, because it would discard real player activity since the backup.

Keep the previous release, Nginx file and `.env` copy until the new route has been stable for a while.

## Next deployment: game content from the server (PR #18)

Recorded on 2026-11-10, when `main` first contained PR #18 while production still ran backend `95fd5c5a` and frontend `0d217fc7`. **Done on 2026-11-11**; see *Production release — 2026-11-11* below.

- **Backend and frontend together.** The current client loads all game content from `GET /game-data/content` and no longer carries a built-in copy. The deployed backend predates that endpoint (a live request to `/Morkahja/api/game-data/content` returned 401 on 2026-11-10). Do not use the frontend-only phase for a client built from current `main` until the backend is upgraded.
- **Preserve live content edits.** `server/game/*.json` in the server checkout is the persistent, admin-writable content (step 3 above). Compare it with `main` and back it up before switching the checkout; any live edits must be kept, not overwritten by the repository copy.
- **Check compression.** The content response is about 460 KB uncompressed. Confirm whether Nginx compresses `application/json` before or after the release.
- **Verify** with the checklist above, plus a browser play-through confirming that content loads during the loading screen.

## Routine releases with `morkahja-deploy` (since 2026-11-11)

Before this tool, every root step needed Babuni's `sudo` password, so releases stopped halfway and waited. At Babuni's request (D-009 in `DECISIONS.md`), the server now has one root-owned command, `morkahja-deploy`, which carries out a release without further administrator steps. Its authorization covers that one command and nothing else, and the release login cannot edit it. It lives outside the repository because it names server-internal paths and accounts.

| Phase | What it does |
| --- | --- |
| `status` | Read-only: backend branch and commit, uncommitted files, current frontend release, health and content endpoint, last backup. |
| `backup` | `pg_dump` with row counts and checksum, plus `.env` and `server/game`; copies the dump to the deploy login's staging folder so it can be taken off the host. Changes nothing else. |
| `release` | Backend and frontend together: checks the upload checksums, refuses a client archive with links or unsafe paths and a bundle with any branch but `main`, and stops if `server/game` has uncommitted live edits. Then backs up, fast-forwards the server's `main` from the bundle, runs `npm ci`, restarts PM2, and requires `/health`, the session challenge and `/game-data/content` to answer before switching the frontend symlink. Any backend failure rolls the backend back automatically. Ends with public HTTP checks. |
| `rollback` | Returns the backend to the previous commit, `node_modules` and `.env`, and the frontend to the previous release. The database is never touched. |
| `frontend` / `frontend-rollback` | Client-only release and its undo. Refused while the backend lacks `/game-data/content`, so a current client can no longer be paired with an older backend. |
| `bots-status` / `bots-start` / `bots-stop` | The bot adventurers (PM2 app `morkahja-bots`, D-012): state and recent log, start or restart, stop. Stopped bots stay stopped through later releases until `bots-start`. Added 2026-11-11. |
| `prune` | Removes what a rollback cannot use: frontend releases other than the live one and the one before it, `node_modules.pre-*` and `node_modules.failed-*` copies except the one the last release would restore, old `/var/tmp/morkahja-*.bundle` files, backup folders and staging dumps beyond the newest five, and old `prev-*` upload folders. Runs by itself at the end of every successful `release` and `frontend`. Added 2026-11-25, after old releases and `node_modules` copies had filled about 15 GB of the server's 38 GB disk. |

Releases and rollbacks run `pm2 startOrRestart ecosystem.config.cjs`, which also starts apps new to the file (the bots on their first release); a rollback removes `morkahja-bots` first, in case the previous commit does not define it. Since 2026-11-11 the backend update fetches the bundle into a side ref and fast-forwards `main`, because Git refuses to fetch straight into a checked-out branch.

**Uploading a release:** build the client (`npm run build --prefix client`), pack the contents of `client/dist` as `client.tar.gz` with `index.html` at the archive root (`tar -czf client.tar.gz -C client/dist .`; an archive with a `dist/` folder is refused), create a Git bundle of `main` starting from the commit the server runs (`git bundle create morkahja.bundle <server-commit>..main`), write `SHA256SUMS` for both, and copy the three files to the staging folder. Then run the release command over SSH. Since 2026-11-26 a release removes the uploads afterwards (see below).

## Backups are downloaded, not kept on the server (2026-11-26)

Babuni: "don't back up anything on the server anymore … download them to the computer instead, so we don't make a big pile on the server." GitHub holds the code; database backups are made on request and downloaded.

- **`release`** is separate from the backup step. A rollback never restores the database (it switches the code, `node_modules` and `.env` back), so it keeps working: the `.env` snapshot of the last release, the previous frontend release and the previous `node_modules` stay, nothing else.
- **`backup`** writes one dump and its row counts for download, replacing any older one. It is then copied over SSH to a private folder on Babuni's computer.
- **`prune`** (also after every release) removes old backup folders, every dump in the upload folder, old `prev-*` upload folders, and after a release the uploaded `client.tar.gz`, `morkahja.bundle` and `SHA256SUMS`.
- **Installed version:** prepared by Claude Code (Claude Opus 5.5) on 2026-11-26 (sha256 `f88bd7d5…`; the previous one was `ef418ca2…`), staged for review; Babuni installs it as administrator, since the release login cannot change the tool.

## Production release — 2027-01-01, 21:50 UTC (0.9.0-beta.111: steadier server, names and player search)

Released on Babuni's go-ahead by Claude Code (Claude Opus 5.6). Release commit `3fd8281f`.

- **Before:** backend `c5177db1` (beta.110), frontend `20261225-052334`. No uncommitted live files. `release:check` parts passed with the version and patch note in place (static data, typecheck and build, client 73, server 196). The production build opened in headless Chrome.
- **Database:** a fresh dump was downloaded to Babuni's computer before the release and restored completely into a throwaway PostgreSQL 18. No database conversion.
- **Release:** uploads verified by checksum, health gate passed, frontend `20270101-214958`, script `index-CotSuRKH.js` (contains `0.9.0-beta.111`). API and bots online; uploads pruned.
- **Checked live:** the API listens on the local address only, unreadable requests are answered with 4xx, health is ok, and all three bots signed in.
- **Not checked live:** sign-up and play as a signed-in player, a real phone, a real Stripe delivery.

## Production release — 2026-12-25, 05:23 UTC (0.9.0-beta.110: recovery key explanation before a new journey)

Released on Babuni's explicit permission for the release command, by the manager session (Claude Code, Claude Opus 5.5). `main` at `c5177db1`.

- **Before:** backend `8700ef97` (beta.109), frontend `20261225-035134`. No uncommitted live files. Client-only change. `release:check` exited 0 with the version and patch note in place (client 73, server 178).
- **Release:** no database dump and no database conversion. Uploads verified by `sha256sum -c`. Health gate passed, frontend `20261225-052334`, script `index-pBkzD7Ze.js` (contains `0.9.0-beta.110` and the new recovery key text). API and bots online; uploads pruned.
- **Checked live:** `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the bots signed in.
- **Not checked live:** the sign-up flow in a browser.

## Production release — 2026-12-25, 03:51 UTC (0.9.0-beta.109: final Ethera's Vale balance)

Released on Babuni's go-ahead ("prepare the release and then release") by the manager session (Claude Code, Claude Opus 5.5). `main` at `8700ef97`.

- **Before:** backend `355f3104` (beta.108), frontend `20261210-001751`. No uncommitted live files. The game change is the 2026-12-14 Vale balance (`48b4305c`): eight encounter records and two items (Rosethorn Locket, Flameheart Amulet) retyped. Owned copies of those items need no conversion: encounters read an item's kind from the catalog by its id; the kind stored with an inventory entry only affects sort order, and neither item is an essence. `release:check` ran once: static data, typecheck and client tests (73) passed; one server test failed (177 of 178) because `regionalExpansions.test.ts` still expected seven base-game Find encounters; the balance makes nine. The count was updated and that file rerun alone, passing. The full suite was not run a second time. No new pictures.
- **Release:** no database dump and no database conversion. Uploads verified by `sha256sum -c`. Health gate passed, frontend `20261225-035134`, script `index-k3jWof7O.js` (contains `0.9.0-beta.109`). API and bots online; uploads pruned.
- **Checked live:** the encounter and solution files match `main`; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the bots signed in.
- **Not checked live:** the eight changed encounters as a signed-in player.

## Production release — 2026-12-10, 00:17 UTC (0.9.0-beta.108: two kinds of solution for every Vale encounter D-093, final Vale look)

Released on Babuni's go-ahead ("release when it's done") by the manager session (Claude Code, Claude Opus 5.5). `main` at `355f3104`.

- **Before:** backend `feb53598` (beta.107), frontend `20261209-211605`. No uncommitted live files. `release:check` exited 0 with the version and patch note in place (client 73, server 178). No new pictures.
- **Release:** the first upload broke off ("Connection reset by peer"); the checksum check stopped the release before anything changed. The upload was repeated and verified by `sha256sum -c`. No database dump and no database conversion. Health gate and content endpoint passed, frontend `20261210-001751`, script `index-DDLviCsU.js` (contains `0.9.0-beta.108`). API and bots online; uploads pruned.
- **Checked live:** the encounter and solution files are the ones from `main`; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the bots signed in.
- **Not checked live:** a round using a second kind of solution.

## Production release — 2026-12-09, 21:16 UTC (0.9.0-beta.107: Ethera's Vale complete, eleven new encounters, 11 new items)

Released on Babuni's go-ahead ("release, then write documentation") by the manager session (Claude Code, Claude Opus 5.5). `main` at `feb53598`.

- **Before:** backend `20384cbd` (beta.106), frontend `20261209-000915`. No uncommitted live files. `release:check` exited 0 with the version and patch note in place (client 73, server 178); a first run failed only because the local `morkahja-db` container had stopped. None of the 22 new pictures is overridden by an admin upload.
- **Release:** no database dump and no database conversion. Uploads verified by `sha256sum -c`. Health gate and content endpoint passed, frontend `20261209-211605`, script `index-CAMmN4Pi.js` (contains `0.9.0-beta.107`). API and bots online; uploads pruned.
- **Checked live:** the encounter and solution files are the ones from `main`; two of the new pictures load; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the bots signed in.
- **Not checked live:** the new encounters as a signed-in player.

## Production release — 2026-12-09, 00:09 UTC (0.9.0-beta.106: twenty new Ethera's Vale encounters, 27 new items, the shuffle shows possible rewards)

Released on Babuni's go-ahead ("release all we have done") by the manager session (Claude Code, Claude Opus 5.5). `main` at `20384cbd`.

- **Before:** backend `de8f8b87` (beta.105), frontend `20261208-201529`. No uncommitted live files. `release:check` exited 0 with the version and patch note in place (client 73, server 178). None of the 47 new pictures is overridden by an admin upload.
- **Release:** no database dump and no database conversion. Uploads verified by `sha256sum -c`. Health gate and content endpoint passed, frontend `20261209-000915`, script `index-KJtwRqMB.js` (contains `0.9.0-beta.106`). API and bots online; uploads pruned.
- **Checked live:** the encounter and solution files are the ones from `main`; two of the new pictures load; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the bots signed in.
- **Not checked live:** the new encounters and the shuffle as a signed-in player.

## Production release — 2026-12-08, 20:15 UTC (0.9.0-beta.105: tutorial D-092, solution shuffle D-089, eleven new Ethera's Vale encounters, 29 new items)

Released on Babuni's go-ahead by the manager session (Claude Code, Claude Opus 5.5). `main` at `de8f8b87`.

- **Before:** backend `44e77ca1` (beta.104), frontend `20261208-162917`. No uncommitted live files. `release:check` exited 0 with the version and patch note in place (client 72, server 176). None of the 40 new pictures is overridden by an admin upload.
- **Release:** no database dump and no database conversion. Uploads verified by `sha256sum -c`. Health gate and content endpoint passed, frontend `20261208-201529`, script `index-ASf0y-d7.js` (contains `0.9.0-beta.105`). API and bots online; uploads pruned.
- **Checked live:** the encounter and solution files are the ones from `main`; two of the new pictures load; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; all three bots signed in.
- **Not checked live:** the tutorial and the solution shuffle as a signed-in player; the shuffle on phone size and in a party.

## Production release — 2026-12-08, 16:29 UTC (0.9.0-beta.104: level-up D-089, 24 revised Ethera's Vale stories, server fixes)

Released on Babuni's go-ahead by the dev session (Claude Code, Claude Opus 5.5). `main` at `44e77ca1`.

- **Before:** backend `eac64858` (beta.103), frontend `20261207-221758`. No uncommitted live files. Between the live encounter file and `main` only 24 `mEncounterText` values differed. `release:check` exited 0 (client 69, server 175), before the version and patch note commit; the client type check and build ran after it.
- **Release:** no database dump and no database conversion. Health gate and content endpoint passed, frontend `20261208-162917`, script `index-C_U4yS9e.js` (contains `0.9.0-beta.104`). API and bots online; uploads pruned.
- **Checked live:** the encounter file is the one from `main`; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; all three bots signed in.
- **Not checked live:** a level-up or a new avatar by a signed-in player.

## Production release — 2026-12-07, 22:17 UTC (0.9.0-beta.103: Legendborn frame D-091)

Released on Babuni's go-ahead by the dev session (Claude Code, Claude Opus 5.5). `main` at `eac64858`.

- **Before:** backend `d384fa09` (beta.102), frontend `20261207-215258`. No uncommitted live files. `release:check` exited 0 (client 69, server 173), before the version and patch note commit; the client type check and build ran after it.
- **Release:** no database dump. Health gate and content endpoint passed, frontend `20261207-221758`, script `index-Bv6xsLQJ.js` (contains `0.9.0-beta.103`). API and bots online; uploads pruned.
- **Frames for ranks already reached:** the server start granted 4 (server log), without an error. They are permanent; a rollback does not take them back.
- **Checked live:** frame 112 is the file from `main`; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the latest error log lines hold only the deploy tool's own health probe.
- **Not checked live:** the frame's unlock screen as a signed-in player.

## Production release — 2026-12-07, 21:52 UTC (0.9.0-beta.102: achievement frames D-091)

Released on Babuni's go-ahead by the dev session (Claude Code, Claude Opus 5.5). `main` at `d384fa09`.

- **Before:** backend `8780ce68` (beta.101), frontend `20261207-210714`. No uncommitted live files. `release:check` exited 0 (client 69, server 173), before the version and patch note commit; the client type check and build ran after it.
- **Release:** no database dump. Health gate and content endpoint passed, frontend `20261207-215258`, script `index-MlCdxtRH.js` (contains `0.9.0-beta.102`). API and bots online; uploads pruned.
- **Frames for ranks already reached:** the first server start granted 18 (server log), without an error. They are permanent; a rollback does not take them back.
- **Checked live:** frames 102 to 111 are the files from `main`; `.env` is still `morkahja:babuni` 640 with `FOUNDER_SALE=on`; the latest error log lines hold only the deploy tool's own health probe; all three bots signed in.
- **Not checked live:** the "New Frame Unlocked" screen and equipping a frame as a signed-in player.

## Production release — 2026-12-07, 21:07 UTC (0.9.0-beta.101: new dice artwork, founder sale started D-088)

Released on Babuni's go-ahead by the dev session (Claude Code, Claude Opus 5.5). `main` at `8780ce68`.

- **Before:** backend `64ee23e1` (beta.100), frontend `20261207-204109`. No uncommitted live files. `release:check` exited 0 (client 69, server 172), before the version and patch note commit; the client type check and build ran after it.
- **Release:** no database dump and no database conversion. Health gate and content endpoint passed, frontend `20261207-210714`, script `index-D4Yqhbuv.js` (contains `0.9.0-beta.101`). Uploads pruned.
- **After the release, with Babuni's approval and password:** `.env` limited to `morkahja`, `babuni` and root (`morkahja:babuni`, 640; the admin tool reads its key as `babuni`). `FOUNDER_SALE=on` added, no other value changed, API restarted.
- **A rollback of this release** restores the earlier `.env`: the sale would be off and the file readable by every login again.
- **Checked live:** all seven dice are the files from `main`; the running API has `FOUNDER_SALE=on`; health is ok; no Stripe or founder lines in the last 400 lines of the error log, right after the restart. The Stripe key is a standard live key, so it is not limited to certain permissions.
- **Not checked live:** the founder offer as a signed-in player, a checkout (no real purchase was made), and a save from the admin tool.

## Production release — 2026-12-07, 20:41 UTC (0.9.0-beta.100: encounter rhythm D-089, frame overview D-091, Alpha Player D-090, founder package switched off D-088)

Released on Babuni's go-ahead by the dev session (Claude Code, Claude Opus 5.5). `main` at `64ee23e1`.

- **Before:** backend `0d7ae99c` (beta.99), frontend `20261207-165430`. No uncommitted live files. The server's `.env` and `ecosystem.config.cjs` set neither `FOUNDER_SALE` nor any `STRIPE_PRICE_*` (checked by name only).
- **Build:** in the main checkout with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. `release:check` first failed on one random assertion in `roomService.test.ts` (fixed), then exited 0 (client 69, server 172). Uploads verified by `sha256sum -c`; bundle only `refs/heads/main` from `0d7ae99c`.
- **Release:** no database dump and no database conversion. Health gate and content endpoint passed, frontend `20261207-204109`, script `index-B_hmNU2L.js` (contains `0.9.0-beta.100`). API and bots online; uploads pruned. Disk 9.4 GB used, 27 GB free.
- **Checked live:** the Frostchalk die, the founder die and frames 13 and 101 are the files from `main`; `GET /player/package-offer` answers 401 without a login; all three bots signed in and wait for a call for help.
- **Not done:** the read-only Alpha Player report, `correct` and `credit`. **Not checked live:** anything that needs a signed-in player, and the API error log.

## Production release — 2026-12-07, 16:54 UTC (0.9.0-beta.99: solution swap D-087, specialization fix D-056, world map refinement D-076, Grimnir encounters in Celesterra)

Released on Babuni's go-ahead by the dev session (Claude Code, Claude Opus 5.5). `main` at `0d7ae99c`.

- **Before:** backend `d2a3cdda` (beta.98), frontend `20261204-222712`. No uncommitted live files.
- **Build:** in the main checkout with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. `release:check` exited 0 (client 61, server 156). Uploads verified by `sha256sum -c`; bundle only `refs/heads/main` from `d2a3cdda`.
- **Release:** no database dump and no database conversion. Backend `0d7ae99c`, health gate and content endpoint passed, frontend `20261207-165430`, script `index-CNw1v22M.js` (contains `0.9.0-beta.99`). API and bots online; uploads pruned. Disk 9.4 GB used, 27 GB free.
- **Checked live:** `POST /room/swap-solution` answers 401 without a login, the four Grimnir encounters are served with expansion 1009, and all three bots signed in and wait for a call for help.
- **API error log after the restart:** only `Invalid session challenge request`, the deploy tool's own health probe (an empty request to `/session/challenge`).
- **Not checked live:** a swap by a signed-in player, in a party or in Atranor.

## Production release — 2026-12-04, 22:27 UTC (0.9.0-beta.98: permanent skills D-081, Ambush D-082, free equipment changes D-085)

Released on Babuni's go-ahead ("i think we can release todays work") after the local play-test, by the manager session (Claude Code, Claude Opus 5.5), since the dev session had ended. `main` at `d2a3cdda`.

- **Before:** backend `faed8589` (Ripplesong artwork), frontend `20261204-190214`. No uncommitted live files.
- **Database:** Babuni's admin-tool download at 20:11 before the release; no dump on the server. The avatar conversion (permanent skills, free reset) and the Stealth-to-Ambush specialization move run at server start and stop the start on failure; the backend came up healthy.
- **Build:** in the main checkout. The first `release:check` failed only because the local test database container (`morkahja-db`, port 4242) was stopped; after `podman start morkahja-db` it exited 0 (client 61, server 145). Client built by that check without `VITE_SITE_URL`; the fallback is the same URL, and `og:url` matches the live page. Bundle `faed8589..main`.
- **Release:** backend `d2a3cdda`, health gate and content endpoint passed, frontend `20261204-222712`, script `index-DI5aINh3.js` (contains `0.9.0-beta.98`). API and bots online; uploads pruned. Disk 9.4 GB used, 27 GB free.
- **Bots after release:** all three signed in and logged "marked as a bot at level 5 / 7 / 9" and "plays only when called for help".
- **Not yet checked live:** a converted avatar's free skill reset in the live game, a level-up, the 03:00 restoration, equipment changes in a party. The admin tool's skill-restore button got its one-time server setup afterwards, on Babuni's go-ahead (22:33 UTC): babuni.admin's `morkahja-restore-skills-setup.py` installed one fixed command with a narrowly scoped authorization. Babuni entered the administrator password in a local prompt. A test call for a made-up avatar returned 404 `AVATAR_NOT_FOUND` and changed nothing. Uploaded scripts removed.

## Production release — 2026-12-04, 18:49 UTC (bots play only when called, fixed levels, D-080)

Approved by Babuni with the D-080 decision. `main` at `8b6aca5f` (includes two skill reclassification commits from another session, `d8f2995b` and `cd91d933`).

- **Before:** backend `94c555dc` (beta.97), frontend `20261204-183301`. No uncommitted live files.
- **Build:** from a clean `git archive` of `8b6aca5f`; `release:check` exited 0 on the rebased main (client 59, server 115). Bundle `94c555dc..main`.
- **Release:** no database dump and no database script. Backend `8b6aca5f`, health gate and content endpoint passed, frontend `20261204-184946` (script `index-BAc9qEeH.js`, unchanged: no client change). API and bots online; uploads pruned.
- **Bots after release:** all three signed in with their existing accounts and logged "marked as a bot at level 5 / 7 / 9 (1 avatar(s) set)": the bot mark and the fixed levels were written by the bots' own start, through the API. They wait on the welcome screen for a Call for help.

## Production release — 2026-12-04, 18:33 UTC (0.9.0-beta.97: rare encounters D-078, roll outcomes D-079, party pause D-075)

Released with Babuni's approval after the local play-test. `main` at `94c555dc`.

- **Before:** backend `541f9cc1` (beta.96), frontend `20261203-194728`. No uncommitted live files.
- **Build:** from a clean `git archive` of `94c555dc` with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. `release:check` exited 0 (client 59, server 114). Uploads verified by `sha256sum -c` (client `42d0b9a5…`, bundle `6b392a0e…`); bundle only `refs/heads/main` from `541f9cc1`.
- **Release:** no database dump. Backend `94c555dc`, health gate and content endpoint passed, frontend `20261204-183301`, script `index-BAc9qEeH.js` (contains `0.9.0-beta.97`). API and bots online; uploads pruned. Disk 9.0 GB used, 27 GB free.
- **Not yet checked live:** the party pause with real players (Babuni tests it online).

## Production release — 2026-12-03, 19:47 UTC (0.9.0-beta.96: expansion unlock card scrolls again)

Released under Babuni's standing instruction. `main` at `541f9cc1`.

- **Before:** backend `763a7c78` (beta.95), frontend `20261203-165357`. No uncommitted live files.
- **Build:** from a clean `git archive` of `541f9cc1` with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. `release:check` exited 0 (client 55, server 80) after the local test database container was started again. Uploads verified by `sha256sum -c` (client `8f3834e5…`, bundle `d9b4a02a…`); bundle only `refs/heads/main` from `763a7c78`.
- **Release:** no database dump. Backend `541f9cc1`, health gate and content endpoint passed, frontend `20261203-194728`, script `index-BThqJlRb.js` contains `0.9.0-beta.96`. API and bots online. Disk 9.0 GB used, 27 GB free.
- **Not yet checked live:** scrolling an unlock card in the browser.

## Production release — 2026-12-03, 16:53 UTC (0.9.0-beta.95: Round 2 Batches A and B, 18 encounters, ten items, 20001/20002 Open Lock revisions)

Released under Babuni's standing instruction. `main` at `763a7c78`.

- **Before:** backend `cc85ba5e` (beta.94), frontend `20261203-122948`. No uncommitted live files.
- **Build:** from a clean `git archive` of `763a7c78` with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. `release:check` exited 0 on its first run (client 55, server 80); client `tsc -b` clean after the patch note. Uploads verified by `sha256sum -c` (client `4d42e756…`, bundle `eb93584a…`); bundle only `refs/heads/main` from `cc85ba5e`.
- **Release:** no database dump. Backend `763a7c78`, health gate and content endpoint passed, frontend `20261203-165357`, script `index-nm5KYZpo.js` contains `0.9.0-beta.95`. Live content: 234 encounters and 267 solutions; all 20 changed or new encounters present, 20001 and 20002 report OpenLock; all 20 paintings and ten new icons answer 200, and the live `lovely_meadows.webp` matches the approved hash. API and bots online. Disk 9.0 GB used, 27 GB free.
- **Not yet checked live:** meeting or solving any of the new encounters.

## Production release — 2026-12-03, 12:29 UTC (0.9.0-beta.94: 20210 The Fractured Hand and item 10376)

Released under Babuni's standing instruction. `main` at `cc85ba5e`.

- **Before:** backend `b84f6823` (beta.93), frontend `20261203-113505`. No uncommitted live files.
- **Build:** from a clean `git archive` of `cc85ba5e`. `release:check` exited 0 on its second run (client 55, server 80); the first run hit the known intermittent `roomService.test.ts:621` failure. Uploads verified by `sha256sum -c`; bundle only `refs/heads/main` from `b84f6823`.
- **Release:** no database dump. Backend `cc85ba5e`, health gate and content endpoint passed, frontend `20261203-122948`, script `index-gIVIqYfC.js` contains `0.9.0-beta.94`. Live content: 216 encounters with 20210, item 10376 present; both images answer 200. API and bots online. Disk 8.9 GB used, 27 GB free.
- **Not yet checked live:** meeting or solving The Fractured Hand.

## Production release — 2026-12-03, 11:35 UTC (0.9.0-beta.93: next encounter fades in smoothly after a level up or Atranor)

Released under Babuni's standing instruction ("Always push it live"), after Babuni reported the missing fade. `main` at `b84f6823`.

- **Before:** backend `50259c50` (beta.92), frontend `20261203-113225`. No uncommitted live files. The other Claude Code session working in this checkout held its releases until this one was live.
- **Checks before the release:** `npm run release:check` exited 0 (client 55, server 80); client `tsc -b` clean after the patch note. Production build from a clean `git archive` of `b84f6823` with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. Uploads verified by `sha256sum -c` on the server (client `2ceccc67…`, bundle `b04ff26b…`, only `refs/heads/main` from `50259c50`).
- **Release:** no database dump. Backend checked out `b84f6823`, health gate and content endpoint passed, frontend release `20261203-113505`. The live script `index-DqpBpRYx.js` contains `0.9.0-beta.93` and the picture decode step. API and bots online. Prune removed one frontend release and the uploads; disk 8.9 GB used, 27 GB free.
- **Not yet checked live:** the fade after a real level up or Atranor.

## Production release — 2026-12-03, 11:32 UTC (0.9.0-beta.92: Round 1 encounters 20194, 20195, 20211, 20225, 20260 and item 10568)

Released under Babuni's standing instruction ("Always push it live"); the brief's "no deploy without separate authorization" is covered by it. `main` at `50259c50`.

- **Before:** backend `605f48b9`, frontend `20261203-111653`. No uncommitted live files.
- **Build:** from a clean `git archive` of `50259c50` in a scratch folder, because another session had an uncommitted change to `EncounterImageBlock.tsx` in the checkout; that change is not in this release. `release:check` exited 0 (client 55, server 80). Uploads verified by `sha256sum -c`; bundle only `refs/heads/main` from `605f48b9`.
- **Release:** no database dump. Backend `50259c50`, health gate and content endpoint passed, frontend `20261203-113225`, script `index-DQqJTigM.js` contains `0.9.0-beta.92`. Live content: 215 encounters, the five new ones present, 20210 absent, 10568 Skyforged Ingot present. All five paintings and the 10568 icon answer 200. API and bots online. Disk 8.9 GB used, 27 GB free.
- **Not yet checked live:** meeting or solving one of the new encounters.

## Production release — 2026-12-03, 11:16 UTC (0.9.0-beta.91: pickup and essence voice lines levelled)

Released under Babuni's standing instruction ("Always push it live"). `main` at `605f48b9`.

- **Before:** backend `a1c27f31`, frontend `20261203-101801`. No uncommitted live files.
- **Checks before the release:** `npm run release:check` exited 0 (client 55, server 80); client `tsc -b` clean after the patch notes. Uploads verified by `sha256sum -c` on the server; bundle only `refs/heads/main` from `a1c27f31`.
- **Release:** no database dump. Backend checked out `605f48b9`, health gate and content endpoint passed, frontend release `20261203-111653`, live script `index-B4-Tvn-m.js` contains `0.9.0-beta.91` and the loudness table. API and bots online. Disk 8.9 GB used, 27 GB free.
- **Not yet checked live:** listening to a pickup.

## Production release — 2026-12-03, 10:18 UTC (0.9.0-beta.90: eight existing encounters in Social, Performance solutions for the music encounters, Envoy achievement)

Babuni: "Always push it live, please." From now on, finished changes are released without a separate approval. `main` at `a1c27f31`.

- **Before:** backend `e74bb326`, frontend `20261203-095439`. `morkahja-deploy status` showed no uncommitted live files.
- **Checks before the release:** `npm run release:check` on Nobara exited 0 (client 55, server 80). Uploads verified by `sha256sum -c` on the server (client `883af8a2…`, bundle `b07df3cc…`, only `refs/heads/main` from `e74bb326`).
- **Release:** no database dump. Backend checked out `a1c27f31`, `npm ci`, health gate and content endpoint passed, frontend release `20261203-101801`. The live script `index-XHxJURHd.js` contains `0.9.0-beta.90`. The live content has 14 Social encounters; 20183, 20185 and 20186 take Performance items (42), and 10233 is type 42. The Envoy glyph `im_glyph_social.webp` answers 200. API and bots online; all three bots were ready again at 10:18. Prune removed one frontend release and the uploads; disk 8.9 GB used, 27 GB free.
- **Not yet checked live:** an Envoy rank, or solving a music encounter with a Performance item.

## Production release — 2026-12-03, 09:54 UTC (0.9.0-beta.89: seven Round 1 encounters, Social family 6, Performance types 41/42, Rokur portraits 682–686, remade paintings, lore texts)

Approved by Babuni ("release that to the live server so I can test it there"). `main` at `e74bb326`.

- **Before:** backend `3ac28169`, frontend `20261127-133505`. `server/game/encountersdata.json` was uncommitted on the server. Compared per encounter with `origin/main`: the only live edits were five Admin picture changes (19001, 20023, 20058, 20074, 20125), all already on `main`; the 14 other differences were older texts that `main` replaces with the canon texts. Babuni reset the file with `sudo -u morkahja git … checkout -- server/game/encountersdata.json`, and `git fetch` showed no new Admin commits afterwards.
- **Checks before the release:** `npm run release:check` on Nobara exited 0 (client 55, server 80). Production build with `VITE_SITE_URL=https://www.babuni.dev/Morkahja`. Uploads verified by `sha256sum -c` on the server (client `47699fb3…`, bundle `819adc76…`, only `refs/heads/main` from `3ac28169`).
- **Release:** no database dump. Backend checked out `e74bb326`, `npm ci`, health gate and content endpoint passed, frontend release `20261203-095439`. Public checks passed. The live script `index-CUdYCieO.js` contains `0.9.0-beta.89`. The live content has 210 encounters, 255 solutions and 687 portraits; 20232 and 20249 are family 6, and 10446 is named Performance. The new painting, icon and portrait files answer 200. API and bots online; the bots made new avatars and started their shifts at 09:54. Prune removed one frontend release, one `node_modules` copy, one bundle and the uploads; disk 8.9 GB used, 27 GB free.
- **Not on the server:** `2_mysterious_cube.webp`, an unused Admin upload, was only in the old frontend release folder and is gone with it.
- **Not yet checked live:** playing one of the new encounters, the new portraits in avatar creation.

## Production release — 2026-11-27, 13:35 UTC (0.9.0-beta.88: bots answer Call for help while adventuring, no browser context menu)

Approved by Babuni ("Das kannst du releasen"). `main` at `3ac28169`: the bot fix `741c5a40`, the context-menu block `78c74afb` and the beta.88 patch notes and version.

- **Before:** backend `03bb9ec9`, frontend `20261127-104304`. `morkahja-deploy status` showed no uncommitted live files.
- **Checks before the release:** `npm run release:check` on Nobara exited 0 (server 80/80). The client archive has `index.html` at its root. Uploads verified by `sha256sum -c` on the server (client `fa31a7ad…`, bundle `de141aa0…`, only `refs/heads/main` from `03bb9ec9`).
- **Release:** no database dump. Backend checked out `3ac28169`, `npm ci`, health gate and content endpoint passed, frontend release `20261127-133505`. Public checks passed; the live script `index-DTxLqY7p.js` contains `0.9.0-beta.88`. API and bots online; all three bots signed in and started their shifts at 13:35 (Sylvaen laid its fallen avatar to rest and made a new one). Prune removed one frontend release, one `node_modules` copy, one bundle and the uploads; disk 11 GB used, 26 GB free.
- **Not yet checked live:** an adventuring bot answering Call for help; right-click in the live game.

## Production release — 2026-11-27, 10:43 UTC (0.9.0-beta.87: change signals D-069, message links D-070, results behind panels and bot shifts D-071)

Approved by Babuni ("ja rausbringen!"). `main` at `03bb9ec9`: the three changes of the day, the beta.87 patch notes and version, plus documentation commits from other sessions (encounters 20232 and 20233).

- **Before:** backend `f68740f8`, frontend `20261126-113236`. `morkahja-deploy status` showed no uncommitted live files.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (client 55, server 80). The client archive has `index.html` at its root. Uploads verified by `sha256sum -c` on the server (client `be8762d3…`, bundle `35451ddd…`, only `refs/heads/main` from `f68740f8`). A first push was refused because other sessions had pushed documentation meanwhile; rebased, pushed, bundle rebuilt.
- **Release:** no database dump. Backend checked out `03bb9ec9`, `npm ci`, health gate and content endpoint passed, frontend release `20261127-104304`. Public checks passed; the live script `index-_o-4g7GS.js` contains `0.9.0-beta.87`; `/Morkahja/api/player/changes` answers 401 without a session. API and bots online. Prune removed one frontend release, one `node_modules` copy, one bundle and the uploads; disk 12 GB used, 25 GB free.
- **Bots afterwards:** no `409 INVALID_ROOM_STATE` since the restart at 10:43; Thalyss laid its fallen avatar to rest and created a new one; Thalyss and Sylvaen ended their shifts at 10:44 and 10:46; Varrokh's shift began at 10:49 and ran without a stuck report until at least 10:52.
- **Not yet checked live:** a reward collected after the Inventory, a top message opening its menu, a resting bot answering Call for help, the dashboard's request count.

## Production release — 2026-11-26, 11:32 UTC (0.9.0-beta.86: six essence charges, Soul Link sharing and welcome gift, expansion unlock card, Alpha Player explained, D-068)

Approved by Babuni ("we have to deploy that to test it, right?"). `main` at `f68740f8`: the essence change, D-068, the beta.86 patch notes and version, plus Babuni's Admin saves of frame images 84–90.

- **Before:** backend `7a352c4f`, frontend `20261126-085718`. `morkahja-deploy status` showed no uncommitted live files.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (static data, typecheck and build, client 54, server 78). The client archive has `index.html` at its root. Uploads verified by `sha256sum -c` on the server (client `06dff904…`, bundle `82f81c2d…`, only `refs/heads/main`).
- **Release:** no database dump. Backend checked out `f68740f8`, `npm ci`, health gate and content endpoint passed, frontend release `20261126-113236`. Public checks passed; the live script `index-DS5Oaq6-.js` contains `0.9.0-beta.86`. `GET /Morkahja/api/player/soul-link/invite?inviter=<unknown>` answers 404 without a session, so the public route is reachable. API and bots online. Prune removed one old frontend release, one `node_modules` copy, one bundle and the uploads.
- **Not yet checked live:** a real phone's share menu, a gift day with Aetherion and its unlock card, a gem unlock's card on production, the Alpha Player tip.

## Production release — 2026-11-26, 08:57 UTC (0.9.0-beta.85: ready before the first step, Free slot tag, specializations by held skill types D-067, one solution size)

Approved by Babuni ("Then let's release all this"). `main` at `7a352c4f`: the specialization and equipment prompts, the starting-equipment frame and Free slot tag, one size for every solution picture, D-067, the fix for a false Free slot after a collected reward (reported by Babuni during the release preparation), the version bump, and Babuni's Admin frame images.

- **Before:** backend `3e85a44c`, frontend `20261126-062614`. `morkahja-deploy status` showed no uncommitted live files.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (static data, typecheck and build, client 54, server 78). The client archive has `index.html` at its root. Uploads verified by `sha256sum -c` on the server (client `7e5edcae…`, bundle `e2c086d2…`, only `refs/heads/main` from `3e85a44c`).
- **Release:** no database dump (since the no-backups rule). Backend checked out `7a352c4f`, `npm ci`, health gate and content endpoint passed, frontend release `20261126-085718`. Public checks passed; the live script `index-o3iEirhk.js` contains `0.9.0-beta.85`. API and bots online. Prune removed one frontend release, one `node_modules` copy, one bundle and the uploads; no backup folders exist. Disk 12 GB used, 25 GB free.
- **Not yet checked live:** the start-up specialization record for existing avatars (the deploy command shows no log), a free change earned by a new skill type in play, an item used up in play with the Free slot tag, a real phone.

## Production release — 2026-11-26, 06:26 UTC (0.9.0-beta.84: regional expansions D-063–D-066, Homecoming, six Climb conversions, eight letters)

Approved by Babuni ("I guess we can release it like that now"). `main` at `3e85a44c`: everything since beta.83 from `fc656c28` to the version bump, plus Babuni's Admin saves of solution and frame images.

- **Before:** backend `ed675740`, frontend `20261124-110948`. `morkahja-deploy status` showed no uncommitted live files, so no reset was needed. Previous staging files moved to `prev-20261126-062502`.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (static data, typecheck and build, client 52, server 78). The client archive has `index.html` at its root. Uploads verified by `sha256sum -c` on the server (client `3387aff4…`, bundle `7182c30b…`, only `refs/heads/main` from `ed675740`).
- **Release:** backup `20261126-062610` (sha256 `058fc14b1879bdf5662c5488f43fa7583b2fd0c531402d0d50921897876ea0fb`; devices 85, inventories 125, purchases 1, player achievements 363; the player and avatar counts scrolled out of the captured output). Backend checked out `3e85a44c`, `npm ci`, health gate and content endpoint passed, frontend release `20261126-062614`. Public checks passed; the live script `index-sk85ja2t.js` contains `0.9.0-beta.84`; the new banner `expansion_evergrove.webp` answers 200; the live catalog has 1007 active with `mExtensioHomelandOf: ["Verdani"]` and 1999 inactive. API and bots online. The script pruned one old bundle, one `node_modules` copy and one backup folder (kept newest 5).
- **Backup:** the release's dump `20261126-062610` is the last one made on the server; under the rule above it is downloaded to Babuni's computer and then removed.
- **Not yet checked live:** the start-up Homecoming pass (the deploy command has no log view), a homeland earned in play and its message, travel to a homeland, a real phone.

## Production release — 2026-11-24, 11:09 UTC (0.9.0-beta.83: player choices — equipment, specialization, Edit avatar, travel; soul links D-062; Main menu button; charge-back flight)

Approved by Babuni ("Then I want you to release"). `main` at `ed675740`: everything since beta.82 (D-054 to D-062 and the changes recorded in `CHANGELOG.md` between them), plus Babuni's Admin saves up to Grimnir Boltcaster (`46a051ab`).

- **Before:** backend `f553de4d`, frontend `20261121-234508`. The live `server/game/solutiondata.json` held Admin saves again; compared record by record with `main` (247 records each), none differed, so nothing was live-only. Babuni reset it with `sudo -u morkahja git -C /home/morkahja/arcanitebrothers checkout -- server/game/solutiondata.json`; `morkahja-deploy status` then showed no uncommitted files, and no new Admin commit arrived before the bundle was built. Previous staging files moved to `prev-20261124-110810`.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (static data, typecheck and build, client 52, server 76). Uploads verified by `sha256sum -c` on the server (bundle `c4f4b694…`, only `refs/heads/main`).
- **First attempt refused:** Claude Code packed `client/dist` as a folder, and the script stopped with "client.tar.gz has no index.html" before changing anything. Repacked with the files at the archive root, checksums rewritten and verified again.
- **Release:** backup `20261124-110945` (sha256 `20047fcd1e49e1d8bb31d29c329455ecc8c2ea42d7e93dc332e23f47ae855421`; players 76, avatars 117, sessions 25, devices 81, inventories 117, purchases 1, player achievements 354). Backend checked out `ed675740`, `npm ci`, health gate and content endpoint passed, frontend release `20261124-110948`. Public checks passed; the live script `index-S-h-3EEK.js` contains `0.9.0-beta.83`. API and bots online.
- **Backup:** not yet downloaded and restored.
- **Not yet checked live:** a real phone scanning the Soul Link QR code, a soul-link gift on a day both play 42 encounters, and a charge-back flight in a real round.

## Production release — 2026-11-21, 23:45 UTC (0.9.0-beta.82: essences of the avatar's own element D-053, bigger grid pictures)

Approved by Babuni ("Commit and release, please."). `main` at `f553de4d`: the grid pictures (`0ffe5814`) and D-053 with the version bump (`f553de4d`), on top of Babuni's Admin save of Ancestors Muse (`f70c1a74`).

- **Before:** backend `94a121e1`, frontend `20261121-155018`. The live `server/game/solutiondata.json` held Admin saves again; compared record by record with `main`, every record was equal (only formatting differed), so nothing was live-only. Babuni reset it with `sudo -u morkahja git -C /home/morkahja/arcanitebrothers checkout -- server/game/solutiondata.json`; no new Admin commit arrived before the bundle was built. Previous staging files moved to `prev-20261121-2344`.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (static data, typecheck and build, client 49, server 63). Uploads verified by `sha256sum -c` on the server (client `57d72f97…`, bundle `31484212…`, only `refs/heads/main`).
- **Release:** backup `20261121-234506` (sha256 `7829e6fafd3469762f30331d3127eed776f9440a942f3cda4fe39920d752d7c8`; players 75, avatars 115, sessions 24, devices 80, inventories 115, purchases 1, player achievements 347). Backend checked out `f553de4d`, health gate and content endpoint passed, frontend release `20261121-234508`. Public checks passed; the live script `index-DxkvAQk6.js` contains `0.9.0-beta.82`. API and bots online.
- **Backup:** not yet downloaded and restored.
- **Not yet checked:** a new avatar's essences, an essence loss and a 25+ roll in the live game.

## Production release — 2026-11-21, 15:50 UTC (0.9.0-beta.81: remade pictures marked in the data, items not cut off, reward tooltips, panel titles on the plate)

Approved by Babuni ("Commit, push both projects, release everything"). `main` at `94a121e1`: release commit `3d930703` plus Babuni's Admin saves up to Earthshaker Pickaxe. Babuni Admin's editor change went to GitHub as `69a5bfb` (babuni.admin; local tool, nothing to deploy).

- **Before:** backend `60f9558b`, frontend `20261121-135249`. The live `server/game/solutiondata.json` held Admin saves; compared record by record through the public content endpoint, it differed from `main` only by frameless marks `main` also had (encounters and expansions equal), so nothing was live-only. Babuni reset the file with `sudo -u morkahja git -C /home/morkahja/arcanitebrothers checkout -- server/game/solutiondata.json`. Saves kept arriving: Windwhisper Bow and Echoing Compass (16:43–16:45 local) had come in before the first reset and were added by rebuilding the bundle; Earthshaker Pickaxe (16:48) came in after it, so the first `release` refused (nothing changed) and Babuni reset the file a second time with the Admin tool paused. The bundle was rebuilt to `94a121e1` and released at once. Previous staging files moved to `prev-20261121-1541`.
- **Checks before the release:** `npm run release:check` on Nobara passed in full (static data, typecheck and build, client 49, server 56). Uploads verified by `sha256sum -c` on the server (client `f1f319ba…`, bundle `028ad54e…`, only `refs/heads/main`).
- **Release:** backup `20261121-155015` (sha256 `853037987e4fd086fb141476d240c3ba9000243964bfecb0e37d27ee69d124dc`; players 75, avatars 115, sessions 24, devices 80, inventories 115, purchases 1, player achievements 347). Backend fast-forwarded to `94a121e1`, health gate and content endpoint passed, frontend release `20261121-155018`. The live script `index-DrD2d8S6.js` contains `0.9.0-beta.81`; the live solution data equals `main` with 37 remade pictures marked. API and bots online; the bots were ready at 15:50:26 UTC.
- **Backup proven:** Babuni downloaded `20261121-155015`; its sha256 matched, and it restored into a throwaway `postgres:18` container with every row count equal to the server's (players 75, avatars 115, sessions 24, devices 80, inventories 115, purchases 1, player achievements 347; 17 tables). The 15 ignored restore errors were grants to `babuni_admin` and `babuni_admin_probe`, which exist only on the server. The container was removed.
- **Not yet checked:** the panel plate and reward tooltip seen in a live encounter.
- **Lesson:** Admin saves of solution records also dirty the live catalog, and Babuni uploads often; pause the Admin tool from the reset until the release has run, and build the bundle after the reset.

## Production release — 2026-11-21, 13:52 UTC (0.9.0-beta.80: drawn solution frames, charges on the picture, D-052)

Approved by Babuni ("I think we can commit, push, and update the live game"). `main` at `60f9558b`: a frame drawn by the UI on every solution picture, still and in flight (D-052), the charge hexagon, and Babuni's first remade pictures (already live through the admin tool's uploads).

- **Before:** backend `e0bd2837`, frontend `20261119-003801`. No uncommitted live edits on the server; today's admin saves were pictures in the upload folder. No newer commits on GitHub when releasing. Previous staging files moved to `prev-20261121-1352`.
- **Checks before the release:** `npm run release:check` on Nobara: static game data, typecheck and client build, client 49 tests; the server tests (56) passed in a separate run. Uploads verified by `sha256sum -c` on the server (client `3662e75f…`, bundle `d452cdbe…`, only `refs/heads/main`).
- **Release:** backup `20261121-135246` (sha256 `c2bbf30bef6f719fbd71bbcaa46720370637baf8d923fcfe4d6b2a8dc619150a`; players 75, avatars 115, sessions 24, devices 80, inventories 115, purchases 1, player achievements 347). Backend fast-forwarded to `60f9558b`, health gate and content endpoint passed, frontend release `20261121-135249`. Public checks passed; the live script `index-C8LdtDu1.js` contains `0.9.0-beta.80` and the frameless list. The live `skill_lockpick`, `10246_jar` and `tool_map_fae_pastures` match `main`. API and bots online; all three bots signed in again at 13:52:59 UTC.
- **Backup proven:** Babuni downloaded `20261121-135246`; its sha256 matched, and it restored into a throwaway `postgres:18` container with every row count equal to the server's (players 75, avatars 115, sessions 24, devices 80, inventories 115, purchases 1, player achievements 347; 17 tables). The restore's 15 ignored errors were all grants to the admin roles `babuni_admin` and `babuni_admin_probe`, which exist only on the server. The container was removed.
- **Not yet checked:** frames and charges seen by a player in a live encounter.

## Production release — 2026-11-19, 00:38 UTC (0.9.0-beta.79: waiting room updates, D-050)

Approved by Babuni ("yes release"). `main` at `e0bd2837`: room updates through one waiting request, the inactivity leftovers removed (D-050), bots witnessing quietly and at a player's pace.

- **Before:** backend `56df7ccc`, frontend `20261118-215636`. No uncommitted encounter edits on the server, no new commits on GitHub. Previous staging files moved to `prev-20261119-0150`.
- **Checks before the release:** `npm run release:check` passed on Nobara (client 48, server 56). Uploads verified by `sha256sum -c` on the server (client `6bc59a4b…`, bundle `b19b75d4…`, only `refs/heads/main`). The site's Nginx location for `/Morkahja/api/` sets no `proxy_read_timeout`, so its 60 s default is above the 25 s wait.
- **Release:** backup `20261119-003759` (sha256 `229bafcc18b3d41c04207f4e56a2c0a12512cf7fe3ca10360fda9f5e4e5c6e2c`). Backend fast-forwarded to `e0bd2837`, health gate and content endpoint passed, frontend release `20261119-003801`. The live script `index-CKl0A5U4.js` contains `0.9.0-beta.79` and the waiting request. API and bots online; the bots signed in at 00:38:09 UTC and Sylvaen answered Babuni's Call for help at 00:39:11.
- **Backup proven:** Babuni downloaded `20261119-003759`; its sha256 matched, and it restored into a throwaway `postgres:18` container with every row count equal to the server's (players 75, avatars 115, sessions 23, devices 80, inventories 115, purchases 1, player achievements 347; plus 22 encounter rooms). The container was removed.
- **Not yet checked:** a waiting request through the live proxy observed from a browser.

## Production release — 2026-11-18, 21:56 UTC (0.9.0-beta.78: level-up choice, avatar roll, hover flights)

Approved by Babuni ("ok release"). `main` at `56df7ccc`: the level-up reward choice (D-049, pick first, the pick rolls), the big roll on the avatar with its details in the avatar tooltip, every use hovering before it flies and its number flying into the avatar, the "Make your choice" banner, and losses and rewards waiting for the roll. Babuni's own documentation commit `0338986c` on GitHub was rebased under the local work first.

- **Before:** backend `52952f0e`, frontend `20261118-023728`. The server checkout had no uncommitted encounter edits, so no reset was needed.
- **Checks before the release:** `npm run release:check` passed on Nobara (client 48, server 55, typecheck, static game data, build). Uploads verified by `sha256sum -c` on the server (client `b39f854d…`, bundle `912aacb7…`, only `refs/heads/main`).
- **Release:** backup `20261118-215634` (sha256 `927145222e45eb855d1fd46373665c6d7873b51fff9c23c2d8b7f67696ce49f0`). Backend fast-forwarded to `56df7ccc`, health gate and content endpoint passed, frontend release `20261118-215636`. The live script `index-CV1qERzG.js` contains `0.9.0-beta.78`. API and bots online; all three bots signed in again at 21:56:44 UTC.
- **Backup proven:** Babuni downloaded `20261118-215634`; its sha256 matched, and it restored into a throwaway `postgres:18` container with every row count equal to the server's (players 74, avatars 113, sessions 23, devices 79, inventories 113, purchases 1, player achievements 340; plus 19 encounter rooms). The container was removed.
- **Not yet checked:** a bot's level-up pick in production; the new flow on a real phone.

## Production release — 2026-11-18, 02:37 UTC (room cleanup D-048; client unchanged at 0.9.0-beta.77)

Approved by Babuni ("Release it, please"). `main` at `52952f0e`: closed rooms are deleted and abandoned rooms swept (D-048), with the Admin encounter edits through 20193 and encounter 2 (Level up!).

- **Before:** backend `50c403d7`, frontend `20261118-013629`. The live encounter file differed from `origin/main` in 20179 and 20180 only: both were the older texts of the deployed commit, because Babuni saved them shortly before the 01:36 release, after its bundle was built, and that release's reset put the older text back. GitHub kept the newer texts, so nothing was lost; this release restores them. Babuni reset the file. An Admin save of encounter 2 arrived after the bundle was built, so the bundle was rebuilt to `52952f0e` before releasing. Previous staging files moved to `prev-20261118-0233`.
- **Checks before the release:** server tests (54) and typecheck, static game data and the client build passed (live script unchanged, `index-uoDAD45A.js`). The sweep was counted first on the restored backup `20261118-013627` (sha256 and row counts matched; that backup is proven; the copy was deleted).
- **Release:** backup `20261118-023726` (sha256 `39ab0b183e45f663ec9efe38b2f95a16c609e64b5d3bc1982b99963f9888e3fc`). Backend fast-forwarded to `52952f0e`, health gate and content endpoint passed, frontend release `20261118-023728`. API and bots online. The live encounter file equals `main` (sha256 begins `ba77b428`).
- **After:** the API log shows "Removed 266 abandoned room(s): 220 closed, 0 without a living avatar, 16 superseded by a newer room, 30 untouched for 30 days", matching the count. Thalyss finished 7 rounds at 02:39:33 UTC; no bot logged a stuck room by 02:42.
- **Lesson:** build the bundle after the encounter-file reset, not before, so Admin saves in between cannot be dropped.

## Production release — 2026-11-18, 01:36 UTC (stranded rooms move on; client unchanged at 0.9.0-beta.77)

Approved by Babuni ("Yeah, release it, fix it"). `main` at `50c403d7`: rooms stuck at `active_encounter` after everyone chose move on again on the next poll, on top of the Admin encounter edits 20169–20178.

- **Before:** backend `dfcc262f`, frontend `20261118-005645`. The live encounter file was dirty again and its sha256 (`a811c0d1…`) equalled `origin/main`; Babuni reset it. Previous staging files moved to `prev-20261118-0125`.
- **Checks before the release:** server tests (53), client tests (48), server typecheck, static game data and the client build passed; the build produced the live script unchanged (`index-uoDAD45A.js`). Uploads verified by `sha256sum -c`.
- **Release:** backup `20261118-013627` (sha256 `9feee86568f2dba750314bf5f23cf170b359fd7179ec1fc9a49e245850282ffc`). Backend fast-forwarded to `50c403d7`, health gate and content endpoint passed, frontend release `20261118-013629`. API and bots online.
- **After:** Thalyss logged "played 7 rounds" at 01:38:49 UTC, his first finished session since 12 November. Varrokh logged no stuck line in the five minutes after the start.
- **Previous backup proven:** `20261118-005643`, downloaded by Babuni, restored into a disposable `postgres:18` container with matching sha256 and row counts (74 players, 113 avatars, 23 sessions, 79 devices, 113 inventories, 1 purchase, 340 achievement rows); 15 restore errors, from role grants. The copy was deleted. This release's backup `20261118-013627` was not restored.

## Production release — 2026-11-18, 00:56 UTC (bot stuck rule; client unchanged at 0.9.0-beta.77)

Approved by Babuni ("Of course, release it"). `main` at `dfcc262f`: the bots' stuck-room rule, on top of the Admin encounter edits 20086–20167 that were on GitHub but not yet in the local checkout (rebased onto them before pushing).

- **Before:** backend `885f2b41`, frontend `20261117-033917`. The live `server/game/encountersdata.json` was dirty (last written 00:36 UTC) and its sha256 (`11be1669…`) equalled `origin/main` exactly, so nothing was live-only. Babuni reset it with `sudo -u morkahja git checkout`. Previous staging files moved to `prev-20261118-0053`.
- **Checks before the release:** static game data verified; client production build passed and produced the live script unchanged (`index-uoDAD45A.js`). The full test suite was not run (the change is a script outside the server's sources). Uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261118-005643` (113 avatars, 23 sessions, 79 devices, 113 inventories, 1 purchase, 340 achievement rows; sha256 `4fd8aacc56ab9e5a5b69d744955475cae91350fa9878a2612dd7e9936902ec67`). Backend fast-forwarded to `dfcc262f`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261118-005645` (same `index-uoDAD45A.js`). Public checks 200. API and bots online.
- **Backup proven later:** see the 01:36 UTC release.
- **After:** three minutes after the start both Varrokh (`active_encounter/ready_to_continue`) and Thalyss (`active_encounter/resolved+continued`) logged that they were stuck alone in their own room. The rule reported it as intended; the rooms themselves still do not move.

## Production release — 2026-11-17, 03:39 UTC (0.9.0-beta.77, land plate, slot refill, flying die, no quick repeats)

Approved by Babuni ("ship it, commit push and release to the server"). `main` at `885f2b41`: the plate names each encounter's own land (D-044), a spent slot refills from the same kind (D-045), a single die shows its roll and flies in (D-046), an encounter waits for three others before it returns (D-047), the version on the loading screen, and the weather test cycle off by default (dev server only, not in the build). The Admin encounter edits through 20085 (Bucolic Dale) went with it.

- **Before:** backend `83801ca8`, frontend `20261117-020742`. The live `server/game/encountersdata.json` matched `main` at `f0a65a65` exactly (sha256 began `82c1092f`). Babuni reset the file with `sudo -u morkahja git checkout`. An Admin edit of 20085 was committed in the meantime; the bundle was rebuilt to `885f2b41` so it went out with the release. Previous staging files moved to `prev-20261117-0335`.
- **Checks before the release:** client tests (48) and server tests (53) passed; the typecheck and production build passed; the built script contains `0.9.0-beta.77` and no test-cycle code. Uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261117-033915` (5.2 MB; 74 players, 113 avatars, 22 sessions, 79 devices, 113 inventories, 1 purchase, 340 achievement rows; sha256 `c6e6417b4b4f6fd9cf618d424184ced2c979f028957167a424c17c4496eb94cb`). Backend fast-forwarded to `885f2b41`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261117-033917` (`index-uoDAD45A.js`). From outside: the script contains `0.9.0-beta.77`; `/Morkahja/`, health and content return 200. API and bots online. The live encounter file is clean and equals `main` (sha256 begins `dfe5f068`).
- **Backup proven:** restored into a disposable `postgres:18` container with matching row counts; the only errors were grants to the `babuni_admin` roles.
- **Not done:** the repeat gap and the flying die were not watched on the live game.

## Production release — 2026-11-17, 02:07 UTC (0.9.0-beta.76, world map, weather, fades, cursors)

Approved by Babuni ("commit, push, and to the server … take them as well"). `main` at `83801ca8`: the region plate and world map with per-encounter markers (D-043, D-044), the encounter name on arrival, the weather cycle across lands with 1–4 pieces per stage and a 50% chance of wind, 0 s minimum breaks with 1 s fade-ins and 2 s fade-outs, Web Audio volume on iPhone and iPad, and Morkahja cursors. The Admin encounter edits through 20079 (Fearfeaster Gobbl) went with it.

- **Before:** backend `a25ed410`, frontend `20261116-225602`. `server/game/encountersdata.json` held the live Admin edits; its sha256 began `8ee4c002`, identical to `main`, so nothing on the server was missing from the release. Babuni reset the file with `sudo -u morkahja git checkout`, and the fast-forward put the same bytes back. Previous staging files moved to `prev-20261117-0158`.
- **Checks before the release:** client tests (48) and server tests (47) passed; the typecheck and production client build passed; the built script contains `0.9.0-beta.76`. Uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261117-020740` (5.2 MB; 74 players, 113 avatars, 22 sessions, 79 devices, 113 inventories, 1 purchase, 340 achievement rows; sha256 `9d3400ffb854fbda2bc4917df73259502f0430eddb7e2027ef17937bed60f5de`). Backend fast-forwarded to `83801ca8`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261117-020742` (`index-D2Rp-wjO.js`). From outside: the script contains `0.9.0-beta.76`, the cursor images return 200 and the stylesheet points at `/Morkahja/UI/Cursor/`; `/Morkahja/`, health and content return 200. API and bots online. The live encounter file is clean and equals `main`.
- **Backup proven:** restored into a disposable `postgres:18` container with matching row counts; the only restore errors were grants to `babuni_admin` and `babuni_admin_probe`, which the container lacks.
- **Not done:** the map, weather and fades were not played on the live game; iPhone/iPad audio is untested on a device.

## Production release — 2026-11-16, 22:56 UTC (encounter prose through 20193, client 0.9.0-beta.75 unchanged)

Approved by Babuni ("Could you bring them to the live game on the server?"). `main` at `a25ed410`: the rewritten encounter descriptions through `20193` ([revision record](ENCOUNTER_REVISION.md)), including the admin edits for `20044`–`20049` and `20052`. The commits after `a6865336` change only `server/game/encountersdata.json` and documentation, so the client build is the same `index-CKrypy23.js` as before.

- **Before:** backend `a6865336`, frontend `20261115-060951`. `server/game/encountersdata.json` was dirty (sha256 `ee57de4763904961945995fb4835f8292f070d5700129d2203d71ec1599e0dd2`, last written 20:22 UTC). Its bytes matched no commit, so I compared it by encounter id with `a6865336` and `main`: all 203 records exist in both, and every live record either equals `main` or equals `a6865336` where `main` is newer. No live-only edit existed. Babuni reset the file with `sudo -u morkahja git checkout`, because the deploy login cannot write the checkout. Previous staging files moved to `prev-20261116-2250`.
- **Checks before the release:** `gameData.test.ts` and `encounterResolver.test.ts` passed. The production client build typechecked. Uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261116-225600` (5.2 MB; 74 players, 113 avatars, 22 sessions, 79 devices, 113 inventories, 1 purchase, 340 achievement rows; sha256 `cbb87142ea6c414155cce9b45b1d1df1f53b424d1c00c58329a9b1a34e63811f`). Backend fast-forwarded to `a25ed410`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261116-225602` (`index-CKrypy23.js`). From outside: `/Morkahja/`, health and content return 200. API and bots online. The live encounter file is clean and its sha256 (`95b252a8…`) equals `main`.
- **Backup proven:** the dump was restored into a disposable `postgres:18` container; the row counts above matched exactly. The 14 restore errors were all grants to the roles `babuni_admin` and `babuni_admin_probe`, which the container does not have.
- **Not done:** the new paragraphs were not read in the live game.

## Production release — 2026-11-15, 06:09 UTC (0.9.0-beta.75, an Atranor item is spent)

Approved by Babuni ("commit all, push to main and release to the server"). `main` at `a6865336`: using a resurrection item in Atranor spends that item (D-041), and the solution stack from the encounter that just ended disappears when it flies in and is not drawn again on Atranor or a level-up. Encounter wording through Sylvan Sanctuary is included.

- **Before:** backend `2c60b1e4`, frontend `20261115-054441`. `server/game/encountersdata.json` was dirty. Its sha256 `29a60447901fce90c9c35a92182803cf443a2ded05287840fb028e38d55a539e` matched this release (Sylvan Sanctuary), so that file was checked out and the fast-forward put the same wording back.
- **Checks before the release:** client tests passed (45). The Atranor inventory test passed, including an Elixir charge that is gone after a successful return. The server typecheck passed. The production client build typechecked. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.75`.
- **Release:** backup `20261115-060949` (4.3 MB; 73 players, 110 avatars, 23 sessions, 79 devices, 110 inventories, 1 purchase, 333 achievement rows; sha256 `aa184dbbfb6f4d2c2387cb9e6dbe1cfa560900bb0e0c30d93104df700bd47988`). Backend fast-forwarded to `a6865336`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261115-060951` (`index-CKrypy23.js`). From outside: that script contains `0.9.0-beta.75`; `/Morkahja/`, health and content return 200. API and bots online. The encounter file was clean after the release. The backup was not restored into another database.

## Production release — 2026-11-15, 05:44 UTC (0.9.0-beta.74, dice, weather, a 25)

Approved by Babuni ("ok do the documentation, commit all, push to main, release to live server"). `main` at `2c60b1e4`: a die in a longer set shows its number when it arrives and flies into the encounter (D-040), those dice are cleared when Atranor or a level-up starts, a hovering die or solution has no gold glow and the stack stays upright, a finished total of 25 adds one normal item or two charges when five rewards are already granted (D-038), and the weather crossfades when the land changes (D-039). Encounter wording through Eldertree Grove is included.

- **Before:** backend `c9d6d144`, frontend `20261115-045020`. `server/game/encountersdata.json` was dirty. Its sha256 `50f2ae6c1c2753191be8dd4aaa20e7989baa5c013a7758bcd9f51f11771090ca` matched this release, so that file was checked out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261115-0543`.
- **Checks before the release:** client tests passed (45), including the die face, the upright slot and the land overlap. The 25-reward rule and the Atranor reset passed. The production client build typechecked. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.74`.
- **Release:** backup `20261115-054440` (4.2 MB; 73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `d7a3a1a5c608462bf21883af9b9450cf182f1859c43491c8599ea09633558ef3`). Backend fast-forwarded to `2c60b1e4`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261115-054441` (`index-6iFa0pcB.js`). From outside: that script contains `0.9.0-beta.74`; `/Morkahja/`, health and content return 200. API and bots online.
- **After:** the encounter file was dirty again, sha256 `5338dabc4aadfbaf3db87b4fdf09619b7bf0900a9222aab452ad1b72c5dd11b6`. The difference is newer wording for Shadowed Hollow. That wording is commit `7fe0f64e` on `main` and is not part of this release. The live file was left in place. The backup was not restored into another database.

## Production release — 2026-11-15, 04:50 UTC (0.9.0-beta.73, each die rises)

Approved by Babuni ("commit push and bring it live"). `main` at `c9d6d144`: in an encounter that needs more than one solution, one press of the dice fills one missing place, the spin finishes, and that die rises and hovers; the next press pushes it up (D-037). An encounter that needs one solution is unchanged. Encounter wording already on main, through Ashen Revenant Warlock, is included.

- **Before:** backend `1b443c8e`, frontend `20261115-041216`. `server/game/encountersdata.json` was dirty. Its sha256 `50ed838f328e8284ec0fe3387f15c6291b622c899b98f93d039bd956ebed0a98` matched this release, so that file was checked out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261115-0449`.
- **Checks before the release:** client tests passed (44), including the dice step rule, and the production build typechecked. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.73`.
- **Release:** backup `20261115-045018` (4.2 MB; 73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `edc953d172d5ef6bc8462c572ba1db0c81d867d5bea76a0260e3f83810970ca5`). Backend fast-forwarded to `c9d6d144`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261115-045020` (`index-DBbMl_0_.js`). From outside: that script contains `0.9.0-beta.73`; `/Morkahja/`, health and content return 200. API and bots online. After the release the working tree is clean.
- **Not done:** backup restore not proven; the rise was not played on the live game.

## Production release — 2026-11-15, 04:10 UTC (0.9.0-beta.72, one main)

Approved by Babuni ("I want it released, everything together"). `main` at `89afb765`: Everwinter Valley plays the weather filed as expansion 3, Aetherion plays the weather filed as expansion 4 (D-032), and the dice and a solution both last 1.73 seconds (D-036). Encounter wording through Blightwraith Huntress is included. Urcogor still has no recordings. The older branches were not merged; each is an earlier copy of work already on this line.

- **Before:** backend `dccf8797`, frontend `20261115-033716`. `server/game/encountersdata.json` was dirty. Its sha256 `40f57183e07ff08a0028b2ef65f748316f5a81afd5f0ab09fcb2f3b1b841462a` matched this release, so that file was checked out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261115-0509`.
- **Checks before the release:** client tests passed (43) on this main, including the expansion 4 layout, and the production build typechecked. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.72`.
- **Release:** backup `20261115-041012` (4.2 MB; 73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `a2c6c4de8dd5ffea8c2b33374a6bb60d210f0feeab62a30dc12fedf5e5df018f`). Backend fast-forwarded to `89afb765`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261115-041014` (`index-BmfdD2gh.js`). From outside: that script contains `0.9.0-beta.72` and the weather paths for expansions 1, 3 and 4; `/Morkahja/`, health and content return 200; a stage A file for the base game, Keldor, Everwinter and Aetherion returns 200. API and bots online. After the release the encounter file hash is unchanged and the working tree is clean.
- **Not done:** backup restore not proven; a weather cycle and the matched dice and solution animations were not played on the live game.
- **Follow-up, 04:12 UTC:** Crumblegheist Mage and Tempestwailer Wildheart landed on main while that release was going out. The server tree was clean, so main fast-forwarded from `89afb765` to `1b443c8e`. The client was unchanged. Backup `20261115-041215` (same row counts; sha256 `cd6714f787cf00d463aace2121945fae1b02c404a3b734529e5dba7996c71f02`). Frontend release `20261115-041216`, still `index-BmfdD2gh.js`. Health and content passed. The working tree is clean.

## Production release — 2026-11-15, 03:37 UTC (0.9.0-beta.68, one line)

Approved by Babuni ("release!"). `main` at `dccf8797` (PR #51): a random next encounter stays in the current region on a d20 of 1–14 (D-033), the portrait result shows the face and the modifiers (D-034), a weather bed plays under the encounter and Keldor uses the recordings filed as expansion 1 (D-032), and difficulty asks for one roll and one spin per solution (D-035). Inventory, the skillbook and lore play at nine tenths. Call for help is unchanged. Encounter wording through Stonefist Ironwill is included.

- **Before:** backend `1073bd45`, frontend `20261114-233506`. `server/game/encountersdata.json` was dirty. Its sha256 `dde9da4fa65505cdd8c5aa78173d126577ab0454fb0890df4c196e46cc1982a3` matched this release, so that file was checked out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261115-0335`.
- **Checks before the release:** client tests passed (43) on the release worktree, including the roll breakdown, and the client typecheck passed. `encounterResolver.test.ts` and `solutionSetChoice.test.ts` had passed on the same tree before the merge. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.68`.
- **Release:** backup `20261115-033714` (4.2 MB; 73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `3b5f70621facf7213b2004d068b84ffa910f5cbe64cabeec2bc4999b02216bb6`). Backend fast-forwarded to `dccf8797`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261115-033716` (`index-6jYw6G_W.js`). From outside: that script contains `0.9.0-beta.68`, `d20+7` and `Roarback`; `/Morkahja/`, health and content return 200; the level-up, dice, backpack and call-for-help sounds return 200. API and bots online. After the release the encounter file hash is unchanged and the working tree is clean.
- **Not done:** backup restore not proven; a difficulty-2 turn, the portrait tooltip and a stretch in one region were not played on the live game.

## Production release — 2026-11-14, 23:35 UTC (0.9.0-beta.63, sounds with the level-up fanfare)

Approved by Babuni ("good, release"). `main` at `1073bd45` (PR #47): every effect sits with the level-up sound, the backpack, skillbook and horn play their own sounds, and Call for help reaches up to five free adventurers, friends first (D-029, D-030, D-031). The d20 totals from `e2aaa790` stay.

- **Before:** backend `e2aaa790`, frontend `20261114-210839`. `server/game/encountersdata.json` was dirty. Its bytes matched `65b7ea94` (Hidden Market), which this release contains, so that file was checked out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261114-2334`.
- **Checks before the release:** client tests passed (37) on the release worktree; `helpRecipients.test.ts` passed; the production client build typechecked. CI `verify` passed on PR #47. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.63`, `d20+7`, `essenceFyraan` and `callforhelp`.
- **Release:** backup `20261114-233504` (4.0 MB; 73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `59945362b43d67b7f6d45891ac5627bf92e3b570c4686342bb2cf39e91af4ad5`). Backend fast-forwarded to `1073bd45`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261114-233506` (`index-8HvdfyEK.js`). From outside: that script contains `0.9.0-beta.63` and `d20+7`; `/Morkahja/`, health and content return 200; the solution, Aetheria, dice, level-up, horn and item sounds return 200. API and bots online (the bots restarted with the API). After the release the encounter file matches Hidden Market and the working tree is clean.
- **Not done:** backup restore not proven; a reward, a horn and a roll were not played on the live game.

## Production release — 2026-11-14, 21:08 UTC (0.9.0-beta.59, d20 totals)

Approved by Babuni ("commit push release", then the publish command). `main` at `e2aaa790` (PR #48): every lane is a fair d20, a primary solution adds 7, a secondary adds 5, the die adds 0, and difficulty subtracts one less than its level. The portrait shows that total, and the tooltip names it (D-027).

- **Before:** backend `83057282`, frontend `20261114-181353`. `server/game/encountersdata.json` was dirty. Its bytes matched `main`, including the Grimnir Vault and Verdani Casket wording already committed after `83057282`, so Babuni checked that file out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261114-1812b`.
- **Checks before the release:** client tests passed (37) and server tests passed (41) on local PostgreSQL; the server typecheck passed; CI `verify` passed on PR #48. Uploads verified by `sha256sum -c` on the server. The built script contains `0.9.0-beta.59` and `d20+7`.
- **Release:** backup `20261114-210837` (4.0 MB; 73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `eef3934bf9db4d359eb468643745b953aa59203299cd90d052843386a842b1e3`). Backend fast-forwarded to `e2aaa790`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261114-210839` (`index-Bwd_WBuF.js`). From outside: that script contains `0.9.0-beta.59` and `d20+7`; `/Morkahja/`, health and content return 200. API and bots online (the bots restarted with the API).
- **Not done:** backup restore not proven; a roll was not played on the live game.

## Production release — 2026-11-14, 18:13 UTC (0.9.0-beta.58, Makaya's voice)

Approved by Babuni ("I would like to ship that, so do the release for this one. Push and everything."). `main` at `83057282`: Makaya's lines for a taken reward, a lost essence, and each god's essence (PR #46, `af9d3341`), plus the Grimnir Trunk wording already committed on `main`.

- **Before:** backend `1aedfe76`, frontend `20261114-162457`. `server/game/encountersdata.json` was dirty. Its bytes matched `83057282` (Grimnir Trunk), so that file was checked out and the fast-forward put the same wording back. Previous staging files moved to `prev-20261114-1812`.
- **Checks before the release:** client tests passed (37, including the essence id map) on the release worktree; the production client build typechecked (`tsc -b && vite build`); CI `verify` passed on PR #46. Uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261114-181351` (73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `6c58ef7f62b72cc35e0db6406d29987481d323df27007095ded548eb601012ec`). Backend fast-forwarded to `83057282`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261114-181353` (`index-ZkolctZo.js`). From outside: that script contains `0.9.0-beta.58` and `essenceFyraan`; `/Morkahja/`, health and content return 200; `addItem1.mp3`, `looseEssence1.mp3` and `essenceFyraan.mp3` return 200. API and bots online (the bots restarted with the API).
- **After:** a newer edit of Grimnir Vault (encounter 20009) is on the server and was left in place. It is not in the deployed `83057282`. The same bytes are on `main` as `18d4b414`, so the server file is that commit's wording, not yet checked out there.
- **Not done:** backup restore not proven; a reward, a god's essence and an essence loss were not played on the live game.

## Production release — 2026-11-14, 16:24 UTC (0.9.0-beta.57, the item in the slot is the one used)

Approved by Babuni ("deploy it", then "the descriptions are fine, we can release"). `main` at `1aedfe76`: a solution slot shows one item, claimed by name before any alternative, using the catalog type; a tap spends that item, and another copy spends another charge of the same item (PR #45, `d11816f4`, plus the live encounter descriptions). Encounter descriptions already edited on the server were kept, including Fae Pastures and Mystic Grass.

- **Before:** backend `151a6e89`, frontend `20261113-231307`. `server/game/encountersdata.json` had those uncommitted descriptions. Babuni checked that file out so the release could proceed; the same wording is in `1aedfe76`, so the fast-forward put it back. Previous staging files moved to `prev-20261114-1607`.
- **Checks before the release:** `encounterResolver.test.ts` and `solutionConsumption.test.ts` passed; server and client typechecks passed; CI `verify` passed on PR #45. Uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261114-162455` (73 players, 109 avatars, 23 sessions, 79 devices, 109 inventories, 1 purchase, 333 achievement rows; sha256 `31637a84…`). Backend fast-forwarded to `1aedfe76`, `npm ci` (259 packages), health gate and content endpoint passed, frontend release `20261114-162457` (`index-CHf9aQfm.js`). From outside: that script contains `0.9.0-beta.57`; `/Morkahja/`, health and content return 200. API and bots online (the bots restarted with the API).
- **Not done:** backup restore not proven; not checked on screen by AI in production.

## Production release — 2026-11-13, 23:13 UTC (0.9.0-beta.56, set picks revealed one at a time)

Approved by Babuni ("release"). `main` at `151a6e89` (PR #43): each solution of a set locks and reveals its roll as it arrives (D-025), new `POST /room/set-pick`, locked picks stored on the participant and in the solo checkpoint (new optional fields in the room and checkpoint documents; no table change), roll font from the result style.

- **Before:** backend `94cee3ed`, frontend `20261113-224255`, no uncommitted files. Previous staging files moved to `prev-20261113-2312`.
- **Checks before the release:** `npm run release:check` passed on the branch (client 36/36, server 41/41); CI `verify` passed on PR #43; uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261113-231305` (73 players, 109 avatars; sha256 `09aa0b56…`). Backend fast-forwarded to `151a6e89`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-231307` (`index-DtwcCnhz.js`, contains `0.9.0-beta.56` and `/room/set-pick`). `/Morkahja/` and health return 200; an unauthenticated `POST /Morkahja/api/room/set-pick` returns 401. API and bots online.
- **Not done:** backup restore not proven (dump download not permitted in this session); not checked on screen by AI in production.

## Production release — 2026-11-13, 22:42 UTC (0.9.0-beta.55, About Us legal buttons, Scribes, lore gem, set rolls)

Approved by Babuni ("release"). `main` at `94cee3ed` (PR #41): Privacy Policy and Terms of Service in the About Us footer, Scribes rewritten (D-022), the lore gem waiting on the avatar (D-023), and per-copy hovering solutions with their own rolls (D-024). Server changes: Scribe texts and the result now carries `pickRolls`/`diceFillRoll` after commit; no schema, dependency or game-content change.

- **Before:** backend `14f7bf6d`, frontend `20261113-212735`, no uncommitted files. Previous staging files moved to `prev-20261113-2242`.
- **Checks before the release:** `npm run release:check` passed on the branch (client 36/36, server 41/41); CI `verify` passed on PR #41; uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261113-224253` (73 players, 109 avatars; sha256 `55983543…`). Backend fast-forwarded to `94cee3ed`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-224255` (`index-0Gns1ehx.js`). From outside: the public script contains `0.9.0-beta.55`, the lore gem badge, the About Us legal buttons, the hovering-copy markers and `pickRolls`; `/Morkahja/`, health and content return 200. API and bots online.
- **Not done:** backup restore not proven (dump download not permitted in this session); not checked on screen by AI in production.

## Production release — 2026-11-13, 21:27 UTC (0.9.0-beta.54, fades, menus, legal texts)

Approved by Babuni ("deploy that please"). `main` at `14f7bf6d` (PR #39): smooth fades and menus that open once their pictures are decoded (D-020), About Us changes and new contacts, and the rewritten Terms of Service and Privacy Policy with "Use Your Key" (D-021). Client-only behavior and text changes plus the version bump; no server logic, schema, dependency or game-content change.

- **Before:** backend `c6e6dd20`, frontend `20261113-175326`, no uncommitted files. Previous staging files moved to `prev-20261113-2127`.
- **Checks before the release:** `npm run release:check` passed on the branch (client 36/36, server 41/41); CI `verify` passed on PR #39; uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261113-212733` (73 players, 109 avatars, 109 inventories; sha256 `cdbdc531…`). Backend fast-forwarded to `14f7bf6d`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-212735` (`index-D_s8w1XR.js`). From outside: the public script contains `0.9.0-beta.54`, "Use Your Key", "Alexander Ludwig aka Babuni", support@babuni.dev, the menu-readiness code and the changelog deep link, and no longer the old Gmail contact; `/Morkahja/`, health and content return 200. API and bots online.
- **Not done:** backup restore not proven (dump download not permitted in this session); not checked on screen by AI in production.

## Production release — 2026-11-13, 17:53 UTC (0.9.0-beta.53, solution sets)

Requested by Babuni ("bring it online, I need to test it with the high level accounts"). `main` at `c6e6dd20` (PR #37): encounters that need several solutions are chosen one at a time (D-019). Server rules change (`encounterResolver.ts`, `/room/choice` accepts `picks`/`diceFill`), new snapshots carry per-copy rolls (`extraRolls`); no schema migration, dependency or game-content change. Encounters already open at release reuse each slot's roll for every copy.

- **Before:** backend `e12c2fec`, frontend `20261113-163751`, no uncommitted files. Previous staging files moved to `prev-20261113-1753`.
- **Checks before the release:** `npm run release:check` passed on the branch (client 36/36, server 41/41); CI `verify` passed on PR #37; uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261113-175324` (73 players, 109 avatars, 109 inventories; sha256 `51e74d1d…`). Backend fast-forwarded to `c6e6dd20`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-175326` (`index-DVB4dsGE.js`, contains `0.9.0-beta.53` and the hovering-set code). Public checks passed; bots signed in again and ready.
- **Not done:** backup restore not proven (dump download not permitted in this session); not checked on screen by AI in production; party play with sets untested.

## Production release — 2026-11-13, 16:37 UTC (0.9.0-beta.52, flight flash fix)

Approved by Babuni ("release"). `main` at `e12c2fec` (PR #35): flying icons are created hidden and shown only once their first keyframe applies, so spent solutions and rewards no longer flash in the encounter's top-left corner (`rewardFlyAnimation.ts`). Client-only behavior change plus the version bump; no dependency, schema or game-content changes.

- **Before:** backend `49fb6809`, frontend `20261113-071758`, no uncommitted files. Previous staging files moved to `prev-20261113-1637`.
- **Checks before the release:** `npm run release:check` passed on the branch (client 36/36, server 40/40); CI `verify` passed on PR #35; uploads verified by `sha256sum -c` on the server.
- **Release:** backup `20261113-163750` (73 players, 109 avatars, 109 inventories; sha256 `da409322…`). Backend fast-forwarded to `e12c2fec`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-163751` (`index-DiSwY3sN.js`). Public checks passed; the public script contains `0.9.0-beta.52` and the hidden-until-start flyer code. Bots back online.
- **Not done:** backup restore not proven (dump download not permitted in this session); not checked on screen by AI.

## Production release — 2026-11-13, 07:17 UTC (0.9.0-beta.51, Atranor items)

Approved by Babuni ("yes release"). `main` at `49fb6809` (PR #33): Atranor items no longer fill essence slots (client) and are no longer lost as lives on Hardship/Misery (server, `inventoryService.ts`). No dependency, schema or game-content changes.

- **Before:** backend `5022cde9`, frontend `20261113-063533`, no uncommitted files. Previous staging files moved to `prev-20261113-0717`.
- **Checks before the release:** `npm run release:check` passed on the branch (client 36/36, server 40/40); CI `verify` passed on PR #33.
- **Release:** backup `20261113-071757` (71 players, 104 avatars, 104 inventories; sha256 `8414a318…`). Backend fast-forwarded to `49fb6809`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-071758` (`index-CQMDGNY8.js`, contains `0.9.0-beta.51`), public checks passed. Bots back online.
- **Not done:** backup restore not proven (dump download not permitted in this session); not checked on screen by AI.

## Production release — 2026-11-13, 06:35 UTC (0.9.0-beta.50, essence slot fix)

Approved by Babuni ("yes release it"). `main` at `5022cde9` (PR #31): client fix so each essence slot keeps its own essence; server changes are the version strings only.

- **Before:** backend `ccc6cb20`, frontend `20261113-055920`, no uncommitted files. Previous staging files moved to `prev-20261113-0635`.
- **Checks before the release:** CI `verify` passed on PR #31; client tests 36/36 and `npm run typecheck` passed on the branch.
- **Release:** backup `20261113-063531` (2.9 MB; 71 players, 104 avatars, 104 inventories, 1 purchase, 327 achievement rows; sha256 `7a087d2a…`). Backend fast-forwarded to `5022cde9`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-063533` (`index-4B1KP1zr.js`, contains `0.9.0-beta.50`), public checks passed. Bots back online.
- **Not done:** backup restore not proven (dump download not permitted in this session); the fix was not checked on screen by AI in production or locally.

## Production release — 2026-11-13, 05:59 UTC (0.9.0-beta.49)

Requested by Babuni ("i wanna deploy the latest changes to the live server"). The 22 commits on `fix/mobile-centering` (beta.43 → beta.49) had not been pushed or merged. AI merged `main` into them (keeping both sides of the documentation conflicts in `DECISIONS.md` and `DEVLOG.md`), ran the release gate, and squash-merged PR #29, so `main` is now `ccc6cb20`. The server changes only the version strings; no dependency, schema or game-content changes since `e78cde2f`.

- **Before:** backend `main` at `e78cde2f`, frontend `20261111-080433`, no uncommitted files on the server. Unreleased files staged on 12 November were moved to a dated folder in the staging directory, not deleted.
- **Release gate:** `npm run release:check` on the merged tree (Nobara, local Podman PostgreSQL) exited 0: game data verified, typecheck and client build, client tests 32/32, server tests 40/40. CI `verify` passed on PR #29.
- **Uploads:** client build of `ccc6cb20` (`index-CJPwKA8p.js`) and a Git bundle of `e78cde2f..main`; checksums verified on the server.
- **Release:** backup `20261113-055919` (2.9 MB, 17 tables with data; 71 players, 102 avatars, 21 sessions, 76 devices, 102 inventories, 1 purchase, 324 achievement rows; sha256 `9d2dde3b…`). Backend fast-forwarded to `ccc6cb20`, `npm ci`, health gate and content endpoint passed, frontend release `20261113-055920`, public checks passed.
- **Bots:** Varrokh, Sylvaen and Thalyss signed in again as the same player ids.
- **Live check from outside:** website, `/Morkahja/` and the API health endpoint answered 200; the page loads `index-CJPwKA8p.js`, which contains `0.9.0-beta.49`.
- **Not done:** the backup was not downloaded and restored this time (downloading the dump was blocked by the session's permission rules), so the restore of `20261113-055919` is **unproven**. No browser play-through, real mobile browser, multiplayer or Stripe checkout in production was checked by AI.

## Production release — 2026-11-11 (PR #18 live)

Requested by Babuni ("do the next deploy and update the server and client together"). AI assistance prepared and uploaded the release and ran every step; Babuni ran only the one-time `sudo` installation of `morkahja-deploy`. Times are the server's clock (UTC).

1. **Before:** `status` showed backend `95fd5c5a` on the subpath branch, no uncommitted files, frontend release `20261110-103704`, and `/game-data/content` answering 401. The server's `server/game` matched its commit, so there were no live content edits to preserve.
2. **Uploads:** client build of `main` at `5e5481f7` (main bundle about 512 KB instead of about 948 KB) and a 48 KB Git bundle of the 16 commits after `95fd5c5a`; checksums verified on the server. The previous staging files were kept in a dated folder.
3. **`release` at 23:37 UTC on 10 November** (00:37 on 11 November in Babuni's time zone): backup `20261110-233714` (1.6 MB, 15 tables with data; 63 players, 91 avatars, 14 sessions, 70 devices, 91 inventories, 273 achievement rows). The server's `main` fast-forwarded from the June commit `77062a42` to `5e5481f7` and is now the checked-out branch; `npm ci` installed 259 packages; the health gate passed with the content endpoint answering 200. Frontend release `20261110-233715` was switched in. No dependency or `.env` changes, no Nginx changes, and the database was not reset, reseeded or restored.
4. **Backup proof:** the dump was downloaded, its SHA-256 matched, and it was restored into a disposable PostgreSQL 18 container with every row count matching. The only restore messages concerned admin roles that exist only on the server.

### Live verification — 2026-11-11 (from outside the server)

- `/`, `/Morkahja` (301 to `/Morkahja/`), `/Morkahja/`, `/Morkahja/api/health` and a menu image all answered as before.
- `/Morkahja/api/game-data/content` returned 203 encounters, 247 solutions, 4 expansions, 100 frames and 682 portraits, matching `server/game` on `main`. Nginx serves it gzip-compressed (about 104 KB instead of about 460 KB), and a repeat request with its ETag returned `304`.
- A fresh headless Chrome profile loaded the new bundle and reached the welcome screen (Start New Journey / Restore Existing Journey). Its only console messages were the expected `SESSION_INVALID` lookups of a browser with no account.
- **Not verified by AI:** a played turn on a real account, two-person multiplayer, a Stripe checkout, mobile browsers.

## Production release — 2026-11-11, 08:04 UTC (level-up fix and lore gem)

Approved by Babuni ("yes"). `main` at `e78cde2f` (PR #26); code only, no dependency or game-content changes since `a40a6c5c`.

- **Release:** backup `20261111-080431` (sha256 `f32ed36a…`); backend fast-forwarded to `e78cde2f`; `npm ci`; health gate with content endpoint passed; frontend release `20261111-080433`; public checks passed.
- **Bots:** restarted with the release; after start-up retries while the API came up, Varrokh, Sylvaen and Thalyss signed in again as the same accounts (same player ids), with no new sign-ups.
- **Backup proof:** dump downloaded, SHA-256 matched, restored into a disposable PostgreSQL 18 container with every row count matching.
- **Not verified by AI:** a real player's level-up in production after the fix.

## Production release — 2026-11-11 (standalone game screen and bot adventurers)

Requested by Babuni ("I want to merge and release this"). `main` at `a40a6c5c` (PR #24) for backend and frontend; no dependency or game-content changes since `5e5481f7`. Times are the server's clock (UTC).

1. **Deploy tool update:** Babuni installed the new `morkahja-deploy` (bot commands, `startOrRestart`) with `sudo`; installed checksum `6c569a93…`.
2. **First attempt, 07:17:** backup `20261111-071755`, then the backend step failed with `refusing to fetch into branch 'refs/heads/main' checked out`, because the server was now on `main` (the first release had started from another branch). The automatic rollback kept backend `5e5481f7` and restarted the API, so the game was unreachable for a few seconds; frontend and database were untouched, and the live site answered normally right after.
3. **Fix:** fetch into `refs/remotes/release/main`, then `git merge --ff-only`. Tested on a clone set up like the server, with `main` and with another branch checked out; the old command reproduced the failure. Babuni reinstalled the tool (checksum `eb18ed9d…`).
4. **Release, 07:19:** backup `20261111-071930` (1.6 MB, 17 tables with data; 64 players, 92 avatars, 14 sessions, 70 devices, 92 inventories, 1 purchase, 277 achievement rows); backend fast-forwarded to `a40a6c5c`; `npm ci`; health gate passed with the content endpoint; frontend release `20261111-071931` switched in; public checks passed. PM2 then showed `morkahja-api` and `morkahja-bots` online.
5. **Bots:** the first bot start met the API still starting (`ECONNREFUSED`) and crashed before signing up; PM2 restarted it and Varrokh, Sylvaen and Thalyss signed up as new players with avatars Brakru, Vaedae and Myrsyl. Stable one minute later (no further restarts).
6. **Backup proof:** dump downloaded, SHA-256 matched, restored into a disposable PostgreSQL 18 container with every row count matching.

**Not verified by AI:** a played turn by a real player on the new screen in production, phones, a real player's Call for help reaching Sylvaen or Thalyss in production.

## Production deployment — 2026-11-10

Approved by Babuni ("deploy it to the server"). AI assistance prepared, uploaded and checked every artifact; Babuni ran the two `sudo` phases of a staged script kept on the server, outside the repository, because it names server-internal paths and accounts.

1. **Backup** (`backup` phase): a custom-format `pg_dump` (1.6 MB, 14 tables with data; 62 players, 90 avatars, 13 sessions, 65 devices, 90 inventories, 267 achievement rows), plus copies of the backend `.env`, both Nginx site files and `server/game/*.json`, stored on the server. A copy of the dump was downloaded to the development machine, its SHA-256 verified, and **restored into a disposable PostgreSQL 18 container with every row count matching**.
2. **Rehearsal:** the deployed backend commit was started against that restored copy. It came up healthy and served the new authentication API. Its only schema change was the new `session_auth_challenges` table; no tables were removed and row counts were unchanged.
3. **Deploy** (`deploy` phase):
   - **Backend:** switched to commit `95fd5c5a` from a verified git bundle. The modified `package-lock.json` was stashed and the previous `node_modules` kept for rollback. Ran `npm ci`, set `CLIENT_ORIGINS=https://www.babuni.dev` and `CLIENT_URL=https://www.babuni.dev/Morkahja`, then restarted PM2 and saved its state. A health gate checked `/health` and the challenge endpoint, with automatic backend rollback on failure; it passed.
   - **Frontend:** unpacked into a new timestamped release directory outside the website root and switched in by symlink.
   - **Nginx:** installed the filled-in location template as a snippet, added one `include` line before the website's catch-all location, passed `nginx -t`, and reloaded.
4. The database was not reset, reseeded or restored.

**Rollback:** the same script's `rollback` phase restores the previous Nginx site file, removes the snippet, removes or reverts the frontend symlink, and returns the backend to its previous commit, `node_modules` and `.env`. The database is left untouched. Releases and backups are kept.

### Live verification — 2026-11-10 (from outside the server)

HTTP checks against `https://www.babuni.dev`:
- `/` returned the website (200).
- `/Morkahja` and `/Morkahja?x=1` returned 301 to the trailing-slash URL, keeping the query string. `/Morkahja/` and a deep link returned the game shell.
- `/Morkahja/api/health` and `/Morkahja/api/game-data/status` returned JSON (203 encounters, 247 solutions, 100 frames, 682 portraits). Unknown API routes returned a JSON 401, never HTML.
- The manifest was `application/manifest+json`. Icon, preview image, font and music all returned 200.
- A missing game asset returned a real 404. `/health` and `/UI/…` at the site root returned 404.
- `POST /Morkahja/api/stripe/webhook` reached Express and rejected the unsigned probe (`400 INVALID_SIGNATURE`).
- The website's `X-Content-Type-Options` and `Referrer-Policy` headers were present on game assets. `og:url` and `og:image` point beneath `/Morkahja/`.

Headless Google Chrome (fresh temporary profiles) at `https://www.babuni.dev/Morkahja/`:
- **New journey** (test player `LiveCheck`, avatar `Livewire`): registration, recovery-key download, avatar creation, the encounter screen and the Lore/Inventory overlays all worked with no broken images, console errors or requests outside `/Morkahja/`.
- Deep-link refresh kept the session. Logout cleared it.
- **Restore** in an empty profile: same `playerId`, identical player record (ignoring session/timestamp fields), avatars, inventory and achievements.
- **Gameplay:** one encounter turn was committed through the live API (`waiting_continue` → `active_encounter`, experience 0 → 2).

The `LiveCheck` test player remains in the production database.

### Gameplay hotfix — 2026-11-10

After the cutover, Babuni reported that a turn stopped after choosing a solution. Cause: since #17 the server withholds encounter rolls until a choice is committed, but the client committed only once it knew the roll, so it synced the selection and never committed. The June backend had sent rolls in advance, which hid the bug. The earlier AI-run browser tests had shown the same stall, but it was wrongly attributed to headless clicking and the turns were committed through the API instead, so the verification above did not exercise the real reveal path.

Fix `0d217fc7` commits on the reveal phase and lets the server's resolution supply the roll. It was deployed as a **frontend-only release** through the script's new `frontend` phase (Babuni ran it with `sudo`); the previous release is kept for `frontend-rollback`. Live verification with **real UI clicks** on the `LiveCheck` player: a solution turn and a dice turn each committed, showed the roll, unlocked Continue and advanced (XP 2 → 4, then a level-up to 2), and the resulting level-up **system event** committed and returned to a normal encounter. No exceptions, and no requests outside `/Morkahja/`. Two-person multiplayer remains untested.

**Babuni-reported (2026-11-10):** restoring their own **pre-migration** account with its recovery key at `https://www.babuni.dev/Morkahja/` worked. This is a manual check; no individual field comparison was supplied. **Stripe:** the dashboard endpoint was changed to `https://www.babuni.dev/Morkahja/api/stripe/webhook` with `checkout.session.completed` and `checkout.session.async_payment_succeeded`, keeping the existing signing secret.

**Still not verified live:** a real Stripe checkout return and signed webhook delivery at the new URL (no purchase has occurred yet); PWA installation; two-person multiplayer; real mobile browsers; Nginx/PM2 log review (the deploy account cannot read them).

## Player identity and recovery

The origin changes from the former domain to `https://www.babuni.dev`. Browser storage is per origin, so the old session, device key and **identity key** in the former domain's `localStorage` do not carry over. No redirect or storage hand-off from the former domain is possible.

Existing players can return only by using **Use Your Key** (called "Restore Existing Journey" until 0.9.0-beta.54) with their downloaded Morkahja recovery-key file (`Morkahja_<name>.key`). The server matches the key's identity public key to the existing player record and issues a new device/session. This requires the **same production database**.

- Do not promise recovery to players without a key file. There is no other recovery mechanism in the code. Handle such cases individually, and never silently create a replacement player.
- An installed PWA from the former domain will not move. Players need to install again from `https://www.babuni.dev/Morkahja/`.
- Locally verified (below): restoring in an empty browser profile returned the same `playerId` and identical player, avatar, inventory and achievement data. **Not yet verified:** restoration of a real pre-migration production account at the live URL.

## Same-origin security assessment

Serving the game at `https://www.babuni.dev/Morkahja/` puts it in the **same browser origin** as every other page on `www.babuni.dev`. The URL is kept as requested. The assessment of 2026-11-10 covered these areas; the details are kept in private operating notes:

- **Browser storage.** Website and game share browser storage, so website pages should load no third-party or untrusted scripts. An origin-wide Content-Security-Policy was recommended.
- **Service workers.** Morkahja registers none. A website service worker registered with scope `/` would intercept `/Morkahja/` and `/Morkahja/api/` requests; avoid it, or scope it away from `/Morkahja/`.
- **Cookies.** Morkahja authenticates with `Authorization: Bearer`, not cookies. Website cookies on `www.babuni.dev` (and any set for the parent `babuni.dev` domain) will still be sent with `/Morkahja/api/` requests; they are not used by the API.
- **Framing and transport.** Additional response headers for the whole server block were recommended, keeping the header-inheritance warning above in mind.
- **Admin API.** Administrative routes require the existing admin authentication. An additional restriction at the web server was recommended.
- **Stronger isolation** would require a separate origin such as a subdomain. That is an architecture change and was not made.

## Verification

### Local automated checks — 2026-11-10, Nobara, branch `feat/babuni-dev-subpath`

Run against a disposable `postgres:16` Podman container on `127.0.0.1:55432`. The developer's `morkahja-db` container was not touched.

- `NODE_OPTIONS=--throw-deprecation npm run release:check` — **passed (exit 0)**: static-data sync, shared/server typecheck, client `tsc -b && vite build`, 6 client test files and 37 server tests (all 33 previous files plus 4 new trust-proxy tests). No deprecation warnings.
- `npm run test:encounter` / `npm run test:lifecycle` **no longer exist**. PR #17 replaced them with the single `npm test`, which includes `encounterResolver`, `roomService`, `soloRoomCheckpointService` and the other encounter/room suites above.
- After merging `main` (#8) into the branch, one full-suite run failed `systemEventInventory.test.ts:255` (expected 6 essence uses, got 10). The test passed three times in isolation on the branch and twice on `main`, and two further full-suite runs on the branch passed 37/37. It is recorded as an intermittent gameplay test unrelated to the path changes; its cause was not investigated.
- ESLint on the client reports 110 problems, all identical on `main` (no new findings from this branch).
- Build inspection: `dist/index.html`, CSS and manifest reference only `/Morkahja/…` or relative URLs. The only raw `/UI/` literal in the JS bundle is the shared dice root, which is wrapped at every client call site.

### Local integration environment — 2026-11-10

Nginx `1.27-alpine` (Podman, host network) with a stand-in website at `/`, the production build at `/Morkahja/` via the template above, and `/Morkahja/api/` proxied to the branch backend on `127.0.0.1:3000` (test database). `nginx -t` passed. Results:

- `/` and an existing website file → 200 from the stand-in site. `/health` and `/UI/…` at the root → 404: the game is not exposed at the root.
- `/Morkahja` and `/Morkahja?x=1` → 301 to `/Morkahja/` (query preserved). `/Morkahja/` and `/Morkahja/some/deep/link` → game shell.
- `/Morkahja/api/health` → `200 application/json {"status":"ok",…}`. Unknown API paths → Express JSON 401, not HTML. `POST /Morkahja/api/stripe/webhook` reaches Express (`503 WEBHOOK_NOT_CONFIGURED`, expected without a local secret).
- Missing `/Morkahja/UI/…` and `/Morkahja/assets/…` → real 404. Music is served with byte ranges (206). The manifest is `application/manifest+json`.
- Per-client rate limiting through Nginx: 26 rapid challenge requests from one forwarded address → the 26th got 429; a second address was unaffected.

Headless Google Chrome (DevTools protocol, temporary profiles) at `http://127.0.0.1:8088/Morkahja/`:

- **New journey:** challenge + bootstrap through `/Morkahja/api/`, recovery key downloaded, dashboard, avatar creation and the encounter screen rendered. Screenshots show encounter art, portraits, frames, dice, solution icons, UI chrome and the custom font. No broken `<img>` elements on any screen checked, including Lore/Inventory/Skillbook overlays. **No request escaped `/Morkahja/`.** No console errors beyond the expected pre-login `SESSION_INVALID` probes.
- **Deep link refresh** inside the app kept the session.
- **Logout** (Settings → End Session) cleared the session and returned to the gateway.
- **Recovery-key restore** in a fresh, empty profile: same `playerId`, identical player record (ignoring session/timestamp fields), avatars, inventories and achievements, new session ID.
- **Gameplay after restore:** room create, selection, polling, then `POST /room/choice` and `/room/continue` through the proxy. The room advanced (`waiting_continue` → `active_encounter`) and avatar experience went 0 → 2 in the database. The choice/continue calls were issued from page JavaScript because synthetic clicks did not commit the turn. That was not a test artifact but the real stall fixed in `0d217fc7`; see *Gameplay hotfix*.

### Not verified locally

- Production items: covered later in *Live verification*, which also lists what remains unverified.
- Restoration of a real pre-migration account at the live URL.
- Multiplayer with two real players; PWA install prompt and standalone launch; music playback audibility; real mobile browsers.

## Follow-ups after cutover

1. **Stripe:** endpoint updated (done). Confirm the first real checkout return and a successful delivery in the destination's event log.
2. **Repository:** merge `feat/babuni-dev-subpath` into `main`, then return the server checkout to `main` (it currently runs a local branch fetched from a bundle) and drop the stashed `package-lock.json` change once it is confirmed obsolete. *Merged as #19 and the server returned to `main` on 2026-11-11. Still open: the old stash and the `node_modules` backup folders on the server, kept for rollback.*
3. **Optional:** delete the `LiveCheck` test player; review the same-origin security recommendations; retire the former domain's Nginx site.

## Verification checklist (reuse for later releases)

```sh
curl -sI https://www.babuni.dev/ | head -1                     # website, 200
curl -sI https://www.babuni.dev/Morkahja | grep -i ^location   # -> /Morkahja/
curl -s  https://www.babuni.dev/Morkahja/api/health            # {"status":"ok",...}
curl -s  https://www.babuni.dev/Morkahja/api/no-such-route     # JSON error, not HTML
curl -sI https://www.babuni.dev/Morkahja/UI/01_1_SignIn/menuBG.webp | head -1   # 200 image/webp
curl -sI https://www.babuni.dev/Morkahja/manifest.webmanifest | grep -i content-type
```

Also confirm `http://www.babuni.dev/Morkahja/` redirects to HTTPS (Web Crypto, which recovery keys need, only works in a secure context). Then, in a fresh browser profile: new journey, avatar creation, one encounter, refresh on a deep link, logout, restore with a **pre-migration** recovery key and compare avatars/inventory/achievements/entitlements with the backup. Check PWA install and launch scope, Stripe test checkout and webhook (if enabled), the browser console, and Nginx/PM2 logs.
