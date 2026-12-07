/**
 * Alpha Player records (D-090). Run by hand from `server`, never at server start:
 *
 *   npx tsx scripts/alpha-player-records.ts            report only, changes nothing
 *   npx tsx scripts/alpha-player-records.ts correct    gives accounts with 160 points their missing Legendborn place
 *   npx tsx scripts/alpha-player-records.ts credit     adds one point per rank already earned elsewhere
 *
 * `correct` and `credit` can be repeated: what was done is not done again.
 * `credit` starts with the accounts that have the most points, uses today's
 * thresholds, and stops giving points once the achievement is sealed.
 * Its rank-ups are announced in the Scribes as usual. The report names accounts: keep it private.
 */
import '../src/db/loadDatabaseConfig.js';
import type { AchievementProgress } from '../src/domain/achievements/achievementProgress.js';

const mode = process.argv[2] ?? 'report';
if (!['report', 'correct', 'credit'].includes(mode)) {
  console.error('Use: report, correct or credit');
  process.exit(1);
}

const { pool } = await import('../src/db/postgresDocumentStore.js');
const { currentAchievementRank } = await import('../src/domain/achievements/achievementPersistence.js');
const {
  ALPHA_PLAYER_ACHIEVEMENT_ID: ALPHA,
  ALPHA_PLAYER_RANK4_SLOT_CAP: CAP,
  alphaPlayerRankFromProgress,
} = await import('../src/domain/achievements/alphaPlayerAchievement.js');
const { announceAlphaPlayerRank, applyAlphaPlayerPoints, creditAchievementRanks, withPlayerAchievements } = await import('../src/domain/achievements/achievementAwards.js');

interface Account {
  id: string;
  name: string;
  bot: boolean;
  /** Leftover rows of a removed account are listed but never given anything. */
  exists: boolean;
  points: number;
  storedRank: number;
  rank: number;
  since: number;
  /** Ranks in other achievements under today's thresholds, and how many of them are not counted yet. */
  ranks: Array<{ achievementId: string; rank: number }>;
  credit: number;
}

