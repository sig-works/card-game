import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Activity,
  Archive,
  Coins,
  Gift,
  Heart,
  HeartPulse,
  Layers3,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';

import { cardGameAssetUrl } from './asset-registry.ts';
import { PreparationPhase } from './components/preparation/PreparationPhase.tsx';
import { createBattle, endPlayerTurn, getEnemyIntent, playCard, STARTER_DECK } from './core/battle.ts';
import {
  buyShopCard,
  canChallengeBoss,
  createCardReward,
  createInitialRunState,
  enterPreparationPhase,
  NORMAL_REWARD_GOLD,
  resolveNormalBattleVictory,
  useRest,
  visitShop
} from './core/run.ts';
import { baseCardId, getCard } from './data/cards.ts';
import { getEnemy } from './data/enemies.ts';
import { PhaserBattleView } from './phaser/PhaserBattleView.tsx';
import { createGameEventBus, type GameEventBus } from './phaser/gameEvents.ts';
import type {
  AttackVisualEffect,
  BattleVisualSnapshot,
  VisualStatus
} from './phaser/types/phaserEvents.ts';
import {
  CARD_GAME_SAVE_KEY,
  CARD_GAME_SAVE_VERSION,
  LEGACY_SAVE_KEY,
  parseCardGameSave,
  type CardGameSave
} from './save/storage.ts';
import type { BattleState, CardDefinition, EnemyState, NormalEnemyId, RunEnemyId, StatusBag, StatusId } from './types.ts';

const EMPTY_RUN: CardGameSave = {
  version: CARD_GAME_SAVE_VERSION,
  seed: 1,
  screen: 'title',
  overlay: null,
  preparationCycle: 1,
  shopVisitedCycle: null,
  shopInventory: {
    cycle: 1,
    cardIds: [],
    boughtCardIds: []
  },
  deck: [...STARTER_DECK],
  gold: 0,
  playerHp: 70,
  playerMaxHp: 70,
  clearedEnemyIds: [],
  enemyLevels: {
    imp: 1,
    'demon-sorceress': 1,
    'demon-warrior': 1
  },
  restUsed: false,
  currentEnemyId: null,
  battle: null,
  rewardCards: [],
  rewardGold: 0
};

type FeedbackCue = 'idle' | 'attack' | 'guard' | 'reward' | 'danger' | 'map';
type SoundCue = 'start' | 'card' | 'guard' | 'reward' | 'danger' | 'shop';

let audioContext: AudioContext | null = null;

