// Basic setup test to verify the testing framework is working

import { describe, it, expect } from 'vitest';
import { CoinSide, GameMode } from '../../src/interfaces/game';
import { TerminalCLIInterface } from '../../src/cli/interface';
import { Configuration } from '../../src/interfaces/storage';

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

describe('TerminalCLIInterface input sanitization', () => {
  const config: Configuration = {
    animationSpeed: 'normal',
    customHeads: 'HEADS',
    customTails: 'TAILS',
    colorEnabled: false,
    soundEnabled: false
  };

  const sanitize = (input: string): string => {
    const cli = new TerminalCLIInterface(config);
    try {
      return (cli as unknown as { sanitizeInput(input: string): string }).sanitizeInput(input);
    } finally {
      cli.close();
    }
  };

  it('preserves ordinary CLI input', () => {
    expect(sanitize('heads-123 yes/no')).toBe('heads-123 yes/no');
  });

  it('removes control characters while preserving newline and tab', () => {
    expect(sanitize('hi\x00\x08\n\tthere\x7F')).toBe('hi\n\tthere');
  });

  it('escapes HTML-sensitive characters', () => {
    expect(sanitize('<script src="x" onload=`run()`>')).toBe(
      '&lt;script src=&quot;x&quot; onload=&#96;run()&#96;&gt;'
    );
  });

  it('truncates input before escaping', () => {
    expect(sanitize(`${'a'.repeat(1000)}<script>`)).toBe('a'.repeat(1000));
  });
});
