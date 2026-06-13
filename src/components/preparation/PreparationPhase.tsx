import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  Coins,
  Gift,
  HeartPulse,
  RotateCcw,
  Shield,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';

import { getScaledEnemyStats } from '../../core/battle.ts';
import {
  canChallengeBoss,
  canUseRest,
  canVisitShop,
  NORMAL_ENEMY_IDS,
  NORMAL_REWARD_GOLD,
  SHOP_CARD_PRICE
} from '../../core/run.ts';
import { getCard } from '../../data/cards.ts';
import { getEnemy } from '../../data/enemies.ts';
import type { CardGameSave } from '../../save/storage.ts';
import type { NormalEnemyId, PreparationNodeId, RunEnemyId } from '../../types.ts';

const NODE_LABELS: Record<PreparationNodeId, string> = {
  imp: '小悪魔',
  'demon-sorceress': '魔術師',
  'demon-warrior': '魔戦士',
  'dragon-demon-boss': '竜魔王',
  rest: '休憩',
  shop: 'ショップ'
};

function ModalFrame({
  children,
  label,
  onClose
}: {
  children: ReactNode;
  label: string;
  onClose?: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
    focusable[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && onClose) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    dialog.addEventListener('keydown', handleKeyDown);
    return () => dialog.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="vd-overlay" role="presentation">
      <div className="vd-modal" role="dialog" aria-modal="true" aria-label={label} ref={dialogRef}>
        {children}
      </div>
    </div>
  );
}

function BossUnlockProgress({ run }: { run: CardGameSave }) {
  return (
    <div className="vd-boss-progress" aria-label="ボス封印の解除状況">
      {NORMAL_ENEMY_IDS.map((enemyId) => {
        const cleared = run.clearedEnemyIds.includes(enemyId);
        return (
          <span className={cleared ? 'is-cleared' : ''} key={enemyId}>
            {NODE_LABELS[enemyId]} {cleared ? '討伐済み' : '未討伐'}
          </span>
        );
      })}
    </div>
  );
}

function PreparationNode({
  id,
  selected,
  disabled,
  status,
  level,
  onSelect
}: {
  id: PreparationNodeId;
  selected: boolean;
  disabled?: boolean;
  status: string;
  level?: number;
  onSelect: (id: PreparationNodeId) => void;
}) {
  const kind = id === 'rest' || id === 'shop' ? id : id === 'dragon-demon-boss' ? 'boss' : 'enemy';
  return (
    <button
      className={`vd-prep-node vd-prep-node--${kind} vd-prep-node--${id} ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}`}
      type="button"
      aria-label={`${NODE_LABELS[id]}。${level ? `レベル${level}。` : ''}${status}`}
      aria-pressed={selected}
      onClick={() => onSelect(id)}
    >
      <span className="vd-prep-node__sigil" aria-hidden="true">
        {kind === 'enemy' || kind === 'boss' ? <Skull /> : kind === 'rest' ? <HeartPulse /> : <ShoppingBag />}
      </span>
      <strong>{NODE_LABELS[id]}</strong>
      {level && <small>Lv.{level}</small>}
      <span className="vd-prep-node__status">{status}</span>
    </button>
  );
}

