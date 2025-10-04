# Project Structure & Organization

## Architecture Pattern

The project follows a **layered architecture** with clear separation of concerns:

```
┌─────────────────────────────────────┐
│           CLI Interface             │
├─────────────────────────────────────┤
│          Game Controller            │
├─────────────────────────────────────┤
│    Game Logic    │    Statistics    │
├─────────────────────────────────────┤
│  Configuration   │   Data Storage   │
└─────────────────────────────────────┘
```

## Directory Structure

```
.kiro/
├── specs/flep-coin-game/    # Project specifications
│   ├── requirements.md      # User stories and acceptance criteria
│   ├── design.md           # Technical design document
│   └── tasks.md            # Implementation roadmap
└── steering/               # AI assistant guidance rules

src/
├── interfaces/             # TypeScript type definitions
│   ├── game.ts            # Game-related interfaces
│   ├── storage.ts         # Data persistence interfaces
│   └── cli.ts             # CLI interface definitions
├── engine/                # Core game logic
│   ├── coin.ts            # Coin flipping mechanics
│   └── statistics.ts      # Game statistics tracking
├── storage/               # Data persistence layer
│   ├── file-storage.ts    # JSON file operations
│   └── config-manager.ts  # Settings management
├── cli/                   # Terminal interface
│   ├── interface.ts       # Main CLI class
│   ├── animations.ts      # Coin flip animations
│   └── menus.ts          # Menu systems
├── controller/            # Game orchestration
│   └── game-controller.ts # Main game flow
└── index.ts              # Application entry point

tests/                     # Jest test files
├── unit/                 # Unit tests
├── integration/          # Integration tests
└── __mocks__/           # Test mocks

dist/                     # Compiled output
```

## Key Design Principles

### Single Responsibility
- Each module handles one specific aspect of the application
- Clear boundaries between UI, logic, and data layers

### Dependency Injection
- Components receive dependencies through constructors
- Enables easy testing and modularity
- Facilitates mocking in unit tests

### Event-Driven Design
- Clean separation between UI events and business logic
- Async operations for non-blocking user experience

### Persistent State
- User statistics and preferences survive application restarts
- Graceful handling of missing or corrupted data files

## File Naming Conventions

- Use kebab-case for file names: `game-controller.ts`
- Interface files use descriptive names: `storage.ts`, `cli.ts`
- Test files mirror source structure: `src/engine/coin.ts` → `tests/unit/engine/coin.test.ts`
- Configuration files in JSON format stored in user's home directory

## Module Dependencies

- **CLI Layer**: Depends on Controller and Configuration
- **Controller Layer**: Orchestrates Engine, Statistics, and Storage
- **Engine Layer**: Pure logic with no external dependencies
- **Storage Layer**: File system operations with error handling
- **Statistics Layer**: Depends on Storage for persistence