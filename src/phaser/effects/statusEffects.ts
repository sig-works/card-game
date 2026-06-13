import Phaser from 'phaser';

import type { VisualStatus } from '../types/phaserEvents.ts';

const STATUS_COLORS: Record<VisualStatus, number> = {
  weak: 0xfacc15,
  vulnerable: 0xfb923c,
  poison: 0x4ade80,
  bleed: 0xfb7185,
  focus: 0x67e8f9
};

export function playStatusEffect(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.Container,
  status: VisualStatus,
  reducedMotion: boolean
) {
  const color = STATUS_COLORS[status];
  const particleCount = reducedMotion ? 4 : 9;

  for (let index = 0; index < particleCount; index += 1) {
    const angle = (Math.PI * 2 * index) / particleCount;
    const particle = scene.add.circle(target.x, target.y, 3 + (index % 3), color, 0.9).setDepth(26);
    scene.tweens.add({
      targets: particle,
      x: target.x + Math.cos(angle) * (42 + (index % 2) * 18),
      y: target.y + Math.sin(angle) * (42 + (index % 2) * 18),
      alpha: 0,
      scale: 0.2,
      duration: reducedMotion ? 220 : 420,
      ease: 'Cubic.easeOut',
      onComplete: () => particle.destroy()
    });
  }
}

