import { createEncounterRollSnapshot } from '../engine/encounterResolver.js';
import type {
  EncounterRollSnapshot,
  SelectedEncounterAction,
} from '../engine/encounterResolver.js';
import type {
  EncounterData,
} from '../engine/types.js';

export type EncounterSnapshotState =
  | 'created'
  | 'active'
  | 'resolving'
  | 'resolved';

export type EncounterFollowMode = 'follow' | 'random' | 'system';

export interface PreparedEncounter {
  encounterId: number;
  followMode: EncounterFollowMode;
}

/** Authoritative server-side encounter fate snapshot stored in persistence. */
export interface EncounterSnapshot {
  snapshotId: string;
  /** Legacy owner fields; room-owned snapshots use roomId as authority. */
  playerId: string;
  avatarId: string;
  /** When set, the encounter is owned by an EncounterRoom. */
  roomId?: string;
  encounterId: number;

  // Metadata copied from the selected encounter definition at creation time.
  encounterType: EncounterData['mEncounterType'];
  encounterExpansion: EncounterData['mEncounterExpansion'];
  encounterRewardType: EncounterData['mEncounterRewardType'];
  encounterRewardAmount: number;
  /** Effective difficulty of this appearance: authored, +1 when rare (D-078). */
  encounterDifficulty: EncounterData['mEncounterDifficulty'];
  /** Rolled once when the appearance was prepared (D-078). Absent on older snapshots: normal. */
  rare?: boolean;
  /** The catalog difficulty, before a rare appearance raised it. Absent on older snapshots. */
  authoredDifficulty?: number;
  encounterFollow: number;
  encounterImageName: string;
  encounterTitle: string;
  encounterText: string;

  // Slot requirements copied from static data for replay-safe resolution.
  primarySolutionA: EncounterData['mEncounterSolutiuonA'];
  primarySolutionB: EncounterData['mEncounterSolutiuonB'];
  primarySolutionC: EncounterData['mEncounterSolutiuonC'];
  primarySolutionD: EncounterData['mEncounterSolutiuonD'];
  secondarySolutionTypeA: EncounterData['mEncounterSolutiuonTypeA'];
  secondarySolutionTypeB: EncounterData['mEncounterSolutiuonTypeB'];
  secondarySolutionTypeC: EncounterData['mEncounterSolutiuonTypeC'];
  secondarySolutionTypeD: EncounterData['mEncounterSolutiuonTypeD'];

  // Immutable precomputed rolls.
  rollA: number;
  rollB: number;
  rollC: number;
  rollD: number;
  rollPrimaryA: number;
  rollPrimaryB: number;
  rollPrimaryC: number;
  rollPrimaryD: number;
  rollSecondaryA: number;
  rollSecondaryB: number;
  rollSecondaryC: number;
  rollSecondaryD: number;
  rollE: number;
  /** Rolls for further copies of a slot in a solution set; absent on older snapshots. */
  extraRolls?: EncounterRollSnapshot['extraRolls'];
  /** Further dice faces after rollE. Absent: the first die fills every gap. */
  diceFillRolls?: EncounterRollSnapshot['diceFillRolls'];
  /**
   * Stored rolls are the uncapped total. Snapshots without this flag still
   * hold a retired 1–100 roll that is replaced when the choice is committed.
   */
  rollTotals?: boolean;

  // Rewards are selected at encounter creation, then conditionally granted.
  rewardIds: number[];
  prosperityRewardId: number | null;
  /** Level-up only (D-049): the three rewards the player chooses one of. Absent on older snapshots. */
  levelUpChoiceIds?: number[];

  resolved: boolean;
  state: EncounterSnapshotState;
  createdAt: number;
  /** Earliest timestamp when player actions are accepted for this encounter. */
  actionReadyAt?: number;
  preparedEncounter: PreparedEncounter;

  /** Server-authoritative lore gem roll; set when the encounter becomes active. */
  loreGemOffer?: {
    eligible: boolean;
    claimableAt: number | null;
    offeredAt: number;
    durationMs: number;
  };
}

/** Client-submitted action; server maps to resolver input. */
export type PlayerEncounterAction =
  | ({ type: 'primaryA' } & SolutionSetChoice)
  | ({ type: 'secondaryB' } & SolutionSetChoice)
  | ({ type: 'primaryC' } & SolutionSetChoice)
  | ({ type: 'secondaryD' } & SolutionSetChoice)
  | { type: 'dice' };

/**
 * A solution set chosen one solution at a time (the slot repeats for each
 * copy), finished by the dice when `diceFill` is set. Absent: the action's
 * slot alone, as many copies as the encounter needs (older clients, bots).
 */
export interface SolutionSetChoice {
  picks?: ('A' | 'B' | 'C' | 'D')[];
  diceFill?: boolean;
}

function setChoiceFields(action: SolutionSetChoice): SolutionSetChoice {
  return action.picks ? { picks: [...action.picks], diceFill: action.diceFill === true } : {};
}

