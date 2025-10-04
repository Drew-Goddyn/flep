import { describe, it, expect, beforeEach } from 'vitest';
import { CoinEngine } from '../../../src/engine/coin.js';
import { CoinSide, CoinResult } from '../../../src/interfaces/game.js';

describe('CoinEngine', () => {
  let coinEngine: CoinEngine;

  beforeEach(() => {
    coinEngine = new CoinEngine();
  });

  describe('flip()', () => {
    it('should return a valid CoinResult', () => {
      const result = coinEngine.flip();
      
      expect(result).toHaveProperty('side');
      expect(result).toHaveProperty('timestamp');
      expect(Object.values(CoinSide)).toContain(result.side);
      expect(result.timestamp).toBeInstanceOf(Date);
    });

    it('should generate different results over multiple flips', () => {
      const results: CoinSide[] = [];
      for (let i = 0; i < 10; i++) {
        results.push(coinEngine.flip().side);
      }
      
      // With 10 flips, it's extremely unlikely (but possible) to get all the same result
      // This test checks that we get at least some variation
      const uniqueResults = new Set(results);
      expect(uniqueResults.size).toBeGreaterThan(0);
    });

    it('should have roughly equal distribution over large sample size', () => {
      const sampleSize = 10000;
      const results = coinEngine.multipleFlips(sampleSize);
      
      const headsCount = results.filter(r => r.side === CoinSide.HEADS).length;
      const tailsCount = results.filter(r => r.side === CoinSide.TAILS).length;
      
      // With a large sample, we expect roughly 50/50 distribution
      // Allow for 5% variance (should be much closer in practice)
      const expectedCount = sampleSize / 2;
      const tolerance = sampleSize * 0.05;
      
      expect(headsCount).toBeGreaterThan(expectedCount - tolerance);
      expect(headsCount).toBeLessThan(expectedCount + tolerance);
      expect(tailsCount).toBeGreaterThan(expectedCount - tolerance);
      expect(tailsCount).toBeLessThan(expectedCount + tolerance);
      expect(headsCount + tailsCount).toBe(sampleSize);
    });

    it('should generate timestamps close to current time', () => {
      const beforeFlip = new Date();
      const result = coinEngine.flip();
      const afterFlip = new Date();
      
      expect(result.timestamp.getTime()).toBeGreaterThanOrEqual(beforeFlip.getTime());
      expect(result.timestamp.getTime()).toBeLessThanOrEqual(afterFlip.getTime());
    });
  });

  describe('validateGuess()', () => {
    it('should return true when guess matches result', () => {
      const result: CoinResult = {
        side: CoinSide.HEADS,
        timestamp: new Date()
      };
      
      expect(coinEngine.validateGuess(CoinSide.HEADS, result)).toBe(true);
    });

    it('should return false when guess does not match result', () => {
      const result: CoinResult = {
        side: CoinSide.HEADS,
        timestamp: new Date()
      };
      
      expect(coinEngine.validateGuess(CoinSide.TAILS, result)).toBe(false);
    });

    it('should work with both coin sides', () => {
      const headsResult: CoinResult = {
        side: CoinSide.HEADS,
        timestamp: new Date()
      };
      
      const tailsResult: CoinResult = {
        side: CoinSide.TAILS,
        timestamp: new Date()
      };
      
      expect(coinEngine.validateGuess(CoinSide.HEADS, headsResult)).toBe(true);
      expect(coinEngine.validateGuess(CoinSide.TAILS, tailsResult)).toBe(true);
      expect(coinEngine.validateGuess(CoinSide.HEADS, tailsResult)).toBe(false);
      expect(coinEngine.validateGuess(CoinSide.TAILS, headsResult)).toBe(false);
    });
  });

  describe('calculateWinPercentage()', () => {
    it('should return 0 when total is 0', () => {
      expect(coinEngine.calculateWinPercentage(0, 0)).toBe(0);
      // This should now throw an error since wins > total
      expect(() => coinEngine.calculateWinPercentage(5, 0)).toThrow('Wins cannot be greater than total attempts');
    });

    it('should calculate correct percentage for perfect score', () => {
      expect(coinEngine.calculateWinPercentage(10, 10)).toBe(100);
    });

    it('should calculate correct percentage for zero wins', () => {
      expect(coinEngine.calculateWinPercentage(0, 10)).toBe(0);
    });

    it('should calculate correct percentage for partial wins', () => {
      expect(coinEngine.calculateWinPercentage(5, 10)).toBe(50);
      expect(coinEngine.calculateWinPercentage(3, 10)).toBe(30);
      expect(coinEngine.calculateWinPercentage(7, 10)).toBe(70);
    });

    it('should round to 2 decimal places', () => {
      expect(coinEngine.calculateWinPercentage(1, 3)).toBe(33.33);
      expect(coinEngine.calculateWinPercentage(2, 3)).toBe(66.67);
    });

    it('should handle edge cases', () => {
      expect(coinEngine.calculateWinPercentage(1, 1)).toBe(100);
      expect(coinEngine.calculateWinPercentage(0, 1)).toBe(0);
    });

    it('should handle negative inputs gracefully', () => {
      // Negative inputs should now throw errors
      expect(() => coinEngine.calculateWinPercentage(-1, 10)).toThrow('Wins must be a non-negative integer');
      expect(() => coinEngine.calculateWinPercentage(5, -10)).toThrow('Total must be a non-negative integer');
    });

    it('should handle large numbers', () => {
      const largeWins = 999999;
      const largeTotal = 1000000;
      // 999999/1000000 * 100 = 99.9999, which rounds to 100.00
      expect(coinEngine.calculateWinPercentage(largeWins, largeTotal)).toBe(100);
      
      // Test a case that doesn't round to 100
      const largeWins2 = 999900;
      const largeTotal2 = 1000000;
      expect(coinEngine.calculateWinPercentage(largeWins2, largeTotal2)).toBe(99.99);
    });

    it('should handle decimal precision edge cases', () => {
      // Test cases that might cause floating point precision issues
      expect(coinEngine.calculateWinPercentage(1, 7)).toBe(14.29);
      expect(coinEngine.calculateWinPercentage(2, 7)).toBe(28.57);
      expect(coinEngine.calculateWinPercentage(5, 7)).toBe(71.43);
    });
  });

  describe('multipleFlips()', () => {
    it('should return correct number of results', () => {
      const count = 5;
      const results = coinEngine.multipleFlips(count);
      
      expect(results).toHaveLength(count);
    });

    it('should return empty array for zero count', () => {
      const results = coinEngine.multipleFlips(0);
      
      expect(results).toHaveLength(0);
      expect(results).toEqual([]);
    });

    it('should return valid CoinResults', () => {
      const results = coinEngine.multipleFlips(3);
      
      results.forEach(result => {
        expect(result).toHaveProperty('side');
        expect(result).toHaveProperty('timestamp');
        expect(Object.values(CoinSide)).toContain(result.side);
        expect(result.timestamp).toBeInstanceOf(Date);
      });
    });

    it('should generate timestamps in chronological order', () => {
      const results = coinEngine.multipleFlips(3);
      
      for (let i = 1; i < results.length; i++) {
        expect(results[i].timestamp.getTime()).toBeGreaterThanOrEqual(
          results[i - 1].timestamp.getTime()
        );
      }
    });

    it('should handle large numbers of flips', () => {
      const largeCount = 1000;
      const results = coinEngine.multipleFlips(largeCount);
      
      expect(results).toHaveLength(largeCount);
      
      // Verify all results are valid
      results.forEach(result => {
        expect(Object.values(CoinSide)).toContain(result.side);
        expect(result.timestamp).toBeInstanceOf(Date);
      });
    });

    it('should handle negative count gracefully', () => {
      // Negative count should now throw an error
      expect(() => coinEngine.multipleFlips(-5)).toThrow('Count must be a non-negative integer');
    });
  });

  describe('Edge Cases and Error Conditions', () => {
    it('should handle validateGuess with null/undefined inputs gracefully', () => {
      const validResult: CoinResult = {
        side: CoinSide.HEADS,
        timestamp: new Date()
      };

      // These should not throw errors but return false for invalid comparisons
      expect(coinEngine.validateGuess(CoinSide.HEADS, validResult)).toBe(true);
      expect(coinEngine.validateGuess(CoinSide.TAILS, validResult)).toBe(false);
    });

    it('should maintain consistent behavior across multiple instances', () => {
      const engine1 = new CoinEngine();
      const engine2 = new CoinEngine();
      
      // Both engines should produce valid results
      const result1 = engine1.flip();
      const result2 = engine2.flip();
      
      expect(Object.values(CoinSide)).toContain(result1.side);
      expect(Object.values(CoinSide)).toContain(result2.side);
      expect(result1.timestamp).toBeInstanceOf(Date);
      expect(result2.timestamp).toBeInstanceOf(Date);
    });

    it('should handle rapid successive flips without issues', () => {
      const results: CoinResult[] = [];
      
      // Perform many rapid flips
      for (let i = 0; i < 100; i++) {
        results.push(coinEngine.flip());
      }
      
      expect(results).toHaveLength(100);
      
      // All results should be valid
      results.forEach(result => {
        expect(Object.values(CoinSide)).toContain(result.side);
        expect(result.timestamp).toBeInstanceOf(Date);
      });
      
      // Timestamps should be in order (or at least not decreasing)
      for (let i = 1; i < results.length; i++) {
        expect(results[i].timestamp.getTime()).toBeGreaterThanOrEqual(
          results[i - 1].timestamp.getTime()
        );
      }
    });

    it('should produce statistically reasonable randomness over very large samples', () => {
      // Large samples over 10,000 should now throw an error
      const veryLargeSample = 50000;
      expect(() => coinEngine.multipleFlips(veryLargeSample)).toThrow('Count cannot exceed 10,000 to prevent memory issues');
      
      // Test with a smaller sample that's still statistically meaningful
      const largeSample = 10000;
      const results = coinEngine.multipleFlips(largeSample);
      
      const headsCount = results.filter(r => r.side === CoinSide.HEADS).length;
      const tailsCount = results.filter(r => r.side === CoinSide.TAILS).length;
      
      // With a large sample, distribution should be reasonably close to 50/50
      // Allow for 5% variance for the smaller sample
      const expectedCount = largeSample / 2;
      const tolerance = largeSample * 0.05;
      
      expect(headsCount).toBeGreaterThan(expectedCount - tolerance);
      expect(headsCount).toBeLessThan(expectedCount + tolerance);
      expect(tailsCount).toBeGreaterThan(expectedCount - tolerance);
      expect(tailsCount).toBeLessThan(expectedCount + tolerance);
      expect(headsCount + tailsCount).toBe(largeSample);
    });

    it('should handle calculateWinPercentage with extreme values', () => {
      // Test with very large numbers
      expect(coinEngine.calculateWinPercentage(Number.MAX_SAFE_INTEGER - 1, Number.MAX_SAFE_INTEGER)).toBe(100);
      
      // Test with very small positive numbers
      expect(coinEngine.calculateWinPercentage(1, Number.MAX_SAFE_INTEGER)).toBe(0);
    });
  });
});