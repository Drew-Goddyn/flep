#!/usr/bin/env node

// Main entry point for the Flep coin game CLI application

import { Command } from 'commander';
import { GameController } from './controller/game-controller.js';
import { CLIHelpSystem } from './cli/help-system.js';

const program = new Command();

program
  .name('flep')
  .description('A terminal-based coin flipping game with multiple game modes and statistics tracking')
  .version('1.0.0');

// Add help command that shows comprehensive help
program
  .command('help')
  .description('Show comprehensive help information')
  .action(() => {
    CLIHelpSystem.displayCommandLineHelp();
    process.exit(0);
  });

// Override the default help option to show our custom help
program.helpOption(false); // Disable default help
program.option('-h, --help', 'Show comprehensive help information');

// Default action when no command is specified
program
  .action(async (options) => {
    // Check if help was requested
    if (options.help) {
      CLIHelpSystem.displayCommandLineHelp();
      process.exit(0);
    }
    
    try {
      const gameController = new GameController();
      await gameController.start();
    } catch (error) {
      // Enhanced error handling with proper exit codes
      if (error instanceof Error) {
        console.error('❌ Failed to start game:', error.message);
        
        // Check for specific error types that might indicate system issues
        if (error.message.includes('EACCES')) {
          console.error('💡 This appears to be a permission error. Try running with appropriate permissions.');
          process.exit(126); // Permission denied exit code
        } else if (error.message.includes('ENOSPC')) {
          console.error('💡 This appears to be a disk space error. Free up some space and try again.');
          process.exit(28); // No space left on device
        } else if (error.message.includes('ENOENT')) {
          console.error('💡 This appears to be a file not found error. The application may not be properly installed.');
          process.exit(2); // File not found
        }
      } else {
        console.error('❌ An unknown error occurred while starting the game');
      }
      
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();