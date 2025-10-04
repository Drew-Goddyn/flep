import chalk from 'chalk';
import { CoinEngine } from '../engine/coin';
import { StatisticsManager } from '../storage/statistics-manager';
import { ConfigurationManager } from '../storage/configuration-manager';
import { FileStorage } from '../storage/file-storage';
import { TerminalCLIInterface } from '../cli/interface';
import { MenuChoice, SettingsChange, GameError, ErrorCategory } from '../interfaces/cli';
import { CoinSide, GameMode, CoinResult, GameResult } from '../interfaces/game';

/**
 * Main game controller that orchestrates the game flow and coordinates between components
 */
export class GameController {
  private coinEngine: CoinEngine;
  private statisticsManager: StatisticsManager;
  private configurationManager: ConfigurationManager;
  private cli: TerminalCLIInterface;
  private storage: FileStorage;
  private isRunning: boolean = false;

  constructor() {
    // Initialize storage layer
    this.storage = new FileStorage();
    
    // Initialize managers
    this.statisticsManager = new StatisticsManager(this.storage);
    this.configurationManager = new ConfigurationManager(this.storage);
    
    // Initialize game engine
    this.coinEngine = new CoinEngine();
    
    // Initialize CLI interface (will be updated after config loads)
    this.cli = new TerminalCLIInterface(this.configurationManager.getConfiguration());
  }

  /**
   * Starts the main game application
   */
  async start(): Promise<void> {
    try {
      // Load configuration and statistics
      await this.initializeData();
      
      // Display welcome message
      this.cli.displayWelcome();
      
      // Start main game loop
      this.isRunning = true;
      await this.mainGameLoop();
      
    } catch (error) {
      if (error instanceof GameError) {
        this.cli.handleGameError(error);
        if (!error.recoverable) {
          process.exit(1);
        }
      } else {
        this.cli.handleError(`Failed to start game: ${error instanceof Error ? error.message : 'Unknown error'}`);
        process.exit(1);
      }
    } finally {
      this.cli.close();
    }
  }

  /**
   * Initializes data by loading configuration and statistics
   */
  private async initializeData(): Promise<void> {
    const errors: GameError[] = [];
    
    // Try to load configuration
    try {
      await this.configurationManager.loadConfiguration();
    } catch (error) {
      if (error instanceof GameError) {
        errors.push(error);
        if (!error.recoverable) {
          throw error;
        }
      } else {
        errors.push(new GameError(
          `Failed to load configuration: ${error instanceof Error ? error.message : 'Unknown error'}`,
          ErrorCategory.RUNTIME,
          true
        ));
      }
    }
    
    // Try to load statistics
    try {
      await this.statisticsManager.loadStatistics();
    } catch (error) {
      if (error instanceof GameError) {
        errors.push(error);
        if (!error.recoverable) {
          throw error;
        }
      } else {
        errors.push(new GameError(
          `Failed to load statistics: ${error instanceof Error ? error.message : 'Unknown error'}`,
          ErrorCategory.RUNTIME,
          true
        ));
      }
    }
    
    // Update CLI with loaded configuration
    this.cli.updateConfiguration(this.configurationManager.getConfiguration());
    
    // Show any recoverable errors to the user
    for (const error of errors) {
      if (error.recoverable) {
        this.cli.handleGameError(error);
      }
    }
  }

