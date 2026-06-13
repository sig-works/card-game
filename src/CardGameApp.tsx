import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Activity,
  Archive,
  Coins,
  Gem,
  Gift,
  Heart,
  HeartPulse,
  Layers3,
  RotateCcw,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';

import { voidDeckAssetUrl } from './asset-registry.ts';
import { createBattle, endPlayerTurn, getEnemyIntent, playCard, STARTER_DECK } from './core/battle.ts';
import {
  completeMapNode,
  createCardReward,
  createInitialRunState,
  createShopOffers,
  eventForNode,
  firstUpgradeableCardIndex,
  getMapNode,
  nodeProgressLabel,
  removeFirstStarterCard,
  rewardGoldForNode,
  rewardRelicForNode,
  upgradeDeckCard,
  VOID_DECK_MAP
} from './core/run.ts';
import { baseCardId, getCard } from './data/cards.ts';
import { getEnemy } from './data/enemies.ts';
import { getRelic } from './data/relics.ts';
import { PhaserBattleView } from './phaser/PhaserBattleView.tsx';
import { createGameEventBus, type GameEventBus } from './phaser/gameEvents.ts';
import type {
  AttackVisualEffect,
  BattleVisualSnapshot,
  VisualStatus
} from './phaser/types/phaserEvents.ts';
import {
  parseVoidDeckSave,
  VOID_DECK_SAVE_KEY,
  VOID_DECK_SAVE_VERSION,
  type VoidDeckSave
} from './save/storage.ts';
import type { BattleState, CardDefinition, EnemyState, MapNodeDefinition, StatusBag, StatusId } from './types.ts';

