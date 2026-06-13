export type CardType = 'attack' | 'skill' | 'tactic' | 'status';
export type CardRarity = 'starter' | 'common' | 'uncommon' | 'rare' | 'temporary';
export type StatusId = 'weak' | 'vulnerable' | 'bleed' | 'focus';
export type CombatPhase = 'player' | 'enemy' | 'victory' | 'defeat';
export type MapNodeType = 'normal' | 'elite' | 'event' | 'rest' | 'shop' | 'boss';
export type RunScreen = 'title' | 'preparation' | 'battle';
export type NormalEnemyId = 'imp' | 'demon-sorceress' | 'demon-warrior';
export type RunEnemyId = NormalEnemyId | 'dragon-demon-boss';
export type PreparationNodeId = 'rest' | 'shop' | RunEnemyId;
export type RunOverlay = 'rest' | 'shop' | 'reward' | 'victory' | 'defeat' | null;

export interface StatusBag {
  weak?: number;
  vulnerable?: number;
  bleed?: number;
  focus?: number;
}

export type CardEffect =
  | { kind: 'damage'; amount: number }
  | { kind: 'block'; amount: number }
  | { kind: 'draw'; amount: number }
  | { kind: 'energy'; amount: number }
  | { kind: 'applyStatus'; status: StatusId; amount: number }
  | { kind: 'selfStatus'; status: StatusId; amount: number }
  | { kind: 'blockDamage'; ratio: number }
  | { kind: 'conditionalDamage'; amount: number; status: StatusId }
  | { kind: 'createTemp'; cardId: string; amount: number };

export interface CardDefinition {
  id: string;
  name: string;
  description: string;
  type: CardType;
  rarity: CardRarity;
  cost: number;
  upgraded: boolean;
  tags: string[];
  effects: CardEffect[];
  upgrade: {
    name?: string;
    cost?: number;
    description?: string;
    effects?: CardEffect[];
    tags?: string[];
  };
}

export interface EnemyIntent {
  id: string;
  label: string;
  description: string;
  damage?: number;
  block?: number;
  applyStatus?: { status: StatusId; amount: number };
  selfStatus?: { status: StatusId; amount: number };
}

export interface EnemyDefinition {
  id: string;
  name: string;
  rank: 'normal' | 'elite' | 'boss';
  maxHp: number;
  description: string;
  intents: EnemyIntent[];
}

export interface FighterState {
  hp: number;
  maxHp: number;
  block: number;
  statuses: StatusBag;
}

export interface EnemyState extends FighterState {
  id: string;
  name: string;
  intentIndex: number;
  level: number;
  attackBonus: number;
}

export interface BattleState {
  seed: number;
  turn: number;
  phase: CombatPhase;
  player: FighterState & {
    energy: number;
    maxEnergy: number;
  };
  enemies: EnemyState[];
  deck: string[];
  drawPile: string[];
  hand: string[];
  discardPile: string[];
  exhaustPile: string[];
  log: string[];
}

export interface CardPlayResult {
  state: BattleState;
  ok: boolean;
  reason?: string;
}

export interface MapNodeDefinition {
  id: string;
  row: number;
  lane: number;
  type: MapNodeType;
  label: string;
  next: string[];
}

export interface RelicDefinition {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'boss';
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
}

export interface EventDefinition {
  id: string;
  title: string;
  body: string;
  choices: EventChoice[];
}
