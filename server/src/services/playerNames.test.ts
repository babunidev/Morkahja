import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { after, test } from 'node:test';

import { PLAYER_NAME_MAX_LENGTH, isReservedPlayerName, normalizePlayerName } from '@shared/playerName.js';
import { AVATAR_NAME_MAX_LENGTH, normalizeAvatarName } from '@shared/avatarEdit.js';
import { findPlayerByNameOrId, getPlayer, pool, setAvatar, setPlayer } from '../db/postgresDocumentStore.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';
import type { PlayerDocument } from '../types/player.js';
import { editAvatarLook } from './avatarEditService.js';
import { addPlayerFriend, listPlayerFriends } from './friendService.js';
import { loadAvatar } from './encounterPersistence.js';
import { savePlayerAvatar } from './playerService.js';
import { SessionError } from './sessionService.js';

after(() => pool.end());

const tag = randomUUID().slice(0, 8);

async function register(playerName: string): Promise<{ playerId: string; playerName: string }> {
  const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return bootstrapTestSession(identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), playerName);
}

const found = async (query: string): Promise<string | undefined> => (await findPlayerByNameOrId(query))?.id;

test('names are bounded and cleaned', () => {
  assert.equal(normalizePlayerName('  Ava \n  Stone '), 'Ava Stone');
  assert.equal(normalizePlayerName('x'.repeat(5000)).length, PLAYER_NAME_MAX_LENGTH);
  assert.equal(normalizePlayerName('a\u0000b\ud83d'), 'ab');
  assert.equal(normalizePlayerName(`${'x'.repeat(31)}😀`), 'x'.repeat(31));
  assert.equal(normalizeAvatarName('Zoë 😀'), 'Zoë 😀');
  assert.equal(isReservedPlayerName(' Player_abc'), true);
  assert.equal(isReservedPlayerName('Player One'), false);
  assert.equal(isReservedPlayerName('The player_'), false);
});

test('a new player gets a bounded name and no id-like one', async () => {
  const long = await register(`  ${tag}  ${'n'.repeat(400)}`);
  const stored = await getPlayer<PlayerDocument>(long.playerId);
  assert.equal(stored?.playerName.length, PLAYER_NAME_MAX_LENGTH);
  assert.equal(long.playerName, stored?.playerName);

  for (const name of [long.playerId, `PLAYER_${tag}`, ` player_${tag}`]) {
    await assert.rejects(register(name), (error) => (
      error instanceof SessionError && error.statusCode === 400 && error.message === 'PLAYER_NAME_RESERVED'
    ));
  }
  await assert.rejects(register(' \u0000 '), /playerName is required/);
});

test('an exact id wins over a name, and names still find players', async () => {
  const target = await register(`Target ${tag}`);
  // A stored name from before the rule stays and keeps working.
  const oldId = `player_old-${tag}`;
  await setPlayer(oldId, { playerId: oldId, playerName: target.playerId, createdAt: 1 });
  await setAvatar(oldId, 'a', { id: 'a', name: 'A' });

  assert.equal(await found(target.playerId), target.playerId);
  assert.equal(await found(` target ${tag.toUpperCase()} `), target.playerId);
  assert.equal(await found(oldId), oldId);
  assert.equal(await found(`nobody ${tag}`), undefined);

  const viewer = await register(`Viewer ${tag}`);
  const { friendIds } = await addPlayerFriend(viewer.playerId, target.playerId);
  assert.deepEqual(friendIds, [target.playerId]);
});

test('an empty legacy stub still leads to the real account, a played legacy account to itself', async () => {
  const stub = `Legacy-${tag}`;
  const real = `player_real-${tag}`;
  await setPlayer(stub, {});
  await setPlayer(real, { playerId: real, playerName: stub, createdAt: 2 });
  await setAvatar(real, 'a', { id: 'a', name: 'A' });
  assert.equal(await found(stub), real);

  await setAvatar(stub, 'a', { id: 'a', name: 'A' });
  assert.equal(await found(stub), stub);
});

test('of several players with one name, the oldest with an avatar is found, and a friend is never swapped', async () => {
  const name = `Twin ${tag}`;
  const ids = ['empty', 'older', 'newer'].map((part) => `player_${part}-${tag}`);
  for (const [index, id] of ids.entries()) {
    await setPlayer(id, { playerId: id, playerName: name, createdAt: index + 1 });
    if (index > 0) await setAvatar(id, 'a', { id: 'a', name: 'A' });
  }
  assert.equal(await found(name), ids[1]);

  const viewer = await register(`Friendly ${tag}`);
  await addPlayerFriend(viewer.playerId, ids[0]!);
  const friends = await listPlayerFriends(viewer.playerId);
  assert.ok(JSON.stringify(friends).includes(ids[0]!));
  assert.ok(!JSON.stringify(friends).includes(ids[1]!));
});

test('a new avatar gets a bounded name; a stored longer one survives saving and editing', async () => {
  const { playerId } = await register(`Avatars ${tag}`);
  const look = { race: 'Rokur' as const, role: 'Warrior' as const, portrait: 'avatar_11.webp', frame: 'frame_1.webp' };
  const created = await savePlayerAvatar(playerId, { ...look, id: 'new', name: `  ${'v'.repeat(3000)}` });
  assert.equal(created.name, 'v'.repeat(AVATAR_NAME_MAX_LENGTH));

  const longName = `Old  ${'o'.repeat(60)}`;
  await setAvatar(playerId, 'new', { name: longName }, { merge: true });
  assert.equal((await savePlayerAvatar(playerId, { ...look, id: 'new', name: 'Other' })).name, longName);

  // The edit screen sends the bounded form of the name it shows.
  const result = await editAvatarLook(playerId, 'new', { portraitId: 11, frameId: 1, name: normalizeAvatarName(longName) });
  assert.equal(result.spent, 0);
  assert.equal((await loadAvatar(playerId, 'new'))?.name, longName);
});
