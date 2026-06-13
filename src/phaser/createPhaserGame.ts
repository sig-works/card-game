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
  reducedMotion,
  pixelRatio
}: {
  parent: HTMLElement;
  eventBus: GameEventBus;
  snapshot: BattleVisualSnapshot;
  assetBaseUrl: string;
  reducedMotion: boolean;
  pixelRatio: number;
}) {
  const sceneData = {
    eventBus,
    snapshot,
    assetBaseUrl,
    reducedMotion,
    pixelRatio
  };
  const width = Math.max(320, parent.clientWidth) * pixelRatio;
  const height = Math.max(220, parent.clientHeight) * pixelRatio;
  class ConfiguredBootScene extends BootScene {
    constructor() {
      super(sceneData);
    }
  }

  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width,
    height,
    transparent: true,
    antialias: true,
    banner: false,
    audio: { noAudio: true },
    input: {
      mouse: true,
      touch: true
    },
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: 1 / pixelRatio
    },
    scene: [ConfiguredBootScene, BattleScene]
  });
}
