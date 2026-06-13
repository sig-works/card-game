import { REWARD_CARD_POOL, STARTER_DECK } from '../data/cards.ts';
import { shuffle } from '../random/seeded.ts';
import type { NormalEnemyId } from '../types.ts';

export const STARTING_GOLD = 50;
export const NORMAL_REWARD_GOLD = 22;
export const SHOP_CARD_PRICE = 45;
export const NORMAL_ENEMY_IDS: NormalEnemyId[] = ['imp', 'demon-sorceress', 'demon-warrior'];

export type EnemyLevels = Record<NormalEnemyId, number>;

export interface ShopInventory {
  cycle: number;
  cardIds: string[];
  boughtCardIds: string[];
}

export interface PreparationRunState {
  seed: number;
  screen: 'title' | 'preparation' | 'battle';
  preparationCycle: number;
  shopVisitedCycle: number | null;
  shopInventory: ShopInventory;
  playerHp: number;
  playerMaxHp: number;
  deck: string[];
  gold: number;
  clearedEnemyIds: NormalEnemyId[];
  enemyLevels: EnemyLevels;
  restUsed: boolean;
}

export function createShopInventory(seed: number, cycle: number): ShopInventory {
  return {
    cycle,
    cardIds: shuffle(REWARD_CARD_POOL, seed + cycle * 97).items.slice(0, 3),
    boughtCardIds: []
  };
}

export function createInitialRunState(seed: number) {
  const preparationCycle = 1;
  return {
    version: 3,
    seed,
    screen: 'preparation' as const,
    overlay: null,
    preparationCycle,
    shopVisitedCycle: null,
    shopInventory: createShopInventory(seed, preparationCycle),
    deck: [...STARTER_DECK],
    gold: STARTING_GOLD,
    playerHp: 70,
    playerMaxHp: 70,
    clearedEnemyIds: [] as NormalEnemyId[],
    enemyLevels: {
      imp: 1,
      'demon-sorceress': 1,
      'demon-warrior': 1
    },
    restUsed: false,
    currentEnemyId: null,
    battle: null,
    rewardCards: [] as string[],
    rewardGold: 0
  };
}

export function createCardReward(seed: number) {
  return shuffle(REWARD_CARD_POOL, seed).items.slice(0, 3);
}

export function canChallengeBoss(run: Pick<PreparationRunState, 'clearedEnemyIds'>) {
  return NORMAL_ENEMY_IDS.every((enemyId) => run.clearedEnemyIds.includes(enemyId));
}

export function canUseRest(run: Pick<PreparationRunState, 'restUsed' | 'playerHp' | 'playerMaxHp'>) {
  return !run.restUsed && run.playerHp < run.playerMaxHp;
}

export function useRest<T extends PreparationRunState>(run: T): T {
  if (!canUseRest(run)) return run;
  return { ...run, playerHp: run.playerMaxHp, restUsed: true };
}

export function canVisitShop(run: Pick<PreparationRunState, 'preparationCycle' | 'shopVisitedCycle'>) {
  return run.shopVisitedCycle !== run.preparationCycle;
}

export function visitShop<T extends PreparationRunState>(run: T): T {
  if (!canVisitShop(run)) return run;
  return { ...run, shopVisitedCycle: run.preparationCycle };
}

export function buyShopCard<T extends PreparationRunState>(run: T, cardId: string): T {
  if (
    run.gold < SHOP_CARD_PRICE ||
    !run.shopInventory.cardIds.includes(cardId) ||
    run.shopInventory.boughtCardIds.includes(cardId)
  ) return run;

  return {
    ...run,
    gold: run.gold - SHOP_CARD_PRICE,
    deck: [...run.deck, cardId],
    shopInventory: {
      ...run.shopInventory,
      boughtCardIds: [...run.shopInventory.boughtCardIds, cardId]
    }
  };
}

export function enterPreparationPhase<T extends PreparationRunState>(run: T): T {
  const preparationCycle = run.preparationCycle + 1;
  return {
    ...run,
    screen: 'preparation',
    preparationCycle,
    shopInventory: createShopInventory(run.seed, preparationCycle)
  };
}

export function resolveNormalBattleVictory<T extends PreparationRunState>(run: T, enemyId: NormalEnemyId): T {
  return {
    ...run,
    clearedEnemyIds: [...new Set([...run.clearedEnemyIds, enemyId])],
    enemyLevels: {
      ...run.enemyLevels,
      [enemyId]: run.enemyLevels[enemyId] + 1
    }
  };
}
