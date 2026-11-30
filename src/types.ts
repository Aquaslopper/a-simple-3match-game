export type GemType = 'crane' | 'sakura' | 'phoenix' | 'maple' | 'iris' | 'moon' | 'deer';

export interface Gem {
  id: string;
  type: GemType;
  row: number;
  col: number;
  isMatched: boolean;
  isNew: boolean;
  isFalling: boolean;
  fallDistance: number;
}

export interface Position {
  row: number;
  col: number;
}

export interface MatchResult {
  positions: Position[];
  type: GemType;
}

export interface Goal {
  type: GemType;
  current: number;
  target: number;
}

export interface Power {
  id: string;
  name: string;
  kanji: string;
  label: string;
  count: number;
  icon: string;
}

export interface ScorePopup {
  id: string;
  score: number;
  x: number;
  y: number;
  timestamp: number;
}

export const BOARD_SIZE = 7;

export const GEM_META: Record<GemType, { glow: string; emoji: string; frame: string; tile: string }> = {
  crane: {
    glow: 'rgba(255,110,84,0.7)',
    emoji: '🪽',
    frame: 'linear-gradient(135deg, #73302b, #f97316 55%, #fde68a)',
    tile: 'linear-gradient(180deg, rgba(78,31,35,0.92), rgba(23,14,24,0.96))',
  },
  sakura: {
    glow: 'rgba(255,163,200,0.75)',
    emoji: '🌸',
    frame: 'linear-gradient(135deg, #8d3c70, #f472b6 50%, #fce7f3)',
    tile: 'linear-gradient(180deg, rgba(78,25,60,0.92), rgba(24,13,26,0.96))',
  },
  phoenix: {
    glow: 'rgba(255,193,77,0.75)',
    emoji: '🕊️',
    frame: 'linear-gradient(135deg, #7c4a10, #f59e0b 52%, #fef3c7)',
    tile: 'linear-gradient(180deg, rgba(63,35,12,0.92), rgba(24,16,10,0.96))',
  },
  maple: {
    glow: 'rgba(255,101,67,0.75)',
    emoji: '🍁',
    frame: 'linear-gradient(135deg, #6f1f1f, #ef4444 50%, #fb923c)',
    tile: 'linear-gradient(180deg, rgba(65,22,19,0.92), rgba(21,11,14,0.96))',
  },
  iris: {
    glow: 'rgba(162,112,255,0.75)',
    emoji: '🪻',
    frame: 'linear-gradient(135deg, #4f217f, #8b5cf6 52%, #c4b5fd)',
    tile: 'linear-gradient(180deg, rgba(36,18,71,0.92), rgba(19,12,30,0.96))',
  },
  moon: {
    glow: 'rgba(255,224,132,0.75)',
    emoji: '🌕',
    frame: 'linear-gradient(135deg, #7d5923, #fbbf24 50%, #fff6d6)',
    tile: 'linear-gradient(180deg, rgba(59,38,17,0.92), rgba(20,15,12,0.96))',
  },
  deer: {
    glow: 'rgba(109,243,220,0.75)',
    emoji: '🦌',
    frame: 'linear-gradient(135deg, #15585a, #2dd4bf 50%, #dcfdf7)',
    tile: 'linear-gradient(180deg, rgba(18,53,58,0.92), rgba(10,17,22,0.96))',
  },
};

export const GEM_TYPES: GemType[] = ['crane', 'sakura', 'phoenix', 'maple', 'iris', 'moon', 'deer'];
