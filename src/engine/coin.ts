import { CoinSide, CoinResult } from '../interfaces/game.js';
import { GameError, ErrorCategory } from '../interfaces/cli.js';

/**
 * Core coin flipping engine that handles randomization and game logic
 */
export class CoinEngine {
  /**
   * Flips a coin and returns the result
   * Uses Math.random() for true randomization
   */
  flip(): CoinResult {
    const randomValue = Math.random();
    const side = randomValue < 0.5 ? CoinSide.HEADS : CoinSide.TAILS;
    
    return {
      side,
      timestamp: new Date()
    };
  }

  /**
   * Validates if a user's guess matches the coin flip result
   * @param guess - The user's guess (heads or tails)
   * @param result - The actual coin flip result
   * @returns true if guess matches result, false otherwise
   */
  validateGuess(guess: CoinSide, result: CoinResult): boolean {
    // Validate inputs
    if (!guess) {
      throw new GameError(
        'Guess is required and cannot be null or undefined',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (!result || !result.side) {
      throw new GameError(
        'Result is required and must have a valid side',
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
    
    if (!Object.values(CoinSide).includes(result.side)) {
      throw new GameError(
        `Invalid result side: "${result.side}". Must be "heads" or "tails"`,
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    return guess === result.side;
  }

  /**
   * Calculates win percentage from wins and total attempts
   * @param wins - Number of correct guesses
   * @param total - Total number of guesses
   * @returns Win percentage as a number between 0 and 100
   */
  calculateWinPercentage(wins: number, total: number): number {
    // Validate inputs
    if (typeof wins !== 'number' || !Number.isInteger(wins) || wins < 0) {
      throw new GameError(
        'Wins must be a non-negative integer',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) {
      throw new GameError(
        'Total must be a non-negative integer',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (wins > total) {
      throw new GameError(
        'Wins cannot be greater than total attempts',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (total === 0) {
      return 0;
    }
    
    return Math.round((wins / total) * 100 * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Generates multiple coin flips for testing randomness
   * @param count - Number of flips to perform
   * @returns Array of coin results
   */
  multipleFlips(count: number): CoinResult[] {
    // Validate input
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) {
      throw new GameError(
        'Count must be a non-negative integer',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (count > 10000) {
      throw new GameError(
        'Count cannot exceed 10,000 to prevent memory issues',
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    const results: CoinResult[] = [];
    for (let i = 0; i < count; i++) {
      results.push(this.flip());
    }
    return results;
  }
}