import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, Pause, RotateCcw, Volume2, VolumeX, Eye, EyeOff, ChevronRight, Loader2, Trash2 } from 'lucide-react';
import { COLS, ROWS, BLOCK_SIZE, COLORS, SHAPES, SRS, SRS_I, LEVEL_SPEEDS, MAX_LEVEL, THEMES } from '../constants';
import { Piece, GameStats, LeaderboardEntry } from '../types';
import { audioService } from '../services/audioService';
import { leaderboardService } from '../services/leaderboardService';
import { cn } from '../lib/utils';
import CatCharacter, { CatState } from './CatCharacter';

interface TetrisProps {
  playerName?: string;
  userEmail?: string | null;
  isLocalMode?: boolean;
  onBack?: () => void;
  onShowEnding?: () => void;
}

const Tetris: React.FC<TetrisProps> = ({ playerName, userEmail, isLocalMode = false, onBack, onShowEnding }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nextCanvasRefs = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];
  
  const [board, setBoard] = useState<number[][]>(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lines, setLines] = useState(0);
  const [combo, setCombo] = useState(0);
  const [piece, setPiece] = useState<Piece | null>(null);
  const [nextQueue, setNextQueue] = useState<Piece[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [ghostVisible, setGhostVisible] = useState(true);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [stats, setStats] = useState<GameStats>({ tetris: 0, tSpin: 0, perfectClear: 0, maxCombo: 0 });
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [showInitialModal, setShowInitialModal] = useState(false);
  const [pendingScore, setPendingScore] = useState(0);
  const [modalTitle, setModalTitle] = useState('');
  const [initials, setInitials] = useState('');
  const [specialMessage, setSpecialMessage] = useState<{ text: string; color: string; shadow: string } | null>(null);
  const [comboMessage, setComboMessage] = useState<string | null>(null);
  const [levelUpMessage, setLevelUpMessage] = useState<string | null>(null);
  const [catState, setCatState] = useState<CatState>('idle');
  const [isShaking, setIsShaking] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  const [clearingRows, setClearingRows] = useState<number[]>([]);
  const [isClearing, setIsClearing] = useState(false);
  const [hasCheckedRank, setHasCheckedRank] = useState(false);
  const [bgmOn, setBgmOn] = useState(true);
  const [sfxOn, setSfxOn] = useState(true);
  const [rankResult, setRankResult] = useState<{ rank: number; msg: string } | null>(null);

  const dropCounter = useRef(0);
  const idleTimer = useRef(0);
  const lastTime = useRef(0);
  const lastMoveWasRotation = useRef(false);
  const requestRef = useRef<number>(null);
  const particles = useRef<any[]>([]);
  const fallingBlocks = useRef<any[]>([]);
  const clearingStartTime = useRef<number>(0);

  // Initialization
  useEffect(() => {
    // Always subscribe to leaderboard to ensure rankings are updated
    const unsubscribeLB = leaderboardService.subscribeGlobal((lb) => {
      setLeaderboard(lb);
    });

    restartGame();
    
    // Set initial audio states
    audioService.toggleBGM(true);
    audioService.toggleSFX(true);
    
    return () => {
      unsubscribeLB();
    };
  }, []);

  const randPiece = useCallback((): Piece => {
    // 5% chance for special cat block
    if (Math.random() < 0.05) {
      const id = Math.floor(Math.random() * 3) + 9; // 9: Vertical, 10: Horizontal, 11: Explosion
      return {
        id,
        shape: [[1]],
        x: Math.floor(COLS / 2),
        y: 0,
        rot: 0
      };
    }

    const id = Math.floor(Math.random() * 7) + 1;
    const shape = SHAPES[id].map(r => [...r]);
    return {
      id,
      shape,
      x: Math.floor(COLS / 2) - Math.ceil(shape[0].length / 2),
      y: 0,
      rot: 0
    };
  }, []);

  const spawnPiece = useCallback(() => {
    if (gameOver) return;

    setNextQueue(prev => {
      const newQueue = [...prev];
      if (newQueue.length === 0) {
        const first = randPiece();
        const second = randPiece();
        const third = randPiece();
        setPiece(first);
        return [second, third, randPiece()];
      }
      const next = newQueue.shift()!;
      newQueue.push(randPiece());
      setPiece(next);
      
      // Game Over Check
      if (collide(next, board)) {
        setGameOver(true);
        setCatState('pushing');
        audioService.stopBGM();
        audioService.playMeow('sad');
        
        // Cat pushes blocks animation - Dramatic 3D effect
        const blocksToPush: any[] = [];
        board.forEach((row, r) => {
          row.forEach((v, c) => {
            if (v !== 0 && Math.random() > 0.4) {
              blocksToPush.push({
                x: c * BLOCK_SIZE,
                y: r * BLOCK_SIZE,
                cid: v,
                vx: (Math.random() - 0.5) * 15,
                vy: (Math.random() * -15) - 10,
                scale: 1,
                alpha: 1,
                rotation: 0,
                rv: (Math.random() - 0.5) * 0.3
              });
              board[r][c] = 0;
            }
          });
        });
        fallingBlocks.current = blocksToPush;
        setBoard([...board]);

        setTimeout(() => setCatState('sad'), 3000);
        
        // Use a separate function or state update to handle ranking check
        // to avoid side effects in state updater
        return newQueue;
      }
      
      return newQueue;
    });
    lastMoveWasRotation.current = false;
  }, [board, score, randPiece, gameOver]);

  // Handle Game Over Side Effects
  useEffect(() => {
    if (gameOver && !hasCheckedRank) {
      setHasCheckedRank(true);
      
      const checkRank = async () => {
        // Fetch latest leaderboard directly from storage to avoid race conditions with state
        const latestLB = await leaderboardService.fetchGlobal(10);
        const rankData = leaderboardService.getRankAndMessage(score, latestLB);
        
        if (rankData.rank !== -1) {
          // 순위권 진입 시 자동 저장 및 효과음
          audioService.playNewRecord();
          setRankResult(rankData);
          
          // 랭킹 자동 등록 (로컬 모드에서도 기록)
          try {
            await leaderboardService.addGlobal(playerName || '익명', score, level);
          } catch (e) {
            console.error("Failed to save ranking:", e);
          }
        } else {
          audioService.playGameOver();
          // 순위권 밖이라도 기록을 남기고 싶다면 여기서 처리 가능하지만, 
          // 현재는 Top 10만 관리하므로 순위권 진입 시에만 기록함
        }
      };

      checkRank();
    }
  }, [gameOver, hasCheckedRank, score, leaderboard, playerName, level]);

  const collide = (p: Piece, b: number[][]) => {
    for (let r = 0; r < p.shape.length; r++) {
      for (let c = 0; c < p.shape[r].length; c++) {
        if (p.shape[r][c]) {
          const nx = p.x + c;
          const ny = p.y + r;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && b[ny][nx]) return true;
        }
      }
    }
    return false;
  };

  const merge = (p: Piece, b: number[][]) => {
    const newBoard = b.map(row => [...row]);
    p.shape.forEach((row, r) => {
      row.forEach((v, c) => {
        if (v) newBoard[p.y + r][p.x + c] = p.id;
      });
    });
    return newBoard;
  };

  const findFull = (b: number[][]) => {
    const f: number[] = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (b[r].every(v => v)) f.push(r);
    }
    return f;
  };

  const detectTSpin = useCallback((p: Piece, b: number[][]) => {
    if (p.id !== 3 || !lastMoveWasRotation.current) return false;
    const corners = [[p.y, p.x], [p.y, p.x + 2], [p.y + 2, p.x], [p.y + 2, p.x + 2]];
    let filled = 0;
    for (const [r, c] of corners) {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS || b[r][c]) filled++;
    }
    return filled >= 3;
  }, []);

  const rotMat = (s: number[][]) => {
    const n = s.length;
    const m = s[0].length;
    const r = Array.from({ length: m }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        r[j][n - 1 - i] = s[i][j];
      }
    }
    return r;
  };

  const tryRotate = (p: Piece, b: number[][]) => {
    const ns = rotMat(p.shape);
    const nr = (p.rot + 1) % 4;
    const key = `${p.rot}>${nr}`;
    const kicks = (p.id === 1 ? SRS_I : SRS)[key] || [];
    if (!collide({ ...p, shape: ns }, b)) return { ...p, shape: ns, rot: nr };
    for (const [dx, dy] of kicks) {
      const t = { ...p, shape: ns, x: p.x + dx, y: p.y - dy };
      if (!collide(t, b)) return { ...t, rot: nr };
    }
    return null;
  };

  const spawnParticles = useCallback((rows: number[], b: number[][]) => {
    // Particles removed as requested
  }, []);

  const checkMegaBonus = useCallback((c: number) => {
    // Trigger on 5th consecutive successful action (displays as 4+ COMBO)
    if (c >= 5) {
      setWaiting(true);
      setSpecialMessage({ text: '🐱 MEGA BONUS! 🐱', color: '#00d4ff', shadow: '0 0 20px #00d4ff, 0 0 40px #ffd700' });
      audioService.playMeow('happy');
      audioService.playPerfect();
      
      const clearBoardSequentially = (rowIndex: number) => {
        if (rowIndex >= ROWS) {
          setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
          setWaiting(false);
          setScore(s => s + 5000);
          spawnPiece();
          return;
        }
        
        setBoard(prev => {
          const nb = prev.map(r => [...r]);
          nb[rowIndex] = Array(COLS).fill(0);
          return nb;
        });
        
        if (rowIndex % 2 === 0) audioService.playTypewriter();
        setTimeout(() => clearBoardSequentially(rowIndex + 1), 60);
      };
      
      setTimeout(() => clearBoardSequentially(0), 1500);
      return true;
    }
    return false;
  }, [spawnPiece]);

  const handleLineClear = useCallback((rows: number[], isTSpin: boolean, b: number[][]) => {
    const n = rows.length;
    if (!n) return;

    let pts;
    if (isTSpin) {
      const tp = [400, 800, 1200, 1600];
      pts = tp[Math.min(n, 3)] * level;
      setStats(prev => ({ ...prev, tSpin: prev.tSpin + 1 }));
      audioService.playTSpin();
      audioService.playMeow('happy');
      setCatState('shocked');
      const labels = ['T-SPIN ZERO', 'T-SPIN!', 'T-SPIN DOUBLE!', 'T-SPIN TRIPLE!'];
      setSpecialMessage({ text: labels[n] || 'T-SPIN!', color: '#c800ff', shadow: '0 0 16px #c800ff' });
    } else {
      const base = [0, 100, 300, 500, 800];
      pts = base[Math.min(n, 4)] * level;
      if (n >= 4) {
        setStats(prev => ({ ...prev, tetris: prev.tetris + 1 }));
        audioService.playTetris();
        audioService.playMeow('happy');
        setCatState('cool');
        setSpecialMessage({ text: '✦ TETRIS! ✦', color: '#ffd700', shadow: '0 0 16px #ffd700' });
      } else {
        audioService.playClear(n);
        if (n > 1) {
          audioService.playMeow('short');
          setCatState('happy');
        }
      }
    }

    const cbonus = combo > 1 ? Math.floor(pts * 0.5 * (combo - 1)) : 0;
    const newScore = score + pts + cbonus;
    const newLines = lines + n;
    const newCombo = combo + 1;

    setScore(newScore);
    setLines(newLines);
    setCombo(newCombo);
    setStats(prev => ({ ...prev, maxCombo: Math.max(prev.maxCombo, newCombo - 1) }));
    
    let megaBonusTriggered = false;

    if (newCombo > 2) {
      setComboMessage(`${newCombo - 1} COMBO!`);
      audioService.playCombo(newCombo - 1);
      setIsShaking(true);
      setIsFlashing(true);
      setTimeout(() => {
        setIsShaking(false);
        setIsFlashing(false);
      }, 200);
      
      megaBonusTriggered = checkMegaBonus(newCombo);

      // Add extra burst particles for high combos
      if (newCombo > 4) {
        for (let i = 0; i < 20; i++) {
          particles.current.push({
            x: (COLS / 2) * BLOCK_SIZE + (Math.random() - 0.5) * 100,
            y: (ROWS / 2) * BLOCK_SIZE + (Math.random() - 0.5) * 100,
            vx: (Math.random() - 0.5) * 15,
            vy: (Math.random() - 0.5) * 15,
            color: '#ffd700',
            life: 1,
            decay: 0.02,
            sz: 5 + Math.random() * 5
          });
        }
      }
    }

    const newBoard = b.map(row => [...row]);
    rows.sort((a, b) => b - a).forEach(r => {
      newBoard.splice(r, 1);
      newBoard.unshift(Array(COLS).fill(0));
    });

    if (newBoard.every(row => row.every(v => !v))) {
      setStats(prev => ({ ...prev, perfectClear: prev.perfectClear + 1 }));
      setScore(s => s + 2000 * level);
      audioService.playPerfect();
      audioService.playMeow('long');
      setCatState('cool');
      setSpecialMessage({ text: '✨ PERFECT CLEAR! ✨', color: '#ffd700', shadow: '0 0 20px #ffd700, 0 0 40px #ff8c00' });
    }

    setBoard(newBoard);

    const nl = Math.min(MAX_LEVEL, Math.floor(newLines / 10) + 1);
    
    // Trigger ending ONLY when 100 lines are cleared
    if (newLines >= 100) {
      setLevel(MAX_LEVEL);
      audioService.playLevelUp();
      setLevelUpMessage('★ MISSION COMPLETE! ★');
      setWaiting(true);
      
      setTimeout(() => {
        onShowEnding?.();
      }, 3000);
    } else if (nl !== level) {
      // Handle normal level up, including reaching Level 10 at 90 lines
      setLevel(nl);
      audioService.playLevelUp();
      setLevelUpMessage(nl === MAX_LEVEL ? '★ MAX LEVEL! ★' : `LEVEL ${nl}! 🎉`);
      // Removed setWaiting(true) to allow continuous play
    }

    return megaBonusTriggered;
  }, [level, score, lines, combo, onShowEnding, spawnPiece, checkMegaBonus]);

  const lockPiece = useCallback((p: Piece, b: number[][]) => {
    let mergedBoard = merge(p, b);
    
    // Special Block Logic
    if (p.id >= 9) {
      const x = p.x;
      const y = p.y;
      const newBoard = mergedBoard.map(row => [...row]);
      audioService.playMeow('surprised');
      setCatState('shocked');
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 200);

      if (p.id === 9) { // Vertical Clear
        for (let r = 0; r < ROWS; r++) newBoard[r][x] = 0;
        // Gravity for column
        for (let r = ROWS - 1; r >= 0; r--) {
          if (newBoard[r][x] === 0) {
            for (let k = r - 1; k >= 0; k--) {
              if (newBoard[k][x] !== 0) {
                newBoard[r][x] = newBoard[k][x];
                newBoard[k][x] = 0;
                break;
              }
            }
          }
        }
        setScore(s => s + 500);
        const nc = combo + 1;
        setCombo(nc);
        const isMegaBonus = checkMegaBonus(nc);
        if (!isMegaBonus) {
          setBoard(newBoard);
          spawnPiece();
        }
        return;
      } else if (p.id === 10) { // Horizontal Clear
        const isMegaBonus = handleLineClear([y], false, mergedBoard);
        if (!isMegaBonus) spawnPiece();
        return;
      } else if (p.id === 11) { // Explosion 3x3
        for (let r = y - 1; r <= y + 1; r++) {
          for (let c = x - 1; c <= x + 1; c++) {
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) newBoard[r][c] = 0;
          }
        }
        // Gravity for affected columns
        for (let c = x - 1; c <= x + 1; c++) {
          if (c < 0 || c >= COLS) continue;
          for (let r = ROWS - 1; r >= 0; r--) {
            if (newBoard[r][c] === 0) {
              for (let k = r - 1; k >= 0; k--) {
                if (newBoard[k][c] !== 0) {
                  newBoard[r][c] = newBoard[k][c];
                  newBoard[k][c] = 0;
                  break;
                }
              }
            }
          }
        }
        setScore(s => s + 800);
        const nc = combo + 1;
        setCombo(nc);
        const isMegaBonus = checkMegaBonus(nc);
        if (!isMegaBonus) {
          setBoard(newBoard);
          spawnPiece();
        }
        return;
      }
      setBoard(newBoard);
      spawnPiece();
      return;
    }

    const tspin = detectTSpin(p, mergedBoard);
    audioService.playLand();
    const full = findFull(mergedBoard);

    if (full.length) {
      spawnParticles(full, mergedBoard);
      clearingStartTime.current = performance.now();
      setIsClearing(true);
      setClearingRows(full);
      setWaiting(true);
      setTimeout(() => {
        const isMegaBonus = handleLineClear(full, tspin, mergedBoard);
        setIsClearing(false);
        setClearingRows([]);
        if (!isMegaBonus) {
          setWaiting(false);
          spawnPiece();
        }
      }, 400);
    } else {
      setCombo(0);
      setBoard(mergedBoard);
      spawnPiece();
    }
  }, [detectTSpin, handleLineClear, spawnPiece, checkMegaBonus, combo]);

  const drop = useCallback(() => {
    if (!piece || paused || gameOver || waiting) return;
    idleTimer.current = 0;
    if (catState === 'boredom') setCatState('idle');
    if (!collide({ ...piece, y: piece.y + 1 }, board)) {
      setPiece(prev => prev ? { ...prev, y: prev.y + 1 } : null);
      lastMoveWasRotation.current = false;
    } else {
      lockPiece(piece, board);
    }
    dropCounter.current = 0;
  }, [piece, board, paused, gameOver, waiting, nextQueue]);

  const hardDrop = () => {
    if (!piece || paused || gameOver || waiting) return;
    idleTimer.current = 0;
    if (catState === 'boredom') setCatState('idle');
    let newY = piece.y;
    while (!collide({ ...piece, y: newY + 1 }, board)) newY++;
    const finalPiece = { ...piece, y: newY };
    setPiece(finalPiece);
    audioService.playHardDrop();
    lockPiece(finalPiece, board);
  };

  const move = (dir: number) => {
    if (!piece || paused || gameOver || waiting) return;
    idleTimer.current = 0;
    if (catState === 'boredom') setCatState('idle');
    if (!collide({ ...piece, x: piece.x + dir }, board)) {
      setPiece(prev => prev ? { ...prev, x: prev.x + dir } : null);
      audioService.playMove();
      lastMoveWasRotation.current = false;
    }
  };

  const rotate = () => {
    if (!piece || paused || gameOver || waiting) return;
    idleTimer.current = 0;
    if (catState === 'boredom') setCatState('idle');
    const rotated = tryRotate(piece, board);
    if (rotated) {
      setPiece(rotated);
      audioService.playRotate();
      lastMoveWasRotation.current = true;
    }
  };

  // Rendering
  const drawBlock = (ctx: CanvasRenderingContext2D, x: number, y: number, cid: number, sz = BLOCK_SIZE) => {
    const color = COLORS[cid];
    const px = x * sz;
    const py = y * sz;
    const pad = 1;
    const b = sz * 0.12; // bevel size

    // Base color
    ctx.fillStyle = color;
    ctx.fillRect(px + pad, py + pad, sz - pad * 2, sz - pad * 2);

    // Top & Left Highlight (Bevel)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.moveTo(px + pad, py + pad);
    ctx.lineTo(px + sz - pad, py + pad);
    ctx.lineTo(px + sz - pad - b, py + pad + b);
    ctx.lineTo(px + pad + b, py + pad + b);
    ctx.lineTo(px + pad + b, py + sz - pad - b);
    ctx.lineTo(px + pad, py + sz - pad);
    ctx.closePath();
    ctx.fill();

    // Bottom & Right Shadow (Bevel)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.moveTo(px + sz - pad, py + sz - pad);
    ctx.lineTo(px + pad, py + sz - pad);
    ctx.lineTo(px + pad + b, py + sz - pad - b);
    ctx.lineTo(px + sz - pad - b, py + sz - pad - b);
    ctx.lineTo(px + sz - pad - b, py + pad + b);
    ctx.lineTo(px + sz - pad, py + pad);
    ctx.closePath();
    ctx.fill();

    // Subtle inner border for a cleaner look
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(px + pad + b, py + pad + b, sz - pad * 2 - b * 2, sz - pad * 2 - b * 2);

    // Special Cat Block Type Indicator
    if (cid >= 9) {
      ctx.save();
      ctx.translate(px, py);
      
      // Type Indicator
      ctx.fillStyle = cid === 10 ? 'black' : 'white';
      ctx.font = `bold ${sz * 0.5}px Arial`;
      ctx.textAlign = 'center';
      const typeText = cid === 9 ? '↕' : cid === 10 ? '↔' : '✹';
      ctx.fillText(typeText, sz * 0.5, sz * 0.7);

      ctx.restore();
    }
  };

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.022)';
    for (let r = 0; r < ROWS; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * BLOCK_SIZE); ctx.lineTo(COLS * BLOCK_SIZE, r * BLOCK_SIZE); ctx.stroke();
    }
    for (let c = 0; c < COLS; c++) {
      ctx.beginPath(); ctx.moveTo(c * BLOCK_SIZE, 0); ctx.lineTo(c * BLOCK_SIZE, ROWS * BLOCK_SIZE); ctx.stroke();
    }

    // Board
    board.forEach((row, r) => {
      if (clearingRows.includes(r)) {
        if (isClearing) {
          const elapsed = performance.now() - clearingStartTime.current;
          const alpha = Math.max(0, 1 - elapsed / 400);
          ctx.save();
          ctx.globalAlpha = alpha;
          row.forEach((v, c) => {
            if (v) drawBlock(ctx, c, r, v);
          });
          ctx.restore();
        }
        return;
      }
      row.forEach((v, c) => {
        if (v) drawBlock(ctx, c, r, v);
      });
    });

    // Clearing Effect
    if (isClearing) {
      const elapsed = performance.now() - clearingStartTime.current;
      const alpha = Math.max(0, 1 - elapsed / 400);
      
      // Flash effect: brighter at the start
      const flashAlpha = elapsed < 100 ? 0.9 : Math.max(0, 0.9 - (elapsed - 100) / 300);
      
      clearingRows.forEach(r => {
        // Initial flash then gradual disappearance
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
        ctx.fillRect(0, r * BLOCK_SIZE, COLS * BLOCK_SIZE, BLOCK_SIZE);
      });
    }

    // Ghost
    if (ghostVisible && piece) {
      const g = { ...piece };
      while (!collide({ ...g, y: g.y + 1 }, board)) g.y++;
      g.shape.forEach((row, r) => {
        row.forEach((v, c) => {
          if (v) {
            ctx.fillStyle = 'rgba(255,255,255,0.07)';
            ctx.fillRect((g.x + c) * BLOCK_SIZE + 1, (g.y + r) * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.strokeRect((g.x + c) * BLOCK_SIZE + 1, (g.y + r) * BLOCK_SIZE + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
          }
        });
      });
    }

    // Piece
    if (piece) {
      piece.shape.forEach((row, r) => {
        row.forEach((v, c) => {
          if (v) drawBlock(ctx, piece.x + c, piece.y + r, piece.id);
        });
      });
    }

    // Particles
    particles.current = particles.current.filter(p => p.life > 0);
    particles.current.forEach(p => {
      p.x += p.vx; p.y += p.vy; 
      p.vy += 0.2;
      p.life -= p.decay;
      
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
      ctx.restore();
    });

    // Falling Blocks (Game Over / Level Up Animation)
    fallingBlocks.current = fallingBlocks.current.filter(b => b.alpha > 0);
    fallingBlocks.current.forEach(b => {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.35; // Gravity
      b.scale += 0.15; // Even faster scale for dramatic 3D pop
      b.alpha -= 0.003; // Even slower fade for maximum impact
      b.rotation += b.rv;

      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      
      // Perspective simulation: as it gets closer, it moves "down" and "out" faster
      const progress = (b.scale - 1);
      const yOffset = progress * 250;
      const xOffset = (b.x - (COLS * BLOCK_SIZE / 2)) * progress * 0.5;
      
      ctx.translate(b.x + BLOCK_SIZE / 2 + xOffset, b.y + BLOCK_SIZE / 2 + yOffset);
      ctx.rotate(b.rotation);
      ctx.scale(b.scale, b.scale);
      
      // 3D Shadow/Glow
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 20 * b.scale;
      
      drawBlock(ctx, -0.5, -0.5, b.cid);
      ctx.restore();
    });
  }, [board, piece, ghostVisible, isClearing, clearingRows]);

  // Game Loop
  const animate = useCallback((time: number) => {
    const dt = time - (lastTime.current || time);
    lastTime.current = time;

    if (!gameOver && !waiting && !paused) {
      dropCounter.current += dt;
      
      // Dynamic speed calculation
      // Level 1: 0.9s, Level 2-9: gradual decrease to 0.2s
      // Level 10: 0.2s -> 0.15s (200ms -> 150ms) as user clears lines 90-100
      let currentSpeed = LEVEL_SPEEDS[level] || 1000;
      if (level === MAX_LEVEL) {
        const linesInLevel = Math.max(0, Math.min(10, lines - 90));
        currentSpeed = 200 - (linesInLevel * 5);
      }

      if (dropCounter.current >= currentSpeed) {
        drop();
      }
    }
    
    draw();
    requestRef.current = requestAnimationFrame(animate);
  }, [gameOver, waiting, paused, level, lines, drop, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  useEffect(() => {
    nextQueue.forEach((p, i) => {
      const ctx = nextCanvasRefs[i].current?.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, 104, i === 0 ? 72 : 58);
      const sz = i === 0 ? 20 : 16;
      const ox = Math.floor((104 / sz - p.shape[0].length) / 2);
      const oy = Math.floor(((i === 0 ? 72 : 58) / sz - p.shape.length) / 2);
      p.shape.forEach((row, r) => {
        row.forEach((v, c) => {
          if (v) drawBlock(ctx, ox + c, oy + r, p.id, sz);
        });
      });
    });
  }, [nextQueue]);

  const togglePause = () => {
    setPaused(p => {
      if (!p) audioService.pauseBGM();
      else audioService.resumeBGM();
      return !p;
    });
  };

  const startLevel = async () => {
    await audioService.init();
    setWaiting(false);
    setCatState('idle');
    lastTime.current = performance.now();
    audioService.startBGM();
  };

  const restartGame = useCallback(() => {
    audioService.stopBGM();
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
    setScore(0);
    setLevel(1);
    setLines(0);
    setCombo(0);
    setGameOver(false);
    setPaused(false);
    setWaiting(true);
    setCatState('idle');
    setStats({ tetris: 0, tSpin: 0, perfectClear: 0, maxCombo: 0 });
    setHasCheckedRank(false);
    setRankResult(null);
    particles.current = [];
    fallingBlocks.current = [];
    
    const first = randPiece();
    const q = [randPiece(), randPiece(), randPiece()];
    setPiece(first);
    setNextQueue(q);
  }, [randPiece]);

  // Controls
  const controlsRef = useRef({ move, drop, rotate, hardDrop, togglePause, setGhostVisible, startLevel, restartGame });
  useEffect(() => {
    controlsRef.current = { move, drop, rotate, hardDrop, togglePause, setGhostVisible, startLevel, restartGame };
  }, [move, drop, rotate, hardDrop, togglePause, setGhostVisible, startLevel, restartGame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { move, drop, rotate, hardDrop, togglePause, setGhostVisible, startLevel, restartGame } = controlsRef.current;
      
      if (waiting && !gameOver) {
        if (e.code === 'Space') {
          e.preventDefault();
          startLevel();
        }
        return;
      }
      if (gameOver) {
        if (e.code === 'Space') restartGame();
        return;
      }
      
      switch (e.code) {
        case 'ArrowLeft': move(-1); break;
        case 'ArrowRight': move(1); break;
        case 'ArrowDown': drop(); break;
        case 'ArrowUp': rotate(); break;
        case 'Space': e.preventDefault(); hardDrop(); break;
        case 'KeyP': togglePause(); break;
        case 'KeyV': setGhostVisible(v => !v); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, waiting]);

  // Cat Reaction Logic
  useEffect(() => {
    if (gameOver) {
      if (catState !== 'sad' && catState !== 'pushing') setCatState('sad');
      return;
    }
    if (paused) {
      if (catState !== 'boredom') setCatState('boredom');
      return;
    }
    if (waiting) {
      if (catState !== 'idle') setCatState('idle');
      return;
    }

    // Check if board is getting full
    const isFull = board.some((row, r) => r < 8 && row.some(v => v !== 0));
    const isTempState = ['happy', 'shocked', 'cool', 'angry', 'pushing'].includes(catState);

    if (!isTempState) {
      if (isFull && catState !== 'serious') {
        setCatState('serious');
      } else if (!isFull && catState === 'serious') {
        setCatState('idle');
      }
    }

    // Reset temporary states after a delay
    if (isTempState) {
      const timer = setTimeout(() => {
        setCatState(isFull ? 'serious' : 'idle');
      }, 2000);
      return () => clearTimeout(timer);
    }

    // Boredom timer
    if (!paused && !waiting && !gameOver) {
      const interval = setInterval(() => {
        idleTimer.current += 1;
        if (idleTimer.current >= 10 && catState === 'idle') {
          setCatState('boredom');
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [board, gameOver, paused, waiting, catState]);

  return (
    <div className={cn(
      "min-h-screen flex items-center justify-center p-4 transition-all duration-1000", 
      THEMES.bg[level],
      isFlashing && "brightness-150 saturate-150"
    )}>
      {/* Back Button */}
      <button 
        onClick={onBack}
        className="fixed top-6 left-6 p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-all group z-50"
      >
        <ChevronRight size={24} className="rotate-180 text-gray-400 group-hover:text-white transition-colors" />
      </button>

      <div className="flex flex-col lg:flex-row gap-6 items-start max-w-6xl w-full">
        
        {/* Left Panel */}
        <div className="flex flex-col gap-3 w-full lg:w-40">
          <div className="mb-2 lg:mb-4 flex justify-center lg:justify-start">
            <CatCharacter state={catState} />
          </div>
          <PanelBox title="점수" value={score.toLocaleString()} level={level} large />
          <PanelBox title="레벨" value={level.toString()} level={level}>
            <div className="w-full bg-[#0a0a1a] rounded-full h-1.5 mt-2 overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-[#00d4ff] to-[#ffd700]"
                initial={{ width: 0 }}
                animate={{ width: `${level >= MAX_LEVEL ? 100 : Math.min(100, (lines - (level - 1) * 10) * 10)}%` }}
              />
            </div>
            {level >= MAX_LEVEL && <div className="text-[10px] text-[#ffd700] text-center mt-1 font-bold animate-pulse">★ MAX ★</div>}
          </PanelBox>
          <PanelBox title="줄" value={lines.toString()} level={level} />
          
          <AnimatePresence>
            {combo > 1 && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
              >
                <PanelBox title="콤보" value={(combo - 1).toString()} level={level} color="text-[#ff8c00]">
                  <div className="text-[10px] text-gray-400">COMBO</div>
                </PanelBox>
              </motion.div>
            )}
          </AnimatePresence>

          <div className={cn("bg-[#16213e] border rounded-xl p-3 shadow-lg transition-all duration-1000", THEMES.border[level])}>
            <h3 className={cn("text-[10px] uppercase tracking-widest mb-2 font-bold", THEMES.text[level])}>
              랭킹 (TOP 10)
            </h3>
            <div className="flex flex-col gap-1">
              {leaderboard.length === 0 ? (
                <div className="text-[10px] text-gray-500 text-center py-2">기록 없음</div>
              ) : (
                leaderboard.map((entry, i) => (
                  <div key={i} className="flex justify-between items-center text-[11px] border-b border-white/5 pb-1 last:border-0">
                    <span className={cn("font-bold w-5", i === 0 ? "text-[#ffd700]" : i === 1 ? "text-gray-300" : i === 2 ? "text-[#cd7f32]" : "text-gray-500")}>
                      {i + 1}
                    </span>
                    <span className="flex-1 text-center tracking-tighter truncate px-1">{entry.name}</span>
                    <div className="text-right">
                      <span className="font-mono font-bold block leading-none">{entry.score.toLocaleString()}</span>
                      <span className="text-[8px] text-gray-500 uppercase">Lv.{entry.level || 1}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Game Canvas Container */}
        <motion.div 
          animate={isShaking ? {
            x: [0, -5, 5, -5, 5, 0],
            y: [0, 5, -5, 5, -5, 0]
          } : {}}
          transition={{ duration: 0.2 }}
          className="relative group flex items-end gap-2"
        >
          <div className="relative">
            <canvas 
              ref={canvasRef} 
              width={COLS * BLOCK_SIZE} 
              height={ROWS * BLOCK_SIZE}
              className={cn("bg-[#0a0a1a] border-2 rounded-sm transition-all duration-1000", THEMES.border[level], THEMES.glow[level])}
            />
            {isFlashing && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.4, 0] }}
                className="absolute inset-0 bg-white pointer-events-none z-20 rounded-sm"
              />
            )}
          </div>

          {/* Overlays */}
          <AnimatePresence>
            {paused && !gameOver && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center z-20"
              >
                <div className="bg-[#16213e] p-8 rounded-2xl border-2 border-[#00d4ff] shadow-[0_0_30px_rgba(0,212,255,0.4)] w-64">
                  <h2 className="text-2xl font-bold text-[#00d4ff] mb-6 text-center">PAUSED</h2>
                  
                  <div className="space-y-4 mb-8">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">배경음</span>
                      <button 
                        onClick={() => {
                          const next = !bgmOn;
                          setBgmOn(next);
                          audioService.toggleBGM(next);
                        }}
                        className={cn(
                          "px-4 py-1 rounded-full text-[10px] font-black transition-all",
                          bgmOn ? "bg-[#00d4ff] text-black shadow-[0_0_10px_rgba(0,212,255,0.5)]" : "bg-gray-800 text-gray-500"
                        )}
                      >
                        {bgmOn ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">효과음</span>
                      <button 
                        onClick={() => {
                          const next = !sfxOn;
                          setSfxOn(next);
                          audioService.toggleSFX(next);
                        }}
                        className={cn(
                          "px-4 py-1 rounded-full text-[10px] font-black transition-all",
                          sfxOn ? "bg-[#00d4ff] text-black shadow-[0_0_10px_rgba(0,212,255,0.5)]" : "bg-gray-800 text-gray-500"
                        )}
                      >
                        {sfxOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  <button 
                    onClick={togglePause}
                    className="w-full flex items-center justify-center gap-2 bg-[#00d4ff] text-black px-6 py-2 rounded-lg font-bold hover:scale-105 transition-transform"
                  >
                    <Play size={18} /> 계속하기
                  </button>
                </div>
              </motion.div>
            )}

            {waiting && !gameOver && !isClearing && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 rounded-sm"
              >
                <div className="text-center">
                  <div className="text-[#00d4ff] text-[10px] tracking-[0.3em] uppercase mb-1">LEVEL {level}</div>
                  <h1 className="text-5xl font-black text-white mb-4 tracking-tighter shadow-blue-500/50 drop-shadow-lg">CATRIS</h1>
                  <div className="flex gap-1 justify-center mb-6">
                    {Array.from({ length: MAX_LEVEL }).map((_, i) => (
                      <div key={i} className={cn("w-2 h-2 rounded-full", i < level ? "bg-[#00d4ff]" : "bg-gray-800")} />
                    ))}
                  </div>
                  <button 
                    onClick={startLevel}
                    className="group relative px-10 py-3 bg-gradient-to-r from-[#0078d4] to-[#00d4ff] rounded-xl font-bold text-lg tracking-widest overflow-hidden transition-all hover:scale-105 active:scale-95"
                  >
                    <span className="relative z-10">START</span>
                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  </button>
                  <p className="text-[10px] text-gray-500 mt-4 uppercase tracking-widest">Space to start</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Messages */}
          <AnimatePresence>
            {specialMessage && (
              <motion.div 
                key={specialMessage.text}
                initial={{ opacity: 0, y: 20, scale: 0.5 }}
                animate={{ opacity: 1, y: -40, scale: 1.2 }}
                exit={{ opacity: 0 }}
                onAnimationComplete={() => setSpecialMessage(null)}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 font-black text-xl whitespace-nowrap z-30 pointer-events-none"
                style={{ color: specialMessage.color, textShadow: specialMessage.shadow }}
              >
                {specialMessage.text}
              </motion.div>
            )}
            {comboMessage && (
              <motion.div 
                key={comboMessage}
                initial={{ opacity: 0, scale: 0, rotate: -20 }}
                animate={{ 
                  opacity: 1, 
                  scale: [1, 1.5, 1.2], 
                  rotate: [0, 10, -5, 0],
                  y: -100 
                }}
                exit={{ opacity: 0, scale: 2, y: -200 }}
                onAnimationComplete={() => setComboMessage(null)}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#ff8c00] font-black text-6xl whitespace-nowrap z-40 pointer-events-none italic"
                style={{ 
                  textShadow: '0 0 20px #ff8c00, 0 0 40px #ff0000',
                  WebkitTextStroke: '2px white'
                }}
              >
                {comboMessage}
              </motion.div>
            )}
            {levelUpMessage && (
              <motion.div 
                key={levelUpMessage}
                initial={{ opacity: 0, scale: 2 }}
                animate={{ opacity: 1, scale: 1, y: -100 }}
                exit={{ opacity: 0 }}
                onAnimationComplete={() => setLevelUpMessage(null)}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 text-[#ffd700] font-black text-3xl whitespace-nowrap z-30 pointer-events-none drop-shadow-[0_0_15px_rgba(255,215,0,0.5)]"
              >
                {levelUpMessage}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Right Panel */}
        <div className="flex flex-col gap-3 w-full lg:w-44">
          <div className={cn("bg-[#16213e] border rounded-xl p-3 shadow-lg transition-all duration-1000", THEMES.border[level])}>
            <h3 className={cn("text-[10px] uppercase tracking-widest mb-3 font-bold", THEMES.text[level])}>다음 블록</h3>
            <div className="flex flex-col gap-2">
              <canvas ref={nextCanvasRefs[0]} width={104} height={72} className="bg-[#0a0a1a] rounded border border-white/5" />
              <canvas ref={nextCanvasRefs[1]} width={104} height={58} className="bg-[#0a0a1a] rounded border border-white/5 opacity-60" />
              <canvas ref={nextCanvasRefs[2]} width={104} height={58} className="bg-[#0a0a1a] rounded border border-white/5 opacity-30" />
            </div>
          </div>

          <div className={cn("bg-[#16213e] border rounded-xl p-3 shadow-lg transition-all duration-1000", THEMES.border[level])}>
            <h3 className={cn("text-[10px] uppercase tracking-widest mb-2 font-bold", THEMES.text[level])}>통계</h3>
            <StatRow label="테트리스" value={stats.tetris} gold />
            <StatRow label="T-스핀" value={stats.tSpin} />
            <StatRow label="퍼펙트" value={stats.perfectClear} gold />
            <StatRow label="최대 콤보" value={stats.maxCombo} />
          </div>

          <div className={cn("bg-[#16213e] border rounded-xl p-3 shadow-lg transition-all duration-1000", THEMES.border[level])}>
            <h3 className={cn("text-[10px] uppercase tracking-widest mb-3 font-bold", THEMES.text[level])}>설정</h3>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">배경음</span>
                <button 
                  onClick={() => {
                    const next = !bgmOn;
                    setBgmOn(next);
                    audioService.toggleBGM(next);
                  }}
                  className={cn(
                    "px-3 py-1 rounded-full text-[8px] font-black transition-all",
                    bgmOn ? "bg-[#00d4ff] text-black shadow-[0_0_10px_rgba(0,212,255,0.5)]" : "bg-gray-800 text-gray-500"
                  )}
                >
                  {bgmOn ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">효과음</span>
                <button 
                  onClick={() => {
                    const next = !sfxOn;
                    setSfxOn(next);
                    audioService.toggleSFX(next);
                  }}
                  className={cn(
                    "px-3 py-1 rounded-full text-[8px] font-black transition-all",
                    sfxOn ? "bg-[#00d4ff] text-black shadow-[0_0_10px_rgba(0,212,255,0.5)]" : "bg-gray-800 text-gray-500"
                  )}
                >
                  {sfxOn ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="h-px bg-white/5 my-1" />
              
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">일시정지</span>
                  <span className="text-[7px] text-gray-600 font-bold uppercase tracking-tighter">[P] KEY</span>
                </div>
                <button 
                  onClick={togglePause}
                  className={cn(
                    "px-3 py-1 rounded-full text-[8px] font-black transition-all",
                    paused ? "bg-red-500 text-white shadow-[0_0_10px_rgba(239,68,68,0.5)]" : "bg-gray-800 text-gray-500"
                  )}
                >
                  {paused ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[9px] text-gray-400 uppercase tracking-widest font-bold">가이드</span>
                  <span className="text-[7px] text-gray-600 font-bold uppercase tracking-tighter">[V] KEY</span>
                </div>
                <button 
                  onClick={() => setGhostVisible(v => !v)}
                  className={cn(
                    "px-3 py-1 rounded-full text-[8px] font-black transition-all",
                    ghostVisible ? "bg-[#ffd700] text-black shadow-[0_0_10px_rgba(255,215,0,0.5)]" : "bg-gray-800 text-gray-500"
                  )}
                >
                  {ghostVisible ? 'ON' : 'OFF'}
                </button>
              </div>

            </div>
          </div>

          <button 
            onClick={restartGame}
            className="w-full py-3 bg-gradient-to-br from-[#0f3460] to-[#0078d4] text-white rounded-xl font-bold text-sm tracking-widest hover:opacity-90 transition-opacity shadow-lg"
          >
            새 게임
          </button>
        </div>
      </div>

      {/* Game Over Overlay */}
      <AnimatePresence>
        {gameOver && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          >
            <div className="text-center p-8 bg-[#16213e] rounded-[2rem] border-2 border-white/10 shadow-2xl max-w-sm w-full mx-4">
              <h2 className="text-4xl font-black text-white mb-2 tracking-tighter">GAME OVER</h2>
              <p className="text-gray-400 uppercase tracking-widest text-[10px] mb-8">Better luck next time, human</p>
              
              {rankResult ? (
                <motion.div 
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="mb-8 p-6 bg-gradient-to-br from-[#ffd700]/20 to-[#ff8c00]/20 rounded-3xl border-2 border-[#ffd700]/30 shadow-[0_0_30px_rgba(255,215,0,0.2)]"
                >
                  <Trophy className="mx-auto text-[#ffd700] mb-3" size={48} />
                  <p className="text-[#ffd700] font-black text-2xl mb-1">{rankResult.msg}</p>
                  <p className="text-white font-bold text-lg">랭킹 {rankResult.rank}위 달성!</p>
                  <p className="text-[#ffd700]/70 text-[10px] uppercase tracking-widest mt-2">자동으로 랭킹에 등록되었습니다</p>
                </motion.div>
              ) : (
                <div className="mb-8 p-6 bg-white/5 rounded-3xl border border-white/10">
                  <p className="text-gray-400 text-sm mb-1">최종 점수</p>
                  <p className="text-3xl font-black text-white tracking-tighter">{score.toLocaleString()}</p>
                </div>
              )}

              <div className="space-y-3">
                <button 
                  onClick={restartGame}
                  className="w-full py-4 bg-gradient-to-r from-[#00d4ff] to-[#0078d4] text-white rounded-2xl font-black text-lg tracking-widest hover:shadow-[0_0_20px_rgba(0,212,255,0.3)] transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <RotateCcw size={20} />
                  다시 시작
                </button>
                <button 
                  onClick={onBack}
                  className="w-full py-4 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-lg border border-white/10 transition-all active:scale-95"
                >
                  메인으로
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed bottom-4 left-0 right-0 text-center text-gray-600 text-[9px] font-bold uppercase tracking-widest pointer-events-none">
        Copyright 2026. 싱싱핏트 All right reserved.
      </div>
    </div>
  );
};

const PanelBox: React.FC<{ title: string; value: string; level: number; children?: React.ReactNode; large?: boolean; color?: string }> = ({ title, value, level, children, large, color }) => (
  <div className={cn("bg-[#16213e] border rounded-xl p-3 shadow-lg transition-all duration-1000", THEMES.border[level])}>
    <h3 className={cn("text-[9px] uppercase tracking-[0.2em] mb-1 font-bold", THEMES.text[level])}>{title}</h3>
    <div className={cn("font-black tracking-tighter leading-none", large ? "text-3xl" : "text-xl", color || "text-white")}>{value}</div>
    {children}
  </div>
);

const StatRow: React.FC<{ label: string; value: number; gold?: boolean }> = ({ label, value, gold }) => (
  <div className="flex justify-between items-center py-1 border-b border-white/5 last:border-0 text-[10px]">
    <span className="text-gray-500">{label}</span>
    <span className={cn("font-mono font-bold", gold ? "text-[#ffd700]" : "text-white")}>{value}</span>
  </div>
);

export default Tetris;
