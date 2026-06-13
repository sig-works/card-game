import assert from 'node:assert/strict';
import test from 'node:test';

import { createGameEventBus } from '../phaser/gameEvents.ts';
import type { GameVisualEvent } from '../phaser/types/phaserEvents.ts';

test('visual event subscriptions can be removed without receiving later events', () => {
  const eventBus = createGameEventBus();
  const received: GameVisualEvent[] = [];
  const unsubscribe = eventBus.subscribe((event) => received.push(event));

  eventBus.emit({ type: 'player-defended', amount: 5 });
  unsubscribe();
  eventBus.emit({ type: 'player-damaged', amount: 3, effect: 'slash' });

  assert.deepEqual(received, [{ type: 'player-defended', amount: 5 }]);
});
