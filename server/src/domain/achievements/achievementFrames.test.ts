import assert from 'node:assert/strict';
import '../../db/loadDatabaseConfig.js';

// A schema of its own: the check for all players must not touch the local game.
const schema = `achievement_frames_test_${process.pid}`;
process.env.PGOPTIONS = `-c search_path=${schema}`;
const { pool, getAvatar, getPlayer, setPlayer } = await import('../../db/postgresDocumentStore.js');
await pool.query(`CREATE SCHEMA ${schema}`);

try {
  await getPlayer('schema-check');
  const { syncAchievementFrames, syncAchievementFramesForAllPlayers } = await import('./achievementFrames.js');
  const { saveAchievementProgress } = await import('./achievementPersistence.js');
  const { adventurerRankFromProgress } = await import('./adventurerAchievement.js');
  const { contributorRankFromProgress } = await import('./contributorAchievement.js');
  const { handleGameEvent } = await import('./achievementEngine.js');
  const { getFramesData } = await import('../../services/gameData.js');
  const { acknowledgeFrameReveal, AvatarPictureRefusedError, getPendingFrameReveals, savePlayerAvatar } = await import('../../services/playerService.js');
  const { editAvatarLook } = await import('../../services/avatarEditService.js');

  type Account = {
    achievementFrames?: number[]; freeFrameEquips?: number[]; pendingFrameReveals?: number[]; currencies?: { yellow_red_gem?: number };
  };
  const account = async (id: string): Promise<Account> => (await getPlayer<Account>(id)) ?? {};
  const owned = async (id: string): Promise<number[]> => (await account(id)).achievementFrames ?? [];
  const gems = async (id: string): Promise<number> => (await account(id)).currencies?.yellow_red_gem ?? 0;
  const store = (playerId: string, achievementId: string, progress: number, rank: number): Promise<void> => (
    saveAchievementProgress({ playerId, achievementId, progress, rank, updatedAt: 1, unlockedAt: 1 })
  );
  const donate = (playerId: string, amount: number): Promise<void> => handleGameEvent({
    eventId: `donate-${playerId}-${amount}`, timestamp: 1, playerId, type: 'gems_donated', visibility: 'private', importance: 'low', payload: { amount },
  } as never);
  const least = (rankOf: (progress: number) => number, rank: number): number => {
    let progress = 1;
    while (rankOf(progress) < rank) progress += 1;
    return progress;
  };
  const avatar = (id: string, frame: string) => ({
    id, name: 'Frame', race: 'Verdani' as const, role: 'Rogue' as const, portrait: 'avatar_10.webp', frame, createdAt: 1,
  });

  // The highest rank gives the frame; the one before doesn't.
  const patron = least(contributorRankFromProgress, 4);
  await setPlayer('donor', { playerName: 'donor', currencies: { yellow_red_gem: 200 } });
  await donate('donor', patron - 1);
  assert.deepEqual(await owned('donor'), []);
  await assert.rejects(savePlayerAvatar('donor', avatar('early', 'frame_109.webp')), AvatarPictureRefusedError);
  await donate('donor', 1);
  assert.deepEqual(await account('donor').then((a) => [a.achievementFrames, a.freeFrameEquips, a.pendingFrameReveals]), [[109], [109], [109]]);

  // Repeated and parallel checks grant it once; it stays when the achievement record is gone.
  await Promise.all([...Array.from({ length: 6 }, () => syncAchievementFrames('donor')), donate('donor', 1)]);
  assert.deepEqual(await owned('donor'), [109]);
  await store('donor', 'contributor', 0, 0);
  await syncAchievementFramesForAllPlayers();
  assert.deepEqual(await owned('donor'), [109]);

  // Ranks already reached: Adventurer by today's thresholds whatever rank is stored, Homecoming at rank III.
  const trailblazer = least(adventurerRankFromProgress, 4);
  for (const id of ['old', 'below', 'home']) {
    await setPlayer(id, { playerName: id });
  }
  await store('old', 'adventurer', trailblazer, 3);
  await store('old', 'trickster', 1_000_000, 4);
  await store('below', 'adventurer', trailblazer - 1, 4);
  await store('home', 'homecoming', 3, 3);
  await store('no-account', 'adventurer', trailblazer, 4);
  assert.equal(await syncAchievementFramesForAllPlayers(), 3);
  assert.equal(await syncAchievementFramesForAllPlayers(), 0);
  assert.deepEqual([await owned('old'), await owned('below'), await owned('home')], [[102, 106], [], [111]]);
  assert.equal(await getPlayer('no-account'), null);

  // Legendborn: only an awarded place counts. Its frame has no data yet, so the test adds it.
  const frames = getFramesData().Frames;
  const added = !frames.some((frame) => frame?.frameAchievement === 'alpha_player');
  if (added) {
    frames[112] = { frameID: 112, frameGem: 42, frameRace: 0, frameRole: 0, frameType: 3, frameAchievement: 'alpha_player' };
  }
  await store('below', 'alpha_player', 100_000, 3);
  await store('home', 'alpha_player', 160, 4);
  await syncAchievementFramesForAllPlayers();
  assert.deepEqual([await owned('below'), await owned('home')], [[], [111, 112]]);
  if (added) {
    frames.length = 112;
  }

  // Creating an avatar with the frame is free and leaves the free equip alone.
  await savePlayerAvatar('donor', avatar('created', 'frame_109.webp'));
  await savePlayerAvatar('donor', avatar('one', 'frame_1.webp'));
  await savePlayerAvatar('donor', avatar('two', 'frame_1.webp'));
  assert.deepEqual([await gems('donor'), (await account('donor')).freeFrameEquips], [200, [109]]);

  // Continue answers the unlock screen and keeps the free equip.
  await acknowledgeFrameReveal('donor', 109);
  assert.deepEqual([await getPendingFrameReveals('donor'), (await account('donor')).freeFrameEquips], [[], [109]]);

  // Two avatars at once: one is free, the other pays.
  const equip = (playerId: string, id: string, frameId: number, expectedCost?: number) => (
    editAvatarLook(playerId, id, { portraitId: 10, frameId, name: 'Frame', ...(expectedCost === undefined ? {} : { expectedCost }) })
  );
  const spent = await Promise.all([equip('donor', 'one', 109), equip('donor', 'two', 109)]);
  assert.deepEqual(spent.map((result) => result.spent).sort((a, b) => a - b), [0, 42]);
  assert.deepEqual([await gems('donor'), (await account('donor')).freeFrameEquips], [158, []]);

  // Wearing it again later costs gems, and never more than the player saw.
  await equip('donor', 'one', 1);
  const before = await gems('donor');
  await assert.rejects(equip('donor', 'one', 109, 0), { code: 'PRICE_CHANGED' });
  assert.equal(await gems('donor'), before);
  assert.equal((await equip('donor', 'one', 109, 42)).spent, 42);

  // Equip on the unlock screen, pressed twice at once, without gems: free, and the screen is answered.
  await savePlayerAvatar('old', avatar('old-one', 'frame_1.webp'));
  await Promise.all([equip('old', 'old-one', 102, 0), equip('old', 'old-one', 102, 0)]);
  assert.equal((await getAvatar<{ frame?: string }>('old', 'old-one'))?.frame, 'frame_102.webp');
  assert.deepEqual([await getPendingFrameReveals('old'), (await account('old')).freeFrameEquips], [[106], [106]]);
  await assert.rejects(equip('old', 'old-one', 103), { code: 'FRAME_NOT_ALLOWED' });
} finally {
  await pool.query(`DROP SCHEMA ${schema} CASCADE`);
  await pool.end();
}
