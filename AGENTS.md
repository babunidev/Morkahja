# Morkahja — contributor and AI rules

## Encounter content production

For Ethera's Vale, follow the [approved individual-item rule](docs/CONTENT_COMPLETION_PLAN.md#2026-12-08--one-individual-item-per-encounter-approved) and the shared [production ledger](docs/CONTENT_PRODUCTION_LEDGER.md). Each new geographic encounter must be designed with one new named primary item; reuse existing skills, not existing named primary items. Preserve ordinary category-based matching and existing approved content pending individual review.

**Human creative:** Babuni

Respect original game design, existing player data and the source-backed development journal. Distinguish author's creative direction from AI-generated prototypes and implementations. Document changes in README, CHANGELOG and docs/DEVLOG with evidence; keep dated original DEVLOG intact. Do not claim tests without execution, do not place credentials in Git, and never erase contributor credits such as the named composer.

## Repository-local documentation standard

Follow [the documentation standard](docs/DOCUMENTATION.md) for first-person author voice throughout project documentation, factual changelogs, and naming the AI tool and verified model for each contribution. These rules travel with this repository and do not depend on the babuni.dev ChatGPT Project. Preserve all project-specific technical, creative, canon, safety, licensing, and historical rules in this file; follow the linked standard for public first-person narrative, human–AI attribution, concise development journals, decision records, and evidence-based verification. **Babuni** is the human creative; **babuni.dev** is the website/portfolio, not the person. Preserve third-party credits and historical legal notices. References above to a dated “documentation-only audit” describe that past task, not a permanent ban on later authorized implementation.

## Ongoing development-record workflow (4 November 2026)

Every meaningful implementation, bug fix, security change, or **explicitly approved** design decision must be documented in the same branch/PR when practical. Documentation is part of the work, not an optional later cleanup.

1. Read this file and `docs/DOCUMENTATION.md` first. `docs/DEVLOG.md` is the only development log. Preserve its final section, the original May–June 2026 log (formerly the root `docs/DEVLOG.md`), verbatim; add contemporary, source-backed human-facing entries above it.
2. Update `CHANGELOG.md` for actual committed behavior, `docs/ROADMAP.md` for progress/deferred tasks, `docs/DECISIONS.md` for confirmed human decisions, and `docs/ARCHITECTURE.md` for meaningful technical boundaries. Update `README.md` when readers need to discover the status or instructions.
3. For each substantive change, record date, scope, branch/PR or commit, affected subsystem, human direction versus AI implementation, verification commands and environments, known failures, limitations, and merge/deployment status. A passing isolated test does not imply that the complete release gate passed or that production was updated.
4. Do not convert an observed behavior into a guarantee, assume a discussion approved a feature, or silently mark unmerged work as released. Never publish credentials, recovery keys, player data, or private conversations.
5. Concurrent writes to player/avatar JSONB documents require extra care: an atomic `setPlayer`/`setAvatar` top-level JSONB merge does **not** make read–modify–write calculations on nested objects safe. For currency, rewards, counters, sessions, and inventory use appropriate row locking/transactions and concurrency regression tests.
6. On Nobara/Linux, provide a safe **update → run → test** workflow with project paths and PostgreSQL/Podman prerequisites. The developer's main working tree can have unpublished commits and uncommitted changes. Do not reset, clean, force-pull, or change their main checkout without explicit authorization; prefer separate Git worktrees for review.

## Commits and log entries (Babuni, 4 December 2026, D-083, revised by D-086)

- **Commit small and often.** Several sessions (dev, intern, the admin tool) share the one checkout on `main`. Commit and push each finished step, with only your own files (`git add <paths>`, never `-A`), so others see it and GitHub keeps it safe. A commit is not a release.
- **`CHANGELOG.md` is written at every step, by whoever makes the change, in the same commit.** Each change gets a bullet under the "Unreleased" entry at the top (create it if missing). At a release that entry becomes the release entry. So no change is ever undocumented, even if work stops mid-day.
- **Capture Babuni's input at every step (D-086):** besides the changelog bullet, append one or two raw lines to `docs/INBOX.md` under today's date (`## YYYY-MM-DD`): what Babuni asked for and why, corrections, rejected options, ideas for later, close to Babuni's own words. Tag each line `[devlog]`, `[decision]`, `[roadmap]`, `[design]` or `[architecture]`. Appending needs no reading of the other documents. The inbox is local only (in `.gitignore`, never committed), because the repository is public; the privacy rules apply when notes are written into the public documents. Cloud sessions can't see it: they write directly into the documents or hand their notes to a local session.
- **`docs/DEVLOG.md` is written once per day or feature**, in Babuni's voice, not per fix: by the session that ends the work block (normally the manager), **from the inbox notes**, the day's commits and the changelog bullets. Decisions from the inbox go into `docs/DECISIONS.md`, plans into `docs/ROADMAP.md`. Then delete the processed notes; an empty inbox means everything is documented.
- **Start-of-session check:** a global Claude Code hook (`~/.claude/hooks/doc-inbox-check.sh`) reports inbox notes from earlier days and a recent commit day without a DEVLOG entry. If it reports something, offer to process it before other work. An entry written only from commits is a retrospective reconstruction and says so.
- `docs/DECISIONS.md` (each decision Babuni makes) and `docs/ROADMAP.md` stay as before. The evidence rules (what was verified, where) apply to every entry.

## Tests and screenshots (Babuni, 4 December 2026, D-084)

- **While working:** run only the tests for what you changed (the relevant `*.test.ts` files with `npx tsx --test <files>`), plus the quick type check (`npx tsc -b` in `client`; `npm run typecheck --prefix server` when server code changed). Don't run the full suite after every small fix.
- **Before a release:** run the full `npm run release:check` once, on the batch that goes live. It's the release gate and stays mandatory.
- **Screenshots** only for layout changes where size or placement is the point, or when Babuni asks. Babuni play-tests everything personally.
- Report which tests you ran; don't call a narrow run a full check.

## Human–AI collaboration record

`docs/AI_COLLABORATION.md` is the short record of how Babuni works with AI and who did what, with the same text in all of Babuni's repositories. Do not add dated entries, session notes or per-change attribution to it. Record each contribution in `docs/DEVLOG.md` (what Babuni asked for and what the AI did, naming the tool and model) and in `CHANGELOG.md`. Change `docs/AI_COLLABORATION.md` only to add a row to its "Who did what" table when a new AI tool or model starts contributing to this project, or when Babuni revises the shared text.

## Repository layout

The repository root holds only `README.md`, `AGENTS.md`, `LICENSE` and `CHANGELOG.md` (plus any additional license files). All other documentation lives in `docs/`; put new documents there.
