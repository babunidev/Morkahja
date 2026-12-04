import type { CSSProperties } from 'react';

import {
  SKILL_FAMILIES,
  skillCategoryName,
  skillFamilyOf,
  type SkillPool,
} from '@shared/permanentSkills';
import { assetUrl } from '../../assetUrl.js';
import { gameSolutions } from '../../data/gameContent.js';
import { SolutionImage } from '../common/SolutionFrame.js';
import { protectedImageProps, preventImageContextMenu } from '../protectedImage.js';
import { TooltipDivider, useGameTooltip, type GameTooltipContent } from '../game/GameTooltip.js';

/**
 * The skill grid (D-081, Babuni 2026-12-04), one for avatar creation, a skill
 * reset and the level-up: the avatar's sixteen racial and role skills grouped
 * by family (Combat, Trick, Aid, Social), the category under each icon, the
 * usual tooltips. A marked skill gets a golden ring; a learned one, at a
 * level-up, stays visible but cannot be chosen.
 */

const SOLUTION_IMAGE_ROOT = assetUrl('/game/solutionimages');
const ICON_SIZE = 'clamp(44px, 12vw, 56px)';

interface SkillRecord {
  mSolutionID: number;
  mSolutionIconName: string;
  mSolutionName: string;
  mSolutionText?: string;
  mSolutionType: number;
}

const familyStyle: CSSProperties = {
  display: 'grid',
  gap: 6,
};

const familyTitleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: 'clamp(0.9rem, 3.6vw, 1.05rem)',
  letterSpacing: '0.06em',
  color: '#ffcc66',
  textAlign: 'center',
};

const rowStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: 'clamp(6px, 2vw, 12px)',
};

function skillButtonStyle(marked: boolean, learned: boolean, selectable: boolean): CSSProperties {
  return {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 3,
    width: `calc(${ICON_SIZE} + 18px)`,
    padding: 0,
    border: 0,
    background: 'transparent',
    color: '#f7efe0',
    fontFamily: 'Georgia, serif',
    cursor: selectable || marked ? 'pointer' : 'default',
    opacity: learned ? 0.42 : selectable || marked ? 1 : 0.6,
    WebkitTouchCallout: 'none',
    userSelect: 'none',
  };
}

function iconStyle(marked: boolean): CSSProperties {
  return {
    display: 'block',
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: '50%',
    objectFit: 'cover',
    boxShadow: marked
      ? '0 0 0 3px #ffdf8a, 0 0 16px rgba(255, 204, 102, 0.85)'
      : '0 4px 10px rgba(0, 0, 0, 0.5)',
    transform: marked ? 'scale(1.06)' : 'scale(1)',
    transition: 'box-shadow 160ms ease, transform 160ms ease',
  };
}

const categoryStyle: CSSProperties = {
  fontSize: 'clamp(0.62rem, 2.6vw, 0.72rem)',
  lineHeight: 1.1,
  textAlign: 'center',
  color: '#e8d9bf',
};

const tooltipTitleStyle: CSSProperties = { margin: 0, color: '#ffcc66', fontWeight: 700 };
const tooltipMetaStyle: CSSProperties = { margin: 0, color: '#ffcc66' };
const tooltipTextStyle: CSSProperties = { margin: 0, color: '#f7efe0' };

export function SkillSelectionGrid({
  pool,
  marked,
  learned = [],
  canMark,
  onToggle,
  disabled = false,
}: {
  pool: SkillPool;
  marked: readonly number[];
  /** Already learned (level-up): shown, never chosen. */
  learned?: readonly number[];
  /** Whether this skill may be marked next. */
  canMark: (solutionId: number) => boolean;
  onToggle: (solutionId: number) => void;
  disabled?: boolean;
}) {
  const tips = useGameTooltip();
  const solutions = gameSolutions() as Record<string, SkillRecord | undefined>;
  const role = new Set(pool.role);
  const skills = [...pool.racial, ...pool.role].flatMap((id) => {
    const record = solutions[String(id)];
    return record ? [record] : [];
  });

  function tooltipFor(skill: SkillRecord): GameTooltipContent {
    const text = skill.mSolutionText?.trim();
    return {
      key: `skill-choice-${skill.mSolutionID}`,
      shellStyle: { width: 210, maxWidth: 210 },
      body: (
        <>
          <p style={tooltipTitleStyle}>{skill.mSolutionName}</p>
          <TooltipDivider />
          <p style={tooltipMetaStyle}>
            {skillCategoryName(skill.mSolutionType)} · {role.has(skill.mSolutionID) ? 'Role skill' : 'Racial skill'}
          </p>
          {text ? <p style={tooltipTextStyle}>{text}</p> : null}
        </>
      ),
    };
  }

  return (
    <div style={{ display: 'grid', gap: 'clamp(10px, 3vw, 16px)', position: 'relative' }}>
      {SKILL_FAMILIES.map(({ family }) => {
        const members = skills.filter((skill) => skillFamilyOf(skill.mSolutionType) === family);
        if (members.length === 0) {
          return null;
        }
        return (
          <section aria-label={family} key={family} style={familyStyle}>
            <p style={familyTitleStyle}>{family}</p>
            <div style={rowStyle}>
              {members.map((skill) => {
                const id = skill.mSolutionID;
                const isMarked = marked.includes(id);
                const isLearned = learned.includes(id);
                const selectable = !disabled && !isLearned && (isMarked || canMark(id));
                return (
                  <button
                    aria-label={`${skill.mSolutionName}, ${skillCategoryName(skill.mSolutionType)}${isLearned ? ', learned' : ''}`}
                    aria-pressed={isMarked}
                    data-skill-choice={id}
                    data-skill-marked={isMarked ? '' : undefined}
                    disabled={disabled || isLearned}
                    key={id}
                    onClick={() => {
                      if (tips.consumeLongPressActivation() || !selectable) {
                        return;
                      }
                      onToggle(id);
                    }}
                    onContextMenu={preventImageContextMenu}
                    style={skillButtonStyle(isMarked, isLearned, selectable)}
                    type="button"
                    {...tips.bindTooltip(() => tooltipFor(skill))}
                  >
                    <SolutionImage
                      alt=""
                      aria-hidden="true"
                      {...protectedImageProps}
                      src={`${SOLUTION_IMAGE_ROOT}/${skill.mSolutionIconName}.webp`}
                      style={iconStyle(isMarked)}
                    />
                    <span style={categoryStyle}>
                      {skillCategoryName(skill.mSolutionType)}
                      {role.has(id) ? <><br />role</> : null}
                      {isLearned ? <><br />learned</> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      {tips.layer}
    </div>
  );
}

export default SkillSelectionGrid;
