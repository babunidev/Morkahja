import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import type { AvatarDocument } from '../types/avatar.js';
import { getAvatar, getPlayer, setAvatar, setPlayer } from '../db/postgresDocumentStore.js';
import { ensureAvatar } from './encounterGenerator.js';
import { AvatarPictureRefusedError, readYellowRedGemBalance, savePlayerAvatar, selectPlayerAvatar } from './playerService.js';
import { AvatarEditRequestError, editAvatarLook } from './avatarEditService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// Edit avatar (D-056): a portrait of the same race, role and gender, a frame
// and a name; only what changes is paid, and the gems and the change go together.
// Verdani Rogue female portraits: 10 and 11 cost 0, 384 costs 49, 385 costs 36.
// Frames: 1 and 2 cost 42, 3 costs 27. Portrait 25 is a Rokur.
const identityKeyPair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const identityPublicJwk = JSON.stringify(identityKeyPair.publicKey.export({ format: 'jwk' }));
const session = await bootstrapTestSession(identityKeyPair, identityPublicJwk, `avatar-edit-${Date.now()}`);
const playerId = session.playerId;
const avatarId = `avatar-edit-${Date.now()}`;

await savePlayerAvatar(playerId, {
  id: avatarId,
  name: 'Lyra',
  race: 'Verdani',
  role: 'Rogue',
  portrait: 'avatar_10.webp',
  frame: 'frame_1.webp',
  createdAt: Date.now(),
});
await ensureAvatar(playerId, avatarId, {
  id: avatarId,
  name: 'Lyra',
  profile: { raceRewardType: 41, roleRewardType: 39 },
} as never);

async function gems(): Promise<number> {
  const player = await getPlayer<{ currencies?: Record<string, number> }>(playerId);
  return readYellowRedGemBalance(player?.currencies);
}
async function stored(): Promise<AvatarDocument> {
  return (await getAvatar<AvatarDocument>(playerId, avatarId))!;
}
async function refusal(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    assert.ok(error instanceof AvatarEditRequestError);
    return error.code;
  }
  assert.fail('expected a refusal');
}

await setPlayer(playerId, { currencies: { yellow_red_gem: 100 } }, { merge: true });

// Refusals change nothing.
assert.equal(await refusal(editAvatarLook(playerId, avatarId, { portraitId: 25, frameId: 1, name: 'Lyra' })), 'PORTRAIT_MISMATCH');
assert.equal(await refusal(editAvatarLook(playerId, avatarId, { portraitId: 999999, frameId: 1, name: 'Lyra' })), 'UNKNOWN_PORTRAIT');
assert.equal(await refusal(editAvatarLook(playerId, avatarId, { portraitId: 10, frameId: 999999, name: 'Lyra' })), 'UNKNOWN_FRAME');
assert.equal(await refusal(editAvatarLook(playerId, avatarId, { portraitId: 10, frameId: 1, name: '   ' })), 'NAME_REQUIRED');
assert.equal(await gems(), 100);

// Nothing changed: free.
assert.equal((await editAvatarLook(playerId, avatarId, { portraitId: 10, frameId: 1, name: ' Lyra ' })).spent, 0);

// A free portrait of the same kind: 0 gems, but it changes.
assert.equal((await editAvatarLook(playerId, avatarId, { portraitId: 11, frameId: 1, name: 'Lyra' })).spent, 0);
assert.equal((await stored()).portrait, 'avatar_11.webp');

// Portrait 385 (36) and frame 3 (27): 63, the name kept.
const look = await editAvatarLook(playerId, avatarId, { portraitId: 385, frameId: 3, name: 'Lyra' });
assert.equal(look.spent, 63);
assert.equal(await gems(), 37);
assert.equal((await stored()).frame, 'frame_3.webp');

// Not enough for a new name (50): refused, name kept.
assert.equal(await refusal(editAvatarLook(playerId, avatarId, { portraitId: 385, frameId: 3, name: 'Lyriel' })), 'INSUFFICIENT_GEMS');
assert.equal((await stored()).name, 'Lyra');

