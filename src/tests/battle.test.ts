import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createBattle,
  createRewardOptions,
  endPlayerTurn,
  getEnemyIntent,
  getScaledEnemyStats,
  playCard,
  STARTER_DECK,
  upgradeCard
} from '../core/battle.ts';
import {
  buyShopCard,
  canChallengeBoss,
  canUseRest,
  canVisitShop,
  createCardReward,
  createInitialRunState,
  enterPreparationPhase,
  NORMAL_REWARD_GOLD,
  resolveNormalBattleVictory,
  SHOP_CARD_PRICE,
  useRest,
  visitShop
} from '../core/run.ts';
import { getCard } from '../data/cards.ts';
import { getEnemy } from '../data/enemies.ts';
import { CARD_GAME_SAVE_VERSION, parseCardGameSave } from '../save/storage.ts';

test('battle starts with five cards, three energy, and deterministic rewards', () => {
  const battle = createBattle({ seed: 10, deck: STARTER_DECK, enemyIds: ['imp'] });

  assert.equal(battle.hand.length, 5);
  assert.equal(battle.player.energy, 3);
  assert.deepEqual(createRewardOptions(99), createRewardOptions(99));
});

test('draw reshuffles discard pile when the draw pile is empty', () => {
  const battle = createBattle({ seed: 1, deck: ['signal-scan'], enemyIds: ['imp'] });
  battle.hand = ['signal-scan'];
  battle.drawPile = [];
  battle.discardPile = ['edge-cut', 'guard-loop'];

  const result = playCard(battle, 0);

  assert.equal(result.ok, true);
  assert.equal(result.state.hand.length, 2);
  assert.equal(result.state.discardPile.length, 1);
  assert.ok(result.state.log.some((line) => line.includes('シャッフル')));
});

test('card play fails when energy is insufficient', () => {
  const battle = createBattle({ seed: 2, deck: ['void-hammer'], enemyIds: ['imp'] });
  battle.hand = ['void-hammer'];
  battle.player.energy = 2;

  const result = playCard(battle, 0, 'imp');

  assert.equal(result.ok, false);
  assert.equal(result.reason, 'エネルギーが足りません。');
});

test('damage is reduced by block and vulnerable increases hp loss', () => {
  const battle = createBattle({ seed: 3, deck: ['edge-cut'], enemyIds: ['imp'] });
  battle.hand = ['edge-cut'];
  battle.enemies[0].block = 3;
  battle.enemies[0].statuses.vulnerable = 1;

  const result = playCard(battle, 0, 'imp');

  assert.equal(result.ok, true);
  assert.equal(result.state.enemies[0].hp, 28);
  assert.equal(result.state.enemies[0].block, 0);
});

test('block can absorb enemy attacks and defeat is detected', () => {
  const battle = createBattle({ seed: 4, deck: ['guard-loop'], enemyIds: ['imp'] });
  battle.hand = ['guard-loop'];
  const guarded = playCard(battle, 0);
  assert.equal(guarded.ok, true);
  const afterTurn = endPlayerTurn(guarded.state);
  assert.ok(afterTurn.player.hp > 0);

  const lethal = createBattle({ seed: 4, deck: ['guard-loop'], enemyIds: ['dragon-demon-boss'] });
  lethal.player.hp = 1;
  lethal.enemies[0].intentIndex = 2;
  const defeated = endPlayerTurn(lethal);
  assert.equal(defeated.phase, 'defeat');
});

test('statuses affect combat and victory is detected', () => {
  const battle = createBattle({ seed: 5, deck: ['stress-mark', 'puncture-line'], enemyIds: ['imp'] });
  battle.hand = ['stress-mark', 'puncture-line'];
  battle.player.energy = 3;
  battle.enemies[0].hp = 18;

  const marked = playCard(battle, 0, 'imp');
  assert.equal(marked.ok, true);
  const hit = playCard(marked.state, 0, 'imp');

  assert.equal(hit.ok, true);
  assert.equal(hit.state.phase, 'victory');
});

test('card upgrades apply the declared delta', () => {
  const upgraded = upgradeCard(getCard('edge-cut'));

  assert.equal(upgraded.name, 'ブルーエッジ+');
  assert.equal(upgraded.upgraded, true);
  assert.deepEqual(upgraded.effects, [{ kind: 'damage', amount: 9 }]);
});

test('new runs initialize each normal enemy at level one', () => {
  const run = createInitialRunState(3);

  assert.deepEqual(run.enemyLevels, {
    imp: 1,
    'demon-sorceress': 1,
    'demon-warrior': 1
  });
  assert.equal(run.screen, 'preparation');
});

