# Technology Stack

## Core Technologies

- **Language**: TypeScript/Node.js for cross-platform compatibility
- **CLI Framework**: Commander.js for argument parsing and CLI structure
- **Terminal Control**: ANSI escape codes for animations and colors
- **Testing Framework**: Vitest for unit and integration testing
- **Build System**: TypeScript compiler with npm scripts

## Key Dependencies

- `commander` - CLI argument parsing and command structure
- `chalk` - Terminal string styling and colors
- `figlet` - ASCII art text generation
- `vitest` - Modern testing framework (faster than Jest, native TypeScript support)
- `@types/node` - TypeScript definitions for Node.js

## Project Structure

```
src/
├── interfaces/     # TypeScript interfaces and types
├── engine/        # Core coin logic and game mechanics
├── storage/       # Data persistence layer
├── cli/          # Terminal interface and animations
├── controller/   # Game flow orchestration
└── index.ts      # Main entry point

tests/            # Jest test files
dist/            # Compiled JavaScript output
```

## Common Commands

### Development
```bash
npm run dev          # Start development with watch mode
npm run build        # Compile TypeScript to JavaScript
npm run test         # Run Vitest test suite
npm run test:watch   # Run tests in watch mode
npm run test:ui      # Run tests with Vitest UI
```

### Installation & Usage
```bash
npm install          # Install dependencies
npm run build        # Build the application
npm link            # Link for global CLI usage
flep                # Run the game
flep --help         # Show help information
```

## Code Standards

- Use TypeScript strict mode for type safety
- Implement proper error handling with try-catch blocks
- Follow async/await patterns for file operations
- Use dependency injection for testability
- Maintain clear separation of concerns between layers