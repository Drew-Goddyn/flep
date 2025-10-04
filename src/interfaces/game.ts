// Core game interfaces and enums

export enum CoinSide {
  HEADS = 'heads',
  TAILS = 'tails'
}

export enum GameMode {
  QUICK_FLIP = 'quick_flip',
  GUESSING_GAME = 'guessing_game',
  BEST_OF_X = 'best_of_x',
  STREAK_CHALLENGE = 'streak_challenge'
}

export interface CoinResult {
  side: CoinSide;
  timestamp: Date;
}

export interface GameResult {
  correct: boolean;
  guess?: CoinSide;
  result: CoinResult;
  score?: number;
}

export interface GameSession {
  id: string;
  startTime: Date;
  endTime?: Date;
  gameMode: GameMode;
  results: CoinResult[];
  score?: number;
}

export interface Statistics {
  totalFlips: number;
  totalGuesses: number;
  correctGuesses: number;
  winPercentage: number;
  longestStreak: number;
  currentStreak: number;
  lastPlayed: Date;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt?: Date;
}