  /**
   * Main game loop that handles menu navigation
   */
  private async mainGameLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        const choice = await this.cli.showMainMenu();
        await this.handleMenuSelection(choice);
      } catch (error) {
        if (error instanceof GameError) {
          this.cli.handleGameError(error);
          if (!error.recoverable) {
            this.cli.displayMessage('A critical error occurred. Exiting game.', 'error');
            this.isRunning = false;
            break;
          }
        } else {
          this.cli.handleError(`Menu error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
        await this.cli.waitForEnter();
      }
    }
  }

  /**
   * Handles menu selection and routes to appropriate game mode
   */
  async handleMenuSelection(choice: MenuChoice): Promise<void> {
    switch (choice) {
      case MenuChoice.QUICK_FLIP:
        await this.playQuickFlip();
        break;
        
      case MenuChoice.GUESSING_GAME:
        await this.playGuessingGame();
        break;
        
      case MenuChoice.BEST_OF_X:
        await this.playBestOfX();
        break;
        
      case MenuChoice.STREAK_CHALLENGE:
        await this.playStreakChallenge();
        break;
        
      case MenuChoice.VIEW_STATS:
        await this.viewStatistics();
        break;
        
      case MenuChoice.SETTINGS:
        await this.showSettings();
        break;
        
      case MenuChoice.HELP:
        this.showHelp();
        await this.cli.waitForEnter();
        break;
        
      case MenuChoice.QUIT:
        this.quit();
        break;
        
      default:
        this.cli.handleError('Invalid menu choice');
    }
  }

  /**
   * Implements quick flip mode with animation and result display
   */
  async playQuickFlip(): Promise<void> {
    this.cli.displayGameModeHeader('Quick Flip', 'Flip a coin and see the result');
    
    try {
      // Flip the coin
      const result = this.coinEngine.flip();
      
      // Display animation
      await this.cli.displayFlipAnimation(result);
      
      // Record the flip in statistics
      try {
        await this.statisticsManager.recordFlip(result);
      } catch (statsError) {
        if (statsError instanceof GameError) {
          this.cli.handleGameError(statsError);
        } else {
          this.cli.displayMessage('Warning: Could not save flip statistics', 'warning');
        }
      }
      
      // Show result
      const gameResult: GameResult = {
        correct: true, // No guess in quick flip
        result: result
      };
      this.cli.showGameResult(gameResult);
      
      // Ask if user wants to flip again
      const flipAgain = await this.cli.promptYesNo('Flip again?');
      if (flipAgain) {
        await this.playQuickFlip();
      }
      
    } catch (error) {
      if (error instanceof GameError) {
        this.cli.handleGameError(error);
      } else {
        this.cli.handleError(`Quick flip error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }

  /**
   * Implements guessing game mode with score tracking
   */
  async playGuessingGame(): Promise<void> {
    this.cli.displayGameModeHeader('Guessing Game', 'Guess the coin flip result and test your luck!');
    
    let score = 0;
    let rounds = 0;
    let playAgain = true;
    
    while (playAgain) {
      try {
        rounds++;
        
        // Get user's guess
        const guess = await this.promptForGuess();
        if (!guess) {
          break; // User chose to quit
        }
        
        // Flip the coin
        const result = this.coinEngine.flip();
        
        // Display animation
        await this.cli.displayFlipAnimation(result);
        
        // Check if guess is correct
        const isCorrect = this.coinEngine.validateGuess(guess, result);
        if (isCorrect) {
          score++;
        }
        
        // Record the guess in statistics
        try {
          await this.statisticsManager.recordGuess(guess, result);
        } catch (statsError) {
          if (statsError instanceof GameError) {
            this.cli.handleGameError(statsError);
          } else {
            this.cli.displayMessage('Warning: Could not save guess statistics', 'warning');
          }
        }
        
        // Show result
        const gameResult: GameResult = {
          correct: isCorrect,
          guess: guess,
          result: result,
          score: score
        };
        this.cli.showGameResult(gameResult);
        
        // Display current score
        this.cli.displayScore(score, rounds, 'Guessing Game');
        
        // Ask if user wants to play another round
        playAgain = await this.cli.promptYesNo('Play another round?');
        
      } catch (error) {
        this.cli.handleError(`Guessing game error: ${error instanceof Error ? error.message : 'Unknown error'}`);
        break;
      }
    }
    
    // Show final score
    if (rounds > 0) {
      this.cli.displayMessage(`Final Score: ${score}/${rounds} (${Math.round((score/rounds) * 100)}%)`, 'info');
    }
  }

  /**
   * Implements Best of X game mode with multi-round tracking and winner determination
   */
  async playBestOfX(): Promise<void> {
    this.cli.displayGameModeHeader('Best of X', 'Play multiple rounds and see which side wins the most!');
    
    try {
      // Get number of rounds from user
      const totalRounds = await this.promptForRounds();
      if (totalRounds === null) {
        return; // User chose to go back
      }
      
      let headsWins = 0;
      let tailsWins = 0;
      let currentRound = 0;
      
      this.cli.displayMessage(`Starting Best of ${totalRounds} game!`, 'info');
      console.log();
      
      // Play all rounds
      while (currentRound < totalRounds) {
        currentRound++;
        
        // Display round header
        this.cli.displayMessage(`Round ${currentRound} of ${totalRounds}`, 'info');
        
        // Display current progress
        const progressBar = this.cli.displayProgressBar(currentRound - 1, totalRounds);
        console.log(chalk.gray(`Progress: ${progressBar} (${currentRound - 1}/${totalRounds})`));
        console.log();
        
        // Display current score
        console.log(chalk.white(`Current Score: ${chalk.cyan('Heads')} ${headsWins} - ${tailsWins} ${chalk.yellow('Tails')}`));
        console.log();
        
        // Wait for user to continue
        await this.cli.waitForEnter('Press Enter to flip the coin...');
        
        // Flip the coin
        const result = this.coinEngine.flip();
        
        // Display animation
        await this.cli.displayFlipAnimation(result);
        
        // Update score based on result
        if (result.side === CoinSide.HEADS) {
          headsWins++;
        } else {
          tailsWins++;
        }
        
        // Record the flip in statistics
        await this.statisticsManager.recordFlip(result);
        
        // Show round result
        const gameResult: GameResult = {
          correct: true, // No guess in best of X
          result: result
        };
        this.cli.showGameResult(gameResult);
        
        // Display updated score
        console.log(chalk.white(`Updated Score: ${chalk.cyan('Heads')} ${headsWins} - ${tailsWins} ${chalk.yellow('Tails')}`));
        
        // Check if we have a winner early (more than half the rounds)
        const roundsToWin = Math.ceil(totalRounds / 2);
        if (headsWins >= roundsToWin || tailsWins >= roundsToWin) {
          console.log(chalk.green.bold('🏆 We have a winner!'));
          break;
        }
        
        console.log();
      }
      
      // Display final results
      this.displayBestOfXResults(headsWins, tailsWins, totalRounds, currentRound);
      
    } catch (error) {
      this.cli.handleError(`Best of X error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    await this.cli.waitForEnter();
  }

  /**
   * Implements Streak Challenge mode with consecutive guess tracking
   */
  async playStreakChallenge(): Promise<void> {
    this.cli.displayGameModeHeader('Streak Challenge', 'How many correct guesses can you make in a row?');
    
    try {
      let currentStreak = 0;
      let bestStreak = 0;
      let totalGuesses = 0;
      let playAgain = true;
      
      this.cli.displayMessage('Try to get as many correct guesses in a row as possible!', 'info');
      this.cli.displayMessage('Your streak will reset to 0 if you guess wrong.', 'warning');
      console.log();
      
      while (playAgain) {
        totalGuesses++;
        
        // Display current streak status
        this.cli.displayStreak(currentStreak, bestStreak);
        console.log();
        
        // Get user's guess
        const guess = await this.promptForGuess();
        if (!guess) {
          break; // User chose to quit
        }
        
        // Flip the coin
        const result = this.coinEngine.flip();
        
        // Display animation
        await this.cli.displayFlipAnimation(result);
        
        // Check if guess is correct
        const isCorrect = this.coinEngine.validateGuess(guess, result);
        
        if (isCorrect) {
          currentStreak++;
          if (currentStreak > bestStreak) {
            bestStreak = currentStreak;
            console.log(chalk.green.bold('🎉 NEW BEST STREAK! 🎉'));
          }
        } else {
          if (currentStreak > 0) {
            console.log(chalk.red.bold(`💔 Streak broken at ${currentStreak}!`));
          }
          currentStreak = 0;
        }
        
        // Record the guess in statistics
        await this.statisticsManager.recordGuess(guess, result);
        
        // Show result
        const gameResult: GameResult = {
          correct: isCorrect,
          guess: guess,
          result: result
        };
        this.cli.showGameResult(gameResult);
        
        // Display updated streak
        this.cli.displayStreak(currentStreak, bestStreak);
        
        // Show encouragement or motivation
        this.displayStreakMotivation(currentStreak, isCorrect);
        
        console.log();
        
        // Ask if user wants to continue
        if (currentStreak === 0 && !isCorrect) {
          playAgain = await this.cli.promptYesNo('Try again to start a new streak?');
        } else {
          playAgain = await this.cli.promptYesNo('Continue your streak?');
        }
      }
      
      // Display final streak results
      this.displayStreakResults(bestStreak, totalGuesses);
      
    } catch (error) {
      this.cli.handleError(`Streak Challenge error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    
    await this.cli.waitForEnter();
  }

  /**
   * Displays user statistics
   */
  async viewStatistics(): Promise<void> {
    const stats = this.statisticsManager.getStatistics();
    this.cli.displayStatistics(stats);
    await this.cli.waitForEnter();
  }

  /**
   * Shows settings menu and handles configuration changes
   */
  async showSettings(): Promise<void> {
    try {
      const settingsChange = await this.cli.showSettings();
      
      if (settingsChange.key === 'back') {
        return;
      }
      
      if (settingsChange.key === 'reset') {
        try {
          await this.configurationManager.resetConfiguration();
          this.cli.displayMessage('Settings reset to defaults!', 'success');
          this.cli.updateConfiguration(this.configurationManager.getConfiguration());
        } catch (resetError) {
          if (resetError instanceof GameError) {
            this.cli.handleGameError(resetError);
          } else {
            this.cli.handleError('Failed to reset settings to defaults');
          }
        }
        return;
      }
      
      try {
        if (settingsChange.key === 'customFaces') {
          const faces = settingsChange.value as { heads: string; tails: string };
          await this.configurationManager.updateSetting('customHeads', faces.heads);
          await this.configurationManager.updateSetting('customTails', faces.tails);
          this.cli.displayMessage('Custom coin faces updated!', 'success');
        } else {
          await this.configurationManager.updateSetting(settingsChange.key as any, settingsChange.value);
          this.cli.displayMessage(`Setting "${settingsChange.key}" updated!`, 'success');
        }
        
        // Update CLI with new configuration
        this.cli.updateConfiguration(this.configurationManager.getConfiguration());
      } catch (updateError) {
        if (updateError instanceof GameError) {
          this.cli.handleGameError(updateError);
        } else {
          this.cli.handleError(`Failed to update setting: ${updateError instanceof Error ? updateError.message : 'Unknown error'}`);
        }
      }
      
    } catch (error) {
      if (error instanceof GameError) {
        this.cli.handleGameError(error);
      } else {
        this.cli.handleError(`Settings error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
    
    await this.cli.waitForEnter();
  }

  /**
   * Shows help information
   */
  showHelp(): void {
    this.cli.displayHelp();
  }

  /**
   * Quits the game
   */
  quit(): void {
    this.cli.displayMessage('Thanks for playing Flep! 🪙', 'success');
    this.isRunning = false;
  }

  /**
   * Helper method to prompt user for coin guess
   */
  private async promptForGuess(): Promise<CoinSide | null> {
    this.cli.displayMessage('Make your guess:', 'info');
    console.log('1. Heads');
    console.log('2. Tails');
    console.log('3. Back to menu');
    
    try {
      const choice = await this.promptValidatedChoice('Select your guess (1-3): ', ['1', '2', '3']);
      
      switch (choice) {
        case '1':
          return CoinSide.HEADS;
        case '2':
          return CoinSide.TAILS;
        case '3':
          return null; // Back to menu
        default:
          // This should never happen due to validation
          throw new GameError('Invalid choice after validation', ErrorCategory.RUNTIME, true);
      }
    } catch (error) {
      if (error instanceof GameError && error.recoverable) {
        this.cli.handleGameError(error);
        return this.promptForGuess();
      }
      throw error;
    }
  }

  /**
   * Helper method to prompt user for number of rounds in Best of X mode
   */
  private async promptForRounds(): Promise<number | null> {
    this.cli.displayMessage('Select number of rounds:', 'info');
    console.log('1. Best of 3');
    console.log('2. Best of 5');
    console.log('3. Best of 7');
    console.log('4. Best of 9');
    console.log('5. Custom (3-21, odd numbers only)');
    console.log('6. Back to menu');
    
    try {
      const choice = await this.promptValidatedChoice('Select option (1-6): ', ['1', '2', '3', '4', '5', '6']);
      
      switch (choice) {
        case '1':
          return 3;
        case '2':
          return 5;
        case '3':
          return 7;
        case '4':
          return 9;
        case '5':
          return await this.promptCustomRounds();
        case '6':
          return null; // Back to menu
        default:
          // This should never happen due to validation
          throw new GameError('Invalid choice after validation', ErrorCategory.RUNTIME, true);
      }
    } catch (error) {
      if (error instanceof GameError && error.recoverable) {
        this.cli.handleGameError(error);
        return this.promptForRounds();
      }
      throw error;
    }
  }

  /**
   * Helper method to prompt user for custom number of rounds
   */
  private async promptCustomRounds(): Promise<number> {
    try {
      const rounds = await this.cli.promptNumber('Enter number of rounds (3-21, odd numbers only): ', 3, 21);
      
      if (rounds % 2 === 0) {
        throw new GameError(
          'Number of rounds must be odd to avoid ties.',
          ErrorCategory.INPUT_VALIDATION,
          true
        );
      }
      
      return rounds;
    } catch (error) {
      if (error instanceof GameError && error.recoverable) {
        this.cli.handleGameError(error);
        return this.promptCustomRounds();
      }
      throw error;
    }
  }

  /**
   * Displays the final results of a Best of X game
   */
  private displayBestOfXResults(headsWins: number, tailsWins: number, totalRounds: number, roundsPlayed: number): void {
    console.log();
    console.log(chalk.bold.blue('🏆 Best of X Final Results'));
    console.log(chalk.gray('═'.repeat(40)));
    
    // Display final score
    console.log(chalk.white(`Final Score: ${chalk.cyan('Heads')} ${headsWins} - ${tailsWins} ${chalk.yellow('Tails')}`));
    console.log(chalk.white(`Rounds Played: ${roundsPlayed} of ${totalRounds}`));
    
    // Determine and display winner
    if (headsWins > tailsWins) {
      console.log(chalk.green.bold(`🎉 HEADS WINS! 🎉`));
      console.log(chalk.cyan(`Heads won ${headsWins} out of ${roundsPlayed} rounds!`));
    } else if (tailsWins > headsWins) {
      console.log(chalk.green.bold(`🎉 TAILS WINS! 🎉`));
      console.log(chalk.yellow(`Tails won ${tailsWins} out of ${roundsPlayed} rounds!`));
    } else {
      console.log(chalk.blue.bold(`🤝 IT'S A TIE! 🤝`));
      console.log(chalk.white(`Both sides won ${headsWins} rounds each!`));
    }
    
    // Display win percentage
    const headsPercentage = Math.round((headsWins / roundsPlayed) * 100);
    const tailsPercentage = Math.round((tailsWins / roundsPlayed) * 100);
    
    console.log();
    console.log(chalk.white('Win Percentages:'));
    console.log(chalk.cyan(`  Heads: ${headsPercentage}%`));
    console.log(chalk.yellow(`  Tails: ${tailsPercentage}%`));
    
    console.log();
  }

  /**
   * Displays motivational messages based on current streak
   */
  private displayStreakMotivation(currentStreak: number, isCorrect: boolean): void {
    if (!isCorrect) {
      const messages = [
        "Don't give up! Every expert was once a beginner.",
        "Shake it off and try again!",
        "The next flip could start your best streak yet!",
        "Even the best streaks start with a single correct guess!"
      ];
      const randomMessage = messages[Math.floor(Math.random() * messages.length)];
      console.log(chalk.blue(`💪 ${randomMessage}`));
      return;
    }

    // Motivational messages for correct guesses
    if (currentStreak === 1) {
      console.log(chalk.green('🌟 Great start! Keep it going!'));
    } else if (currentStreak === 3) {
      console.log(chalk.green('🔥 You\'re on fire! Three in a row!'));
    } else if (currentStreak === 5) {
      console.log(chalk.green('⚡ Amazing! Five correct guesses!'));
    } else if (currentStreak === 10) {
      console.log(chalk.green('🚀 Incredible! Double digits!'));
    } else if (currentStreak === 15) {
      console.log(chalk.green('🏆 Legendary! Fifteen in a row!'));
    } else if (currentStreak >= 20) {
      console.log(chalk.green('👑 You are the Coin Flip Master!'));
    } else if (currentStreak > 1) {
      console.log(chalk.green(`✨ Excellent! ${currentStreak} in a row!`));
    }
  }

  /**
   * Displays the final results of a Streak Challenge
   */
  private displayStreakResults(bestStreak: number, totalGuesses: number): void {
    console.log();
    console.log(chalk.bold.blue('🏆 Streak Challenge Results'));
    console.log(chalk.gray('═'.repeat(40)));
    
    console.log(chalk.white(`Best Streak: ${chalk.green.bold(bestStreak)} correct guesses in a row`));
    console.log(chalk.white(`Total Guesses: ${totalGuesses}`));
    
    if (totalGuesses > 0) {
      const accuracy = Math.round((bestStreak / totalGuesses) * 100);
      console.log(chalk.white(`Best Streak Accuracy: ${chalk.cyan(accuracy + '%')}`));
    }
    
    // Display achievement messages based on best streak
    console.log();
    if (bestStreak === 0) {
      console.log(chalk.yellow('🎯 Keep practicing! Your first streak is just around the corner!'));
    } else if (bestStreak < 3) {
      console.log(chalk.blue('🌱 Good start! Try to reach a streak of 3 next time!'));
    } else if (bestStreak < 5) {
      console.log(chalk.green('🌟 Nice work! Can you reach 5 in a row?'));
    } else if (bestStreak < 10) {
      console.log(chalk.green('🔥 Impressive! Double digits are within reach!'));
    } else if (bestStreak < 15) {
      console.log(chalk.green('⚡ Outstanding! You\'re becoming a coin flip expert!'));
    } else if (bestStreak < 20) {
      console.log(chalk.green('🚀 Incredible streak! You\'re in the top tier!'));
    } else {
      console.log(chalk.green('👑 Legendary performance! You are a true Coin Flip Master!'));
    }
    
    console.log();
  }

  /**
   * Helper method to prompt user for a validated choice
   */
  private async promptValidatedChoice(question: string, validChoices: string[]): Promise<string> {
    const maxAttempts = 3;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const answer = await this.cli.promptUser(question);
      const trimmed = answer.trim();
      
      if (validChoices.includes(trimmed)) {
        return trimmed;
      }
      
      this.cli.handleError(`Invalid choice. Please select one of: ${validChoices.join(', ')}`);
      attempts++;
    }
    
    throw new GameError(
      `Failed to get valid choice after ${maxAttempts} attempts`,
      ErrorCategory.INPUT_VALIDATION,
      true
    );
  }
}