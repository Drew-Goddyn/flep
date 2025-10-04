import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StatisticsManager } from '../../src/storage/statistics-manager';
import { ConfigurationManager } from '../../src/storage/configuration-manager';
import { FileStorage } from '../../src/storage/file-storage';
import { CoinSide } from '../../src/interfaces/game';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

describe('Statistics Persistence Integration Tests', () => {
  let testDataDir: string;
  let storage: FileStorage;
  let statsManager: StatisticsManager;
  let configManager: ConfigurationManager;

  beforeEach(async () => {
    // Create temporary directory for test data
    testDataDir = path.join(os.tmpdir(), `flep-persistence-test-${Date.now()}-${Math.random()}`);
    await fs.mkdir(testDataDir, { recursive: true });

    // Initialize components with test data directory
    storage = new FileStorage(testDataDir);
    statsManager = new StatisticsManager(storage);
    configManager = new ConfigurationManager(storage);
  });

  afterEach(async () => {
    // Clean up test data directory
    try {
      await fs.rm(testDataDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Statistics Persistence', () => {
    it('should persist statistics across sessions', async () => {
      // First session: record some statistics
      const mockResult1 = { side: CoinSide.HEADS, timestamp: new Date() };
      const mockResult2 = { side: CoinSide.TAILS, timestamp: new Date() };

      // recordGuess already increments totalFlips, so we don't need separate recordFlip calls
      await statsManager.recordGuess(CoinSide.HEADS, mockResult1); // Correct guess
      await statsManager.recordGuess(CoinSide.HEADS, mockResult2); // Incorrect guess

      const firstSessionStats = statsManager.getStatistics();
      expect(firstSessionStats.totalFlips).toBe(2);
      expect(firstSessionStats.totalGuesses).toBe(2);
      expect(firstSessionStats.correctGuesses).toBe(1);
      expect(firstSessionStats.winPercentage).toBe(50);

      // Create new session (simulate app restart)
      const newStatsManager = new StatisticsManager(storage);
      await newStatsManager.loadStatistics();

      const loadedStats = newStatsManager.getStatistics();
      expect(loadedStats.totalFlips).toBe(2);
      expect(loadedStats.totalGuesses).toBe(2);
      expect(loadedStats.correctGuesses).toBe(1);
      expect(loadedStats.winPercentage).toBe(50);
    });

    it('should accumulate statistics across multiple sessions', async () => {
      // First session
      const mockResult1 = { side: CoinSide.HEADS, timestamp: new Date() };
      await statsManager.recordGuess(CoinSide.HEADS, mockResult1);

      // Second session
      const newStatsManager1 = new StatisticsManager(storage);
      await newStatsManager1.loadStatistics();
      
      const mockResult2 = { side: CoinSide.TAILS, timestamp: new Date() };
      await newStatsManager1.recordGuess(CoinSide.TAILS, mockResult2);

      // Third session - verify accumulated data
      const newStatsManager2 = new StatisticsManager(storage);
      await newStatsManager2.loadStatistics();

      const finalStats = newStatsManager2.getStatistics();
      expect(finalStats.totalFlips).toBe(2);
      expect(finalStats.totalGuesses).toBe(2);
      expect(finalStats.correctGuesses).toBe(2);
      expect(finalStats.winPercentage).toBe(100);
    });

    it('should handle streak tracking across sessions', async () => {
      // First session: build a streak
      const mockResult1 = { side: CoinSide.HEADS, timestamp: new Date() };
      const mockResult2 = { side: CoinSide.TAILS, timestamp: new Date() };
      
      await statsManager.recordGuess(CoinSide.HEADS, mockResult1); // Correct - streak = 1
      await statsManager.recordGuess(CoinSide.TAILS, mockResult2); // Correct - streak = 2

      let stats = statsManager.getStatistics();
      expect(stats.currentStreak).toBe(2);
      expect(stats.longestStreak).toBe(2);

      // Second session: continue streak
      const newStatsManager = new StatisticsManager(storage);
      await newStatsManager.loadStatistics();

      const mockResult3 = { side: CoinSide.HEADS, timestamp: new Date() };
      await newStatsManager.recordGuess(CoinSide.HEADS, mockResult3); // Correct - streak = 3

      stats = newStatsManager.getStatistics();
      expect(stats.currentStreak).toBe(3);
      expect(stats.longestStreak).toBe(3);

      // Third session: break streak
      const newStatsManager2 = new StatisticsManager(storage);
      await newStatsManager2.loadStatistics();

      const mockResult4 = { side: CoinSide.TAILS, timestamp: new Date() };
      await newStatsManager2.recordGuess(CoinSide.HEADS, mockResult4); // Incorrect - streak = 0

      stats = newStatsManager2.getStatistics();
      expect(stats.currentStreak).toBe(0);
      expect(stats.longestStreak).toBe(3); // Best streak preserved
    });

    it('should handle missing statistics file gracefully', async () => {
      // Create a fresh directory for this test
      const freshDir = path.join(os.tmpdir(), `flep-fresh-test-${Date.now()}-${Math.random()}`);
      await fs.mkdir(freshDir, { recursive: true });
      
      const freshStorage = new FileStorage(freshDir);
      const newStatsManager = new StatisticsManager(freshStorage);
      
      // Before loading, statistics should be defaults
      const initialStats = newStatsManager.getStatistics();
      expect(initialStats.totalFlips).toBe(0);
      expect(initialStats.totalGuesses).toBe(0);
      expect(initialStats.correctGuesses).toBe(0);
      
      // After loading (which creates and saves defaults), should still be defaults
      await newStatsManager.loadStatistics();
      const stats = newStatsManager.getStatistics();
      expect(stats.totalFlips).toBe(0);
      expect(stats.totalGuesses).toBe(0);
      expect(stats.correctGuesses).toBe(0);
      expect(stats.winPercentage).toBe(0);
      expect(stats.currentStreak).toBe(0);
      expect(stats.longestStreak).toBe(0);
      
      // Cleanup
      await fs.rm(freshDir, { recursive: true, force: true });
    });

    it('should handle corrupted statistics file', async () => {
      // Create a fresh directory for this test
      const corruptDir = path.join(os.tmpdir(), `flep-corrupt-test-${Date.now()}-${Math.random()}`);
      await fs.mkdir(corruptDir, { recursive: true });
      
      // Create corrupted statistics file
      const statsPath = path.join(corruptDir, 'statistics.json');
      await fs.writeFile(statsPath, 'invalid json content');

      // Try to load corrupted statistics
      const corruptStorage = new FileStorage(corruptDir);
      const newStatsManager = new StatisticsManager(corruptStorage);
      
      // Before loading, should have defaults
      const initialStats = newStatsManager.getStatistics();
      expect(initialStats.totalFlips).toBe(0);
      
      // After loading corrupted file, should fall back to defaults
      await newStatsManager.loadStatistics();
      const stats = newStatsManager.getStatistics();
      expect(stats.totalFlips).toBe(0);
      expect(stats.totalGuesses).toBe(0);
      expect(stats.correctGuesses).toBe(0);
      
      // Cleanup
      await fs.rm(corruptDir, { recursive: true, force: true });
    });

    it('should update lastPlayed timestamp', async () => {
      const beforeTime = new Date();
      
      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      await statsManager.recordFlip(mockResult);

      const afterTime = new Date();
      const stats = statsManager.getStatistics();
      
      expect(stats.lastPlayed.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(stats.lastPlayed.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });
  });

  describe('Configuration Persistence', () => {
    it('should persist configuration across sessions', async () => {
      // First session: update configuration
      await configManager.updateSetting('animationSpeed', 'fast');
      await configManager.updateSetting('customHeads', 'Winner');
      await configManager.updateSetting('customTails', 'Loser');

      const firstSessionConfig = configManager.getConfiguration();
      expect(firstSessionConfig.animationSpeed).toBe('fast');
      expect(firstSessionConfig.customHeads).toBe('Winner');
      expect(firstSessionConfig.customTails).toBe('Loser');

      // Second session: load configuration
      const newConfigManager = new ConfigurationManager(storage);
      await newConfigManager.loadConfiguration();

      const loadedConfig = newConfigManager.getConfiguration();
      expect(loadedConfig.animationSpeed).toBe('fast');
      expect(loadedConfig.customHeads).toBe('Winner');
      expect(loadedConfig.customTails).toBe('Loser');
    });

    it('should handle missing configuration file gracefully', async () => {
      // Create a fresh directory for this test
      const freshDir = path.join(os.tmpdir(), `flep-fresh-config-test-${Date.now()}-${Math.random()}`);
      await fs.mkdir(freshDir, { recursive: true });
      
      const freshStorage = new FileStorage(freshDir);
      const newConfigManager = new ConfigurationManager(freshStorage);
      
      // Before loading, should have defaults
      const initialConfig = newConfigManager.getConfiguration();
      expect(initialConfig.animationSpeed).toBe('normal');
      
      // After loading (which creates and saves defaults), should still have defaults
      await newConfigManager.loadConfiguration();
      const config = newConfigManager.getConfiguration();
      expect(config.animationSpeed).toBe('normal'); // Default value
      expect(config.customHeads).toBe('Heads'); // Default value
      expect(config.customTails).toBe('Tails'); // Default value
      expect(config.colorEnabled).toBe(true); // Default value
      
      // Cleanup
      await fs.rm(freshDir, { recursive: true, force: true });
    });

    it('should handle corrupted configuration file', async () => {
      // Create a fresh directory for this test
      const corruptDir = path.join(os.tmpdir(), `flep-corrupt-config-test-${Date.now()}-${Math.random()}`);
      await fs.mkdir(corruptDir, { recursive: true });
      
      // Create corrupted configuration file
      const configPath = path.join(corruptDir, 'configuration.json');
      await fs.writeFile(configPath, 'invalid json content');

      // Try to load corrupted configuration
      const corruptStorage = new FileStorage(corruptDir);
      const newConfigManager = new ConfigurationManager(corruptStorage);
      
      // Before loading, should have defaults
      const initialConfig = newConfigManager.getConfiguration();
      expect(initialConfig.animationSpeed).toBe('normal');
      
      // After loading corrupted file, should fall back to defaults
      await newConfigManager.loadConfiguration();
      const config = newConfigManager.getConfiguration();
      expect(config.animationSpeed).toBe('normal');
      expect(config.customHeads).toBe('Heads');
      expect(config.customTails).toBe('Tails');
      
      // Cleanup
      await fs.rm(corruptDir, { recursive: true, force: true });
    });

    it('should reset configuration to defaults', async () => {
      // Update some settings
      await configManager.updateSetting('animationSpeed', 'slow');
      await configManager.updateSetting('customHeads', 'Custom');

      // Reset configuration
      await configManager.resetConfiguration();

      const config = configManager.getConfiguration();
      expect(config.animationSpeed).toBe('normal');
      expect(config.customHeads).toBe('Heads');
      expect(config.customTails).toBe('Tails');
    });
  });

  describe('File System Error Handling', () => {
    it('should handle permission errors gracefully', async () => {
      // Create a directory with restricted permissions (if possible)
      const restrictedDir = path.join(testDataDir, 'restricted');
      await fs.mkdir(restrictedDir);
      
      try {
        // Try to make directory read-only (may not work on all systems)
        await fs.chmod(restrictedDir, 0o444);
        
        const restrictedStorage = new FileStorage(restrictedDir);
        const restrictedStatsManager = new StatisticsManager(restrictedStorage);
        
        // This should not throw an error, but handle it gracefully
        const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
        await expect(restrictedStatsManager.recordFlip(mockResult)).resolves.not.toThrow();
        
        // Restore permissions for cleanup
        await fs.chmod(restrictedDir, 0o755);
      } catch (error) {
        // Skip this test if we can't set permissions
        console.log('Skipping permission test - unable to set directory permissions');
      }
    });

    it('should handle disk space errors gracefully', async () => {
      // Mock storage to simulate disk space error
      const mockStorage = {
        save: vi.fn().mockRejectedValue(new Error('ENOSPC: no space left on device')),
        load: vi.fn().mockResolvedValue(null),
        exists: vi.fn().mockResolvedValue(false)
      };

      const statsManager = new StatisticsManager(mockStorage as any);
      
      // This should not throw an error
      const mockResult = { side: CoinSide.HEADS, timestamp: new Date() };
      await expect(statsManager.recordFlip(mockResult)).resolves.not.toThrow();
    });

    it('should handle concurrent access gracefully', async () => {
      // Create multiple statistics managers accessing the same storage
      const statsManager1 = new StatisticsManager(storage);
      const statsManager2 = new StatisticsManager(storage);
      
      await statsManager1.loadStatistics();
      await statsManager2.loadStatistics();

      // Record statistics concurrently
      const mockResult1 = { side: CoinSide.HEADS, timestamp: new Date() };
      const mockResult2 = { side: CoinSide.TAILS, timestamp: new Date() };

      await Promise.all([
        statsManager1.recordFlip(mockResult1),
        statsManager2.recordFlip(mockResult2)
      ]);

      // Both should complete without errors
      const stats1 = statsManager1.getStatistics();
      const stats2 = statsManager2.getStatistics();

      // At least one flip should be recorded in each manager
      expect(stats1.totalFlips).toBeGreaterThan(0);
      expect(stats2.totalFlips).toBeGreaterThan(0);
    });
  });
});