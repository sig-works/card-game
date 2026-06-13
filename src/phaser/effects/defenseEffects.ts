import Phaser from 'phaser';

export function playDefenseEffect(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.Container,
  amount: number,
  reducedMotion: boolean
) {
  const shield = scene.add.graphics().setDepth(24);
  shield.lineStyle(5, 0x93c5fd, 0.92);
  shield.fillStyle(0x2563eb, 0.12);
  shield.fillCircle(target.x, target.y, 64);
  shield.strokeCircle(target.x, target.y, 64);

  const label = scene.add.text(target.x, target.y - 78, `+${amount}`, {
    color: '#dbeafe',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '20px',
    fontStyle: 'bold',
    stroke: '#1e3a8a',
    strokeThickness: 4
  }).setOrigin(0.5).setDepth(25);

  scene.tweens.add({
    targets: [shield, label],
    alpha: 0,
    scale: reducedMotion ? 1 : 1.25,
    duration: reducedMotion ? 220 : 440,
    ease: 'Quad.easeOut',
    onComplete: () => {
      shield.destroy();
      label.destroy();
    }
  });
}

