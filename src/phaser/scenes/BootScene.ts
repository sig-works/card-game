import Phaser from 'phaser';

import type { GameEventBus } from '../gameEvents.ts';
import type { BattleVisualSnapshot } from '../types/phaserEvents.ts';

export interface BattleSceneData {
  eventBus: GameEventBus;
  snapshot: BattleVisualSnapshot;
  assetBaseUrl: string;
  reducedMotion: boolean;
}

const PLAYER_CARD_ACTION_IMAGES = [
  'edge-cut',
  'guard-loop',
  'signal-scan',
  'zero-prick',
  'cache-vent',
  'forked-needle-1',
  'forked-needle-2',
  'hard-shell',
  'stress-mark',
  'noise-fog',
  'bleed-script',
  'buffer-copy',
  'counterseal',
  'overclock',
  'afterimage',
  'puncture-line',
  'clean-break',
  'mirror-guard',
  'data-siphon',
  'cold-boot',
  'surge-lance',
  'blackout',
  'cascade-wall',
  'void-hammer',
  'ghost-key'
];

export class BootScene extends Phaser.Scene {
  private sceneData: BattleSceneData;

  constructor(sceneData: BattleSceneData) {
    super('BootScene');
    this.sceneData = sceneData;
  }

  preload() {
    this.load.svg('void-core', `${this.sceneData.assetBaseUrl}/images/void-core.svg`);
    this.load.svg('enemy-sigil', `${this.sceneData.assetBaseUrl}/icons/enemy-sigil.svg`);
    this.load.image('battle-background', `${this.sceneData.assetBaseUrl}/images/backgrounds/celestial-ruins.webp`);
    this.load.image('player-valkyrie', `${this.sceneData.assetBaseUrl}/images/player/valkyrie.png`);
    this.load.image('player-valkyrie-attack', `${this.sceneData.assetBaseUrl}/images/player/valkyrie-attack.png`);
    this.load.image('player-valkyrie-special', `${this.sceneData.assetBaseUrl}/images/player/valkyrie-special.png`);
    this.load.image('player-valkyrie-hit', `${this.sceneData.assetBaseUrl}/images/player/valkyrie-hit.png`);
    this.load.image('player-valkyrie-low-hp', `${this.sceneData.assetBaseUrl}/images/player/valkyrie-low-hp.png`);
    PLAYER_CARD_ACTION_IMAGES.forEach((cardAction) => {
      this.load.image(`player-card-${cardAction}`, `${this.sceneData.assetBaseUrl}/images/player/valkyrie-card-${cardAction}.png`);
    });
    this.load.image('enemy-imp', `${this.sceneData.assetBaseUrl}/images/enemies/imp.png`);
    this.load.image('enemy-imp-attack', `${this.sceneData.assetBaseUrl}/images/enemies/imp-attack.png`);
    this.load.image('enemy-imp-special', `${this.sceneData.assetBaseUrl}/images/enemies/imp-special.png`);
    this.load.image('enemy-imp-hit', `${this.sceneData.assetBaseUrl}/images/enemies/imp-hit.png`);
    this.load.image('enemy-imp-low-hp', `${this.sceneData.assetBaseUrl}/images/enemies/imp-low-hp.png`);
    this.load.image('enemy-demon-sorceress', `${this.sceneData.assetBaseUrl}/images/enemies/demon-sorceress.png`);
    this.load.image('enemy-demon-sorceress-attack', `${this.sceneData.assetBaseUrl}/images/enemies/demon-sorceress-attack.png`);
    this.load.image('enemy-demon-sorceress-special', `${this.sceneData.assetBaseUrl}/images/enemies/demon-sorceress-special.png`);
    this.load.image('enemy-demon-sorceress-hit', `${this.sceneData.assetBaseUrl}/images/enemies/demon-sorceress-hit.png`);
    this.load.image('enemy-demon-sorceress-low-hp', `${this.sceneData.assetBaseUrl}/images/enemies/demon-sorceress-low-hp.png`);
    this.load.image('enemy-demon-warrior', `${this.sceneData.assetBaseUrl}/images/enemies/demon-warrior.png`);
    this.load.image('enemy-demon-warrior-attack', `${this.sceneData.assetBaseUrl}/images/enemies/demon-warrior-attack.png`);
    this.load.image('enemy-demon-warrior-special', `${this.sceneData.assetBaseUrl}/images/enemies/demon-warrior-special.png`);
    this.load.image('enemy-demon-warrior-hit', `${this.sceneData.assetBaseUrl}/images/enemies/demon-warrior-hit.png`);
    this.load.image('enemy-demon-warrior-low-hp', `${this.sceneData.assetBaseUrl}/images/enemies/demon-warrior-low-hp.png`);
    this.load.image('enemy-dragon-demon-boss', `${this.sceneData.assetBaseUrl}/images/enemies/dragon-demon-boss.png`);
    this.load.image('enemy-dragon-demon-boss-attack', `${this.sceneData.assetBaseUrl}/images/enemies/dragon-demon-boss-attack.png`);
    this.load.image('enemy-dragon-demon-boss-special', `${this.sceneData.assetBaseUrl}/images/enemies/dragon-demon-boss-special.png`);
    this.load.image('enemy-dragon-demon-boss-hit', `${this.sceneData.assetBaseUrl}/images/enemies/dragon-demon-boss-hit.png`);
    this.load.image('enemy-dragon-demon-boss-low-hp', `${this.sceneData.assetBaseUrl}/images/enemies/dragon-demon-boss-low-hp.png`);
  }

  create() {
    if (!this.textures.exists('player-fallback')) {
      const player = this.add.graphics();
      player.fillStyle(0x0e7490, 1);
      player.lineStyle(4, 0x93f5ff, 1);
      player.fillRoundedRect(6, 12, 68, 72, 18);
      player.strokeRoundedRect(6, 12, 68, 72, 18);
      player.fillStyle(0xe0fbff, 1);
      player.fillCircle(40, 39, 11);
      player.fillStyle(0x67e8f9, 0.8);
      player.fillTriangle(22, 73, 58, 73, 40, 51);
      player.generateTexture('player-fallback', 80, 96);
      player.destroy();
    }

    this.scene.start('BattleScene', this.sceneData);
  }
}
