import * as readline from 'readline';
import chalk from 'chalk';
import figlet from 'figlet';
import { CLIInterface, MenuChoice, SettingsChange, GameError, ErrorCategory } from '../interfaces/cli';
import { CoinResult, GameResult, Statistics } from '../interfaces/game';
import { Configuration } from '../interfaces/storage';
import { CoinAnimator } from './animations';
import { DisplayFormatter } from './displays';

export class TerminalCLIInterface implements CLIInterface {
  private rl: readline.Interface;
  private animator: CoinAnimator;

  constructor(private config: Configuration) {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    this.animator = new CoinAnimator(config);
  }

  displayWelcome(): void {
    console.clear();
    
    // Display ASCII art title
    const title = figlet.textSync('FLEP', {
      font: 'Standard',
      horizontalLayout: 'default',
      verticalLayout: 'default'
    });
    
    console.log(chalk.cyan(title));
    console.log(chalk.yellow('🪙 Welcome to Flep - The Ultimate Coin Flipping Game! 🪙'));
    console.log(chalk.gray('═'.repeat(60)));
    console.log();
  }

  async showMainMenu(): Promise<MenuChoice> {
    console.log(chalk.bold.blue('📋 Main Menu'));
    console.log(chalk.gray('─'.repeat(30)));
    console.log(chalk.white('1. 🪙 Quick Flip'));
    console.log(chalk.white('2. 🎯 Guessing Game'));
    console.log(chalk.white('3. 🏆 Best of X'));
    console.log(chalk.white('4. 🔥 Streak Challenge'));
    console.log(chalk.white('5. 📊 View Statistics'));
    console.log(chalk.white('6. ⚙️  Settings'));
    console.log(chalk.white('7. ❓ Help'));
    console.log(chalk.white('8. 🚪 Quit'));
    console.log();

    const choice = await this.promptValidatedChoice('Select an option (1-8): ', ['1', '2', '3', '4', '5', '6', '7', '8']);
    
    switch (choice) {
      case '1': return MenuChoice.QUICK_FLIP;
      case '2': return MenuChoice.GUESSING_GAME;
      case '3': return MenuChoice.BEST_OF_X;
      case '4': return MenuChoice.STREAK_CHALLENGE;
      case '5': return MenuChoice.VIEW_STATS;
      case '6': return MenuChoice.SETTINGS;
      case '7': return MenuChoice.HELP;
      case '8': return MenuChoice.QUIT;
      default:
        // This should never happen due to validation, but safety first
        throw new GameError('Invalid menu choice after validation', ErrorCategory.RUNTIME, true);
    }
  }

  async displayFlipAnimation(result: CoinResult): Promise<void> {
    await this.animator.playFlipAnimation(result);
  }

  showGameResult(result: GameResult): void {
    console.log();
    console.log(chalk.bold.blue('🎲 Game Result'));
    console.log(chalk.gray('─'.repeat(20)));
    
    if (result.guess) {
      console.log(chalk.white(`Your guess: ${chalk.cyan(result.guess.toUpperCase())}`));
    }
    
    console.log(chalk.white(`Coin result: ${chalk.yellow(result.result.side.toUpperCase())}`));
    
    if (result.guess) {
      if (result.correct) {
        console.log(chalk.green.bold('✅ Correct! Well done!'));
      } else {
        console.log(chalk.red.bold('❌ Wrong! Better luck next time!'));
      }
    }
    
    if (result.score !== undefined) {
      console.log(chalk.white(`Score: ${chalk.magenta(result.score)}`));
    }
    
    console.log();
  }

  displayStatistics(stats: Statistics): void {
    DisplayFormatter.formatStatistics(stats);
  }

  async showSettings(): Promise<SettingsChange> {
    DisplayFormatter.formatSettingsMenu(this.config);

    const choice = await this.promptValidatedChoice('Select option (1-6): ', ['1', '2', '3', '4', '5', '6']);
    
    switch (choice) {
      case '1':
        return { key: 'animationSpeed', value: await this.promptAnimationSpeed() };
      case '2':
        return { key: 'customFaces', value: await this.promptCustomFaces() };
      case '3':
        return { key: 'colorEnabled', value: !this.config.colorEnabled };
      case '4':
        return { key: 'soundEnabled', value: !this.config.soundEnabled };
      case '5':
        return { key: 'reset', value: true };
      case '6':
      default:
        return { key: 'back', value: null };
    }
  }

