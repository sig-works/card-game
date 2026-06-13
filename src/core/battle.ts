import { baseCardId, getCard, REWARD_CARD_POOL, STARTER_DECK, upgradeCard } from '../data/cards.ts';
import { getEnemy } from '../data/enemies.ts';
import { shuffle } from '../random/seeded.ts';
import type {
  BattleState,
  CardDefinition,
  CardEffect,
  CardPlayResult,
  EnemyState,
  FighterState,
  StatusBag,
  StatusId
} from '../types.ts';

const STARTING_HP = 70;
const STARTING_ENERGY = 3;
const HAND_SIZE = 5;
const BLEED_DAMAGE = 4;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function aliveEnemies(state: BattleState) {
  return state.enemies.filter((enemy) => enemy.hp > 0);
}

function addLog(state: BattleState, message: string) {
  state.log = [message, ...state.log].slice(0, 8);
}

function statusValue(statuses: StatusBag, status: StatusId) {
  return statuses[status] ?? 0;
}

function statusName(status: StatusId) {
  return {
    weak: '弱体',
    vulnerable: '脆弱',
    bleed: '出血',
    focus: '集中'
  }[status];
}

function addStatus(statuses: StatusBag, status: StatusId, amount: number) {
  statuses[status] = Math.max(0, statusValue(statuses, status) + amount);
}

function tickStatuses(statuses: StatusBag) {
  for (const status of Object.keys(statuses) as StatusId[]) {
    const next = Math.max(0, (statuses[status] ?? 0) - 1);
    if (next === 0) delete statuses[status];
    else statuses[status] = next;
  }
}

function applyBleed(target: FighterState, label: string, state: BattleState) {
  const stacks = target.statuses.bleed ?? 0;
  if (stacks <= 0 || target.hp <= 0) return;
  const damage = Math.min(target.hp, BLEED_DAMAGE);
  target.hp -= damage;
  addLog(state, `${label}は出血で${damage}ダメージを受けた。`);
}

function scaledOutgoingDamage(source: FighterState, amount: number) {
  const focused = amount + (source.statuses.focus ?? 0);
  return source.statuses.weak ? Math.max(0, Math.floor(focused * 0.75)) : focused;
}

function scaledIncomingDamage(target: FighterState, amount: number) {
  return target.statuses.vulnerable ? Math.ceil(amount * 1.5) : amount;
}

function applyDamage(target: FighterState, amount: number) {
  const incoming = scaledIncomingDamage(target, amount);
  const blocked = Math.min(target.block, incoming);
  target.block -= blocked;
  const hpLoss = Math.max(0, incoming - blocked);
  target.hp = Math.max(0, target.hp - hpLoss);
  return { incoming, blocked, hpLoss };
}

function drawCards(state: BattleState, amount: number) {
  for (let index = 0; index < amount; index += 1) {
    if (state.drawPile.length === 0 && state.discardPile.length > 0) {
      const shuffled = shuffle(state.discardPile, state.seed);
      state.seed = shuffled.seed;
      state.drawPile = shuffled.items;
      state.discardPile = [];
      addLog(state, '捨て札を山札に戻してシャッフルした。');
    }

    const next = state.drawPile.shift();
    if (!next) return;
    state.hand.push(next);
  }
}

function startPlayerTurn(state: BattleState) {
  state.turn += 1;
  state.phase = 'player';
  state.player.block = 0;
  state.player.energy = state.player.maxEnergy;
  applyBleed(state.player, 'Player', state);
  drawCards(state, HAND_SIZE);
  if (state.player.hp <= 0) state.phase = 'defeat';
}

export function getScaledEnemyStats(enemy: Pick<ReturnType<typeof getEnemy>, 'maxHp'>, level: number) {
  const normalizedLevel = Math.max(1, Math.floor(level));
  const levelOffset = normalizedLevel - 1;
  return {
    level: normalizedLevel,
    maxHp: Math.round(enemy.maxHp * (1 + levelOffset * 0.15)),
    attackBonus: Math.floor(levelOffset / 2)
  };
}

