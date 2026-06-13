import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createBattle,
  createRewardOptions,
  endPlayerTurn,
  playCard,
  STARTER_DECK,
  upgradeCard
} from '../core/battle.ts';
import {
  completeMapNode,
  createInitialRunState,
  ELITE_REWARD_GOLD,
  firstUpgradeableCardIndex,
  NORMAL_REWARD_GOLD,
  rewardGoldForNode,
  STARTING_GOLD,
  upgradeDeckCard,
  VOID_DECK_MAP
} from '../core/run.ts';
import { getCard } from '../data/cards.ts';
import { parseVoidDeckSave, VOID_DECK_SAVE_VERSION } from '../save/storage.ts';

test('battle starts with five cards, three energy, and deterministic rewards', () => {
  const battle = createBattle({ seed: 10, deck: STARTER_DECK, enemyIds: ['glitch-scout'] });

  assert.equal(battle.hand.length, 5);
  assert.equal(battle.player.energy, 3);
  assert.deepEqual(createRewardOptions(99), createRewardOptions(99));
});

test('draw reshuffles discard pile when the draw pile is empty', () => {
  const battle = createBattle({ seed: 1, deck: ['signal-scan'], enemyIds: ['glitch-scout'] });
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
  const battle = createBattle({ seed: 2, deck: ['void-hammer'], enemyIds: ['glitch-scout'] });
  battle.hand = ['void-hammer'];
  battle.player.energy = 2;

  const result = playCard(battle, 0, 'glitch-scout');

  assert.equal(result.ok, false);
  assert.equal(result.reason, 'エネルギーが足りません。');
});

test('damage is reduced by block and vulnerable increases hp loss', () => {
  const battle = createBattle({ seed: 3, deck: ['edge-cut'], enemyIds: ['glitch-scout'] });
  battle.hand = ['edge-cut'];
  battle.enemies[0].block = 3;
  battle.enemies[0].statuses.vulnerable = 1;

  const result = playCard(battle, 0, 'glitch-scout');

  assert.equal(result.ok, true);
  assert.equal(result.state.enemies[0].hp, 28);
  assert.equal(result.state.enemies[0].block, 0);
});

test('block can absorb enemy attacks and defeat is detected', () => {
  const battle = createBattle({ seed: 4, deck: ['guard-loop'], enemyIds: ['glitch-scout'] });
  battle.hand = ['guard-loop'];
  const guarded = playCard(battle, 0);
  assert.equal(guarded.ok, true);
  const afterTurn = endPlayerTurn(guarded.state);
  assert.ok(afterTurn.player.hp > 0);

  const lethal = createBattle({ seed: 4, deck: ['guard-loop'], enemyIds: ['null-warden'] });
  lethal.player.hp = 1;
  lethal.enemies[0].intentIndex = 2;
  const defeated = endPlayerTurn(lethal);
  assert.equal(defeated.phase, 'defeat');
});

test('statuses affect combat and victory is detected', () => {
  const battle = createBattle({ seed: 5, deck: ['stress-mark', 'puncture-line'], enemyIds: ['glitch-scout'] });
  battle.hand = ['stress-mark', 'puncture-line'];
  battle.player.energy = 3;
  battle.enemies[0].hp = 18;

  const marked = playCard(battle, 0, 'glitch-scout');
  assert.equal(marked.ok, true);
  const hit = playCard(marked.state, 0, 'glitch-scout');

  assert.equal(hit.ok, true);
  assert.equal(hit.state.phase, 'victory');
});

test('card upgrades apply the declared delta', () => {
  const upgraded = upgradeCard(getCard('edge-cut'));

  assert.equal(upgraded.name, 'ブルーエッジ+');
  assert.equal(upgraded.upgraded, true);
  assert.deepEqual(upgraded.effects, [{ kind: 'damage', amount: 9 }]);
});

test('save parser returns null on corrupt or incompatible data', () => {
  assert.equal(parseVoidDeckSave('{bad json'), null);
  assert.equal(parseVoidDeckSave(JSON.stringify({ version: 999 })), null);
  const save = createInitialRunState(1);
  assert.equal(
    parseVoidDeckSave(JSON.stringify(save))?.version,
    VOID_DECK_SAVE_VERSION
  );
});

test('phase 2 map has branching and ends at the boss', () => {
  assert.equal(VOID_DECK_MAP.length, 13);
  assert.ok(VOID_DECK_MAP.some((node) => node.next.length > 1));
  assert.equal(VOID_DECK_MAP.at(-1)?.type, 'boss');

  const available = completeMapNode({
    availableNodeIds: ['n01', 'n02'],
    completedNodeIds: [],
    nodeId: 'n01'
  });
  assert.deepEqual(available.sort(), ['n03', 'n04']);
});

test('phase 3 economy starts with shop flexibility and scales elite rewards', () => {
  const run = createInitialRunState(3);

  assert.equal(run.gold, STARTING_GOLD);
  assert.equal(rewardGoldForNode('normal', []), NORMAL_REWARD_GOLD);
  assert.equal(rewardGoldForNode('elite', []), ELITE_REWARD_GOLD);
  assert.equal(rewardGoldForNode('elite', ['coin-echo']), ELITE_REWARD_GOLD + 8);
});

test('rest upgrades one deck card without changing deck size', () => {
  const run = createInitialRunState(2);
  const index = firstUpgradeableCardIndex(run.deck);
  const upgraded = upgradeDeckCard(run.deck, index);

  assert.equal(upgraded.length, run.deck.length);
  assert.ok(upgraded[index].endsWith('__up'));
  assert.equal(getCard(upgraded[index]).upgraded, true);
});
