import { Configuration } from '../interfaces/storage';
import { DataStorage } from '../interfaces/storage';
import { GameError, ErrorCategory } from '../interfaces/cli';

export class ConfigurationManager {
  private static readonly CONFIG_KEY = 'configuration';
  private configuration: Configuration;
  private dataStorage: DataStorage;

  constructor(dataStorage: DataStorage) {
    this.dataStorage = dataStorage;
    this.configuration = this.getDefaultConfiguration();
  }

  /**
   * Returns default configuration values
   */
  private getDefaultConfiguration(): Configuration {
    return {
      animationSpeed: 'normal',
      customHeads: 'Heads',
      customTails: 'Tails',
      colorEnabled: true,
      soundEnabled: false
    };
  }

  /**
   * Loads configuration from storage
   */
  async loadConfiguration(): Promise<void> {
    try {
      const savedConfig = await this.dataStorage.load<Configuration>(ConfigurationManager.CONFIG_KEY);
      if (savedConfig) {
        // Validate loaded configuration
        const validatedConfig = this.validateAndSanitizeConfig(savedConfig);
        
        // Merge validated config with defaults to handle new settings
        this.configuration = {
          ...this.getDefaultConfiguration(),
          ...validatedConfig
        };
      } else {
        // No saved config, use defaults and save them
        this.configuration = this.getDefaultConfiguration();
        try {
          await this.saveConfiguration();
        } catch (saveError) {
          // If we can't save defaults, just continue with them in memory
          console.warn('Could not save default configuration, continuing with in-memory defaults');
        }
      }
    } catch (error) {
      if (error instanceof GameError) {
        console.warn(`Configuration loading failed (${error.category}): ${error.message}`);
        if (!error.recoverable) {
          throw error;
        }
      } else {
        console.warn('Failed to load configuration, using defaults:', error instanceof Error ? error.message : 'Unknown error');
      }
      this.configuration = this.getDefaultConfiguration();
    }
  }

  /**
   * Saves current configuration to storage
   */
  private async saveConfiguration(): Promise<void> {
    try {
      await this.dataStorage.save(ConfigurationManager.CONFIG_KEY, this.configuration);
    } catch (error) {
      if (error instanceof GameError) {
        if (!error.recoverable) {
          throw new GameError(
            `Cannot save configuration: ${error.message}`,
            error.category,
            false
          );
        }
        console.warn(`Configuration save warning (${error.category}): ${error.message}`);
      } else {
        console.warn('Failed to save configuration:', error instanceof Error ? error.message : 'Unknown error');
      }
    }
  }

  /**
   * Gets current configuration
   */
  getConfiguration(): Configuration {
    return { ...this.configuration };
  }

