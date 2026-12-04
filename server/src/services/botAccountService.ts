import { createHmac, timingSafeEqual } from 'node:crypto';

import { chooseBotSkillsIfPending } from './permanentSkillService.js';
import { listAvatars, withDocumentTransaction } from '../db/postgresDocumentStore.js';
import type { AvatarDocument } from '../types/avatar.js';
import type { PlayerDocument } from '../types/player.js';

/**
 * Bot adventurers (D-080, Babuni 2026-12-04): they play only when called, and
 * they never change: no experience, no level-up, no rewards, no losses. Each
 * keeps a fixed level. The server knows a bot by its account, marked through
 * POST /player/bot with a key only the server and the bot process know. The
 * key is derived from the server's own database URL (or set directly as
 * MORKAHJA_BOT_KEY), so no account ids sit in the repository and no secret
 * reaches the bots.
 */

export const BOT_KEY_HEADER = 'x-morkahja-bot-key';
export const BOT_MIN_LEVEL = 1;
export const BOT_MAX_LEVEL = 50;

export function deriveBotKey(databaseUrl: string): string {
  return createHmac('sha256', databaseUrl).update('morkahja-bot-adventurers').digest('hex');
}

function expectedBotKey(): string | null {
  const explicit = process.env.MORKAHJA_BOT_KEY?.trim();
  if (explicit) {
    return explicit;
  }
  const databaseUrl = process.env.DATABASE_URL?.trim();
  return databaseUrl ? deriveBotKey(databaseUrl) : null;
}

export function isValidBotKey(provided: unknown): boolean {
  const expected = expectedBotKey();
  if (!expected || typeof provided !== 'string' || provided.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

export function botFixedLevel(player: Pick<PlayerDocument, 'bot'> | null | undefined): number | null {
  const level = player?.bot?.fixedLevel;
  return typeof level === 'number' && Number.isInteger(level) ? level : null;
}

export class BotAccountError extends Error {
  constructor(readonly code: 'INVALID_BOT_KEY' | 'INVALID_LEVEL') {
    super(code);
  }
}

/**
 * Marks the account as a bot with a fixed level, and puts each of its living
 * avatars on that level with no experience. Called by the bot at every start
 * and after it creates an avatar; repeating it changes nothing more.
 */
export async function registerBotAccount(
  playerId: string,
  key: unknown,
  fixedLevel: unknown,
): Promise<{ fixedLevel: number; avatarsSet: number }> {
  if (!isValidBotKey(key)) {
    throw new BotAccountError('INVALID_BOT_KEY');
  }
  if (
    typeof fixedLevel !== 'number'
    || !Number.isInteger(fixedLevel)
    || fixedLevel < BOT_MIN_LEVEL
    || fixedLevel > BOT_MAX_LEVEL
  ) {
    throw new BotAccountError('INVALID_LEVEL');
  }

  const avatars = await listAvatars<AvatarDocument>(playerId);
  return withDocumentTransaction(async (transaction) => {
    await transaction.setPlayer(playerId, { bot: { fixedLevel } }, { merge: true });
    let avatarsSet = 0;
    for (const { id } of avatars) {
      const avatar = await transaction.getAvatar<AvatarDocument>(playerId, id);
      if (!avatar || (avatar.status ?? 'active') !== 'active') {
        continue;
      }
      await transaction.setAvatar(playerId, id, { level: fixedLevel, experience: 0 }, { merge: true });
      const progression = await transaction.getProgression<Record<string, unknown>>(playerId, id);
      if (progression) {
        await transaction.setProgression(playerId, id, { ...progression, level: fixedLevel, experience: 0 });
      }
      // D-081: a bot chooses its skills at random, without the screen, at its fixed level.
      await chooseBotSkillsIfPending(transaction, playerId, id);
      avatarsSet += 1;
    }
    return { fixedLevel, avatarsSet };
  });
}
