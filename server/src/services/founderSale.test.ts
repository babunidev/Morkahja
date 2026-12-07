import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import Stripe from 'stripe';
import { ANY_ACCOUNT, mayUseFrame } from '@shared/avatarFrames.js';
import { FOUNDER_DICE_ID, SOLD_DICE_IDS } from '@shared/diceCatalog.js';
import { FOUNDER_FRAME_FILE, FOUNDER_SKU } from '@shared/founder.js';
import { ensureCommerceSchema } from '../db/commerceStore.js';
import { FOUNDER_PACKAGE_LIMIT, founderCounts } from '../db/founderStore.js';
import { getPlayer, pool, setPlayer } from '../db/postgresDocumentStore.js';
import type { PlayerDocument } from '../types/player.js';
import { editAvatarLook } from './avatarEditService.js';
import { createCheckoutSession } from './checkoutService.js';
import { DiceNotFoundError, DiceNotUnlockedError, setPlayerSelectedDice, unlockPlayerDice } from './diceService.js';
import { getPackageOffer, settleDueFounderReservations } from './founderSaleService.js';
import { getExpansions, getFramesData } from './gameData.js';
import { AvatarPictureRefusedError, savePlayerAvatar, selectPlayerAvatar } from './playerService.js';
import { setStripeClientForTests } from './stripeClient.js';
import { handleStripeWebhook } from './stripeWebhookService.js';

// A fake Stripe; nothing here can reach the real one. Every row carries RUN, and
// rows from real local use are put aside for the run and returned afterwards.
const RUN = `founder-test-${randomUUID()}`;
const SECRET = 'whsec_local_only';
process.env.STRIPE_WEBHOOK_SECRET = SECRET;

type FakeSession = Record<string, unknown> & { id: string; status: string; payment_status: string; url: string | null };
const sessions = new Map<string, FakeSession>();
let intentStatus = 'processing';
let failCreate: Error | null = null;
let failRetrieve: Error | null = null;
let beforeCreateReturns: (() => Promise<unknown>) | null = null;
let lastParams: Record<string, unknown> = {};
const signer = new Stripe('sk_test_local_only');
setStripeClientForTests({
  webhooks: signer.webhooks,
  paymentIntents: { retrieve: async () => ({ status: intentStatus }) },
  checkout: {
    sessions: {
      create: async (params: Record<string, unknown>) => {
        lastParams = params;
        if (failCreate) throw failCreate;
        const id = `cs_${RUN}_${randomUUID()}`;
        const session = {
          id, object: 'checkout.session', mode: 'payment', status: 'open', payment_status: 'unpaid', url: `https://fake/${id}`,
          metadata: params.metadata, amount_total: 1999, currency: 'eur', payment_intent: 'pi_fake',
        };
        sessions.set(id, session);
        await beforeCreateReturns?.();
        return session;
      },
      retrieve: async (id: string) => {
        if (failRetrieve) throw failRetrieve;
        return sessions.get(id);
      },
      expire: async (id: string) => Object.assign(sessions.get(id)!, { status: 'expired', url: null }),
    },
  },
} as unknown as Stripe);

let putAside: { purchases: string[]; reservations: Record<string, unknown>[] } = { purchases: [], reservations: [] };

before(async () => {
  await ensureCommerceSchema();
  putAside = {
    purchases: (await pool.query<{ id: string }>('SELECT id FROM purchases WHERE sku = $1', [FOUNDER_SKU])).rows.map((row) => row.id),
    reservations: (await pool.query('SELECT * FROM founder_reservations')).rows,
  };
  await pool.query(`UPDATE purchases SET sku = 'put_aside_founder' WHERE id = ANY($1)`, [putAside.purchases]);
});

async function clean(): Promise<void> {
  await pool.query('DELETE FROM founder_reservations');
  await pool.query('DELETE FROM purchases WHERE player_id LIKE $1', [`${RUN}%`]);
}

beforeEach(async () => {
  await clean();
  process.env.FOUNDER_SALE = 'on';
  failCreate = null;
  failRetrieve = null;
  beforeCreateReturns = null;
  intentStatus = 'processing';
});

after(async () => {
  await clean();
  await pool.query('UPDATE purchases SET sku = $2 WHERE id = ANY($1)', [putAside.purchases, FOUNDER_SKU]);
  for (const row of putAside.reservations) {
    await pool.query(
      'INSERT INTO founder_reservations (player_id, token, session_id, check_after, created_at) VALUES ($1,$2,$3,$4,$5)',
      [row.player_id, row.token, row.session_id, row.check_after, row.created_at],
    );
  }
  for (const table of ['game_events', 'inventories', 'avatars']) {
    await pool.query(`DELETE FROM ${table} WHERE player_id LIKE $1`, [`${RUN}%`]).catch(() => undefined);
  }
  await pool.query('DELETE FROM processed_stripe_events WHERE id LIKE $1', [`%${RUN}%`]);
  await pool.query('DELETE FROM players WHERE id LIKE $1', [`${RUN}%`]);
  await pool.end();
});