const EMPTY_RUN: VoidDeckSave = {
  version: VOID_DECK_SAVE_VERSION,
  seed: 1,
  screen: 'title',
  currentNodeId: null,
  activeNodeId: null,
  availableNodeIds: [],
  completedNodeIds: [],
  deck: [...STARTER_DECK],
  gold: 0,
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

const NORMAL_ENEMIES = ['glitch-scout', 'memory-leech', 'cache-wasp', 'null-janitor', 'packet-wraith', 'firewall-mender'];
const ELITE_ENEMIES = ['fork-daemon', 'archive-knight'];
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

function createRun(seed: number): VoidDeckSave {
  return createInitialRunState(seed);
}

function statusEntries(statuses: StatusBag) {
  return (Object.entries(statuses) as Array<[StatusId, number]>).filter(([, value]) => value > 0);
}

function clampHp(hp: number, maxHp: number) {
  return Math.max(0, Math.min(maxHp, hp));
}

function addRelicToRun(run: VoidDeckSave, relicId: string | null): VoidDeckSave {
  if (!relicId || run.relics.includes(relicId)) return run;
  const relics = [...run.relics, relicId];
  if (relicId === 'anchor-plate') {
    const playerMaxHp = run.playerMaxHp + 6;
    return { ...run, relics, playerMaxHp, playerHp: clampHp(run.playerHp + 6, playerMaxHp) };
  }
  return { ...run, relics };
}

function finishActiveNode(run: VoidDeckSave, patch: Partial<VoidDeckSave> = {}): VoidDeckSave {
  const screen = patch.screen ?? 'map';
  if (!run.activeNodeId) return { ...run, ...patch, screen };
  const availableNodeIds = completeMapNode({
    availableNodeIds: run.availableNodeIds,
    completedNodeIds: run.completedNodeIds,
    nodeId: run.activeNodeId
  });
  return {
    ...run,
    ...patch,
    screen,
    currentNodeId: run.activeNodeId,
    activeNodeId: null,
    availableNodeIds,
    completedNodeIds: [...new Set([...run.completedNodeIds, run.activeNodeId])],
    battle: null,
    rewardCards: [],
    rewardGold: 0,
    rewardRelicId: null,
    activeEventId: null,
    shopOffers: null
  };
}

function enemyIdsForNode(node: MapNodeDefinition, seed: number) {
  if (node.type === 'boss') return ['null-warden'];
  if (node.type === 'elite') return [ELITE_ENEMIES[(seed + node.row + node.lane) % ELITE_ENEMIES.length]];
  return [NORMAL_ENEMIES[(seed + node.row * 3 + node.lane) % NORMAL_ENEMIES.length]];
}

function applyRelicsToBattle(battle: BattleState, run: VoidDeckSave, node: MapNodeDefinition) {
  const next: BattleState = JSON.parse(JSON.stringify(battle));
  if (run.relics.includes('seed-core')) {
    next.player.maxEnergy += 1;
    next.player.energy += 1;
  }
  if (run.relics.includes('glass-cache')) next.player.block += 4;
  if (run.relics.includes('boss-key') && node.type === 'boss') next.player.statuses.focus = (next.player.statuses.focus ?? 0) + 1;
  if (run.relics.includes('bleed-lens') && next.enemies[0]) next.enemies[0].statuses.bleed = (next.enemies[0].statuses.bleed ?? 0) + 1;
  if (run.relics.includes('static-coat')) {
    next.enemies.forEach((enemy) => {
      enemy.statuses.weak = (enemy.statuses.weak ?? 0) + 1;
    });
  }
  return next;
}

function createNodeBattle(run: VoidDeckSave, node: MapNodeDefinition) {
  const battle = createBattle({
    seed: run.seed + node.row * 101 + node.lane * 17,
    deck: run.deck,
    enemyIds: enemyIdsForNode(node, run.seed),
    playerHp: run.playerHp,
    playerMaxHp: run.playerMaxHp
  });
  return applyRelicsToBattle(battle, run, node);
}

function battleVisualSnapshot(run: VoidDeckSave, selectedEnemyId: string | null): BattleVisualSnapshot | null {
  if (!run.battle) return null;
  return {
    encounterId: run.activeNodeId ?? `battle-${run.seed}`,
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
  run: VoidDeckSave;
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
          <span className="vd-kicker">VOID DECK</span>
          <h1>{run.screen === 'map' ? 'ルート選択' : nodeProgressLabel(run.activeNodeId ?? run.currentNodeId)}</h1>
        </div>
      )}
      <div className="vd-run-stats">
        {!compact && <span><HeartPulse /> {run.playerHp}/{run.playerMaxHp}</span>}
        <span><Coins /> {run.gold}</span>
        <span><Gem /> {run.relics.length}</span>
        <span><Gift /> {run.deck.length}</span>
        {pileCounts && (
          <>
            <span aria-label={`山札 ${pileCounts.draw}`} title="山札"><Layers3 /> <strong>{pileCounts.draw}</strong></span>
            <span aria-label={`捨札 ${pileCounts.discard}`} title="捨札"><Archive /> <strong>{pileCounts.discard}</strong></span>
          </>
        )}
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
          <span className="vd-kicker">THE LAST SIGNAL</span>
          <h1>VOID DECK</h1>
          <p>崩壊した境界を進み、虚無に侵食された敵を討て。行動を読み、カードと遺物を選び、生き残るためのデッキを組み上げる。</p>
        </div>
        <div className="vd-title-hero" aria-hidden="true">
          <img className="vd-title-character" src={voidDeckAssetUrl('images/player/valkyrie.png')} alt="" />
        </div>
      </div>
      <div className="vd-title-actions">
        <button className="vd-primary-button" type="button" onClick={onStart}>ラン開始</button>
        <button className="vd-secondary-button" type="button" disabled={!hasSave} onClick={onResume}>続きから</button>
        <button className="vd-secondary-button vd-sound-button" type="button" onClick={onToggleSound}>
          {soundEnabled ? <Volume2 /> : <VolumeX />}
          効果音 {soundEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
    </section>
  );
}

