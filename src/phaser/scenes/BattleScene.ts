import Phaser from 'phaser';

import { playAttackEffect, playSpearThrustEffect } from '../effects/attackEffects.ts';
import { playDamageEffect, playDefeatEffect } from '../effects/damageEffects.ts';
import { playDefenseEffect } from '../effects/defenseEffects.ts';
import { playStatusEffect } from '../effects/statusEffects.ts';
import type { GameEventBus } from '../gameEvents.ts';
import type {
  AttackVisualEffect,
  BattleVisualEnemy,
  BattleVisualSnapshot,
  GameVisualEvent
} from '../types/phaserEvents.ts';
import type { BattleSceneData } from './BootScene.ts';

const ENEMY_TEXTURES: Record<string, string> = {
  imp: 'enemy-imp',
  'demon-sorceress': 'enemy-demon-sorceress',
  'demon-warrior': 'enemy-demon-warrior',
  'dragon-demon-boss': 'enemy-dragon-demon-boss',
  'glitch-scout': 'enemy-imp',
  'cache-wasp': 'enemy-imp',
  'memory-leech': 'enemy-demon-sorceress',
  'packet-wraith': 'enemy-demon-sorceress',
  'firewall-mender': 'enemy-demon-warrior',
  'null-janitor': 'enemy-demon-warrior',
  'fork-daemon': 'enemy-demon-warrior',
  'archive-knight': 'enemy-demon-warrior',
  'null-warden': 'enemy-dragon-demon-boss'
};

type PlayerPose = 'idle' | 'attack' | 'special' | 'hit' | 'lowHp';
type EnemyPose = 'idle' | 'attack' | 'special' | 'hit' | 'lowHp';

const PLAYER_POSE_TEXTURES: Record<PlayerPose, string> = {
  idle: 'player-valkyrie',
  attack: 'player-valkyrie-attack',
  special: 'player-valkyrie-special',
  hit: 'player-valkyrie-hit',
  lowHp: 'player-valkyrie-low-hp'
};

const PLAYER_POSE_OFFSETS: Record<PlayerPose, { x: number; y: number }> = {
  idle: { x: 0, y: -46 },
  attack: { x: 48, y: 4 },
  special: { x: 48, y: 4 },
  hit: { x: 0, y: -46 },
  lowHp: { x: 0, y: -46 }
};

