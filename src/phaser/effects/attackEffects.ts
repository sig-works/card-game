import Phaser from 'phaser';

import type { AttackVisualEffect } from '../types/phaserEvents.ts';

const EFFECT_COLORS: Record<AttackVisualEffect, number> = {
  slash: 0xfca5a5,
  impact: 0xfacc15,
  energy: 0x67e8f9
};

export function playAttackEffect(
  scene: Phaser.Scene,
  from: Phaser.Math.Vector2,
  to: Phaser.Math.Vector2,
  effect: AttackVisualEffect,
  reducedMotion: boolean
) {
  const color = EFFECT_COLORS[effect];
  const trail = scene.add.graphics().setDepth(20);
  const flash = scene.add.graphics().setDepth(23);
  const isImpact = effect === 'impact';
  const isEnergy = effect === 'energy';
  trail.lineStyle(isImpact ? 15 : isEnergy ? 10 : 8, color, 0.96);

  if (effect === 'slash') {
    [-34, -18, 0, 18, 34].forEach((offset, index) => {
      trail.lineStyle(index === 2 ? 10 : 5, index === 2 ? 0xffffff : color, index === 2 ? 0.9 : 0.62);
      trail.beginPath();
      trail.moveTo(to.x - 76, to.y - 55 + offset);
      trail.lineTo(to.x + 64, to.y + 44 + offset);
      trail.strokePath();
    });
  } else {
    [18, 10, 4].forEach((width, index) => {
      trail.lineStyle(width, index === 2 ? 0xffffff : color, index === 0 ? 0.18 : index === 1 ? 0.62 : 0.95);
      trail.beginPath();
      trail.moveTo(from.x, from.y);
      trail.lineTo(to.x, to.y);
      trail.strokePath();
    });
    trail.fillStyle(color, 0.75);
    trail.fillCircle(to.x, to.y, isImpact ? 42 : 26);
  }

  flash.lineStyle(isImpact ? 8 : 5, 0xffffff, 0.9);
  flash.lineBetween(to.x - 42, to.y, to.x + 42, to.y);
  flash.lineBetween(to.x, to.y - 42, to.x, to.y + 42);
  flash.fillStyle(color, isImpact ? 0.42 : 0.3);
  flash.fillCircle(to.x, to.y, isImpact ? 48 : 34);

  const ring = scene.add.circle(to.x, to.y, isImpact ? 24 : 14)
    .setStrokeStyle(isImpact ? 8 : 5, color, 0.92)
    .setDepth(21);
  const outerRing = scene.add.circle(to.x, to.y, isImpact ? 38 : 25)
    .setStrokeStyle(isImpact ? 4 : 3, 0xffffff, 0.34)
    .setDepth(20);

  const particleCount = reducedMotion ? 6 : isImpact ? 28 : 20;
  const particles = Array.from({ length: particleCount }, (_, index) => {
    const angle = (Math.PI * 2 * index) / particleCount;
    const spark = scene.add.circle(to.x, to.y, index % 3 === 0 ? 5 : 2.5, index % 4 === 0 ? 0xffffff : color, 0.94).setDepth(22);
    const distance = (isImpact ? 104 : 72) * Phaser.Math.FloatBetween(0.62, 1.12);
    scene.tweens.add({
      targets: spark,
      x: to.x + Math.cos(angle) * distance,
      y: to.y + Math.sin(angle) * distance,
      alpha: 0,
      scale: 0.2,
      duration: reducedMotion ? 110 : Phaser.Math.Between(260, 420),
      ease: 'Cubic.easeOut',
      onComplete: () => spark.destroy()
    });
    return spark;
  });

  scene.tweens.add({
    targets: trail,
    alpha: 0,
    scale: reducedMotion ? 1 : isImpact ? 1.34 : 1.22,
    duration: reducedMotion ? 100 : 300,
    ease: 'Quad.easeOut',
    onComplete: () => trail.destroy()
  });

  scene.tweens.add({
    targets: flash,
    alpha: 0,
    scale: reducedMotion ? 1 : 1.45,
    duration: reducedMotion ? 90 : 180,
    ease: 'Quad.easeOut',
    onComplete: () => flash.destroy()
  });

  scene.tweens.add({
    targets: ring,
    radius: isImpact ? 82 : 50,
    alpha: 0,
    duration: reducedMotion ? 110 : 330,
    ease: 'Cubic.easeOut',
    onComplete: () => ring.destroy()
  });
  scene.tweens.add({
    targets: outerRing,
    radius: isImpact ? 118 : 70,
    alpha: 0,
    duration: reducedMotion ? 120 : 420,
    ease: 'Cubic.easeOut',
    onComplete: () => outerRing.destroy()
  });

  return particles;
}

