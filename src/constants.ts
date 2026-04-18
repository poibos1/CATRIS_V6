export const COLS = 10;
export const ROWS = 20;
export const BLOCK_SIZE = 30;
export const MAX_LEVEL = 10;

export const LEVEL_SPEEDS: Record<number, number> = {
  1: 900,
  2: 800,
  3: 710,
  4: 620,
  5: 530,
  6: 440,
  7: 360,
  8: 300,
  9: 250,
  10: 200, // Base level 10 speed (before dynamic calculation)
};

export const COLORS: Record<number, string> = {
  1: '#00d4ff', // I
  2: '#ffd700', // O
  3: '#c800ff', // T
  4: '#00ff88', // S
  5: '#ff4444', // Z
  6: '#ff8c00', // J
  7: '#0066ff', // L
  8: '#4a4a4a', // Garbage
  9: '#ff00ff', // Special: Vertical Cat
  10: '#ffffff', // Special: Horizontal Cat
  11: '#ff4500', // Special: Explosion Cat
};

export const SHAPES: Record<number, number[][]> = {
  1: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
  2: [[1, 1], [1, 1]],                                         // O
  3: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],                      // T
  4: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],                      // S
  5: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],                      // Z
  6: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],                      // J
  7: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],                      // L
  9: [[1]],                                                  // Special: Vertical
  10: [[1]],                                                 // Special: Horizontal
  11: [[1]],                                                 // Special: Explosion
};

export const SRS: Record<string, number[][]> = {
  '0>1': [[-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[1, 0], [1, 1], [0, -2], [1, -2]],
};

export const SRS_I: Record<string, number[][]> = {
  '0>1': [[-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export const THEMES: Record<string, string[]> = {
  bg: [
    '',
    'bg-[#1a1a2e]',
    'bg-[#0e2a10]',
    'bg-[#2a100e]',
    'bg-[#0e0e2e]',
    'bg-[#2a240a]',
    'bg-[#082030]',
    'bg-[#220a2e]',
    'bg-[#2e0818]',
    'bg-[#041e1e]',
    'bg-[#1e0404]',
  ],
  border: [
    '',
    'border-[#0f3460]',
    'border-[#155a15]',
    'border-[#5a1515]',
    'border-[#151555]',
    'border-[#5a4a10]',
    'border-[#0f4055]',
    'border-[#3a0f55]',
    'border-[#550f30]',
    'border-[#0f4040]',
    'border-[#550f0f]',
  ],
  glow: [
    '',
    'shadow-[0_0_28px_rgba(0,212,255,0.3)]',
    'shadow-[0_0_28px_rgba(0,255,100,0.3)]',
    'shadow-[0_0_28px_rgba(255,80,80,0.3)]',
    'shadow-[0_0_28px_rgba(100,100,255,0.3)]',
    'shadow-[0_0_28px_rgba(255,200,0,0.3)]',
    'shadow-[0_0_28px_rgba(0,200,255,0.3)]',
    'shadow-[0_0_28px_rgba(200,0,255,0.3)]',
    'shadow-[0_0_28px_rgba(255,0,120,0.3)]',
    'shadow-[0_0_28px_rgba(0,255,200,0.3)]',
    'shadow-[0_0_28px_rgba(255,100,0,0.4)]',
  ],
  text: [
    '',
    'text-[#00d4ff]',
    'text-[#00ff88]',
    'text-[#ff6644]',
    'text-[#8888ff]',
    'text-[#ffd700]',
    'text-[#00ccff]',
    'text-[#cc44ff]',
    'text-[#ff4488]',
    'text-[#00ffcc]',
    'text-[#ff8844]',
  ],
};
