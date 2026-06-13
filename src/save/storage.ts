import type { BattleState, NormalEnemyId, RunEnemyId, RunOverlay, RunScreen } from '../types.ts';
import type { EnemyLevels, ShopInventory } from '../core/run.ts';

export const CARD_GAME_SAVE_KEY = 'card-game-save-v1';
export const LEGACY_SAVE_KEY = 'void-deck-save-v1';
export const CARD_GAME_SAVE_VERSION = 3;

export interface CardGameSave {
  version: number;
  seed: number;
  screen: RunScreen;
  overlay: RunOverlay;
  preparationCycle: number;
  shopVisitedCycle: number | null;
  shopInventory: ShopInventory;
  deck: string[];
  gold: number;
  playerHp: number;
  playerMaxHp: number;
  clearedEnemyIds: NormalEnemyId[];
  enemyLevels: EnemyLevels;
  restUsed: boolean;
  currentEnemyId: RunEnemyId | null;
  battle: BattleState | null;
  rewardCards: string[];
  rewardGold: number;
}

const NORMAL_ENEMY_IDS: NormalEnemyId[] = ['imp', 'demon-sorceress', 'demon-warrior'];
const RUN_ENEMY_IDS: RunEnemyId[] = [...NORMAL_ENEMY_IDS, 'dragon-demon-boss'];

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isEnemyLevels(value: unknown): value is EnemyLevels {
  if (!value || typeof value !== 'object') return false;
  const levels = value as Partial<EnemyLevels>;
  return NORMAL_ENEMY_IDS.every((enemyId) => Number.isInteger(levels[enemyId]) && (levels[enemyId] ?? 0) >= 1);
}

function isShopInventory(value: unknown): value is ShopInventory {
  if (!value || typeof value !== 'object') return false;
  const inventory = value as Partial<ShopInventory>;
  return Number.isInteger(inventory.cycle)
    && isStringArray(inventory.cardIds)
    && isStringArray(inventory.boughtCardIds);
}

export function parseCardGameSave(value: string | null): CardGameSave | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<CardGameSave>;
    if (
      parsed.version !== CARD_GAME_SAVE_VERSION ||
      typeof parsed.seed !== 'number' ||
      !['title', 'preparation', 'battle'].includes(parsed.screen ?? '') ||
      ![null, 'rest', 'shop', 'reward', 'victory', 'defeat'].includes(parsed.overlay ?? null) ||
      !Number.isInteger(parsed.preparationCycle) ||
      (parsed.shopVisitedCycle !== null && parsed.shopVisitedCycle !== undefined && !Number.isInteger(parsed.shopVisitedCycle)) ||
      !isShopInventory(parsed.shopInventory) ||
      !isStringArray(parsed.deck) ||
      !isStringArray(parsed.rewardCards) ||
      !isStringArray(parsed.clearedEnemyIds) ||
      !parsed.clearedEnemyIds.every((enemyId) => NORMAL_ENEMY_IDS.includes(enemyId as NormalEnemyId)) ||
      !isEnemyLevels(parsed.enemyLevels) ||
      typeof parsed.gold !== 'number' ||
      typeof parsed.playerHp !== 'number' ||
      typeof parsed.playerMaxHp !== 'number' ||
      typeof parsed.restUsed !== 'boolean' ||
      (parsed.currentEnemyId !== null && parsed.currentEnemyId !== undefined && !RUN_ENEMY_IDS.includes(parsed.currentEnemyId))
    ) return null;

    const screen = parsed.screen as RunScreen;
    const preparationCycle = parsed.preparationCycle as number;
    return {
      version: CARD_GAME_SAVE_VERSION,
      seed: parsed.seed,
      screen,
      overlay: parsed.overlay ?? null,
      preparationCycle,
      shopVisitedCycle: parsed.shopVisitedCycle ?? null,
      shopInventory: parsed.shopInventory,
      deck: parsed.deck,
      gold: parsed.gold,
      playerHp: parsed.playerHp,
      playerMaxHp: parsed.playerMaxHp,
      clearedEnemyIds: parsed.clearedEnemyIds as NormalEnemyId[],
      enemyLevels: parsed.enemyLevels,
      restUsed: parsed.restUsed,
      currentEnemyId: parsed.currentEnemyId ?? null,
      battle: parsed.battle ?? null,
      rewardCards: parsed.rewardCards,
      rewardGold: parsed.rewardGold ?? 0
    };
  } catch {
    return null;
  }
}
