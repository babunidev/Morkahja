import type { PersistedAvatar } from '../../api/http.js';
import {
  RACE_SKILL_REWARD_TYPE,
  ROLE_SKILL_REWARD_TYPE,
  skillPoolFor,
  type SkillSolutionRecord,
} from '@shared/permanentSkills';
import { gameSolutions } from '../../data/gameContent.js';

/** Choose N skills (D-081): the pool and the heading of the selection screen. */

/** The avatar's pool, from its race and role and the game content. */
export function skillPoolOfAvatar(avatar: Pick<PersistedAvatar, 'race' | 'role'>) {
  const solutions = Object.values(gameSolutions() as Record<string, SkillSolutionRecord | undefined>);
  return skillPoolFor(RACE_SKILL_REWARD_TYPE[avatar.race], ROLE_SKILL_REWARD_TYPE[avatar.role], solutions);
}

/** What the counter says: "Racial 1/2 · Role 0/1" at creation, otherwise how many are left. */


/**
 * The selection screen's only heading, counting down as skills are marked:
 * "Choose 3 skills", "Choose 1 skill", then "Ready" (Babuni, 2026-12-04).
 */
export function chooseSkillsTitle(remaining: number): string {
  if (remaining <= 0) {
    return 'Ready';
  }
  return `Choose ${remaining} ${remaining === 1 ? 'skill' : 'skills'}`;
}
