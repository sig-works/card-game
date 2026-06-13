import Phaser from 'phaser';

import type { GameEventBus } from './gameEvents.ts';
import { BattleScene } from './scenes/BattleScene.ts';
import { BootScene } from './scenes/BootScene.ts';
import type { BattleVisualSnapshot } from './types/phaserEvents.ts';

export function createPhaserGame({
  parent,
  eventBus,
  snapshot,
  assetBaseUrl,
  reducedMotion
}: {
  parent: HTMLElement;
  eventBus: GameEventBus;
  snapshot: BattleVisualSnapshot;
  assetBaseUrl: string;
  reducedMotion: boolean;
}) {
  const sceneData = {
    eventBus,
    snapshot,
    assetBaseUrl,
    reducedMotion
  };
  class ConfiguredBootScene extends BootScene {
    constructor() {
      super(sceneData);
    }
  }

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: Math.max(320, parent.clientWidth),
    height: Math.max(220, parent.clientHeight),
    transparent: true,
    antialias: true,
    banner: false,
    audio: { noAudio: true },
    input: {
      mouse: true,
      touch: true
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [ConfiguredBootScene, BattleScene]
  });
}