  /**
   * Updates a specific setting
   */
  async updateSetting<K extends keyof Configuration>(key: K, value: Configuration[K]): Promise<void> {
    if (!this.validateSetting(key, value)) {
      throw new GameError(
        `Invalid value "${value}" for setting "${key}". ${this.getValidationHint(key)}`,
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    
    const oldValue = this.configuration[key];
    this.configuration[key] = value;
    
    try {
      await this.saveConfiguration();
    } catch (error) {
      // Rollback the change if save fails
      this.configuration[key] = oldValue;
      throw error;
    }
  }

  /**
   * Updates multiple settings at once
   */
  async updateSettings(settings: Partial<Configuration>): Promise<void> {
    // Validate all settings first
    for (const [key, value] of Object.entries(settings)) {
      if (!this.validateSetting(key as keyof Configuration, value)) {
        throw new GameError(
          `Invalid value "${value}" for setting "${key}". ${this.getValidationHint(key as keyof Configuration)}`,
          ErrorCategory.INPUT_VALIDATION,
          true
        );
      }
    }

    // Store old configuration for rollback
    const oldConfiguration = { ...this.configuration };
    
    try {
      // Apply all settings
      Object.assign(this.configuration, settings);
      await this.saveConfiguration();
    } catch (error) {
      // Rollback all changes if save fails
      this.configuration = oldConfiguration;
      throw error;
    }
  }

  /**
   * Validates a setting value
   */
  private validateSetting<K extends keyof Configuration>(key: K, value: Configuration[K]): boolean {
    switch (key) {
      case 'animationSpeed':
        return ['slow', 'normal', 'fast'].includes(value as string);
      
      case 'customHeads':
      case 'customTails':
        return typeof value === 'string' && value.length > 0 && value.length <= 20;
      
      case 'colorEnabled':
      case 'soundEnabled':
        return typeof value === 'boolean';
      
      default:
        return false;
    }
  }

  /**
   * Resets configuration to defaults
   */
  async resetConfiguration(): Promise<void> {
    this.configuration = this.getDefaultConfiguration();
    await this.saveConfiguration();
  }

  /**
   * Gets animation delay based on speed setting
   */
  getAnimationDelay(): number {
    switch (this.configuration.animationSpeed) {
      case 'slow':
        return 200;
      case 'normal':
        return 100;
      case 'fast':
        return 50;
      default:
        return 100;
    }
  }

  /**
   * Gets the custom coin face text
   */
  getCoinFaces(): { heads: string; tails: string } {
    return {
      heads: this.configuration.customHeads,
      tails: this.configuration.customTails
    };
  }

  /**
   * Checks if colors should be used in output
   */
  isColorEnabled(): boolean {
    return this.configuration.colorEnabled;
  }

  /**
   * Checks if sound should be played
   */
  isSoundEnabled(): boolean {
    return this.configuration.soundEnabled;
  }

  /**
   * Gets formatted configuration for display
   */
  getFormattedConfiguration(): string {
    const config = this.configuration;
    return `
Settings:
---------
Animation Speed: ${config.animationSpeed}
Custom Heads: "${config.customHeads}"
Custom Tails: "${config.customTails}"
Colors Enabled: ${config.colorEnabled ? 'Yes' : 'No'}
Sound Enabled: ${config.soundEnabled ? 'Yes' : 'No'}
    `.trim();
  }

  /**
   * Gets available options for a setting
   */
  getSettingOptions(key: keyof Configuration): string[] {
    switch (key) {
      case 'animationSpeed':
        return ['slow', 'normal', 'fast'];
      case 'colorEnabled':
      case 'soundEnabled':
        return ['true', 'false'];
      default:
        return [];
    }
  }

  /**
   * Validates and sanitizes a loaded configuration object
   */
  private validateAndSanitizeConfig(config: any): Partial<Configuration> {
    const sanitized: Partial<Configuration> = {};
    
    // Validate each property
    if (config.animationSpeed && this.validateSetting('animationSpeed', config.animationSpeed)) {
      sanitized.animationSpeed = config.animationSpeed;
    }
    
    if (typeof config.customHeads === 'string' && this.validateSetting('customHeads', config.customHeads)) {
      sanitized.customHeads = config.customHeads;
    }
    
    if (typeof config.customTails === 'string' && this.validateSetting('customTails', config.customTails)) {
      sanitized.customTails = config.customTails;
    }
    
    if (typeof config.colorEnabled === 'boolean') {
      sanitized.colorEnabled = config.colorEnabled;
    }
    
    if (typeof config.soundEnabled === 'boolean') {
      sanitized.soundEnabled = config.soundEnabled;
    }
    
    return sanitized;
  }

  /**
   * Gets validation hint for a setting
   */
  private getValidationHint(key: keyof Configuration): string {
    switch (key) {
      case 'animationSpeed':
        return 'Must be one of: slow, normal, fast';
      case 'customHeads':
      case 'customTails':
        return 'Must be a non-empty string with maximum 20 characters';
      case 'colorEnabled':
      case 'soundEnabled':
        return 'Must be true or false';
      default:
        return 'Invalid setting';
    }
  }
}