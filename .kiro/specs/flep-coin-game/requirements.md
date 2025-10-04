# Requirements Document

## Introduction

Flep is a terminal-based coin flipping game that provides an interactive and engaging way for users to flip virtual coins. The game will offer both single coin flips and multiple game modes, with score tracking and customizable options to enhance the user experience.

## Requirements

### Requirement 1

**User Story:** As a player, I want to flip a coin and see the result, so that I can make decisions or play games of chance.

#### Acceptance Criteria

1. WHEN the user runs the flep command THEN the system SHALL display a welcome message and main menu
2. WHEN the user selects "flip coin" THEN the system SHALL simulate a coin flip and display either "Heads" or "Tails"
3. WHEN a coin flip occurs THEN the system SHALL display an animated flip sequence before showing the result
4. WHEN the flip result is shown THEN the system SHALL ask if the user wants to flip again or return to menu

### Requirement 2

**User Story:** As a player, I want to play guessing games with coin flips, so that I can test my luck and have fun.

#### Acceptance Criteria

1. WHEN the user selects "guessing game" THEN the system SHALL prompt them to guess Heads or Tails
2. WHEN the user makes a guess THEN the system SHALL flip the coin and compare with their guess
3. IF the guess matches the result THEN the system SHALL display "Correct!" and increment their score
4. IF the guess doesn't match THEN the system SHALL display "Wrong!" and show the correct result
5. WHEN a guessing round ends THEN the system SHALL ask if they want to play another round

### Requirement 3

**User Story:** As a player, I want to see my game statistics, so that I can track my performance over time.

#### Acceptance Criteria

1. WHEN the user selects "view stats" THEN the system SHALL display total flips, correct guesses, and win percentage
2. WHEN the user plays guessing games THEN the system SHALL track and persist their statistics
3. WHEN the user starts a new session THEN the system SHALL load their previous statistics
4. WHEN displaying statistics THEN the system SHALL show data in a clear, formatted table

### Requirement 4

**User Story:** As a player, I want to customize the coin flip experience, so that I can personalize the game.

#### Acceptance Criteria

1. WHEN the user selects "settings" THEN the system SHALL display customization options
2. WHEN the user changes animation speed THEN the system SHALL use the new speed for subsequent flips
3. WHEN the user selects custom coin faces THEN the system SHALL allow them to replace "Heads/Tails" with custom text
4. WHEN settings are changed THEN the system SHALL save preferences for future sessions

### Requirement 5

**User Story:** As a player, I want to play multiple coin flip challenges, so that I can enjoy different game modes.

#### Acceptance Criteria

1. WHEN the user selects "best of X" mode THEN the system SHALL prompt for number of rounds (3, 5, 7, etc.)
2. WHEN playing best of X THEN the system SHALL track wins for each side and declare overall winner
3. WHEN the user selects "streak challenge" THEN the system SHALL count consecutive correct guesses
4. WHEN a streak is broken THEN the system SHALL display the final streak length and ask to try again

### Requirement 6

**User Story:** As a user, I want clear navigation and help options, so that I can easily use all features of the game.

#### Acceptance Criteria

1. WHEN the user types "help" or "--help" THEN the system SHALL display usage instructions and available commands
2. WHEN the user is in any menu THEN the system SHALL display available options clearly
3. WHEN the user enters invalid input THEN the system SHALL show an error message and prompt again
4. WHEN the user wants to quit THEN the system SHALL provide a clear exit option from any screen