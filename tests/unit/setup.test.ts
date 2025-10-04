// Basic setup test to verify the testing framework is working

import { describe, it, expect } from 'vitest';
import { CoinSide, GameMode } from '../../src/interfaces/game';

describe('Project Setup', () => {
  it('should have correct enum values for CoinSide', () => {
    expect(CoinSide.HEADS).toBe('heads');
    expect(CoinSide.TAILS).toBe('tails');
  });

  it('should have correct enum values for GameMode', () => {
    expect(GameMode.QUICK_FLIP).toBe('quick_flip');
    expect(GameMode.GUESSING_GAME).toBe('guessing_game');
    expect(GameMode.BEST_OF_X).toBe('best_of_x');
    expect(GameMode.STREAK_CHALLENGE).toBe('streak_challenge');
  });

  it('should be able to create Date objects', () => {
    const now = new Date();
    expect(now).toBeInstanceOf(Date);
  });
});