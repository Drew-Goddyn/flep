import chalk from 'chalk';
import { Statistics } from '../interfaces/game';
import { Configuration } from '../interfaces/storage';
import { CLIHelpSystem } from './help-system';

export class DisplayFormatter {
  
  static formatStatistics(stats: Statistics): void {
    console.clear();
    console.log(chalk.bold.blue('📊 Your Game Statistics'));
    console.log(chalk.gray('═'.repeat(50)));
    console.log();

    // Create a formatted table
    const tableData = [
      ['📈 Total Flips', stats.totalFlips.toString()],
      ['🎯 Total Guesses', stats.totalGuesses.toString()],
      ['✅ Correct Guesses', stats.correctGuesses.toString()],
      ['📊 Win Percentage', `${stats.winPercentage.toFixed(1)}%`],
      ['🔥 Current Streak', stats.currentStreak.toString()],
      ['🏆 Longest Streak', stats.longestStreak.toString()],
      ['📅 Last Played', stats.lastPlayed.toLocaleDateString()]
    ];

    // Calculate column widths
    const maxLabelWidth = Math.max(...tableData.map(row => row[0].length));
    const maxValueWidth = Math.max(...tableData.map(row => row[1].length));

    // Display table with proper alignment
    tableData.forEach(([label, value]) => {
      const paddedLabel = label.padEnd(maxLabelWidth + 2);
      const paddedValue = value.padStart(maxValueWidth);
      
      console.log(chalk.white(`${paddedLabel}${chalk.cyan('│')} ${chalk.yellow.bold(paddedValue)}`));
    });

    console.log();
    console.log(chalk.gray('═'.repeat(50)));

    // Add performance indicators
    this.displayPerformanceIndicators(stats);
    console.log();
  }

  static displayPerformanceIndicators(stats: Statistics): void {
    console.log(chalk.bold.magenta('🎖️  Performance Indicators'));
    console.log(chalk.gray('─'.repeat(30)));

    if (stats.totalGuesses === 0) {
      console.log(chalk.gray('   No guessing games played yet'));
      return;
    }

    // Performance rating based on win percentage
    let rating = '';
    let ratingColor = chalk.gray;
    
    if (stats.winPercentage >= 70) {
      rating = '🌟 Excellent';
      ratingColor = chalk.green.bold;
    } else if (stats.winPercentage >= 60) {
      rating = '⭐ Great';
      ratingColor = chalk.blue.bold;
    } else if (stats.winPercentage >= 50) {
      rating = '👍 Good';
      ratingColor = chalk.yellow.bold;
    } else if (stats.winPercentage >= 40) {
      rating = '📈 Improving';
      ratingColor = chalk.yellow;
    } else {
      rating = '🎯 Keep Trying';
      ratingColor = chalk.red;
    }

    console.log(`   Skill Level: ${ratingColor(rating)}`);

    // Streak indicators
    if (stats.longestStreak >= 10) {
      console.log(chalk.yellow.bold('   🏆 Streak Master!'));
    } else if (stats.longestStreak >= 5) {
      console.log(chalk.blue('   🔥 Hot Streak!'));
    }

    // Activity level
    if (stats.totalFlips >= 100) {
      console.log(chalk.green('   🎮 Active Player'));
    } else if (stats.totalFlips >= 50) {
      console.log(chalk.yellow('   🪙 Regular Flipper'));
    }
  }

  static formatSettingsMenu(config: Configuration): void {
    console.clear();
    console.log(chalk.bold.blue('⚙️  Game Settings'));
    console.log(chalk.gray('═'.repeat(40)));
    console.log();

    // Current settings display
    console.log(chalk.bold.white('Current Settings:'));
    console.log(chalk.gray('─'.repeat(20)));
    
    const settingsData = [
      ['🎬 Animation Speed', this.getSpeedDisplay(config.animationSpeed)],
      ['🪙 Custom Heads', config.customHeads || 'HEADS'],
      ['🪙 Custom Tails', config.customTails || 'TAILS'],
      ['🎨 Colors Enabled', config.colorEnabled ? '✅ Yes' : '❌ No'],
      ['🔊 Sound Enabled', config.soundEnabled ? '✅ Yes' : '❌ No']
    ];

    settingsData.forEach(([label, value]) => {
      const paddedLabel = label.padEnd(20);
      console.log(chalk.white(`${paddedLabel}${chalk.cyan('│')} ${chalk.yellow(value)}`));
    });

    console.log();
    console.log(chalk.gray('═'.repeat(40)));
    console.log();

    // Menu options
    console.log(chalk.bold.white('Available Options:'));
    console.log(chalk.gray('─'.repeat(20)));
    console.log(chalk.white('1. 🎬 Change Animation Speed'));
    console.log(chalk.white('2. 🪙 Set Custom Coin Faces'));
    console.log(chalk.white('3. 🎨 Toggle Colors'));
    console.log(chalk.white('4. 🔊 Toggle Sound'));
    console.log(chalk.white('5. 🔄 Reset to Defaults'));
    console.log(chalk.white('6. 🔙 Back to Main Menu'));
    console.log();
  }

  static getSpeedDisplay(speed: string): string {
    switch (speed) {
      case 'slow': return '🐌 Slow';
      case 'fast': return '⚡ Fast';
      case 'normal':
      default: return '⚖️  Normal';
    }
  }

  static displayHelp(): void {
    CLIHelpSystem.displayInGameHelp();
    console.log(chalk.cyan('Press Enter to return to the main menu...'));
  }

  static displayGameModeHeader(mode: string, description: string): void {
    console.clear();
    console.log(chalk.bold.blue(`🎮 ${mode}`));
    console.log(chalk.gray('═'.repeat(mode.length + 4)));
    console.log(chalk.white(description));
    console.log();
  }

  static displayScore(current: number, total: number, mode: string = 'Score'): void {
    const percentage = total > 0 ? ((current / total) * 100).toFixed(1) : '0.0';
    console.log(chalk.bold.magenta(`📊 ${mode}: ${current}/${total} (${percentage}%)`));
    console.log();
  }

  static displayStreak(current: number, best: number): void {
    const streakColor = current >= 5 ? chalk.red.bold : current >= 3 ? chalk.yellow.bold : chalk.white;
    console.log(streakColor(`🔥 Current Streak: ${current}`));
    console.log(chalk.cyan(`🏆 Best Streak: ${best}`));
    console.log();
  }

  static createProgressBar(current: number, total: number, width: number = 20): string {
    const percentage = Math.min(current / total, 1);
    const filled = Math.floor(percentage * width);
    const empty = width - filled;
    
    const filledBar = '█'.repeat(filled);
    const emptyBar = '░'.repeat(empty);
    
    return chalk.green(filledBar) + chalk.gray(emptyBar);
  }
}