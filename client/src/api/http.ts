import type { PackageOfferDto } from '@shared/founder.js';
import { normalizePersistedAvatar } from '../ui/avatar/avatarDisplayName.js';
import { ApiRequestError, looksLikeHtml } from './httpErrorMessage.js';
import type { PlayerChangesResponse } from './playerChangesWatcher.js';
import type {
  AchievementsResponse,
  ActivityFeedResponse,
  CallForHelpResponse,
  CheckoutSessionResponse,
  ClaimDailyRewardResponse,
  DiceId,
  DonateGemsResponse,
  SelectDiceResponse,
  UnlockDiceResponse,
  UnlockExpansionResponse,
  AddFriendResponse,
  FriendAchievementsResponse,
  FriendsListResponse,
  SoulLinkStatusResponse,
  SoulLinkInviteResponse,
  ExpansionRevealsResponse,
  CreateSoulLinkResponse,
  AvatarInventoryDto,
  AvatarResponse,
  AvatarsResponse,
  ClientSession,
  ContinueReadinessDto,
  EncounterAction,
  EncounterRoomSnapshotDto,
  EncounterSnapshotDto,
  JoinFriendRoomResponse,
  InventoryItemDto,
  LoreGemOfferDto,
  PersistedAvatarDto,
  PlayerProfileResponse,
  PlayerResponse,
  RoomHelpPendingResponse,
  RespondHelpResponse,
  RoomParticipantDto,
  RoomStateDto,
  ParticipantPreparedResultDto,
  ParticipantResolutionSummaryDto,
  ParticipantFocusStateDto,
  PartyEjectionDto,
  RoomActiveResponse,
  SetAvatarDisplayTitleResponse,
  SlotStateDto,
  GameContentDto,
} from '@shared/contracts';

/**
 * API base URL. Defaults to same-origin (empty string):
 * - dev: Vite proxies /session, /player, … to the backend on :3000
 * - prod: nginx proxies those paths to Node on the same host
 * Override at build time: VITE_API_BASE_URL=https://api.example.com
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export type AvatarInventory = AvatarInventoryDto;
export type EncounterSnapshot = EncounterSnapshotDto;
export type InventoryItem = InventoryItemDto;
export type PersistedAvatar = PersistedAvatarDto;
export type {
  AvatarResponse,
  AvatarsResponse,
  ClientSession,
  ContinueReadinessDto,
  EncounterAction,
  EncounterRoomSnapshotDto,
  LoreGemOfferDto,
  ParticipantPreparedResultDto,
  ParticipantResolutionSummaryDto,
  ParticipantFocusStateDto,
  PartyEjectionDto,
  PlayerResponse,
  RoomActiveResponse,
  RoomParticipantDto,
  RoomStateDto,
  SlotStateDto,
  GameContentDto,
};

const DEFAULT_SESSION: ClientSession = {
  playerId: '',
  playerName: '',
  sessionId: '',
  accessToken: '',
};
const SESSION_STORAGE_KEY = 'morkahja.session';

export function loadStoredSession(): ClientSession | null {
  try {
    const stored = window.localStorage.getItem(SESSION_STORAGE_KEY);
    return stored ? JSON.parse(stored) as ClientSession : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: ClientSession): void {
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

function accessToken(): string | null {
  return loadStoredSession()?.accessToken ?? null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = accessToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  const body = await response.text();

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearStoredSession();
    }
    throw new ApiRequestError(response.status, response.statusText, body);
  }

  if (looksLikeHtml(body)) {
    throw new ApiRequestError(
      502,
      'Bad Gateway',
      'The game API returned a web page instead of game data. Restart the backend or update your server proxy to include /room.',
    );
  }

  try {
    return JSON.parse(body) as T;
  } catch {
    throw new ApiRequestError(
      502,
      'Bad Gateway',
      body.trim().length > 0 ? body : 'The game server returned an invalid response.',
    );
  }
}

export async function fetchSession(): Promise<ClientSession> {
  await request<{ status: string }>('/health');
  return loadStoredSession() ?? DEFAULT_SESSION;
}

export type SessionChallengePurpose = 'register' | 'restore';

export async function requestSessionChallenge(input: {
  devicePublicKey: string;
  identityPublicKey: string;
  purpose: SessionChallengePurpose;
}): Promise<{ challenge: string; expiresAt: number }> {
  return request<{ challenge: string; expiresAt: number }>('/session/challenge', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function bootstrapSession(input: {
  devicePublicKey: string;
  identityPublicKey: string;
  purpose: SessionChallengePurpose;
  playerName?: string;
  signedIdentityChallenge: {
    challenge: string;
    signature: string;
  };
  signedDeviceChallenge: {
    challenge: string;
    signature: string;
  };
}): Promise<ClientSession> {
  const session = await request<ClientSession>('/session/bootstrap', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  saveStoredSession(session);
  return session;
}

export async function heartbeatSession(): Promise<void> {
  await request<{ ok: true }>('/session/heartbeat', { method: 'POST' });
}

export async function logoutSession(): Promise<void> {
  await request<{ ok: true }>('/session/logout', { method: 'POST' });
  clearStoredSession();
}

/** Loads game content from the server (the browser revalidates it via ETag). */
export async function fetchGameContent(): Promise<GameContentDto> {
  return request<GameContentDto>('/game-data/content');
}

