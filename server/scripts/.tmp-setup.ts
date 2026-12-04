import '../src/db/loadDatabaseConfig.js';
const { pool, setAvatar, getProgression, setProgression } = await import('../src/db/postgresDocumentStore.js');
const { leaveAllRoomsForPlayer } = await import('../src/services/roomService.js');
const mode = process.argv[2];
const rows = await pool.query<{ player_id: string; id: string }>(
  `SELECT a.player_id, a.id FROM avatars a JOIN players p ON p.id = a.player_id WHERE p.data->>'playerName' = 'RarityTester' AND a.data->>'name' = 'Vyrela'`);
for (const row of rows.rows) {
  await leaveAllRoomsForPlayer(row.player_id);
  if (mode === 'low' || mode === 'few') {
    const low = mode === 'low' ? 3 : 12;
    const { stripRacialAndRoleSkills } = await import('../src/services/permanentSkillService.js');
    const { getInventory, setInventory } = await import('../src/db/postgresDocumentStore.js');
    const inventory = await getInventory<any>(row.player_id, row.id);
    const stripped = stripRacialAndRoleSkills(inventory);
    await setInventory(row.player_id, row.id, stripped as never);
    const progression = await getProgression<Record<string, unknown>>(row.player_id, row.id);
    await setProgression(row.player_id, row.id, { ...progression, level: low, experience: 0, pendingLevelUpRewards: false } as never);
    await setAvatar(row.player_id, row.id, { level: low, experience: 0, inventory: stripped, skillSelection: { kind: 'reset' } } as never, { merge: true });
  } else if (mode === 'reset') await setAvatar(row.player_id, row.id, { skillSelection: { kind: 'reset' } } as never, { merge: true });
  else if (mode === 'levelup') {
    const progression = await getProgression<Record<string, unknown>>(row.player_id, row.id);
    const level = Number((progression as { level?: number }).level ?? 5) + 1;
    await setProgression(row.player_id, row.id, { ...progression, level, experience: 0, pendingLevelUpRewards: true } as never);
    await setAvatar(row.player_id, row.id, { level, experience: 0 } as never, { merge: true });
  }
}
await pool.end();
process.exit(0);
