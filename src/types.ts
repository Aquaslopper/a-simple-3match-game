import craneIcon from './assets/icons/crane.jpg';
import sakuraIcon from './assets/icons/sakura.jpg';
import phoenixIcon from './assets/icons/phoenix.jpg';
import mapleIcon from './assets/icons/maple.jpg';
import irisIcon from './assets/icons/iris.jpg';
import moonIcon from './assets/icons/moon.jpg';
import deerIcon from './assets/icons/deer.jpg';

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
  description: string;
}

export interface ScorePopup {
  id: string;
  score: number;
  label?: string;
  x: number;
  y: number;
  color?: string;
  timestamp: number;
}

export interface MatchBurstParticle {
  id: string;
  row: number;
  col: number;
  color: string;
  icon: string;
}

export interface SwapAnimation {
  from: Position;
  to: Position;
  status: 'swapping' | 'reverting';
}

export interface GemMeta {
  name: string;
  jpName: string;
  icon: string;
  glow: string;
  accent: string;
  emoji: string;
  frame: string;
  tile: string;
}

export const BOARD_SIZE = 7;

export const GEM_META: Record<GemType, GemMeta> = {
  crane: {
    name: 'Sacred Crane',
    jpName: '鶴',
    icon: craneIcon,
    glow: 'rgba(255, 110, 84, 0.78)',
    accent: '#ff6e54',
    emoji: '🪽',
    frame: 'linear-gradient(135deg, #73302b, #ef4444 48%, #fde68a)',
    tile: 'linear-gradient(180deg, rgba(78,31,35,0.94), rgba(23,14,24,0.98))',
  },
  sakura: {
    name: 'Sakura Blossom',
    jpName: '桜',
    icon: sakuraIcon,
    glow: 'rgba(255, 150, 205, 0.82)',
    accent: '#f472b6',
    emoji: '🌸',
    frame: 'linear-gradient(135deg, #8d3c70, #f472b6 50%, #fce7f3)',
    tile: 'linear-gradient(180deg, rgba(78,25,60,0.94), rgba(24,13,26,0.98))',
  },
  phoenix: {
    name: 'Golden Phoenix',
    jpName: '鳳凰',
    icon: phoenixIcon,
    glow: 'rgba(255, 193, 65, 0.85)',
    accent: '#fbbf24',
    emoji: '🕊️',
    frame: 'linear-gradient(135deg, #7c4a10, #f59e0b 52%, #fef3c7)',
    tile: 'linear-gradient(180deg, rgba(63,35,12,0.94), rgba(24,16,10,0.98))',
  },
  maple: {
    name: 'Crimson Maple',
    jpName: '紅葉',
    icon: mapleIcon,
    glow: 'rgba(255, 78, 50, 0.82)',
    accent: '#ef4444',
    emoji: '🍁',
    frame: 'linear-gradient(135deg, #6f1f1f, #ef4444 50%, #fb923c)',
    tile: 'linear-gradient(180deg, rgba(65,22,19,0.94), rgba(21,11,14,0.98))',
  },
  iris: {
    name: 'Royal Iris',
    jpName: '菖蒲',
    icon: irisIcon,
    glow: 'rgba(168, 118, 255, 0.85)',
    accent: '#a78bfa',
    emoji: '🪻',
    frame: 'linear-gradient(135deg, #4f217f, #8b5cf6 52%, #fde047)',
    tile: 'linear-gradient(180deg, rgba(36,18,71,0.94), rgba(19,12,30,0.98))',
  },
  moon: {
    name: 'Harvest Moon',
    jpName: '満月',
    icon: moonIcon,
    glow: 'rgba(255, 182, 72, 0.85)',
    accent: '#fb923c',
    emoji: '🌕',
    frame: 'linear-gradient(135deg, #7d4218, #fb923c 50%, #fff6d6)',
    tile: 'linear-gradient(180deg, rgba(59,32,17,0.94), rgba(20,13,12,0.98))',
  },
  deer: {
    name: 'Golden Stag',
    jpName: '鹿',
    icon: deerIcon,
    glow: 'rgba(72, 235, 185, 0.82)',
    accent: '#34d399',
    emoji: '🦌',
    frame: 'linear-gradient(135deg, #134e4a, #10b981 50%, #fde68a)',
    tile: 'linear-gradient(180deg, rgba(16,52,46,0.94), rgba(10,18,20,0.98))',
  },
};

export const GEM_TYPES: GemType[] = ['crane', 'sakura', 'phoenix', 'maple', 'iris', 'moon', 'deer'];