export async function fetchPlayer(
  session: ClientSession | null,
): Promise<PlayerResponse> {
  void session;

  return request<PlayerResponse>('/player');
}

export async function fetchPlayerProfile(): Promise<PlayerProfileResponse> {
  return request<PlayerProfileResponse>('/player/profile');
}

export async function setAvatarDisplayTitle(
  avatarId: string,
  displayTitle: string | null,
): Promise<SetAvatarDisplayTitleResponse> {
  const response = await request<SetAvatarDisplayTitleResponse>(
    `/avatar/${encodeURIComponent(avatarId)}/display-title`,
    {
      method: 'PATCH',
      body: JSON.stringify({ displayTitle }),
    },
  );

  return {
    ...response,
    avatar: normalizePersistedAvatar(response.avatar),
  };
}

/**
 * Equip or change the item of slot 0 or 1 (D-056, D-085); null cancels the
 * slot's waiting change. In an encounter the change applies from the next one.
 * Returns the avatar's inventory after the change.
 */
export async function equipAvatarItem(
  avatarId: string,
  slot: number,
  solutionId: number | null,
): Promise<AvatarInventory> {
  const response = await request<{ inventory: AvatarInventory }>(
    `/avatar/${encodeURIComponent(avatarId)}/equipment`,
    {
      method: 'POST',
      body: JSON.stringify({ slot, solutionId }),
    },
  );
  return response.inventory;
}

/** Edit the avatar's portrait, frame and name (D-056); the server prices it. */
export async function editAvatarLook(
  avatarId: string,
  change: { portraitId: number; frameId: number; name: string },
  /** The price shown to the player; the server never charges more. */
  expectedCost: number,
): Promise<{ avatar: PersistedAvatar | null; spent: number; currencies: { yellow_red_gem?: number } }> {
  return request(
    `/avatar/${encodeURIComponent(avatarId)}/edit`,
    {
      method: 'POST',
      body: JSON.stringify({ ...change, expectedCost }),
    },
  );
}

/** Choose or change the avatar's specialization (D-056): free the first time, then a free change or 1 gem. */
export async function chooseAvatarSpecialization(
  avatarId: string,
  specialization: number,
): Promise<{ specialization: number; spent: number; freeChanges: number; currencies: { yellow_red_gem?: number } }> {
  return request(
    `/avatar/${encodeURIComponent(avatarId)}/specialization`,
    {
      method: 'POST',
      body: JSON.stringify({ specialization }),
    },
  );
}

