import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyGravity, calculateScore, createBoard, findHint, findMatches, getComboText, hasValidMoves, isAdjacent, removeMatches, shuffleBoard, swapGems } from '../gameLogic';
import { BOARD_SIZE, GEM_META, Gem, GemType, Goal, Position, Power, ScorePopup } from '../types';
import GemCell from './GemCell';

const INITIAL_GOALS: Goal[] = [
  { type: 'crane', current: 2, target: 6 },
  { type: 'sakura', current: 14, target: 20 },
  { type: 'maple', current: 9, target: 15 },
  { type: 'deer', current: 3, target: 6 },
];

const INITIAL_POWERS: Power[] = [
  { id: 'heal', name: 'Heal', kanji: '癒', label: 'HEAL', count: 3, icon: 'lotus' },
  { id: 'shuffle', name: 'Shuffle', kanji: '時', label: 'SHUFFLE', count: 3, icon: 'spiral' },
  { id: 'clear', name: 'Clear', kanji: '結', label: 'CLEAR', count: 1, icon: 'gate' },
  { id: 'hint', name: 'Hint', kanji: '月', label: 'HINT', count: 2, icon: 'star' },
  { id: 'wild', name: 'Wild', kanji: '鳳', label: 'WILD', count: 1, icon: 'wing' },
];

const CALL_OUT_LINES = ['+12,800', '+4,200', '+3,600'];

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function gemEmoji(type: GemType) {
  return GEM_META[type].emoji;
}