function createEnemyState(enemyId: string, seed: number, level: number): EnemyState {
  const enemy = getEnemy(enemyId);
  const scaled = getScaledEnemyStats(enemy, level);
  return {
    id: enemy.id,
    name: enemy.name,
    hp: scaled.maxHp,
    maxHp: scaled.maxHp,
    block: 0,
    statuses: {},
    intentIndex: seed % enemy.intents.length,
    level: scaled.level,
    attackBonus: scaled.attackBonus
  };
}

export function createBattle({
  seed = 1,
  deck = STARTER_DECK,
  enemyIds,
  enemyLevel = 1,
  playerHp = STARTING_HP,
  playerMaxHp = STARTING_HP
}: {
  seed?: number;
  deck?: string[];
  enemyIds: string[];
  enemyLevel?: number;
  playerHp?: number;
  playerMaxHp?: number;
}): BattleState {
  const shuffled = shuffle(deck, seed);
  const state: BattleState = {
    seed: shuffled.seed,
    turn: 0,
    phase: 'player',
    player: {
      hp: Math.min(playerHp, playerMaxHp),
      maxHp: playerMaxHp,
      block: 0,
      energy: STARTING_ENERGY,
      maxEnergy: STARTING_ENERGY,
      statuses: {}
    },
    enemies: enemyIds.map((enemyId, index) => createEnemyState(enemyId, seed + index, enemyLevel)),
    deck: [...deck],
    drawPile: shuffled.items,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    log: []
  };
  startPlayerTurn(state);
  return state;
}

export function getEnemyIntent(enemy: EnemyState) {
  const definition = getEnemy(enemy.id);
  const intent = definition.intents[enemy.intentIndex % definition.intents.length];
  return intent.damage
    ? { ...intent, damage: intent.damage + enemy.attackBonus }
    : intent;
}

function firstAliveTarget(state: BattleState) {
  return aliveEnemies(state)[0];
}

function resolveTarget(state: BattleState, targetId?: string) {
  if (targetId) {
    const target = state.enemies.find((enemy) => enemy.id === targetId && enemy.hp > 0);
    if (target) return target;
  }
  return firstAliveTarget(state);
}

function applyCardEffect(state: BattleState, card: CardDefinition, effect: CardEffect, target?: EnemyState) {
  if (effect.kind === 'damage') {
    if (!target) return;
    const amount = scaledOutgoingDamage(state.player, effect.amount);
    const result = applyDamage(target, amount);
    addLog(state, `${card.name}: ${target.name}に${result.hpLoss}ダメージ。`);
    return;
  }

  if (effect.kind === 'block') {
    const aliveCount = Math.max(1, aliveEnemies(state).length);
    const base = baseCardId(card.id) === 'cascade-wall' ? effect.amount * aliveCount : effect.amount;
    const amount = base + (state.player.statuses.focus ?? 0);
    state.player.block += amount;
    addLog(state, `${card.name}: ${amount}ブロックを得た。`);
    return;
  }

  if (effect.kind === 'draw') {
    drawCards(state, effect.amount);
    addLog(state, `${card.name}: カードを${effect.amount}枚引いた。`);
    return;
  }

  if (effect.kind === 'energy') {
    if (baseCardId(card.id) === 'surge-lance' && (!target || !target.statuses.bleed)) return;
    state.player.energy += effect.amount;
    addLog(state, `${card.name}: エネルギーを${effect.amount}得た。`);
    return;
  }

  if (effect.kind === 'applyStatus') {
    if (!target) return;
    addStatus(target.statuses, effect.status, effect.amount);
    addLog(state, `${target.name}に${statusName(effect.status)}を${effect.amount}付与。`);
    return;
  }

  if (effect.kind === 'selfStatus') {
    addStatus(state.player.statuses, effect.status, effect.amount);
    addLog(state, `プレイヤーに${statusName(effect.status)}を${effect.amount}付与。`);
    return;
  }

  if (effect.kind === 'blockDamage') {
    if (!target) return;
    const amount = scaledOutgoingDamage(state.player, Math.floor(state.player.block * effect.ratio));
    const result = applyDamage(target, amount);
    addLog(state, `${card.name}: ブロックを変換して${result.hpLoss}ダメージ。`);
    return;
  }

  if (effect.kind === 'conditionalDamage') {
    if (!target || !target.statuses[effect.status] || effect.amount <= 0) return;
    const amount = scaledOutgoingDamage(state.player, effect.amount);
    const result = applyDamage(target, amount);
    addLog(state, `${card.name}: 条件達成で追加${result.hpLoss}ダメージ。`);
    return;
  }

  if (effect.kind === 'createTemp') {
    for (let index = 0; index < effect.amount; index += 1) state.hand.push(effect.cardId);
    addLog(state, `${card.name}: 一時カードを${effect.amount}枚作成。`);
  }
}

