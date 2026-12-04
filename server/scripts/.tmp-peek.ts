import '../src/db/loadDatabaseConfig.js';
const { pool } = await import('../src/db/postgresDocumentStore.js');
const pid = (await pool.query(`SELECT a.player_id FROM avatars a JOIN players p ON p.id=a.player_id WHERE p.data->>'playerName'='RarityTester' AND a.data->>'name'='Vyrela'`)).rows[0].player_id;
for (const tbl of ['encounter_rooms', 'solo_room_checkpoints', 'active_encounters']) {
  const r = await pool.query(`SELECT data::text d FROM ${tbl} WHERE data::text LIKE $1`, [`%${pid}%`]);
  for (const row of r.rows) { const d = row.d as string; console.log(tbl, d.match(/"levelUpChoiceIds": ?\[[^\]]*\]/g)?.slice(0, 3), d.match(/"status": ?"[a-z_]+"/)?.[0]); }
}
const inv = await pool.query(`SELECT jsonb_array_length(i.data->'spellbook') n, a.data->>'level' l, a.data->'skillSelection' s FROM inventories i JOIN avatars a ON a.player_id=i.player_id AND a.id=i.avatar_id WHERE a.player_id=$1 AND a.data->>'name'='Vyrela'`, [pid]);
console.log(inv.rows);
await pool.end();