function EnemyDetails({
  run,
  enemyId,
  onStartBattle
}: {
  run: CardGameSave;
  enemyId: RunEnemyId;
  onStartBattle: (enemyId: RunEnemyId) => void;
}) {
  const boss = enemyId === 'dragon-demon-boss';
  const unlocked = !boss || canChallengeBoss(run);
  const cleared = !boss && run.clearedEnemyIds.includes(enemyId as NormalEnemyId);
  const level = boss ? 1 : run.enemyLevels[enemyId as NormalEnemyId];
  const enemy = getEnemy(enemyId);
  const stats = getScaledEnemyStats(enemy, level);
  const hpPercent = (level - 1) * 15;

  return (
    <>
      <span className="vd-kicker">{boss ? '最終決戦' : cleared ? '再戦可能' : '討伐対象'}</span>
      <h2>{enemy.name}</h2>
      <p>{enemy.description}</p>
      <div className="vd-prep-detail-badges">
        <span>レベル {level}</span>
        <span>{boss ? (unlocked ? '出撃可能' : '封印中') : cleared ? '討伐済み' : '未討伐'}</span>
      </div>
      {boss ? (
        <>
          <BossUnlockProgress run={run} />
          <p className="vd-muted">小悪魔、魔術師、魔戦士を討伐すると封印が解除されます。</p>
        </>
      ) : (
        <dl className="vd-prep-stats">
          <div><dt>最大HP</dt><dd>{stats.maxHp} <small>{hpPercent > 0 ? `基礎値から +${hpPercent}%` : '補正なし'}</small></dd></div>
          <div><dt>攻撃力</dt><dd>{stats.attackBonus > 0 ? `基礎値から +${stats.attackBonus}` : '補正なし'}</dd></div>
          <div><dt>討伐報酬</dt><dd>カード1枚 / {NORMAL_REWARD_GOLD}ゴールド</dd></div>
        </dl>
      )}
      <button className="vd-primary-button vd-prep-action" type="button" disabled={!unlocked} onClick={() => onStartBattle(enemyId)}>
        <Swords aria-hidden="true" />
        {unlocked ? '出撃する' : '封印されています'}
      </button>
    </>
  );
}

function PreparationDetails({
  run,
  selected,
  onStartBattle,
  onOpenRest,
  onOpenShop
}: {
  run: CardGameSave;
  selected: PreparationNodeId;
  onStartBattle: (enemyId: RunEnemyId) => void;
  onOpenRest: () => void;
  onOpenShop: () => void;
}) {
  if (selected !== 'rest' && selected !== 'shop') {
    return <EnemyDetails run={run} enemyId={selected} onStartBattle={onStartBattle} />;
  }

  if (selected === 'rest') {
    const available = canUseRest(run);
    return (
      <>
        <span className="vd-kicker">回復施設</span>
        <h2>休憩</h2>
        <p>体力を最大まで回復します。利用できるのは、この探索中に1回だけです。</p>
        <dl className="vd-prep-stats">
          <div><dt>現在HP</dt><dd>{run.playerHp} / {run.playerMaxHp}</dd></div>
          <div><dt>利用状況</dt><dd>{run.restUsed ? '利用済み' : '残り1回'}</dd></div>
        </dl>
        <button className="vd-primary-button vd-prep-action" type="button" disabled={!available} onClick={onOpenRest}>
          <HeartPulse aria-hidden="true" />
          {run.restUsed ? '利用済み' : run.playerHp >= run.playerMaxHp ? 'HPは最大です' : '休憩する'}
        </button>
      </>
    );
  }

  const available = canVisitShop(run);
  return (
    <>
      <span className="vd-kicker">カード商店</span>
      <h2>ショップ</h2>
      <p>カードを3枚販売しています。ショップを閉じると、次の戦闘に勝利するまで利用できません。</p>
      <dl className="vd-prep-stats">
        <div><dt>所持ゴールド</dt><dd>{run.gold}</dd></div>
        <div><dt>営業状況</dt><dd>{available ? '利用可能' : '閉店'}</dd></div>
      </dl>
      <button className="vd-primary-button vd-prep-action" type="button" disabled={!available} onClick={onOpenShop}>
        <ShoppingBag aria-hidden="true" />
        {available ? 'ショップを開く' : '閉店'}
      </button>
    </>
  );
}

function ShopDialog({
  run,
  onBuyCard,
  onClose
}: {
  run: CardGameSave;
  onBuyCard: (cardId: string) => void;
  onClose: () => void;
}) {
  return (
    <ModalFrame label="ショップ" onClose={onClose}>
      <span className="vd-kicker">カード取引</span>
      <h2>ショップ</h2>
      <p className="vd-modal-balance"><Coins aria-hidden="true" /> 所持ゴールド {run.gold}</p>
      <div className="vd-prep-shop-grid">
        {run.shopInventory.cardIds.map((cardId) => {
          const card = getCard(cardId);
          const bought = run.shopInventory.boughtCardIds.includes(cardId);
          return (
            <button
              className="vd-prep-shop-card"
              type="button"
              disabled={bought || run.gold < SHOP_CARD_PRICE}
              onClick={() => onBuyCard(cardId)}
              key={cardId}
            >
              <span>{card.cost}</span>
              <strong>{card.name}</strong>
              <small>{card.description}</small>
              <b>{bought ? '売り切れ' : `${SHOP_CARD_PRICE}ゴールド`}</b>
            </button>
          );
        })}
      </div>
      <button className="vd-secondary-button" type="button" onClick={onClose}>ショップを閉じる</button>
    </ModalFrame>
  );
}