/** Choose the avatar's skills (D-081): two racial and one role at creation, or a reset's N. */
export async function chooseAvatarSkills(avatarId: string, skills: number[]): Promise<PersistedAvatar> {
  const response = await request<{ avatar: PersistedAvatarDto }>(
    `/avatar/${encodeURIComponent(avatarId)}/skills`,
    {
      method: 'POST',
      body: JSON.stringify({ skills }),
    },
  );
  return normalizePersistedAvatar(response.avatar);
}

export async function activateRoomLoreGem(
  avatarId: string,
  encounterKey: string,
): Promise<{
  activated: boolean;
  encounterKey: string;
  room: EncounterRoomSnapshotDto;
}> {
  return request<{
    activated: boolean;
    encounterKey: string;
    room: EncounterRoomSnapshotDto;
  }>('/room/lore-gem/activate', {
    method: 'POST',
    body: JSON.stringify({ avatarId, encounterKey }),
  });
}

export async function donateGems(amount: number): Promise<DonateGemsResponse> {
  return request<DonateGemsResponse>('/player/donate', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
}

export async function unlockExpansion(
  expansionId: number,
): Promise<UnlockExpansionResponse> {
  return request<UnlockExpansionResponse>('/player/expansions/unlock', {
    method: 'POST',
    body: JSON.stringify({ expansionId }),
  });
}

/** Expansions whose unlock card is due (D-068). */
export async function fetchExpansionReveals(): Promise<ExpansionRevealsResponse> {
  return request<ExpansionRevealsResponse>('/player/expansions/reveals');
}

export async function acknowledgeExpansionReveal(expansionId: number): Promise<ExpansionRevealsResponse> {
  return request<ExpansionRevealsResponse>('/player/expansions/reveals/seen', {
    method: 'POST',
    body: JSON.stringify({ expansionId }),
  });
}

/** The player closed a frame's unlock screen without equipping it (D-091). */
export async function acknowledgeFrameReveal(frameId: number): Promise<void> {
  await request('/player/frames/reveals/seen', { method: 'POST', body: JSON.stringify({ frameId }) });
}

/** Public, before sign-in: the name of the adventurer who sent a Soul Link invite. */
export async function fetchSoulLinkInvite(inviterId: string): Promise<SoulLinkInviteResponse> {
  return request<SoulLinkInviteResponse>(`/player/soul-link/invite?inviter=${encodeURIComponent(inviterId)}`);
}

export async function unlockDice(
  diceId: DiceId,
): Promise<UnlockDiceResponse> {
  return request<UnlockDiceResponse>('/player/dice/unlock', {
    method: 'POST',
    body: JSON.stringify({ diceId }),
  });
}

/** Which package, if any, the shop offers this account (D-088). */
export async function fetchPackageOffer(): Promise<PackageOfferDto> {
  return request<PackageOfferDto>('/player/package-offer');
}

export async function createCheckoutSession(
  sku: string,
): Promise<CheckoutSessionResponse> {
  return request<CheckoutSessionResponse>('/player/checkout/session', {
    method: 'POST',
    body: JSON.stringify({ sku }),
  });
}

export async function selectDice(
  diceId: DiceId,
): Promise<SelectDiceResponse> {
  return request<SelectDiceResponse>('/player/dice/select', {
    method: 'POST',
    body: JSON.stringify({ diceId }),
  });
}

export async function fetchFriends(): Promise<FriendsListResponse> {
  return request<FriendsListResponse>('/player/friends');
}

export async function addFriend(query: string): Promise<AddFriendResponse> {
  return request<AddFriendResponse>('/player/friends', {
    method: 'POST',
    body: JSON.stringify({ query }),
  });
}

export async function fetchSoulLink(): Promise<SoulLinkStatusResponse> {
  return request<SoulLinkStatusResponse>('/player/soul-link');
}

export async function createSoulLink(
  query: string,
  options: { invite?: boolean } = {},
): Promise<CreateSoulLinkResponse> {
  return request<CreateSoulLinkResponse>('/player/soul-link', {
    method: 'POST',
    body: JSON.stringify(options.invite ? { query, invite: true } : { query }),
  });
}

export async function fetchFriendAchievements(
  friendId: string,
): Promise<FriendAchievementsResponse> {
  const response = await request<FriendAchievementsResponse>(
    `/player/friends/${encodeURIComponent(friendId)}/achievements`,
  );

  return {
    ...response,
    avatars: Array.isArray(response.avatars) ? response.avatars : [],
    achievements: Array.isArray(response.achievements) ? response.achievements : [],
  };
}

export async function fetchAvatar(
  player: PlayerResponse | null,
): Promise<AvatarResponse> {
  void player;

  try {
    const response = await request<AvatarResponse>('/avatar/active');
    if (response.avatar?.status === 'deceased') {
      return {};
    }

    return response;
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return {};
    }

    throw error;
  }
}

