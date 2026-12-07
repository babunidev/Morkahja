import { FOUNDER_SKU } from '@shared/founder.js';
import { ensureCommerceSchema } from './commerceStore.js';
import { getPlayer, pool, withDocumentTransaction, type DocumentTransaction } from './postgresDocumentStore.js';
import type { PlayerDocument } from '../types/player.js';

/**
 * The 100 founder copies (D-088). A copy is taken by a recorded purchase or by
 * a reservation, one per account. Reserving and selling happen under one
 * advisory lock, so two players can never both get the last copy.
 */
export const FOUNDER_PACKAGE_LIMIT = 100;
const FOUNDER_LOCK = 'SELECT pg_advisory_xact_lock(88, 100)';

/** A reservation whose Stripe session was never stored: its link reached nobody. */
const STARTING_MS = 5 * 60_000;

export interface FounderReservation {
  playerId: string;
  /** Names this one attempt, so a late answer can't touch a newer reservation. */
  token: string;
  sessionId: string | null;
  /** From this time on Stripe is asked what became of the session. */
  checkAfter: number;
}

interface ReservationRow {
  player_id: string;
  token: string;
  session_id: string | null;
  check_after: string;
}

const toReservation = (row: ReservationRow): FounderReservation => ({
  playerId: row.player_id,
  token: row.token,
  sessionId: row.session_id,
  checkAfter: Number(row.check_after),
});

/** One statement, so a purchase replacing its reservation is never counted twice or missed. */
const COUNTS = `
  SELECT (SELECT count(*) FROM purchases WHERE sku = $1)::int AS sold,
         (SELECT count(*) FROM founder_reservations)::int AS reserved`;

export async function founderCounts(): Promise<{ sold: number; reserved: number }> {
  await ensureCommerceSchema();
  const result = await pool.query<{ sold: number; reserved: number }>(COUNTS, [FOUNDER_SKU]);
  return result.rows[0]!;
}

export async function isFounder(playerId: string): Promise<boolean> {
  const player = await getPlayer<Partial<PlayerDocument>>(playerId);
  return player?.founder === true || hasPurchased(playerId, FOUNDER_SKU);
}

export async function hasPurchased(playerId: string, sku: string): Promise<boolean> {
  await ensureCommerceSchema();
  const result = await pool.query('SELECT 1 FROM purchases WHERE player_id = $1 AND sku = $2 LIMIT 1', [playerId, sku]);
  return result.rows.length > 0;
}

export async function getFounderReservation(playerId: string): Promise<FounderReservation | null> {
  await ensureCommerceSchema();
  const result = await pool.query<ReservationRow>('SELECT * FROM founder_reservations WHERE player_id = $1', [playerId]);
  return result.rows[0] ? toReservation(result.rows[0]) : null;
}

export type ReserveResult = 'reserved' | 'already-reserved' | 'already-founder' | 'held' | 'sold-out';

export async function reserveFounderCopy(playerId: string, token: string): Promise<ReserveResult> {
  await ensureCommerceSchema();
  return withDocumentTransaction(async (transaction) => {
    await transaction.query(FOUNDER_LOCK);
    const now = Date.now();
    const own = await transaction.query(
      `SELECT EXISTS (SELECT 1 FROM purchases WHERE player_id = $1 AND sku = $2) AS bought,
              EXISTS (SELECT 1 FROM founder_reservations WHERE player_id = $1) AS reserved`,
      [playerId, FOUNDER_SKU],
    );
    if (own.rows[0]?.bought) {
      return 'already-founder';
    }
    if (own.rows[0]?.reserved) {
      return 'already-reserved';
    }
    const counts = (await transaction.query<{ sold: number; reserved: number }>(COUNTS, [FOUNDER_SKU])).rows[0]!;
    if (counts.sold >= FOUNDER_PACKAGE_LIMIT) {
      return 'sold-out';
    }
    if (counts.sold + counts.reserved >= FOUNDER_PACKAGE_LIMIT) {
      return 'held';
    }
    await transaction.query(
      'INSERT INTO founder_reservations (player_id, token, session_id, check_after, created_at) VALUES ($1, $2, NULL, $3, $4)',
      [playerId, token, now + STARTING_MS, now],
    );
    return 'reserved';
  });
}

/** False when the reservation is gone: the session must not be handed out. */
export async function attachFounderSession(token: string, sessionId: string, checkAfter: number): Promise<boolean> {
  const result = await pool.query(
    'UPDATE founder_reservations SET session_id = $2, check_after = $3 WHERE token = $1',
    [token, sessionId, checkAfter],
  );
  return result.rowCount === 1;
}

export async function postponeFounderCheck(token: string, checkAfter: number): Promise<void> {
  await pool.query('UPDATE founder_reservations SET check_after = $2 WHERE token = $1', [token, checkAfter]);
}

/**
 * Give a copy back. `sessionId` is the state the caller judged by: a session
 * stored in the meantime keeps its reservation.
 */
export async function releaseFounderReservation(token: string, sessionId: string | null): Promise<void> {
  await pool.query(
    'DELETE FROM founder_reservations WHERE token = $1 AND session_id IS NOT DISTINCT FROM $2',
    [token, sessionId],
  );
}

export async function releaseFounderSession(sessionId: string): Promise<void> {
  await ensureCommerceSchema();
  await pool.query('DELETE FROM founder_reservations WHERE session_id = $1', [sessionId]);
}

export async function listDueFounderReservations(now = Date.now()): Promise<FounderReservation[]> {
  await ensureCommerceSchema();
  const result = await pool.query<ReservationRow>(
    'SELECT * FROM founder_reservations WHERE check_after <= $1 ORDER BY check_after',
    [now],
  );
  return result.rows.map(toReservation);
}

/**
 * Inside the purchase transaction, after the purchase is recorded: the
 * reservation has done its job. A paid copy is always granted, so a copy over
 * the limit or a second one for the same account is only reported.
 */
export async function recordFounderSale(playerId: string, transaction: DocumentTransaction): Promise<void> {
  await transaction.query(FOUNDER_LOCK);
  await transaction.query('DELETE FROM founder_reservations WHERE player_id = $1', [playerId]);
  const result = await transaction.query<{ sold: number; own: number }>(
    `SELECT count(*)::int AS sold, (count(*) FILTER (WHERE player_id = $2))::int AS own
     FROM purchases WHERE sku = $1`,
    [FOUNDER_SKU, playerId],
  );
  const { sold, own } = result.rows[0]!;
  if (sold > FOUNDER_PACKAGE_LIMIT) {
    console.error(`FOUNDER PACKAGE OVERSOLD: copy ${sold} of ${FOUNDER_PACKAGE_LIMIT} was paid and is granted`, { playerId });
  }
  if (own > 1) {
    console.error(`FOUNDER PACKAGE PAID TWICE: ${own} purchases by one account, a refund may be due`, { playerId });
  }
}
