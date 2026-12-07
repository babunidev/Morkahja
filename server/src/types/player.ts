export interface WallOfFameEntry {
  id: string;
  name: string;
  race: 'Rokur' | 'Verdani' | 'Aevis' | 'Grimnir';
  role: 'Mage' | 'Warrior' | 'Rogue';
  level: number;
  portrait: string;
  frame: string;
  encountersPlayed: number;
  diedAt: number;
}

export interface PlayerModeration {
  banned?: boolean;
  banReason?: string;
  /** Epoch ms — player cannot play until this time */
  timeoutUntil?: number | null;
}

export interface PlayerDocument {
  /** A bot adventurer (D-080): fixed level, never changed by play. Set only with the bot key. */
  bot?: { fixedLevel: number };
  playerId: string;
  playerName: string;
  identityPublicKey: string;
  activeSessionId: string | null;
  activeSessionExpiresAt: number | null;
  moderation?: PlayerModeration;
  createdAt: number;
  lastPlayedAt: number;
  /** Last explicit UI interaction (heartbeat, room actions, etc.). */
  lastInteractionAt?: number;
  /** Account-wide expansion ids unlocked for all avatars. */
  unlockedExpansions: number[];
  /**
   * Bought an all-expansions bundle (Babuni, 2026-11-26): owns every
   * expansion in the catalog, including ones added later. Each server start
   * adds new catalog entries to `unlockedExpansions` (syncAllExpansionOwners).
   */
  allExpansions?: boolean;
  /** Homeland expansions earned through Homecoming (D-065), each once. */
  homecoming?: number[];
  /** Bought the founder package (D-088): may use the founder frame. */
  founder?: boolean;
  /** Achievement frames the account owns, for good (D-091). */
  achievementFrames?: number[];
  /** Owned achievement frames whose free first equip on an existing avatar is not used yet. */
  freeFrameEquips?: number[];
  /** Achievement frames whose unlock screen is not answered yet; each is still free to equip. */
  pendingFrameReveals?: number[];
  /** Cosmetic dice skins unlocked for this account. */
  unlockedDiceIds?: string[];
  /** Active dice skin used in encounters. */
  selectedDiceId?: string;
  /** Player ids added as friends (account-wide). */
  friendIds?: string[];
  /**
   * Permanent, one-time soul link to another adventurer. On the first UTC day on
   * which this player and the target have both played 42 encounters, the target
   * receives the "Gift of the Gods" (+1 Spiritguide progress), recorded via
   * `giftDeliveredAt` (D-062).
   */
  soulLink?: {
    targetId: string;
    targetName: string;
    linkedAt: number;
    giftDeliveredAt?: number;
    /**
     * The newcomer's welcome gift on the gift day (D-068): Aetherion unlocked,
     * or 'owned' when the account already had it.
     */
    welcomeGift?: 'aetherion' | 'owned';
  };
  /**
   * Expansions unlocked one by one (gems, a purchase, Homecoming, the Soul
   * Link welcome gift) whose unlock card has not been shown yet (D-068).
   */
  pendingExpansionReveals?: number[];
  /** UTC day on which this player last received a Gift of the Gods; at most one per day. */
  soulLinkGiftDay?: string;
  /** Fallen avatars preserved for the player profile wall of fame. */
  wallOfFame?: WallOfFameEntry[];
  activeAvatarId?: string;
  currencies?: {
    yellow_red_gem?: number;
    [key: string]: number | undefined;
  };
  loreGemClaims?: Record<string, boolean>;
  dailyReward?: {
    utcDay: string;
    encountersPlayed: number;
    claimedAt?: number;
    readyNotifiedAt?: number;
  };
  scribeNudges?: {
    supportReminderUtcDay?: string;
  };
  [key: string]: unknown;
}
