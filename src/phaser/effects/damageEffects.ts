import Phaser from 'phaser';

export function playDamageEffect(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.Container,
  amount: number,
  reducedMotion: boolean
) {
  const originX = target.x;
  const label = scene.add.text(target.x, target.y - 78, `-${amount}`, {
    color: '#fff1f2',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '24px',
    fontStyle: 'bold',
    stroke: '#7f1d1d',
    strokeThickness: 5
  }).setOrigin(0.5).setDepth(30);

  scene.tweens.add({
    targets: target,
    x: reducedMotion ? originX : originX + 9,
    alpha: 0.45,
    yoyo: true,
    repeat: reducedMotion ? 0 : 2,
    duration: reducedMotion ? 45 : 55,
    onComplete: () => {
      target.x = originX;
      target.alpha = 1;
    }
  });

  scene.tweens.add({
    targets: label,
    y: label.y - 34,
    alpha: 0,
    duration: reducedMotion ? 280 : 520,
    ease: 'Cubic.easeOut',
    onComplete: () => label.destroy()
  });
}

export function playDefeatEffect(scene: Phaser.Scene, target: Phaser.GameObjects.Container, reducedMotion: boolean) {
  scene.tweens.killTweensOf(target);
  scene.tweens.add({
    targets: target,
    alpha: 0,
    scaleX: reducedMotion ? 0.92 : 0.45,
    scaleY: reducedMotion ? 0.92 : 1.35,
    angle: reducedMotion ? 0 : 8,
    duration: reducedMotion ? 180 : 420,
    ease: 'Cubic.easeIn'
  });
}

