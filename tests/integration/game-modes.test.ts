import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GameController } from '../../src/controller/game-controller';
import { CoinSide, GameMode } from '../../src/interfaces/game';
import { MenuChoice } from '../../src/interfaces/cli';
import { FileStorage } from '../../src/storage/file-storage';
import { StatisticsManager } from '../../src/storage/statistics-manager';
import { ConfigurationManager } from '../../src/storage/configuration-manager';
import { TerminalCLIInterface } from '../../src/cli/interface';
import { CoinEngine } from '../../src/engine/coin';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

// Mock console methods to prevent output during tests
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

describe('Game Modes Integration Tests', () => {
  let gameController: GameController;
  let testDataDir: string;
  let mockCLI: any;
  let mockStorage: FileStorage;
  let statsManager: StatisticsManager;
  let configManager: ConfigurationManager;
  let coinEngine: CoinEngine;

  beforeEach(async () => {
    // Suppress console output during tests
    console.log = vi.fn();
    console.error = vi.fn();

    // Create temporary directory for test data
    testDataDir = path.join(os.tmpdir(), `flep-test-${Date.now()}-${Math.random()}`);
    await fs.mkdir(testDataDir, { recursive: true });

    // Create mock CLI interface
    mockCLI = {
      displayWelcome: vi.fn(),
      showMainMenu: vi.fn(),
      displayFlipAnimation: vi.fn().mockResolvedValue(undefined),
      showGameResult: vi.fn(),
      displayStatistics: vi.fn(),
      showSettings: vi.fn(),
      handleError: vi.fn(),
      displayGameModeHeader: vi.fn(),
      promptYesNo: vi.fn(),
      promptUser: vi.fn(),
      promptNumber: vi.fn(),
      displayMessage: vi.fn(),
      displayScore: vi.fn(),
      displayProgressBar: vi.fn().mockReturnValue('████████░░'),
      displayStreak: vi.fn(),
      waitForEnter: vi.fn().mockResolvedValue(undefined),
      close: vi.fn(),
      updateConfiguration: vi.fn(),
      displayHelp: vi.fn()
    };

    // Initialize real components with test data directory
    mockStorage = new FileStorage(testDataDir);
    statsManager = new StatisticsManager(mockStorage);
    configManager = new ConfigurationManager(mockStorage);
    coinEngine = new CoinEngine();

    // Create game controller and inject dependencies
    gameController = new GameController();
    
    // Replace the CLI interface with our mock
    (gameController as any).cli = mockCLI;
    (gameController as any).storage = mockStorage;
    (gameController as any).statisticsManager = statsManager;
    (gameController as any).configurationManager = configManager;
    (gameController as any).coinEngine = coinEngine;
  });

  afterEach(async () => {
    // Restore console methods
    console.log = originalConsoleLog;
    console.error = originalConsoleError;

    // Clean up test data directory
    try {
      await fs.rm(testDataDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Quick Flip Mode', () => {
    it('should complete a quick flip game flow', async () => {
      // Mock user choosing not to flip again
      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // Mock coin flip result
      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip').mockReturnValue(mockResult);

      await gameController.playQuickFlip();

      // Verify game flow
      expect(mockCLI.displayGameModeHeader).toHaveBeenCalledWith('Quick Flip', 'Flip a coin and see the result');
      expect(coinEngine.flip).toHaveBeenCalled();
      expect(mockCLI.displayFlipAnimation).toHaveBeenCalledWith(mockResult);
      expect(mockCLI.showGameResult).toHaveBeenCalledWith({
        correct: true,
        result: mockResult
      });
      expect(mockCLI.promptYesNo).toHaveBeenCalledWith('Flip again?');
    });

    it('should handle multiple flips when user chooses to flip again', async () => {
      // Mock user choosing to flip again once, then stop
      mockCLI.promptYesNo.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

      const mockResult1 = { side: CoinSide.HEADS, timestamp: new Date() };
      const mockResult2 = { side: CoinSide.TAILS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResult1)
        .mockReturnValueOnce(mockResult2);

      await gameController.playQuickFlip();

      // Verify both flips occurred
      expect(coinEngine.flip).toHaveBeenCalledTimes(2);
      expect(mockCLI.displayFlipAnimation).toHaveBeenCalledTimes(2);
      expect(mockCLI.promptYesNo).toHaveBeenCalledTimes(2);
    });

    it('should record flip statistics', async () => {
      mockCLI.promptYesNo.mockResolvedValueOnce(false);
      
      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip').mockReturnValue(mockResult);

      // Get initial stats
      const initialStats = statsManager.getStatistics();
      const initialFlips = initialStats.totalFlips;

      await gameController.playQuickFlip();

      // Verify statistics were updated
      const updatedStats = statsManager.getStatistics();
      expect(updatedStats.totalFlips).toBe(initialFlips + 1);
    });
  });

  describe('Guessing Game Mode', () => {
    it('should complete a guessing game flow with correct guess', async () => {
      // Mock user input: guess heads, then don't play again
      mockCLI.promptUser.mockResolvedValueOnce('1'); // Heads
      mockCLI.promptYesNo.mockResolvedValueOnce(false); // Don't play again

      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip').mockReturnValue(mockResult);
      vi.spyOn(coinEngine, 'validateGuess').mockReturnValue(true);

      await gameController.playGuessingGame();

      // Verify game flow
      expect(mockCLI.displayGameModeHeader).toHaveBeenCalledWith('Guessing Game', 'Guess the coin flip result and test your luck!');
      expect(coinEngine.flip).toHaveBeenCalled();
      expect(coinEngine.validateGuess).toHaveBeenCalledWith(CoinSide.HEADS, mockResult);
      expect(mockCLI.displayFlipAnimation).toHaveBeenCalledWith(mockResult);
      expect(mockCLI.showGameResult).toHaveBeenCalledWith({
        correct: true,
        guess: CoinSide.HEADS,
        result: mockResult,
        score: 1
      });
      expect(mockCLI.displayScore).toHaveBeenCalledWith(1, 1, 'Guessing Game');
    });

    it('should handle incorrect guess', async () => {
      // Mock user input: guess heads, then don't play again
      mockCLI.promptUser.mockResolvedValueOnce('1'); // Heads
      mockCLI.promptYesNo.mockResolvedValueOnce(false); // Don't play again

      const mockResult = { side: CoinSide.TAILS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip').mockReturnValue(mockResult);
      vi.spyOn(coinEngine, 'validateGuess').mockReturnValue(false);

      await gameController.playGuessingGame();

      // Verify incorrect guess handling
      expect(mockCLI.showGameResult).toHaveBeenCalledWith({
        correct: false,
        guess: CoinSide.HEADS,
        result: mockResult,
        score: 0
      });
      expect(mockCLI.displayScore).toHaveBeenCalledWith(0, 1, 'Guessing Game');
    });

    it('should handle multiple rounds', async () => {
      // Mock user input: guess heads twice, then stop
      mockCLI.promptUser
        .mockResolvedValueOnce('1') // First guess: Heads
        .mockResolvedValueOnce('2'); // Second guess: Tails
      mockCLI.promptYesNo
        .mockResolvedValueOnce(true)  // Play another round
        .mockResolvedValueOnce(false); // Stop playing

      const mockResult1 = { side: CoinSide.HEADS, timestamp: new Date() };
      const mockResult2 = { side: CoinSide.TAILS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResult1)
        .mockReturnValueOnce(mockResult2);
      vi.spyOn(coinEngine, 'validateGuess')
        .mockReturnValueOnce(true)  // First guess correct
        .mockReturnValueOnce(true); // Second guess correct

      await gameController.playGuessingGame();

      // Verify multiple rounds
      expect(coinEngine.flip).toHaveBeenCalledTimes(2);
      expect(mockCLI.displayScore).toHaveBeenCalledWith(1, 1, 'Guessing Game');
      expect(mockCLI.displayScore).toHaveBeenCalledWith(2, 2, 'Guessing Game');
      expect(mockCLI.displayMessage).toHaveBeenCalledWith('Final Score: 2/2 (100%)', 'info');
    });

    it('should handle user quitting mid-game', async () => {
      // Mock user choosing to go back to menu
      mockCLI.promptUser.mockResolvedValueOnce('3'); // Back to menu

      // Spy on coin engine flip method
      const flipSpy = vi.spyOn(coinEngine, 'flip');

      await gameController.playGuessingGame();

      // Verify no coin flip occurred
      expect(flipSpy).not.toHaveBeenCalled();
      expect(mockCLI.displayFlipAnimation).not.toHaveBeenCalled();
    });

    it('should record guess statistics', async () => {
      mockCLI.promptUser.mockResolvedValueOnce('1'); // Heads
      mockCLI.promptYesNo.mockResolvedValueOnce(false); // Don't play again

      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip').mockReturnValue(mockResult);
      vi.spyOn(coinEngine, 'validateGuess').mockReturnValue(true);

      // Get initial stats
      const initialStats = statsManager.getStatistics();
      const initialGuesses = initialStats.totalGuesses;
      const initialCorrect = initialStats.correctGuesses;

      await gameController.playGuessingGame();

      // Verify statistics were updated
      const updatedStats = statsManager.getStatistics();
      expect(updatedStats.totalGuesses).toBe(initialGuesses + 1);
      expect(updatedStats.correctGuesses).toBe(initialCorrect + 1);
    });
  });

  describe('Best of X Mode', () => {
    it('should complete a best of 3 game', async () => {
      // Mock user selecting best of 3
      mockCLI.promptUser.mockResolvedValueOnce('1'); // Best of 3

      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.TAILS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1])
        .mockReturnValueOnce(mockResults[2]);

      await gameController.playBestOfX();

      // Verify game flow
      expect(mockCLI.displayGameModeHeader).toHaveBeenCalledWith('Best of X', 'Play multiple rounds and see which side wins the most!');
      expect(coinEngine.flip).toHaveBeenCalledTimes(3);
      expect(mockCLI.displayFlipAnimation).toHaveBeenCalledTimes(3);
      expect(mockCLI.displayMessage).toHaveBeenCalledWith('Starting Best of 3 game!', 'info');
    });

    it('should handle early winner determination', async () => {
      // Mock user selecting best of 5
      mockCLI.promptUser.mockResolvedValueOnce('2'); // Best of 5

      // Mock 3 heads in a row (wins best of 5 early)
      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1])
        .mockReturnValueOnce(mockResults[2]);

      await gameController.playBestOfX();

      // Should stop after 3 flips (early winner)
      expect(coinEngine.flip).toHaveBeenCalledTimes(3);
      expect(mockCLI.displayMessage).toHaveBeenCalledWith('Starting Best of 5 game!', 'info');
    });

    it('should handle custom rounds selection', async () => {
      // Mock user selecting custom rounds, then entering 7
      mockCLI.promptUser.mockResolvedValueOnce('5'); // Custom
      mockCLI.promptNumber.mockResolvedValueOnce(7); // 7 rounds

      // Mock results for 4 rounds (enough to win best of 7)
      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1])
        .mockReturnValueOnce(mockResults[2])
        .mockReturnValueOnce(mockResults[3]);

      await gameController.playBestOfX();

      // Should stop after 4 flips (early winner in best of 7)
      expect(coinEngine.flip).toHaveBeenCalledTimes(4);
      expect(mockCLI.displayMessage).toHaveBeenCalledWith('Starting Best of 7 game!', 'info');
    });

    it('should handle user going back to menu', async () => {
      // Mock user selecting back to menu
      mockCLI.promptUser.mockResolvedValueOnce('6'); // Back to menu

      // Spy on coin engine flip method
      const flipSpy = vi.spyOn(coinEngine, 'flip');

      await gameController.playBestOfX();

      // Verify no coin flips occurred
      expect(flipSpy).not.toHaveBeenCalled();
      expect(mockCLI.displayFlipAnimation).not.toHaveBeenCalled();
    });

    it('should record all flips in statistics', async () => {
      mockCLI.promptUser.mockResolvedValueOnce('1'); // Best of 3

      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.TAILS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1])
        .mockReturnValueOnce(mockResults[2]);

      // Get initial stats
      const initialStats = statsManager.getStatistics();
      const initialFlips = initialStats.totalFlips;

      await gameController.playBestOfX();

      // Verify all flips were recorded
      const updatedStats = statsManager.getStatistics();
      expect(updatedStats.totalFlips).toBe(initialFlips + 3);
    });
  });

  describe('Streak Challenge Mode', () => {
    it('should complete a streak challenge with correct guesses', async () => {
      // Mock user input: guess heads twice, then quit
      mockCLI.promptUser
        .mockResolvedValueOnce('1') // First guess: Heads
        .mockResolvedValueOnce('2'); // Second guess: Tails
      mockCLI.promptYesNo
        .mockResolvedValueOnce(true)  // Continue streak
        .mockResolvedValueOnce(false); // Stop playing

      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.TAILS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1]);
      vi.spyOn(coinEngine, 'validateGuess')
        .mockReturnValueOnce(true)  // First guess correct
        .mockReturnValueOnce(true); // Second guess correct

      await gameController.playStreakChallenge();

      // Verify game flow
      expect(mockCLI.displayGameModeHeader).toHaveBeenCalledWith('Streak Challenge', 'How many correct guesses can you make in a row?');
      expect(coinEngine.flip).toHaveBeenCalledTimes(2);
      expect(mockCLI.displayStreak).toHaveBeenCalled();
      expect(mockCLI.showGameResult).toHaveBeenCalledTimes(2);
    });

    it('should handle streak breaking', async () => {
      // Mock user input: correct guess, then wrong guess, then quit
      mockCLI.promptUser
        .mockResolvedValueOnce('1') // First guess: Heads (correct)
        .mockResolvedValueOnce('1'); // Second guess: Heads (wrong)
      mockCLI.promptYesNo
        .mockResolvedValueOnce(true)  // Continue streak
        .mockResolvedValueOnce(false); // Don't try again after streak breaks

      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.TAILS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1]);
      vi.spyOn(coinEngine, 'validateGuess')
        .mockReturnValueOnce(true)  // First guess correct
        .mockReturnValueOnce(false); // Second guess wrong

      await gameController.playStreakChallenge();

      // Verify streak breaking was handled
      expect(coinEngine.flip).toHaveBeenCalledTimes(2);
      expect(mockCLI.promptYesNo).toHaveBeenCalledWith('Try again to start a new streak?');
    });

    it('should track best streak', async () => {
      // Mock a streak of 3, then break, then quit
      mockCLI.promptUser
        .mockResolvedValueOnce('1') // Heads
        .mockResolvedValueOnce('2') // Tails  
        .mockResolvedValueOnce('1') // Heads
        .mockResolvedValueOnce('1'); // Heads (wrong)
      mockCLI.promptYesNo
        .mockResolvedValueOnce(true)  // Continue
        .mockResolvedValueOnce(true)  // Continue
        .mockResolvedValueOnce(true)  // Continue
        .mockResolvedValueOnce(false); // Don't try again

      const mockResults = [
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.TAILS, timestamp: new Date() },
        { side: CoinSide.HEADS, timestamp: new Date() },
        { side: CoinSide.TAILS, timestamp: new Date() }
      ];
      vi.spyOn(coinEngine, 'flip')
        .mockReturnValueOnce(mockResults[0])
        .mockReturnValueOnce(mockResults[1])
        .mockReturnValueOnce(mockResults[2])
        .mockReturnValueOnce(mockResults[3]);
      vi.spyOn(coinEngine, 'validateGuess')
        .mockReturnValueOnce(true)  // Correct
        .mockReturnValueOnce(true)  // Correct
        .mockReturnValueOnce(true)  // Correct
        .mockReturnValueOnce(false); // Wrong - breaks streak

      await gameController.playStreakChallenge();

      // Verify all guesses were processed
      expect(coinEngine.flip).toHaveBeenCalledTimes(4);
      expect(coinEngine.validateGuess).toHaveBeenCalledTimes(4);
    });

    it('should handle user quitting mid-streak', async () => {
      // Mock user choosing to go back to menu
      mockCLI.promptUser.mockResolvedValueOnce('3'); // Back to menu

      // Spy on coin engine flip method
      const flipSpy = vi.spyOn(coinEngine, 'flip');

      await gameController.playStreakChallenge();

      // Verify no coin flip occurred
      expect(flipSpy).not.toHaveBeenCalled();
      expect(mockCLI.displayFlipAnimation).not.toHaveBeenCalled();
    });

    it('should record all guesses in statistics', async () => {
      mockCLI.promptUser.mockResolvedValueOnce('1'); // Heads
      mockCLI.promptYesNo.mockResolvedValueOnce(false); // Stop playing

      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      vi.spyOn(coinEngine, 'flip').mockReturnValue(mockResult);
      vi.spyOn(coinEngine, 'validateGuess').mockReturnValue(true);

      // Get initial stats
      const initialStats = statsManager.getStatistics();
      const initialGuesses = initialStats.totalGuesses;

      await gameController.playStreakChallenge();

      // Verify guess was recorded
      const updatedStats = statsManager.getStatistics();
      expect(updatedStats.totalGuesses).toBe(initialGuesses + 1);
    });
  });
});