function MapScreen({
  run,
  soundEnabled,
  onSelectNode,
  onReset,
  onToggleSound
}: {
  run: VoidDeckSave;
  soundEnabled: boolean;
  onSelectNode: (nodeId: string) => void;
  onReset: () => void;
  onToggleSound: () => void;
}) {
  return (
    <div className="vd-battle vd-screen vd-screen--map">
      <RunHeader run={run} soundEnabled={soundEnabled} onReset={onReset} onToggleSound={onToggleSound} />
      <section className="vd-map" aria-label="マップ">
        {VOID_DECK_MAP.map((node) => {
          const available = run.availableNodeIds.includes(node.id);
          const completed = run.completedNodeIds.includes(node.id);
          return (
            <button
              className={['vd-map-node', `vd-map-node--${node.type}`, available ? 'vd-map-node--available' : '', completed ? 'vd-map-node--completed' : ''].filter(Boolean).join(' ')}
              type="button"
              disabled={!available}
              style={{ gridColumn: node.lane + 1, gridRow: node.row }}
              onClick={() => onSelectNode(node.id)}
              key={node.id}
            >
              <span>{node.label}</span>
              <small>{node.id.toUpperCase()}</small>
            </button>
          );
        })}
      </section>
      <section className="vd-panel vd-panel--compact vd-run-brief">
        <span className="vd-kicker">現在のラン</span>
        <p>選べるノードだけが明るく表示されます。強敵は遺物を得られますが、戦闘が重くなります。</p>
        <RelicList relics={run.relics} />
      </section>
    </div>
  );
}