export function playSpearThrustEffect(
  scene: Phaser.Scene,
  from: Phaser.Math.Vector2,
  to: Phaser.Math.Vector2,
  reducedMotion: boolean
) {
  const color = 0x67e8f9;
  const direction = to.clone().subtract(from).normalize();
  const perpendicular = new Phaser.Math.Vector2(-direction.y, direction.x);
  const length = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
  const beam = scene.add.graphics().setDepth(24);
  const shock = scene.add.graphics().setDepth(23);

  [20, 12, 6, 2].forEach((width, index) => {
    beam.lineStyle(width, index === 3 ? 0xffffff : color, index === 0 ? 0.12 : index === 1 ? 0.34 : index === 2 ? 0.72 : 1);
    beam.lineBetween(from.x, from.y, to.x, to.y);
  });
  [-18, 18].forEach((offset) => {
    beam.lineStyle(4, 0xe0fbff, 0.38);
    beam.lineBetween(
      from.x + perpendicular.x * offset,
      from.y + perpendicular.y * offset,
      to.x + perpendicular.x * offset * 0.25,
      to.y + perpendicular.y * offset * 0.25
    );
  });
  beam.fillStyle(0xe0fbff, 1);
  beam.fillTriangle(
    to.x + direction.x * 16,
    to.y + direction.y * 16,
    to.x - direction.x * 12 + perpendicular.x * 9,
    to.y - direction.y * 12 + perpendicular.y * 9,
    to.x - direction.x * 12 - perpendicular.x * 9,
    to.y - direction.y * 12 - perpendicular.y * 9
  );
  shock.lineStyle(7, color, 0.72);
  shock.strokeCircle(to.x, to.y, 18);
  shock.lineStyle(3, 0xffffff, 0.62);
  shock.lineBetween(to.x - perpendicular.x * 38, to.y - perpendicular.y * 38, to.x + perpendicular.x * 38, to.y + perpendicular.y * 38);

  const afterimages = Array.from({ length: reducedMotion ? 4 : 14 }, (_, index) => {
    const progress = (index + 1) / (reducedMotion ? 5 : 15);
    const spark = scene.add.circle(
      from.x + direction.x * length * progress + perpendicular.x * ((index % 2 ? 1 : -1) * Phaser.Math.Between(4, 15)),
      from.y + direction.y * length * progress + perpendicular.y * ((index % 2 ? 1 : -1) * Phaser.Math.Between(4, 15)),
      index % 3 === 0 ? 5 : 2.5,
      index % 2 ? 0xffffff : color,
      0.9
    ).setDepth(25);
    scene.tweens.add({
      targets: spark,
      x: spark.x + direction.x * 34,
      y: spark.y + direction.y * 34,
      alpha: 0,
      duration: reducedMotion ? 100 : 230,
      delay: index * 12,
      ease: 'Cubic.easeOut',
      onComplete: () => spark.destroy()
    });
    return spark;
  });

  const impact = scene.add.circle(to.x, to.y, 9)
    .setStrokeStyle(5, color, 1)
    .setDepth(25);
  scene.tweens.add({
    targets: beam,
    alpha: 0,
    scaleX: reducedMotion ? 1 : 1.12,
    duration: reducedMotion ? 100 : 260,
    ease: 'Quad.easeOut',
    onComplete: () => beam.destroy()
  });
  scene.tweens.add({
    targets: shock,
    alpha: 0,
    scale: reducedMotion ? 1 : 1.7,
    duration: reducedMotion ? 100 : 260,
    ease: 'Quad.easeOut',
    onComplete: () => shock.destroy()
  });
  scene.tweens.add({
    targets: impact,
    radius: reducedMotion ? 26 : 52,
    alpha: 0,
    duration: reducedMotion ? 120 : 300,
    ease: 'Cubic.easeOut',
    onComplete: () => impact.destroy()
  });

  return afterimages;
}
