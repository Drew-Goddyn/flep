import chalk from 'chalk';
import figlet from 'figlet';

/**
 * Comprehensive help system for the Flep coin game
 * Provides both command-line help and contextual in-game help
 */
export class CLIHelpSystem {
  
  /**
   * Displays comprehensive command-line help information
   */
  static displayCommandLineHelp(): void {
    console.clear();
    
    // Display title
    const title = figlet.textSync('FLEP', {
      font: 'Small',
      horizontalLayout: 'default',
      verticalLayout: 'default'
    });
    
    console.log(chalk.cyan(title));
    console.log(chalk.yellow('🪙 The Ultimate Terminal Coin Flipping Game 🪙'));
    console.log(chalk.gray('═'.repeat(60)));
    console.log();

    // Usage section
    console.log(chalk.bold.blue('📖 USAGE'));
    console.log(chalk.gray('─'.repeat(10)));
    console.log(chalk.white('  flep              Start the interactive game'));
    console.log(chalk.white('  flep help         Show this help information'));
    console.log(chalk.white('  flep --version    Show version information'));
    console.log();

    // Game modes section
    console.log(chalk.bold.blue('🎮 GAME MODES'));
    console.log(chalk.gray('─'.repeat(15)));
    
    const gameModes = [
      {
        name: '🪙 Quick Flip',
        description: 'Simple coin flip with smooth animation',
        details: 'Perfect for quick decisions or just enjoying the flip animation'
      },
      {
        name: '🎯 Guessing Game',
        description: 'Predict the outcome and track your accuracy',
        details: 'Test your luck and intuition while building statistics'
      },
      {
        name: '🏆 Best of X',
        description: 'Play multiple rounds (3, 5, 7, 9, or custom)',
        details: 'See which side wins the most in a series of flips'
      },
      {
        name: '🔥 Streak Challenge',
        description: 'How many correct guesses can you make in a row?',
        details: 'Challenge yourself to build the longest winning streak'
      }
    ];

    gameModes.forEach(mode => {
      console.log(chalk.yellow.bold(`  ${mode.name}`));
      console.log(chalk.white(`    ${mode.description}`));
      console.log(chalk.gray(`    ${mode.details}`));
      console.log();
    });

    // Features section
    console.log(chalk.bold.blue('✨ FEATURES'));
    console.log(chalk.gray('─'.repeat(12)));
    
    const features = [
      '📊 Persistent statistics tracking across sessions',
      '🎬 Customizable animation speeds (slow/normal/fast)',
      '🪙 Custom coin face text (replace HEADS/TAILS)',
      '🎨 Colorful terminal interface with emojis',
      '🔊 Optional sound effects (coming soon)',
      '💾 Automatic save/load of preferences and stats',
      '🏆 Achievement system and performance indicators',
      '📈 Detailed win percentage and streak tracking'
    ];

    features.forEach(feature => {
      console.log(chalk.white(`  ${feature}`));
    });
    console.log();

    // Controls section
    console.log(chalk.bold.blue('🎮 CONTROLS'));
    console.log(chalk.gray('─'.repeat(12)));
    console.log(chalk.white('  • Use number keys (1-8) to navigate menus'));
    console.log(chalk.white('  • Type "y" or "n" for yes/no questions'));
    console.log(chalk.white('  • Press Enter to continue or confirm'));
    console.log(chalk.white('  • Use Ctrl+C to exit at any time'));
    console.log();

    // Tips section
    console.log(chalk.bold.blue('💡 TIPS & TRICKS'));
    console.log(chalk.gray('─'.repeat(18)));
    console.log(chalk.white('  • Coin flips are truly random - no patterns to exploit!'));
    console.log(chalk.white('  • Your statistics persist between game sessions'));
    console.log(chalk.white('  • Try different animation speeds to find your preference'));
    console.log(chalk.white('  • Custom coin faces make the game more personal'));
    console.log(chalk.white('  • Streak Challenge is great for testing your intuition'));
    console.log(chalk.white('  • Best of X mode is perfect for settling disputes'));
    console.log();

    // Data storage section
    console.log(chalk.bold.blue('💾 DATA STORAGE'));
    console.log(chalk.gray('─'.repeat(16)));
    console.log(chalk.white('  Statistics and settings are stored in:'));
    console.log(chalk.gray('    ~/.flep/statistics.json'));
    console.log(chalk.gray('    ~/.flep/configuration.json'));
    console.log(chalk.white('  Data is automatically saved after each game'));
    console.log();

    // Support section
    console.log(chalk.bold.blue('🆘 SUPPORT'));
    console.log(chalk.gray('─'.repeat(11)));
    console.log(chalk.white('  • Use the in-game help (option 7) for contextual assistance'));
    console.log(chalk.white('  • Check settings menu for customization options'));
    console.log(chalk.white('  • Statistics menu shows detailed performance data'));
    console.log();

    console.log(chalk.gray('═'.repeat(60)));
    console.log(chalk.green('Ready to flip? Just run "flep" to start playing!'));
    console.log();
  }

