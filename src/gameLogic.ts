import { Gem, GemType, Position, MatchResult, Goal, BOARD_SIZE, GEM_TYPES } from './types';

let gemIdCounter = 0;

export function createGem(type: GemType, row: number, col: number, isNew = false): Gem {
  return {
    id: `gem-${gemIdCounter++}`,
    type,
    row,
    col,
    isMatched: false,
    isNew,
    isFalling: false,
    fallDistance: 0,
  };
}

export function randomGemType(): GemType {
  return GEM_TYPES[Math.floor(Math.random() * GEM_TYPES.length)];
}

export function createBoard(withEntranceAnim = false): (Gem | null)[][] {
  let attempts = 0;
  while (attempts < 30) {
    attempts++;
    const board: (Gem | null)[][] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      board[r] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        let type = randomGemType();
        while (
          (c >= 2 && board[r][c - 1]?.type === type && board[r][c - 2]?.type === type) ||
          (r >= 2 && board[r - 1]?.[c]?.type === type && board[r - 2]?.[c]?.type === type)
        ) {
          type = randomGemType();
        }
        const gem = createGem(type, r, c, withEntranceAnim);
        if (withEntranceAnim) {
          gem.isFalling = true;
          gem.fallDistance = r + 2;
        }
        board[r][c] = gem;
      }
    }
    if (hasValidMoves(board)) {
      return board;
    }
  }

  // Fallback guaranteed board
  const fallback: (Gem | null)[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    fallback[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      fallback[r][c] = createGem(GEM_TYPES[(r * 2 + c) % GEM_TYPES.length], r, c, withEntranceAnim);
    }
  }
  return fallback;
}

export function cloneBoard(board: (Gem | null)[][]): (Gem | null)[][] {
  return board.map((row) => row.map((gem) => (gem ? { ...gem } : null)));
}

export function clearMotionFlags(board: (Gem | null)[][]): (Gem | null)[][] {
  return board.map((row) =>
    row.map((gem) =>
      gem
        ? {
            ...gem,
            isFalling: false,
            isNew: false,
            fallDistance: 0,
            isMatched: false,
          }
        : null,
    ),
  );
}

export function isAdjacent(a: Position, b: Position): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
}

export function swapGems(board: (Gem | null)[][], a: Position, b: Position): (Gem | null)[][] {
  const newBoard = clearMotionFlags(board);
  const gemA = newBoard[a.row]?.[a.col] ?? null;
  const gemB = newBoard[b.row]?.[b.col] ?? null;
  if (gemA && gemB) {
    gemA.row = b.row;
    gemA.col = b.col;
    gemB.row = a.row;
    gemB.col = a.col;
    newBoard[a.row][a.col] = gemB;
    newBoard[b.row][b.col] = gemA;
  }
  return newBoard;
}

export function findMatches(board: (Gem | null)[][]): MatchResult[] {
  const matches: MatchResult[] = [];

  // Horizontal matches
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE - 2; c++) {
      const gem = board[r][c];
      if (!gem) continue;
      const type = gem.type;
      let end = c + 1;
      while (end < BOARD_SIZE && board[r][end]?.type === type) end++;
      const len = end - c;
      if (len >= 3) {
        const positions: Position[] = [];
        for (let i = c; i < end; i++) {
          positions.push({ row: r, col: i });
        }
        matches.push({ positions, type });
        c = end - 1;
      }
    }
  }

  // Vertical matches
  for (let c = 0; c < BOARD_SIZE; c++) {
    for (let r = 0; r < BOARD_SIZE - 2; r++) {
      const gem = board[r][c];
      if (!gem) continue;
      const type = gem.type;
      let end = r + 1;
      while (end < BOARD_SIZE && board[end][c]?.type === type) end++;
      const len = end - r;
      if (len >= 3) {
        const positions: Position[] = [];
        for (let i = r; i < end; i++) {
          positions.push({ row: i, col: c });
        }
        matches.push({ positions, type });
        r = end - 1;
      }
    }
  }

  return matches;
}

export function countUniqueMatchedByType(matches: MatchResult[]): Map<GemType, number> {
  const seen = new Set<string>();
  const counts = new Map<GemType, number>();

  for (const match of matches) {
    for (const pos of match.positions) {
      const key = `${pos.row},${pos.col}`;
      if (!seen.has(key)) {
        seen.add(key);
        counts.set(match.type, (counts.get(match.type) || 0) + 1);
      }
    }
  }

  return counts;
}

