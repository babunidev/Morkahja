import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import { getAvatar, getPlayer, setAvatar } from '../db/postgresDocumentStore.js';
import { BotAccountError, deriveBotKey, isValidBotKey, registerBotAccount } from './botAccountService.js';
import { ensureAvatar } from './encounterGenerator.js';
import { loadInventory, persistInventory } from './inventoryService.js';
import { savePlayerAvatar } from './playerService.js';
import { saveEncounterRoom } from './roomPersistence.js';
import { createRoom, leaveAllRoomsForPlayer, submitChoice, submitContinue } from './roomService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// D-080 (Babuni, 2026-12-04): bots keep a fixed level and are never changed by play.

process.env.MORKAHJA_BOT_KEY = 'test-bot-key-0123456789';
const KEY = process.env.MORKAHJA_BOT_KEY;

assert.equal(isValidBotKey(KEY), true);
assert.equal(isValidBotKey('wrong'), false);
assert.equal(isValidBotKey(undefined), false);
assert.equal(deriveBotKey('postgres://a').length, 64);
assert.notEqual(deriveBotKey('postgres://a'), deriveBotKey('postgres://b'));

const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const session = await bootstrapTestSession(
  identity,
  JSON.stringify(identity.publicKey.export({ format: 'jwk' })),
  `bot-account-${Date.now()}`,
);
const avatarId = `avatar-bot-${Date.now()}`;
await savePlayerAvatar(session.playerId, {
  id: avatarId, name: 'Bot', race: 'Rokur', role: 'Warrior',
  portrait: 'm_portrait_rokur_warrior', frame: 'm_frame_01', createdAt: Date.now(),
});
await ensureAvatar(session.playerId, avatarId, {
  id: avatarId, name: 'Bot', profile: { raceRewardType: 40, roleRewardType: 37 },
} as never);

await assert.rejects(registerBotAccount(session.playerId, 'wrong', 5), (error: unknown) =>
  error instanceof BotAccountError && error.code === 'INVALID_BOT_KEY');
await assert.rejects(registerBotAccount(session.playerId, KEY, 0), (error: unknown) =>
  error instanceof BotAccountError && error.code === 'INVALID_LEVEL');
await assert.rejects(registerBotAccount(session.playerId, KEY, 5.5), (error: unknown) =>
  error instanceof BotAccountError && error.code === 'INVALID_LEVEL');
assert.equal((await getPlayer<{ bot?: unknown }>(session.playerId))?.bot, undefined, 'refused calls mark nothing');

// A new avatar from the creation screen's path waits for its skill choice (D-081).
await setAvatar(session.playerId, avatarId, { skillSelection: { kind: 'creation' } } as never, { merge: true });
assert.deepEqual(await registerBotAccount(session.playerId, KEY, 7), { fixedLevel: 7, avatarsSet: 1 });
assert.deepEqual((await getPlayer<{ bot?: unknown }>(session.playerId))?.bot, { fixedLevel: 7 });
const marked = await getAvatar<{ level: number; experience: number; skillSelection?: unknown; inventory?: { spellbook: Array<{ permanent?: boolean; uses: number }> } }>(session.playerId, avatarId);
assert.equal(marked?.level, 7);
assert.equal(marked?.experience, 0);
// D-081: a bot chooses its skills at random without the screen: min(16, 7 + 2) = 9, full charges.
assert.equal(marked?.skillSelection, null);
const botSkills = marked?.inventory?.spellbook.filter((entry) => entry.permanent) ?? [];
assert.equal(botSkills.length, 9);
assert.ok(botSkills.every((entry) => entry.uses === 7));

const startInventory = {
  spellbook: [{ solutionId: 10001, solutionType: 1, uses: 2 }],
  items: [{ solutionId: 10005, solutionType: 6, uses: 2 }],
  essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
};

async function playOnce(roll: number, slotAction: 'A' | 'dice'): Promise<void> {
  await leaveAllRoomsForPlayer(session.playerId);
  await persistInventory(session.playerId, avatarId, startInventory);
  let room = await createRoom(session.playerId, avatarId);
  const slotIndex = room.participants[0]!.slotIndex;
  room = {
    ...room,
    activeEncounterSnapshot: { ...room.activeEncounterSnapshot, encounterDifficulty: 2, actionReadyAt: Date.now() - 1 },
    slotEncounterSnapshots: room.slotEncounterSnapshots.map((snapshot, index) => ({
      ...snapshot,
      encounterDifficulty: 2,
      primarySolutionA: 10001,
      secondarySolutionTypeA: 1,
      rollPrimaryA: index === slotIndex ? roll : 50,
      rollDice: index === slotIndex ? roll : 50,
      extraRolls: undefined,
      actionReadyAt: Date.now() - 1,
    })) as unknown as EncounterRoom['slotEncounterSnapshots'],
    updatedAt: Date.now(),
  };
  await saveEncounterRoom(room);
  const afterChoice = await submitChoice(session.playerId, avatarId, slotAction);
  const me = afterChoice.participants.find((entry) => entry.avatarId === avatarId);
  assert.deepEqual(me?.preparedResult?.rewards ?? [], [], `roll ${roll}: no rewards`);
  assert.deepEqual(me?.preparedResult?.lostInventorySolutions ?? [], [], `roll ${roll}: no losses`);
  const after = await submitContinue(session.playerId, avatarId);
  assert.notEqual(after.roomState, 'system_event', `roll ${roll}: no Level Up or Atranor`);
  const inventory = await loadInventory(session.playerId, avatarId);
  assert.deepEqual(
    { spellbook: inventory.spellbook, items: inventory.items, essences: inventory.essences },
    startInventory,
    `roll ${roll}: inventory unchanged, skill charges included`,
  );
  const avatar = await getAvatar<{ level: number; experience: number; status?: string }>(session.playerId, avatarId);
  assert.equal(avatar?.level, 7, `roll ${roll}: level kept`);
  assert.equal(avatar?.experience, 0, `roll ${roll}: no experience`);
  assert.equal(avatar?.status ?? 'active', 'active');
}

// A success with the skill (rewards, spent charges), and a Misery (losses, death path).
await playOnce(96, 'A');
await playOnce(1, 'A');
await playOnce(1, 'dice');
await leaveAllRoomsForPlayer(session.playerId);
console.log('botAccount.test: ok');
process.exit(0);