async function newPlayer(): Promise<string> {
  const playerId = `${RUN}-${randomUUID()}`;
  await setPlayer(playerId, { playerId, playerName: 'Founder Test', unlockedExpansions: [0], currencies: { yellow_red_gem: 500 } });
  return playerId;
}

async function sell(count: number): Promise<void> {
  await pool.query(
    `INSERT INTO purchases (id, event_id, player_id, sku, created_at)
     SELECT $1 || '-sold-' || n, 'x', $1 || '-sold', $2, 0 FROM generate_series(1, $3::int) n`,
    [RUN, FOUNDER_SKU, count],
  );
}

const buy = (playerId: string, sku: string = FOUNDER_SKU) => createCheckoutSession(playerId, sku);
const sessionOf = (url: string): FakeSession => sessions.get(url.slice('https://fake/'.length))!;
const refused = (code: string) => (error: unknown) => (error as { code?: string }).code === code;
const overdue = () => pool.query('UPDATE founder_reservations SET check_after = 0');

async function webhook(type: string, session: FakeSession, eventId = `evt_${RUN}_${randomUUID()}`): Promise<void> {
  const payload = JSON.stringify({ id: eventId, object: 'event', type, data: { object: session } });
  await handleStripeWebhook(payload, signer.webhooks.generateTestHeaderString({ payload, secret: SECRET }));
}

async function pay(session: FakeSession): Promise<void> {
  Object.assign(session, { status: 'complete', payment_status: 'paid', url: null });
  await webhook('checkout.session.completed', session);
}

test('switched off: nothing is offered or sold, but a paid checkout is granted', async () => {
  const playerId = await newPlayer();
  const session = sessionOf((await buy(playerId)).url);
  delete process.env.FOUNDER_SALE;
  assert.equal((await getPackageOffer(playerId)).state, 'off');
  const other = await newPlayer();
  await assert.rejects(buy(other), refused('PACKAGE_NOT_OFFERED'));
  await assert.rejects(buy(other, 'bundle_complete'), refused('PACKAGE_NOT_OFFERED'));
  await pay(session);
  assert.equal((await getPlayer<PlayerDocument>(playerId))?.founder, true);
});

test('many players racing for the last copy: one checkout starts', async () => {
  await sell(FOUNDER_PACKAGE_LIMIT - 1);
  const players = await Promise.all(Array.from({ length: 6 }, newPlayer));
  const results = await Promise.allSettled(players.map((playerId) => buy(playerId)));
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  for (const result of results) {
    if (result.status === 'rejected') assert.ok(refused('FOUNDER_ALL_HELD')(result.reason), String(result.reason));
  }
  assert.deepEqual(await founderCounts(), { sold: 99, reserved: 1 });
  const winner = players[results.findIndex((result) => result.status === 'fulfilled')]!;
  assert.deepEqual(await getPackageOffer(winner), { state: 'founder' });
  assert.equal((await getPackageOffer(players.find((id) => id !== winner)!)).state, 'held');
});

test('one reservation per account: clicking again returns to the same checkout', async () => {
  const playerId = await newPlayer();
  const clicks = await Promise.allSettled([buy(playerId), buy(playerId), buy(playerId)]);
  assert.ok(clicks.some((click) => click.status === 'fulfilled'));
  const first = await buy(playerId);
  assert.equal((await buy(playerId)).url, first.url);
  assert.deepEqual(await founderCounts(), { sold: 0, reserved: 1 });
  const minutes = (Number(lastParams.expires_at) * 1000 - Date.now()) / 60_000;
  assert.ok(minutes > 30 && minutes < 32, `expires in ${minutes} minutes`);
});

test('an expired checkout frees its copy, by event or by time', async () => {
  await sell(FOUNDER_PACKAGE_LIMIT - 1);
  const [first, second, third] = [await newPlayer(), await newPlayer(), await newPlayer()];
  const one = sessionOf((await buy(first)).url);
  one.status = 'expired';
  await webhook('checkout.session.expired', one);
  const two = sessionOf((await buy(second)).url);
  // The event never arrives; still open, so the copy stays held even when overdue.
  await overdue();
  await assert.rejects(buy(third), refused('FOUNDER_ALL_HELD'));
  two.status = 'expired';
  await overdue();
  await buy(third);
  assert.deepEqual(await founderCounts(), { sold: 99, reserved: 1 });
});

test('without an answer from Stripe an overdue copy stays held', async () => {
  await buy(await newPlayer());
  failRetrieve = new Error('Stripe is down');
  await overdue();
  await settleDueFounderReservations();
  assert.equal((await founderCounts()).reserved, 1);
});