export default function GameBoard() {
  const [board, setBoard] = useState<(Gem | null)[][]>(() => createBoard());
  const [score, setScore] = useState(1248730);
  const [bestScore, setBestScore] = useState(() => {
    const saved = localStorage.getItem('hanafuda-best');
    return saved ? Number(saved) : 2896410;
  });
  const [combo, setCombo] = useState(8);
  const [level, setLevel] = useState(12);
  const [selectedGem, setSelectedGem] = useState<Position | null>(null);
  const [hintPositions, setHintPositions] = useState<Position[]>([]);
  const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
  const [powers, setPowers] = useState<Power[]>(INITIAL_POWERS);
  const [scorePopups, setScorePopups] = useState<ScorePopup[]>([]);
  const [comboText, setComboText] = useState('AMAZING!');
  const [comboBursts, setComboBursts] = useState<string[]>([]);
  const [movesLeft, setMovesLeft] = useState(18);
  const [isAnimating, setIsAnimating] = useState(false);
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });

  const boardRef = useRef<HTMLDivElement>(null);
  const boardStateRef = useRef(board);
  const animatingRef = useRef(isAnimating);
  const dragStartRef = useRef<Position | null>(null);
  const goalsRef = useRef(goals);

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
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      localStorage.setItem('hanafuda-best', String(score));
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

  const processMatches = useCallback(async (currentBoard: (Gem | null)[][], chainStart = 0) => {
    let working = currentBoard;
    let chain = chainStart;

    while (true) {
      const matches = findMatches(working);
      if (!matches.length) break;

      chain += 1;
      const scoreDelta = calculateScore(matches, chain);
      const burstLabel = `${scoreDelta.toLocaleString()}`;

      setCombo(chain);
      setComboText(getComboText(chain) || 'AMAZING!');
      setComboBursts((prev) => [...prev.slice(-1), burstLabel]);
      setScore((prev) => prev + scoreDelta);

      const popupId = `popup-${Date.now()}-${Math.random()}`;
      setScorePopups((prev) => [
        ...prev,
        { id: popupId, score: scoreDelta, x: 50, y: 40, timestamp: Date.now() },
      ]);

      setGoals((prev) => {
        const next = prev.map((goal) => ({ ...goal }));
        for (const match of matches) {
          const target = next.find((goal) => goal.type === match.type);
          if (target) {
            target.current = Math.min(target.target, target.current + match.positions.length);
          }
        }
        return next;
      });

      const marked = working.map((row) => row.map((gem) => {
        if (!gem) return null;
        const hit = matches.some((match) => match.positions.some((p) => p.row === gem.row && p.col === gem.col));
        return hit ? { ...gem, isMatched: true } : gem;
      }));

      setBoard(marked);
      await delay(320);

      working = removeMatches(working, matches);
      setBoard(working);
      await delay(80);

      const gravity = applyGravity(working);
      working = gravity.board.map((row) => row.map((gem) => (gem ? { ...gem, isMatched: false } : null)));
      setBoard(working);
      await delay(280);

      setTimeout(() => {
        setScorePopups((prev) => prev.filter((item) => item.id !== popupId));
      }, 1000);
    }

    if (!hasValidMoves(working)) {
      working = shuffleBoard(working);
      setBoard(working);
      await delay(260);
    }

    setTimeout(() => setComboBursts([]), 1100);
    return working;
  }, []);

  const performSwap = useCallback(async (from: Position, to: Position) => {
    if (animatingRef.current) return;
    setIsAnimating(true);
    setSelectedGem(null);
    setHintPositions([]);

    const current = boardStateRef.current;
    const swapped = swapGems(current, from, to);
    const matches = findMatches(swapped);

    if (!matches.length) {
      setBoard(swapped);
      await delay(160);
      setBoard(current);
      await delay(160);
      setIsAnimating(false);
      return;
    }

    setBoard(swapped);
    setMovesLeft((prev) => Math.max(0, prev - 1));
    await delay(100);
    await processMatches(swapped, Math.max(0, combo - 1));
    setIsAnimating(false);
  }, [combo, processMatches]);

  const handleGemClick = useCallback((row: number, col: number) => {
    if (isAnimating) return;
    const next = { row, col };

    if (!selectedGem) {
      setSelectedGem(next);
      return;
    }

    if (selectedGem.row === row && selectedGem.col === col) {
      setSelectedGem(null);
      return;
    }

    if (!isAdjacent(selectedGem, next)) {
      setSelectedGem(next);
      return;
    }

    void performSwap(selectedGem, next);
  }, [isAnimating, performSwap, selectedGem]);

  const getGemFromTouch = useCallback((event: React.TouchEvent) => {
    if (!boardRef.current) return null;
    const touch = event.touches[0] || event.changedTouches[0];
    if (!touch) return null;
    const rect = boardRef.current.getBoundingClientRect();
    const x = touch.clientX - rect.left - boardPad;
    const y = touch.clientY - rect.top - boardPad;
    const col = Math.floor(x / (cellSize + boardGap));
    const row = Math.floor(y / (cellSize + boardGap));
    if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return null;
    return { row, col };
  }, [boardGap, boardPad, cellSize]);

  const onTouchStart = useCallback((event: React.TouchEvent) => {
    dragStartRef.current = getGemFromTouch(event);
  }, [getGemFromTouch]);

  const onTouchEnd = useCallback((event: React.TouchEvent) => {
    const start = dragStartRef.current;
    const end = getGemFromTouch(event);
    dragStartRef.current = null;
    if (!start || !end) return;
    if (start.row === end.row && start.col === end.col) return;
    if (isAdjacent(start, end)) {
      event.preventDefault();
      void performSwap(start, end);
    }
  }, [getGemFromTouch, performSwap]);

  const usePower = useCallback(async (powerId: string) => {
    if (isAnimating) return;
    const power = powers.find((item) => item.id === powerId);
    if (!power || power.count <= 0) return;

    setPowers((prev) => prev.map((item) => item.id === powerId ? { ...item, count: item.count - 1 } : item));

    if (powerId === 'heal') {
      setMovesLeft((prev) => prev + 5);
      setComboText('BLESSED');
      return;
    }

    if (powerId === 'hint') {
      const hint = findHint(boardStateRef.current);
      if (hint) {
        setHintPositions(hint);
        setTimeout(() => setHintPositions([]), 2200);
      }
      return;
    }

    if (powerId === 'shuffle') {
      setIsAnimating(true);
      const shuffled = shuffleBoard(boardStateRef.current);
      setBoard(shuffled);
      await delay(260);
      setIsAnimating(false);
      return;
    }

    if (powerId === 'clear') {
      setIsAnimating(true);
      const rowToClear = Math.floor(Math.random() * BOARD_SIZE);
      const flash = boardStateRef.current.map((row, rowIndex) => row.map((gem) => {
        if (!gem) return null;
        return rowIndex === rowToClear ? { ...gem, isMatched: true } : gem;
      }));
      setBoard(flash);
      await delay(240);
      const cleared = boardStateRef.current.map((row, rowIndex) => row.map((gem) => rowIndex === rowToClear ? null : gem));
      const gravity = applyGravity(cleared);
      setBoard(gravity.board);
      setScore((prev) => prev + 1800);
      await delay(260);
      setIsAnimating(false);
      return;
    }

    if (powerId === 'wild') {
      setIsAnimating(true);
      const need = goalsRef.current.reduce((highest, goal) => {
        const remain = goal.target - goal.current;
        const highestRemain = highest.target - highest.current;
        return remain > highestRemain ? goal : highest;
      }, goalsRef.current[0]);
      const blessed = boardStateRef.current.map((row) => row.map((gem) => {
        if (!gem) return null;
        return Math.random() < 0.18 ? { ...gem, type: need.type, isNew: true } : gem;
      }));
      setBoard(blessed);
      await delay(280);
      const clean = blessed.map((row) => row.map((gem) => gem ? { ...gem, isNew: false } : null));
      setBoard(clean);
      await processMatches(clean, combo);
      setIsAnimating(false);
    }
  }, [combo, isAnimating, powers, processMatches]);

  useEffect(() => {
    const cleared = goals.every((goal) => goal.current >= goal.target);
    if (!cleared) return;
    const timer = setTimeout(() => {
      setLevel((prev) => prev + 1);
      setGoals(INITIAL_GOALS.map((goal) => ({ ...goal, current: 0, target: Math.round(goal.target * 1.15) })));
      setPowers(INITIAL_POWERS);
      setMovesLeft(20);
      setBoard(createBoard());
      setCombo(1);
      setComboText('HIGHER WORLDS AWAIT');
    }, 1200);
    return () => clearTimeout(timer);
  }, [goals]);

  return (
    <div className="neo-game-shell">
      <DesktopBanners mobile={isMobile} />

      {scorePopups.map((popup) => (
        <div key={popup.id} className="score-popup neo-score-popup" style={{ left: `${popup.x}%`, top: `${popup.y}%` }}>
          +{popup.score.toLocaleString()}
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
            <div className="neo-spirit-text">SPIRITS ALIGN · HIGHER WORLDS AWAIT</div>
            <div className="neo-moves-left">MOVES {movesLeft}</div>
          </div>
        </div>

        <div className="neo-kyoto-banner">
          <div className="neo-kanji-vertical">京都</div>
          <div className="neo-mini-vertical">NEO<br />KYOTO</div>
        </div>
      </header>

      <section className={`neo-stage ${isMobile ? 'is-mobile' : ''}`}>
        {!isMobile && (
          <div className="neo-goals-side">
            {goals.map((goal) => (
              <GoalCard key={goal.type} goal={goal} compact={false} />
            ))}
          </div>
        )}

        <div className="neo-board-column">
          <div className="neo-board-title-wrap">
            <div className="neo-board-title">HANAFUDA</div>
            <div className="neo-board-subtitle">THE FLOWERS ENDURE</div>
          </div>

          <div className="neo-board-wrap" style={{ width: boardPixels + boardPad * 2 }}>
            {isMobile && (
              <div className="neo-goals-rail-mobile" style={{ width: mobileRailWidth, right: `calc(100% + 8px)` }}>
                {goals.map((goal) => (
                  <GoalCard key={goal.type} goal={goal} compact />
                ))}
              </div>
            )}

            <div
              ref={boardRef}
              className="neo-board-frame"
              style={{ padding: boardPad }}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              <div className="neo-board-rim" />
              <div className="neo-board-pattern top" />
              <div className="neo-board-pattern bottom" />
              <MagicTrails active={combo >= 4} />

              <div
                className="neo-board-grid"
                style={{
                  gridTemplateColumns: `repeat(${BOARD_SIZE}, ${cellSize}px)`,
                  gridTemplateRows: `repeat(${BOARD_SIZE}, ${cellSize}px)`,
                  gap: `${boardGap}px`,
                }}
              >
                {board.map((row, rowIndex) =>
                  row.map((gem, colIndex) => (
                    <GemCell
                      key={gem ? gem.id : `empty-${rowIndex}-${colIndex}`}
                      gem={gem}
                      isSelected={selectedGem?.row === rowIndex && selectedGem?.col === colIndex}
                      isHint={hintPositions.some((h) => h.row === rowIndex && h.col === colIndex)}
                      onClick={() => handleGemClick(rowIndex, colIndex)}
                      cellSize={cellSize}
                    />
                  )),
                )}
              </div>
            </div>

            {isMobile && (
              <ComboCallout combo={combo} comboText={comboText} bursts={comboBursts} mobile width={mobileCalloutWidth} />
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
        <div className="neo-side-en">A BRIGHTER<br />TOMORROW</div>
      </aside>
      <aside className="neo-side-copy neo-side-copy-right">
        <div className="neo-side-jp slim">つながる、<br />美しい世界へ</div>
        <div className="neo-side-en">MATCH<br />CREATE<br />BELONG</div>
      </aside>
    </>
  );
}

function GoalCard({ goal, compact }: { goal: Goal; compact: boolean }) {
  const done = goal.current >= goal.target;
  return (
    <div className={`neo-goal-card ${compact ? 'compact' : ''} ${done ? 'done' : ''}`}>
      <div className="neo-goal-icon">{gemEmoji(goal.type)}</div>
      <div className="neo-goal-count">{goal.current}/{goal.target}</div>
    </div>
  );
}

function ComboCallout({ combo, comboText, bursts, mobile = false, width }: { combo: number; comboText: string; bursts: string[]; mobile?: boolean; width?: number }) {
  return (
    <aside
      className={`neo-callout ${mobile ? 'mobile' : ''}`}
      style={mobile ? { width, left: 'calc(100% + 8px)' } : undefined}
    >
      <div className="neo-callout-title">{comboText || 'AMAZING!'}</div>
      <div className="neo-callout-combo">{combo}<span> COMBO</span></div>
      <div className="neo-callout-points">
        {(bursts.length ? bursts.map((item) => `+${item}`) : CALL_OUT_LINES).map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
      <div className="neo-callout-foot">SACRED CHAIN!</div>
    </aside>
  );
}

function PowerOrb({ power, onUse }: { power: Power; onUse: () => void }) {
  const disabled = power.count <= 0;
  return (
    <button className={`neo-power-orb ${disabled ? 'disabled' : ''}`} disabled={disabled} onClick={onUse}>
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
      <path d="M120 650 C 240 520, 320 560, 450 480 S 710 250, 860 340" stroke="url(#trailA)" strokeWidth="13" fill="none" filter="url(#glowTrail)" />
      <path d="M170 310 C 300 440, 420 350, 540 500 S 770 770, 900 580" stroke="url(#trailA)" strokeWidth="11" fill="none" filter="url(#glowTrail)" opacity="0.95" />
      <path d="M360 170 C 430 350, 580 340, 620 500 S 610 810, 760 840" stroke="url(#trailA)" strokeWidth="9" fill="none" filter="url(#glowTrail)" opacity="0.75" />
    </svg>
  );
}
