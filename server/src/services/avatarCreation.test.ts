import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import { getAvatar, listAvatars, setAvatar } from '../db/postgresDocumentStore.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';
import type { AvatarDocument } from '../types/avatar.js';
import {
  AvatarLimitReachedError,
  AvatarNotFoundError,
  AvatarPictureRefusedError,
  MAX_PLAYER_AVATARS,
  savePlayerAvatar,
  selectPlayerAvatar,
  type PersistedAvatarPayload,
} from './playerService.js';

const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const { playerId } = await bootstrapTestSession(
  identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), `avatar-creation-${Date.now()}`,
);
// Portrait 10 is a Verdani Rogue, 25 a Rokur Warrior.
const look = { name: 'Lyra', race: 'Verdani', role: 'Rogue', portrait: 'avatar_10.webp', frame: 'frame_1.webp' } as const;
const create = (id: string, change: Record<string, string> = {}, sameSoulOf?: string) => (
  savePlayerAvatar(playerId, { ...look, ...change, id } as PersistedAvatarPayload, { viaCreation: true, sameSoulOf })
);

// A new avatar has a real race and role, and a portrait that fits them.
for (const change of [
  { race: 'Dragon' }, { role: 'King' }, { race: 'constructor' }, { race: 'Rokur' }, { role: 'Mage' },
  { portrait: 'avatar_25.webp' }, { portrait: 'avatar_0.webp' }, { portrait: 'avatar_99999.webp' }, { portrait: 'p' },
] as Array<Record<string, string>>) {
  await assert.rejects(create('refused', change), AvatarPictureRefusedError, JSON.stringify(change));
}

// Selecting never creates an avatar.
await assert.rejects(selectPlayerAvatar(playerId, { ...look, id: 'unknown' }), AvatarNotFoundError);
assert.equal((await listAvatars(playerId)).length, 0);

// An avatar with old values stays playable, and returns as the same soul with its look, once.
await setAvatar(playerId, 'old', { ...look, id: 'old', portrait: 'old_portrait', profile: {}, progression: {} });
assert.equal((await selectPlayerAvatar(playerId, { ...look, id: 'old' })).portrait, 'old_portrait');
await setAvatar(playerId, 'old', { status: 'deceased' }, { merge: true });
const returned = await create('returned', { portrait: 'old_portrait' }, 'old');
assert.equal(returned.portrait, 'old_portrait');
assert.equal(returned.skillSelection?.kind, 'creation');
await assert.rejects(create('again', { portrait: 'old_portrait' }, 'old'), AvatarPictureRefusedError);

// Avatars created at the same time: never more than three living ones; a repeated request counts once.
const results = await Promise.allSettled(['a', 'a', 'b', 'c', 'd', 'e'].map((id) => create(id)));
for (const result of results) {
  assert.ok(result.status === 'fulfilled' || result.reason instanceof AvatarLimitReachedError, String((result as PromiseRejectedResult).reason));
}
const living = (await listAvatars<AvatarDocument>(playerId)).filter(({ data }) => data.status !== 'deceased');
assert.equal(living.length, MAX_PLAYER_AVATARS);
// With every place taken, an existing avatar is still saved and selected.
await selectPlayerAvatar(playerId, { ...look, id: 'returned' });
assert.equal((await getAvatar<AvatarDocument>(playerId, 'returned'))?.portrait, 'old_portrait');

console.log('avatarCreation.test.ts passed');