test('paid, but the webhook never came: the overdue check grants it once', async () => {
  const playerId = await newPlayer();
  const session = sessionOf((await buy(playerId)).url);
  Object.assign(session, { status: 'complete', payment_status: 'paid', url: null });
  await overdue();
  await settleDueFounderReservations();
  assert.equal((await getPlayer<PlayerDocument>(playerId))?.founder, true);
  await webhook('checkout.session.completed', session);
  assert.deepEqual(await founderCounts(), { sold: 1, reserved: 0 });
});

test('a failed Stripe call leaves no reservation', async () => {
  failCreate = new Error('Stripe is down');
  await assert.rejects(buy(await newPlayer()), /Stripe is down/);
  assert.equal((await founderCounts()).reserved, 0);
});

test('a copy given back while Stripe was slow: the late session is closed, not handed out', async () => {
  beforeCreateReturns = () => pool.query('DELETE FROM founder_reservations');
  await assert.rejects(buy(await newPlayer()), refused('CHECKOUT_STARTING'));
  assert.equal([...sessions.values()].at(-1)?.status, 'expired');
});

test('a delayed payment holds its copy until it is paid or fails', async () => {
  const playerId = await newPlayer();
  const session = sessionOf((await buy(playerId)).url);
  Object.assign(session, { status: 'complete', url: null });
  await webhook('checkout.session.completed', session);
  await overdue();
  await settleDueFounderReservations();
  assert.deepEqual(await founderCounts(), { sold: 0, reserved: 1 });
  await assert.rejects(buy(playerId), refused('PAYMENT_PROCESSING'));
  await webhook('checkout.session.async_payment_failed', session);
  assert.equal((await founderCounts()).reserved, 0);

  const late = sessionOf((await buy(playerId)).url);
  Object.assign(late, { status: 'complete', url: null });
  intentStatus = 'requires_payment_method'; // Failed, and the event never arrived.
  await overdue();
  await settleDueFounderReservations();
  assert.equal((await founderCounts()).reserved, 0);

  const paid = sessionOf((await buy(playerId)).url);
  Object.assign(paid, { status: 'complete', payment_status: 'paid', url: null });
  await webhook('checkout.session.async_payment_succeeded', paid);
  assert.equal((await getPlayer<PlayerDocument>(playerId))?.founder, true);
});

test('paid after its reservation ended, as number 101: granted and reported', async (t) => {
  const playerId = await newPlayer();
  const session = sessionOf((await buy(playerId)).url);
  await pool.query('DELETE FROM founder_reservations');
  await sell(FOUNDER_PACKAGE_LIMIT);
  const log = t.mock.method(console, 'error', () => undefined);
  await pay(session);
  assert.ok(log.mock.calls.some((call) => /OVERSOLD: copy 101/.test(String(call.arguments[0]))));
  assert.equal((await getPlayer<PlayerDocument>(playerId))?.founder, true);
});

test('the grant: everything once, and one package per account', async () => {
  const playerId = await newPlayer();
  const session = sessionOf((await buy(playerId)).url);
  await pay(session);
  await pay(session);
  assert.deepEqual(await founderCounts(), { sold: 1, reserved: 0 });
  const player = await getPlayer<PlayerDocument>(playerId);
  assert.equal(player?.allExpansions, true);
  assert.equal(player?.unlockedExpansions.length, getExpansions().length + 1);
  for (const die of [...SOLD_DICE_IDS, FOUNDER_DICE_ID]) assert.ok(player?.unlockedDiceIds?.includes(die), die);
  assert.equal((await setPlayerSelectedDice(playerId, FOUNDER_DICE_ID)).selectedDiceId, FOUNDER_DICE_ID);
  assert.equal((await getPackageOffer(playerId)).state, 'thanks');
  await assert.rejects(buy(playerId), refused('ALREADY_FOUNDER'));
  await assert.rejects(buy(playerId, 'bundle_complete'), refused('PACKAGE_NOT_OFFERED'));
});

test('sold out: the complete package follows, without the founder extras', async () => {
  const playerId = await newPlayer();
  await assert.rejects(buy(playerId, 'bundle_complete'), refused('PACKAGE_NOT_OFFERED'));
  await sell(FOUNDER_PACKAGE_LIMIT);
  assert.deepEqual(await getPackageOffer(playerId), { state: 'complete' });
  await assert.rejects(buy(playerId), refused('FOUNDER_SOLD_OUT'));
  await pay(sessionOf((await buy(playerId, 'bundle_complete')).url));
  const player = await getPlayer<PlayerDocument>(playerId);
  assert.equal(player?.allExpansions, true);
  assert.ok(!player?.founder && !player?.unlockedDiceIds?.includes(FOUNDER_DICE_ID));
  assert.equal((await getPackageOffer(playerId)).state, 'off');
});

