export type EncounterAction = 'A' | 'B' | 'C' | 'D' | 'dice';

export type EncounterState = 'created' | 'active' | 'resolving' | 'resolved';
export type EncounterFollowMode = 'follow' | 'random' | 'system';
export type AvatarRace = 'Rokur' | 'Verdani' | 'Aevis' | 'Grimnir';
export type AvatarRole = 'Mage' | 'Warrior' | 'Rogue';
export type AvatarLifeStatus = 'active' | 'failed' | 'deceased';
export type DiceId = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'founder';

export interface ClientSession {
  playerId: string;
  playerName: string;
  sessionId: string;
  accessToken: string;
}

export interface PlayerResponse {
  playerId: string;
  currencies?: {
    yellow_red_gem?: number;
    [key: string]: number | undefined;
  };
  unlockedExpansions?: number[];
  unlockedDiceIds?: DiceId[];
  selectedDiceId?: DiceId;
  /** Bought the founder package (D-088). */
  founder?: boolean;
  /** Achievement frames the account owns (D-091). */
  achievementFrames?: number[];
  /** Those whose first equip on an existing avatar is still free. */
  freeFrameEquips?: number[];
}

export interface WallOfFameEntryDto {
  id: string;
  name: string;
  race: AvatarRace;
  role: AvatarRole;
  level: number;
  portrait: string;
  frame: string;
  encountersPlayed: number;
  diedAt: number;
}

export interface UnlockedTitleOptionDto {
  title: string;
  achievementId: string;
  rank: number;
}

export interface PlayerProfileAvatarDto {
  id: string;
  name: string;
  race: AvatarRace;
  role: AvatarRole;
  level: number;
  portrait: string;
  frame: string;
  createdAt: number;
  displayTitle: string | null;
  status?: AvatarLifeStatus;
}

export interface PlayerProfileResponse {
  playerId: string;
  playerName: string;
  joinedAt: number;
  avatars: PlayerProfileAvatarDto[];
  wallOfFame: WallOfFameEntryDto[];
  unlockedTitles: UnlockedTitleOptionDto[];
  unlockedDiceIds: DiceId[];
  selectedDiceId: DiceId;
}

export interface SetAvatarDisplayTitleResponse {
  playerId: string;
  avatar: PersistedAvatarDto;
}

export interface UnlockDiceResponse {
  playerId: string;
  diceId: DiceId;
  spent: number;
  currencies: {
    yellow_red_gem?: number;
    [key: string]: number | undefined;
  };
  unlockedDiceIds: DiceId[];
}

export interface SelectDiceResponse {
  playerId: string;
  selectedDiceId: DiceId;
  unlockedDiceIds: DiceId[];
}

export interface UnlockExpansionResponse {
  playerId: string;
  expansionId: number;
  spent: number;
  currencies: {
    yellow_red_gem?: number;
    [key: string]: number | undefined;
  };
  unlockedExpansions: number[];
}

export interface CheckoutSessionResponse {
  url: string;
}

export interface LoreGemOfferDto {
  eligible: boolean;
  claimableAt: number | null;
  offeredAt: number;
  /** Randomized reveal delay for this encounter; client counts down only while lore is open. */
  durationMs: number;
}

export interface DonateGemsResponse {
  playerId: string;
  donated: number;
  currencies: {
    yellow_red_gem: number;
    [key: string]: number | undefined;
  };
}

export interface PreparedEncounterDto {
  encounterId: number;
  followMode: EncounterFollowMode;
}

