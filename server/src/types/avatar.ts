import type { EncounterSnapshot } from './encounterSnapshot.js';

export interface InventoryItem {
  solutionId: number;
  solutionType: number;
  uses: number;
  /** A learned racial or role skill (D-081): stays at zero charges, never removed. */
  permanent?: boolean;
}

export interface AvatarInventory {
  spellbook: InventoryItem[];
  items: InventoryItem[];
  essences: InventoryItem[];
  /** The two equipment slots (D-056): solution ids or null. Absent on older inventories. */
  equipped?: (number | null)[];
  /** Per slot, the item that becomes active at the next encounter, or null (D-085). */
  pendingEquipped?: (number | null)[];
  /** The player's last chosen alternative per solution category (D-087). */
  rememberedSolutions?: Record<string, number>;
  /** The restoration day (`skillRestoreDay`) the permanent skills were last filled for (D-081). */
  skillsRestoredOn?: string;
}

export interface AvatarProfile {
  /** Reward type used for role-based spellbook initialization. */
  roleRewardType?: 37 | 38 | 39;
  /** Reward type used for race-based spellbook initialization. */
  raceRewardType?: 40 | 41 | 42 | 43;
  /** Achievement rank title shown before the avatar name in-game. */
  displayTitle?: string | null;
}

export interface AvatarDocumentProgression {
  /** Last completed encounter id — drives follow-chain on next create. */
  lastEncounterId?: number;
  [key: string]: unknown;
}

export type AvatarLifeStatus = 'active' | 'failed' | 'deceased';

export interface AvatarPreDeathSnapshot {
  level: number;
  experience: number;
  inventory: AvatarInventory;
  progression: AvatarDocumentProgression;
  lastPlayedAt?: number;
  failedAt: number;
}

/**
 * Avatar document at `/players/{playerId}/avatars/{avatarId}`.
 * Active encounter snapshot lives in the `activeEncounter/current` subdocument.
 */
export interface AvatarDocument {
  id?: string;
  name?: string;
  race?: 'Rokur' | 'Verdani' | 'Aevis' | 'Grimnir';
  role?: 'Mage' | 'Warrior' | 'Rogue';
  level?: number;
  experience?: number;
  portrait?: string;
  frame?: string;
  createdAt?: number;
  lastPlayedAt?: number;
  /** Living avatars default to active when omitted. */
  status?: AvatarLifeStatus;
  /** A fallen avatar that came back as the same soul: the new avatar's id (D-091). */
  returnedAs?: string;
  /** Captured on Atranor Misery/Hardship before the player chooses sacrifice or final death. */
  preDeathSnapshot?: AvatarPreDeathSnapshot;
  /** Denormalized cache only; authoritative inventory lives in inventory/current. */
  inventory?: AvatarInventory;
  profile: AvatarProfile;
  progression: AvatarDocumentProgression;
  /** The skill type the avatar is good at: +1 to its skills' rolls (D-056). */
  specialization?: number | null;
  /** The game chose the specialization (D-092); the player's first choice is still open and free. */
  specializationPreselected?: boolean;
  /** Specialization types the avatar has held a skill of (Babuni, 2026-11-26). */
  specializationTypesSeen?: number[];
  /** Free specialization changes earned by new skill types, not used yet. */
  specializationFreeChanges?: number;
  /**
   * A skill choice the avatar still has to make (D-081): `creation` for a new
   * avatar (two racial, one role), `reset` for a converted avatar or a skill
   * reset (any min(16, level + 2)). Absent or null: none pending.
   */
  skillSelection?: { kind: 'creation' | 'reset' } | null;
  /** Enables character recreation after death-loop failure. */
  editMode?: boolean;
  /** Optional denormalized pointer; authoritative data is in subcollection. */
  activeEncounter?: EncounterSnapshot | null;
}