test('a complete package or expansions bundle owner may still become a founder', async () => {
  const playerId = await newPlayer();
  await pool.query(
    `INSERT INTO purchases (id, event_id, player_id, sku, created_at) VALUES ($1 || '-a', 'x', $1, 'bundle_complete', 0), ($1 || '-b', 'x', $1, 'bundle_expansions_all', 0)`,
    [playerId],
  );
  assert.equal((await getPackageOffer(playerId)).state, 'founder');
  await buy(playerId);
});

test('the founder die and frame are refused for everyone else', async () => {
  const playerId = await newPlayer();
  for (const sku of ['dice_founder', `dice_${FOUNDER_DICE_ID}`]) {
    await assert.rejects(buy(playerId, sku), /Unknown SKU/);
  }
  await assert.rejects(unlockPlayerDice(playerId, FOUNDER_DICE_ID), DiceNotFoundError);
  await assert.rejects(setPlayerSelectedDice(playerId, FOUNDER_DICE_ID), DiceNotUnlockedError);

  const avatar = (frame: string, portrait = 'avatar_10.webp') => (
    { id: `${playerId}-avatar`, name: 'Frame', race: 'Rokur' as const, role: 'Warrior' as const, portrait, frame }
  );
  // frame_100 has a picture but no data; the others are ways to spell the same file.
  for (const frame of [FOUNDER_FRAME_FILE, 'frame_0101.webp', `./${FOUNDER_FRAME_FILE}`, 'frame%5F101.webp', `${FOUNDER_FRAME_FILE}?x`, 'frame_100.webp']) {
    await assert.rejects(savePlayerAvatar(playerId, avatar(frame)), AvatarPictureRefusedError, frame);
  }
  await assert.rejects(savePlayerAvatar(playerId, avatar('frame_1.webp', `../Frames/${FOUNDER_FRAME_FILE}`)), AvatarPictureRefusedError);
  await savePlayerAvatar(playerId, avatar('frame_31.webp'));
  assert.equal((await selectPlayerAvatar(playerId, avatar(FOUNDER_FRAME_FILE))).frame, 'frame_31.webp');

  const portraitId = 10;
  const edit = () => editAvatarLook(playerId, avatar('').id, { portraitId, frameId: 101, name: 'Frame' });
  await assert.rejects(edit(), refused('FRAME_NOT_ALLOWED'));
  await setPlayer(playerId, { founder: true }, { merge: true });
  const edited = await edit();
  assert.equal(edited.spent, 0);
  assert.equal(edited.avatar.frame, FOUNDER_FRAME_FILE);
  assert.equal((await selectPlayerAvatar(playerId, avatar('frame_31.webp'))).frame, FOUNDER_FRAME_FILE);
  await savePlayerAvatar(playerId, { ...avatar(FOUNDER_FRAME_FILE), id: `${playerId}-founder` });
});

test('frameType decides which accounts may use a frame, frameRace and frameRole which avatars', () => {
  const wearers = ['Grimnir', 'Verdani', 'Aevis', 'Rokur'].flatMap((race) => (
    ['Mage', 'Rogue', 'Warrior'].map((role) => ({ race, role }))
  ));
  const frames = getFramesData().Frames.filter((frame) => frame !== null);
  assert.deepEqual(frames.filter((frame) => !wearers.some((wearer) => mayUseFrame(frame, ANY_ACCOUNT, wearer))).map((frame) => frame.frameID), [101, ...frames.filter((frame) => frame.frameType === 3).map((frame) => frame.frameID)]);
  const founder = { founder: true };
  const wearer = { race: 'Rokur', role: 'Mage' };
  assert.ok(wearers.every((any) => mayUseFrame(frames.find((frame) => frame.frameID === 101), founder, any)));
  for (const frameType of [0, 3, 1001]) {
    assert.equal(mayUseFrame({ frameID: 1, frameType, frameRace: 0, frameRole: 0 }, founder, wearer), false);
  }
  assert.equal(mayUseFrame(undefined, founder, wearer), false);
  // Frame 73 is for Verdani, 51 for mages; every avatar has plenty to choose from.
  const users = (id: number) => wearers.filter((any) => mayUseFrame(frames.find((frame) => frame.frameID === id), ANY_ACCOUNT, any));
  assert.deepEqual([...new Set(users(73).map((any) => any.race))], ['Verdani']);
  assert.deepEqual([...new Set(users(51).map((any) => any.role))], ['Mage']);
  assert.equal(users(73).length, 3);
  assert.equal(users(51).length, 4);
  assert.ok(wearers.every((any) => frames.filter((frame) => mayUseFrame(frame, ANY_ACCOUNT, any)).length > 50));
});