export interface EncounterSnapshotDto {
  snapshotId: string;
  encounterId: number;
  encounterTitle?: string;
  encounterImageName?: string;
  encounterText?: string;
  /** Effective difficulty of this appearance (authored, +1 when rare; D-078). */
  encounterDifficulty?: number;
  /** This appearance rolled rare: one difficulty above `authoredDifficulty` (D-078). */
  rare?: boolean;
  authoredDifficulty?: number;
  encounterRewardAmount?: number;
  primarySolutionA?: number;
  primarySolutionB?: number;
  primarySolutionC?: number;
  primarySolutionD?: number;
  secondarySolutionTypeA?: number;
  secondarySolutionTypeB?: number;
  secondarySolutionTypeC?: number;
  secondarySolutionTypeD?: number;
  /** The viewer's own swaps in this encounter: the solution in each slot (D-087). */
  placedSolutions?: Partial<Record<'A' | 'B' | 'C' | 'D', number>>;
  rollA?: number;
  rollB?: number;
  rollC?: number;
  rollD?: number;
  rollPrimaryA?: number;
  rollPrimaryB?: number;
  rollPrimaryC?: number;
  rollPrimaryD?: number;
  rollSecondaryA?: number;
  rollSecondaryB?: number;
  rollSecondaryC?: number;
  rollSecondaryD?: number;
  rollE?: number;
  rewardIds?: number[];
  prosperityRewardId?: number | null;
  preparedEncounter?: PreparedEncounterDto;
  state: EncounterState;
  resolved: boolean;
  /** Server-rolled reveal timer for this encounter (room-authoritative). */
  loreGemOffer?: LoreGemOfferDto;
  /** Level-up (D-049): the three rewards offered; picking one rolls. */
  levelUpChoiceIds?: number[];
}

export interface InventoryItemDto {
  solutionId: number;
  solutionType: number;
  uses: number;
  /** A learned racial or role skill (D-081): stays at zero charges. */
  permanent?: boolean;
}

export interface AvatarInventoryDto {
  spellbook: InventoryItemDto[];
  items: InventoryItemDto[];
  essences: InventoryItemDto[];
  /** The two equipment slots (D-056): solution ids or null. */
  equipped?: (number | null)[];
  /** Per slot, the item that becomes active at the next encounter, or null (D-085). */
  pendingEquipped?: (number | null)[];
  /** The player's last chosen alternative per solution category (D-087). */
  rememberedSolutions?: Record<string, number>;
  /** Restoration day the permanent skills were last filled for (D-081). */
  skillsRestoredOn?: string;
}

/** A skill choice the avatar must make before it plays (D-081). */
export interface PendingSkillSelectionDto {
  kind: 'creation' | 'reset';
  /** Skills to mark. */
  count: number;
}

export interface PersistedAvatarDto {
  id: string;
  name: string;
  race: AvatarRace;
  role: AvatarRole;
  level: number;
  experience: number;
  inventory?: AvatarInventoryDto;
  portrait: string;
  frame: string;
  createdAt?: number;
  lastPlayedAt?: number;
  displayTitle?: string | null;
  status?: AvatarLifeStatus;
  /** Gems required to sacrifice and restore this avatar when status is failed. */
  sacrificeGemCost?: number;
  /** Encounters this avatar has played, for its overview card. */
  encountersPlayed?: number;
  /** The skill type the avatar is good at: +1 to its skills' rolls (D-056). Null or absent: none chosen. */
  specialization?: number | null;
  /** The game chose it for a new avatar (D-092): the player's own first choice is still open and free. */
  specializationPreselected?: boolean;
  /** Free specialization changes the avatar has (one per new skill type, Babuni 2026-11-26). */
  specializationFreeChanges?: number;
  /** Present while the avatar must choose its skills before it plays (D-081). */
  skillSelection?: PendingSkillSelectionDto;
}

export interface AvatarResponse {
  avatar?: PersistedAvatarDto;
}

export interface AvatarsResponse {
  playerId: string;
  avatars: PersistedAvatarDto[];
}

export interface StaticGameDataStatus {
  status: 'ok';
  encounters: number;
  solutions: number;
  frames: number;
  portraits: number;
}

/**
 * Game content served by `GET /game-data/content` (source: server/game/*.json).
 * Records keep their original field names; each client module types the
 * fields it reads.
 */
