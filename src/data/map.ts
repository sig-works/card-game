import type { MapNodeDefinition } from '../types.ts';

export const VOID_DECK_MAP: MapNodeDefinition[] = [
  { id: 'n01', row: 1, lane: 1, type: 'normal', label: '通常戦', next: ['n03', 'n04'] },
  { id: 'n02', row: 1, lane: 3, type: 'normal', label: '通常戦', next: ['n04', 'n05'] },
  { id: 'n03', row: 2, lane: 0, type: 'event', label: 'イベント', next: ['n06'] },
  { id: 'n04', row: 2, lane: 2, type: 'shop', label: 'ショップ', next: ['n06', 'n07'] },
  { id: 'n05', row: 2, lane: 4, type: 'elite', label: '強敵', next: ['n07'] },
  { id: 'n06', row: 3, lane: 1, type: 'rest', label: '休憩', next: ['n08', 'n09'] },
  { id: 'n07', row: 3, lane: 3, type: 'normal', label: '通常戦', next: ['n09', 'n10'] },
  { id: 'n08', row: 4, lane: 0, type: 'event', label: 'イベント', next: ['n11'] },
  { id: 'n09', row: 4, lane: 2, type: 'shop', label: 'ショップ', next: ['n11'] },
  { id: 'n10', row: 4, lane: 4, type: 'elite', label: '強敵', next: ['n11'] },
  { id: 'n11', row: 5, lane: 2, type: 'rest', label: '休憩', next: ['n12'] },
  { id: 'n12', row: 6, lane: 2, type: 'normal', label: '通常戦', next: ['n13'] },
  { id: 'n13', row: 7, lane: 2, type: 'boss', label: 'ボス', next: [] }
];

export const START_NODE_IDS = ['n01', 'n02'];

export function getMapNode(nodeId: string) {
  const node = VOID_DECK_MAP.find((candidate) => candidate.id === nodeId);
  if (!node) throw new Error(`Unknown map node: ${nodeId}`);
  return node;
}
