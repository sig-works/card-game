import type { BattleState } from '../types.ts';
import type { RunScreen } from '../types.ts';

export const VOID_DECK_SAVE_KEY = 'void-deck-save-v1';
export const VOID_DECK_SAVE_VERSION = 2;

export interface VoidDeckSave {
  version: number;
  seed: number;
  screen: RunScreen;
  currentNodeId: string | null;
  activeNodeId: string | null;
  availableNodeIds: string[];
  completedNodeIds: string[];
  deck: string[];
  gold: number;
  relics: string[];
  playerHp: number;
  playerMaxHp: number;
  battle: BattleState | null;
  rewardCards: string[];
  rewardGold: number;
  rewardRelicId: string | null;
  activeEventId: string | null;
  shopOffers: {
    nodeId: string;
    cardIds: string[];
    relicId: string;
    boughtCardIds: string[];
    boughtRelic: boolean;
    removedCard: boolean;
  } | null;
}

export function parseVoidDeckSave(value: string | null): VoidDeckSave | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<VoidDeckSave>;
    if (
      parsed.version !== VOID_DECK_SAVE_VERSION ||
      typeof parsed.seed !== 'number' ||
      !Array.isArray(parsed.deck) ||
      !Array.isArray(parsed.rewardCards) ||
      !Array.isArray(parsed.availableNodeIds) ||
      !Array.isArray(parsed.completedNodeIds) ||
      !Array.isArray(parsed.relics) ||
      typeof parsed.gold !== 'number' ||
      typeof parsed.playerHp !== 'number' ||
      typeof parsed.playerMaxHp !== 'number' ||
      !parsed.screen
    ) return null;
    return {
      version: VOID_DECK_SAVE_VERSION,
      seed: parsed.seed,
      screen: parsed.screen,
      currentNodeId: parsed.currentNodeId ?? null,
      activeNodeId: parsed.activeNodeId ?? null,
      availableNodeIds: parsed.availableNodeIds,
      completedNodeIds: parsed.completedNodeIds,
      deck: parsed.deck,
      gold: parsed.gold,
      relics: parsed.relics,
      playerHp: parsed.playerHp,
      playerMaxHp: parsed.playerMaxHp,
      battle: parsed.battle ?? null,
      rewardCards: parsed.rewardCards,
      rewardGold: parsed.rewardGold ?? 0,
      rewardRelicId: parsed.rewardRelicId ?? null,
      activeEventId: parsed.activeEventId ?? null,
      shopOffers: parsed.shopOffers ?? null
    };
  } catch {
    return null;
  }
}