export interface GameContentDto {
  /** Content hash; changes whenever any content file changes. */
  version: string;
  /** Encounter records keyed by encounter id. */
  encounters: Record<string, unknown>;
  /** Solution records keyed by solution id. */
  solutions: Record<string, unknown>;
  /** Expansion records keyed by expansion id. */
  expansions: Record<string, unknown>;
  /** Frame records indexed by frame id; index 0 is null. */
  frames: Array<unknown | null>;
  /** Portrait records indexed by portrait id; index 0 is null. */
  portraits: Array<unknown | null>;
}

export type ActivityFeedImportance = 'low' | 'medium' | 'high' | 'legendary';

export interface ActivityFeedJoinRoomActionDto {
  type: 'join_room';
  roomId: string;
  inviteId?: string;
  fromPlayerId: string;
}

export interface ActivityFeedOpenAchievementsActionDto {
  type: 'open_achievements';
}

/** A dashboard menu a message can lead to (Babuni, 2026-11-27). */
export type ActivityFeedMenuTarget = 'soul_link' | 'expansions' | 'dice_shop' | 'settings';

export interface ActivityFeedOpenMenuActionDto {
  type: 'open_menu';
  /** One or more menus; a toast opens one of them at random. */
  menus: ActivityFeedMenuTarget[];
}

export interface ActivityFeedEntryDto {
  eventId: string;
  timestamp: number;
  /** Display name of the player who triggered this scribe entry. */
  authorName: string;
  message: string;
  importance: ActivityFeedImportance;
  eventType: string;
  visibility: 'public' | 'private';
  iconUrl?: string;
  /** Portrait asset filename (under Avatare/) when the entry shows an avatar likeness. */
  avatarPortrait?: string;
  /** Frame asset filename (under Frames/) when the entry shows an avatar likeness. */
  avatarFrame?: string;
  /** When set, the scribe entry can open or join the caller's encounter room. */
  joinAction?: ActivityFeedJoinRoomActionDto;
  /** When set, tapping the scribe entry opens the achievements panel. */
  openAchievementsAction?: ActivityFeedOpenAchievementsActionDto;
  /** When set, tapping the message opens that dashboard menu. */
  openMenuAction?: ActivityFeedOpenMenuActionDto;
  /** When true, eligible friends should receive a join toast for this entry. */
  notifyFriendJoinToast?: boolean;
}

export interface ActivityFeedResponse {
  playerId: string;
  entries: ActivityFeedEntryDto[];
  windowMs: number;
}

export interface AchievementRankDto {
  rank: number;
  title: string;
  text: string;
  rankOverlayUrl?: string;
}

export interface AchievementProgressDto {
  achievementId: string;
  rank: number;
  progress: number;
  bandStart: number;
  bandEnd: number | null;
  progressInBand: number;
  baseIconUrl: string;
  rankOverlayUrl?: string;
  title: string;
  text: string;
  ranks: AchievementRankDto[];
  chainTitle?: string;
  globallyLocked?: boolean;
}

export interface DailyRewardStatusDto {
  utcDay: string;
  encountersPlayed: number;
  encountersRequired: number;
  claimable: boolean;
  claimedToday: boolean;
  gemReward: number;
  achievementRank: number;
}

export interface AchievementsResponse {
  playerId: string;
  achievements: AchievementProgressDto[];
  dailyReward: DailyRewardStatusDto;
}

export interface ClaimDailyRewardResponse {
  playerId: string;
  granted: boolean;
  currencies: {
    yellow_red_gem: number;
    [key: string]: number | undefined;
  };
  achievements: AchievementProgressDto[];
  dailyReward: DailyRewardStatusDto;
}

export interface FriendJoinableRoomDto {
  roomId: string;
  encounterTitle: string;
  participantCount: number;
  maxParticipants: number;
  inviteId?: string;
}

export interface FriendSummaryDto {
  playerId: string;
  playerName: string;
  online: boolean;
  portrait: string;
  frame: string;
  avatarName: string | null;
  lastPlayedAt: number;
  recentlyActive: boolean;
  joinableRoom: FriendJoinableRoomDto | null;
}

export interface FriendsListResponse {
  playerId: string;
  friends: FriendSummaryDto[];
}

export interface AddFriendResponse {
  playerId: string;
  friend: FriendSummaryDto;
  friendIds: string[];
}

