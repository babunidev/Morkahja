import assert from 'node:assert/strict';

import { pool, withDocumentTransaction } from './postgresDocumentStore.js';

// PostgreSQL restarting (system updates) must not end the process. Only this test's own connections are cut.
const pidOf = async (client: { query: typeof pool.query }): Promise<number> => (
  (await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid
);
const cut = async (pid: number): Promise<void> => {
  await pool.query('SELECT pg_terminate_backend($1)', [pid]);
  await new Promise((resolve) => setTimeout(resolve, 200));
};

// Idle in the pool.
const idle = await pool.connect();
const idlePid = await pidOf(idle);
const other = await pool.connect();
idle.release();
await other.query('SELECT pg_terminate_backend($1)', [idlePid]);
await new Promise((resolve) => setTimeout(resolve, 200));
other.release();
assert.equal((await pool.query('SELECT 1 AS one')).rows[0].one, 1);

// Between two queries of a transaction: the transaction fails, the process goes on.
await assert.rejects(withDocumentTransaction(async (transaction) => {
  const { rows } = await transaction.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
  await cut(rows[0]!.pid);
  await transaction.query('SELECT 1');
}));

// During a query of a transaction.
await assert.rejects(withDocumentTransaction(async (transaction) => {
  const { rows } = await transaction.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
  await Promise.all([transaction.query('SELECT pg_sleep(5)'), cut(rows[0]!.pid)]);
}));
assert.equal((await pool.query('SELECT 1 AS one')).rows[0].one, 1);

await pool.end();
console.log('databaseConnectionLoss.test.ts passed');
