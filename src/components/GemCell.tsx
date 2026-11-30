import React from 'react';
import { GEM_META, Gem } from '../types';

interface GemCellProps {
  gem: Gem | null;
  row: number;
  col: number;
  isSelected: boolean;
  isHint: boolean;
  hintDirection?: { dr: number; dc: number } | null;
  swapOffset?: { x: number; y: number; reverting: boolean } | null;
  dragOffset?: { x: number; y: number } | null;
  isInvalidShake?: boolean;
  onClick: () => void;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  cellSize: number;
  boardGap: number;
}

export default function GemCell({
  gem,
  row,
  col,
  isSelected,
  isHint,
  hintDirection,
  swapOffset,
  dragOffset,
  isInvalidShake,
  onClick,
  onPointerDown,
  cellSize,
  boardGap,
}: GemCellProps) {
  if (!gem) {
    return (
      <div
        className="neo-gem-empty"
        style={{ width: cellSize, height: cellSize }}
      />
    );
  }

  const meta = GEM_META[gem.type];
  const step = cellSize + boardGap;
  const fallPixels = gem.isFalling && gem.fallDistance > 0 ? gem.fallDistance * step : 0;
  const fallDuration = Math.min(0.46, 0.18 + gem.fallDistance * 0.052);
  const idleDelay = ((row * 7 + col) % 9) * 0.22;

  const animClasses = [
    'neo-gem-cell',
    'gem-cell',
    'gem-inner-glow',
    gem.isMatched ? 'gem-matched' : '',
    !gem.isMatched && gem.isFalling && fallPixels > 0 ? 'gem-falling' : '',
    !gem.isMatched && !gem.isFalling && gem.isNew ? 'gem-new' : '',
    isSelected ? 'gem-selected' : '',
    isHint ? 'gem-hint' : '',
    isInvalidShake ? 'gem-invalid-shake' : '',
    swapOffset ? 'gem-swapping' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let inlineTransform: string | undefined;
  let zIndex = isSelected ? 12 : 2;

  if (swapOffset) {
    inlineTransform = `translate3d(${swapOffset.x}px, ${swapOffset.y}px, 0) scale(1.06)`;
    zIndex = 20;
  } else if (dragOffset && (dragOffset.x !== 0 || dragOffset.y !== 0)) {
    inlineTransform = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(1.08)`;
    zIndex = 22;
  }

  const hintArrowRotation = hintDirection
    ? hintDirection.dc === 1
      ? '0deg'
      : hintDirection.dc === -1
        ? '180deg'
        : hintDirection.dr === 1
          ? '90deg'
          : '-90deg'
    : null;

  return (
    <button
      type="button"
      className={animClasses}
      style={
        {
          width: cellSize,
          height: cellSize,
          background: meta.tile,
          transform: inlineTransform,
          zIndex,
          '--fall-offset': `-${fallPixels}px`,
          '--fall-duration': `${fallDuration}s`,
          '--gem-glow': meta.glow,
          '--gem-accent': meta.accent,
          '--idle-delay': `${idleDelay}s`,
          boxShadow: isSelected
            ? `0 0 0 2px #fff7d6, 0 0 22px ${meta.glow}, 0 0 42px ${meta.glow}, inset 0 0 18px rgba(255,255,255,0.28)`
            : isHint
              ? `0 0 0 2px ${meta.accent}, 0 0 24px ${meta.glow}, inset 0 0 14px rgba(255,255,255,0.22)`
              : `0 4px 12px rgba(0,0,0,0.48), 0 0 12px ${meta.glow}, inset 0 1px 2px rgba(255,255,255,0.25), inset 0 -2px 4px rgba(0,0,0,0.45)`,
          borderColor: isSelected
            ? 'rgba(255, 248, 214, 0.95)'
            : isHint
              ? meta.accent
              : 'rgba(255, 234, 185, 0.34)',
        } as React.CSSProperties
      }
      onPointerDown={onPointerDown}
      onClick={onClick}
      aria-label={`${meta.name} (${meta.jpName}) at row ${row + 1}, column ${col + 1}`}
    >
      {/* Ornate Metallic Frame */}
      <div className="neo-gem-frame" style={{ background: meta.frame }} />

      {/* Artwork Container with Subtle Idle Float */}
      <div className="neo-gem-art-wrap">
        <img
          src={meta.icon}
          alt={meta.name}
          draggable={false}
          className="neo-gem-img"
        />
        <div
          className="neo-gem-vignette"
          style={{
            boxShadow: `inset 0 0 10px rgba(0,0,0,0.55), inset 0 0 0 1px ${meta.accent}44`,
          }}
        />
      </div>

      {/* Gold Corner Filigree Accents */}
      <span className="neo-gem-corner tl" />
      <span className="neo-gem-corner br" />

      {/* Kanji Spirit Badge on larger tiles */}
      {cellSize >= 50 && (
        <span className="neo-gem-kanji-badge" style={{ borderColor: `${meta.accent}66` }}>
          {meta.jpName}
        </span>
      )}

      {/* Animated Glossy Lacquer Shine */}
      <div className="neo-gem-shine" />

      {/* Selection Orbit Ring */}
      {isSelected && <div className="neo-gem-select-ring" />}

      {/* Hint Directional Arrow */}
      {isHint && hintArrowRotation && (
        <div
          className="neo-gem-hint-arrow"
          style={{ transform: `translate(-50%, -50%) rotate(${hintArrowRotation})` }}
        >
          ➔
        </div>
      )}

      {/* Match Burst Flash & Shockwave */}
      {gem.isMatched && (
        <>
          <div className="neo-gem-flash" />
          <div className="neo-gem-shockwave" style={{ borderColor: meta.accent }} />
        </>
      )}
    </button>
  );
}
