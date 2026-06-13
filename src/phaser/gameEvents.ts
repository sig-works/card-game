import type { GameVisualEvent } from './types/phaserEvents.ts';

type GameVisualListener = (event: GameVisualEvent) => void;

export interface GameEventBus {
  emit: (event: GameVisualEvent) => void;
  subscribe: (listener: GameVisualListener) => () => void;
}

export function createGameEventBus(): GameEventBus {
  const listeners = new Set<GameVisualListener>();

  return {
    emit(event) {
      listeners.forEach((listener) => listener(event));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