  /**
   * Displays contextual help within the game interface
   */
  static displayInGameHelp(): void {
    console.clear();
    console.log(chalk.bold.blue('❓ Flep In-Game Help'));
    console.log(chalk.gray('═'.repeat(50)));
    console.log();

    const helpSections = [
      {
        title: '🎮 Game Modes Explained',
        items: [
          {
            name: 'Quick Flip',
            description: 'Simple coin flip with beautiful animation. Perfect for making quick decisions or just enjoying the visual experience.'
          },
          {
            name: 'Guessing Game',
            description: 'Predict whether the coin will land on heads or tails. Your accuracy is tracked and contributes to your overall statistics.'
          },
          {
            name: 'Best of X',
            description: 'Play multiple rounds (3, 5, 7, 9, or custom odd number) and see which side wins the majority. Great for settling disputes!'
          },
          {
            name: 'Streak Challenge',
            description: 'Try to make as many correct guesses in a row as possible. One wrong guess resets your streak to zero!'
          }
        ]
      },
      {
        title: '📊 Understanding Statistics',
        items: [
          {
            name: 'Total Flips',
            description: 'Every coin flip across all game modes is counted here.'
          },
          {
            name: 'Total Guesses',
            description: 'Number of times you\'ve made a prediction in guessing games.'
          },
          {
            name: 'Win Percentage',
            description: 'Your accuracy rate: (Correct Guesses ÷ Total Guesses) × 100'
          },
          {
            name: 'Current Streak',
            description: 'Your current consecutive correct guesses in the active session.'
          },
          {
            name: 'Longest Streak',
            description: 'The highest number of consecutive correct guesses you\'ve ever achieved.'
          }
        ]
      },
      {
        title: '⚙️ Settings & Customization',
        items: [
          {
            name: 'Animation Speed',
            description: 'Choose between slow, normal, or fast coin flip animations to match your preference.'
          },
          {
            name: 'Custom Coin Faces',
            description: 'Replace "HEADS" and "TAILS" with any text you want. Great for themed games or personal touches.'
          },
          {
            name: 'Color Toggle',
            description: 'Enable or disable colorful output for terminals that don\'t support colors well.'
          },
          {
            name: 'Sound Effects',
            description: 'Toggle audio feedback for coin flips (feature coming in future updates).'
          }
        ]
      },
      {
        title: '🏆 Performance Indicators',
        items: [
          {
            name: 'Skill Levels',
            description: 'Based on win percentage: Excellent (70%+), Great (60%+), Good (50%+), Improving (40%+), Keep Trying (<40%)'
          },
          {
            name: 'Achievements',
            description: 'Special badges for milestones like "Streak Master" (10+ streak) or "Active Player" (100+ flips)'
          }
        ]
      },
      {
        title: '💡 Pro Tips',
        items: [
          {
            name: 'Randomness Reality',
            description: 'Each flip is independent with exactly 50% chance for heads or tails. Previous results don\'t affect future flips!'
          },
          {
            name: 'Streak Strategy',
            description: 'There\'s no strategy for streaks - it\'s pure luck! Don\'t overthink it, just have fun.'
          },
          {
            name: 'Best of X Tactics',
            description: 'Use odd numbers of rounds to avoid ties. The game will declare a winner as soon as one side gets majority.'
          },
          {
            name: 'Data Persistence',
            description: 'Your stats and settings are automatically saved. You can safely quit and resume anytime.'
          }
        ]
      }
    ];

    helpSections.forEach(section => {
      console.log(chalk.bold.yellow(section.title));
      console.log(chalk.gray('─'.repeat(section.title.length - 2)));
      
      section.items.forEach(item => {
        if (typeof item === 'string') {
          console.log(chalk.white(`  • ${item}`));
        } else {
          console.log(chalk.cyan(`  ${item.name}:`));
          console.log(chalk.white(`    ${item.description}`));
        }
      });
      console.log();
    });

    console.log(chalk.gray('═'.repeat(50)));
    console.log(chalk.cyan('💡 Remember: The most important tip is to have fun!'));
    console.log();
  }

