import type { CSSProperties, ReactNode } from 'react';

import type { CardDefinition } from '../types.ts';

const TYPE_LABELS = {
  attack: '攻撃',
  skill: '防御',
  tactic: '戦術',
  status: '状態'
};

const RARITY_LABELS = {
  starter: '初期',
  common: '通常',
  uncommon: '希少',
  rare: 'レア',
  temporary: '一時'
};

const TAG_LABELS: Record<string, string> = {
  'single-target': '単体',
  block: '防御',
  draw: 'ドロー',
  'zero-cost': '0コスト',
  energy: 'エネルギー',
  exhaust: '廃棄',
  'multi-hit': '連撃',
  debuff: '弱体化',
  'damage-over-time': '継続ダメージ',
  'block-scaling': '防御参照',
  'temporary-card': '一時カード',
  'conditional-damage': '条件ダメージ',
  damage: '攻撃',
  'self-debuff': '自分に弱体',
  'conditional-energy': '条件エネルギー',
  heavy: '大技',
  temporary: '一時'
};

function cardGlyph(card: CardDefinition) {
  if (card.type === 'attack') return '槍';
  if (card.type === 'skill') return '盾';
  if (card.type === 'status') return '印';
  return '光';
}

export function CardView({
  card,
  disabled,
  onPlay,
  gridPosition,
  footer,
  footerLabel,
  className = ''
}: {
  card: CardDefinition;
  disabled: boolean;
  onPlay: () => void;
  gridPosition?: { row: number; column: number };
  footer?: ReactNode;
  footerLabel?: string;
  className?: string;
}) {
  const style = gridPosition
    ? { gridRow: gridPosition.row, gridColumn: gridPosition.column } satisfies CSSProperties
    : undefined;

  return (
    <button
      className={`vd-card vd-card--${card.type} ${className}`.trim()}
      type="button"
      disabled={disabled}
      onClick={onPlay}
      style={style}
      title={card.description}
      aria-label={`${card.name}、コスト${card.cost}。${card.description}${footerLabel ? `。${footerLabel}` : ''}`}
    >
      <span className="vd-card-top">
        <span className="vd-cost">{card.cost}</span>
        <span className="vd-card-type">{TYPE_LABELS[card.type]}</span>
      </span>
      <span className="vd-card-art" aria-hidden="true">{cardGlyph(card)}</span>
      <strong className="vd-card-name">{card.name}</strong>
      <span className="vd-card-text">{card.description}</span>
      <span className="vd-card-tags">
        <small>{RARITY_LABELS[card.rarity]}</small>
        {card.tags.slice(0, 3).map((tag) => <small key={tag}>{TAG_LABELS[tag] ?? tag}</small>)}
      </span>
      {footer}
    </button>
  );
}