function discardPlayedCard(state: BattleState, card: CardDefinition) {
  if (card.tags.includes('exhaust') || card.tags.includes('temporary')) state.exhaustPile.push(card.id);
  else state.discardPile.push(card.id);
}

function refreshOutcome(state: BattleState) {
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.block = 0;
    }
  }

  if (state.player.hp <= 0) state.phase = 'defeat';
  else if (aliveEnemies(state).length === 0) state.phase = 'victory';
}

export function playCard(current: BattleState, handIndex: number, targetId?: string): CardPlayResult {
  const state = clone(current);
  if (state.phase !== 'player') return { state, ok: false, reason: 'プレイヤーのターンではありません。' };

  const cardId = state.hand[handIndex];
  if (!cardId) return { state, ok: false, reason: 'その位置にカードがありません。' };

  const card = getCard(cardId);
  if (state.player.energy < card.cost) return { state, ok: false, reason: 'エネルギーが足りません。' };

  const needsTarget = card.effects.some((effect) =>
    effect.kind === 'damage' ||
    effect.kind === 'applyStatus' ||
    effect.kind === 'blockDamage' ||
    effect.kind === 'conditionalDamage'
  );
  const target = needsTarget ? resolveTarget(state, targetId) : undefined;
  if (needsTarget && !target) return { state, ok: false, reason: '有効な対象がいません。' };

  state.player.energy -= card.cost;
  state.hand.splice(handIndex, 1);
  for (const effect of card.effects) applyCardEffect(state, card, effect, target);
  discardPlayedCard(state, card);
  refreshOutcome(state);

  return { state, ok: true };
}

function enemyAct(state: BattleState, enemy: EnemyState) {
  if (enemy.hp <= 0) return;

  enemy.block = 0;
  applyBleed(enemy, enemy.name, state);
  if (enemy.hp <= 0) return;

  const intent = getEnemyIntent(enemy);
  if (intent.block) {
    const amount = intent.block + (enemy.statuses.focus ?? 0);
    enemy.block += amount;
    addLog(state, `${enemy.name}は${amount}ブロックを得た。`);
  }

  if (intent.selfStatus) {
    addStatus(enemy.statuses, intent.selfStatus.status, intent.selfStatus.amount);
    addLog(state, `${enemy.name}は${statusName(intent.selfStatus.status)}を${intent.selfStatus.amount}得た。`);
  }

  if (intent.applyStatus) {
    addStatus(state.player.statuses, intent.applyStatus.status, intent.applyStatus.amount);
    addLog(state, `プレイヤーに${statusName(intent.applyStatus.status)}を${intent.applyStatus.amount}付与。`);
  }

  if (intent.damage) {
    const amount = scaledOutgoingDamage(enemy, intent.damage);
    const result = applyDamage(state.player, amount);
    addLog(state, `${enemy.name}の攻撃: ${result.hpLoss}ダメージ。`);
  }

  const definition = getEnemy(enemy.id);
  enemy.intentIndex = (enemy.intentIndex + 1) % definition.intents.length;
  tickStatuses(enemy.statuses);
}

export function endPlayerTurn(current: BattleState): BattleState {
  const state = clone(current);
  if (state.phase !== 'player') return state;

  state.phase = 'enemy';
  state.discardPile.push(...state.hand);
  state.hand = [];
  tickStatuses(state.player.statuses);

  for (const enemy of state.enemies) enemyAct(state, enemy);
  refreshOutcome(state);
  if (state.phase === 'enemy') startPlayerTurn(state);
  refreshOutcome(state);

  return state;
}

export function createRewardOptions(seed: number, count = 3) {
  const shuffled = shuffle(REWARD_CARD_POOL, seed);
  return shuffled.items.slice(0, count);
}

export { STARTER_DECK, upgradeCard };