test('normal victories level only the defeated enemy and support repeat rewards', () => {
  const run = createInitialRunState(4);
  const first = resolveNormalBattleVictory(run, 'imp');
  const second = resolveNormalBattleVictory(first, 'imp');

  assert.equal(first.enemyLevels.imp, 2);
  assert.equal(first.enemyLevels['demon-sorceress'], 1);
  assert.equal(second.enemyLevels.imp, 3);
  assert.equal(NORMAL_REWARD_GOLD, 22);
  assert.equal(createCardReward(44).length, 3);
});

test('defeat does not mutate enemy levels', () => {
  const run = createInitialRunState(5);
  const battle = createBattle({ seed: 5, deck: run.deck, enemyIds: ['imp'], enemyLevel: run.enemyLevels.imp });
  battle.player.hp = 1;
  battle.enemies[0].intentIndex = 0;
  const defeated = endPlayerTurn(battle);

  assert.equal(defeated.phase, 'defeat');
  assert.equal(run.enemyLevels.imp, 1);
});

test('boss unlock requires all three normal enemies', () => {
  let run = createInitialRunState(6);
  run = resolveNormalBattleVictory(run, 'imp');
  run = resolveNormalBattleVictory(run, 'demon-sorceress');
  assert.equal(canChallengeBoss(run), false);

  run = resolveNormalBattleVictory(run, 'demon-warrior');
  assert.equal(canChallengeBoss(run), true);
});

test('enemy scaling follows the level formula while the boss stays level one', () => {
  const enemy = getEnemy('imp');
  assert.deepEqual(getScaledEnemyStats(enemy, 3), {
    level: 3,
    maxHp: 44,
    attackBonus: 1
  });

  const scaledBattle = createBattle({ seed: 1, enemyIds: ['imp'], enemyLevel: 3 });
  scaledBattle.enemies[0].intentIndex = 0;
  assert.equal(scaledBattle.enemies[0].maxHp, 44);
  assert.equal(getEnemyIntent(scaledBattle.enemies[0]).damage, 8);

  const bossBattle = createBattle({ seed: 1, enemyIds: ['dragon-demon-boss'], enemyLevel: 1 });
  assert.equal(bossBattle.enemies[0].maxHp, getEnemy('dragon-demon-boss').maxHp);
});

test('rest fully heals once and is unavailable at full hp', () => {
  const full = createInitialRunState(7);
  assert.equal(canUseRest(full), false);

  const damaged = { ...full, playerHp: 18 };
  const rested = useRest(damaged);
  assert.equal(rested.playerHp, 70);
  assert.equal(rested.restUsed, true);
  assert.equal(canUseRest(rested), false);
  assert.equal(useRest({ ...rested, playerHp: 20 }).playerHp, 20);
});

test('shop can be entered once per preparation cycle without rerolling on close', () => {
  const run = createInitialRunState(8);
  const initialCards = [...run.shopInventory.cardIds];
  assert.equal(canVisitShop(run), true);

  const visited = visitShop(run);
  assert.equal(canVisitShop(visited), false);
  assert.deepEqual(visited.shopInventory.cardIds, initialCards);
  assert.deepEqual(visitShop(visited).shopInventory.cardIds, initialCards);

  const nextCycle = enterPreparationPhase(visited);
  assert.equal(canVisitShop(nextCycle), true);
  assert.equal(nextCycle.preparationCycle, 2);
  assert.notDeepEqual(nextCycle.shopInventory.cardIds, initialCards);
});

test('shop sells only listed cards and marks purchased cards sold out', () => {
  const run = createInitialRunState(9);
  const cardId = run.shopInventory.cardIds[0];
  const purchased = buyShopCard(run, cardId);

  assert.equal(purchased.gold, run.gold - SHOP_CARD_PRICE);
  assert.equal(purchased.deck.length, run.deck.length + 1);
  assert.ok(purchased.shopInventory.boughtCardIds.includes(cardId));
  assert.equal(buyShopCard(purchased, cardId), purchased);
});

test('save parser accepts version three and rejects corrupt or old saves', () => {
  assert.equal(parseCardGameSave('{bad json'), null);
  assert.equal(parseCardGameSave(JSON.stringify({ version: 2 })), null);
  const save = createInitialRunState(1);
  assert.equal(parseCardGameSave(JSON.stringify(save))?.version, CARD_GAME_SAVE_VERSION);
});