export async function fetchAvatars(): Promise<PersistedAvatar[]> {
  const response = await request<AvatarsResponse>('/avatars');
  return response.avatars.map((avatar) => normalizePersistedAvatar(avatar));
}

export async function createAvatar(
  /** `sameSoulOf`: the fallen avatar that returns as this one; it keeps its frame (D-091). */
  avatar: PersistedAvatar & { sameSoulOf?: string },
): Promise<PersistedAvatar> {
  const response = await request<AvatarResponse>('/avatar', {
    method: 'POST',
    body: JSON.stringify(avatar),
  });

  if (!response.avatar) {
    throw new Error('Avatar creation response did not include an avatar.');
  }

  return normalizePersistedAvatar(response.avatar);
}

export async function selectAvatar(
  avatar: PersistedAvatar,
): Promise<{ avatar: PersistedAvatar }> {
  const response = await request<{ avatar: PersistedAvatar }>('/avatar/select', {
    method: 'POST',
    body: JSON.stringify(avatar),
  });

  return {
    avatar: normalizePersistedAvatar(response.avatar),
  };
}

export async function sacrificeAvatar(
  avatarId: string,
): Promise<{
  avatar: PersistedAvatar;
  spent: number;
  currencies: { yellow_red_gem?: number; [key: string]: number | undefined };
  room: EncounterRoomSnapshotDto | null;
}> {
  const response = await request<{
    avatar: PersistedAvatar;
    spent: number;
    currencies: { yellow_red_gem?: number; [key: string]: number | undefined };
    room: EncounterRoomSnapshotDto | null;
  }>(`/avatar/${encodeURIComponent(avatarId)}/sacrifice`, {
    method: 'POST',
    body: JSON.stringify({ confirm: true }),
  });

  return {
    ...response,
    avatar: normalizePersistedAvatar(response.avatar),
    room: response.room ?? null,
  };
}

export async function finalizeAvatarDeath(avatarId: string): Promise<void> {
  await request<{ avatarId: string; status: string }>(
    `/avatar/${encodeURIComponent(avatarId)}/finalize-death`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export async function deleteAvatar(avatarId: string): Promise<void> {
  await request<{ ok: true }>(`/avatar/${encodeURIComponent(avatarId)}`, {
    method: 'DELETE',
  });
}

const ROOM_POLL_MS = 3000;

export { ROOM_POLL_MS };

export async function fetchActiveRoomState(
  avatarId: string,
  waitFor?: { version: string; roomId: string; signal?: AbortSignal },
): Promise<RoomActiveResponse> {
  // With `waitFor` the server answers once the room no longer matches that
  // version (or after about 25 s), so changes arrive at once without fast polling.
  const wait = waitFor
    ? `&wait=${encodeURIComponent(waitFor.version)}&room=${encodeURIComponent(waitFor.roomId)}`
    : '';
  return request<RoomActiveResponse>(
    `/room/active?avatarId=${encodeURIComponent(avatarId)}${wait}`,
    waitFor?.signal ? { signal: waitFor.signal } : undefined,
  );
}

export async function fetchActiveRoom(avatarId: string): Promise<EncounterRoomSnapshotDto | null> {
  const response = await fetchActiveRoomState(avatarId);
  return response.room;
}

export async function createEncounterRoom(
  avatarId: string,
): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/create', {
    method: 'POST',
    body: JSON.stringify({ avatarId }),
  });
  return response.room;
}

