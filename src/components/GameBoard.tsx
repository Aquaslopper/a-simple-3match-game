import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyGravity,
  calculateScore,
  clearMotionFlags,
  countUniqueMatchedByType,
  createBoard,
  findHint,
  findMatches,
  getComboText,
  hasValidMoves,
  isAdjacent,
  removeMatches,
  shuffleBoard,
  swapGems,
} from '../gameLogic';
import {
  BOARD_SIZE,
  GEM_META,
  GEM_TYPES,
  Gem,
  GemType,
  Goal,
  MatchBurstParticle,
  Position,
  Power,
  ScorePopup,
  SwapAnimation,
} from '../types';
import { sound } from '../utils/sound';
import GemCell from './GemCell';

const INITIAL_GOALS: Goal[] = [
  { type: 'crane', current: 0, target: 6 },
  { type: 'sakura', current: 0, target: 12 },
  { type: 'maple', current: 0, target: 9 },
  { type: 'deer', current: 0, target: 6 },
];

const INITIAL_POWERS: Power[] = [
  { id: 'heal', name: 'Heal', kanji: '癒', label: 'HEAL', count: 3, icon: 'lotus', description: '+5 Moves' },
  { id: 'shuffle', name: 'Shuffle', kanji: '時', label: 'SHUFFLE', count: 3, icon: 'spiral', description: 'Rearrange Field' },
  { id: 'clear', name: 'Clear', kanji: '結', label: 'CLEAR', count: 2, icon: 'gate', description: 'Slash Full Row' },
  { id: 'hint', name: 'Hint', kanji: '月', label: 'HINT', count: 3, icon: 'star', description: 'Reveal Move' },
  { id: 'wild', name: 'Wild', kanji: '鳳', label: 'WILD', count: 2, icon: 'wing', description: 'Phoenix Blessing' },
];

const CALL_OUT_LINES = ['+1,200', '+2,400', '+3,600'];

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function buildGoalsForLevel(lvl: number): Goal[] {
  // Cycle through all 7 icons across levels so every icon is featured
  const offset = (lvl - 1) % GEM_TYPES.length;
  const scale = 1 + Math.min(1.5, (lvl - 1) * 0.12);
  const picked: GemType[] = [
    GEM_TYPES[offset % GEM_TYPES.length],
    GEM_TYPES[(offset + 1) % GEM_TYPES.length],
    GEM_TYPES[(offset + 2) % GEM_TYPES.length],
    GEM_TYPES[(offset + 4) % GEM_TYPES.length],
  ];
  const baseTargets = [6, 9, 9, 6];
  return picked.map((type, idx) => ({
    type,
    current: 0,
    target: Math.round(baseTargets[idx] * scale),
  }));
}

