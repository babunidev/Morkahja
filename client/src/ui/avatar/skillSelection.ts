import type { PersistedAvatar } from '../../api/http.js';
import {
  RACE_SKILL_REWARD_TYPE,
  ROLE_SKILL_REWARD_TYPE,
  skillPoolFor,
  type SkillSelectionRule,
  type SkillSolutionRecord,
} from '@shared/permanentSkills';
import { gameSolutions } from '../../data/gameContent.js';

/** Choose your skills (D-081): the pool and the counter of the selection screen. */

/** The avatar's pool, from its race and role and the game content. */
export function skillPoolOfAvatar(avatar: Pick<PersistedAvatar, 'race' | 'role'>) {
  const solutions = Object.values(gameSolutions() as Record<string, SkillSolutionRecord | undefined>);
  return skillPoolFor(RACE_SKILL_REWARD_TYPE[avatar.race], ROLE_SKILL_REWARD_TYPE[avatar.role], solutions);
}

/** What the counter says: "Racial 1/2 · Role 0/1" at creation, otherwise how many are left. */
export function skillSelectionCounter(rule: SkillSelectionRule, racialMarked: number, roleMarked: number): string {
  if (rule.racial !== undefined && rule.role !== undefined) {
    return `Racial ${racialMarked}/${rule.racial} · Role ${roleMarked}/${rule.role}`;
  }
  const left = rule.count - racialMarked - roleMarked;
  return left === 0 ? 'All chosen' : `${left} left to choose`;
}

