// CLI interface definitions

import { CoinResult, GameResult, Statistics } from './game';
import { Configuration } from './storage';

export enum MenuChoice {
  QUICK_FLIP = 'quick_flip',
  GUESSING_GAME = 'guessing_game',
  BEST_OF_X = 'best_of_x',
  STREAK_CHALLENGE = 'streak_challenge',
  VIEW_STATS = 'view_stats',
  SETTINGS = 'settings',
  HELP = 'help',
  QUIT = 'quit'
}

export interface SettingsChange {
  key: string;
  value: any;
}

export enum ErrorCategory {
  INPUT_VALIDATION = 'input_validation',
  FILE_SYSTEM = 'file_system',
  RUNTIME = 'runtime'
}

export class GameError extends Error {
  constructor(
    message: string,
    public category: ErrorCategory,
    public recoverable: boolean = true
  ) {
    super(message);
  }
}

export interface CLIInterface {
  displayWelcome(): void;
  showMainMenu(): Promise<MenuChoice>;
  displayFlipAnimation(result: CoinResult): Promise<void>;
  showGameResult(result: GameResult): void;
  displayStatistics(stats: Statistics): void;
  showSettings(): Promise<SettingsChange>;
  handleError(error: string): void;
}