export default function GameBoard() {
  const [board, setBoard] = useState<(Gem | null)[][]>(() => createBoard(true));
  const [score, setScore] = useState(124800);
  const [bestScore, setBestScore] = useState(() => {
    try {
      const saved = localStorage.getItem('hanafuda-best');
      return saved ? Number(saved) : 289600;
    } catch {
      return 289600;
    }
  });
  const [combo, setCombo] = useState(1);
  const [level, setLevel] = useState(1);
  const [selectedGem, setSelectedGem] = useState<Position | null>(null);
  const [hintPositions, setHintPositions] = useState<Position[]>([]);
  const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
  const [pulsingGoals, setPulsingGoals] = useState<GemType[]>([]);
  const [powers, setPowers] = useState<Power[]>(INITIAL_POWERS);
  const [scorePopups, setScorePopups] = useState<ScorePopup[]>([]);
  const [burstParticles, setBurstParticles] = useState<MatchBurstParticle[]>([]);
  const [comboText, setComboText] = useState('SPIRITS ALIGN');
  const [comboBursts, setComboBursts] = useState<string[]>([]);
  const [movesLeft, setMovesLeft] = useState(20);
  const [isAnimating, setIsAnimating] = useState(false);
  const [swapAnimation, setSwapAnimation] = useState<SwapAnimation | null>(null);
  const [invalidShakePositions, setInvalidShakePositions] = useState<Position[]>([]);
  const [dragState, setDragState] = useState<{ row: number; col: number; x: number; y: number } | null>(null);
  const [slashedRow, setSlashedRow] = useState<number | null>(null);
  const [stageCleared, setStageCleared] = useState(false);
  const [outOfMoves, setOutOfMoves] = useState(false);
  const [isMuted, setIsMuted] = useState(() => sound.muted);
  const [showIconGuide, setShowIconGuide] = useState(false);
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });

  const boardRef = useRef<HTMLDivElement>(null);
  const boardStateRef = useRef(board);
  const animatingRef = useRef(isAnimating);
  const goalsRef = useRef(goals);
  const movesLeftRef = useRef(movesLeft);
  const dragInfoRef = useRef<{
    row: number;
    col: number;
    startX: number;
    startY: number;
    swapped: boolean;
  } | null>(null);

  useEffect(() => {
    boardStateRef.current = board;
  }, [board]);

  useEffect(() => {
    animatingRef.current = isAnimating;
  }, [isAnimating]);

  useEffect(() => {
    goalsRef.current = goals;
  }, [goals]);

  useEffect(() => {
    movesLeftRef.current = movesLeft;
  }, [movesLeft]);

  // Clear initial entrance animation flags after mount
  useEffect(() => {
    const t = setTimeout(() => {
      setBoard((prev) => clearMotionFlags(prev));
    }, 520);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      try {
        localStorage.setItem('hanafuda-best', String(score));
      } catch {
        // ignore storage errors
      }
    }
  }, [score, bestScore]);

  const isMobile = viewport.width < 900;
  const boardGap = isMobile ? 4 : 6;
  const boardPad = isMobile ? 10 : 16;
  const sideAllowance = isMobile ? 128 : 0;

  const cellSize = useMemo(() => {
    const maxBoardWidth = isMobile ? viewport.width - sideAllowance : Math.min(690, viewport.width * 0.37);
    const maxBoardHeight = isMobile ? viewport.height * 0.48 : viewport.height * 0.56;
    const availableWidth = maxBoardWidth - boardPad * 2 - boardGap * (BOARD_SIZE - 1);
    const availableHeight = maxBoardHeight - boardPad * 2 - boardGap * (BOARD_SIZE - 1);
    return Math.max(36, Math.min(76, Math.floor(Math.min(availableWidth / BOARD_SIZE, availableHeight / BOARD_SIZE))));
  }, [boardGap, boardPad, isMobile, sideAllowance, viewport.height, viewport.width]);

  const boardPixels = BOARD_SIZE * cellSize + boardGap * (BOARD_SIZE - 1);
  const mobileRailWidth = 58;
  const mobileCalloutWidth = 78;

  const comboMeter = Math.min(100, (combo / 10) * 100);

  const spawnPopupAtPositions = useCallback((positions: Position[], scoreVal: number, label?: string, color?: string) => {
    let avgRow = 3;
    let avgCol = 3;
    if (positions.length > 0) {
      avgRow = positions.reduce((sum, p) => sum + p.row, 0) / positions.length;
      avgCol = positions.reduce((sum, p) => sum + p.col, 0) / positions.length;
    }

    let xPct = 50 + (avgCol - 3) * 4.5;
    let yPct = 48 + (avgRow - 3) * 4.5;

    if (boardRef.current) {
      const rect = boardRef.current.getBoundingClientRect();
      const pxX = rect.left + boardPad + (avgCol + 0.5) * (cellSize + boardGap);
      const pxY = rect.top + boardPad + (avgRow + 0.5) * (cellSize + boardGap);
      xPct = Math.max(15, Math.min(85, (pxX / window.innerWidth) * 100));
      yPct = Math.max(15, Math.min(85, (pxY / window.innerHeight) * 100));
    }

    const popupId = `popup-${Date.now()}-${Math.random()}`;
    setScorePopups((prev) => [
      ...prev,
      { id: popupId, score: scoreVal, label, x: xPct, y: yPct, color, timestamp: Date.now() },
    ]);

    setTimeout(() => {
      setScorePopups((prev) => prev.filter((item) => item.id !== popupId));
    }, 1050);
  }, [boardGap, boardPad, cellSize]);

  const processMatches = useCallback(async (currentBoard: (Gem | null)[][], chainStart = 0) => {
    let working = currentBoard;
    let chain = chainStart;

    while (true) {
      const matches = findMatches(working);
      if (!matches.length) break;

      chain += 1;
      sound.playMatch(chain);

      const scoreDelta = calculateScore(matches, chain);
      const burstLabel = `${scoreDelta.toLocaleString()}`;
      const maxMatchLen = Math.max(...matches.map((m) => m.positions.length));

      setCombo(chain);
      const text =
        maxMatchLen >= 5
          ? 'FIVE HARMONY!'
          : maxMatchLen === 4
            ? 'FOUR SPIRITS!'
            : getComboText(chain);
      setComboText(text);
      setComboBursts((prev) => [...prev.slice(-2), burstLabel]);
      setScore((prev) => prev + scoreDelta);

      // Bonus +1 move for 5-in-a-row match
      if (maxMatchLen >= 5) {
        setMovesLeft((prev) => prev + 1);
      }

      // Spawn localized score popup over the matched tiles
      const allPositions = matches.flatMap((m) => m.positions);
      const primaryMeta = GEM_META[matches[0].type];
      spawnPopupAtPositions(
        allPositions,
        scoreDelta,
        chain > 1 ? `×${chain} CHAIN` : maxMatchLen >= 4 ? `${maxMatchLen}-MATCH!` : undefined,
        primaryMeta.accent,
      );

      // Spawn burst particles on matched cells
      const particles: MatchBurstParticle[] = [];
      const seenKeys = new Set<string>();
      for (const m of matches) {
        for (const p of m.positions) {
          const k = `${p.row},${p.col}`;
          if (!seenKeys.has(k)) {
            seenKeys.add(k);
            particles.push({
              id: `bp-${Date.now()}-${k}-${Math.random()}`,
              row: p.row,
              col: p.col,
              color: GEM_META[m.type].accent,
              icon: GEM_META[m.type].icon,
            });
          }
        }
      }
      setBurstParticles(particles);

      // Update goals accurately without double-counting L/T intersections
      const uniqueCounts = countUniqueMatchedByType(matches);
      const matchedGoalTypes: GemType[] = [];
      setGoals((prev) => {
        return prev.map((goal) => {
          const add = uniqueCounts.get(goal.type) || 0;
          if (add > 0) {
            matchedGoalTypes.push(goal.type);
            return {
              ...goal,
              current: Math.min(goal.target, goal.current + add),
            };
          }
          return goal;
        });
      });

      if (matchedGoalTypes.length > 0) {
        setPulsingGoals(matchedGoalTypes);
        setTimeout(() => setPulsingGoals([]), 550);
      }

      // 1. Mark matched cells for burst animation
      const marked = working.map((row) =>
        row.map((gem) => {
          if (!gem) return null;
          const hit = seenKeys.has(`${gem.row},${gem.col}`);
          return hit ? { ...gem, isMatched: true, isFalling: false, isNew: false } : gem;
        }),
      );

      setBoard(marked);
      await delay(300);
      setBurstParticles([]);

      // 2. Remove matched gems and immediately apply gravity so tiles slide down smoothly
      const afterRemove = removeMatches(working, matches);
      const gravity = applyGravity(afterRemove);
      working = gravity.board;
      setBoard(working);

      // Wait for gravity fall animation to complete
      await delay(380);

      // Clear motion flags so stationary tiles don't re-animate on click
      working = clearMotionFlags(working);
      setBoard(working);
      await delay(40);
    }

    if (!hasValidMoves(working)) {
      setComboText('SHUFFLING SPIRITS');
      working = shuffleBoard(working);
      setBoard(working);
      await delay(420);
      working = clearMotionFlags(working);
      setBoard(working);
    }

    setTimeout(() => setComboBursts([]), 1200);
    return working;
  }, [spawnPopupAtPositions]);

  const performSwap = useCallback(async (from: Position, to: Position) => {
    if (animatingRef.current) return;
    if (movesLeftRef.current <= 0) {
      setOutOfMoves(true);
      return;
    }

    const current = boardStateRef.current;
    const gemA = current[from.row]?.[from.col];
    const gemB = current[to.row]?.[to.col];
    if (!gemA || !gemB) return;

    setIsAnimating(true);
    setSelectedGem(null);
    setHintPositions([]);
    setDragState(null);

    // Step 1: Animate the two tiles sliding across to each other's positions
    sound.playSwap();
    setSwapAnimation({ from, to, status: 'swapping' });
    await delay(210);

    const swapped = swapGems(current, from, to);
    const matches = findMatches(swapped);

    if (!matches.length) {
      // Invalid move: smoothly slide back and shake
      sound.playInvalid();
      setSwapAnimation({ from, to, status: 'reverting' });
      setInvalidShakePositions([from, to]);
      await delay(230);
      setSwapAnimation(null);
      setTimeout(() => setInvalidShakePositions([]), 260);
      setIsAnimating(false);
      return;
    }

    // Valid move: commit the swapped board and resolve matches & cascades
    setSwapAnimation(null);
    setBoard(swapped);
    setMovesLeft((prev) => Math.max(0, prev - 1));
    await delay(40);
    await processMatches(swapped, 0);
    setIsAnimating(false);
  }, [processMatches]);

  const handleGemClick = useCallback((row: number, col: number) => {
    if (isAnimating) return;
    const next = { row, col };

    if (!selectedGem) {
      sound.playSelect();
      setSelectedGem(next);
      return;
    }

    if (selectedGem.row === row && selectedGem.col === col) {
      setSelectedGem(null);
      return;
    }

    if (!isAdjacent(selectedGem, next)) {
      sound.playSelect();
      setSelectedGem(next);
      return;
    }

    void performSwap(selectedGem, next);
  }, [isAnimating, performSwap, selectedGem]);

  // Unified Pointer (Mouse + Touch) Drag-to-Swap
  const handleGemPointerDown = useCallback(
    (row: number, col: number, e: React.PointerEvent<HTMLButtonElement>) => {
      if (isAnimating) return;
      dragInfoRef.current = {
        row,
        col,
        startX: e.clientX,
        startY: e.clientY,
        swapped: false,
      };
    },
    [isAnimating],
  );

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const info = dragInfoRef.current;
      if (!info || info.swapped || animatingRef.current) return;

      const dx = e.clientX - info.startX;
      const dy = e.clientY - info.startY;
      const threshold = Math.max(18, cellSize * 0.34);
      const maxClamp = cellSize * 0.45;

      // Update live drag offset so the tile physically moves under finger/cursor
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        const clampedX = Math.max(-maxClamp, Math.min(maxClamp, dx));
        const clampedY = Math.max(-maxClamp, Math.min(maxClamp, dy));
        setDragState({
          row: info.row,
          col: info.col,
          x: Math.abs(dx) >= Math.abs(dy) ? clampedX : clampedX * 0.25,
          y: Math.abs(dy) > Math.abs(dx) ? clampedY : clampedY * 0.25,
        });
      }

      if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
        let targetRow = info.row;
        let targetCol = info.col;
        if (Math.abs(dx) >= Math.abs(dy)) {
          targetCol += dx > 0 ? 1 : -1;
        } else {
          targetRow += dy > 0 ? 1 : -1;
        }

        info.swapped = true;
        setDragState(null);

        if (
          targetRow >= 0 &&
          targetRow < BOARD_SIZE &&
          targetCol >= 0 &&
          targetCol < BOARD_SIZE
        ) {
          void performSwap({ row: info.row, col: info.col }, { row: targetRow, col: targetCol });
        }
      }
    };

    const handlePointerUp = () => {
      dragInfoRef.current = null;
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [cellSize, performSwap]);

  // Keyboard Arrow / WASD Support when a tile is selected
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedGem || animatingRef.current) return;
      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dc = 1;
      else if (e.key === 'Escape') {
        setSelectedGem(null);
        return;
      } else {
        return;
      }

      e.preventDefault();
      const targetRow = selectedGem.row + dr;
      const targetCol = selectedGem.col + dc;
      if (targetRow >= 0 && targetRow < BOARD_SIZE && targetCol >= 0 && targetCol < BOARD_SIZE) {
        void performSwap(selectedGem, { row: targetRow, col: targetCol });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [performSwap, selectedGem]);

  const usePower = useCallback(async (powerId: string) => {
    if (isAnimating) return;
    const power = powers.find((item) => item.id === powerId);
    if (!power || power.count <= 0) return;

    // Don't waste a hint charge if hint is already displayed
    if (powerId === 'hint' && hintPositions.length > 0) return;

    sound.playPowerUp();
    setPowers((prev) => prev.map((item) => (item.id === powerId ? { ...item, count: item.count - 1 } : item)));

    if (powerId === 'heal') {
      setMovesLeft((prev) => prev + 5);
      setOutOfMoves(false);
      setComboText('LOTUS BLESSING +5');
      spawnPopupAtPositions([{ row: 3, col: 3 }], 500, '+5 MOVES', '#34d399');
      return;
    }

    if (powerId === 'hint') {
      const hint = findHint(boardStateRef.current, goalsRef.current);
      if (hint) {
        setHintPositions(hint);
        setComboText('MOONLIGHT GUIDANCE');
        setTimeout(() => setHintPositions([]), 3200);
      }
      return;
    }

    if (powerId === 'shuffle') {
      setIsAnimating(true);
      setSelectedGem(null);
      setHintPositions([]);
      setComboText('WINDS OF TIME');
      const shuffled = shuffleBoard(boardStateRef.current);
      setBoard(shuffled);
      await delay(400);
      const settled = clearMotionFlags(shuffled);
      setBoard(settled);
      setIsAnimating(false);
      return;
    }

    if (powerId === 'clear') {
      setIsAnimating(true);
      setSelectedGem(null);
      setHintPositions([]);

      // Pick the row with the most needed goal gems
      const neededTypes = new Set(
        goalsRef.current.filter((g) => g.current < g.target).map((g) => g.type),
      );
      let bestRow = Math.floor(BOARD_SIZE / 2);
      let bestRowCount = -1;
      boardStateRef.current.forEach((rGems, rIdx) => {
        const count = rGems.filter((g) => g && neededTypes.has(g.type)).length;
        if (count > bestRowCount) {
          bestRowCount = count;
          bestRow = rIdx;
        }
      });

      setComboText('SACRED SLASH!');
      setSlashedRow(bestRow);

      // Count cleared gems toward goals!
      const clearedRowGems = boardStateRef.current[bestRow] || [];
      const rowCounts = new Map<GemType, number>();
      clearedRowGems.forEach((g) => {
        if (g) rowCounts.set(g.type, (rowCounts.get(g.type) || 0) + 1);
      });

      setGoals((prev) =>
        prev.map((goal) => {
          const add = rowCounts.get(goal.type) || 0;
          return add > 0 ? { ...goal, current: Math.min(goal.target, goal.current + add) } : goal;
        }),
      );

      const flash = boardStateRef.current.map((row, rowIndex) =>
        row.map((gem) => {
          if (!gem) return null;
          return rowIndex === bestRow ? { ...gem, isMatched: true } : gem;
        }),
      );
      setBoard(flash);
      spawnPopupAtPositions([{ row: bestRow, col: 3 }], 2100, 'ROW CLEARED!', '#fbbf24');
      setScore((prev) => prev + 2100);
      await delay(320);
      setSlashedRow(null);

      const cleared = boardStateRef.current.map((row, rowIndex) =>
        row.map((gem) => (rowIndex === bestRow ? null : gem)),
      );
      const gravity = applyGravity(cleared);
      setBoard(gravity.board);
      await delay(380);

      const settled = clearMotionFlags(gravity.board);
      setBoard(settled);
      // Resolve any cascade matches formed after row clear!
      await processMatches(settled, combo);
      setIsAnimating(false);
      return;
    }

    if (powerId === 'wild') {
      setIsAnimating(true);
      setSelectedGem(null);
      setHintPositions([]);

      const incompleteGoals = goalsRef.current.filter((g) => g.current < g.target);
      const need = (incompleteGoals.length ? incompleteGoals : goalsRef.current).reduce((highest, goal) => {
        const remain = goal.target - goal.current;
        const highestRemain = highest.target - highest.current;
        return remain > highestRemain ? goal : highest;
      }, goalsRef.current[0]);

      setComboText(`PHOENIX BLESSING · ${GEM_META[need.type].jpName}`);

      // Pick up to 6 non-target tiles and transform them into the needed icon
      const candidates: Position[] = [];
      boardStateRef.current.forEach((row, r) =>
        row.forEach((gem, c) => {
          if (gem && gem.type !== need.type) {
            candidates.push({ row: r, col: c });
          }
        }),
      );
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const chosen = new Set(candidates.slice(0, 6).map((p) => `${p.row},${p.col}`));

      const blessed = boardStateRef.current.map((row) =>
        row.map((gem) => {
          if (!gem) return null;
          return chosen.has(`${gem.row},${gem.col}`)
            ? { ...gem, type: need.type, isNew: true, isFalling: false }
            : gem;
        }),
      );
      setBoard(blessed);
      await delay(360);
      const clean = clearMotionFlags(blessed);
      setBoard(clean);
      await processMatches(clean, combo);
      setIsAnimating(false);
    }
  }, [combo, hintPositions.length, isAnimating, powers, processMatches, spawnPopupAtPositions]);

  // Check for Stage Cleared or Out of Moves
  useEffect(() => {
    if (isAnimating) return;
    const allCleared = goals.every((goal) => goal.current >= goal.target);
    if (allCleared && !stageCleared) {
      sound.playVictory();
      setStageCleared(true);
      setOutOfMoves(false);
      setComboText('HIGHER WORLDS AWAIT');
      return;
    }

    if (!allCleared && movesLeft <= 0 && !outOfMoves) {
      setOutOfMoves(true);
    }
  }, [goals, isAnimating, movesLeft, outOfMoves, stageCleared]);

  const advanceToNextLevel = useCallback(() => {
    const nextLvl = level + 1;
    const moveBonus = movesLeft * 500;
    setScore((prev) => prev + moveBonus);
    setLevel(nextLvl);
    setGoals(buildGoalsForLevel(nextLvl));
    setPowers(INITIAL_POWERS);
    setMovesLeft(20);
    setStageCleared(false);
    setOutOfMoves(false);
    setCombo(1);
    setComboText('NEW REALM AWAKENS');
    const fresh = createBoard(true);
    setBoard(fresh);
    setTimeout(() => {
      setBoard((prev) => clearMotionFlags(prev));
    }, 520);
  }, [level, movesLeft]);

  const retryStage = useCallback(() => {
    setGoals(buildGoalsForLevel(level));
    setPowers(INITIAL_POWERS);
    setMovesLeft(20);
    setStageCleared(false);
    setOutOfMoves(false);
    setCombo(1);
    setComboText('SPIRITS RENEWED');
    const fresh = createBoard(true);
    setBoard(fresh);
    setTimeout(() => {
      setBoard((prev) => clearMotionFlags(prev));
    }, 520);
  }, [level]);

  const handleToggleMute = useCallback(() => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  }, []);

  // Compute swap offset for each cell when swapAnimation is active
  const getCellSwapOffset = useCallback(
    (r: number, c: number): { x: number; y: number; reverting: boolean } | null => {
      if (!swapAnimation) return null;
      const { from, to, status } = swapAnimation;
      const step = cellSize + boardGap;

      if (status === 'reverting') {
        return null;
      }

      if (r === from.row && c === from.col) {
        return {
          x: (to.col - from.col) * step,
          y: (to.row - from.row) * step,
          reverting: false,
        };
      }
      if (r === to.row && c === to.col) {
        return {
          x: (from.col - to.col) * step,
          y: (from.row - to.row) * step,
          reverting: false,
        };
      }
      return null;
    },
    [boardGap, cellSize, swapAnimation],
  );

  const hintDirection = useMemo(() => {
    if (hintPositions.length < 2) return null;
    return {
      from: hintPositions[0],
      dr: hintPositions[1].row - hintPositions[0].row,
      dc: hintPositions[1].col - hintPositions[0].col,
    };
  }, [hintPositions]);

  const healPowerCount = powers.find((p) => p.id === 'heal')?.count ?? 0;

  return (
    <div className="neo-game-shell">
      <DesktopBanners mobile={isMobile} />

      {scorePopups.map((popup) => (
        <div
          key={popup.id}
          className="score-popup neo-score-popup"
          style={{
            left: `${popup.x}%`,
            top: `${popup.y}%`,
            color: popup.color || 'rgba(255, 236, 177, 0.98)',
          }}
        >
          <div>+{popup.score.toLocaleString()}</div>
          {popup.label && <div className="neo-score-popup-sub">{popup.label}</div>}
        </div>
      ))}

      <header className="neo-topbar">
        <div className="neo-level-banner">
          <div className="neo-plaque-text">LEVEL</div>
          <div className="neo-level-value">{level}</div>
          <div className="neo-kanji-label">花札</div>
          <div className="neo-sub-label">HANAFUDA</div>
        </div>

        <div className="neo-score-combo-wrap">
          <div className="neo-score-plaque">
            <div className="neo-plaque-text">SCORE</div>
            <div className="neo-score-value">{score.toLocaleString()}</div>
            <div className="neo-best-label">BEST {bestScore.toLocaleString()}</div>
          </div>

          <div className="neo-combo-plaque">
            <div className="neo-combo-head">
              <span className="neo-plaque-text">COMBO</span>
              <span className="neo-combo-value">×{combo}</span>
            </div>
            <div className="neo-sword-meter">
              <div className="neo-sword-fill" style={{ width: `${comboMeter}%` }} />
              <div className="neo-sword-tip" />
            </div>
            <div className="neo-spirit-text">SPIRITS ALIGN · DRAG OR CLICK TO SWAP</div>
            <div className="neo-moves-row">
              <span className={`neo-moves-left ${movesLeft <= 5 ? 'low-moves' : ''}`}>
                MOVES {movesLeft}
              </span>
              <div className="neo-utility-btns">
                <button
                  type="button"
                  className="neo-util-btn"
                  onClick={() => setShowIconGuide((v) => !v)}
                  title="View Sacred Hanafuda Icons"
                >
                  札 ICONS
                </button>
                <button
                  type="button"
                  className="neo-util-btn"
                  onClick={handleToggleMute}
                  title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
                >
                  {isMuted ? '🔇' : '🔊'}
                </button>
                <button
                  type="button"
                  className="neo-util-btn"
                  onClick={retryStage}
                  title="New Board / Reset Stage"
                >
                  ↻
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="neo-kyoto-banner">
          <div className="neo-kanji-vertical">京都</div>
          <div className="neo-mini-vertical">
            NEO
            <br />
            KYOTO
          </div>
        </div>
      </header>

      <section className={`neo-stage ${isMobile ? 'is-mobile' : ''}`}>
        {!isMobile && (
          <div className="neo-goals-side">
            <div className="neo-goals-header">SACRED GOALS</div>
            {goals.map((goal) => (
              <GoalCard
                key={goal.type}
                goal={goal}
                compact={false}
                isPulsing={pulsingGoals.includes(goal.type)}
              />
            ))}
          </div>
        )}

        <div className="neo-board-column">
          <div className="neo-board-title-wrap">
            <div className="neo-board-title">HANAFUDA</div>
            <div className="neo-board-subtitle">SWIPE OR CLICK TILES TO MATCH 3 OR MORE</div>
          </div>

          <div className="neo-board-wrap" style={{ width: boardPixels + boardPad * 2 }}>
            {isMobile && (
              <div
                className="neo-goals-rail-mobile"
                style={{ width: mobileRailWidth, right: 'calc(100% + 8px)' }}
              >
                {goals.map((goal) => (
                  <GoalCard
                    key={goal.type}
                    goal={goal}
                    compact
                    isPulsing={pulsingGoals.includes(goal.type)}
                  />
                ))}
              </div>
            )}

            <div
              ref={boardRef}
              className="neo-board-frame"
              style={{ padding: boardPad, touchAction: 'none' }}
            >
              <div className="neo-board-rim" />
              <div className="neo-board-pattern top" />
              <div className="neo-board-pattern bottom" />
              <MagicTrails active={combo >= 2} />

              {/* Sacred Row Slash Visual Effect when CLEAR power is used */}
              {slashedRow !== null && (
                <div
                  className="neo-row-slash"
                  style={{
                    top: boardPad + slashedRow * (cellSize + boardGap) + cellSize * 0.35,
                    height: cellSize * 0.3,
                  }}
                />
              )}

              {/* Burst Particles Layer */}
              <div className="neo-burst-layer" style={{ inset: boardPad }}>
                {burstParticles.map((bp) => (
                  <div
                    key={bp.id}
                    className="neo-burst-node"
                    style={{
                      left: bp.col * (cellSize + boardGap) + cellSize / 2,
                      top: bp.row * (cellSize + boardGap) + cellSize / 2,
                      '--burst-color': bp.color,
                    } as React.CSSProperties}
                  >
                    <span className="neo-spark s1" />
                    <span className="neo-spark s2" />
                    <span className="neo-spark s3" />
                    <span className="neo-spark s4" />
                    <span className="neo-spark s5" />
                    <span className="neo-spark s6" />
                  </div>
                ))}
              </div>

              <div
                className="neo-board-grid"
                style={{
                  gridTemplateColumns: `repeat(${BOARD_SIZE}, ${cellSize}px)`,
                  gridTemplateRows: `repeat(${BOARD_SIZE}, ${cellSize}px)`,
                  gap: `${boardGap}px`,
                }}
              >
                {board.map((row, rowIndex) =>
                  row.map((gem, colIndex) => {
                    const isFirstHint =
                      hintDirection &&
                      hintDirection.from.row === rowIndex &&
                      hintDirection.from.col === colIndex;
                    const currentDrag =
                      dragState && dragState.row === rowIndex && dragState.col === colIndex
                        ? { x: dragState.x, y: dragState.y }
                        : null;
                    const isShaking = invalidShakePositions.some(
                      (p) => p.row === rowIndex && p.col === colIndex,
                    );

                    return (
                      <GemCell
                        key={gem ? gem.id : `empty-${rowIndex}-${colIndex}`}
                        gem={gem}
                        row={rowIndex}
                        col={colIndex}
                        isSelected={selectedGem?.row === rowIndex && selectedGem?.col === colIndex}
                        isHint={hintPositions.some((h) => h.row === rowIndex && h.col === colIndex)}
                        hintDirection={
                          isFirstHint ? { dr: hintDirection.dr, dc: hintDirection.dc } : null
                        }
                        swapOffset={getCellSwapOffset(rowIndex, colIndex)}
                        dragOffset={currentDrag}
                        isInvalidShake={isShaking}
                        onClick={() => handleGemClick(rowIndex, colIndex)}
                        onPointerDown={(e) => handleGemPointerDown(rowIndex, colIndex, e)}
                        cellSize={cellSize}
                        boardGap={boardGap}
                      />
                    );
                  }),
                )}
              </div>

              {/* Stage Cleared Celebration Modal Overlay */}
              {stageCleared && (
                <div className="neo-modal-overlay">
                  <div className="neo-modal-card">
                    <div className="neo-modal-kanji">雅 · 達成</div>
                    <h2 className="neo-modal-title">STAGE {level} CLEARED</h2>
                    <p className="neo-modal-sub">
                      All sacred Hanafuda spirits have aligned.
                      <br />
                      Move Bonus: +{(movesLeft * 500).toLocaleString()} PTS
                    </p>
                    <div className="neo-modal-icons">
                      {goals.map((g) => (
                        <img
                          key={g.type}
                          src={GEM_META[g.type].icon}
                          alt={GEM_META[g.type].name}
                          className="neo-modal-icon-img"
                        />
                      ))}
                    </div>
                    <button type="button" className="neo-modal-btn" onClick={advanceToNextLevel}>
                      ENTER STAGE {level + 1} ➔
                    </button>
                  </div>
                </div>
              )}

              {/* Out of Moves Modal Overlay */}
              {outOfMoves && !stageCleared && (
                <div className="neo-modal-overlay">
                  <div className="neo-modal-card">
                    <div className="neo-modal-kanji">無常</div>
                    <h2 className="neo-modal-title">OUT OF MOVES</h2>
                    <p className="neo-modal-sub">
                      The petals have settled before all goals were met.
                    </p>
                    <div className="neo-modal-actions">
                      {healPowerCount > 0 && (
                        <button
                          type="button"
                          className="neo-modal-btn secondary"
                          onClick={() => void usePower('heal')}
                        >
                          癒 USE HEAL (+5 MOVES)
                        </button>
                      )}
                      <button type="button" className="neo-modal-btn" onClick={retryStage}>
                        ↻ RETRY STAGE {level}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {isMobile && (
              <ComboCallout
                combo={combo}
                comboText={comboText}
                bursts={comboBursts}
                mobile
                width={mobileCalloutWidth}
              />
            )}
          </div>
        </div>

        {!isMobile && <ComboCallout combo={combo} comboText={comboText} bursts={comboBursts} />}
      </section>

      <section className="neo-powers-row">
        {powers.map((power) => (
          <PowerOrb key={power.id} power={power} onUse={() => void usePower(power.id)} />
        ))}
      </section>

      {/* Sacred Hanafuda Icons Showcase Drawer/Modal */}
      {showIconGuide && (
        <div className="neo-guide-backdrop" onClick={() => setShowIconGuide(false)}>
          <div className="neo-guide-modal" onClick={(e) => e.stopPropagation()}>
            <div className="neo-guide-header">
              <div>
                <div className="neo-plaque-text">花札図鑑 · SACRED DECK</div>
                <h3 className="neo-guide-title">THE SEVEN SPIRITS OF NEO KYOTO</h3>
              </div>
              <button
                type="button"
                className="neo-util-btn"
                onClick={() => setShowIconGuide(false)}
              >
                ✕ CLOSE
              </button>
            </div>
            <div className="neo-guide-grid">
              {GEM_TYPES.map((type) => {
                const meta = GEM_META[type];
                return (
                  <div key={type} className="neo-guide-item" style={{ borderColor: `${meta.accent}66` }}>
                    <div className="neo-guide-img-wrap" style={{ boxShadow: `0 0 18px ${meta.glow}` }}>
                      <img src={meta.icon} alt={meta.name} className="neo-guide-img" />
                    </div>
                    <div className="neo-guide-info">
                      <span className="neo-guide-jp">{meta.jpName}</span>
                      <span className="neo-guide-name">{meta.name}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <footer className="neo-footer">
        <div className="neo-footer-line">MORE BEAUTY · A BRIGHTER TOMORROW</div>
        <div className="neo-footer-bottom">
          <span className="neo-footer-jp">また、どこかで</span>
          <span className="neo-footer-en">SEE YOU IN A BRIGHTER TOMORROW</span>
        </div>
      </footer>
    </div>
  );
}

function DesktopBanners({ mobile }: { mobile: boolean }) {
  if (mobile) {
    return (
      <>
        <div className="neo-mobile-side-copy left">夢の京都</div>
        <div className="neo-mobile-side-copy right">美しい世界へ</div>
      </>
    );
  }

  return (
    <>
      <aside className="neo-side-copy neo-side-copy-left">
        <div className="neo-side-jp">夢の京都</div>
        <div className="neo-side-en">
          A BRIGHTER
          <br />
          TOMORROW
        </div>
      </aside>
      <aside className="neo-side-copy neo-side-copy-right">
        <div className="neo-side-jp slim">
          つながる、
          <br />
          美しい世界へ
        </div>
        <div className="neo-side-en">
          MATCH
          <br />
          CREATE
          <br />
          BELONG
        </div>
      </aside>
    </>
  );
}

function GoalCard({
  goal,
  compact,
  isPulsing,
}: {
  goal: Goal;
  compact: boolean;
  isPulsing?: boolean;
}) {
  const done = goal.current >= goal.target;
  const meta = GEM_META[goal.type];
  const pct = Math.min(100, Math.round((goal.current / goal.target) * 100));

  return (
    <div
      className={`neo-goal-card ${compact ? 'compact' : ''} ${done ? 'done' : ''} ${
        isPulsing ? 'goal-pulse' : ''
      }`}
      style={{
        borderColor: done ? 'rgba(110, 255, 215, 0.75)' : undefined,
      }}
    >
      <div
        className="neo-goal-icon"
        style={{
          boxShadow: `0 0 12px ${meta.glow}`,
          borderColor: meta.accent,
        }}
      >
        <img src={meta.icon} alt={meta.name} className="neo-goal-img" draggable={false} />
        {done && <span className="neo-goal-check">✓</span>}
      </div>
      <div className="neo-goal-details">
        {!compact && (
          <div className="neo-goal-name">
            <span>{meta.jpName}</span> {meta.name.split(' ')[1] || meta.name}
          </div>
        )}
        <div className="neo-goal-count">
          {goal.current}/{goal.target}
        </div>
        <div className="neo-goal-bar">
          <div
            className="neo-goal-bar-fill"
            style={{
              width: `${pct}%`,
              background: done
                ? 'linear-gradient(90deg, #34d399, #a7f3d0)'
                : `linear-gradient(90deg, ${meta.accent}, #fde68a)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

function ComboCallout({
  combo,
  comboText,
  bursts,
  mobile = false,
  width,
}: {
  combo: number;
  comboText: string;
  bursts: string[];
  mobile?: boolean;
  width?: number;
}) {
  const lines = bursts.length ? bursts.map((item) => `+${item}`) : CALL_OUT_LINES;
  return (
    <aside
      className={`neo-callout ${mobile ? 'mobile' : ''}`}
      style={mobile ? { width, left: 'calc(100% + 8px)' } : undefined}
    >
      <div key={comboText} className="neo-callout-title combo-text">
        {comboText || 'AMAZING!'}
      </div>
      <div className="neo-callout-combo">
        {combo}
        <span> COMBO</span>
      </div>
      <div className="neo-callout-points">
        {lines.map((line, index) => (
          <div key={`${line}-${index}`}>{line}</div>
        ))}
      </div>
      <div className="neo-callout-foot">SACRED CHAIN!</div>
    </aside>
  );
}

function PowerOrb({ power, onUse }: { power: Power; onUse: () => void }) {
  const disabled = power.count <= 0;
  return (
    <button
      type="button"
      className={`neo-power-orb ${disabled ? 'disabled' : ''}`}
      disabled={disabled}
      onClick={onUse}
      title={`${power.name}: ${power.description}`}
    >
      <span className="neo-power-kanji">{power.kanji}</span>
      <span className="neo-power-count">×{power.count}</span>
      <span className="neo-power-label">{power.label}</span>
    </button>
  );
}

function MagicTrails({ active }: { active: boolean }) {
  return (
    <svg className={`neo-trails ${active ? 'active' : ''}`} viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <defs>
        <linearGradient id="trailA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,245,190,0)" />
          <stop offset="25%" stopColor="rgba(255,225,140,0.55)" />
          <stop offset="50%" stopColor="rgba(255,244,220,0.95)" />
          <stop offset="75%" stopColor="rgba(255,194,98,0.6)" />
          <stop offset="100%" stopColor="rgba(255,245,190,0)" />
        </linearGradient>
        <filter id="glowTrail">
          <feGaussianBlur stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path
        d="M120 650 C 240 520, 320 560, 450 480 S 710 250, 860 340"
        stroke="url(#trailA)"
        strokeWidth="13"
        fill="none"
        filter="url(#glowTrail)"
      />
      <path
        d="M170 310 C 300 440, 420 350, 540 500 S 770 770, 900 580"
        stroke="url(#trailA)"
        strokeWidth="11"
        fill="none"
        filter="url(#glowTrail)"
        opacity="0.95"
      />
      <path
        d="M360 170 C 430 350, 580 340, 620 500 S 610 810, 760 840"
        stroke="url(#trailA)"
        strokeWidth="9"
        fill="none"
        filter="url(#glowTrail)"
        opacity="0.75"
      />
    </svg>
  );
}
