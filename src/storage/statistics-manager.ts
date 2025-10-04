import { Statistics, CoinResult, CoinSide } from '../interfaces/game';
import { DataStorage } from '../interfaces/storage';
import { GameError, ErrorCategory } from '../interfaces/cli';

export class StatisticsManager {
  private static readonly STATS_KEY = 'statistics';
  private statistics: Statistics;
  private dataStorage: DataStorage;

  constructor(dataStorage: DataStorage) {
    this.dataStorage = dataStorage;
    this.statistics = this.getDefaultStatistics();
  }

  /**
   * Returns default statistics structure
   */
  private getDefaultStatistics(): Statistics {
    return {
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
   * Loads statistics from storage
   */
  async loadStatistics(): Promise<void> {
    try {
      const savedStats = await this.dataStorage.load<Statistics>(StatisticsManager.STATS_KEY);
      if (savedStats) {
        // Validate and sanitize loaded statistics
        const validatedStats = this.validateAndSanitizeStats(savedStats);
        this.statistics = validatedStats;
      } else {
        // No saved stats, use defaults and save them
        this.statistics = this.getDefaultStatistics();
        try {
          await this.saveStatistics();
        } catch (saveError) {
          // If we can't save defaults, just continue with them in memory
          console.warn('Could not save default statistics, continuing with in-memory defaults');
        }
      }
    } catch (error) {
      if (error instanceof GameError) {
        console.warn(`Statistics loading failed (${error.category}): ${error.message}`);
        if (!error.recoverable) {
          throw error;
        }
      } else {
        console.warn('Failed to load statistics, using defaults:', error instanceof Error ? error.message : 'Unknown error');
      }
      this.statistics = this.getDefaultStatistics();
    }
  }

  /**
   * Saves current statistics to storage
   */
  private async saveStatistics(): Promise<void> {
    try {
      await this.dataStorage.save(StatisticsManager.STATS_KEY, this.statistics);
    } catch (error) {
      if (error instanceof GameError) {
        if (!error.recoverable) {
          throw new GameError(
            `Cannot save statistics: ${error.message}`,
            error.category,
            false
          );
        }
        console.warn(`Statistics save warning (${error.category}): ${error.message}`);
      } else {
        console.warn('Failed to save statistics:', error instanceof Error ? error.message : 'Unknown error');
      }
    }
  }

  /**
   * Records a coin flip result
   */
  async recordFlip(result: CoinResult): Promise<void> {
    if (!result || !result.side) {
      throw new GameError(
        'Invalid coin result: result and side are required',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    const oldStats = { ...this.statistics };
    
    try {
      this.statistics.totalFlips++;
      this.statistics.lastPlayed = new Date();
      await this.saveStatistics();
    } catch (error) {
      // Rollback changes if save fails
      this.statistics = oldStats;
      throw error;
    }
  }

  /**
   * Records a guess and updates statistics
   */
  async recordGuess(guess: CoinSide, result: CoinResult): Promise<void> {
    if (!guess || !result || !result.side) {
      throw new GameError(
        'Invalid parameters: guess and result with side are required',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (!Object.values(CoinSide).includes(guess)) {
      throw new GameError(
        `Invalid guess: "${guess}". Must be "heads" or "tails"`,
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    const oldStats = { ...this.statistics };
    
    try {
      this.statistics.totalGuesses++;
      this.statistics.totalFlips++;
      
      const isCorrect = guess === result.side;
      
      if (isCorrect) {
        this.statistics.correctGuesses++;
        this.statistics.currentStreak++;
        
        // Update longest streak if current streak is longer
        if (this.statistics.currentStreak > this.statistics.longestStreak) {
          this.statistics.longestStreak = this.statistics.currentStreak;
        }
      } else {
        // Reset current streak on incorrect guess
        this.statistics.currentStreak = 0;
      }

      // Recalculate win percentage
      this.statistics.winPercentage = this.calculateWinPercentage();
      this.statistics.lastPlayed = new Date();
      
      await this.saveStatistics();
    } catch (error) {
      // Rollback changes if save fails
      this.statistics = oldStats;
      throw error;
    }
  }

  /**
   * Calculates win percentage
   */
  private calculateWinPercentage(): number {
    if (this.statistics.totalGuesses === 0) {
      return 0;
    }
    return Math.round((this.statistics.correctGuesses / this.statistics.totalGuesses) * 100);
  }

  /**
   * Gets current statistics
   */
  getStatistics(): Statistics {
    return { ...this.statistics };
  }

  /**
   * Resets all statistics to default values
   */
  async resetStatistics(): Promise<void> {
    this.statistics = this.getDefaultStatistics();
    await this.saveStatistics();
  }

  /**
   * Updates the current streak (used for streak challenges)
   */
  async updateStreak(isCorrect: boolean): Promise<void> {
    if (isCorrect) {
      this.statistics.currentStreak++;
      if (this.statistics.currentStreak > this.statistics.longestStreak) {
        this.statistics.longestStreak = this.statistics.currentStreak;
      }
    } else {
      this.statistics.currentStreak = 0;
    }
    
    this.statistics.lastPlayed = new Date();
    await this.saveStatistics();
  }

  /**
   * Gets formatted statistics for display
   */
  getFormattedStatistics(): string {
    const stats = this.statistics;
    return `
Statistics:
-----------
Total Flips: ${stats.totalFlips}
Total Guesses: ${stats.totalGuesses}
Correct Guesses: ${stats.correctGuesses}
Win Percentage: ${stats.winPercentage}%
Current Streak: ${stats.currentStreak}
Longest Streak: ${stats.longestStreak}
Last Played: ${stats.lastPlayed.toLocaleDateString()}
    `.trim();
  }

  /**
   * Validates and sanitizes loaded statistics
   */
  private validateAndSanitizeStats(stats: any): Statistics {
    const defaults = this.getDefaultStatistics();
    
    // Validate and sanitize each field
    const totalFlips = this.validateNumber(stats.totalFlips, 0) ? stats.totalFlips : defaults.totalFlips;
    const totalGuesses = this.validateNumber(stats.totalGuesses, 0) ? stats.totalGuesses : defaults.totalGuesses;
    const correctGuesses = this.validateNumber(stats.correctGuesses, 0) ? stats.correctGuesses : defaults.correctGuesses;
    const longestStreak = this.validateNumber(stats.longestStreak, 0) ? stats.longestStreak : defaults.longestStreak;
    const currentStreak = this.validateNumber(stats.currentStreak, 0) ? stats.currentStreak : defaults.currentStreak;
    
    // Ensure correctGuesses doesn't exceed totalGuesses
    const validCorrectGuesses = Math.min(correctGuesses, totalGuesses);
    
    // Ensure streaks are reasonable
    const validCurrentStreak = Math.min(currentStreak, totalGuesses);
    const validLongestStreak = Math.max(longestStreak, validCurrentStreak);
    
    // Parse and validate date
    let lastPlayed: Date;
    try {
      lastPlayed = stats.lastPlayed ? new Date(stats.lastPlayed) : defaults.lastPlayed;
      if (isNaN(lastPlayed.getTime())) {
        lastPlayed = defaults.lastPlayed;
      }
    } catch {
      lastPlayed = defaults.lastPlayed;
    }
    
    // Calculate win percentage
    const winPercentage = totalGuesses > 0 ? Math.round((validCorrectGuesses / totalGuesses) * 100) : 0;
    
    return {
      totalFlips,
      totalGuesses,
      correctGuesses: validCorrectGuesses,
      winPercentage,
      longestStreak: validLongestStreak,
      currentStreak: validCurrentStreak,
      lastPlayed
    };
  }

  /**
   * Validates a number field
   */
  private validateNumber(value: any, min: number = 0, max: number = Number.MAX_SAFE_INTEGER): boolean {
    return typeof value === 'number' && 
           !isNaN(value) && 
           isFinite(value) && 
           value >= min && 
           value <= max &&
           Number.isInteger(value);
  }
}