export interface FriendAvatarDto {
  id: string;
  name: string;
  race: AvatarRace;
  role: AvatarRole;
  level: number;
  portrait: string;
  frame: string;
  lastPlayedAt: number;
  lastPlayed: boolean;
}

export interface FriendAchievementsResponse {
  playerId: string;
  playerName: string;
  online: boolean;
  portrait: string;
  frame: string;
  avatarName: string | null;
  avatars: FriendAvatarDto[];
  achievements: AchievementProgressDto[];
}

export interface SoulLinkDto {
  targetId: string;
  targetName: string;
  linkedAt: number;
  /** Set once the Gift of the Gods has been delivered (D-062). */
  giftDeliveredAt?: number;
  /** The newcomer's welcome gift on the gift day (D-068). */
  welcomeGift?: 'aetherion' | 'owned';
  /** Encounters the linked-to adventurer played today (UTC), while the gift is pending. */
  targetEncountersToday?: number;
}

/** An adventurer whose soul is linked to the viewer (D-068). */
export interface LinkedSoulDto {
  playerId: string;
  playerName: string;
  linkedAt: number;
  giftDeliveredAt?: number;
  encountersToday: number;
}

export interface SoulLinkStatusResponse {
  playerId: string;
  soulLink: SoulLinkDto | null;
  linkedSouls: LinkedSoulDto[];
  /** The viewer's encounters today (UTC). */
  encountersToday: number;
  /** Encounters both must play on one day for the gift (42). */
  encountersRequired: number;
}

export interface SoulLinkInviteResponse {
  playerName: string;
}

export interface ExpansionRevealsResponse {
  playerId: string;
  expansionIds: number[];
  /** Achievement frames whose unlock screen is due (D-091). */
  frameIds?: number[];
}

export interface CreateSoulLinkResponse {
  playerId: string;
  soulLink: SoulLinkDto;
  friend: FriendSummaryDto | null;
  friendIds: string[];
}

export type RoomStateDto =
  | 'active_encounter'
  | 'resolving'
  | 'advancing'
  | 'system_event'
  | 'waiting_continue'
  | 'closed';

export type ParticipantChoiceStateDto =
  | 'choosing'
  | 'ready'
  | 'ready_to_continue'
  | 'resolved'
  | 'witnessing'
  | 'disengaged';

export type ContinueReadinessDto = 'none' | 'gathering' | 'awaiting_local';

export type ParticipantFocusStateDto =
  | 'none'
  | 'lore'
  | 'inventory'
  | 'skillbook'
  | 'avatar_details';

export type SlotStateDto = 'open' | 'friends_only' | 'locked';

export interface ParticipantResolutionSummaryDto {
  success: boolean;
  message: string;
  selectedRoll?: number;
  rewards: number[];
  failurePenalty?: number;
  usedInventorySolutions?: number[];
  lostInventorySolutions?: number[];
  deathTriggered?: boolean;
  avatarDied?: boolean;
  leveledUp?: boolean;
  loreGemGranted?: boolean;
  gainedExperience?: number;
  /** Solution sets: each chosen solution's own roll, in the order chosen. */
  pickRolls?: number[];
  /** Solution sets finished by the dice: the first dice roll. */
  diceFillRoll?: number;
  /** One dice face per gap the die filled. */
  diceFillRolls?: number[];
  /** A total of 25 with a full reward row: two extra charges on one reward (D-038). */
  rewardChargeBonus?: { solutionId: number; charges: number };
  /** Charges equipped items got back, one entry per use that earned any (D-056). */
  equipmentRegain?: { solutionId: number; charges: number }[];
  /** Level-up (D-049): the three rewards to choose from, after the roll. */
  levelUpChoiceIds?: number[];
  /** Level-up (D-049): the chosen reward, then also in `rewards`. */
  levelUpChosenId?: number;
}

