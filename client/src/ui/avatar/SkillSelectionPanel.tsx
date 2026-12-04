import { useMemo, useState, type CSSProperties } from 'react';

import type { PersistedAvatar } from '../../api/http.js';
import { canMarkSkill, skillSelectionError, type SkillSelectionRule } from '@shared/permanentSkills';
import { skillPoolOfAvatar, skillSelectionCounter } from './skillSelection.js';
import { AcceptButton, BackButton } from '../common/WordButton.js';
import DecorativeEdgeFrame from '../game/blocks/DecorativeEdgeFrame.js';
import { PANEL_SIDE_PADDING } from '../game/blocks/decorativeFrameShared.js';
import { GAME_PANEL_BACKGROUND } from '../game/blocks/gamePanelBackground.js';
import { gameTooltipFrameStyle } from '../game/GameTooltip.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';
import SkillSelectionGrid from './SkillSelectionGrid.js';

/**
 * "Choose your skills" (D-081, Babuni 2026-12-04). After avatar creation the
 * player marks two racial and one role skill. An avatar without learned skills
 * (converted from before, or after a skill reset; a paid reset can open the
 * same panel later) marks any N = min(16, level + 2) of its pool. A tap marks
 * a skill, a second tap unmarks it; Accept works at exactly the right count.
 * At level 14 and up every skill is marked already and Accept confirms.
 * The server checks the choice again.
 */

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 30,
  display: 'grid',
  placeItems: 'center',
  padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))',
  boxSizing: 'border-box',
  // Darker than the other pickers: the overview card behind must not show through.
  background: 'rgba(8, 4, 2, 0.94)',
  pointerEvents: 'auto',
};

const panelStyle: CSSProperties = {
  position: 'relative',
  width: 'min(100%, 520px)',
  height: 'min(100%, 720px)',
  boxSizing: 'border-box',
  display: 'grid',
  gridTemplateRows: 'auto minmax(0, 1fr) auto',
  padding: 'clamp(26px, 6vw, 34px) 0 clamp(18px, 4vw, 26px)',
  background: GAME_PANEL_BACKGROUND,
  boxShadow: '0 18px 40px rgba(0, 0, 0, 0.55)',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
};

const headerStyle: CSSProperties = {
  position: 'relative',
  zIndex: 1,
  display: 'grid',
  justifyItems: 'center',
  gap: 4,
  padding: `0 ${PANEL_SIDE_PADDING} 10px`,
  textAlign: 'center',
};

const titleStyle: CSSProperties = {
  margin: 0,
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: 'clamp(1.1rem, 4.6vw, 1.4rem)',
  letterSpacing: '0.05em',
  color: '#ffcc66',
};

const noteStyle: CSSProperties = {
  margin: 0,
  fontSize: gameTooltipFrameStyle.fontSize,
  lineHeight: 1.4,
  opacity: 0.85,
};

const counterStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: 'clamp(0.85rem, 3.4vw, 1rem)',
  fontWeight: 700,
};

const bodyStyle: CSSProperties = {
  position: 'relative',
  zIndex: 1,
  minHeight: 0,
  overflowY: 'auto',
  scrollbarWidth: 'none',
  padding: `4px ${PANEL_SIDE_PADDING}`,
};

const footerStyle: CSSProperties = {
  position: 'relative',
  zIndex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 10,
  padding: `8px calc(${PANEL_SIDE_PADDING} + 14px) 0`,
};

const errorStyle: CSSProperties = {
  margin: 0,
  color: '#ff9a7a',
  fontSize: gameTooltipFrameStyle.fontSize,
};

export default function SkillSelectionPanel({
  avatar,
  rule,
  pending,
  error,
  onAccept,
  onBack,
}: {
  avatar: PersistedAvatar;
  rule: SkillSelectionRule;
  pending: boolean;
  error: string | null;
  onAccept: (skills: number[]) => void;
  /** Back to the avatars, without playing: the choice waits for the next visit. */
  onBack: () => void;
}) {
  const pool = useMemo(() => skillPoolOfAvatar(avatar), [avatar.race, avatar.role]);
  const everything = [...pool.racial, ...pool.role];
  // At level 14 and up the reset grants everything: all are marked already.
  const grantsAll = rule.kind === 'reset' && rule.count >= everything.length;
  const [marked, setMarked] = useState<number[]>(grantsAll ? everything : []);
  const racialMarked = marked.filter((id) => pool.racial.includes(id)).length;
  const roleMarked = marked.length - racialMarked;
  const valid = skillSelectionError(rule, pool, marked) === null;
  const avatarName = avatar.name.trim() || 'Your avatar';
  const title = rule.kind === 'creation' ? 'Choose your skills' : `Choose ${rule.count} skills`;
  const note = rule.kind === 'creation'
    ? `${avatarName} learns two skills of the ${avatar.race} and one of the ${avatar.role}. Learned skills are kept for good; their charges return every day.`
    : grantsAll
      ? `At level ${avatar.level} ${avatarName} knows every skill of the ${avatar.race} and the ${avatar.role}.`
      : `Skills are now learned for good, and their charges (${avatar.level} each at level ${avatar.level}) return every day at 03:00. Choose any ${rule.count} of the ${avatar.race} and ${avatar.role} skills.`;

  return (
    <div style={overlayStyle}>
      <section aria-label={title} data-skill-selection={rule.kind} role="dialog" style={panelStyle}>
        <DecorativeEdgeFrame regionLabel="Skills" zIndex={2} />
        <header style={headerStyle}>
          <p style={titleStyle}>{title}</p>
          <p style={noteStyle}>{note}</p>
          <p aria-live="polite" style={counterStyle}>{skillSelectionCounter(rule, racialMarked, roleMarked)}</p>
        </header>
        <div style={bodyStyle}>
          <SkillSelectionGrid
            canMark={(id) => !grantsAll && canMarkSkill(rule, pool, marked, id)}
            disabled={pending}
            marked={marked}
            onToggle={(id) => {
              if (grantsAll) {
                return;
              }
              playSfx(DEFAULT_BUTTON_SOUND);
              setMarked((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
            }}
            pool={pool}
          />
        </div>
        <div style={footerStyle}>
          <BackButton disabled={pending} onClick={onBack} pressKey="skill-selection-back" />
          {error ? <p role="alert" style={errorStyle}>{error}</p> : <span />}
          <AcceptButton
            ariaLabel={grantsAll ? 'Accept all skills' : 'Accept these skills'}
            disabled={pending || !valid}
            onClick={() => onAccept(marked)}
            pressKey="skill-selection-accept"
          />
        </div>
      </section>
    </div>
  );
}