async function readAccounts(): Promise<{ accounts: Account[]; places: number; storedCount: number | null; sealed: boolean }> {
  // Read-only, so the report cannot change anything, not even create a table.
  const client = await pool.connect();
  try {
    await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const tables = await client.query<{ state: string | null; credits: string | null }>(
      "SELECT to_regclass('achievement_global_state')::text AS state, to_regclass('alpha_player_rank_credits')::text AS credits",
    );
    const state = tables.rows[0]?.state
      ? (await client.query<{ rank4_count: number; locked_at: string | null }>(
        'SELECT rank4_count, locked_at FROM achievement_global_state WHERE achievement_id = $1', [ALPHA],
      )).rows[0]
      : undefined;
    const credited = new Set(tables.rows[0]?.credits
      ? (await client.query<{ key: string }>(
        "SELECT player_id || '/' || achievement_id || '/' || rank AS key FROM alpha_player_rank_credits",
      )).rows.map((row) => row.key)
      : []);
    const rows = await client.query<{
      player_id: string; name: string | null; bot: boolean | null; exists: boolean; achievement_id: string;
      rank: number; progress: number; unlocked_at: string | null; updated_at: string;
    }>(
      `SELECT a.*, p.data->>'playerName' AS name, p.data ? 'bot' AS bot, p.id IS NOT NULL AS exists
       FROM player_achievements a LEFT JOIN players p ON p.id = a.player_id`,
    );
    await client.query('COMMIT');

    const accounts = new Map<string, Account>();
    for (const row of rows.rows) {
      const account = accounts.get(row.player_id) ?? {
        id: row.player_id, name: row.name ?? '(no account)', bot: row.bot === true, exists: row.exists, points: 0, storedRank: 0, rank: 0, since: 0, ranks: [], credit: 0,
      };
      accounts.set(row.player_id, account);
      const record: AchievementProgress = {
        playerId: row.player_id, achievementId: row.achievement_id, rank: row.rank, progress: row.progress, updatedAt: Number(row.updated_at),
      };
      const rank = currentAchievementRank(record);
      if (row.achievement_id === ALPHA) {
        Object.assign(account, { points: row.progress, storedRank: row.rank, rank, since: Number(row.updated_at) });
        continue;
      }
      account.ranks.push({ achievementId: row.achievement_id, rank });
      for (let step = 1; step <= rank; step += 1) {
        account.credit += credited.has(`${row.player_id}/${row.achievement_id}/${step}`) ? 0 : 1;
      }
    }
    const sorted = [...accounts.values()].sort((a, b) => b.points - a.points || a.since - b.since || a.id.localeCompare(b.id));
    const places = Math.max(state?.rank4_count ?? 0, sorted.filter((account) => account.storedRank >= 4).length);
    return { accounts: sorted, places, storedCount: state?.rank4_count ?? null, sealed: Boolean(state?.locked_at) || places >= CAP };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

const { accounts, places, storedCount, sealed } = await readAccounts();
const withoutPlace = accounts.filter((account) => account.exists && account.storedRank < 4 && alphaPlayerRankFromProgress(account.points) === 4);

if (mode === 'report') {
  const legendborn = accounts.filter((account) => account.storedRank >= 4);
  console.log(`Legendborn places: ${places} of ${CAP} taken${sealed ? ', SEALED' : ''}.`);
  console.log(`Stored global count: ${storedCount ?? 'no row'}; accounts stored as Legendborn: ${legendborn.length}.`);
  if (storedCount !== null && storedCount > legendborn.length) {
    console.log('CHECK: more places counted than accounts stored as Legendborn.');
  }
  const list = (title: string, entries: Account[]): void => {
    console.log(`\n${title}: ${entries.length}`);
    if (entries.length > 0) {
      console.table(entries.map((account) => ({
        account: account.name, bot: account.bot, id: account.id, points: account.points, storedRank: account.storedRank, rank: account.rank,
      })));
    }
  };
  list('Accounts with 160 points or more', accounts.filter((account) => account.points >= 160));
  list('160 points but no place (`correct` gives them one)', withoutPlace);
  list('Legendborn with fewer than 160 points (kept, please check)', legendborn.filter((account) => account.points < 160));
  list('Removed accounts with 160 points or more', accounts.filter((account) => !account.exists && account.points >= 160));

  const due = accounts.filter((account) => account.exists && account.credit > 0);
  console.log(`\nCredit for ranks already earned: ${due.reduce((sum, account) => sum + account.credit, 0)} points for ${due.length} accounts.`);
  console.table(due.map((account) => {
    const points = account.points + account.credit;
    return {
      account: account.name, bot: account.bot, points: account.points, credit: account.credit, after: points,
      rank: account.rank, rankAfter: Math.max(account.rank, alphaPlayerRankFromProgress(points)),
    };
  }));
  console.log('rankAfter assumes free places.');
} else if (mode === 'correct') {
  if (sealed || withoutPlace.length > CAP - places) {
    console.error(`${withoutPlace.length} accounts need a place and ${sealed ? 0 : CAP - places} are free. Nothing changed; this needs Babuni's decision.`);
    process.exitCode = 1;
  } else {
    for (const account of withoutPlace) {
      const rank = await withPlayerAchievements(account.id, (client) => applyAlphaPlayerPoints(client, account.id, 0, Date.now()));
      console.log(`${account.id}: ${rank === 4 ? 'Legendborn' : 'unchanged'}`);
    }
    console.log(`Done: ${withoutPlace.length} accounts.`);
  }
} else if (sealed) {
  console.error('The achievement is sealed. Nothing changed.');
  process.exitCode = 1;
} else {
  let points = 0;
  for (const account of accounts.filter((entry) => entry.exists && entry.credit > 0)) {
    const result = await withPlayerAchievements(account.id, async (client) => {
      const now = Date.now();
      let added = 0;
      for (const { achievementId, rank } of account.ranks) {
        added += await creditAchievementRanks(client, account.id, achievementId, 1, rank, now);
      }
      return { added, rank: added > 0 ? await applyAlphaPlayerPoints(client, account.id, added, now) : null };
    });
    points += result.added;
    await announceAlphaPlayerRank(account.id, result.rank);
    console.log(`${account.id}: +${result.added}${result.rank ? `, now rank ${result.rank}` : ''}`);
  }
  console.log(`Done: ${points} points.`);
}

await pool.end();