export function removeMatches(board: (Gem | null)[][], matches: MatchResult[]): (Gem | null)[][] {
  const newBoard = cloneBoard(board);
  for (const match of matches) {
    for (const pos of match.positions) {
      newBoard[pos.row][pos.col] = null;
    }
  }
  return newBoard;
}

export function applyGravity(board: (Gem | null)[][]): { board: (Gem | null)[][]; newGems: Gem[] } {
  // Reset all previous motion flags so non-falling gems don't re-animate
  const newBoard = clearMotionFlags(board);
  const newGems: Gem[] = [];

  for (let c = 0; c < BOARD_SIZE; c++) {
    let emptyRow = BOARD_SIZE - 1;

    // Move existing gems down
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      if (newBoard[r][c] !== null) {
        const gem = newBoard[r][c]!;
        if (r !== emptyRow) {
          gem.fallDistance = emptyRow - r;
          gem.isFalling = true;
          gem.row = emptyRow;
          newBoard[emptyRow][c] = gem;
          newBoard[r][c] = null;
        }
        emptyRow--;
      }
    }

    // Fill empty spaces at the top
    const spawnDropDistance = emptyRow + 1;
    for (let r = emptyRow; r >= 0; r--) {
      const gem = createGem(randomGemType(), r, c, true);
      gem.fallDistance = spawnDropDistance;
      gem.isFalling = true;
      newBoard[r][c] = gem;
      newGems.push(gem);
    }
  }

  return { board: newBoard, newGems };
}

export function hasValidMoves(board: (Gem | null)[][]): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c < BOARD_SIZE - 1) {
        const swapped = swapGems(board, { row: r, col: c }, { row: r, col: c + 1 });
        if (findMatches(swapped).length > 0) return true;
      }
      if (r < BOARD_SIZE - 1) {
        const swapped = swapGems(board, { row: r, col: c }, { row: r + 1, col: c });
        if (findMatches(swapped).length > 0) return true;
      }
    }
  }
  return false;
}

export function calculateScore(matches: MatchResult[], combo: number): number {
  let total = 0;
  for (const match of matches) {
    const len = match.positions.length;
    const lengthBonus = len >= 5 ? 2.2 : len === 4 ? 1.5 : 1;
    const baseScore = Math.round(len * 120 * lengthBonus);
    const comboMultiplier = Math.max(1, combo);
    total += baseScore * comboMultiplier;
  }
  return total;
}

export function getComboText(combo: number): string {
  if (combo >= 8) return 'DIVINE HARMONY!';
  if (combo >= 6) return 'INCREDIBLE!';
  if (combo >= 4) return 'SACRED CHAIN!';
  if (combo >= 3) return 'RADIANT!';
  if (combo >= 2) return 'BLESSED!';
  return 'SPIRITS ALIGN';
}

export function shuffleBoard(board: (Gem | null)[][]): (Gem | null)[][] {
  const gems: GemType[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]) gems.push(board[r][c]!.type);
    }
  }

  for (let attempt = 0; attempt < 30; attempt++) {
    const pool = [...gems];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const candidate: (Gem | null)[][] = [];
    let idx = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      candidate[r] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (board[r][c]) {
          const g = createGem(pool[idx++], r, c, true);
          g.isFalling = true;
          g.fallDistance = 1;
          candidate[r][c] = g;
        } else {
          candidate[r][c] = null;
        }
      }
    }

    if (findMatches(candidate).length === 0 && hasValidMoves(candidate)) {
      return candidate;
    }
  }

  return createBoard(true);
}

export function findHint(board: (Gem | null)[][], goals?: Goal[]): Position[] | null {
  const neededTypes = new Set<GemType>(
    (goals || []).filter((g) => g.current < g.target).map((g) => g.type),
  );

  let bestMove: Position[] | null = null;
  let bestScore = -1;

  const evaluateMove = (a: Position, b: Position) => {
    const swapped = swapGems(board, a, b);
    const matches = findMatches(swapped);
    if (!matches.length) return;

    let score = 0;
    for (const m of matches) {
      score += m.positions.length * 10;
      if (neededTypes.has(m.type)) {
        score += 35;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMove = [a, b];
    }
  };

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c < BOARD_SIZE - 1) {
        evaluateMove({ row: r, col: c }, { row: r, col: c + 1 });
      }
      if (r < BOARD_SIZE - 1) {
        evaluateMove({ row: r, col: c }, { row: r + 1, col: c });
      }
    }
  }

  return bestMove;
}