export function encounterToSnapshotFields(
  encounter: EncounterData,
): Pick<
  EncounterSnapshot,
  | 'encounterType'
  | 'encounterExpansion'
  | 'encounterRewardType'
  | 'encounterRewardAmount'
  | 'encounterDifficulty'
  | 'encounterFollow'
  | 'encounterImageName'
  | 'encounterTitle'
  | 'encounterText'
  | 'primarySolutionA'
  | 'primarySolutionB'
  | 'primarySolutionC'
  | 'primarySolutionD'
  | 'secondarySolutionTypeA'
  | 'secondarySolutionTypeB'
  | 'secondarySolutionTypeC'
  | 'secondarySolutionTypeD'
> {
  return {
    encounterType: encounter.mEncounterType,
    encounterExpansion: encounter.mEncounterExpansion,
    encounterRewardType: encounter.mEncounterRewardType,
    encounterRewardAmount: encounter.mEncounterRewardAmount,
    encounterDifficulty: encounter.mEncounterDifficulty,
    encounterFollow: encounter.mEncounterFollow,
    encounterImageName: encounter.mEncounterImageName,
    encounterTitle: encounter.mEncounterTitle,
    encounterText: encounter.mEncounterText,
    primarySolutionA: encounter.mEncounterSolutiuonA,
    primarySolutionB: encounter.mEncounterSolutiuonB,
    primarySolutionC: encounter.mEncounterSolutiuonC,
    primarySolutionD: encounter.mEncounterSolutiuonD,
    secondarySolutionTypeA: encounter.mEncounterSolutiuonTypeA,
    secondarySolutionTypeB: encounter.mEncounterSolutiuonTypeB,
    secondarySolutionTypeC: encounter.mEncounterSolutiuonTypeC,
    secondarySolutionTypeD: encounter.mEncounterSolutiuonTypeD,
  };
}

/**
 * Reconstruct the resolver's raw encounter shape from Firebase snapshot data.
 * Resolution/replay must use this snapshot, not static encounter JSON.
 */
export function snapshotToEncounterData(
  snapshot: EncounterSnapshot,
): EncounterData {
  return {
    mEncounterDifficulty: snapshot.encounterDifficulty,
    mEncounterExpansion: snapshot.encounterExpansion,
    mEncounterFollow: snapshot.encounterFollow,
    mEncounterID: snapshot.encounterId,
    mEncounterImageName: snapshot.encounterImageName,
    mEncounterRewardAmount: snapshot.encounterRewardAmount,
    mEncounterRewardType: snapshot.encounterRewardType,
    mEncounterSolutiuonA: snapshot.primarySolutionA,
    mEncounterSolutiuonB: snapshot.primarySolutionB,
    mEncounterSolutiuonC: snapshot.primarySolutionC,
    mEncounterSolutiuonD: snapshot.primarySolutionD,
    mEncounterSolutiuonTypeA: snapshot.secondarySolutionTypeA,
    mEncounterSolutiuonTypeB: snapshot.secondarySolutionTypeB,
    mEncounterSolutiuonTypeC: snapshot.secondarySolutionTypeC,
    mEncounterSolutiuonTypeD: snapshot.secondarySolutionTypeD,
    mEncounterText: snapshot.encounterText,
    mEncounterTitle: snapshot.encounterTitle,
    mEncounterType: snapshot.encounterType,
  };
}

export function snapshotToRolls(
  snapshot: EncounterSnapshot,
): EncounterRollSnapshot {
  return createEncounterRollSnapshot({
    rollA: snapshot.rollA,
    rollB: snapshot.rollB,
    rollC: snapshot.rollC,
    rollD: snapshot.rollD,
    rollPrimaryA: snapshot.rollPrimaryA ?? snapshot.rollA,
    rollPrimaryB: snapshot.rollPrimaryB ?? snapshot.rollA,
    rollPrimaryC: snapshot.rollPrimaryC ?? snapshot.rollC,
    rollPrimaryD: snapshot.rollPrimaryD ?? snapshot.rollC,
    rollSecondaryA: snapshot.rollSecondaryA ?? snapshot.rollB,
    rollSecondaryB: snapshot.rollSecondaryB ?? snapshot.rollB,
    rollSecondaryC: snapshot.rollSecondaryC ?? snapshot.rollD,
    rollSecondaryD: snapshot.rollSecondaryD ?? snapshot.rollD,
    rollE: snapshot.rollE,
    extraRolls: snapshot.extraRolls,
    diceFillRolls: snapshot.diceFillRolls,
  });
}

export function toSelectedEncounterAction(
  action: PlayerEncounterAction,
): SelectedEncounterAction {
  switch (action.type) {
    case 'primaryA':
      return { mode: 'slot', slot: 'A', ...setChoiceFields(action) };
    case 'secondaryB':
      return { mode: 'slot', slot: 'B', ...setChoiceFields(action) };
    case 'primaryC':
      return { mode: 'slot', slot: 'C', ...setChoiceFields(action) };
    case 'secondaryD':
      return { mode: 'slot', slot: 'D', ...setChoiceFields(action) };
    case 'dice':
      return { mode: 'dice' };
  }
}
