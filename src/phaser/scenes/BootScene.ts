import Phaser from 'phaser';

import { phaserAssetUrl } from '../assetUrls.ts';
import type { GameEventBus } from '../gameEvents.ts';
import type { BattleVisualSnapshot } from '../types/phaserEvents.ts';

export interface BattleSceneData {
  eventBus: GameEventBus;
  snapshot: BattleVisualSnapshot;
  assetBaseUrl: string;
  reducedMotion: boolean;
  pixelRatio: number;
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
    const assetUrl = (path: string) => phaserAssetUrl(this.sceneData.assetBaseUrl, path);

    this.load.svg('card-game-core', assetUrl('images/card-game-core.svg'));
    this.load.svg('enemy-sigil', assetUrl('icons/enemy-sigil.svg'));
    this.load.image('battle-background', assetUrl('images/backgrounds/celestial-ruins.webp'));
    this.load.image('player-valkyrie', assetUrl('images/player/valkyrie.png'));
    this.load.image('player-valkyrie-attack', assetUrl('images/player/valkyrie-attack.png'));
    this.load.image('player-valkyrie-special', assetUrl('images/player/valkyrie-special.png'));
    this.load.image('player-valkyrie-hit', assetUrl('images/player/valkyrie-hit.png'));
    this.load.image('player-valkyrie-low-hp', assetUrl('images/player/valkyrie-low-hp.png'));
    PLAYER_CARD_ACTION_IMAGES.forEach((cardAction) => {
      this.load.image(`player-card-${cardAction}`, assetUrl(`images/player/valkyrie-card-${cardAction}.png`));
    });
    this.load.image('enemy-imp', assetUrl('images/enemies/imp.png'));
    this.load.image('enemy-imp-attack', assetUrl('images/enemies/imp-attack.png'));
    this.load.image('enemy-imp-special', assetUrl('images/enemies/imp-special.png'));
    this.load.image('enemy-imp-hit', assetUrl('images/enemies/imp-hit.png'));
    this.load.image('enemy-imp-low-hp', assetUrl('images/enemies/imp-low-hp.png'));
    this.load.image('enemy-demon-sorceress', assetUrl('images/enemies/demon-sorceress.png'));
    this.load.image('enemy-demon-sorceress-attack', assetUrl('images/enemies/demon-sorceress-attack.png'));
    this.load.image('enemy-demon-sorceress-special', assetUrl('images/enemies/demon-sorceress-special.png'));
    this.load.image('enemy-demon-sorceress-hit', assetUrl('images/enemies/demon-sorceress-hit.png'));
    this.load.image('enemy-demon-sorceress-low-hp', assetUrl('images/enemies/demon-sorceress-low-hp.png'));
    this.load.image('enemy-demon-warrior', assetUrl('images/enemies/demon-warrior.png'));
    this.load.image('enemy-demon-warrior-attack', assetUrl('images/enemies/demon-warrior-attack.png'));
    this.load.image('enemy-demon-warrior-special', assetUrl('images/enemies/demon-warrior-special.png'));
    this.load.image('enemy-demon-warrior-hit', assetUrl('images/enemies/demon-warrior-hit.png'));
    this.load.image('enemy-demon-warrior-low-hp', assetUrl('images/enemies/demon-warrior-low-hp.png'));
    this.load.image('enemy-dragon-demon-boss', assetUrl('images/enemies/dragon-demon-boss.png'));
    this.load.image('enemy-dragon-demon-boss-attack', assetUrl('images/enemies/dragon-demon-boss-attack.png'));
    this.load.image('enemy-dragon-demon-boss-special', assetUrl('images/enemies/dragon-demon-boss-special.png'));
    this.load.image('enemy-dragon-demon-boss-hit', assetUrl('images/enemies/dragon-demon-boss-hit.png'));
    this.load.image('enemy-dragon-demon-boss-low-hp', assetUrl('images/enemies/dragon-demon-boss-low-hp.png'));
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
