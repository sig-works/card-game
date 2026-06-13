import type { CardDefinition } from '../types.ts';

export const STARTER_DECK = [
  'edge-cut', 'edge-cut', 'edge-cut', 'edge-cut', 'edge-cut',
  'guard-loop', 'guard-loop', 'guard-loop', 'guard-loop',
  'signal-scan'
];

export const CARD_DEFINITIONS: CardDefinition[] = [
  {
    id: 'edge-cut',
    name: 'ブルーエッジ',
    description: '槍の青い軌跡で6ダメージ。',
    type: 'attack',
    rarity: 'starter',
    cost: 1,
    upgraded: false,
    tags: ['single-target'],
    effects: [{ kind: 'damage', amount: 6 }],
    upgrade: { name: 'ブルーエッジ+', description: '槍の青い軌跡で9ダメージ。', effects: [{ kind: 'damage', amount: 9 }] }
  },
  {
    id: 'guard-loop',
    name: 'シールドループ',
    description: '盾に光壁を巡らせ、5ブロック。',
    type: 'skill',
    rarity: 'starter',
    cost: 1,
    upgraded: false,
    tags: ['block'],
    effects: [{ kind: 'block', amount: 5 }],
    upgrade: { name: 'シールドループ+', description: '盾に光壁を巡らせ、8ブロック。', effects: [{ kind: 'block', amount: 8 }] }
  },
  {
    id: 'signal-scan',
    name: 'シグナルサーチ',
    description: '戦場の信号を読み、カードを2枚引く。',
    type: 'tactic',
    rarity: 'starter',
    cost: 1,
    upgraded: false,
    tags: ['draw'],
    effects: [{ kind: 'draw', amount: 2 }],
    upgrade: { name: 'シグナルサーチ+', cost: 0, description: '戦場の信号を読み、カードを2枚引く。', effects: [{ kind: 'draw', amount: 2 }] }
  },
  {
    id: 'zero-prick',
    name: 'ゼロスティング',
    description: '隙を突き、3ダメージ。',
    type: 'attack',
    rarity: 'common',
    cost: 0,
    upgraded: false,
    tags: ['zero-cost'],
    effects: [{ kind: 'damage', amount: 3 }],
    upgrade: { name: 'ゼロスティング+', description: '隙を突き、5ダメージ。', effects: [{ kind: 'damage', amount: 5 }] }
  },
  {
    id: 'cache-vent',
    name: 'コアベント',
    description: '盾の蓄積光を解放し、エネルギーを2得る。廃棄。',
    type: 'tactic',
    rarity: 'common',
    cost: 0,
    upgraded: false,
    tags: ['energy', 'exhaust'],
    effects: [{ kind: 'energy', amount: 2 }],
    upgrade: { name: 'コアベント+', description: '盾の蓄積光を解放し、エネルギーを3得る。廃棄。', effects: [{ kind: 'energy', amount: 3 }] }
  },
  {
    id: 'forked-needle',
    name: 'ツインニードル',
    description: '槍で4ダメージを2回与える。',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    upgraded: false,
    tags: ['multi-hit'],
    effects: [{ kind: 'damage', amount: 4 }, { kind: 'damage', amount: 4 }],
    upgrade: { name: 'ツインニードル+', description: '槍で5ダメージを2回与える。', effects: [{ kind: 'damage', amount: 5 }, { kind: 'damage', amount: 5 }] }
  },
  {
    id: 'hard-shell',
    name: 'アイギスシェル',
    description: '硬質光壁を展開し、9ブロック。',
    type: 'skill',
    rarity: 'common',
    cost: 2,
    upgraded: false,
    tags: ['block'],
    effects: [{ kind: 'block', amount: 9 }],
    upgrade: { name: 'アイギスシェル+', description: '硬質光壁を展開し、13ブロック。', effects: [{ kind: 'block', amount: 13 }] }
  },
  {
    id: 'stress-mark',
    name: 'ブレイクサイン',
    description: '弱点の印を刻み、脆弱を2付与。',
    type: 'tactic',
    rarity: 'common',
    cost: 1,
    upgraded: false,
    tags: ['debuff'],
    effects: [{ kind: 'applyStatus', status: 'vulnerable', amount: 2 }],
    upgrade: { name: 'ブレイクサイン+', cost: 0, description: '弱点の印を刻み、脆弱を2付与。', effects: [{ kind: 'applyStatus', status: 'vulnerable', amount: 2 }] }
  },
  {
    id: 'noise-fog',
    name: 'ノイズヴェール',
    description: 'ノイズの幕で弱体を2付与し、3ブロック。',
    type: 'skill',
    rarity: 'common',
    cost: 1,
    upgraded: false,
    tags: ['debuff', 'block'],
    effects: [{ kind: 'applyStatus', status: 'weak', amount: 2 }, { kind: 'block', amount: 3 }],
    upgrade: { name: 'ノイズヴェール+', description: 'ノイズの幕で弱体を3付与し、4ブロック。', effects: [{ kind: 'applyStatus', status: 'weak', amount: 3 }, { kind: 'block', amount: 4 }] }
  },
  {
    id: 'bleed-script',
    name: 'ブラッドルーン',
    description: '槍先で裂傷のルーンを刻み、出血を3付与。',
    type: 'tactic',
    rarity: 'common',
    cost: 1,
    upgraded: false,
    tags: ['damage-over-time'],
    effects: [{ kind: 'applyStatus', status: 'bleed', amount: 3 }],
    upgrade: { name: 'ブラッドルーン+', description: '槍先で裂傷のルーンを刻み、出血を5付与。', effects: [{ kind: 'applyStatus', status: 'bleed', amount: 5 }] }
  },
  {
    id: 'buffer-copy',
    name: 'バッファミラー',
    description: '防御記録を複写し、カードを1枚引いて4ブロック。',
    type: 'skill',
    rarity: 'common',
    cost: 1,
    upgraded: false,
    tags: ['draw', 'block'],
    effects: [{ kind: 'draw', amount: 1 }, { kind: 'block', amount: 4 }],
    upgrade: { name: 'バッファミラー+', description: '防御記録を複写し、カードを2枚引いて4ブロック。', effects: [{ kind: 'draw', amount: 2 }, { kind: 'block', amount: 4 }] }
  },
  {
    id: 'counterseal',
    name: 'リフレクトセイバー',
    description: '現在のブロックの80%分、反射斬撃でダメージ。',
    type: 'attack',
    rarity: 'uncommon',
    cost: 1,
    upgraded: false,
    tags: ['block-scaling'],
    effects: [{ kind: 'blockDamage', ratio: 0.8 }],
    upgrade: { name: 'リフレクトセイバー+', description: '現在のブロックと同じ値を反射斬撃でダメージ。', effects: [{ kind: 'blockDamage', ratio: 1 }] }
  },
  {
    id: 'overclock',
    name: 'オーバードライブ',
    description: '鎧の出力を上げ、集中1とエネルギー1を得る。廃棄。',
    type: 'tactic',
    rarity: 'uncommon',
    cost: 1,
    upgraded: false,
    tags: ['energy', 'exhaust'],
    effects: [{ kind: 'selfStatus', status: 'focus', amount: 1 }, { kind: 'energy', amount: 1 }],
    upgrade: { name: 'オーバードライブ+', cost: 0, description: '鎧の出力を上げ、集中1とエネルギー1を得る。廃棄。', effects: [{ kind: 'selfStatus', status: 'focus', amount: 1 }, { kind: 'energy', amount: 1 }] }
  },
  {
    id: 'afterimage',
    name: 'ミラージュキー',
    description: '一時カード「ゴーストキー」を2枚手札に加える。',
    type: 'tactic',
    rarity: 'uncommon',
    cost: 1,
    upgraded: false,
    tags: ['temporary-card'],
    effects: [{ kind: 'createTemp', cardId: 'ghost-key', amount: 2 }],
    upgrade: { name: 'ミラージュキー+', cost: 0, description: '一時カード「ゴーストキー」を2枚手札に加える。', effects: [{ kind: 'createTemp', cardId: 'ghost-key', amount: 2 }] }
  },
  {
    id: 'puncture-line',
    name: 'ピアスライン',
    description: '一直線の突撃で7ダメージ。対象が脆弱なら、さらに7ダメージ。',
    type: 'attack',
    rarity: 'uncommon',
    cost: 2,
    upgraded: false,
    tags: ['conditional-damage'],
    effects: [{ kind: 'damage', amount: 7 }, { kind: 'conditionalDamage', amount: 7, status: 'vulnerable' }],
    upgrade: { name: 'ピアスライン+', description: '一直線の突撃で9ダメージ。対象が脆弱なら、さらに9ダメージ。', effects: [{ kind: 'damage', amount: 9 }, { kind: 'conditionalDamage', amount: 9, status: 'vulnerable' }] }
  },
  {
    id: 'clean-break',
    name: 'ブレイクスルー',
    description: '全力の突破撃で14ダメージ。廃棄。',
    type: 'attack',
    rarity: 'uncommon',
    cost: 2,
    upgraded: false,
    tags: ['exhaust'],
    effects: [{ kind: 'damage', amount: 14 }],
    upgrade: { name: 'ブレイクスルー+', description: '全力の突破撃で18ダメージ。廃棄。', effects: [{ kind: 'damage', amount: 18 }] }
  },
  {
    id: 'mirror-guard',
    name: 'ミラーガード',
    description: '盾で受け流し、6ブロックを得て6ダメージ。',
    type: 'skill',
    rarity: 'uncommon',
    cost: 2,
    upgraded: false,
    tags: ['block', 'damage'],
    effects: [{ kind: 'block', amount: 6 }, { kind: 'damage', amount: 6 }],
    upgrade: { name: 'ミラーガード+', description: '盾で受け流し、9ブロックを得て9ダメージ。', effects: [{ kind: 'block', amount: 9 }, { kind: 'damage', amount: 9 }] }
  },
  {
    id: 'data-siphon',
    name: 'ドレインスピア',
    description: '槍で5ダメージを与え、カードを1枚引く。',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    upgraded: false,
    tags: ['draw'],
    effects: [{ kind: 'damage', amount: 5 }, { kind: 'draw', amount: 1 }],
    upgrade: { name: 'ドレインスピア+', description: '槍で7ダメージを与え、カードを1枚引く。', effects: [{ kind: 'damage', amount: 7 }, { kind: 'draw', amount: 1 }] }
  },
  {
    id: 'cold-boot',
    name: 'フロストリブート',
    description: '冷却防壁で12ブロック。自分に弱体を1付与。',
    type: 'skill',
    rarity: 'uncommon',
    cost: 1,
    upgraded: false,
    tags: ['block', 'self-debuff'],
    effects: [{ kind: 'block', amount: 12 }, { kind: 'selfStatus', status: 'weak', amount: 1 }],
    upgrade: { name: 'フロストリブート+', description: '冷却防壁で15ブロック。自分に弱体を1付与。', effects: [{ kind: 'block', amount: 15 }, { kind: 'selfStatus', status: 'weak', amount: 1 }] }
  },
  {
    id: 'surge-lance',
    name: 'サージランス',
    description: '帯電した槍で11ダメージ。対象が出血中ならエネルギー1。',
    type: 'attack',
    rarity: 'rare',
    cost: 2,
    upgraded: false,
    tags: ['conditional-energy'],
    effects: [{ kind: 'damage', amount: 11 }, { kind: 'conditionalDamage', amount: 0, status: 'bleed' }, { kind: 'energy', amount: 1 }],
    upgrade: { name: 'サージランス+', description: '帯電した槍で15ダメージ。対象が出血中ならエネルギー1。', effects: [{ kind: 'damage', amount: 15 }, { kind: 'conditionalDamage', amount: 0, status: 'bleed' }, { kind: 'energy', amount: 1 }] }
  },
  {
    id: 'blackout',
    name: 'ブラックアウト',
    description: '暗い信号波で弱体3、脆弱3を付与。廃棄。',
    type: 'tactic',
    rarity: 'rare',
    cost: 2,
    upgraded: false,
    tags: ['debuff', 'exhaust'],
    effects: [{ kind: 'applyStatus', status: 'weak', amount: 3 }, { kind: 'applyStatus', status: 'vulnerable', amount: 3 }],
    upgrade: { name: 'ブラックアウト+', cost: 1, description: '暗い信号波で弱体3、脆弱3を付与。廃棄。', effects: [{ kind: 'applyStatus', status: 'weak', amount: 3 }, { kind: 'applyStatus', status: 'vulnerable', amount: 3 }] }
  },
  {
    id: 'cascade-wall',
    name: 'カスケードウォール',
    description: '敵1体につき5ブロックを得る。',
    type: 'skill',
    rarity: 'rare',
    cost: 2,
    upgraded: false,
    tags: ['block'],
    effects: [{ kind: 'block', amount: 5 }],
    upgrade: { name: 'カスケードウォール+', description: '敵1体につき7ブロックを得る。', effects: [{ kind: 'block', amount: 7 }] }
  },
  {
    id: 'void-hammer',
    name: 'ヴォイドブレイカー',
    description: '虚無を叩き込む重撃で24ダメージ。廃棄。',
    type: 'attack',
    rarity: 'rare',
    cost: 3,
    upgraded: false,
    tags: ['exhaust', 'heavy'],
    effects: [{ kind: 'damage', amount: 24 }],
    upgrade: { name: 'ヴォイドブレイカー+', description: '虚無を叩き込む重撃で32ダメージ。廃棄。', effects: [{ kind: 'damage', amount: 32 }] }
  },
  {
    id: 'ghost-key',
    name: 'ゴーストキー',
    description: '幻鍵の小盾で3ブロック。廃棄。',
    type: 'skill',
    rarity: 'temporary',
    cost: 0,
    upgraded: false,
    tags: ['temporary', 'exhaust'],
    effects: [{ kind: 'block', amount: 3 }],
    upgrade: { name: 'ゴーストキー+', description: '幻鍵の小盾で5ブロック。廃棄。', effects: [{ kind: 'block', amount: 5 }] }
  }
];

export const CARD_MAP = Object.fromEntries(CARD_DEFINITIONS.map((card) => [card.id, card])) as Record<string, CardDefinition>;

export function baseCardId(cardId: string) {
  return cardId.endsWith('__up') ? cardId.slice(0, -4) : cardId;
}

export function isUpgradedCardId(cardId: string) {
  return cardId.endsWith('__up');
}

export function getCard(cardId: string) {
  const base = baseCardId(cardId);
  const card = CARD_MAP[base];
  if (!card) throw new Error(`Unknown card: ${cardId}`);
  return isUpgradedCardId(cardId) ? { ...upgradeCard(card), id: cardId } : card;
}

export function upgradeCard(card: CardDefinition): CardDefinition {
  if (card.upgraded) return card;
  return {
    ...card,
    name: card.upgrade.name ?? `${card.name}+`,
    description: card.upgrade.description ?? card.description,
    cost: card.upgrade.cost ?? card.cost,
    effects: card.upgrade.effects ?? card.effects,
    tags: card.upgrade.tags ?? card.tags,
    upgraded: true
  };
}

export const REWARD_CARD_POOL = CARD_DEFINITIONS
  .filter((card) => card.rarity !== 'starter' && card.rarity !== 'temporary')
  .map((card) => card.id);