export function PreparationPhase({
  run,
  soundEnabled,
  motionReduced,
  onToggleSound,
  onToggleMotion,
  onReset,
  onStartBattle,
  onOpenRest,
  onConfirmRest,
  onCancelRest,
  onOpenShop,
  onBuyCard,
  onCloseShop
}: {
  run: CardGameSave;
  soundEnabled: boolean;
  motionReduced: boolean;
  onToggleSound: () => void;
  onToggleMotion: () => void;
  onReset: () => void;
  onStartBattle: (enemyId: RunEnemyId) => void;
  onOpenRest: () => void;
  onConfirmRest: () => void;
  onCancelRest: () => void;
  onOpenShop: () => void;
  onBuyCard: (cardId: string) => void;
  onCloseShop: () => void;
}) {
  const [selected, setSelected] = useState<PreparationNodeId>('imp');
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [mobileLayout, setMobileLayout] = useState(false);
  const detailsRef = useRef<HTMLElement>(null);
  const detailsTriggerRef = useRef<HTMLElement | null>(null);
  const bossUnlocked = canChallengeBoss(run);
  const shopAvailable = canVisitShop(run);
  const sealPaths = useMemo(() => NORMAL_ENEMY_IDS.map((enemyId) => run.clearedEnemyIds.includes(enemyId)), [run.clearedEnemyIds]);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 899px)');
    const syncLayout = () => {
      setMobileLayout(media.matches);
      if (!media.matches) setMobileDetailsOpen(false);
    };
    syncLayout();
    media.addEventListener('change', syncLayout);
    return () => media.removeEventListener('change', syncLayout);
  }, []);

  useEffect(() => {
    if (!mobileLayout || !mobileDetailsOpen) return;
    const details = detailsRef.current;
    if (!details) return;
    const focusable = Array.from(details.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
    focusable[0]?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMobileDetails();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    details.addEventListener('keydown', handleKeyDown);
    return () => details.removeEventListener('keydown', handleKeyDown);
  }, [mobileDetailsOpen, mobileLayout]);

  function selectNode(id: PreparationNodeId) {
    setSelected(id);
    if (!mobileLayout) return;
    detailsTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setMobileDetailsOpen(true);
  }

  function closeMobileDetails() {
    setMobileDetailsOpen(false);
    window.requestAnimationFrame(() => detailsTriggerRef.current?.focus());
  }

  function openRestFromDetails() {
    setMobileDetailsOpen(false);
    onOpenRest();
  }

  function openShopFromDetails() {
    setMobileDetailsOpen(false);
    onOpenShop();
  }

  return (
    <div className={`vd-preparation ${motionReduced ? 'vd-preparation--reduced' : ''}`}>
      <header className="vd-prep-header">
        <div>
          <span className="vd-kicker">CARD GAME / 作戦拠点</span>
          <h1>出撃準備</h1>
        </div>
        <div className="vd-prep-hud" aria-label="ラン情報">
          <span><HeartPulse aria-hidden="true" /> HP <strong>{run.playerHp}/{run.playerMaxHp}</strong></span>
          <span><Coins aria-hidden="true" /> ゴールド <strong>{run.gold}</strong></span>
          <span><Gift aria-hidden="true" /> デッキ <strong>{run.deck.length}</strong></span>
          <span><Shield aria-hidden="true" /> 休憩 <strong>{run.restUsed ? '0/1' : '1/1'}</strong></span>
        </div>
        <div className="vd-run-controls">
          <button className="vd-icon-button" type="button" onClick={onToggleMotion} aria-label={motionReduced ? '通常演出にする' : '演出を減らす'}><Activity /></button>
          <button className="vd-icon-button" type="button" onClick={onToggleSound} aria-label={soundEnabled ? '効果音をオフ' : '効果音をオン'}>
            {soundEnabled ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="vd-icon-button" type="button" onClick={onReset} aria-label="ランを終了"><RotateCcw /></button>
        </div>
      </header>

      <div className="vd-prep-layout">
        <section className="vd-preparation-map" aria-label="拠点マップ">
          <div className="vd-map-runes" aria-hidden="true" />
          <svg className="vd-prep-paths" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M50 55 L18 36 M50 55 L50 33 M50 55 L82 36 M50 55 L26 80 M50 55 L74 80" />
            <path className={sealPaths[0] ? 'is-lit' : ''} d="M18 36 L50 12" />
            <path className={sealPaths[1] ? 'is-lit' : ''} d="M50 33 L50 12" />
            <path className={sealPaths[2] ? 'is-lit' : ''} d="M82 36 L50 12" />
          </svg>
          <PreparationNode id="dragon-demon-boss" selected={selected === 'dragon-demon-boss'} disabled={!bossUnlocked} status={bossUnlocked ? '封印解除' : '封印中'} level={1} onSelect={selectNode} />
          <PreparationNode id="imp" selected={selected === 'imp'} status={run.clearedEnemyIds.includes('imp') ? '討伐済み' : '未討伐'} level={run.enemyLevels.imp} onSelect={selectNode} />
          <PreparationNode id="demon-sorceress" selected={selected === 'demon-sorceress'} status={run.clearedEnemyIds.includes('demon-sorceress') ? '討伐済み' : '未討伐'} level={run.enemyLevels['demon-sorceress']} onSelect={selectNode} />
          <PreparationNode id="demon-warrior" selected={selected === 'demon-warrior'} status={run.clearedEnemyIds.includes('demon-warrior') ? '討伐済み' : '未討伐'} level={run.enemyLevels['demon-warrior']} onSelect={selectNode} />
          <PreparationNode id="rest" selected={selected === 'rest'} disabled={run.restUsed} status={run.restUsed ? '利用済み' : '残り1回'} onSelect={selectNode} />
          <PreparationNode id="shop" selected={selected === 'shop'} disabled={!shopAvailable} status={shopAvailable ? '利用可能' : '閉店'} onSelect={selectNode} />
          <div className="vd-prep-hub" aria-label="中央拠点">
            <Sparkles aria-hidden="true" />
            <strong>中央拠点</strong>
            <small>探索 {run.preparationCycle}</small>
          </div>
        </section>

        {mobileDetailsOpen && <button className="vd-prep-details-backdrop" type="button" aria-label="詳細を閉じる" onClick={closeMobileDetails} />}
        <aside
          className={`vd-prep-details ${mobileDetailsOpen ? 'is-open' : ''}`}
          aria-live="polite"
          aria-label="選択地点の詳細"
          aria-modal={mobileLayout && mobileDetailsOpen ? 'true' : undefined}
          role={mobileLayout && mobileDetailsOpen ? 'dialog' : undefined}
          ref={detailsRef}
        >
          <button className="vd-prep-details-close" type="button" aria-label="詳細を閉じる" onClick={closeMobileDetails}>
            <X aria-hidden="true" />
          </button>
          <PreparationDetails
            run={run}
            selected={selected}
            onStartBattle={onStartBattle}
            onOpenRest={openRestFromDetails}
            onOpenShop={openShopFromDetails}
          />
        </aside>
      </div>

      <p className="vd-prep-hint">小悪魔、魔術師、魔戦士を討伐すると、竜魔王の封印が解除されます。</p>

      {run.overlay === 'rest' && (
        <ModalFrame label="休憩の確認" onClose={onCancelRest}>
          <span className="vd-kicker">一度きりの回復</span>
          <h2>休憩しますか？</h2>
          <p>体力を最大まで回復します。休憩は、この探索中に二度と利用できません。</p>
          <dl className="vd-prep-stats">
            <div><dt>現在HP</dt><dd>{run.playerHp} / {run.playerMaxHp}</dd></div>
            <div><dt>回復後HP</dt><dd>{run.playerMaxHp} / {run.playerMaxHp}</dd></div>
          </dl>
          <div className="vd-modal-actions">
            <button className="vd-primary-button" type="button" onClick={onConfirmRest}>休憩する</button>
            <button className="vd-secondary-button" type="button" onClick={onCancelRest}>キャンセル</button>
          </div>
        </ModalFrame>
      )}
      {run.overlay === 'shop' && <ShopDialog run={run} onBuyCard={onBuyCard} onClose={onCloseShop} />}
    </div>
  );
}
