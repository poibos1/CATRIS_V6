export type Point = { x: number; y: number };

export type Piece = {
  id: number;
  shape: number[][];
  x: number;
  y: number;
  rot: number;
};

export type GameStats = {
  tetris: number;
  tSpin: number;
  perfectClear: number;
  maxCombo: number;
};

export type LeaderboardEntry = {
  id?: string;
  name: string;
  score: number;
  level?: number;
  created_at?: any;
};

export interface BattleState {
  board: (number | null)[][];
  score: number;
  gameOver: boolean;
  garbagePending: number;
}

export interface RoomInfo {
  id: string;
  players: {
    id: string;
    name: string;
    ready: boolean;
  }[];
  status: 'waiting' | 'playing';
}
