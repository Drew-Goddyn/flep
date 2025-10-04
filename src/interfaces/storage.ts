// Data storage interfaces

export interface DataStorage {
  save(key: string, data: any): Promise<void>;
  load<T>(key: string): Promise<T | null>;
  exists(key: string): Promise<boolean>;
}

export interface Configuration {
  animationSpeed: 'slow' | 'normal' | 'fast';
  customHeads: string;
  customTails: string;
  colorEnabled: boolean;
  soundEnabled: boolean;
}

export interface UserProfile {
  statistics: import('./game').Statistics;
  configuration: Configuration;
  achievements: import('./game').Achievement[];
}