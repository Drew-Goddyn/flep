#!/usr/bin/env node

// Main entry point for the Flep coin game CLI application

import { Command } from 'commander';

const program = new Command();

program
  .name('flep')
  .description('A terminal-based coin flipping game')
  .version('1.0.0');

program
  .option('-h, --help', 'display help for command')
  .action(() => {
    // Main game logic will be implemented in later tasks
    console.log('🪙 Welcome to Flep - The Coin Flipping Game!');
    console.log('Game implementation coming soon...');
  });

// Parse command line arguments
program.parse();