  /**
   * Displays quick help for specific game modes
   */
  static displayGameModeHelp(mode: string): void {
    const helpContent: { [key: string]: { description: string; tips: string[] } } = {
      'quick-flip': {
        description: 'Simple coin flipping with animation. No guessing required - just enjoy the flip!',
        tips: [
          'Perfect for making quick decisions',
          'Try different animation speeds in settings',
          'Each flip is completely random',
          'Use custom coin faces for themed decisions'
        ]
      },
      'guessing-game': {
        description: 'Predict the coin flip outcome and track your accuracy over time.',
        tips: [
          'Choose heads (1) or tails (2) before each flip',
          'Your accuracy contributes to overall statistics',
          'There\'s no pattern - each flip is 50/50',
          'Focus on having fun rather than being "right"'
        ]
      },
      'best-of-x': {
        description: 'Play multiple rounds and see which side wins the majority.',
        tips: [
          'Choose odd numbers (3, 5, 7, 9) to avoid ties',
          'Game ends early if one side gets majority',
          'Great for settling disputes fairly',
          'Each individual flip is still random'
        ]
      },
      'streak-challenge': {
        description: 'Try to make as many correct guesses in a row as possible.',
        tips: [
          'One wrong guess resets your streak to zero',
          'Your best streak is saved permanently',
          'Don\'t get discouraged by broken streaks',
          'Long streaks are rare but possible!'
        ]
      }
    };

    const content = helpContent[mode];
    if (!content) return;

    console.log(chalk.bold.blue(`❓ ${mode.replace('-', ' ').toUpperCase()} Help`));
    console.log(chalk.gray('═'.repeat(30)));
    console.log();
    
    console.log(chalk.white(content.description));
    console.log();
    
    console.log(chalk.bold.yellow('💡 Tips:'));
    content.tips.forEach(tip => {
      console.log(chalk.white(`  • ${tip}`));
    });
    console.log();
  }

  /**
   * Displays navigation help for menu systems
   */
  static displayNavigationHelp(): void {
    console.log(chalk.bold.blue('🧭 Navigation Help'));
    console.log(chalk.gray('─'.repeat(20)));
    console.log(chalk.white('• Use number keys (1-8) to select menu options'));
    console.log(chalk.white('• Type "y" or "yes" for yes/no questions'));
    console.log(chalk.white('• Type "n" or "no" to decline'));
    console.log(chalk.white('• Press Enter to continue or confirm'));
    console.log(chalk.white('• Use Ctrl+C to exit the game at any time'));
    console.log();
  }

  /**
   * Displays troubleshooting information
   */
  static displayTroubleshooting(): void {
    console.log(chalk.bold.blue('🔧 Troubleshooting'));
    console.log(chalk.gray('─'.repeat(18)));
    console.log();
    
    const issues = [
      {
        problem: 'Colors not displaying correctly',
        solution: 'Disable colors in Settings menu (option 6 → option 3)'
      },
      {
        problem: 'Animation too fast/slow',
        solution: 'Adjust animation speed in Settings menu (option 6 → option 1)'
      },
      {
        problem: 'Statistics not saving',
        solution: 'Check that ~/.flep/ directory is writable'
      },
      {
        problem: 'Game crashes on startup',
        solution: 'Try deleting ~/.flep/ directory to reset all data'
      },
      {
        problem: 'Invalid input errors',
        solution: 'Make sure to enter only the numbers/letters shown in menus'
      }
    ];

    issues.forEach(issue => {
      console.log(chalk.red.bold(`Problem: ${issue.problem}`));
      console.log(chalk.green(`Solution: ${issue.solution}`));
      console.log();
    });
  }
}