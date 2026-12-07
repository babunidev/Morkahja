import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import '../../db/loadDatabaseConfig.js';

// A schema of its own: sealing the achievement must not touch the local game.
const schema = `alpha_player_test_${process.pid}`;
process.env.PGOPTIONS = `-c search_path=${schema}`;
const { pool, getPlayer, setPlayer } = await import('../../db/postgresDocumentStore.js');
await pool.query(`CREATE SCHEMA ${schema}`);

try {
  await getPlayer('schema-check');
  const { addAlphaPlayerProgress } = await import('./alphaPlayerProgress.js');
  const { applyAlphaPlayerPoints, withPlayerAchievements } = await import('./achievementAwards.js');
  const { loadAchievementProgress, reconcileAchievementProgress, saveAchievementProgress } = await import('./achievementPersistence.js');
  const { isAlphaPlayerGloballyLocked, loadAlphaPlayerGlobalState } = await import('./alphaPlayerGlobalLock.js');
  const { awardSpiritguidePoint } = await import('./spiritguideProgress.js');
  const { spiritguideRankFromProgress } = await import('./spiritguideAchievement.js');
  const { contributorRankFromProgress } = await import('./contributorAchievement.js');
  const { handleGameEvent } = await import('./achievementEngine.js');
  const { resolveDailyRewardRanks } = await import('./dailyRewardService.js');
  const { loadAchievementTitleSourcesForPlayer } = await import('./achievementTitleSources.js');
  const { getAchievementsSnapshotReadOnly } = await import('../../services/achievementService.js');

  const alpha = async (id: string) => loadAchievementProgress(id, 'alpha_player');
  const points = async (id: string): Promise<number> => (await alpha(id))?.progress ?? 0;
  const store = (playerId: string, achievementId: string, progress: number, rank: number): Promise<void> => (
    saveAchievementProgress({ playerId, achievementId, progress, rank, updatedAt: 1, unlockedAt: rank > 0 ? 1 : undefined })
  );
  const donate = (playerId: string, amount: number): Promise<void> => handleGameEvent({
    eventId: `donate-${playerId}-${amount}`, timestamp: 1, playerId, type: 'gems_donated', visibility: 'private', importance: 'low', payload: { amount },
  } as never);
  const script = (mode: string): string => execFileSync('npx', ['tsx', 'scripts/alpha-player-records.ts', mode], {
    cwd: fileURLToPath(new URL('../../..', import.meta.url)), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Parallel events on a database without a global row: no point is lost.
  await Promise.all(Array.from({ length: 12 }, () => addAlphaPlayerProgress('parallel', 1)));
  assert.equal(await points('parallel'), 12);

  // One point per rank, several ranks at once, never twice for the same rank.
  let threshold = 1;
  while (contributorRankFromProgress(threshold) < 3) threshold += 1;
  await donate('donor', threshold);
  assert.equal(await points('donor'), 3, 'three ranks at once');
  await store('donor', 'contributor', 0, 0);
  await donate('donor', threshold);
  assert.equal(await points('donor'), 3, 'ranks earned again do not count again');
  assert.equal((await loadAchievementProgress('donor', 'contributor'))?.rank, 3);

  // Parallel awards in one chain lose no progress, and each rank counts once.
  await Promise.all(Array.from({ length: 10 }, () => awardSpiritguidePoint('guide')));
  assert.equal((await loadAchievementProgress('guide', 'spiritguide'))?.progress, 10);
  assert.equal(await points('guide'), spiritguideRankFromProgress(10));

  // Alpha Player's own ranks give no points.
  await addAlphaPlayerProgress('self', 80);
  assert.deepEqual([(await alpha('self'))?.progress, (await alpha('self'))?.rank], [80, 3]);

  // An old record: 160 points without a place. Points alone do not make Legendborn.
  await store('old', 'alpha_player', 170, 3);
  assert.equal((await reconcileAchievementProgress((await alpha('old'))!)).rank, 3);
  assert.equal((await resolveDailyRewardRanks('old')).alphaPlayer, 3);
  assert.equal((await loadAchievementTitleSourcesForPlayer('old')).find((entry) => entry.achievementId === 'alpha_player')?.rank, 3);
  assert.equal((await getAchievementsSnapshotReadOnly('old')).find((entry) => entry.achievementId === 'alpha_player')?.rank, 3);

  // Report, correction and credit; the last two repeated.
  for (const id of ['old', 'early', 'trail', 'donor']) {
    await setPlayer(id, { playerName: id === 'old' ? 'Old Record' : id });
  }
  await store('removed', 'alpha_player', 200, 3);
  let blessed = 1;
  const { blessedRankFromProgress } = await import('./blessedAchievement.js');
  while (blessedRankFromProgress(blessed) < 2) blessed += 1;
  await store('early', 'alpha_player', 19, 0);
  await store('early', 'blessed', blessed, 2);
  // 900 encounters: rank 4 under the old Adventurer thresholds, rank 3 today.
  await store('trail', 'adventurer', 900, 4);
  const before = await pool.query('SELECT * FROM player_achievements ORDER BY player_id, achievement_id');
  assert.match(script('report'), /Old Record/);
  assert.deepEqual((await pool.query('SELECT * FROM player_achievements ORDER BY player_id, achievement_id')).rows, before.rows);
  for (let run = 0; run < 2; run += 1) {
    script('correct');
    assert.deepEqual([(await alpha('old'))?.rank, (await loadAlphaPlayerGlobalState()).rank4Count], [4, 1]);
  }
  for (let run = 0; run < 2; run += 1) {
    script('credit');
    assert.deepEqual([(await alpha('early'))?.progress, (await alpha('early'))?.rank], [21, 1]);
    const announced = await pool.query("SELECT 1 FROM game_events WHERE player_id = 'early' AND type = 'achievement_unlocked'");
    assert.equal(announced.rowCount, 1, 'the rank-up is announced once');
    assert.equal((await alpha('removed'))?.rank, 3, 'a removed account gets no place');
    assert.equal(await points('trail'), 3);
    assert.equal(await points('donor'), 3, 'a rank earned before the credit counts once');
  }

  // A failed transaction takes no place.
  await assert.rejects(withPlayerAchievements('broken', async (client) => {
    assert.equal(await applyAlphaPlayerPoints(client, 'broken', 160, 1), 4);
    throw new Error('interrupted');
  }), /interrupted/);
  assert.equal(await alpha('broken'), null);
  assert.equal((await loadAlphaPlayerGlobalState()).rank4Count, 1);

  // One account, one place, even with parallel events.
  await Promise.all([1, 2, 3].map(() => addAlphaPlayerProgress('twice', 160)));
  assert.equal((await loadAlphaPlayerGlobalState()).rank4Count, 2);

  // Places 3 to 99, then five accounts race for the last one.
  for (let index = 3; index < 100; index += 1) {
    await addAlphaPlayerProgress(`legend-${index}`, 160);
  }
  assert.equal(isAlphaPlayerGloballyLocked(await loadAlphaPlayerGlobalState()), false);
  await addAlphaPlayerProgress('walker', 137);
  await addAlphaPlayerProgress('newcomer', 5);
  const racers = ['a', 'b', 'c', 'd', 'e'].map((name) => `racer-${name}`);
  await Promise.all(racers.map((id) => addAlphaPlayerProgress(id, 160)));
  const legendborn = await pool.query("SELECT count(*)::int AS count FROM player_achievements WHERE achievement_id = 'alpha_player' AND rank = 4");
  assert.equal(legendborn.rows[0].count, 100);
  const state = await loadAlphaPlayerGlobalState();
  assert.equal(state.rank4Count, 100);
  assert.notEqual(state.lockedAt, undefined);

  // Sealed: no more points, other chains go on, the earned rank is complete.
  await addAlphaPlayerProgress('walker', 50);
  await donate('walker', threshold);
  assert.equal(await points('walker'), 137);
  assert.equal((await loadAchievementProgress('walker', 'contributor'))?.rank, 3);
  const walker = (await getAchievementsSnapshotReadOnly('walker')).find((entry) => entry.achievementId === 'alpha_player');
  assert.deepEqual(
    [walker?.rank, walker?.title, walker?.bandEnd, walker?.progressInBand, walker?.ranks.length],
    [3, 'Worldwalker', null, 1, 3],
  );
  assert.equal((await resolveDailyRewardRanks('walker')).alphaPlayer, 3);
  assert.equal((await getAchievementsSnapshotReadOnly('newcomer')).some((entry) => entry.achievementId === 'alpha_player'), false);

  // A removed account does not open the achievement again.
  await pool.query("DELETE FROM player_achievements WHERE player_id = 'legend-50'");
  await addAlphaPlayerProgress('late', 160);
  assert.equal(await alpha('late'), null);
} finally {
  await pool.query(`DROP SCHEMA ${schema} CASCADE`);
  await pool.end();
}
console.log('alphaPlayerAwards.test.ts passed');
