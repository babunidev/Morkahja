/** The difficulty triangles' tooltip (D-078), kept true to the server's rules. */

const DEATH_ENCOUNTER_ID = 1;
const LEVEL_UP_ENCOUNTER_ID = 2;

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/** The tooltip's words, kept true to the server's rules. */
export function difficultyTooltipLines({
  difficulty,
  rare,
  authoredDifficulty,
  rewardAmount,
  encounterId,
}: {
  difficulty: number;
  rare: boolean;
  authoredDifficulty?: number;
  rewardAmount?: number;
  encounterId: number;
}): { title: string; lines: string[] } {
  const lines: string[] = [];
  if (rare) {
    lines.push(`Raised from ${authoredDifficulty ?? difficulty - 1}: this appearance is rare, with one more reward.`);
  }
  const needs = `Needs ${plural(difficulty, 'solution')}`;
  const systemEncounter = encounterId === DEATH_ENCOUNTER_ID || encounterId === LEVEL_UP_ENCOUNTER_ID;
  if (!systemEncounter && rewardAmount !== undefined && rewardAmount > 0) {
    lines.push(`${needs}; a success gives ${plural(rewardAmount, 'reward')}.`);
  } else {
    lines.push(`${needs}.`);
  }
  lines.push('Items, skills or dice, in any mix.');
  return { title: rare ? `Difficulty ${difficulty} · rare` : `Difficulty ${difficulty}`, lines };
}
