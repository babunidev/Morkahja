import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { SFX_PLAYBACK_SCALE } from './audioVolume.js';
import {
  ADD_ITEM_SOUNDS,
  ADD_SKILL_SOUNDS,
  BACKPACK_SOUND,
  CALL_FOR_HELP_SOUND,
  ESSENCE_DEITY_SOUNDS,
  FOOTER_MENU_PLAYBACK_SCALE,
  REWARD_PLAYBACK_SCALE,
  VOICE_LOUDNESS_LUFS,
  VOICE_MAX_BOOST,
  VOICE_TARGET_LUFS,
  voiceGain,
  ADD_ITEM_SOUNDS as ADD_ITEM_SOUNDS_FOR_GAIN,
  ADD_SKILL_SOUNDS as ADD_SKILL_SOUNDS_FOR_GAIN,
  ESSENCE_DEITY_SOUNDS as ESSENCE_DEITY_SOUNDS_FOR_GAIN,
  LOSE_ESSENCE_SOUNDS as LOSE_ESSENCE_SOUNDS_FOR_GAIN,
  SOLUTION_PLAYBACK_SCALE,
  SOLUTION_SOUNDS,
  pickSolutionSound,
  LOSE_ESSENCE_SOUNDS,
  SKILLBOOK_SOUND,
  pickLossSound,
  pickPickupSound,
  rewardPickupKind,
  rewardVoice,
} from './sfx.js';

const sfxDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/UI/SFX');

function fileName(url: string): string {
  return url.slice(url.lastIndexOf('/') + 1);
}

assert.equal(SFX_PLAYBACK_SCALE, 0.9);
assert.equal(SOLUTION_PLAYBACK_SCALE, 0.9);
assert.equal(REWARD_PLAYBACK_SCALE, 0.9);
assert.equal(FOOTER_MENU_PLAYBACK_SCALE, 0.9);

assert.deepEqual(ADD_ITEM_SOUNDS.map(fileName), ['addItem1.mp3', 'addItem2.mp3', 'addItem3.mp3']);
assert.deepEqual(ADD_SKILL_SOUNDS.map(fileName), ['addSkill1.mp3', 'addSkill2.mp3', 'addSkill4.mp3']);

assert.equal(pickPickupSound('item', () => 0), ADD_ITEM_SOUNDS[0]);
assert.equal(pickPickupSound('item', () => 0.999), ADD_ITEM_SOUNDS[2]);
assert.equal(pickPickupSound('skill', () => 0), ADD_SKILL_SOUNDS[0]);
assert.equal(pickPickupSound('skill', () => 0.999), ADD_SKILL_SOUNDS[2]);
assert.equal(pickPickupSound('item', () => 1), ADD_ITEM_SOUNDS[2]);
assert.equal(rewardPickupKind(1), 'skill');
assert.equal(rewardPickupKind(2), 'item');
assert.equal(rewardPickupKind(3), 'item');
assert.equal(rewardPickupKind(0), 'item');

assert.deepEqual(
  LOSE_ESSENCE_SOUNDS.map(fileName),
  ['looseEssence1.mp3', 'looseEssence2.mp3', 'looseEssence3.mp3', 'looseEssence4.mp3'],
);
assert.equal(pickLossSound(3, 15, () => 0), LOSE_ESSENCE_SOUNDS[0]);
assert.equal(pickLossSound(3, 15, () => 0.999), LOSE_ESSENCE_SOUNDS[3]);
assert.equal(pickLossSound(3, 15, () => 1), LOSE_ESSENCE_SOUNDS[3]);
assert.equal(pickLossSound(3, 77, () => 0), null);
assert.equal(pickLossSound(1, 15, () => 0), null);
assert.equal(pickLossSound(2, 15, () => 0), null);

const solutionsPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../server/game/solutiondata.json',
);
const solutions = JSON.parse(readFileSync(solutionsPath, 'utf8')) as Record<string, {
  mSolutionID: number;
  mSolutionInventoryType: number;
  mSolutionName: string;
  mSolutionType: number;
}>;

function deityToken(name: string): string {
  return name.replace(/['’]s\b/g, '').split(/\s+/)[0] ?? '';
}

const deityEssences = Object.values(solutions).filter((solution) => (
  solution.mSolutionInventoryType === 3 && solution.mSolutionType === 15
));
assert.equal(deityEssences.length, 12);
for (const essence of deityEssences) {
  const expected = `essence${deityToken(essence.mSolutionName)}.mp3`;
  assert.equal(
    fileName(ESSENCE_DEITY_SOUNDS[essence.mSolutionID] ?? ''),
    expected,
    `${essence.mSolutionID} ${essence.mSolutionName}`,
  );
}
assert.equal(Object.keys(ESSENCE_DEITY_SOUNDS).length, deityEssences.length);
assert.equal(fileName(rewardVoice(3, 10010, () => 0)), 'essenceAeriel.mp3');
assert.equal(fileName(rewardVoice(3, 10015, () => 0)), 'addItem1.mp3');
assert.equal(fileName(rewardVoice(1, 10001, () => 0)), 'addSkill1.mp3');

assert.deepEqual(
  SOLUTION_SOUNDS.map(fileName),
  [1, 2, 3, 4, 5, 6, 7, 8].map((index) => `solution${index}.mp3`),
);
assert.equal(pickSolutionSound(() => 0), SOLUTION_SOUNDS[0]);
assert.equal(pickSolutionSound(() => 0.999), SOLUTION_SOUNDS[7]);
assert.equal(pickSolutionSound(() => 1), SOLUTION_SOUNDS[7]);

assert.equal(fileName(BACKPACK_SOUND), 'backpack.mp3');
assert.equal(fileName(SKILLBOOK_SOUND), 'sfx_skillbookbutton_press.mp3');
assert.equal(fileName(CALL_FOR_HELP_SOUND), 'callforhelp.mp3');

for (const url of [
  ...ADD_ITEM_SOUNDS,
  ...ADD_SKILL_SOUNDS,
  ...LOSE_ESSENCE_SOUNDS,
  ...Object.values(ESSENCE_DEITY_SOUNDS),
  BACKPACK_SOUND,
  SKILLBOOK_SOUND,
  CALL_FOR_HELP_SOUND,
  ...SOLUTION_SOUNDS,
]) {
  const bytes = readFileSync(path.join(sfxDir, fileName(url)));
  assert.ok(bytes.length > 1000, `${fileName(url)} is missing or empty`);
  assert.equal(bytes.subarray(0, 3).toString('latin1'), 'ID3', `${fileName(url)} is not an mp3`);
}

// Every pickup and loss line is levelled (2026-12-03): measured, and brought to the target.
for (const src of [...ADD_ITEM_SOUNDS_FOR_GAIN, ...ADD_SKILL_SOUNDS_FOR_GAIN, ...Object.values(ESSENCE_DEITY_SOUNDS_FOR_GAIN), ...LOSE_ESSENCE_SOUNDS_FOR_GAIN]) {
  const file = src.slice(src.lastIndexOf('/') + 1);
  assert.ok(file in VOICE_LOUDNESS_LUFS, `${file} has a measured loudness`);
  const levelled = VOICE_LOUDNESS_LUFS[file]! + 20 * Math.log10(voiceGain(src));
  assert.ok(levelled <= VOICE_TARGET_LUFS + 0.01, `${file} is not above the target`);
  assert.ok(voiceGain(src) <= VOICE_MAX_BOOST);
}
assert.ok(voiceGain('/UI/SFX/essenceAerisara.mp3') < 0.35, 'the loudest essence drops by about 10 dB');
assert.equal(voiceGain('/UI/SFX/sfx_button_press.mp3'), 1, 'other sounds are unchanged');
