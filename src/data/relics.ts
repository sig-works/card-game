import type { RelicDefinition } from '../types.ts';

export const RELIC_DEFINITIONS: RelicDefinition[] = [
  { id: 'seed-core', name: '種火コア', description: '戦闘開始時、最大エネルギーが1増える。', rarity: 'rare' },
  { id: 'glass-cache', name: 'ガラスキャッシュ', description: '戦闘開始時、4ブロックを得る。', rarity: 'common' },
  { id: 'bleed-lens', name: '出血レンズ', description: '戦闘開始時、最初の敵に出血を1付与する。', rarity: 'common' },
  { id: 'static-coat', name: '静電コート', description: '戦闘開始時、すべての敵に弱体を1付与する。', rarity: 'common' },
  { id: 'repair-nanite', name: '修復ナノマシン', description: '戦闘後、HPを4回復する。', rarity: 'common' },
  { id: 'coin-echo', name: 'コイン反響板', description: '戦闘報酬のゴールドが8増える。', rarity: 'common' },
  { id: 'anchor-plate', name: 'アンカープレート', description: '入手時、最大HPが6増え、HPを6回復する。', rarity: 'rare' },
  { id: 'boss-key', name: 'ボス鍵', description: 'ボス戦開始時、集中を1得る。', rarity: 'boss' }
];

export const RELIC_MAP = Object.fromEntries(RELIC_DEFINITIONS.map((relic) => [relic.id, relic])) as Record<string, RelicDefinition>;
export const RELIC_POOL = RELIC_DEFINITIONS.filter((relic) => relic.rarity !== 'boss').map((relic) => relic.id);

export function getRelic(relicId: string) {
  const relic = RELIC_MAP[relicId];
  if (!relic) throw new Error(`Unknown relic: ${relicId}`);
  return relic;
}