/** A solution set: one slot per chosen solution (repeating for copies); the dice finished it when `diceFill`. */
export interface SolutionSetSubmission {
  picks: ('A' | 'B' | 'C' | 'D')[];
  diceFill: boolean;
}

export async function submitRoomChoice(
  avatarId: string,
  action: EncounterAction,
  solutionId?: number,
  solutionSet?: SolutionSetSubmission | null,
): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/choice', {
    method: 'POST',
    body: JSON.stringify({
      avatarId,
      action,
      solutionId,
      ...(solutionSet && action !== 'dice' ? { picks: solutionSet.picks, diceFill: solutionSet.diceFill } : {}),
    }),
  });
  return response.room;
}

/** Locks one more solution of a set and reveals its roll (D-025). */
export async function submitRoomSetPick(
  avatarId: string,
  slot: 'A' | 'B' | 'C' | 'D',
): Promise<{
  room: EncounterRoomSnapshotDto;
  picks: Array<{ slot: 'A' | 'B' | 'C' | 'D'; solutionId: number; roll: number }>;
}> {
  return request('/room/set-pick', {
    method: 'POST',
    body: JSON.stringify({ avatarId, slot }),
  });
}

/** Puts another solution in a slot (D-087). */
export async function swapRoomSolution(
  avatarId: string,
  slot: 'A' | 'B' | 'C' | 'D',
  solutionId: number,
): Promise<EncounterRoomSnapshotDto> {
  const result = await request<{ room: EncounterRoomSnapshotDto }>('/room/swap-solution', {
    method: 'POST',
    body: JSON.stringify({ avatarId, slot, solutionId }),
  });
  return result.room;
}

/** Reveals the next die of a set. The faces are the ones the result will use. */
export async function submitRoomSetDice(
  avatarId: string,
): Promise<{
  room: EncounterRoomSnapshotDto;
  rolls: number[];
}> {
  return request('/room/set-dice', {
    method: 'POST',
    body: JSON.stringify({ avatarId }),
  });
}

export async function submitRoomSelection(
  avatarId: string,
  action: EncounterAction,
  solutionId?: number,
): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/selection', {
    method: 'POST',
    body: JSON.stringify({ avatarId, action, solutionId }),
  });
  return response.room;
}

export async function submitRoomFocus(
  avatarId: string,
  focusState: 'none' | 'lore' | 'inventory' | 'skillbook' | 'avatar_details',
): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/focus', {
    method: 'POST',
    body: JSON.stringify({ avatarId, focusState }),
  });
  return response.room;
}

export async function submitRoomContinue(avatarId: string): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/continue', {
    method: 'POST',
    body: JSON.stringify({ avatarId }),
  });
  return response.room;
}

/** Travel (D-056): swap the room's encounter for one of another region's expansion. */
export async function travelToRegion(
  avatarId: string,
  expansionId: number,
): Promise<{ room: EncounterRoomSnapshotDto; spent: number; currencies: { yellow_red_gem?: number } }> {
  return request('/room/travel', {
    method: 'POST',
    body: JSON.stringify({ avatarId, expansionId }),
  });
}

/** Travel (D-056): encounters left to play before the avatar may travel again. */
export async function fetchTravelStatus(avatarId: string): Promise<{ encountersUntilTravel: number }> {
  return request(`/room/travel?avatarId=${encodeURIComponent(avatarId)}`);
}

/** Level-up (D-049): take one of the three offered rewards. */
export async function chooseLevelUpReward(avatarId: string, rewardId: number): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/level-up/choice', {
    method: 'POST',
    body: JSON.stringify({ avatarId, rewardId }),
  });
  return response.room;
}

