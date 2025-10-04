import { describe, it, expect, beforeEach } from 'vitest';
import { StatisticsManager, GameSessionManager } from '../../../src/engine/statistics.js';
import { CoinSide, CoinResult, GameMode, Statistics } from '../../../src/interfaces/game.js';

describe('StatisticsManager', () => {
  let statsManager: StatisticsManager;
  let mockResult: CoinResult;

  beforeEach(() => {
    statsManager = new StatisticsManager();
    mockResult = {
      side: CoinSide.HEADS,
      timestamp: new Date()
    };
  });

  describe('constructor', () => {
    it('should initialize with default statistics', () => {
      const stats = statsManager.getStatistics();
      
      expect(stats.totalFlips).toBe(0);
      expect(stats.totalGuesses).toBe(0);
      expect(stats.correctGuesses).toBe(0);
      expect(stats.winPercentage).toBe(0);
      expect(stats.longestStreak).toBe(0);
      expect(stats.currentStreak).toBe(0);
      expect(stats.lastPlayed).toBeInstanceOf(Date);
    });

    it('should accept initial statistics', () => {
      const initialStats: Partial<Statistics> = {
        totalFlips: 10,
        totalGuesses: 5,
        correctGuesses: 3
      };
      
      const manager = new StatisticsManager(initialStats);
      const stats = manager.getStatistics();
      
      expect(stats.totalFlips).toBe(10);
      expect(stats.totalGuesses).toBe(5);
      expect(stats.correctGuesses).toBe(3);
    });
  });

  describe('recordFlip()', () => {
    it('should increment total flips', () => {
      statsManager.recordFlip(mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.totalFlips).toBe(1);
    });

    it('should update last played timestamp', () => {
      const beforeFlip = new Date();
      statsManager.recordFlip(mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.lastPlayed.getTime()).toBeGreaterThanOrEqual(beforeFlip.getTime());
    });

    it('should handle multiple flips', () => {
      statsManager.recordFlip(mockResult);
      statsManager.recordFlip(mockResult);
      statsManager.recordFlip(mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.totalFlips).toBe(3);
    });
  });

  describe('recordGuess()', () => {
    it('should increment total guesses', () => {
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.totalGuesses).toBe(1);
    });

    it('should increment correct guesses for correct guess', () => {
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.correctGuesses).toBe(1);
    });

    it('should not increment correct guesses for wrong guess', () => {
      statsManager.recordGuess(CoinSide.TAILS, mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.correctGuesses).toBe(0);
    });

    it('should update current streak for correct guesses', () => {
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.currentStreak).toBe(2);
    });

    it('should reset current streak for wrong guess', () => {
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      statsManager.recordGuess(CoinSide.TAILS, mockResult);
      
      const stats = statsManager.getStatistics();
      expect(stats.currentStreak).toBe(0);
    });

    it('should update longest streak', () => {
      // Build up a streak
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      
      let stats = statsManager.getStatistics();
      expect(stats.longestStreak).toBe(3);
      
      // Break the streak
      statsManager.recordGuess(CoinSide.TAILS, mockResult);
      
      // Build a shorter streak
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      
      stats = statsManager.getStatistics();
      expect(stats.longestStreak).toBe(3); // Should remain the longest
      expect(stats.currentStreak).toBe(2);
    });

    it('should calculate win percentage correctly', () => {
      statsManager.recordGuess(CoinSide.HEADS, mockResult); // correct
      statsManager.recordGuess(CoinSide.TAILS, mockResult); // wrong
      statsManager.recordGuess(CoinSide.HEADS, mockResult); // correct
      
      const stats = statsManager.getStatistics();
      expect(stats.winPercentage).toBe(66.67);
    });
  });

  describe('resetStatistics()', () => {
    it('should reset all statistics to initial values', () => {
      // Build up some statistics
      statsManager.recordFlip(mockResult);
      statsManager.recordGuess(CoinSide.HEADS, mockResult);
      
      // Reset
      statsManager.resetStatistics();
      
      const stats = statsManager.getStatistics();
      expect(stats.totalFlips).toBe(0);
      expect(stats.totalGuesses).toBe(0);
      expect(stats.correctGuesses).toBe(0);
      expect(stats.winPercentage).toBe(0);
      expect(stats.longestStreak).toBe(0);
      expect(stats.currentStreak).toBe(0);
    });
  });

  describe('loadStatistics()', () => {
    it('should load statistics from data object', () => {
      const testStats: Statistics = {
        totalFlips: 100,
        totalGuesses: 50,
        correctGuesses: 30,
        winPercentage: 60,
        longestStreak: 5,
        currentStreak: 2,
        lastPlayed: new Date('2023-01-01')
      };
      
      statsManager.loadStatistics(testStats);
      const stats = statsManager.getStatistics();
      
      expect(stats.totalFlips).toBe(100);
      expect(stats.totalGuesses).toBe(50);
      expect(stats.correctGuesses).toBe(30);
      expect(stats.winPercentage).toBe(60);
      expect(stats.longestStreak).toBe(5);
      expect(stats.currentStreak).toBe(2);
    });
  });
});

