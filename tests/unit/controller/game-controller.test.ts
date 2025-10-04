import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameController } from '../../../src/controller/game-controller';

// Mock the dependencies
vi.mock('../../../src/storage/file-storage');
vi.mock('../../../src/cli/interface');

describe('GameController', () => {
  let gameController: GameController;

  beforeEach(() => {
    gameController = new GameController();
  });

  it('should create a GameController instance', () => {
    expect(gameController).toBeInstanceOf(GameController);
  });

  it('should have required methods', () => {
    expect(typeof gameController.start).toBe('function');
    expect(typeof gameController.handleMenuSelection).toBe('function');
    expect(typeof gameController.playQuickFlip).toBe('function');
    expect(typeof gameController.playGuessingGame).toBe('function');
  });
});