// Two renames at once with gems for one: exactly one goes through.
await setPlayer(playerId, { currencies: { yellow_red_gem: 60 } }, { merge: true });
const results = await Promise.allSettled([
  editAvatarLook(playerId, avatarId, { portraitId: 385, frameId: 3, name: 'Lyriel' }),
  editAvatarLook(playerId, avatarId, { portraitId: 385, frameId: 3, name: 'Lysandra' }),
]);
const fulfilled = results.filter((result) => result.status === 'fulfilled');
assert.equal(fulfilled.length, 1, 'one rename is paid with the 60 gems');
assert.equal(await gems(), 10);
const winner = (fulfilled[0] as PromiseFulfilledResult<{ avatar: AvatarDocument }>).value.avatar.name;
assert.equal((await stored()).name, winner);
const rejected = results.find((result) => result.status === 'rejected') as PromiseRejectedResult;
assert.equal(rejected.reason.code, 'INSUFFICIENT_GEMS');

// Race and role (D-091). Frame 71 is for Rokur, 50 for warriors, 73 (Verdani) and 52 (rogues) fit Lyra.
await setPlayer(playerId, { currencies: { yellow_red_gem: 500 } }, { merge: true });
for (const frameId of [71, 50]) {
  assert.equal(await refusal(editAvatarLook(playerId, avatarId, { portraitId: 385, frameId, name: winner! })), 'FRAME_NOT_ALLOWED');
}
assert.equal(await gems(), 500);
for (const frameId of [73, 52]) {
  await editAvatarLook(playerId, avatarId, { portraitId: 385, frameId, name: winner! });
  assert.equal((await stored()).frame, `frame_${frameId}.webp`);
}
// A frame from before the rule stays when only the portrait or the name changes, and on selecting the avatar.
await setAvatar(playerId, avatarId, { frame: 'frame_71.webp' }, { merge: true });
await editAvatarLook(playerId, avatarId, { portraitId: 10, frameId: 71, name: 'Lyra' });
assert.equal((await stored()).frame, 'frame_71.webp');
const look71 = { name: 'Lyra', race: 'Verdani' as const, role: 'Rogue' as const, portrait: 'avatar_10.webp', frame: 'frame_71.webp' };
await savePlayerAvatar(playerId, { ...look71, id: avatarId });
// A new avatar gets no such frame.
await assert.rejects(savePlayerAvatar(playerId, { ...look71, id: `${avatarId}-new` }), AvatarPictureRefusedError);
await savePlayerAvatar(playerId, { ...look71, id: `${avatarId}-new`, frame: 'frame_73.webp' });

// Saving or selecting an existing avatar changes nothing about it, whatever the request says (D-091).
const keptId = `${avatarId}-new`;
const keptBefore = (await getAvatar<AvatarDocument>(playerId, keptId))!;
for (const save of [savePlayerAvatar, selectPlayerAvatar]) {
  const kept = await save(playerId, {
    id: keptId, name: 'Other', race: 'Rokur', role: 'Warrior', portrait: 'avatar_25.webp', frame: 'frame_71.webp', createdAt: 1,
  });
  for (const key of ['name', 'race', 'role', 'portrait', 'frame', 'createdAt'] as const) {
    assert.equal(kept[key], keptBefore[key], key);
  }
  assert.deepEqual([kept.profile.raceRewardType, kept.profile.roleRewardType], [41, 39]);
}

// A second device with an old copy of the avatar selects it after a paid edit: the edit stays.
const oldCopy = await stored();
const balance = await gems();
const paid = await editAvatarLook(playerId, avatarId, { portraitId: 385, frameId: 3, name: 'Lyriel' });
assert.equal(paid.spent, 36 + 27 + 50);
const selected = await selectPlayerAvatar(playerId, {
  id: avatarId, name: oldCopy.name!, race: oldCopy.race!, role: oldCopy.role!,
  portrait: oldCopy.portrait!, frame: oldCopy.frame!, createdAt: oldCopy.createdAt,
});
for (const avatar of [selected, await stored()]) {
  assert.deepEqual([avatar.name, avatar.portrait, avatar.frame], ['Lyriel', 'avatar_385.webp', 'frame_3.webp']);
}
assert.equal(await gems(), balance - paid.spent);

// An old avatar without stored values takes them from the request once.
const bareId = `${avatarId}-bare`;
await setAvatar(playerId, bareId, { id: bareId, profile: {}, progression: {} });
const bare = { ...look71, id: bareId, frame: 'frame_73.webp', createdAt: 5 };
await savePlayerAvatar(playerId, bare);
const filled = await savePlayerAvatar(playerId, { ...bare, name: 'Later', portrait: 'avatar_11.webp', frame: 'frame_1.webp', createdAt: 6 });
assert.deepEqual([filled.name, filled.portrait, filled.frame, filled.createdAt], ['Lyra', 'avatar_10.webp', 'frame_73.webp', 5]);

console.log('avatarEditService.test.ts: all assertions passed');
