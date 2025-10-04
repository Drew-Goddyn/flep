# Flep - Coin Flipping Game

A terminal-based coin flipping game with multiple game modes, statistics tracking, and customizable settings.

## Features

- Interactive coin flipping with animated sequences
- Multiple game modes (Quick Flip, Guessing Game, Best of X, Streak Challenge)
- Statistics tracking with persistent user data
- Customizable settings including animation speed and custom coin faces
- Cross-platform CLI application built with TypeScript/Node.js

## Installation

```bash
npm install
npm run build
npm link  # For global CLI usage
```

## Development

```bash
npm install          # Install dependencies
npm run dev          # Start development with watch mode
npm run build        # Compile TypeScript to JavaScript
npm run test         # Run test suite
npm run test:watch   # Run tests in watch mode
npm run test:ui      # Run tests with Vitest UI
```

## Usage

```bash
flep                # Run the game
flep --help         # Show help information
```

## Project Structure

```
src/
├── interfaces/     # TypeScript interfaces and types
├── engine/        # Core coin logic and game mechanics
├── storage/       # Data persistence layer
├── cli/          # Terminal interface and animations
├── controller/   # Game flow orchestration
└── index.ts      # Main entry point

tests/            # Test files
├── unit/         # Unit tests
├── integration/  # Integration tests
└── __mocks__/   # Test mocks

dist/            # Compiled JavaScript output
```

## Requirements

- Node.js >= 18.0.0
- npm or yarn

## License

MIT