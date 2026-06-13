import { REWARD_CARD_POOL, STARTER_DECK, baseCardId, isUpgradedCardId } from '../data/cards.ts';
import { getEventByIndex } from '../data/events.ts';
import { getMapNode, START_NODE_IDS, VOID_DECK_MAP } from '../data/map.ts';
import { RELIC_POOL } from '../data/relics.ts';
import { shuffle } from '../random/seeded.ts';
import type { MapNodeDefinition } from '../types.ts';

export const STARTING_GOLD = 50;
export const NORMAL_REWARD_GOLD = 22;
export const ELITE_REWARD_GOLD = 36;
export const COIN_ECHO_BONUS_GOLD = 8;

export function createInitialRunState(seed: number) {
  return {
    version: 2,
    seed,
    screen: 'map' as const,
    currentNodeId: null,
    activeNodeId: null,
    availableNodeIds: [...START_NODE_IDS],
    completedNodeIds: [],
    deck: [...STARTER_DECK],
    gold: STARTING_GOLD,
    relics: [],
    playerHp: 70,
    playerMaxHp: 70,
    battle: null,
    rewardCards: [],
    rewardGold: 0,
    rewardRelicId: null,
    activeEventId: null,
    shopOffers: null
  };
}

export function completeMapNode({
  availableNodeIds,
  completedNodeIds,
  nodeId
}: {
  availableNodeIds: string[];
  completedNodeIds: string[];
  nodeId: string;
}) {
  const node = getMapNode(nodeId);
  const completed = [...new Set([...completedNodeIds, nodeId])];
  const next = node.next.filter((id) => !completed.includes(id));
  return [...new Set(next)];
}

export function rewardGoldForNode(type: MapNodeDefinition['type'], relics: string[]) {
  const base = type === 'elite' ? ELITE_REWARD_GOLD : type === 'boss' ? 0 : NORMAL_REWARD_GOLD;
  return base + (relics.includes('coin-echo') && (type === 'normal' || type === 'elite') ? COIN_ECHO_BONUS_GOLD : 0);
}

export function rewardRelicForNode(type: MapNodeDefinition['type'], seed: number, ownedRelics: string[]) {
  if (type !== 'elite') return null;
  return chooseRelic(seed, ownedRelics);
}

export function createCardReward(seed: number) {
  const shuffled = shuffle(REWARD_CARD_POOL, seed);
  return shuffled.items.slice(0, 3);
}

export function chooseRelic(seed: number, ownedRelics: string[]) {
  const pool = RELIC_POOL.filter((relicId) => !ownedRelics.includes(relicId));
  if (pool.length === 0) return null;
  return shuffle(pool, seed).items[0] ?? null;
}

export function createShopOffers(seed: number, nodeId: string, ownedRelics: string[]) {
  return {
    nodeId,
    cardIds: shuffle(REWARD_CARD_POOL, seed + nodeId.length).items.slice(0, 3),
    relicId: chooseRelic(seed + 71, ownedRelics) ?? 'glass-cache',
    boughtCardIds: [],
    boughtRelic: false,
    removedCard: false
  };
}

export function eventForNode(seed: number, nodeId: string) {
  const index = Math.abs(seed + nodeId.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0));
  return getEventByIndex(index);
}

export function firstUpgradeableCardIndex(deck: string[]) {
  return deck.findIndex((cardId) => !isUpgradedCardId(cardId) && baseCardId(cardId) !== 'ghost-key');
}

export function upgradeDeckCard(deck: string[], index: number) {
  if (index < 0 || index >= deck.length || isUpgradedCardId(deck[index])) return deck;
  const next = [...deck];
  next[index] = `${baseCardId(next[index])}__up`;
  return next;
}

export function removeFirstStarterCard(deck: string[]) {
  const index = deck.findIndex((cardId) => ['edge-cut', 'guard-loop', 'signal-scan'].includes(baseCardId(cardId)));
  if (index < 0 || deck.length <= 1) return deck;
  return deck.filter((_, candidateIndex) => candidateIndex !== index);
}

export function nodeProgressLabel(nodeId: string | null) {
  if (!nodeId) return '開始前';
  const node = getMapNode(nodeId);
  return `${node.row}列目 / ${node.label}`;
}

export { VOID_DECK_MAP, getMapNode };
