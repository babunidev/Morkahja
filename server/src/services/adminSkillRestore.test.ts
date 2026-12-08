import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import test, { after } from 'node:test';
import express from 'express';

import { skillRestoreDay } from '@shared/permanentSkills.js';
import { getInventory, setAvatar, setInventory } from '../db/postgresDocumentStore.js';
import { playerChangeVersions } from '../db/playerChanges.js';
import { adminRoutes } from '../routes/adminRoutes.js';
import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { chooseAvatarSkills, skillPoolForAvatar } from './permanentSkillService.js';
import { savePlayerAvatar } from './playerService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// D-081: the admin tool restores permanent skill charges by hand.

process.env.ADMIN_API_KEY = 'test-admin-key-d081';
const app = express();
app.use(express.json());
app.use('/game-data/admin', adminRoutes);
const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/game-data/admin`;
after(() => server.close());

function post(path: string, key: string | null = process.env.ADMIN_API_KEY!): Promise<Response> {
  return fetch(`${base}${path}`, { method: 'POST', headers: key ? { Authorization: `Bearer ${key}` } : {} });
}

const pool = skillPoolForAvatar({ race: 'Verdani', role: 'Mage', profile: {} } as AvatarDocument);

async function avatarWithSkills(level: number, chooseSkills: boolean): Promise<{ playerId: string; avatarId: string }> {
  const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const session = await bootstrapTestSession(identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), `admin-restore-${Date.now()}`);
  const avatarId = `avatar-admin-restore-${Math.random().toString(36).slice(2, 8)}`;
  await savePlayerAvatar(session.playerId, { id: avatarId, name: 'Restore', race: 'Verdani', role: 'Mage', portrait: 'avatar_12.webp', frame: 'f' }, { viaCreation: true });
  await setAvatar(session.playerId, avatarId, { level, skillSelection: { kind: 'reset' } } as never, { merge: true });
  if (chooseSkills) {
    await chooseAvatarSkills(session.playerId, avatarId, pool.racial.slice(0, Math.min(16, level + 2)));
    // Spent, a neutral skill beside them, and restored today already.
    const stored = await getInventory<AvatarInventory>(session.playerId, avatarId);
    const spent: AvatarInventory = {
      ...stored!,
      spellbook: [
        ...stored!.spellbook.map((entry) => ({ ...entry, uses: 0 })),
        { solutionId: 10001, solutionType: 1, uses: 1 },
      ],
      skillsRestoredOn: skillRestoreDay(),
    };
    await setInventory(session.playerId, avatarId, spent as never);
    await setAvatar(session.playerId, avatarId, { inventory: spent } as never, { merge: true });
  }
  return { playerId: session.playerId, avatarId };
}

test('without the key: 401', async () => {
  assert.equal((await post('/avatars/restore-skills', null)).status, 401);
  assert.equal((await post('/avatars/p/a/restore-skills', 'wrong')).status, 401);
});

test('one avatar: every learned skill to the level, neutral skills untouched, signalled, idempotent', async () => {
  const { playerId, avatarId } = await avatarWithSkills(4, true);
  const versionBefore = playerChangeVersions(playerId).player;
  const response = await post(`/avatars/${playerId}/${avatarId}/restore-skills`);
  assert.equal(response.status, 200);
  const body = await response.json() as { restored: boolean; level: number; skills: Array<{ charges: number; maxCharges: number }> };
  assert.equal(body.restored, true);
  assert.equal(body.skills.length, 6);
  assert.ok(body.skills.every((skill) => skill.charges === 4 && skill.maxCharges === 4));
  const stored = await getInventory<AvatarInventory>(playerId, avatarId);
  assert.equal(stored!.spellbook.find((entry) => entry.solutionId === 10001)?.uses, 1, 'the neutral skill is untouched');
  assert.equal(stored!.skillsRestoredOn, skillRestoreDay(), 'tomorrow 03:00 restores as usual');
  assert.ok(playerChangeVersions(playerId).player > versionBefore, 'an open game is told (D-069)');

  const again = await (await post(`/avatars/${playerId}/${avatarId}/restore-skills`)).json() as { skills: unknown };
  assert.deepEqual(again.skills, body.skills);
  assert.deepEqual(await getInventory(playerId, avatarId), stored);
});

test('a pending choice is reported and nothing changes', async () => {
  const { playerId, avatarId } = await avatarWithSkills(3, false);
  const before = await getInventory(playerId, avatarId);
  const body = await (await post(`/avatars/${playerId}/${avatarId}/restore-skills`)).json() as { restored: boolean; reason: string };
  assert.deepEqual([body.restored, body.reason], [false, 'SKILL_CHOICE_PENDING']);
  assert.deepEqual(await getInventory(playerId, avatarId), before);
});

test('an unknown avatar: 404', async () => {
  assert.equal((await post('/avatars/nobody/nothing/restore-skills')).status, 404);
});

test('all avatars', async () => {
  const learned = await avatarWithSkills(2, true);
  await avatarWithSkills(2, false);
  const response = await post('/avatars/restore-skills');
  assert.equal(response.status, 200);
  const body = await response.json() as { restored: number; pending: number; withoutSkills: number };
  assert.ok(body.restored >= 1 && body.pending >= 1);
  const stored = await getInventory<AvatarInventory>(learned.playerId, learned.avatarId);
  assert.ok(stored!.spellbook.filter((entry) => entry.permanent).every((entry) => entry.uses === 2));
});