const PLAYER_CARD_ACTION_IDS = [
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

const DEFENSIVE_CARD_ACTIONS = new Set([
  'guard-loop',
  'hard-shell',
  'buffer-copy',
  'mirror-guard',
  'cold-boot',
  'cascade-wall',
  'ghost-key'
]);

const ENEMY_POSE_SUFFIXES: Record<Exclude<EnemyPose, 'idle'>, string> = {
  attack: 'attack',
  special: 'special',
  hit: 'hit',
  lowHp: 'low-hp'
};

function colorForEnemy(enemy: BattleVisualEnemy) {
  if (enemy.rank === 'boss') return 0xfb7185;
  if (enemy.rank === 'elite') return 0xa78bfa;
  return 0x67e8f9;
}

function silhouetteVariant(enemyId: string) {
  return [...enemyId].reduce((value, character) => value + character.charCodeAt(0), 0) % 3;
}

function fitImageHeight(image: Phaser.GameObjects.Image, height: number) {
  const scale = height / image.height;
  image.setDisplaySize(image.width * scale, height);
}

function responsiveScale(width: number, compact: boolean, minimum: number, maximum: number) {
  const startWidth = compact ? 360 : 720;
  const range = compact ? 360 : 900;
  return Phaser.Math.Clamp(minimum + ((width - startWidth) / range) * (maximum - minimum), minimum, maximum);
}

export class BattleScene extends Phaser.Scene {
  private eventBus!: GameEventBus;
  private snapshot!: BattleVisualSnapshot;
  private reducedMotion = false;
  private pixelRatio = 1;
  private unsubscribe: (() => void) | null = null;
  private playerView!: Phaser.GameObjects.Container;
  private playerPoseSprites: Partial<Record<PlayerPose, Phaser.GameObjects.Image>> = {};
  private playerCardActionSprites = new Map<string, Phaser.GameObjects.Image>();
  private playerActivePose: PlayerPose = 'idle';
  private playerActionActive = false;
  private playerActionVersion = 0;
  private enemyViews = new Map<string, Phaser.GameObjects.Container>();
  private backgroundImage: Phaser.GameObjects.Image | null = null;
  private background!: Phaser.GameObjects.Graphics;
  private ambient: Phaser.GameObjects.Arc[] = [];
  private disposed = false;

  constructor() {
    super('BattleScene');
  }

  init(data: BattleSceneData) {
    this.eventBus = data.eventBus;
    this.snapshot = data.snapshot;
    this.reducedMotion = data.reducedMotion;
    this.pixelRatio = data.pixelRatio;
  }

  create() {
    this.disposed = false;
    if (this.textures.exists('battle-background')) {
      this.backgroundImage = this.add.image(0, 0, 'battle-background').setOrigin(0.5).setDepth(-12);
    }
    this.background = this.add.graphics().setDepth(-10);
    this.createAmbientField();
    this.playerView = this.createPlayer();
    this.rebuildEnemies();
    this.layoutBattlefield();

    this.unsubscribe = this.eventBus.subscribe((event) => this.handleVisualEvent(event));
    this.scale.on('resize', this.layoutBattlefield, this);
    const disposeScene = () => {
      if (this.disposed) return;
      this.disposed = true;
      this.unsubscribe?.();
      this.unsubscribe = null;
      this.scale.off('resize', this.layoutBattlefield, this);
    };
    this.events.once('shutdown', disposeScene);
    this.events.once('destroy', disposeScene);

    this.handleVisualEvent({ type: 'battle-started', encounterId: this.snapshot.encounterId });
    const boss = this.snapshot.enemies.find((enemy) => enemy.rank === 'boss');
    if (boss) this.handleVisualEvent({ type: 'boss-entered', enemyId: boss.id });
  }

  private createAmbientField() {
    this.ambient = Array.from({ length: this.reducedMotion ? 8 : 18 }, (_, index) => {
      const dot = this.add.circle(0, 0, 1 + (index % 3), index % 2 ? 0x67e8f9 : 0xa78bfa, 0.35).setDepth(-5);
      if (!this.reducedMotion) {
        this.tweens.add({
          targets: dot,
          alpha: { from: 0.14, to: 0.62 },
          duration: 1100 + index * 90,
          yoyo: true,
          repeat: -1
        });
      }
      return dot;
    });
  }

  private drawBackground(width: number, height: number) {
    this.background.clear();

    if (this.backgroundImage) {
      const coverScale = Math.max(width / this.backgroundImage.width, height / this.backgroundImage.height);
      this.backgroundImage
        .setPosition(width / 2, height / 2)
        .setScale(coverScale);
      this.background.fillStyle(0x020617, 0.24);
      this.background.fillRect(0, 0, width, height);
      this.background.fillGradientStyle(0x020617, 0x020617, 0x020617, 0x020617, 0.08, 0.08, 0.46, 0.46);
      this.background.fillRect(0, 0, width, height);
      return;
    }

    this.background.fillGradientStyle(0x050816, 0x081426, 0x111827, 0x080b16, 1);
    this.background.fillRect(0, 0, width, height);
    this.background.lineStyle(1, 0x67e8f9, 0.1);

    for (let x = 0; x <= width; x += Math.max(48, width / 12)) {
      this.background.lineBetween(x, 0, x, height);
    }
    for (let y = 0; y <= height; y += Math.max(44, height / 7)) {
      this.background.lineBetween(0, y, width, y);
    }
  }

  private createPlayer() {
    const idleTexture = this.textures.exists(PLAYER_POSE_TEXTURES.idle) ? PLAYER_POSE_TEXTURES.idle : 'player-fallback';
    const textureForPose = (pose: PlayerPose) => {
      const texture = PLAYER_POSE_TEXTURES[pose];
      if (this.textures.exists(texture)) return texture;
      if (pose === 'special' && this.textures.exists(PLAYER_POSE_TEXTURES.attack)) return PLAYER_POSE_TEXTURES.attack;
      return idleTexture;
    };

    this.playerPoseSprites = (Object.keys(PLAYER_POSE_TEXTURES) as PlayerPose[]).reduce<Partial<Record<PlayerPose, Phaser.GameObjects.Image>>>(
      (sprites, pose) => {
        const offset = PLAYER_POSE_OFFSETS[pose];
        const texture = textureForPose(pose);
        const sprite = this.add.image(offset.x, offset.y, texture).setVisible(false);
        fitImageHeight(sprite, texture === 'player-fallback' ? 96 : 290);
        sprites[pose] = sprite;
        return sprites;
      },
      {}
    );
    this.playerCardActionSprites = new Map();
    const cardActionSprites = PLAYER_CARD_ACTION_IDS.flatMap((cardActionId) => {
      const texture = `player-card-${cardActionId}`;
      if (!this.textures.exists(texture)) return [];
      const baseId = cardActionId.replace(/-[12]$/, '');
      const defensive = DEFENSIVE_CARD_ACTIONS.has(baseId);
      const sprite = this.add.image(defensive ? 0 : 42, defensive ? -42 : -14, texture).setVisible(false);
      fitImageHeight(sprite, 290);
      this.playerCardActionSprites.set(cardActionId, sprite);
      return [sprite];
    });
    const poseSprites = Object.values(this.playerPoseSprites);
    const container = this.add.container(0, 0, [...poseSprites, ...cardActionSprites]).setDepth(5);

    if (!this.reducedMotion) {
      this.tweens.add({
        targets: [...poseSprites, ...cardActionSprites],
        y: '-=5',
        angle: { from: -0.55, to: 0.55 },
        duration: 1700,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      });
    }
    this.showPlayerPose(this.getPlayerBasePose());
    return container;
  }

  private getPlayerBasePose() {
    return this.snapshot.playerHp / Math.max(1, this.snapshot.playerMaxHp) <= 0.3 ? 'lowHp' : 'idle';
  }

  private showPlayerPose(pose: PlayerPose) {
    const sprite = this.playerPoseSprites[pose] ?? this.playerPoseSprites.idle!;
    Object.values(this.playerPoseSprites).forEach((candidate) => candidate.setVisible(candidate === sprite));
    this.playerCardActionSprites.forEach((candidate) => candidate.setVisible(false));
    this.playerActivePose = pose;
    return sprite;
  }

  private beginPlayerAction() {
    this.playerActionActive = true;
    this.playerActionVersion += 1;
    return this.playerActionVersion;
  }

  private restorePlayerBasePose(actionVersion?: number) {
    if (actionVersion !== undefined && actionVersion !== this.playerActionVersion) return;
    this.playerActionActive = false;
    this.showPlayerPose(this.getPlayerBasePose());
  }

  private playerCardActionKey(cardId: string, hitIndex = 1) {
    if (cardId === 'forked-needle') return hitIndex >= 2 ? 'forked-needle-2' : 'forked-needle-1';
    return cardId;
  }

  private showPlayerCardAction(cardId: string, effect: AttackVisualEffect, hitIndex = 1) {
    const sprite = this.playerCardActionSprites.get(this.playerCardActionKey(cardId, hitIndex))
      ?? (effect === 'energy' ? this.playerPoseSprites.special : this.playerPoseSprites.attack)
      ?? this.playerPoseSprites.idle!;
    Object.values(this.playerPoseSprites).forEach((candidate) => candidate.setVisible(false));
    this.playerCardActionSprites.forEach((candidate) => candidate.setVisible(candidate === sprite));
    this.playerActionActive = true;
    return sprite;
  }

  private textureForEnemyPose(baseTexture: string | undefined, pose: EnemyPose) {
    if (!baseTexture) return null;
    const texture = pose === 'idle'
      ? baseTexture
      : `${baseTexture}-${ENEMY_POSE_SUFFIXES[pose]}`;
    if (this.textures.exists(texture)) return texture;
    if (pose === 'special') {
      const attackTexture = `${baseTexture}-${ENEMY_POSE_SUFFIXES.attack}`;
      if (this.textures.exists(attackTexture)) return attackTexture;
    }
    if (this.textures.exists(baseTexture)) return baseTexture;
    return null;
  }

  private getEnemyBasePose(enemy: BattleVisualEnemy) {
    return enemy.hp / Math.max(1, enemy.maxHp) <= 0.3 ? 'lowHp' : 'idle';
  }

  private showEnemyPose(enemyView: Phaser.GameObjects.Container, pose: EnemyPose) {
    const sprites = enemyView.getData('pose-sprites') as Partial<Record<EnemyPose, Phaser.GameObjects.Image>> | undefined;
    const body = enemyView.getData('fallback-body') as Phaser.GameObjects.Graphics | undefined;
    const sprite = sprites?.[pose] ?? sprites?.idle;

    if (sprites) {
      Object.values(sprites).forEach((candidate) => candidate.setVisible(candidate === sprite));
    }
    if (body) body.setVisible(!sprite);
    enemyView.setData('active-pose', pose);
    return sprite;
  }

  private restoreEnemyBasePose(enemyView: Phaser.GameObjects.Container) {
    const enemy = enemyView.getData('enemy-snapshot') as BattleVisualEnemy | undefined;
    if (!enemy) return;
    this.showEnemyPose(enemyView, this.getEnemyBasePose(enemy));
  }

  private playPlayerSpearAttack(target: Phaser.GameObjects.Container, effect: AttackVisualEffect, cardId?: string, hitIndex = 1) {
    const actionVersion = this.beginPlayerAction();
    const originX = this.playerView.x;
    const originY = this.playerView.y;
    const direction = Math.sign(target.x - originX) || 1;
    const lunge = Phaser.Math.Clamp(Math.abs(target.x - originX) * 0.13, 26, 72);
    const spearStart = new Phaser.Math.Vector2(originX + direction * 32, originY - 44);
    const spearEnd = new Phaser.Math.Vector2(target.x - direction * 12, target.y - 30);
    const attackPose: PlayerPose = effect === 'energy' ? 'special' : 'attack';
    let activeAttackSprite = this.playerPoseSprites[attackPose] ?? this.playerPoseSprites.attack ?? this.playerPoseSprites.idle!;
    const showAttackPose = () => {
      activeAttackSprite = cardId
        ? this.showPlayerCardAction(cardId, effect, hitIndex)
        : this.showPlayerPose(attackPose);
    };
    const showIdlePose = () => this.restorePlayerBasePose(actionVersion);

    showAttackPose();

    if (this.reducedMotion) {
      this.playerView.x = originX + direction * Math.min(lunge, 24);
      playSpearThrustEffect(this, spearStart, spearEnd, true);
      this.time.delayedCall(110, () => {
        this.playerView.setPosition(originX, originY);
        this.time.delayedCall(320, showIdlePose);
      });
      return;
    }

    const ghost = this.add.image(
      originX + activeAttackSprite.x * this.playerView.scaleX,
      originY + activeAttackSprite.y * this.playerView.scaleY,
      activeAttackSprite.texture.key
    )
      .setDisplaySize(
        activeAttackSprite.displayWidth * this.playerView.scaleX,
        activeAttackSprite.displayHeight * this.playerView.scaleY
      )
      .setAlpha(0.22)
      .setDepth(4);

    this.tweens.add({
      targets: ghost,
      x: originX - direction * 18,
      alpha: 0,
      duration: 220,
      ease: 'Cubic.easeOut',
      onComplete: () => ghost.destroy()
    });
    this.tweens.add({
      targets: this.playerView,
      x: originX + direction * lunge,
      y: originY - 5,
      angle: direction * 3,
      duration: 95,
      ease: 'Cubic.easeIn',
      yoyo: true,
      hold: 45,
      onYoyo: () => {
        playSpearThrustEffect(
          this,
          new Phaser.Math.Vector2(this.playerView.x + direction * 38, this.playerView.y - 48),
          spearEnd,
          false
        );
        if (effect === 'impact') this.cameras.main.shake(120, 0.006);
      },
      onComplete: () => {
        this.playerView.setPosition(originX, originY).setAngle(0);
        this.time.delayedCall(280, showIdlePose);
      }
    });
  }

  private createEnemy(enemy: BattleVisualEnemy) {
    const color = colorForEnemy(enemy);
    const variant = silhouetteVariant(enemy.id);
    const texture = ENEMY_TEXTURES[enemy.id];
    const hasSprite = Boolean(texture && this.textures.exists(texture));
    const spriteHeight = enemy.rank === 'boss' ? 330 : enemy.rank === 'elite' ? 290 : 270;
    const body = this.add.graphics();
    body.fillStyle(0x07111f, 1);
    body.lineStyle(enemy.rank === 'boss' ? 5 : 3, color, 0.92);

    if (variant === 0) {
      body.fillTriangle(-45, 45, 0, -58, 45, 45);
      body.strokeTriangle(-45, 45, 0, -58, 45, 45);
    } else if (variant === 1) {
      body.fillRoundedRect(-43, -48, 86, 94, 20);
      body.strokeRoundedRect(-43, -48, 86, 94, 20);
    } else {
      body.fillCircle(0, 0, 48);
      body.strokeCircle(0, 0, 48);
    }

    body.fillStyle(0xe0fbff, 1);
    body.fillCircle(-15, -5, 5);
    body.fillCircle(15, -5, 5);
    body.lineStyle(4, 0xfb7185, 0.9);
    body.lineBetween(-20, 18, 20, 18);
    body.setVisible(!hasSprite);

    const poseSprites = (['idle', 'attack', 'special', 'hit', 'lowHp'] as EnemyPose[]).reduce<Partial<Record<EnemyPose, Phaser.GameObjects.Image>>>(
      (sprites, pose) => {
        const poseTexture = this.textureForEnemyPose(texture, pose);
        if (!poseTexture) return sprites;
        const sprite = this.add.image(0, enemy.rank === 'boss' ? -66 : -52, poseTexture).setVisible(false);
        fitImageHeight(sprite, spriteHeight);
        sprites[pose] = sprite;
        return sprites;
      },
      {}
    );
    const visuals: Phaser.GameObjects.GameObject[] = [body];
    Object.values(poseSprites).forEach((sprite) => visuals.push(sprite));
    const container = this.add.container(0, 0, visuals).setDepth(6);
    container.setData('enemy-id', enemy.id);
    container.setData('enemy-snapshot', enemy);
    container.setData('fallback-body', body);
    container.setData('pose-sprites', poseSprites);
    container.setData('active-pose', 'idle');
    container
      .setSize(enemy.rank === 'boss' ? 280 : 220, enemy.rank === 'boss' ? 360 : 310)
      .setInteractive({ useHandCursor: enemy.hp > 0 });
    container.on('pointerup', () => {
      if (enemy.hp > 0) this.eventBus.emit({ type: 'enemy-selected', enemyId: enemy.id });
    });
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: Object.values(poseSprites).length > 0 ? Object.values(poseSprites) : body,
        y: { from: -3, to: 4 },
        angle: { from: -1, to: 1 },
        duration: 1250 + silhouetteVariant(enemy.id) * 180,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1
      });
    }
    this.showEnemyPose(container, this.getEnemyBasePose(enemy));
    return container;
  }

  private playEnemyAttack(attacker: Phaser.GameObjects.Container, pose: Extract<EnemyPose, 'attack' | 'special'>) {
    const originX = attacker.x;
    const originY = attacker.y;
    const distance = Phaser.Math.Clamp(Math.abs(originX - this.playerView.x) * 0.1, 24, 66);

    this.showEnemyPose(attacker, pose);

    const restorePose = () => {
      attacker.setPosition(originX, originY).setAngle(0);
      this.restoreEnemyBasePose(attacker);
    };

    if (this.reducedMotion) {
      attacker.x = originX - Math.min(distance, 22);
      this.time.delayedCall(110, restorePose);
      return;
    }

    this.tweens.add({
      targets: attacker,
      x: originX - distance,
      y: originY - 4,
      angle: -3,
      duration: 105,
      ease: 'Cubic.easeIn',
      yoyo: true,
      hold: 55,
      onComplete: restorePose
    });
  }

  private rebuildEnemies() {
    this.enemyViews.forEach((enemy) => enemy.destroy(true));
    this.enemyViews.clear();
    this.snapshot.enemies.forEach((enemy) => {
      this.enemyViews.set(enemy.id, this.createEnemy(enemy));
    });
  }

  private getDisplaySize() {
    return {
      width: this.scale.gameSize.width / this.pixelRatio,
      height: this.scale.gameSize.height / this.pixelRatio
    };
  }

  private layoutBattlefield() {
    const { width, height } = this.getDisplaySize();
    this.cameras.main
      .setZoom(this.pixelRatio)
      .centerOn(width / 2, height / 2);
    this.drawBackground(width, height);

    this.ambient.forEach((dot, index) => {
      dot.x = ((index * 83) % Math.max(1, width - 20)) + 10;
      dot.y = ((index * 47) % Math.max(1, height - 20)) + 10;
    });

    const compact = width < 720;
    const groundY = Math.max(compact ? 170 : 210, height * (compact ? 0.64 : 0.61));
    const hudBottom = compact ? 54 : 64;
    const playerTopOffset = 191;
    const playerBottomOffset = 99;
    const playerPreferredScale = responsiveScale(width, compact, compact ? 0.52 : 1.12, compact ? 0.72 : 1.42);
    const playerScale = Math.min(
      playerPreferredScale,
      (groundY - hudBottom) / playerTopOffset,
      (height - groundY - 8) / playerBottomOffset
    );
    this.playerView
      .setPosition(
        compact ? width * 0.25 : Math.max(150, width * 0.22),
        groundY + (compact ? 13 : 0)
      )
      .setScale(playerScale);

    const enemies = [...this.enemyViews.values()];
    enemies.forEach((enemyView, index) => {
      const enemyState = this.snapshot.enemies[index];
      const rank = enemyState?.rank ?? 'normal';
      const spacing = Math.min(compact ? 86 : 160, width * 0.16);
      const center = width * (compact ? 0.75 : 0.74);
      const enemyGroundY = groundY + (compact ? 4 : 0);
      const enemyTopOffset = rank === 'boss' ? 231 : rank === 'elite' ? 197 : 187;
      const enemyBottomOffset = rank === 'boss' ? 99 : rank === 'elite' ? 93 : 83;
      const buttonReserve = compact ? 42 : 72;
      const enemyPreferredScale = responsiveScale(width, compact, compact ? 0.5 : 1.08, compact ? 0.7 : 1.34);
      const enemyScale = Math.min(
        enemyPreferredScale,
        (enemyGroundY - hudBottom) / enemyTopOffset,
        (height - buttonReserve - enemyGroundY) / enemyBottomOffset
      );
      enemyView.setPosition(
        center + (index - (enemies.length - 1) / 2) * spacing,
        enemyGroundY
      );
      enemyView.setScale(enemyScale);
    });
  }

  private syncSnapshot(snapshot: BattleVisualSnapshot) {
    const turnChanged = snapshot.turn !== this.snapshot.turn;
    const idsChanged = snapshot.enemies.some((enemy) => !this.enemyViews.has(enemy.id))
      || snapshot.enemies.length !== this.enemyViews.size;
    this.snapshot = snapshot;
    if (idsChanged) {
      this.rebuildEnemies();
      this.layoutBattlefield();
    }
    snapshot.enemies.forEach((enemy) => {
      const enemyView = this.enemyViews.get(enemy.id);
      if (!enemyView) return;
      enemyView.setData('enemy-snapshot', enemy);
      const activePose = enemyView.getData('active-pose') as EnemyPose | undefined;
      if (activePose === 'idle' || activePose === 'lowHp') this.restoreEnemyBasePose(enemyView);
    });
    if (!this.playerActionActive && (this.playerActivePose === 'idle' || this.playerActivePose === 'lowHp')) {
      this.restorePlayerBasePose();
    }
    if (turnChanged && snapshot.phase === 'player') this.playTurnStartEffect();
  }

  private playPlayerHitPose() {
    const actionVersion = this.beginPlayerAction();
    this.showPlayerPose('hit');
    this.time.delayedCall(this.reducedMotion ? 220 : 320, () => this.restorePlayerBasePose(actionVersion));
  }

  private playPlayerCardAction(cardId: string, effect: AttackVisualEffect) {
    const actionVersion = this.beginPlayerAction();
    this.showPlayerCardAction(cardId, effect);
    if (!this.reducedMotion) {
      this.tweens.add({
        targets: this.playerView,
        scaleX: this.playerView.scaleX * 1.04,
        scaleY: this.playerView.scaleY * 1.04,
        duration: 95,
        yoyo: true,
        ease: 'Quad.easeOut'
      });
    }
    this.time.delayedCall(this.reducedMotion ? 430 : 560, () => this.restorePlayerBasePose(actionVersion));
  }

  private playEnemyHitPose(enemyView: Phaser.GameObjects.Container) {
    this.showEnemyPose(enemyView, 'hit');
    this.time.delayedCall(this.reducedMotion ? 130 : 260, () => this.restoreEnemyBasePose(enemyView));
  }

  private playTurnStartEffect() {
    const { width, height } = this.getDisplaySize();
    const scan = this.add.rectangle(width / 2, 0, width, 3, 0x67e8f9, 0.62).setDepth(22);
    this.tweens.add({
      targets: scan,
      y: height,
      alpha: 0,
      duration: this.reducedMotion ? 120 : 360,
      ease: 'Quad.easeOut',
      onComplete: () => scan.destroy()
    });
  }

  private handleVisualEvent(event: GameVisualEvent) {
    if (this.disposed || !this.sys.displayList) return;

    if (event.type === 'battle-state-synced') {
      this.syncSnapshot(event.snapshot);
      return;
    }

    if (event.type === 'battle-started') {
      this.cameras.main.fadeIn(this.reducedMotion ? 80 : 260, 4, 8, 20);
      return;
    }

    if (event.type === 'enemy-damaged') {
      const target = this.enemyViews.get(event.enemyId);
      if (!target) return;
      const hitCount = Math.max(1, event.hitCount ?? 1);
      for (let hitIndex = 0; hitIndex < hitCount; hitIndex += 1) {
        this.time.delayedCall(hitIndex * (this.reducedMotion ? 70 : 230), () => {
          this.playPlayerSpearAttack(target, event.effect, event.cardId, hitIndex + 1);
          this.playEnemyHitPose(target);
          playAttackEffect(
            this,
            new Phaser.Math.Vector2(this.playerView.x + 32, this.playerView.y - 12),
            new Phaser.Math.Vector2(target.x, target.y - 8),
            event.effect,
            this.reducedMotion
          );
          playDamageEffect(this, target, Math.max(1, Math.round(event.amount / hitCount)), this.reducedMotion);
          if (!this.reducedMotion && event.amount >= 14) this.cameras.main.shake(105, 0.006);
        });
      }
      return;
    }

    if (event.type === 'enemy-defeated') {
      const target = this.enemyViews.get(event.enemyId);
      if (target) playDefeatEffect(this, target, this.reducedMotion);
      return;
    }

    if (event.type === 'player-damaged') {
      const attacker = event.enemyId ? this.enemyViews.get(event.enemyId) : [...this.enemyViews.values()][0];
      if (attacker) {
        this.playEnemyAttack(attacker, event.effect === 'impact' ? 'special' : 'attack');
        playAttackEffect(
          this,
          new Phaser.Math.Vector2(attacker.x - 28, attacker.y - 18),
          new Phaser.Math.Vector2(this.playerView.x, this.playerView.y - 12),
          event.effect,
          this.reducedMotion
        );
      }
      this.playPlayerHitPose();
      playDamageEffect(this, this.playerView, event.amount, this.reducedMotion);
      if (!this.reducedMotion) {
        this.cameras.main.flash(90, 120, 18, 28);
        this.cameras.main.shake(event.amount >= 14 ? 150 : 105, event.amount >= 14 ? 0.01 : 0.006);
      }
      return;
    }

    if (event.type === 'player-defended') {
      if (event.cardId) this.playPlayerCardAction(event.cardId, 'energy');
      playDefenseEffect(this, this.playerView, event.amount, this.reducedMotion);
      return;
    }

    if (event.type === 'player-card-action') {
      this.playPlayerCardAction(event.cardId, event.effect);
      if (event.effect === 'energy') {
        playStatusEffect(this, this.playerView, 'focus', this.reducedMotion);
      }
      return;
    }

    if (event.type === 'status-applied') {
      const target = event.targetId === 'player' ? this.playerView : this.enemyViews.get(event.targetId);
      if (target) playStatusEffect(this, target, event.status, this.reducedMotion);
      return;
    }

    if (event.type === 'boss-entered') {
      const boss = this.enemyViews.get(event.enemyId);
      if (!boss) return;
      this.cameras.main.flash(this.reducedMotion ? 70 : 180, 90, 20, 45);
      if (!this.reducedMotion) {
        const baseScale = boss.scaleX;
        boss.setScale(baseScale * 1.35);
        this.tweens.add({
          targets: boss,
          scaleX: baseScale,
          scaleY: baseScale,
          duration: 360,
          ease: 'Back.easeOut'
        });
      }
    }
  }
}