  handleError(error: string): void {
    console.log();
    console.log(chalk.red.bold('❌ Error: ') + chalk.red(error));
    console.log();
  }

  handleGameError(error: GameError): void {
    console.log();
    
    // Different styling based on error category
    const categoryIcons = {
      [ErrorCategory.INPUT_VALIDATION]: '⚠️',
      [ErrorCategory.FILE_SYSTEM]: '💾',
      [ErrorCategory.RUNTIME]: '⚡'
    };
    
    const categoryColors = {
      [ErrorCategory.INPUT_VALIDATION]: chalk.yellow,
      [ErrorCategory.FILE_SYSTEM]: chalk.red,
      [ErrorCategory.RUNTIME]: chalk.magenta
    };
    
    const icon = categoryIcons[error.category] || '❌';
    const color = categoryColors[error.category] || chalk.red;
    
    console.log(color.bold(`${icon} ${error.category.replace('_', ' ').toUpperCase()}: `) + color(error.message));
    
    // Show recovery suggestions for recoverable errors
    if (error.recoverable) {
      console.log(chalk.gray('💡 This error is recoverable. You can continue using the application.'));
    } else {
      console.log(chalk.red.bold('⚠️  This is a critical error that may affect application functionality.'));
    }
    
    console.log();
  }

  // Helper methods for user input and validation
  async promptUser(question: string): Promise<string> {
    const answer = await this.promptUserRaw(question);
    return this.sanitizeInput(answer);
  }

  private async promptAnimationSpeed(): Promise<string> {
    console.log(chalk.white('Animation Speed Options:'));
    console.log(chalk.white('1. Slow'));
    console.log(chalk.white('2. Normal'));
    console.log(chalk.white('3. Fast'));
    
    const choice = await this.promptValidatedChoice('Select speed (1-3): ', ['1', '2', '3']);
    
    switch (choice) {
      case '1': return 'slow';
      case '2': return 'normal';
      case '3': return 'fast';
      default:
        // This should never happen due to validation
        return 'normal';
    }
  }

  private async promptCustomFaces(): Promise<{ heads: string; tails: string }> {
    const heads = await this.promptValidatedString(
      'Enter custom text for HEADS (or press Enter to keep default): ',
      'HEADS',
      1,
      20
    );
    
    const tails = await this.promptValidatedString(
      'Enter custom text for TAILS (or press Enter to keep default): ',
      'TAILS',
      1,
      20
    );
    
    return { heads, tails };
  }

