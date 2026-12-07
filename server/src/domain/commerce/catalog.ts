import { FOUNDER_DICE_ID, SOLD_DICE_IDS, type DiceId } from '@shared/diceCatalog.js';
import { COMPLETE_SKU, FOUNDER_SKU } from '@shared/founder.js';
import { grantAllExpansions, grantPlayerExpansion } from '../../services/playerService.js';
import { grantPlayerDice } from '../../services/diceService.js';
import type { PriceKey } from '../../config/stripeConfig.js';
import { recordFounderSale } from '../../db/founderStore.js';
import { withDocumentTransaction, type DocumentTransaction } from '../../db/postgresDocumentStore.js';

/**
 * Commerce catalog: maps each purchasable SKU to the Stripe price it sells at
 * and the server-side grant it performs on a completed payment. Grants never
 * touch gems and are individually idempotent, so applying a bundle twice (or
 * an item already owned) is harmless.
 */
export interface CommerceCatalogEntry {
  sku: string;
  priceKey: PriceKey;
  label: string;
  /** No longer sold: a new checkout is refused, a payment already started is still granted. */
  retired?: true;
  grant: (playerId: string, transaction?: DocumentTransaction) => Promise<void>;
}

/** SKUs that gave every expansion, now and later (Babuni, 2026-11-26); retired ones keep counting for their buyers. */
export const ALL_EXPANSIONS_SKUS = ['bundle_expansions_all', COMPLETE_SKU, FOUNDER_SKU] as const;

async function grantExpansions(playerId: string, ids: readonly number[], transaction?: DocumentTransaction): Promise<void> {
  for (const id of ids) {
    await grantPlayerExpansion(playerId, id, transaction);
  }
}

async function grantDice(playerId: string, ids: readonly DiceId[], transaction?: DocumentTransaction): Promise<void> {
  for (const id of ids) {
    await grantPlayerDice(playerId, id, transaction);
  }
}

const ENTRIES: CommerceCatalogEntry[] = [
  // Expansions (single)
  {
    sku: 'expansion_1001',
    priceKey: 'expansion_1001',
    label: 'The Cursed Forest of Keldor',
    grant: (playerId, transaction) => grantExpansions(playerId, [1001], transaction),
  },
  {
    sku: 'expansion_1002',
    priceKey: 'expansion_1002',
    label: 'Urcogor Ravage',
    grant: (playerId, transaction) => grantExpansions(playerId, [1002], transaction),
  },
  {
    sku: 'expansion_1003',
    priceKey: 'expansion_1003',
    label: 'Everwinter Valley',
    grant: (playerId, transaction) => grantExpansions(playerId, [1003], transaction),
  },
  {
    sku: 'expansion_1004',
    priceKey: 'expansion_1004',
    label: 'Aetherion',
    grant: (playerId, transaction) => grantExpansions(playerId, [1004], transaction),
  },
  // Dice skins (single) — all share one price; the SKU decides which is granted.
  ...SOLD_DICE_IDS.map((diceId): CommerceCatalogEntry => ({
    sku: `dice_${diceId}`,
    priceKey: 'dice_single',
    label: `Dice skin ${diceId.toUpperCase()}`,
    grant: (playerId, transaction) => grantDice(playerId, [diceId], transaction),
  })),
  // Bundles
  {
    sku: 'bundle_expansions_all',
    priceKey: 'bundle_expansions_all',
    label: 'All Expansions Bundle',
    retired: true, // D-088
    grant: async (playerId, transaction) => {
      await grantAllExpansions(playerId, transaction);
    },
  },
  {
    sku: 'bundle_dice_all',
    priceKey: 'bundle_dice_all',
    label: 'All Dice Skins Bundle',
    grant: (playerId, transaction) => grantDice(playerId, SOLD_DICE_IDS, transaction),
  },
  {
    sku: COMPLETE_SKU,
    priceKey: 'bundle_complete',
    label: 'Complete Package',
    grant: async (playerId, transaction) => {
      await grantAllExpansions(playerId, transaction);
      await grantDice(playerId, SOLD_DICE_IDS, transaction);
    },
  },
  {
    sku: FOUNDER_SKU,
    priceKey: 'bundle_founder',
    label: 'Founder Package',
    grant: async (playerId, transaction) => {
      const apply = async (current: DocumentTransaction): Promise<void> => {
        // First, so the founder lock is always taken before the player's row.
        await recordFounderSale(playerId, current);
        await grantAllExpansions(playerId, current);
        await grantDice(playerId, [...SOLD_DICE_IDS, FOUNDER_DICE_ID], current);
        await current.setPlayer(playerId, { founder: true, updatedAt: Date.now() }, { merge: true });
      };
      await (transaction ? apply(transaction) : withDocumentTransaction(apply));
    },
  },
];

const CATALOG_BY_SKU = new Map<string, CommerceCatalogEntry>(
  ENTRIES.map((entry) => [entry.sku, entry]),
);

export function getCatalogEntry(sku: string): CommerceCatalogEntry | undefined {
  return CATALOG_BY_SKU.get(sku);
}

export function isKnownSku(sku: string): boolean {
  return CATALOG_BY_SKU.has(sku);
}
