import { Statistics, Achievement } from '../interfaces/game.js';

/**
 * Configuration interface for user settings
 */
export interface Configuration {
  animationSpeed: 'slow' | 'normal' | 'fast';
  customHeads: string;
  customTails: string;
  colorEnabled: boolean;
  soundEnabled: boolean;
}

/**
 * User profile that combines statistics, configuration, and achievements
 */
export interface UserProfile {
  statistics: Statistics;
  configuration: Configuration;
  achievements: Achievement[];
}

/**
 * Manages user profile data including statistics, settings, and achievements
 */
export class UserProfileManager {
  private profile: UserProfile;

  constructor(initialProfile?: Partial<UserProfile>) {
    this.profile = {
      statistics: {
        totalFlips: 0,
        totalGuesses: 0,
        correctGuesses: 0,
        winPercentage: 0,
        longestStreak: 0,
        currentStreak: 0,
        lastPlayed: new Date()
      },
      configuration: {
        animationSpeed: 'normal',
        customHeads: 'Heads',
        customTails: 'Tails',
        colorEnabled: true,
        soundEnabled: false
      },
      achievements: [],
      ...initialProfile
    };
  }

  /**
   * Gets the complete user profile
   * @returns Current user profile
   */
  getProfile(): UserProfile {
    return {
      statistics: { ...this.profile.statistics },
      configuration: { ...this.profile.configuration },
      achievements: [...this.profile.achievements]
    };
  }

  /**
   * Updates user statistics
   * @param statistics - New statistics data
   */
  updateStatistics(statistics: Statistics): void {
    this.profile.statistics = { ...statistics };
  }

  /**
   * Updates user configuration
   * @param configuration - New configuration data
   */
  updateConfiguration(configuration: Partial<Configuration>): void {
    this.profile.configuration = {
      ...this.profile.configuration,
      ...configuration
    };
  }

  /**
   * Adds an achievement to the user profile
   * @param achievement - Achievement to add
   */
  addAchievement(achievement: Achievement): void {
    // Check if achievement already exists
    const exists = this.profile.achievements.some(a => a.id === achievement.id);
    if (!exists) {
      this.profile.achievements.push({
        ...achievement,
        unlockedAt: new Date()
      });
    }
  }

  /**
   * Gets user's achievements
   * @returns Array of user achievements
   */
  getAchievements(): Achievement[] {
    return [...this.profile.achievements];
  }

  /**
   * Gets user's configuration
   * @returns Current user configuration
   */
  getConfiguration(): Configuration {
    return { ...this.profile.configuration };
  }

  /**
   * Gets user's statistics
   * @returns Current user statistics
   */
  getStatistics(): Statistics {
    return { ...this.profile.statistics };
  }

  /**
   * Loads a complete profile from data
   * @param profileData - Profile data to load
   */
  loadProfile(profileData: UserProfile): void {
    this.profile = {
      ...profileData,
      statistics: {
        ...profileData.statistics,
        lastPlayed: new Date(profileData.statistics.lastPlayed)
      },
      achievements: profileData.achievements.map(achievement => ({
        ...achievement,
        unlockedAt: achievement.unlockedAt ? new Date(achievement.unlockedAt) : undefined
      }))
    };
  }

  /**
   * Resets the user profile to default values
   */
  resetProfile(): void {
    this.profile = {
      statistics: {
        totalFlips: 0,
        totalGuesses: 0,
        correctGuesses: 0,
        winPercentage: 0,
        longestStreak: 0,
        currentStreak: 0,
        lastPlayed: new Date()
      },
      configuration: {
        animationSpeed: 'normal',
        customHeads: 'Heads',
        customTails: 'Tails',
        colorEnabled: true,
        soundEnabled: false
      },
      achievements: []
    };
  }
}