  private async promptValidatedString(
    question: string, 
    defaultValue: string, 
    minLength: number = 1, 
    maxLength: number = 50
  ): Promise<string> {
    const answer = await this.promptUser(question);
    const trimmed = answer.trim();
    
    // Use default if empty
    if (!trimmed) {
      return defaultValue;
    }
    
    // Validate length
    if (trimmed.length < minLength) {
      throw new GameError(
        `Input must be at least ${minLength} character${minLength > 1 ? 's' : ''} long`,
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    if (trimmed.length > maxLength) {
      throw new GameError(
        `Input must be no more than ${maxLength} characters long`,
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    // Sanitize input - remove potentially problematic characters
    const sanitized = trimmed.replace(/[^\w\s\-_!@#$%^&*()+=<>?]/g, '');
    
    if (sanitized !== trimmed) {
      console.log(chalk.yellow('⚠️  Some special characters were removed from your input.'));
    }
    
    return sanitized;
  }

  async promptYesNo(question: string): Promise<boolean> {
    const validAnswers = ['y', 'yes', 'n', 'no'];
    const answer = await this.promptValidatedChoice(`${question} (y/n): `, validAnswers, true);
    return answer === 'y' || answer === 'yes';
  }

  async promptNumber(question: string, min: number = 1, max: number = 100): Promise<number> {
    const maxAttempts = 3;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const answer = await this.promptUser(question);
      const trimmed = answer.trim();
      
      // Check for empty input
      if (!trimmed) {
        this.handleError('Please enter a number, not an empty value.');
        attempts++;
        continue;
      }
      
      // Check for non-numeric input
      if (!/^-?\d+$/.test(trimmed)) {
        this.handleError('Please enter a valid number (digits only).');
        attempts++;
        continue;
      }
      
      const num = parseInt(trimmed, 10);
      
      // Check for parsing errors (shouldn't happen with regex check, but safety first)
      if (isNaN(num)) {
        this.handleError('Please enter a valid number.');
        attempts++;
        continue;
      }
      
      // Check bounds
      if (num < min || num > max) {
        this.handleError(`Please enter a number between ${min} and ${max}.`);
        attempts++;
        continue;
      }
      
      return num;
    }
    
    // If we've exhausted attempts, throw an error
    throw new GameError(
      `Failed to get valid number input after ${maxAttempts} attempts`,
      ErrorCategory.INPUT_VALIDATION,
      true
    );
  }

  async waitForEnter(message: string = 'Press Enter to continue...'): Promise<void> {
    await this.promptUser(chalk.gray(message));
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async displayQuickFlip(result: CoinResult): Promise<void> {
    await this.animator.playQuickFlip(result);
  }

  displayStaticFlip(result: CoinResult): void {
    this.animator.displayStaticResult(result);
  }

  displayHelp(): void {
    DisplayFormatter.displayHelp();
  }

  displayGameModeHeader(mode: string, description: string): void {
    DisplayFormatter.displayGameModeHeader(mode, description);
  }

  displayScore(current: number, total: number, mode: string = 'Score'): void {
    DisplayFormatter.displayScore(current, total, mode);
  }

  displayStreak(current: number, best: number): void {
    DisplayFormatter.displayStreak(current, best);
  }

  displayProgressBar(current: number, total: number, width: number = 20): string {
    return DisplayFormatter.createProgressBar(current, total, width);
  }

  updateConfiguration(config: Configuration): void {
    this.config = config;
    this.animator = new CoinAnimator(config);
  }

  clearScreen(): void {
    console.clear();
  }

  displayMessage(message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info'): void {
    const colors = {
      info: chalk.blue,
      success: chalk.green,
      warning: chalk.yellow,
      error: chalk.red
    };
    
    const icons = {
      info: 'ℹ️',
      success: '✅',
      warning: '⚠️',
      error: '❌'
    };
    
    console.log(colors[type](`${icons[type]} ${message}`));
    console.log();
  }

  close(): void {
    this.rl.close();
  }

  /**
   * Prompts user for a choice from a list of valid options with validation
   */
  private async promptValidatedChoice(
    question: string, 
    validChoices: string[], 
    caseInsensitive: boolean = false
  ): Promise<string> {
    const maxAttempts = 3;
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const answer = await this.promptUserRaw(question);
      const trimmed = answer.trim();
      
      // Check for empty input
      if (!trimmed) {
        this.handleError('Please enter a choice, not an empty value.');
        attempts++;
        continue;
      }
      
      // Sanitize input - remove potentially dangerous characters
      const sanitized = this.sanitizeInput(trimmed);
      
      // Check if choice is valid
      const comparison = caseInsensitive ? sanitized.toLowerCase() : sanitized;
      const validOptions = caseInsensitive ? validChoices.map(c => c.toLowerCase()) : validChoices;
      
      if (validOptions.includes(comparison)) {
        return caseInsensitive ? comparison : sanitized;
      }
      
      this.handleError(`Invalid choice. Please select one of: ${validChoices.join(', ')}`);
      attempts++;
    }
    
    throw new GameError(
      `Failed to get valid choice after ${maxAttempts} attempts`,
      ErrorCategory.INPUT_VALIDATION,
      true
    );
  }

  /**
   * Raw prompt user method without sanitization (for internal use)
   */
  private async promptUserRaw(question: string): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(chalk.cyan(question), (answer) => {
        resolve(answer);
      });
    });
  }

  /**
   * Sanitizes user input to prevent injection attacks and remove dangerous characters
   */
  private sanitizeInput(input: string): string {
    // Remove null bytes and control characters except newline and tab
    let sanitized = input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    
    // Remove potential script injection patterns
    sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    sanitized = sanitized.replace(/javascript:/gi, '');
    sanitized = sanitized.replace(/on\w+\s*=/gi, '');
    
    // Limit length to prevent buffer overflow attacks
    if (sanitized.length > 1000) {
      sanitized = sanitized.substring(0, 1000);
    }
    
    return sanitized;
  }

  /**
   * Validates that a string contains only safe characters
   */
  private validateSafeString(input: string): boolean {
    // Allow alphanumeric, spaces, and common punctuation
    const safePattern = /^[a-zA-Z0-9\s\-_!@#$%^&*()+=<>?.,;:'"[\]{}|\\~`]*$/;
    return safePattern.test(input);
  }
}