export interface RoomSystemEventDto {
  actorPlayerId: string;
  encounterId: number;
  kind: 'level_up' | 'atranor';
  isLocalActor: boolean;
  isLocalWitness: boolean;
  /** Actor roll/outcome for witness UI (only sent when the local player is a witness). */
  actorOutcome?: ParticipantResolutionSummaryDto;
  /** Pre-rolled reward pool for the actor's system encounter (witness display). */
  actorRewardIds?: number[];
  actorProsperityRewardId?: number | null;
  lastEventRecap?: ParticipantResolutionSummaryDto;
}

export interface ParticipantPreparedResultDto {
  success: boolean;
  message: string;
  selectedRoll?: number;
  rewards: number[];
  failurePenalty?: number;
  usedInventorySolutions?: number[];
  lostInventorySolutions?: number[];
  deathTriggered?: boolean;
  avatarDied?: boolean;
  leveledUp?: boolean;
  loreGemGranted?: boolean;
  gainedExperience?: number;
  pickRolls?: number[];
  diceFillRoll?: number;
  diceFillRolls?: number[];
  /** A total of 25 with a full reward row: two extra charges on one reward (D-038). */
  rewardChargeBonus?: { solutionId: number; charges: number };
  /** Charges equipped items got back, one entry per use that earned any (D-056). */
  equipmentRegain?: { solutionId: number; charges: number }[];
  /** Level-up (D-049): the three rewards to choose from, after the roll. */
  levelUpChoiceIds?: number[];
  /** Level-up (D-049): the chosen reward, then also in `rewards`. */
  levelUpChosenId?: number;
}

export interface RoomParticipantDto {
  playerId: string;
  avatarId: string;
  slotIndex: number;
  playerName: string;
  avatar: PersistedAvatarDto;
  /** Account dice skin shown on this participant's party choice badge. */
  selectedDiceId: DiceId;
  choiceState: ParticipantChoiceStateDto;
  focusState: ParticipantFocusStateDto;
  selectedAction?: EncounterAction;
  selectedSolutionId?: number;
  continuePressed: boolean;
  resolutionSummary?: ParticipantResolutionSummaryDto;
  preparedResult?: ParticipantPreparedResultDto;
  loreGemCollected?: boolean;
  /** Only for the local player: the solution set picks locked so far, with their rolls. */
  setPicks?: Array<{ slot: 'A' | 'B' | 'C' | 'D'; solutionId: number; roll: number }>;
  /** Only for the local player: dice faces already revealed in this set, in order. */
  setDiceRolls?: number[];
  isLocal: boolean;
}

export interface EncounterRoomSnapshotDto {
  roomId: string;
  leaderPlayerId: string;
  roomState: RoomStateDto;
  slotStates: [SlotStateDto, SlotStateDto, SlotStateDto];
  participants: RoomParticipantDto[];
  activeEncounter: EncounterSnapshotDto;
  helpCalledForEncounter: boolean;
  systemEvent?: RoomSystemEventDto;
  lineageEncounterId?: number;
  continueReadiness?: ContinueReadinessDto;
  loreGemActivated?: boolean;
  loreGemActivatedSnapshotId?: string;
  updatedAt: number;
}

export type PartyEjectionReasonDto = 'kicked';

export interface PartyEjectionDto {
  reason: PartyEjectionReasonDto;
}

export interface RoomActiveResponse {
  room: EncounterRoomSnapshotDto | null;
  partyEjection?: PartyEjectionDto;
  /** What the room looks like to this player; send it back as `wait` to hear of the next change. */
  version?: string;
}

export interface RoomHelpInvitationDto {
  inviteId: string;
  roomId: string;
  fromPlayerId: string;
  fromPlayerName: string;
  fromAvatarName: string;
  expiresAt: number;
}

export interface RoomHelpPendingResponse {
  invitations: RoomHelpInvitationDto[];
}

export interface CallForHelpResponse {
  invitedCount: number;
  targetMode: 'friends' | 'random';
  helpCalled: boolean;
}

export interface RespondHelpResponse {
  room: EncounterRoomSnapshotDto | null;
}

export interface JoinFriendRoomResponse {
  room: EncounterRoomSnapshotDto;
}
