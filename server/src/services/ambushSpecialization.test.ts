import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import test from 'node:test';

import { getAvatar, setAvatar } from '../db/postgresDocumentStore.js';
import type { AvatarDocument } from '../types/avatar.js';
import { savePlayerAvatar } from './playerService.js';
import { convertStealthSpecializationsToAmbush } from './specializationService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// Babuni, 2026-12-04: a Stealth specialization becomes Ambush, at no charge, once.
async function avatarWith(patch: Partial<AvatarDocument>): Promise<{ playerId: string; avatarId: string }> {
  const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const session = await bootstrapTestSession(identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), `ambush-${Date.now()}`);
  const avatarId = `avatar-ambush-${Math.random().toString(36).slice(2, 8)}`;
  await savePlayerAvatar(session.playerId, { id: avatarId, name: 'Ambush', race: 'Grimnir', role: 'Rogue', portrait: 'p', frame: 'f' });
  await setAvatar(session.playerId, avatarId, patch as never, { merge: true });
  return { playerId: session.playerId, avatarId };
}

test('Stealth becomes Ambush, the types seen merge, and a second run changes nothing', async () => {
  const stealth = await avatarWith({ specialization: 35, specializationTypesSeen: [9, 35, 29], specializationFreeChanges: 1 });
  const hunt = await avatarWith({ specialization: 29, specializationTypesSeen: [29] });
  assert.ok(await convertStealthSpecializationsToAmbush() >= 1);
  const after = await getAvatar<AvatarDocument>(stealth.playerId, stealth.avatarId);
  assert.equal(after?.specialization, 29);
  assert.deepEqual(after?.specializationTypesSeen, [9, 29]);
  assert.equal(after?.specializationFreeChanges, 1, 'no charge and no new free change');
  const untouched = await getAvatar<AvatarDocument>(hunt.playerId, hunt.avatarId);
  assert.equal(untouched?.specialization, 29);
  const before = JSON.stringify(await getAvatar(stealth.playerId, stealth.avatarId));
  await convertStealthSpecializationsToAmbush();
  assert.equal(JSON.stringify(await getAvatar(stealth.playerId, stealth.avatarId)), before, 'idempotent');
});
