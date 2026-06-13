import type { EnemyDefinition } from '../types.ts';

export const ENEMY_DEFINITIONS: EnemyDefinition[] = [
  {
    id: 'imp',
    name: '小悪魔',
    rank: 'normal',
    maxHp: 34,
    description: '素早い爪撃と弱体化で隙を作る下級悪魔。',
    intents: [
      { id: 'claw', label: '爪撃 7', description: '7ダメージを与える。', damage: 7 },
      { id: 'hex', label: '衰弱の印', description: '弱体を1付与する。', applyStatus: { status: 'weak', amount: 1 } },
      { id: 'guard-claw', label: '攻撃 5 / 防御 5', description: '5ダメージを与え、5ブロックを得る。', damage: 5, block: 5 }
    ]
  },
  {
    id: 'demon-sorceress',
    name: '魔術師',
    rank: 'normal',
    maxHp: 42,
    description: '魔力障壁と呪詛を操る虚無の術師。',
    intents: [
      { id: 'ward', label: '魔力障壁 12', description: '12ブロックを得る。', block: 12 },
      { id: 'curse', label: '脆弱の呪い', description: '脆弱を2付与する。', applyStatus: { status: 'vulnerable', amount: 2 } },
      { id: 'bolt', label: '魔弾 10', description: '10ダメージを与える。', damage: 10 }
    ]
  },
  {
    id: 'demon-warrior',
    name: '魔戦士',
    rank: 'normal',
    maxHp: 48,
    description: '重い斬撃と堅牢な構えを切り替える前衛。',
    intents: [
      { id: 'cleave', label: '大斬撃 12', description: '12ダメージを与える。', damage: 12 },
      { id: 'brace', label: '防御 10', description: '10ブロックを得る。', block: 10 },
      { id: 'battle-focus', label: '集中 / 防御', description: '集中を1、6ブロックを得る。', block: 6, selfStatus: { status: 'focus', amount: 1 } }
    ]
  },
  {
    id: 'dragon-demon-boss',
    name: '竜魔王',
    rank: 'boss',
    maxHp: 96,
    description: '三つの封印の先で待つ、虚無に堕ちた竜王。',
    intents: [
      { id: 'scale-wall', label: '竜鱗 20', description: '20ブロックを得る。', block: 20 },
      { id: 'void-roar', label: '虚無の咆哮', description: '弱体を1付与する。', applyStatus: { status: 'weak', amount: 1 } },
      { id: 'dragon-hammer', label: '竜槌 22', description: '22ダメージを与える。', damage: 22 },
      { id: 'blood-flame', label: '血炎 3', description: '出血を3付与する。', applyStatus: { status: 'bleed', amount: 3 } },
      { id: 'dominion', label: '集中 / 防御', description: '集中を1、10ブロックを得る。', block: 10, selfStatus: { status: 'focus', amount: 1 } }
    ]
  },
  {
    id: 'glitch-scout',
    name: 'グリッチ偵察機',
    rank: 'normal',
    maxHp: 34,
    description: '攻撃と妨害を切り替える高速プローブ。',
    intents: [
      { id: 'jab', label: '攻撃 7', description: '7ダメージを与える。', damage: 7 },
      { id: 'scramble', label: '妨害', description: '弱体を1付与する。', applyStatus: { status: 'weak', amount: 1 } },
      { id: 'jab-guard', label: '攻撃 5 / 防御 5', description: '5ダメージを与え、5ブロックを得る。', damage: 5, block: 5 }
    ]
  },
  {
    id: 'firewall-mender',
    name: '防壁修復機',
    rank: 'normal',
    maxHp: 42,
    description: '防御を固めながら隙を作る修復プロセス。',
    intents: [
      { id: 'brace', label: '防御 12', description: '12ブロックを得る。', block: 12 },
      { id: 'hotfix', label: '補強', description: '7ブロックと集中を1得る。', block: 7, selfStatus: { status: 'focus', amount: 1 } },
      { id: 'pulse', label: 'パルス 10', description: '10ダメージを与える。', damage: 10 }
    ]
  },
  {
    id: 'memory-leech',
    name: 'メモリ吸血体',
    rank: 'normal',
    maxHp: 38,
    description: '長引くほど継続ダメージで圧をかける敵。',
    intents: [
      { id: 'leech', label: '出血 2', description: '出血を2付与する。', applyStatus: { status: 'bleed', amount: 2 } },
      { id: 'bite', label: '噛みつき 9', description: '9ダメージを与える。', damage: 9 },
      { id: 'hide', label: '防御 8', description: '8ブロックを得る。', block: 8 }
    ]
  },
  {
    id: 'cache-wasp',
    name: 'キャッシュ蜂',
    rank: 'normal',
    maxHp: 28,
    description: '小さな攻撃を重ねる軽量ユニット。',
    intents: [
      { id: 'sting', label: '針撃 4x2', description: '合計8ダメージを与える。', damage: 8 },
      { id: 'dart', label: '突撃 6', description: '6ダメージを与える。', damage: 6 },
      { id: 'blur', label: '防御 6', description: '6ブロックを得る。', block: 6 }
    ]
  },
  {
    id: 'null-janitor',
    name: 'ヌル清掃機',
    rank: 'normal',
    maxHp: 48,
    description: '遅いが重い攻撃を予告する清掃ユニット。',
    intents: [
      { id: 'sweep', label: '薙ぎ払い 12', description: '12ダメージを与える。', damage: 12 },
      { id: 'seal', label: '防御 10', description: '10ブロックを得る。', block: 10 },
      { id: 'weaken', label: '静電ノイズ', description: '弱体を2付与する。', applyStatus: { status: 'weak', amount: 2 } }
    ]
  },
  {
    id: 'packet-wraith',
    name: 'パケット亡霊',
    rank: 'normal',
    maxHp: 36,
    description: '脆弱の隙を作ってから攻撃してくる敵。',
    intents: [
      { id: 'mark', label: '露出', description: '脆弱を2付与する。', applyStatus: { status: 'vulnerable', amount: 2 } },
      { id: 'burst', label: 'バースト 11', description: '11ダメージを与える。', damage: 11 },
      { id: 'phase', label: '防御 7', description: '7ブロックを得る。', block: 7 }
    ]
  },
  {
    id: 'fork-daemon',
    name: '分岐デーモン',
    rank: 'elite',
    maxHp: 68,
    description: '攻撃準備と大打撃を切り替える強敵。',
    intents: [
      { id: 'split-hit', label: '分岐撃 6x2', description: '合計12ダメージを与える。', damage: 12 },
      { id: 'harden', label: '防御 16', description: '16ブロックを得る。', block: 16 },
      { id: 'exploit', label: '弱点解析', description: '脆弱を2付与する。', applyStatus: { status: 'vulnerable', amount: 2 } },
      { id: 'heavy-hit', label: 'クラッシュ 18', description: '18ダメージを与える。', damage: 18 }
    ]
  },
  {
    id: 'archive-knight',
    name: 'アーカイブ騎士',
    rank: 'elite',
    maxHp: 74,
    description: '集中を高めながら守りを固める強敵。',
    intents: [
      { id: 'raise-wall', label: '防御 18', description: '18ブロックを得る。', block: 18 },
      { id: 'charge', label: '集中 / 防御', description: '集中を1、8ブロックを得る。', block: 8, selfStatus: { status: 'focus', amount: 1 } },
      { id: 'cleave', label: '斬撃 15', description: '15ダメージを与える。', damage: 15 }
    ]
  },
  {
    id: 'null-warden',
    name: 'ヌル番人',
    rank: 'boss',
    maxHp: 96,
    description: '無計画な防御ターンを咎めるボス。',
    intents: [
      { id: 'ward', label: '防御 20', description: '20ブロックを得る。', block: 20 },
      { id: 'void-signal', label: '弱体 / 予告', description: '弱体を1付与し、重い攻撃を準備する。', applyStatus: { status: 'weak', amount: 1 } },
      { id: 'hammer', label: 'ハンマー 22', description: '22ダメージを与える。', damage: 22 },
      { id: 'bleed-burst', label: '出血 3', description: '出血を3付与する。', applyStatus: { status: 'bleed', amount: 3 } },
      { id: 'stabilize', label: '集中 / 防御', description: '集中を1、10ブロックを得る。', block: 10, selfStatus: { status: 'focus', amount: 1 } }
    ]
  }
];

export const ENEMY_MAP = Object.fromEntries(ENEMY_DEFINITIONS.map((enemy) => [enemy.id, enemy])) as Record<string, EnemyDefinition>;

export const PHASE_ONE_ENCOUNTERS = ['glitch-scout', 'firewall-mender', 'fork-daemon', 'null-warden'];

export function getEnemy(enemyId: string) {
  const enemy = ENEMY_MAP[enemyId];
  if (!enemy) throw new Error(`Unknown enemy: ${enemyId}`);
  return enemy;
}
