import { useEffect, useRef } from 'react';

import { cardGameAssetUrl } from '../asset-registry.ts';
import type { GameEventBus } from './gameEvents.ts';
import type { BattleVisualSnapshot } from './types/phaserEvents.ts';

export function PhaserBattleView({
  eventBus,
  snapshot,
  onSelectEnemy,
  reducedMotion
}: {
  eventBus: GameEventBus;
  snapshot: BattleVisualSnapshot;
  onSelectEnemy: (enemyId: string) => void;
  reducedMotion: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const initialSnapshotRef = useRef(snapshot);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let game: import('phaser').Game | null = null;
    let resizeObserver: ResizeObserver | null = null;
    const pixelRatio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));

    void import('./createPhaserGame.ts').then(({ createPhaserGame }) => {
      if (disposed || !host) return;
      game = createPhaserGame({
        parent: host,
        eventBus,
        snapshot: initialSnapshotRef.current,
        assetBaseUrl: cardGameAssetUrl(''),
        reducedMotion,
        pixelRatio
      });

      resizeObserver = new ResizeObserver(([entry]) => {
        if (!game || !entry) return;
        const width = Math.max(320, entry.contentRect.width) * pixelRatio;
        const height = Math.max(220, entry.contentRect.height) * pixelRatio;
        game.scale.resize(width, height);
      });
      resizeObserver.observe(host);
    });

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      game?.destroy(true);
      game = null;
    };
  }, [eventBus, reducedMotion]);

  useEffect(() => {
    eventBus.emit({ type: 'battle-state-synced', snapshot });
  }, [eventBus, snapshot]);

  useEffect(() => eventBus.subscribe((event) => {
    if (event.type === 'enemy-selected') onSelectEnemy(event.enemyId);
  }), [eventBus, onSelectEnemy]);

  return (
    <div className="vd-phaser-frame">
      <div className="vd-phaser-canvas" ref={hostRef} />
    </div>
  );
}