function playSoundCue(cue: SoundCue, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
  const AudioContextCtor = window.AudioContext ?? audioWindow.webkitAudioContext;
  if (!AudioContextCtor) return;

  audioContext ??= new AudioContextCtor();
  const context = audioContext;
  const now = context.currentTime;
  const settings = {
    start: [220, 440],
    card: [520, 760],
    guard: [280, 360],
    reward: [660, 990],
    danger: [180, 120],
    shop: [420, 520]
  } satisfies Record<SoundCue, [number, number]>;
  const [start, end] = settings[cue];
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = cue === 'danger' ? 'sawtooth' : 'triangle';
  oscillator.frequency.setValueAtTime(start, now);
  oscillator.frequency.exponentialRampToValueAtTime(end, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(cue === 'danger' ? 0.08 : 0.05, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  oscillator.connect(gain);
  gain.connect(context.destination);
  void context.resume();
  oscillator.start(now);
  oscillator.stop(now + 0.2);
}

const STATUS_LABELS: Record<StatusId, string> = {
  weak: '弱体',
  vulnerable: '脆弱',
  bleed: '出血',
  focus: '集中'
};

const TYPE_LABELS = {
  attack: '攻撃',
  skill: '防御',
  tactic: '戦術',
  status: '状態'
};

const RARITY_LABELS = {
  starter: '初期',
  common: '通常',
  uncommon: '希少',
  rare: 'レア',
  temporary: '一時'
};

const TAG_LABELS: Record<string, string> = {
  'single-target': '単体',
  block: '防御',
  draw: 'ドロー',
  'zero-cost': '0コスト',
  energy: 'エネルギー',
  exhaust: '廃棄',
  'multi-hit': '連撃',
  debuff: '弱体化',
  'damage-over-time': '継続ダメージ',
  'block-scaling': '防御参照',
  'temporary-card': '一時カード',
  'conditional-damage': '条件ダメージ',
  damage: '攻撃',
  'self-debuff': '自分に弱体',
  'conditional-energy': '条件エネルギー',
  heavy: '大技',
  temporary: '一時'
};

function createRun(seed: number): CardGameSave {
  return createInitialRunState(seed);
}

function statusEntries(statuses: StatusBag) {
  return (Object.entries(statuses) as Array<[StatusId, number]>).filter(([, value]) => value > 0);
}

function createEnemyBattle(run: CardGameSave, enemyId: RunEnemyId) {
  return createBattle({
    seed: run.seed + run.preparationCycle * 101 + enemyId.length * 17,
    deck: run.deck,
    enemyIds: [enemyId],
    enemyLevel: enemyId === 'dragon-demon-boss' ? 1 : run.enemyLevels[enemyId],
    playerHp: run.playerHp,
    playerMaxHp: run.playerMaxHp
  });
}

function battleVisualSnapshot(run: CardGameSave, selectedEnemyId: string | null): BattleVisualSnapshot | null {
  if (!run.battle) return null;
  return {
    encounterId: run.currentEnemyId ?? `battle-${run.seed}`,
    playerHp: run.battle.player.hp,
    playerMaxHp: run.battle.player.maxHp,
    playerBlock: run.battle.player.block,
    playerEnergy: run.battle.player.energy,
    playerMaxEnergy: run.battle.player.maxEnergy,
    playerStatuses: { ...run.battle.player.statuses } as Record<VisualStatus, number>,
    enemies: run.battle.enemies.map((enemy) => ({
      ...(() => {
        const intent = getEnemyIntent(enemy);
        return {
          intent: {
            label: intent.label,
            description: intent.description,
            kind: intent.damage ? 'attack' as const : intent.block ? 'defend' as const : 'status' as const,
            amount: intent.damage ?? intent.block ?? intent.applyStatus?.amount ?? intent.selfStatus?.amount,
            severe: (intent.damage ?? 0) >= 14
          }
        };
      })(),
      id: enemy.id,
      name: enemy.name,
      rank: getEnemy(enemy.id).rank,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      block: enemy.block,
      statuses: { ...enemy.statuses } as Record<VisualStatus, number>
    })),
    hand: run.battle.hand.map((cardId, handIndex) => {
      const card = getCard(cardId);
      return {
        id: cardId,
        handIndex,
        name: card.name,
        description: card.description,
        type: card.type,
        cost: card.cost,
        playable: run.battle?.phase === 'player' && run.battle.player.energy >= card.cost,
        targeted: card.effects.some((effect) =>
          effect.kind === 'damage'
          || effect.kind === 'applyStatus'
          || effect.kind === 'blockDamage'
          || effect.kind === 'conditionalDamage'
        )
      };
    }),
    selectedEnemyId,
    phase: run.battle.phase,
    turn: run.battle.turn,
    drawPileCount: run.battle.drawPile.length,
    discardPileCount: run.battle.discardPile.length,
    exhaustPileCount: run.battle.exhaustPile.length
  };
}

function emitNewStatuses(
  eventBus: GameEventBus,
  targetId: string,
  previous: StatusBag,
  next: StatusBag
) {
  (Object.keys(next) as StatusId[]).forEach((status) => {
    if ((next[status] ?? 0) <= (previous[status] ?? 0)) return;
    eventBus.emit({
      type: 'status-applied',
      targetId,
      status: status as VisualStatus
    });
  });
}

function emitBattleVisualDiff(
  eventBus: GameEventBus,
  previous: BattleState,
  next: BattleState,
  effect: AttackVisualEffect,
  cardId?: string,
  hitCount = 1,
  showDefenseAction = true
) {
  previous.enemies.forEach((previousEnemy) => {
    const nextEnemy = next.enemies.find((enemy) => enemy.id === previousEnemy.id);
    if (!nextEnemy) return;
    const damage = Math.max(
      0,
      previousEnemy.hp + previousEnemy.block - nextEnemy.hp - nextEnemy.block
    );
    if (damage > 0) {
      eventBus.emit({ type: 'enemy-damaged', enemyId: nextEnemy.id, amount: damage, effect, cardId, hitCount });
    }
    emitNewStatuses(eventBus, nextEnemy.id, previousEnemy.statuses, nextEnemy.statuses);
    if (previousEnemy.hp > 0 && nextEnemy.hp <= 0) {
      eventBus.emit({ type: 'enemy-defeated', enemyId: nextEnemy.id });
    }
  });

  const playerDamage = Math.max(0, previous.player.hp - next.player.hp);
  if (playerDamage > 0) {
    const attacker = previous.enemies.find((enemy) => enemy.hp > 0 && (getEnemyIntent(enemy).damage ?? 0) > 0);
    const attackerDamage = attacker ? getEnemyIntent(attacker).damage ?? 0 : 0;
    eventBus.emit({
      type: 'player-damaged',
      amount: playerDamage,
      enemyId: attacker?.id,
      effect: attackerDamage >= 14 ? 'impact' : 'slash'
    });
  }

  const playerDefense = Math.max(0, next.player.block - previous.player.block);
  if (playerDefense > 0) {
    eventBus.emit({
      type: 'player-defended',
      amount: playerDefense,
      cardId: showDefenseAction ? cardId : undefined
    });
  }
  emitNewStatuses(eventBus, 'player', previous.player.statuses, next.player.statuses);
}

function StatusBadges({ statuses }: { statuses: StatusBag }) {
  const entries = statusEntries(statuses);
  if (entries.length === 0) return <span className="vd-status-empty">状態なし</span>;
  return (
    <span className="vd-status-row">
      {entries.map(([status, value]) => (
        <span className={`vd-status vd-status--${status}`} key={status}>
          {STATUS_LABELS[status]} {value}
        </span>
      ))}
    </span>
  );
}

function HealthValue({ value, max }: { value: number; max?: number }) {
  return (
    <span className="vd-health-value" aria-label={`HP ${value}${max === undefined ? '' : `/${max}`}`}>
      <Heart aria-hidden="true" />
      <strong>{value}{max !== undefined && <small>/{max}</small>}</strong>
    </span>
  );
}

function intentDisplay(intent: ReturnType<typeof getEnemyIntent>) {
  const multiHit = intent.label.match(/(\d+)\s*[x×]\s*(\d+)/i);
  const attackValue = multiHit ? `${multiHit[1]}×${multiHit[2]}` : intent.damage;
  return (
    <>
      {intent.damage && <span className="vd-intent-value vd-intent-value--attack"><Swords aria-hidden="true" /><strong>{attackValue}</strong></span>}
      {intent.block && <span className="vd-intent-value vd-intent-value--block"><Shield aria-hidden="true" /><strong>{intent.block}</strong></span>}
      {intent.applyStatus && <span className="vd-intent-value vd-intent-value--status"><Sparkles aria-hidden="true" /><strong>{intent.applyStatus.amount}</strong></span>}
      {intent.selfStatus && <span className="vd-intent-value vd-intent-value--status"><Sparkles aria-hidden="true" /><strong>{intent.selfStatus.amount}</strong></span>}
    </>
  );
}

function cardGlyph(card: CardDefinition) {
  if (card.type === 'attack') return '槍';
  if (card.type === 'skill') return '盾';
  if (card.type === 'status') return '印';
  return '光';
}

function CardView({
  card,
  disabled,
  index,
  onPlay
}: {
  card: CardDefinition;
  disabled: boolean;
  index: number;
  onPlay: (index: number) => void;
}) {
  return (
    <button
      className={`vd-card vd-card--${card.type}`}
      type="button"
      disabled={disabled}
      onClick={() => onPlay(index)}
      title={card.description}
      aria-label={`${card.name}、コスト${card.cost}。${card.description}`}
    >
      <span className="vd-card-top">
        <span className="vd-cost">{card.cost}</span>
        <span className="vd-card-type">{TYPE_LABELS[card.type]}</span>
      </span>
      <span className="vd-card-art" aria-hidden="true">{cardGlyph(card)}</span>
      <strong className="vd-card-name">{card.name}</strong>
      <span className="vd-card-text">{card.description}</span>
      <span className="vd-card-tags">
        <small>{RARITY_LABELS[card.rarity]}</small>
        {card.tags.slice(0, 3).map((tag) => <small key={tag}>{TAG_LABELS[tag] ?? tag}</small>)}
      </span>
    </button>
  );
}

function RunHeader({
  run,
  soundEnabled,
  onReset,
  onToggleSound,
  motionReduced,
  onToggleMotion,
  pileCounts,
  compact = false
}: {
  run: CardGameSave;
  soundEnabled?: boolean;
  onReset?: () => void;
  onToggleSound?: () => void;
  motionReduced?: boolean;
  onToggleMotion?: () => void;
  pileCounts?: { draw: number; discard: number };
  compact?: boolean;
}) {
  return (
    <header className={`vd-topline ${compact ? 'vd-topline--compact' : ''}`}>
      {!compact && (
        <div className="vd-topline-title">
          <span className="vd-kicker">CARD GAME</span>
          <h1>{run.currentEnemyId ? getEnemy(run.currentEnemyId).name : '準備フェーズ'}</h1>
        </div>
      )}
      <div className="vd-run-stats">
        {!compact && <span><HeartPulse /> {run.playerHp}/{run.playerMaxHp}</span>}
        <span><Coins /> {run.gold}</span>
        <span><Gift /> {run.deck.length}</span>
        {pileCounts && (
          <>
            <span aria-label={`山札 ${pileCounts.draw}`} title="山札"><Layers3 /> <strong>{pileCounts.draw}</strong></span>
            <span aria-label={`捨札 ${pileCounts.discard}`} title="捨札"><Archive /> <strong>{pileCounts.discard}</strong></span>
          </>
        )}
      </div>
      {(onToggleMotion || onToggleSound || onReset) && (
        <div className="vd-run-controls">
        {onToggleMotion && (
          <button className="vd-icon-button" type="button" onClick={onToggleMotion} aria-label={motionReduced ? '通常演出にする' : '演出を減らす'} title={motionReduced ? '軽減演出' : '通常演出'}>
            <Activity />
          </button>
        )}
        {onToggleSound && (
          <button className="vd-icon-button" type="button" onClick={onToggleSound} aria-label={soundEnabled ? '効果音をオフ' : '効果音をオン'}>
            {soundEnabled ? <Volume2 /> : <VolumeX />}
          </button>
        )}
        {onReset && <button className="vd-icon-button" type="button" onClick={onReset} aria-label="ランをリセット"><RotateCcw /></button>}
        </div>
      )}
    </header>
  );
}

function TitleScreen({
  hasSave,
  soundEnabled,
  onStart,
  onResume,
  onToggleSound
}: {
  hasSave: boolean;
  soundEnabled: boolean;
  onStart: () => void;
  onResume: () => void;
  onToggleSound: () => void;
}) {
  return (
    <section className="vd-title">
      <div className="vd-title-copy">
        <div className="vd-title-content">
          <div className="vd-title-genre" aria-label="ローグライク デッキ構築">
            <span>ROGUELIKE</span>
            <i aria-hidden="true" />
            <span>DECKBUILDER</span>
          </div>
          <h1><span>CARD</span><span>GAME</span></h1>
          <p>敵の次の一手を読み、カードを選び、拠点を守り抜け。戦うたびに強くなる悪魔へ、研ぎ澄ましたデッキで挑め。</p>
          <div className="vd-title-features" aria-label="ゲームの特徴">
            <span>行動予告</span>
            <span>デッキ構築</span>
            <span>繰り返す戦況</span>
          </div>
          <div className="vd-title-actions">
            <button className="vd-primary-button vd-title-start" type="button" onClick={onStart}>
              <Swords aria-hidden="true" />
              <span><strong>新しいゲーム</strong><small>最初から始める</small></span>
            </button>
            <button className="vd-secondary-button vd-title-resume" type="button" disabled={!hasSave} onClick={onResume}>
              <RotateCcw aria-hidden="true" />
              <span><strong>ゲームを続ける</strong><small>{hasSave ? '保存した拠点から再開' : 'セーブデータなし'}</small></span>
            </button>
          </div>
          <button className="vd-title-sound" type="button" onClick={onToggleSound}>
            {soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            効果音 {soundEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="vd-title-hero" aria-hidden="true">
          <img className="vd-title-character" src={cardGameAssetUrl('images/player/valkyrie.png')} alt="" />
        </div>
      </div>
    </section>
  );
}

function EnemyPanel({ enemy, selected, onSelect }: { enemy: EnemyState; selected: boolean; onSelect: (enemyId: string) => void }) {
  const intent = getEnemyIntent(enemy);
  return (
    <div className={`vd-enemy ${selected ? 'vd-enemy--selected' : ''}`}>
      <span className="vd-enemy-intent" aria-hidden="true">{intentDisplay(intent)}</span>
      <button
        className="vd-enemy-vitals"
        type="button"
        disabled={enemy.hp <= 0}
        onClick={() => onSelect(enemy.id)}
        aria-label={`${enemy.name}、HP ${enemy.hp}/${enemy.maxHp}、次の行動 ${intent.description}`}
      >
        <HealthValue value={enemy.hp} max={enemy.maxHp} />
        {enemy.block > 0 && <span className="vd-shield-value"><Shield aria-hidden="true" /><strong>{enemy.block}</strong></span>}
        {statusEntries(enemy.statuses).length > 0 && <StatusBadges statuses={enemy.statuses} />}
      </button>
    </div>
  );
}

function BattleScreen({
  run,
  eventBus,
  selectedEnemyId,
  error,
  onSelectEnemy,
  onPlayCard,
  onEndTurn,
  motionReduced,
  soundEnabled,
  onToggleSound,
  onReset,
}: {
  run: CardGameSave;
  eventBus: GameEventBus;
  selectedEnemyId: string | null;
  error: string | null;
  onSelectEnemy: (enemyId: string) => void;
  onPlayCard: (index: number) => void;
  onEndTurn: () => void;
  motionReduced: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onReset: () => void;
}) {
  const battle = run.battle;
  if (!battle) return null;
  const selectedEnemy = selectedEnemyId ?? battle.enemies.find((enemy) => enemy.hp > 0)?.id ?? null;
  const visualSnapshot = battleVisualSnapshot(run, selectedEnemy);

  return (
    <div className="vd-battle">
      <RunHeader
        run={run}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onReset={onReset}
        pileCounts={{ draw: battle.drawPile.length, discard: battle.discardPile.length }}
        compact
      />
      <div className="vd-combat-stage">
        {visualSnapshot && (
          <PhaserBattleView
            eventBus={eventBus}
            snapshot={visualSnapshot}
            reducedMotion={motionReduced}
            onSelectEnemy={onSelectEnemy}
          />
        )}
        <div className="vd-hud-layer">
          <section className="vd-player-vitals-hud" aria-label={`HP ${battle.player.hp}/${battle.player.maxHp}、防御 ${battle.player.block}`}>
            <HealthValue value={battle.player.hp} max={battle.player.maxHp} />
            <span className="vd-energy-meter" aria-label={`エネルギー ${battle.player.energy}/${battle.player.maxEnergy}`}>
              <Zap aria-hidden="true" />
              <strong>{battle.player.energy}<small>/{battle.player.maxEnergy}</small></strong>
            </span>
            <span className="vd-shield-value"><Shield aria-hidden="true" /><strong>{battle.player.block}</strong></span>
            {statusEntries(battle.player.statuses).length > 0 && <StatusBadges statuses={battle.player.statuses} />}
          </section>
          <section className="vd-enemy-hud" aria-label="敵">
            {battle.enemies.map((enemy) => <EnemyPanel enemy={enemy} selected={enemy.id === selectedEnemy} onSelect={onSelectEnemy} key={enemy.id} />)}
          </section>
          <button className="vd-end-button" type="button" disabled={battle.phase !== 'player'} onClick={onEndTurn}>
            <img src={cardGameAssetUrl('images/ui/end-turn-plate.webp')} alt="" aria-hidden="true" />
            <span>ターン終了</span>
          </button>
        </div>
      </div>
      <section className="vd-battle-dock" aria-label="手札">
        <div className="vd-command-deck" aria-label="手札">
          <div className="vd-hand">
            {battle.hand.map((cardId, index) => {
              const card = getCard(cardId);
              return <CardView card={card} disabled={battle.phase !== 'player' || battle.player.energy < card.cost} index={index} onPlay={onPlayCard} key={`${cardId}-${index}`} />;
            })}
          </div>
        </div>
      </section>
      {error && <p className="vd-error">{error}</p>}
      <details className="vd-log-panel">
        <summary>戦闘ログ <span>{battle.log.length}</span></summary>
        <ol className="vd-log" aria-label="戦闘ログ" aria-live="polite">
          {battle.log.map((line, index) => <li key={`${line}-${index}`}>{line}</li>)}
        </ol>
      </details>
    </div>
  );
}

function BattleOverlay({
  run,
  onChooseReward,
  onReturnToTitle
}: {
  run: CardGameSave;
  onChooseReward: (cardId: string | null) => void;
  onReturnToTitle: () => void;
}) {
  if (!run.overlay) return null;

  if (run.overlay === 'reward') {
    return (
      <div className="vd-overlay" role="presentation">
        <section className="vd-modal vd-modal--reward" role="dialog" aria-modal="true" aria-labelledby="reward-title">
          <span className="vd-kicker">戦闘報酬</span>
          <h1 id="reward-title">カードを1枚選ぶ</h1>
          <p>ゴールド +{run.rewardGold}</p>
          <div className="vd-rewards">
            {run.rewardCards.map((cardId) => <CardView card={getCard(cardId)} disabled={false} index={0} onPlay={() => onChooseReward(cardId)} key={cardId} />)}
          </div>
          <button className="vd-secondary-button" type="button" onClick={() => onChooseReward(null)}>カードを取らずに戻る</button>
        </section>
      </div>
    );
  }

  const victory = run.overlay === 'victory';
  return (
    <div className="vd-overlay" role="presentation">
      <section className={`vd-modal vd-modal--result ${victory ? 'is-victory' : 'is-defeat'}`} role="dialog" aria-modal="true" aria-labelledby="result-title">
        {victory ? <Sparkles className="vd-end-icon" /> : <Skull className="vd-end-icon" />}
        <span className="vd-kicker">{victory ? 'ラン完了' : '敗北'}</span>
        <h1 id="result-title">{victory ? '竜魔王を討ち果たした' : '力尽きた'}</h1>
        <p>{victory ? '虚無の侵攻を退け、拠点に静寂を取り戻しました。' : '虚無の軍勢を退けきれず、探索はここで終わりを迎えました。'}</p>
        <button className="vd-primary-button" type="button" onClick={onReturnToTitle}>タイトルへ戻る</button>
      </section>
    </div>
  );
}

export default function CardGameApp() {
  const [run, setRun] = useState<CardGameSave>(EMPTY_RUN);
  const [loadedSave, setLoadedSave] = useState<CardGameSave | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [motionReduced, setMotionReduced] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackCue>('idle');
  const feedbackTimer = useRef<number | null>(null);
  const visualEventBus = useMemo(() => createGameEventBus(), []);

  useEffect(() => {
    const currentSave = window.localStorage.getItem(CARD_GAME_SAVE_KEY);
    const legacySave = currentSave ? null : window.localStorage.getItem(LEGACY_SAVE_KEY);
    const loaded = parseCardGameSave(currentSave ?? legacySave);
    if (loaded && legacySave) {
      window.localStorage.setItem(CARD_GAME_SAVE_KEY, JSON.stringify(loaded));
      window.localStorage.removeItem(LEGACY_SAVE_KEY);
    }
    setMotionReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    setLoadedSave(loaded);
    if (loaded && loaded.screen !== 'title') setRun(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || run.screen === 'title') return;
    window.localStorage.setItem(CARD_GAME_SAVE_KEY, JSON.stringify(run));
  }, [hydrated, run]);

  useEffect(() => () => {
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
  }, []);

  const aliveSelectedEnemy = useMemo(() => {
    const battle = run.battle;
    if (!battle) return null;
    if (selectedEnemyId && battle.enemies.some((enemy) => enemy.id === selectedEnemyId && enemy.hp > 0)) return selectedEnemyId;
    return battle.enemies.find((enemy) => enemy.hp > 0)?.id ?? null;
  }, [run.battle, selectedEnemyId]);

  function startRun() {
    const seed = Date.now() % 1_000_000;
    const next = createRun(seed);
    setRun(next);
    setLoadedSave(next);
    setError(null);
    triggerFeedback('map');
    playSoundCue('start', soundEnabled);
  }

  function resetRun() {
    window.localStorage.removeItem(CARD_GAME_SAVE_KEY);
    window.localStorage.removeItem(LEGACY_SAVE_KEY);
    setRun(EMPTY_RUN);
    setLoadedSave(null);
    setSelectedEnemyId(null);
    setError(null);
  }

  function resumeRun() {
    if (loadedSave) {
      setRun(loadedSave);
      triggerFeedback('map');
      playSoundCue('start', soundEnabled);
    }
  }

  function triggerFeedback(cue: FeedbackCue) {
    setFeedback(cue);
    if (feedbackTimer.current) window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => setFeedback('idle'), 320);
  }

  function toggleSound() {
    setSoundEnabled((current) => {
      const next = !current;
      if (next) playSoundCue('start', true);
      return next;
    });
  }

  function startBattle(enemyId: RunEnemyId) {
    if (enemyId === 'dragon-demon-boss' && !canChallengeBoss(run)) return;
    const battle = createEnemyBattle(run, enemyId);
    triggerFeedback(enemyId === 'dragon-demon-boss' ? 'danger' : 'map');
    playSoundCue('start', soundEnabled);
    setSelectedEnemyId(enemyId);
    setRun({
      ...run,
      screen: 'battle',
      overlay: null,
      currentEnemyId: enemyId,
      battle,
      rewardCards: [],
      rewardGold: 0
    });
  }

  function transitionBattle(nextBattle: BattleState) {
    setError(null);
    setRun((current) => {
      const enemyId = current.currentEnemyId;
      if (nextBattle.phase === 'defeat') {
        return { ...current, screen: 'battle', overlay: 'defeat', battle: nextBattle, playerHp: 0 };
      }
      if (nextBattle.phase !== 'victory' || !enemyId) {
        return { ...current, screen: 'battle', battle: nextBattle };
      }

      if (enemyId === 'dragon-demon-boss') {
        return {
          ...current,
          screen: 'battle',
          overlay: 'victory',
          battle: nextBattle,
          playerHp: nextBattle.player.hp
        };
      }

      const progressed = resolveNormalBattleVictory(current, enemyId);
      return {
        ...progressed,
        screen: 'battle',
        overlay: 'reward',
        battle: nextBattle,
        playerHp: nextBattle.player.hp,
        gold: current.gold + NORMAL_REWARD_GOLD,
        rewardCards: createCardReward(current.seed + current.preparationCycle * 41 + nextBattle.turn),
        rewardGold: NORMAL_REWARD_GOLD
      };
    });
  }

  function playHandCard(index: number) {
    if (!run.battle) return;
    const previousBattle = run.battle;
    const cardId = run.battle.hand[index];
    const card = cardId ? getCard(cardId) : null;
    const result = playCard(run.battle, index, aliveSelectedEnemy ?? undefined);
    if (!result.ok) {
      setError(result.reason ?? 'そのカードは使えません。');
      return;
    }
    triggerFeedback(card?.type === 'attack' ? 'attack' : card?.type === 'skill' ? 'guard' : 'reward');
    playSoundCue(card?.type === 'skill' ? 'guard' : 'card', soundEnabled);
    transitionBattle(result.state);
    const visualCardId = card ? baseCardId(card.id) : undefined;
    const hasDamageAction = card?.effects.some((cardEffect) =>
      cardEffect.kind === 'damage'
      || cardEffect.kind === 'blockDamage'
      || (cardEffect.kind === 'conditionalDamage' && cardEffect.amount > 0)
    ) ?? false;
    const hasBlockAction = card?.effects.some((cardEffect) => cardEffect.kind === 'block') ?? false;
    if (visualCardId && !hasDamageAction && !hasBlockAction) {
      visualEventBus.emit({
        type: 'player-card-action',
        cardId: visualCardId,
        effect: card?.tags.includes('energy') ? 'energy' : 'slash'
      });
    }
    const effect: AttackVisualEffect = card?.tags.includes('heavy')
      ? 'impact'
      : card?.type === 'attack'
        ? 'slash'
        : 'energy';
    emitBattleVisualDiff(
      visualEventBus,
      previousBattle,
      result.state,
      effect,
      visualCardId,
      card?.tags.includes('multi-hit') ? 2 : 1,
      !hasDamageAction
    );
  }

  function endTurn() {
    if (run.battle) {
      const previousBattle = run.battle;
      const nextBattle = endPlayerTurn(run.battle);
      triggerFeedback('danger');
      playSoundCue('danger', soundEnabled);
      transitionBattle(nextBattle);
      emitBattleVisualDiff(visualEventBus, previousBattle, nextBattle, 'impact');
    }
  }

  function chooseReward(cardId: string | null) {
    setRun((current) => {
      const next = enterPreparationPhase({
        ...current,
        deck: cardId ? [...current.deck, cardId] : current.deck
      });
      return {
        ...next,
        overlay: null,
        currentEnemyId: null,
        battle: null,
        rewardCards: [],
        rewardGold: 0
      };
    });
    triggerFeedback('reward');
    playSoundCue('reward', soundEnabled);
  }

  function openRest() {
    setRun((current) => ({ ...current, overlay: 'rest' }));
  }

  function confirmRest() {
    setRun((current) => ({ ...useRest(current), overlay: null }));
    triggerFeedback('guard');
    playSoundCue('guard', soundEnabled);
  }

  function openShop() {
    setRun((current) => ({ ...visitShop(current), overlay: 'shop' }));
    playSoundCue('shop', soundEnabled);
  }

  function buyPreparationCard(cardId: string) {
    setRun((current) => buyShopCard(current, cardId));
    triggerFeedback('reward');
    playSoundCue('shop', soundEnabled);
  }

  if (!hydrated) return <section className="vd-shell"><div className="vd-panel">CARD GAMEを読み込み中...</div></section>;

  return (
    <section
      className={`vd-shell vd-shell--${feedback}`}
      style={{
        '--vd-ruins': `url("${cardGameAssetUrl('images/backgrounds/celestial-ruins.webp')}")`,
        '--vd-title-art': `url("${cardGameAssetUrl('images/backgrounds/title-citadel.webp')}")`
      } as CSSProperties}
    >
      {run.screen === 'title' && <TitleScreen hasSave={Boolean(loadedSave)} soundEnabled={soundEnabled} onStart={startRun} onResume={resumeRun} onToggleSound={toggleSound} />}
      {run.screen === 'preparation' && (
        <PreparationPhase
          run={run}
          soundEnabled={soundEnabled}
          motionReduced={motionReduced}
          onToggleSound={toggleSound}
          onToggleMotion={() => setMotionReduced((current) => !current)}
          onReset={resetRun}
          onStartBattle={startBattle}
          onOpenRest={openRest}
          onConfirmRest={confirmRest}
          onCancelRest={() => setRun((current) => ({ ...current, overlay: null }))}
          onOpenShop={openShop}
          onBuyCard={buyPreparationCard}
          onCloseShop={() => setRun((current) => ({ ...current, overlay: null }))}
        />
      )}
      {run.screen === 'battle' && (
        <>
          <BattleScreen
            run={run}
            eventBus={visualEventBus}
            selectedEnemyId={aliveSelectedEnemy}
            error={error}
            onSelectEnemy={setSelectedEnemyId}
            onPlayCard={playHandCard}
            onEndTurn={endTurn}
            motionReduced={motionReduced}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onReset={resetRun}
          />
          <BattleOverlay run={run} onChooseReward={chooseReward} onReturnToTitle={resetRun} />
        </>
      )}
    </section>
  );
}
