import React from 'react';
import { GEM_META, Gem, GemType } from '../types';

interface GemCellProps {
  gem: Gem | null;
  isSelected: boolean;
  isHint: boolean;
  onClick: () => void;
  cellSize: number;
}

function CraneSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      <circle cx="26" cy="22" r="16" fill="#d43a29" />
      <circle cx="26" cy="22" r="12" fill="#f87171" opacity="0.45" />
      <ellipse cx="49" cy="48" rx="18" ry="10" fill="#f8fafc" transform="rotate(-20 49 48)" />
      <path d="M39 42 Q33 29 29 22" stroke="#f8fafc" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="29" cy="22" r="3" fill="#fff" />
      <path d="M49 42 Q61 37 66 31" stroke="#e5e7eb" strokeWidth="2" fill="none" />
      <path d="M55 53 Q64 57 68 63" stroke="#1f2937" strokeWidth="2" fill="none" />
    </svg>
  );
}

function SakuraSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      {[0, 72, 144, 216, 288].map((angle, i) => (
        <g key={i} transform={`rotate(${angle} 40 40)`}>
          <ellipse cx="40" cy="20" rx="10" ry="18" fill={i % 2 ? '#fbcfe8' : '#f9a8d4'} />
          <ellipse cx="40" cy="22" rx="6" ry="12" fill="#fff" opacity="0.25" />
        </g>
      ))}
      <circle cx="40" cy="40" r="7.5" fill="#ec4899" />
      <circle cx="40" cy="40" r="4.5" fill="#fdf2f8" opacity="0.7" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => (
        <g key={i} transform={`rotate(${a} 40 40)`}>
          <line x1="40" y1="40" x2="40" y2="33" stroke="#fbbf24" strokeWidth="1" opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

function PhoenixSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      <path d="M10 26 Q22 9 40 20 Q22 28 10 26Z" fill="#f59e0b" />
      <path d="M70 26 Q58 9 40 20 Q58 28 70 26Z" fill="#f59e0b" />
      <path d="M14 33 Q25 19 40 27 Q24 35 14 33Z" fill="#fcd34d" opacity="0.65" />
      <path d="M66 33 Q55 19 40 27 Q56 35 66 33Z" fill="#fcd34d" opacity="0.65" />
      <ellipse cx="40" cy="41" rx="12" ry="17" fill="#fbbf24" />
      <circle cx="40" cy="23" r="7" fill="#fde68a" />
      <path d="M40 15 L36 9 L40 12 L44 9 Z" fill="#ef4444" />
      <path d="M34 55 Q28 68 22 73" stroke="#fb923c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M40 57 Q40 70 40 75" stroke="#f59e0b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M46 55 Q52 68 58 73" stroke="#fb923c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function MapleSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      <defs>
        <radialGradient id="mapleCore">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="60%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
      </defs>
      <path d="M40 9 L44 20 L55 13 L49 25 L63 22 L50 34 L64 37 L50 39 L58 49 L44 43 L44 56 L40 45 L36 56 L36 43 L22 49 L30 39 L16 37 L30 34 L17 22 L31 25 L25 13 L36 20 Z" fill="url(#mapleCore)" stroke="#63171b" strokeWidth="1" />
      <path d="M40 45 L40 72" stroke="#7c2d12" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function IrisSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      <ellipse cx="40" cy="18" rx="8" ry="19" fill="#8b5cf6" />
      <ellipse cx="26" cy="42" rx="8" ry="16" fill="#7c3aed" transform="rotate(40 26 42)" />
      <ellipse cx="54" cy="42" rx="8" ry="16" fill="#7c3aed" transform="rotate(-40 54 42)" />
      <ellipse cx="30" cy="52" rx="6" ry="12" fill="#5b21b6" opacity="0.75" transform="rotate(18 30 52)" />
      <ellipse cx="50" cy="52" rx="6" ry="12" fill="#5b21b6" opacity="0.75" transform="rotate(-18 50 52)" />
      <circle cx="40" cy="34" r="6" fill="#ddd6fe" />
      <ellipse cx="40" cy="29" rx="2.2" ry="5" fill="#fbbf24" opacity="0.85" />
      <path d="M40 42 Q38 56 36 68" stroke="#22c55e" strokeWidth="2" fill="none" />
    </svg>
  );
}

function MoonSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      <defs>
        <radialGradient id="moonOrb">
          <stop offset="0%" stopColor="#fff7c2" />
          <stop offset="55%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="35" r="24" fill="url(#moonOrb)" />
      <circle cx="32" cy="29" r="4" fill="rgba(0,0,0,0.07)" />
      <circle cx="48" cy="28" r="3" fill="rgba(0,0,0,0.06)" />
      <circle cx="44" cy="42" r="5" fill="rgba(0,0,0,0.07)" />
      <ellipse cx="24" cy="58" rx="15" ry="5" fill="#a855f7" opacity="0.22" />
      <ellipse cx="54" cy="56" rx="12" ry="4" fill="#c084fc" opacity="0.22" />
    </svg>
  );
}

function DeerSVG() {
  return (
    <svg viewBox="0 0 80 80" className="w-full h-full">
      <path d="M30 22 Q28 13 24 8" stroke="#e2b14d" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      <path d="M50 22 Q52 13 56 8" stroke="#e2b14d" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      <ellipse cx="40" cy="30" rx="12" ry="13" fill="#d6a166" />
      <ellipse cx="40" cy="32" rx="8" ry="8" fill="#f1cfac" opacity="0.65" />
      <ellipse cx="40" cy="54" rx="16" ry="14" fill="#cf8b4c" />
      <circle cx="34" cy="28" r="2.4" fill="#2d1b00" />
      <circle cx="46" cy="28" r="2.4" fill="#2d1b00" />
      <ellipse cx="40" cy="36" rx="3" ry="2" fill="#7c3f18" />
      <rect x="28" y="62" width="4" height="13" rx="2" fill="#93522a" />
      <rect x="34" y="64" width="4" height="11" rx="2" fill="#93522a" />
      <rect x="42" y="64" width="4" height="11" rx="2" fill="#93522a" />
      <rect x="48" y="62" width="4" height="13" rx="2" fill="#93522a" />
    </svg>
  );
}

const GEM_RENDERERS: Record<GemType, () => React.ReactNode> = {
  crane: CraneSVG,
  sakura: SakuraSVG,
  phoenix: PhoenixSVG,
  maple: MapleSVG,
  iris: IrisSVG,
  moon: MoonSVG,
  deer: DeerSVG,
};

export default function GemCell({ gem, isSelected, isHint, onClick, cellSize }: GemCellProps) {
  if (!gem) return <div style={{ width: cellSize, height: cellSize }} />;

  const Renderer = GEM_RENDERERS[gem.type];
  const meta = GEM_META[gem.type];
  const animClass = gem.isMatched
    ? 'gem-matched'
    : gem.isNew
      ? 'gem-new'
      : isSelected
        ? 'gem-selected'
        : isHint
          ? 'gem-hint'
          : '';

  return (
    <button
      className={`neo-gem-cell gem-cell gem-inner-glow ${animClass}`}
      style={{
        width: cellSize,
        height: cellSize,
        background: meta.tile,
        boxShadow: isSelected
          ? `0 0 20px ${meta.glow}, 0 0 42px ${meta.glow}, inset 0 0 18px rgba(255,255,255,0.18)`
          : `0 0 12px ${meta.glow}, inset 0 1px 3px rgba(255,255,255,0.18), inset 0 -2px 4px rgba(0,0,0,0.35)`,
        borderColor: isSelected ? 'rgba(255,247,214,0.72)' : 'rgba(255,239,198,0.2)',
      }}
      onClick={onClick}
      onTouchEnd={(event) => {
        event.preventDefault();
        onClick();
      }}
    >
      <div className="neo-gem-frame" style={{ background: meta.frame }} />
      <div className="neo-gem-core" />
      <div className="neo-gem-art">
        <Renderer />
      </div>
      <div className="neo-gem-shine" />
      {gem.isMatched && <div className="neo-gem-flash" />}
    </button>
  );
}