function RelicList({ relics }: { relics: string[] }) {
  if (relics.length === 0) return <p className="vd-muted">遺物なし</p>;
  return (
    <div className="vd-relic-list">
      {relics.map((relicId) => {
        const relic = getRelic(relicId);
        return <span className="vd-relic-chip" title={relic.description} key={relicId}>{relic.name}</span>;
      })}
    </div>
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
}: {
  run: VoidDeckSave;
  eventBus: GameEventBus;
  selectedEnemyId: string | null;
  error: string | null;
  onSelectEnemy: (enemyId: string) => void;
  onPlayCard: (index: number) => void;
  onEndTurn: () => void;
  motionReduced: boolean;
}) {
  const battle = run.battle;
  if (!battle) return null;
  const selectedEnemy = selectedEnemyId ?? battle.enemies.find((enemy) => enemy.hp > 0)?.id ?? null;
  const visualSnapshot = battleVisualSnapshot(run, selectedEnemy);

  return (
    <div className="vd-battle">
      <RunHeader run={run} pileCounts={{ draw: battle.drawPile.length, discard: battle.discardPile.length }} compact />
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
            <img src={voidDeckAssetUrl('images/ui/end-turn-plate.webp')} alt="" aria-hidden="true" />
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

function RewardScreen({ run, onChoose }: { run: VoidDeckSave; onChoose: (cardId: string | null) => void }) {
  return (
    <section className="vd-panel vd-panel--reward vd-screen-panel">
      <span className="vd-kicker">戦闘報酬</span>
      <h1>カードを1枚選ぶ</h1>
      <p>ゴールド +{run.rewardGold}{run.rewardRelicId ? ` / 遺物「${getRelic(run.rewardRelicId).name}」` : ''}</p>
      <div className="vd-rewards">
        {run.rewardCards.map((cardId) => <CardView card={getCard(cardId)} disabled={false} index={0} onPlay={() => onChoose(cardId)} key={cardId} />)}
      </div>
      <button className="vd-secondary-button" type="button" onClick={() => onChoose(null)}>カードを取らずに進む</button>
    </section>
  );
}

function EventScreen({ run, onChoice }: { run: VoidDeckSave; onChoice: (choiceId: string) => void }) {
  const event = run.activeEventId ? eventForNode(run.seed, run.activeNodeId ?? run.activeEventId) : null;
  if (!event) return null;
  return (
    <section className="vd-panel vd-screen-panel vd-screen-panel--event">
      <span className="vd-kicker">イベント</span>
      <h1>{event.title}</h1>
      <p>{event.body}</p>
      <div className="vd-choice-list">
        {event.choices.map((choice) => (
          <button className="vd-choice-button" type="button" onClick={() => onChoice(choice.id)} key={choice.id}>
            <strong>{choice.label}</strong>
            <small>{choice.description}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function RestScreen({ run, onHeal, onUpgrade }: { run: VoidDeckSave; onHeal: () => void; onUpgrade: () => void }) {
  const upgradeIndex = firstUpgradeableCardIndex(run.deck);
  const upgradeCardName = upgradeIndex >= 0 ? getCard(run.deck[upgradeIndex]).name : '強化できるカードなし';
  return (
    <section className="vd-panel vd-screen-panel vd-screen-panel--rest">
      <span className="vd-kicker">休憩</span>
      <h1>態勢を整える</h1>
      <div className="vd-choice-list">
        <button className="vd-choice-button" type="button" onClick={onHeal}>
          <strong>修復する</strong>
          <small>HPを22回復する。</small>
        </button>
        <button className="vd-choice-button" type="button" disabled={upgradeIndex < 0} onClick={onUpgrade}>
          <strong>カードを強化する</strong>
          <small>{upgradeCardName} を強化する。</small>
        </button>
      </div>
    </section>
  );
}

function ShopScreen({
  run,
  onBuyCard,
  onBuyRelic,
  onRemoveCard,
  onLeave
}: {
  run: VoidDeckSave;
  onBuyCard: (cardId: string) => void;
  onBuyRelic: () => void;
  onRemoveCard: () => void;
  onLeave: () => void;
}) {
  const offers = run.shopOffers;
  if (!offers) return null;
  const removable = run.deck.length > 1;
  return (
    <section className="vd-panel vd-screen-panel vd-screen-panel--shop">
      <span className="vd-kicker">ショップ</span>
      <h1>所持ゴールド {run.gold}</h1>
      <div className="vd-shop-grid">
        {offers.cardIds.map((cardId) => {
          const bought = offers.boughtCardIds.includes(cardId);
          return (
            <button className="vd-shop-item" type="button" disabled={bought || run.gold < 45} onClick={() => onBuyCard(cardId)} key={cardId}>
              <ShoppingBag />
              <strong>{getCard(cardId).name}</strong>
              <small>{bought ? '購入済み' : '45ゴールド'}</small>
            </button>
          );
        })}
        <button className="vd-shop-item" type="button" disabled={offers.boughtRelic || run.gold < 85 || run.relics.includes(offers.relicId)} onClick={onBuyRelic}>
          <Gem />
          <strong>{getRelic(offers.relicId).name}</strong>
          <small>{offers.boughtRelic ? '購入済み' : '85ゴールド'}</small>
        </button>
        <button className="vd-shop-item" type="button" disabled={offers.removedCard || run.gold < 60 || !removable} onClick={onRemoveCard}>
          <Trash2 />
          <strong>カード削除</strong>
          <small>{offers.removedCard ? '実行済み' : '60ゴールド'}</small>
        </button>
      </div>
      <button className="vd-primary-button" type="button" onClick={onLeave}>ショップを出る</button>
    </section>
  );
}

export default function CardGameApp() {
  const [run, setRun] = useState<VoidDeckSave>(EMPTY_RUN);
  const [loadedSave, setLoadedSave] = useState<VoidDeckSave | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [motionReduced, setMotionReduced] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackCue>('idle');
  const feedbackTimer = useRef<number | null>(null);
  const visualEventBus = useMemo(() => createGameEventBus(), []);

  useEffect(() => {
    const loaded = parseVoidDeckSave(window.localStorage.getItem(VOID_DECK_SAVE_KEY));
    setMotionReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    setLoadedSave(loaded);
    if (loaded && loaded.screen !== 'title') setRun(loaded);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || run.screen === 'title') return;
    window.localStorage.setItem(VOID_DECK_SAVE_KEY, JSON.stringify(run));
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
    window.localStorage.removeItem(VOID_DECK_SAVE_KEY);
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

  function selectNode(nodeId: string) {
    const node = getMapNode(nodeId);
    triggerFeedback(node.type === 'elite' || node.type === 'boss' ? 'danger' : 'map');
    playSoundCue(node.type === 'shop' ? 'shop' : 'start', soundEnabled);
    if (node.type === 'normal' || node.type === 'elite' || node.type === 'boss') {
      const battle = createNodeBattle(run, node);
      setSelectedEnemyId(battle.enemies[0]?.id ?? null);
      setRun({ ...run, screen: 'battle', activeNodeId: nodeId, battle, rewardCards: [], rewardGold: 0, rewardRelicId: null });
      return;
    }
    if (node.type === 'event') {
      const event = eventForNode(run.seed, nodeId);
      setRun({ ...run, screen: 'event', activeNodeId: nodeId, activeEventId: event.id });
      return;
    }
    if (node.type === 'rest') {
      setRun({ ...run, screen: 'rest', activeNodeId: nodeId });
      return;
    }
    setRun({ ...run, screen: 'shop', activeNodeId: nodeId, shopOffers: createShopOffers(run.seed + node.row * 31, nodeId, run.relics) });
  }

  function transitionBattle(nextBattle: BattleState) {
    setError(null);
    setRun((current) => {
      const activeNode = current.activeNodeId ? getMapNode(current.activeNodeId) : null;
      if (nextBattle.phase === 'defeat') return { ...current, screen: 'defeat', battle: nextBattle, playerHp: 0 };
      if (nextBattle.phase !== 'victory' || !activeNode) return { ...current, screen: 'battle', battle: nextBattle };

      const healedHp = clampHp(nextBattle.player.hp + (current.relics.includes('repair-nanite') ? 4 : 0), current.playerMaxHp);
      if (activeNode.type === 'boss') {
        return finishActiveNode(current, { screen: 'victory', battle: nextBattle, playerHp: healedHp });
      }
      return {
        ...current,
        screen: 'reward',
        battle: nextBattle,
        playerHp: healedHp,
        rewardCards: createCardReward(current.seed + activeNode.row * 41 + nextBattle.turn),
        rewardGold: rewardGoldForNode(activeNode.type, current.relics),
        rewardRelicId: rewardRelicForNode(activeNode.type, current.seed + activeNode.row * 53, current.relics)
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
      let next = { ...current, deck: cardId ? [...current.deck, cardId] : current.deck, gold: current.gold + current.rewardGold };
      next = addRelicToRun(next, current.rewardRelicId);
      return finishActiveNode(next);
    });
    triggerFeedback('reward');
    playSoundCue('reward', soundEnabled);
  }

  function applyEventChoice(choiceId: string) {
    setRun((current) => {
      let next = { ...current };
      if (choiceId === 'take-gold') next = { ...next, playerHp: clampHp(next.playerHp - 6, next.playerMaxHp), gold: next.gold + 55 };
      if (choiceId === 'seal') next = { ...next, playerHp: clampHp(next.playerHp + 8, next.playerMaxHp) };
      if (choiceId === 'take-card') next = { ...next, deck: [...next.deck, 'buffer-copy'] };
      if (choiceId === 'take-heal') next = { ...next, playerHp: clampHp(next.playerHp + 12, next.playerMaxHp) };
      if (choiceId === 'remove-card') next = { ...next, deck: removeFirstStarterCard(next.deck) };
      if (choiceId === 'gain-relic') next = addRelicToRun({ ...next, playerHp: clampHp(next.playerHp - 10, next.playerMaxHp) }, rewardRelicForNode('elite', next.seed + 19, next.relics));
      if (choiceId === 'take-credit') next = { ...next, gold: next.gold + 30 };
      if (choiceId === 'install-tool') next = { ...next, deck: [...next.deck, 'zero-prick'] };
      if (choiceId === 'force-through') next = addRelicToRun({ ...next, playerHp: clampHp(next.playerHp - 8, next.playerMaxHp) }, rewardRelicForNode('elite', next.seed + 29, next.relics));
      if (choiceId === 'bypass') next = { ...next, gold: next.gold + 18 };
      if (next.playerHp <= 0) return { ...next, screen: 'defeat' };
      return finishActiveNode(next);
    });
    triggerFeedback(choiceId.includes('relic') || choiceId.includes('card') ? 'reward' : 'map');
    playSoundCue('reward', soundEnabled);
  }

  function restHeal() {
    setRun((current) => finishActiveNode(current, { playerHp: clampHp(current.playerHp + 22, current.playerMaxHp) }));
    triggerFeedback('guard');
    playSoundCue('guard', soundEnabled);
  }

  function restUpgrade() {
    setRun((current) => finishActiveNode(current, { deck: upgradeDeckCard(current.deck, firstUpgradeableCardIndex(current.deck)) }));
    triggerFeedback('reward');
    playSoundCue('reward', soundEnabled);
  }

  function buyShopCard(cardId: string) {
    setRun((current) => {
      if (!current.shopOffers || current.gold < 45 || current.shopOffers.boughtCardIds.includes(cardId)) return current;
      return {
        ...current,
        gold: current.gold - 45,
        deck: [...current.deck, cardId],
        shopOffers: { ...current.shopOffers, boughtCardIds: [...current.shopOffers.boughtCardIds, cardId] }
      };
    });
    triggerFeedback('reward');
    playSoundCue('shop', soundEnabled);
  }

  function buyShopRelic() {
    setRun((current) => {
      if (!current.shopOffers || current.gold < 85 || current.shopOffers.boughtRelic || current.relics.includes(current.shopOffers.relicId)) return current;
      const next = addRelicToRun({ ...current, gold: current.gold - 85 }, current.shopOffers.relicId);
      return { ...next, shopOffers: { ...current.shopOffers, boughtRelic: true } };
    });
    triggerFeedback('reward');
    playSoundCue('shop', soundEnabled);
  }

  function removeShopCard() {
    setRun((current) => {
      if (!current.shopOffers || current.gold < 60 || current.shopOffers.removedCard || current.deck.length <= 1) return current;
      return {
        ...current,
        gold: current.gold - 60,
        deck: removeFirstStarterCard(current.deck),
        shopOffers: { ...current.shopOffers, removedCard: true }
      };
    });
    triggerFeedback('guard');
    playSoundCue('shop', soundEnabled);
  }

  if (!hydrated) return <section className="vd-shell"><div className="vd-panel">VOID DECKを読み込み中...</div></section>;

  return (
    <section
      className={`vd-shell vd-shell--${feedback}`}
      style={{ '--vd-ruins': `url("${voidDeckAssetUrl('images/backgrounds/celestial-ruins.webp')}")` } as CSSProperties}
    >
      {run.screen === 'title' && <TitleScreen hasSave={Boolean(loadedSave)} soundEnabled={soundEnabled} onStart={startRun} onResume={resumeRun} onToggleSound={toggleSound} />}
      {run.screen === 'map' && <MapScreen run={run} soundEnabled={soundEnabled} onSelectNode={selectNode} onReset={resetRun} onToggleSound={toggleSound} />}
      {run.screen === 'battle' && (
        <BattleScreen
          run={run}
          eventBus={visualEventBus}
          selectedEnemyId={aliveSelectedEnemy}
          error={error}
          onSelectEnemy={setSelectedEnemyId}
          onPlayCard={playHandCard}
          onEndTurn={endTurn}
          motionReduced={motionReduced}
        />
      )}
      {run.screen === 'reward' && <RewardScreen run={run} onChoose={chooseReward} />}
      {run.screen === 'event' && <EventScreen run={run} onChoice={applyEventChoice} />}
      {run.screen === 'rest' && <RestScreen run={run} onHeal={restHeal} onUpgrade={restUpgrade} />}
      {run.screen === 'shop' && <ShopScreen run={run} onBuyCard={buyShopCard} onBuyRelic={buyShopRelic} onRemoveCard={removeShopCard} onLeave={() => setRun((current) => finishActiveNode(current))} />}
      {run.screen === 'victory' && (
        <section className="vd-panel vd-panel--end vd-screen-panel vd-screen-panel--victory">
          <Sparkles className="vd-end-icon" />
          <span className="vd-kicker">ラン完了</span>
          <h1>虚無を封鎖した</h1>
          <p>ボスを撃破し、フェーズ3の1 Actを踏破しました。</p>
          <button className="vd-primary-button" type="button" onClick={startRun}>新しいラン</button>
        </section>
      )}
      {run.screen === 'defeat' && (
        <section className="vd-panel vd-panel--end vd-screen-panel vd-screen-panel--defeat">
          <Skull className="vd-end-icon" />
          <span className="vd-kicker">敗北</span>
          <h1>信号途絶</h1>
          <p>新しいランを始めるまで、進行状況は保存されます。</p>
          <button className="vd-primary-button" type="button" onClick={startRun}>再挑戦</button>
        </section>
      )}
    </section>
  );
}
