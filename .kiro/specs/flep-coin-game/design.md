# Flep Coin Game Design Document

## Overview

Flep is a terminal-based coin flipping game built as a command-line application. The application will be structured as a modular system with clear separation between game logic, user interface, data persistence, and configuration management. The design emphasizes user experience through smooth animations, persistent statistics, and intuitive navigation.

## Architecture

The application follows a layered architecture pattern:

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

### Core Principles
- **Single Responsibility**: Each module handles one specific aspect
- **Dependency Injection**: Easy testing and modularity
- **Event-Driven**: Clean separation between UI and logic
- **Persistent State**: User preferences and statistics survive sessions

## Components and Interfaces

### 1. CLI Interface Layer
**Purpose**: Handle all user interactions and terminal output

```typescript
interface CLIInterface {
  displayWelcome(): void
  showMainMenu(): Promise<MenuChoice>
  displayFlipAnimation(result: CoinResult): Promise<void>
  showGameResult(result: GameResult): void
  displayStatistics(stats: Statistics): void
  showSettings(): Promise<SettingsChange>
  handleError(error: string): void
}
```

**Key Features**:
- Animated coin flip sequences using terminal escape codes
- Color-coded output for better visual feedback
- Input validation and error handling
- Responsive menu system

### 2. Game Controller
**Purpose**: Orchestrate game flow and coordinate between components

```typescript
interface GameController {
  start(): Promise<void>
  handleMenuSelection(choice: MenuChoice): Promise<void>
  playQuickFlip(): Promise<void>
  playGuessingGame(): Promise<void>
  playBestOfX(rounds: number): Promise<void>
  playStreakChallenge(): Promise<void>
}
```

### 3. Coin Logic Engine
**Purpose**: Handle core coin flipping mechanics and game rules

```typescript
interface CoinEngine {
  flip(): CoinResult
  validateGuess(guess: CoinSide, result: CoinResult): boolean
  calculateWinPercentage(wins: number, total: number): number
}

enum CoinSide {
  HEADS = 'heads',
  TAILS = 'tails'
}

interface CoinResult {
  side: CoinSide
  timestamp: Date
}
```

### 4. Statistics Manager
**Purpose**: Track and persist user performance data

```typescript
interface StatisticsManager {
  recordFlip(result: CoinResult): void
  recordGuess(guess: CoinSide, result: CoinResult): void
  getStatistics(): Statistics
  resetStatistics(): void
}

interface Statistics {
  totalFlips: number
  totalGuesses: number
  correctGuesses: number
  winPercentage: number
  longestStreak: number
  currentStreak: number
  lastPlayed: Date
}
```

### 5. Configuration Manager
**Purpose**: Handle user preferences and settings

```typescript
interface ConfigurationManager {
  loadConfig(): Configuration
  saveConfig(config: Configuration): void
  updateSetting(key: string, value: any): void
}

interface Configuration {
  animationSpeed: 'slow' | 'normal' | 'fast'
  customHeads: string
  customTails: string
  colorEnabled: boolean
  soundEnabled: boolean
}
```

### 6. Data Storage
**Purpose**: Persist statistics and configuration

```typescript
interface DataStorage {
  save(key: string, data: any): Promise<void>
  load<T>(key: string): Promise<T | null>
  exists(key: string): Promise<boolean>
}
```

## Data Models

### Game Session
```typescript
interface GameSession {
  id: string
  startTime: Date
  endTime?: Date
  gameMode: GameMode
  results: CoinResult[]
  score?: number
}

enum GameMode {
  QUICK_FLIP = 'quick_flip',
  GUESSING_GAME = 'guessing_game',
  BEST_OF_X = 'best_of_x',
  STREAK_CHALLENGE = 'streak_challenge'
}
```

### User Profile
```typescript
interface UserProfile {
  statistics: Statistics
  configuration: Configuration
  achievements: Achievement[]
}

interface Achievement {
  id: string
  name: string
  description: string
  unlockedAt?: Date
}
```

## Error Handling

### Error Categories
1. **Input Validation Errors**: Invalid menu choices, malformed input
2. **File System Errors**: Cannot read/write statistics or config files
3. **Runtime Errors**: Unexpected application state

### Error Handling Strategy
```typescript
class GameError extends Error {
  constructor(
    message: string,
    public category: ErrorCategory,
    public recoverable: boolean = true
  ) {
    super(message)
  }
}

enum ErrorCategory {
  INPUT_VALIDATION = 'input_validation',
  FILE_SYSTEM = 'file_system',
  RUNTIME = 'runtime'
}
```

### Recovery Mechanisms
- **Input Errors**: Re-prompt user with helpful guidance
- **File Errors**: Use default values and warn user
- **Runtime Errors**: Graceful degradation with core functionality intact

## Testing Strategy

### Unit Testing
- **Coin Logic**: Test randomness distribution, game rule validation
- **Statistics**: Verify calculation accuracy and data persistence
- **Configuration**: Test setting validation and persistence

### Integration Testing
- **Game Flow**: Test complete user journeys through different game modes
- **Data Persistence**: Verify statistics and settings survive application restarts
- **Error Scenarios**: Test error handling and recovery mechanisms

### User Experience Testing
- **Animation Timing**: Ensure animations feel natural and responsive
- **Menu Navigation**: Verify intuitive flow between different screens
- **Input Validation**: Test edge cases and invalid input handling

## Implementation Notes

### Technology Choices
- **Language**: TypeScript/Node.js for cross-platform compatibility
- **CLI Framework**: Commander.js for argument parsing
- **Terminal Control**: ANSI escape codes for animations and colors
- **Data Storage**: JSON files in user's home directory
- **Testing**: Vitest for unit and integration testing

### Performance Considerations
- **Animation Smoothness**: Use setTimeout with appropriate intervals
- **File I/O**: Async operations to prevent blocking
- **Memory Usage**: Limit stored game history to prevent unbounded growth

### Security Considerations
- **File Permissions**: Ensure config/stats files have appropriate permissions
- **Input Sanitization**: Validate all user input to prevent injection
- **Path Traversal**: Use safe file path handling for data storage