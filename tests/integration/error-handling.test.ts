import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GameController } from '../../src/controller/game-controller';
import { CoinSide } from '../../src/interfaces/game';
import { MenuChoice } from '../../src/interfaces/cli';
import { FileStorage } from '../../src/storage/file-storage';
import { StatisticsManager } from '../../src/storage/statistics-manager';
import { ConfigurationManager } from '../../src/storage/configuration-manager';
import { CoinEngine } from '../../src/engine/coin';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

// Mock console methods to prevent output during tests
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

describe('Error Handling and Recovery Integration Tests', () => {
  let gameController: GameController;
  let testDataDir: string;
  let mockCLI: any;
  let mockStorage: any;
  let statsManager: StatisticsManager;
  let configManager: ConfigurationManager;
  let coinEngine: CoinEngine;

  beforeEach(async () => {
    // Suppress console output during tests
    console.log = vi.fn();
    console.error = vi.fn();

    // Create temporary directory for test data
    testDataDir = path.join(os.tmpdir(), `flep-error-test-${Date.now()}-${Math.random()}`);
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
      handleGameError: vi.fn(),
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

    // Initialize components
    const realStorage = new FileStorage(testDataDir);
    statsManager = new StatisticsManager(realStorage);
    configManager = new ConfigurationManager(realStorage);
    coinEngine = new CoinEngine();

    // Create game controller
    gameController = new GameController();
    
    // Replace dependencies with our mocks/real components
    (gameController as any).cli = mockCLI;
    (gameController as any).storage = realStorage;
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

  describe('Storage Error Handling', () => {
    it('should handle statistics save errors gracefully', async () => {
      // Mock storage to fail on save
      mockStorage = {
        save: vi.fn().mockRejectedValue(new Error('Failed to save statistics')),
        load: vi.fn().mockResolvedValue(null),
        exists: vi.fn().mockResolvedValue(false)
      };

      const faultyStatsManager = new StatisticsManager(mockStorage);
      (gameController as any).statisticsManager = faultyStatsManager;

      // Mock user input for quick flip
      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // Should not throw error even if statistics save fails
      await expect(gameController.playQuickFlip()).resolves.not.toThrow();

      // Verify error was handled
      expect(mockStorage.save).toHaveBeenCalled();
    });

    it('should handle configuration load errors gracefully', async () => {
      // Mock storage to fail on configuration load
      mockStorage = {
        save: vi.fn().mockResolvedValue(undefined),
        load: vi.fn().mockImplementation((key: string) => {
          if (key === 'configuration') {
            return Promise.reject(new Error('Failed to load configuration'));
          }
          return Promise.resolve(null);
        }),
        exists: vi.fn().mockResolvedValue(true)
      };

      const faultyConfigManager = new ConfigurationManager(mockStorage);
      (gameController as any).configurationManager = faultyConfigManager;

      // Should not throw error and use default configuration
      await expect(faultyConfigManager.loadConfiguration()).resolves.not.toThrow();

      const config = faultyConfigManager.getConfiguration();
      expect(config.animationSpeed).toBe('normal'); // Default value
    });

    it('should handle corrupted data files', async () => {
      // Create a fresh directory for this test
      const corruptDir = path.join(os.tmpdir(), `flep-corrupt-error-test-${Date.now()}-${Math.random()}`);
      await fs.mkdir(corruptDir, { recursive: true });
      
      // Create corrupted statistics file
      const statsPath = path.join(corruptDir, 'statistics.json');
      await fs.writeFile(statsPath, '{ invalid json }');

      // Create corrupted configuration file
      const configPath = path.join(corruptDir, 'configuration.json');
      await fs.writeFile(configPath, 'not json at all');

      // Initialize new managers that will try to load corrupted files
      const realStorage = new FileStorage(corruptDir);
      const newStatsManager = new StatisticsManager(realStorage);
      const newConfigManager = new ConfigurationManager(realStorage);

      // Should not throw errors and use defaults
      await expect(newStatsManager.loadStatistics()).resolves.not.toThrow();
      await expect(newConfigManager.loadConfiguration()).resolves.not.toThrow();

      const stats = newStatsManager.getStatistics();
      const config = newConfigManager.getConfiguration();

      expect(stats.totalFlips).toBe(0);
      expect(config.animationSpeed).toBe('normal');
      
      // Cleanup
      await fs.rm(corruptDir, { recursive: true, force: true });
    });
  });

  describe('User Input Error Handling', () => {
    it('should handle invalid menu selections', async () => {
      // Mock invalid menu choice
      mockCLI.showMainMenu.mockResolvedValueOnce('invalid_choice' as MenuChoice);

      await gameController.handleMenuSelection('invalid_choice' as MenuChoice);

      // Should handle error gracefully
      expect(mockCLI.handleError).toHaveBeenCalledWith('Invalid menu choice');
    });

    it('should handle invalid guess input in guessing game', async () => {
      // Mock invalid input followed by valid input
      mockCLI.promptUser
        .mockResolvedValueOnce('invalid') // Invalid choice
        .mockResolvedValueOnce('1')       // Valid choice (Heads)
        .mockResolvedValueOnce('3');      // Back to menu

      // Should handle invalid input and re-prompt
      await gameController.playGuessingGame();

      // Should have called promptUser multiple times due to invalid input
      expect(mockCLI.promptUser).toHaveBeenCalledTimes(2);
      expect(mockCLI.handleError).toHaveBeenCalledWith('Invalid choice. Please select one of: 1, 2, 3');
    });

    it('should handle invalid rounds input in Best of X', async () => {
      // Mock invalid input followed by valid input
      mockCLI.promptUser
        .mockResolvedValueOnce('invalid') // Invalid choice
        .mockResolvedValueOnce('1');      // Valid choice (Best of 3)

      await gameController.playBestOfX();

      // Should have handled invalid input
      expect(mockCLI.handleError).toHaveBeenCalledWith('Invalid choice. Please select one of: 1, 2, 3, 4, 5, 6');
    });

    it('should handle even numbers in custom rounds', async () => {
      // Mock custom rounds selection with even number
      mockCLI.promptUser.mockResolvedValueOnce('5'); // Custom rounds
      mockCLI.promptNumber
        .mockResolvedValueOnce(4)  // Even number (invalid)
        .mockResolvedValueOnce(5); // Odd number (valid)

      await gameController.playBestOfX();

      // Should have rejected even number and re-prompted
      expect(mockCLI.handleGameError).toHaveBeenCalled();
    });
  });

  describe('Animation and Display Error Handling', () => {
    it('should handle animation errors gracefully', async () => {
      // Mock animation to throw error
      mockCLI.displayFlipAnimation.mockRejectedValueOnce(new Error('Animation failed'));
      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // Should not crash the game
      await expect(gameController.playQuickFlip()).resolves.not.toThrow();

      // Should have attempted animation
      expect(mockCLI.displayFlipAnimation).toHaveBeenCalled();
    });

    it('should handle CLI interface errors', async () => {
      // Mock CLI methods to throw errors after the header display
      mockCLI.displayFlipAnimation.mockRejectedValueOnce(new Error('Animation error'));
      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // The game controller should catch and handle the error
      await gameController.playQuickFlip();
      
      // Verify error was handled
      expect(mockCLI.handleError).toHaveBeenCalledWith('Quick flip error: Animation error');
    });
  });

  describe('Game State Recovery', () => {
    it('should recover from mid-game errors in guessing game', async () => {
      // Mock coin engine to throw error on first flip, succeed on second
      vi.spyOn(coinEngine, 'flip')
        .mockImplementationOnce(() => {
          throw new Error('Coin flip failed');
        })
        .mockReturnValueOnce({ side: CoinSide.HEADS, timestamp: new Date() });

      mockCLI.promptUser.mockResolvedValueOnce('1'); // Heads
      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // Should handle error and not crash
      await expect(gameController.playGuessingGame()).resolves.not.toThrow();

      // Should have handled the error
      expect(mockCLI.handleError).toHaveBeenCalled();
    });

    it('should recover from statistics recording errors', async () => {
      // Mock statistics manager to throw error
      vi.spyOn(statsManager, 'recordFlip').mockRejectedValueOnce(new Error('Stats error'));
      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // Should not crash the game
      await gameController.playQuickFlip();

      // Verify error was handled gracefully with a warning message
      expect(mockCLI.displayMessage).toHaveBeenCalledWith('Warning: Could not save flip statistics', 'warning');
    });

    it('should handle settings errors gracefully', async () => {
      // Mock settings to throw error
      mockCLI.showSettings.mockRejectedValueOnce(new Error('Settings error'));

      await gameController.showSettings();

      // Should have handled the error
      expect(mockCLI.handleError).toHaveBeenCalledWith('Settings error: Settings error');
    });
  });

  describe('Resource Cleanup', () => {
    it('should clean up resources on game exit', async () => {
      // Mock the main game loop to exit immediately
      mockCLI.showMainMenu.mockResolvedValueOnce(MenuChoice.QUIT);

      await gameController.start();

      // Should have called cleanup methods
      expect(mockCLI.close).toHaveBeenCalled();
      expect(mockCLI.displayMessage).toHaveBeenCalledWith('Thanks for playing Flep! 🪙', 'success');
    });

    it('should handle cleanup errors gracefully', async () => {
      // Mock CLI close to throw error
      mockCLI.close.mockImplementation(() => {
        throw new Error('Cleanup failed');
      });
      mockCLI.showMainMenu.mockResolvedValueOnce(MenuChoice.QUIT);

      // The cleanup error will be thrown from the finally block
      // This is expected behavior - cleanup errors should not be silently ignored
      await expect(gameController.start()).rejects.toThrow('Cleanup failed');
      
      // Verify cleanup was attempted
      expect(mockCLI.close).toHaveBeenCalled();
    });
  });

  describe('Concurrent Operation Handling', () => {
    it('should handle rapid user input gracefully', async () => {
      // Simulate rapid menu selections
      const promises = [];
      for (let i = 0; i < 5; i++) {
        promises.push(gameController.handleMenuSelection(MenuChoice.VIEW_STATS));
      }

      // Should handle all requests without errors
      await expect(Promise.all(promises)).resolves.not.toThrow();

      // Statistics should have been displayed multiple times
      expect(mockCLI.displayStatistics).toHaveBeenCalledTimes(5);
    });

    it('should handle multiple game modes running concurrently', async () => {
      // Mock inputs for different game modes
      mockCLI.promptYesNo.mockResolvedValue(false);
      mockCLI.promptUser.mockResolvedValue('3'); // Back to menu

      // Start multiple game modes concurrently
      const promises = [
        gameController.playQuickFlip(),
        gameController.playGuessingGame(),
        gameController.viewStatistics()
      ];

      // Should handle concurrent operations
      await expect(Promise.all(promises)).resolves.not.toThrow();
    });
  });

  describe('Memory and Performance Error Handling', () => {
    it('should handle large statistics datasets', async () => {
      // Record a large number of statistics
      const promises = [];
      for (let i = 0; i < 1000; i++) {
        const mockResult = { side: i % 2 === 0 ? CoinSide.HEADS : CoinSide.TAILS, timestamp: new Date() };
        promises.push(statsManager.recordFlip(mockResult));
      }

      // Should handle large dataset without errors
      await expect(Promise.all(promises)).resolves.not.toThrow();

      const stats = statsManager.getStatistics();
      expect(stats.totalFlips).toBe(1000);
    });

    it('should handle memory pressure gracefully', async () => {
      // Create large objects to simulate memory pressure
      const largeObjects = [];
      for (let i = 0; i < 100; i++) {
        largeObjects.push(new Array(10000).fill('memory pressure test'));
      }

      mockCLI.promptYesNo.mockResolvedValueOnce(false);

      // Should still function under memory pressure
      await expect(gameController.playQuickFlip()).resolves.not.toThrow();

      // Clean up large objects
      largeObjects.length = 0;
    });
  });
});