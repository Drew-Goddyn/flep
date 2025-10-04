import { CoinSide, CoinResult, Statistics, GameSession, GameMode } from '../interfaces/game.js';

/**
 * Manages game statistics and tracking
 */
export class StatisticsManager {
  private statistics: Statistics;

  constructor(initialStats?: Partial<Statistics>) {
    this.statistics = {
      totalFlips: 0,
      totalGuesses: 0,
      correctGuesses: 0,
      winPercentage: 0,
      longestStreak: 0,
      currentStreak: 0,
      lastPlayed: new Date(),
      ...initialStats
    };
  }

  /**
   * Records a coin flip in the statistics
   * @param result - The coin flip result to record
   */
  recordFlip(result: CoinResult): void {
    this.statistics.totalFlips++;
    this.statistics.lastPlayed = result.timestamp;
    this.updateWinPercentage();
  }

  /**
   * Records a guess and updates relevant statistics
   * @param guess - The user's guess
   * @param result - The actual coin flip result
   */
  recordGuess(guess: CoinSide, result: CoinResult): void {
    this.statistics.totalGuesses++;
    this.statistics.lastPlayed = result.timestamp;

    const isCorrect = guess === result.side;
    
    if (isCorrect) {
      this.statistics.correctGuesses++;
      this.statistics.currentStreak++;
      
      if (this.statistics.currentStreak > this.statistics.longestStreak) {
        this.statistics.longestStreak = this.statistics.currentStreak;
      }
    } else {
      this.statistics.currentStreak = 0;
    }

    this.updateWinPercentage();
  }

  /**
   * Gets the current statistics
   * @returns Current statistics object
   */
  getStatistics(): Statistics {
    return { ...this.statistics };
  }

  /**
   * Resets all statistics to initial values
   */
  resetStatistics(): void {
    this.statistics = {
      totalFlips: 0,
      totalGuesses: 0,
      correctGuesses: 0,
      winPercentage: 0,
      longestStreak: 0,
      currentStreak: 0,
      lastPlayed: new Date()
    };
  }

  /**
   * Updates the win percentage based on current correct guesses and total guesses
   */
  private updateWinPercentage(): void {
    if (this.statistics.totalGuesses === 0) {
      this.statistics.winPercentage = 0;
    } else {
      this.statistics.winPercentage = Math.round(
        (this.statistics.correctGuesses / this.statistics.totalGuesses) * 100 * 100
      ) / 100; // Round to 2 decimal places
    }
  }

  /**
   * Loads statistics from a data object
   * @param data - Statistics data to load
   */
  loadStatistics(data: Statistics): void {
    this.statistics = {
      ...data,
      lastPlayed: new Date(data.lastPlayed) // Ensure Date object
    };
  }
}

/**
 * Manages individual game sessions
 */
export class GameSessionManager {
  private currentSession: GameSession | null = null;

  /**
   * Starts a new game session
   * @param gameMode - The type of game being played
   * @returns The new game session
   */
  startSession(gameMode: GameMode): GameSession {
    this.currentSession = {
      id: this.generateSessionId(),
      startTime: new Date(),
      gameMode,
      results: [],
      score: 0
    };

    return this.currentSession;
  }

  /**
   * Adds a coin result to the current session
   * @param result - The coin flip result to add
   */
  addResult(result: CoinResult): void {
    if (!this.currentSession) {
      throw new Error('No active game session');
    }

    this.currentSession.results.push(result);
  }

  /**
   * Updates the score for the current session
   * @param score - The new score value
   */
  updateScore(score: number): void {
    if (!this.currentSession) {
      throw new Error('No active game session');
    }

    this.currentSession.score = score;
  }

  /**
   * Ends the current game session
   * @returns The completed game session
   */
  endSession(): GameSession | null {
    if (!this.currentSession) {
      return null;
    }

    this.currentSession.endTime = new Date();
    const completedSession = this.currentSession;
    this.currentSession = null;

    return completedSession;
  }

  /**
   * Gets the current active session
   * @returns Current session or null if no active session
   */
  getCurrentSession(): GameSession | null {
    return this.currentSession ? { ...this.currentSession } : null;
  }

  /**
   * Generates a unique session ID
   * @returns A unique session identifier
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}