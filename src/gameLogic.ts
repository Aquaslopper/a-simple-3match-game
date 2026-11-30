import { Gem, GemType, Position, MatchResult, BOARD_SIZE, GEM_TYPES } from './types';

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

export function createBoard(): (Gem | null)[][] {
  const board: (Gem | null)[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    board[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      let type = randomGemType();
      // Avoid initial matches
      while (
        (c >= 2 && board[r][c - 1]?.type === type && board[r][c - 2]?.type === type) ||
        (r >= 2 && board[r - 1]?.[c]?.type === type && board[r - 2]?.[c]?.type === type)
      ) {
        type = randomGemType();
      }
      board[r][c] = createGem(type, r, c);
    }
  }
  return board;
}

export function cloneBoard(board: (Gem | null)[][]): (Gem | null)[][] {
  return board.map(row => row.map(gem => gem ? { ...gem } : null));
}

export function isAdjacent(a: Position, b: Position): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
}

export function swapGems(board: (Gem | null)[][], a: Position, b: Position): (Gem | null)[][] {
  const newBoard = cloneBoard(board);
  const gemA = newBoard[a.row][a.col];
  const gemB = newBoard[b.row][b.col];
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
  const matched = new Set<string>();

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
          const key = `${r},${i}`;
          if (!matched.has(key)) {
            matched.add(key);
          }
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
          const key = `${i},${c}`;
          if (!matched.has(key)) {
            matched.add(key);
          }
          positions.push({ row: i, col: c });
        }
        matches.push({ positions, type });
        r = end - 1;
      }
    }
  }

  return matches;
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
  const newBoard = cloneBoard(board);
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
    for (let r = emptyRow; r >= 0; r--) {
      const gem = createGem(randomGemType(), r, c, true);
      gem.fallDistance = emptyRow + 1;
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
      // Try swap right
      if (c < BOARD_SIZE - 1) {
        const swapped = swapGems(board, { row: r, col: c }, { row: r, col: c + 1 });
        if (findMatches(swapped).length > 0) return true;
      }
      // Try swap down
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
    const baseScore = match.positions.length * 100;
    const comboMultiplier = Math.max(1, combo);
    total += baseScore * comboMultiplier;
  }
  return total;
}

export function getComboText(combo: number): string {
  if (combo >= 8) return 'AMAZING!';
  if (combo >= 6) return 'INCREDIBLE!';
  if (combo >= 4) return 'GREAT!';
  if (combo >= 3) return 'NICE!';
  if (combo >= 2) return 'GOOD!';
  return '';
}

export function shuffleBoard(board: (Gem | null)[][]): (Gem | null)[][] {
  const gems: GemType[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]) gems.push(board[r][c]!.type);
    }
  }
  // Fisher-Yates shuffle
  for (let i = gems.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [gems[i], gems[j]] = [gems[j], gems[i]];
  }
  const newBoard: (Gem | null)[][] = [];
  let idx = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    newBoard[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c]) {
        newBoard[r][c] = createGem(gems[idx++], r, c);
      } else {
        newBoard[r][c] = null;
      }
    }
  }
  return newBoard;
}

export function findHint(board: (Gem | null)[][]): Position[] | null {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (c < BOARD_SIZE - 1) {
        const swapped = swapGems(board, { row: r, col: c }, { row: r, col: c + 1 });
        if (findMatches(swapped).length > 0) return [{ row: r, col: c }, { row: r, col: c + 1 }];
      }
      if (r < BOARD_SIZE - 1) {
        const swapped = swapGems(board, { row: r, col: c }, { row: r + 1, col: c });
        if (findMatches(swapped).length > 0) return [{ row: r, col: c }, { row: r + 1, col: c }];
      }
    }
  }
  return null;
}