export async function kickRoomParticipant(
  avatarId: string,
  targetPlayerId: string,
): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/kick', {
    method: 'POST',
    body: JSON.stringify({ avatarId, targetPlayerId }),
  });
  return response.room;
}

export async function submitRoomSlotState(
  avatarId: string,
  slotIndex: number,
  slotState: SlotStateDto,
): Promise<EncounterRoomSnapshotDto> {
  const response = await request<{ room: EncounterRoomSnapshotDto }>('/room/slot', {
    method: 'POST',
    body: JSON.stringify({ avatarId, slotIndex, slotState }),
  });
  return response.room;
}

export async function requestRoomHelp(avatarId: string): Promise<CallForHelpResponse> {
  return request<CallForHelpResponse>('/room/help/request', {
    method: 'POST',
    body: JSON.stringify({ avatarId }),
  });
}

export async function fetchPendingHelpInvitations(): Promise<RoomHelpPendingResponse> {
  return request<RoomHelpPendingResponse>('/room/help/pending');
}

export async function respondHelpInvite(
  inviteId: string,
): Promise<RespondHelpResponse> {
  return request<RespondHelpResponse>('/room/help/respond', {
    method: 'POST',
    body: JSON.stringify({ inviteId, accept: true }),
  });
}

export async function joinFriendRoom(
  friendPlayerId: string,
  avatarId?: string,
): Promise<JoinFriendRoomResponse> {
  return request<JoinFriendRoomResponse>('/room/join/friend', {
    method: 'POST',
    body: JSON.stringify({
      friendPlayerId,
      ...(avatarId ? { avatarId } : {}),
    }),
  });
}

export async function leaveEncounterRoom(avatarId: string): Promise<void> {
  await request<{ ok: true }>('/room/leave', {
    method: 'POST',
    body: JSON.stringify({ avatarId }),
  });
}

/** Leave every open room for this player (all avatars). Used when returning to dashboard. */
export async function leaveAllEncounterRooms(): Promise<void> {
  await request<{ ok: true }>('/room/leave/all', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/** Commit and continue a prepared choice without leaving the room (refresh / away). */
export async function processRoomAway(avatarId: string): Promise<void> {
  await request<{ ok: true }>('/room/away', {
    method: 'POST',
    body: JSON.stringify({ avatarId }),
  });
}

/** Best-effort away processing during page unload (keepalive fetch). */
export function processRoomAwayKeepalive(avatarId: string): void {
  const token = accessToken();
  if (!token) {
    return;
  }

  void fetch(`${API_BASE_URL}/room/away`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ avatarId }),
    keepalive: true,
  });
}

// App and Dashboard both refresh on the same change signal; while one GET is
// on its way, a second caller shares its answer instead of asking again.
const sharedGets = new Map<string, Promise<unknown>>();

function sharedGet<T>(path: string): Promise<T> {
  const running = sharedGets.get(path);
  if (running) {
    return running as Promise<T>;
  }
  const next = request<T>(path).finally(() => {
    sharedGets.delete(path);
  });
  sharedGets.set(path, next);
  return next;
}

export async function fetchRecentActivity(): Promise<ActivityFeedResponse> {
  return sharedGet<ActivityFeedResponse>('/activity/recent');
}

export async function fetchAchievements(): Promise<AchievementsResponse> {
  return sharedGet<AchievementsResponse>('/player/achievements');
}


/**
 * Waits on the server (about 25 s at most) until the player's or the feed's
 * counter differs from `since`; without `since` it answers at once.
 */
export async function fetchPlayerChanges(
  since: PlayerChangesResponse | null,
  signal: AbortSignal,
): Promise<PlayerChangesResponse> {
  const query = since
    ? `?boot=${encodeURIComponent(since.boot)}&player=${since.player}&feed=${since.feed}`
    : '';
  return request<PlayerChangesResponse>(`/player/changes${query}`, { signal });
}

export async function claimDailyReward(): Promise<ClaimDailyRewardResponse> {
  return request<ClaimDailyRewardResponse>('/player/daily-reward/claim', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
