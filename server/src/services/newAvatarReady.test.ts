import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import { normalizeEquipmentSlots } from '@shared/equipment.js';
import { getAvatar, getInventory, setPlayer } from '../db/postgresDocumentStore.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';
import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { avatarHeldSpecializationTypes, toPersistedAvatarDto } from './avatarPresentation.js';
import { chooseAvatarSkills, skillPoolForAvatar } from './permanentSkillService.js';
import { savePlayerAvatar } from './playerService.js';
import { chooseAvatarSpecialization } from './specializationService.js';

// A new avatar is ready to accept (D-092): a fitting specialization and two items.
const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const { playerId } = await bootstrapTestSession(
  identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), `new-avatar-ready-${Date.now()}`,
);
await setPlayer(playerId, { currencies: { yellow_red_gem: 5 } } as never, { merge: true });

async function newAvatar(id: string): Promise<{ avatar: AvatarDocument; before: AvatarInventory; held: number[] }> {
  await savePlayerAvatar(
    playerId, { id, name: 'Lyra', race: 'Verdani', role: 'Rogue', portrait: 'avatar_10.webp', frame: 'frame_1.webp' }, { viaCreation: true },
  );
  const before = (await getInventory<AvatarInventory>(playerId, id))!;
  const pool = skillPoolForAvatar((await getAvatar<AvatarDocument>(playerId, id))!);
  await chooseAvatarSkills(playerId, id, [...pool.racial.slice(0, 2), pool.role[0]!]);
  const avatar = (await getAvatar<AvatarDocument>(playerId, id))!;
  return { avatar, before, held: avatarHeldSpecializationTypes(avatar.inventory) };
}

const { avatar, before, held } = await newAvatar('ready');
assert.ok(held.includes(avatar.specialization!));
assert.equal(toPersistedAvatarDto(avatar)?.specializationPreselected, true);
const after = (await getInventory<AvatarInventory>(playerId, 'ready'))!;
const slots = normalizeEquipmentSlots(after.equipped);
assert.ok(slots.every((id) => id !== null), 'both slots are filled');
assert.notEqual(slots[0], slots[1]);
const uses = (inventory: AvatarInventory, id: number): number => inventory.items.find((item) => item.solutionId === id)?.uses ?? 0;
for (const id of slots as number[]) {
  assert.equal(uses(after, id), uses(before, id) + 1, 'the slot adds its one charge');
}

// Accepting it and picking another are both the free first choice, and use up no free change.
const free = toPersistedAvatarDto(avatar)!.specializationFreeChanges;
const accepted = await chooseAvatarSpecialization(playerId, 'ready', avatar.specialization!);
assert.deepEqual([accepted.spent, accepted.freeChanges], [0, free]);
assert.equal(toPersistedAvatarDto((await getAvatar<AvatarDocument>(playerId, 'ready'))!)?.specializationPreselected, undefined);

const second = await newAvatar('other');
const another = second.held.find((type) => type !== second.avatar.specialization);
assert.ok(another !== undefined, 'the test avatar has skills of two types');
const changed = await chooseAvatarSpecialization(playerId, 'other', another);
assert.deepEqual([changed.specialization, changed.spent, changed.freeChanges], [another, 0, free]);
assert.equal(changed.currencies?.yellow_red_gem, 5);

console.log('newAvatarReady.test.ts passed');
