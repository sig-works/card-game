export type AttackVisualEffect = 'slash' | 'impact' | 'energy';
export type VisualStatus = 'weak' | 'vulnerable' | 'poison' | 'bleed' | 'focus';
export type BattleCardType = 'attack' | 'skill' | 'tactic' | 'status';

export interface BattleVisualIntent {
  label: string;
  description: string;
  kind: 'attack' | 'defend' | 'status';
  amount?: number;
  severe: boolean;
}

export interface BattleVisualCard {
  id: string;
  handIndex: number;
  name: string;
  description: string;
  type: BattleCardType;
  cost: number;
  playable: boolean;
  targeted: boolean;
}

export interface BattleVisualEnemy {
  id: string;
  name: string;
  rank: 'normal' | 'elite' | 'boss';
  hp: number;
  maxHp: number;
  block: number;
  statuses: Partial<Record<VisualStatus, number>>;
  intent: BattleVisualIntent;
}

export interface BattleVisualSnapshot {
  encounterId: string;
  playerHp: number;
  playerMaxHp: number;
  playerBlock: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  playerStatuses: Partial<Record<VisualStatus, number>>;
  enemies: BattleVisualEnemy[];
  hand: BattleVisualCard[];
  selectedEnemyId: string | null;
  phase: 'player' | 'enemy' | 'victory' | 'defeat';
  turn: number;
  drawPileCount: number;
  discardPileCount: number;
  exhaustPileCount: number;
}

export type GameVisualEvent =
  | {
      type: 'battle-started';
      encounterId: string;
    }
  | {
      type: 'battle-state-synced';
      snapshot: BattleVisualSnapshot;
    }
  | {
      type: 'enemy-damaged';
      enemyId: string;
      amount: number;
      effect: AttackVisualEffect;
      cardId?: string;
      hitCount?: number;
    }
  | {
      type: 'enemy-defeated';
      enemyId: string;
    }
  | {
      type: 'player-damaged';
      amount: number;
      enemyId?: string;
      effect: AttackVisualEffect;
    }
  | {
      type: 'player-defended';
      amount: number;
      cardId?: string;
    }
  | {
      type: 'player-card-action';
      cardId: string;
      effect: AttackVisualEffect;
    }
  | {
      type: 'status-applied';
      targetId: string;
      status: VisualStatus;
    }
  | {
      type: 'boss-entered';
      enemyId: string;
    }
  | {
      type: 'card-play-requested';
      handIndex: number;
    }
  | {
      type: 'enemy-selected';
      enemyId: string;
    }
  | {
      type: 'end-turn-requested';
    };