describe('GameSessionManager', () => {
  let sessionManager: GameSessionManager;

  beforeEach(() => {
    sessionManager = new GameSessionManager();
  });

  describe('startSession()', () => {
    it('should create a new game session', () => {
      const session = sessionManager.startSession(GameMode.QUICK_FLIP);
      
      expect(session.id).toBeDefined();
      expect(session.gameMode).toBe(GameMode.QUICK_FLIP);
      expect(session.startTime).toBeInstanceOf(Date);
      expect(session.results).toEqual([]);
      expect(session.score).toBe(0);
      expect(session.endTime).toBeUndefined();
    });

    it('should generate unique session IDs', () => {
      const session1 = sessionManager.startSession(GameMode.QUICK_FLIP);
      const session2 = sessionManager.startSession(GameMode.GUESSING_GAME);
      
      expect(session1.id).not.toBe(session2.id);
    });
  });

  describe('addResult()', () => {
    it('should add result to current session', () => {
      sessionManager.startSession(GameMode.QUICK_FLIP);
      const result: CoinResult = {
        side: CoinSide.HEADS,
        timestamp: new Date()
      };
      
      sessionManager.addResult(result);
      
      const session = sessionManager.getCurrentSession();
      expect(session?.results).toHaveLength(1);
      expect(session?.results[0]).toEqual(result);
    });

    it('should throw error when no active session', () => {
      const result: CoinResult = {
        side: CoinSide.HEADS,
        timestamp: new Date()
      };
      
      expect(() => sessionManager.addResult(result)).toThrow('No active game session');
    });
  });

  describe('updateScore()', () => {
    it('should update score in current session', () => {
      sessionManager.startSession(GameMode.GUESSING_GAME);
      sessionManager.updateScore(5);
      
      const session = sessionManager.getCurrentSession();
      expect(session?.score).toBe(5);
    });

    it('should throw error when no active session', () => {
      expect(() => sessionManager.updateScore(5)).toThrow('No active game session');
    });
  });

  describe('endSession()', () => {
    it('should end current session and return it', () => {
      const startedSession = sessionManager.startSession(GameMode.QUICK_FLIP);
      const endedSession = sessionManager.endSession();
      
      expect(endedSession).toBeDefined();
      expect(endedSession?.id).toBe(startedSession.id);
      expect(endedSession?.endTime).toBeInstanceOf(Date);
    });

    it('should clear current session after ending', () => {
      sessionManager.startSession(GameMode.QUICK_FLIP);
      sessionManager.endSession();
      
      const currentSession = sessionManager.getCurrentSession();
      expect(currentSession).toBeNull();
    });

    it('should return null when no active session', () => {
      const result = sessionManager.endSession();
      expect(result).toBeNull();
    });
  });

  describe('getCurrentSession()', () => {
    it('should return current session', () => {
      const startedSession = sessionManager.startSession(GameMode.STREAK_CHALLENGE);
      const currentSession = sessionManager.getCurrentSession();
      
      expect(currentSession?.id).toBe(startedSession.id);
      expect(currentSession?.gameMode).toBe(GameMode.STREAK_CHALLENGE);
    });

    it('should return null when no active session', () => {
      const currentSession = sessionManager.getCurrentSession();
      expect(currentSession).toBeNull();
    });

    it('should return a copy of the session', () => {
      const startedSession = sessionManager.startSession(GameMode.QUICK_FLIP);
      const currentSession = sessionManager.getCurrentSession();
      
      // Modify the returned session
      if (currentSession) {
        currentSession.score = 999;
      }
      
      // Original session should be unchanged
      const freshSession = sessionManager.getCurrentSession();
      expect(freshSession?.score).toBe(0);
    });
  });
});