import { promises as fs } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { DataStorage } from '../interfaces/storage';
import { GameError, ErrorCategory } from '../interfaces/cli';

export class FileStorage implements DataStorage {
  private readonly dataDir: string;

  constructor(customDataDir?: string) {
    // Store data in user's home directory under .flep folder, or use custom directory for testing
    this.dataDir = customDataDir || join(homedir(), '.flep');
  }

  /**
   * Ensures the data directory exists
   */
  private async ensureDataDir(): Promise<void> {
    try {
      await fs.access(this.dataDir);
    } catch (error) {
      try {
        await fs.mkdir(this.dataDir, { recursive: true });
      } catch (mkdirError) {
        throw new GameError(
          `Failed to create data directory: ${mkdirError instanceof Error ? mkdirError.message : 'Unknown error'}`,
          ErrorCategory.FILE_SYSTEM,
          false
        );
      }
    }
  }

  /**
   * Gets the full file path for a given key
   */
  private getFilePath(key: string): string {
    // Sanitize key to prevent directory traversal
    const sanitizedKey = key.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (sanitizedKey !== key) {
      throw new GameError(
        `Invalid key format: "${key}". Only alphanumeric characters, underscores, and hyphens are allowed.`,
        ErrorCategory.INPUT_VALIDATION,
        true
      );
    }
    return join(this.dataDir, `${sanitizedKey}.json`);
  }

  /**
   * Saves data to a JSON file
   */
  async save(key: string, data: any): Promise<void> {
    try {
      await this.ensureDataDir();
      const filePath = this.getFilePath(key);
      
      // Validate data can be serialized
      let jsonData: string;
      try {
        jsonData = JSON.stringify(data, null, 2);
      } catch (serializeError) {
        throw new GameError(
          `Failed to serialize data for key "${key}": ${serializeError instanceof Error ? serializeError.message : 'Unknown error'}`,
          ErrorCategory.RUNTIME,
          true
        );
      }
      
      // Write file with proper error handling
      try {
        await fs.writeFile(filePath, jsonData, 'utf8');
      } catch (writeError) {
        if (writeError instanceof Error && 'code' in writeError) {
          switch (writeError.code) {
            case 'EACCES':
              throw new GameError(
                `Permission denied when saving data for key "${key}". Check file permissions.`,
                ErrorCategory.FILE_SYSTEM,
                false
              );
            case 'ENOSPC':
              throw new GameError(
                `Not enough disk space to save data for key "${key}".`,
                ErrorCategory.FILE_SYSTEM,
                false
              );
            case 'EROFS':
              throw new GameError(
                `Cannot save data for key "${key}": file system is read-only.`,
                ErrorCategory.FILE_SYSTEM,
                false
              );
            default:
              throw new GameError(
                `Failed to save data for key "${key}": ${writeError.message}`,
                ErrorCategory.FILE_SYSTEM,
                true
              );
          }
        }
        throw new GameError(
          `Failed to save data for key "${key}": ${writeError instanceof Error ? writeError.message : 'Unknown error'}`,
          ErrorCategory.FILE_SYSTEM,
          true
        );
      }
    } catch (error) {
      if (error instanceof GameError) {
        throw error;
      }
      throw new GameError(
        `Unexpected error saving data for key "${key}": ${error instanceof Error ? error.message : 'Unknown error'}`,
        ErrorCategory.RUNTIME,
        true
      );
    }
  }

  /**
   * Loads data from a JSON file
   */
  async load<T>(key: string): Promise<T | null> {
    try {
      const filePath = this.getFilePath(key);
      
      let fileContent: string;
      try {
        fileContent = await fs.readFile(filePath, 'utf8');
      } catch (readError) {
        if (readError instanceof Error && 'code' in readError) {
          switch (readError.code) {
            case 'ENOENT':
              // File doesn't exist, return null (this is expected behavior)
              return null;
            case 'EACCES':
              throw new GameError(
                `Permission denied when loading data for key "${key}". Check file permissions.`,
                ErrorCategory.FILE_SYSTEM,
                false
              );
            case 'EISDIR':
              throw new GameError(
                `Cannot load data for key "${key}": path is a directory, not a file.`,
                ErrorCategory.FILE_SYSTEM,
                true
              );
            default:
              throw new GameError(
                `Failed to read file for key "${key}": ${readError.message}`,
                ErrorCategory.FILE_SYSTEM,
                true
              );
          }
        }
        throw new GameError(
          `Failed to read file for key "${key}": ${readError instanceof Error ? readError.message : 'Unknown error'}`,
          ErrorCategory.FILE_SYSTEM,
          true
        );
      }
      
      // Parse JSON with error handling
      try {
        return JSON.parse(fileContent) as T;
      } catch (parseError) {
        throw new GameError(
          `Failed to parse JSON data for key "${key}": ${parseError instanceof Error ? parseError.message : 'Invalid JSON format'}. The file may be corrupted.`,
          ErrorCategory.FILE_SYSTEM,
          true
        );
      }
    } catch (error) {
      if (error instanceof GameError) {
        throw error;
      }
      throw new GameError(
        `Unexpected error loading data for key "${key}": ${error instanceof Error ? error.message : 'Unknown error'}`,
        ErrorCategory.RUNTIME,
        true
      );
    }
  }

  /**
   * Checks if a file exists for the given key
   */
  async exists(key: string): Promise<boolean> {
    try {
      const filePath = this.getFilePath(key);
      await fs.access(filePath);
      return true;
    } catch (error) {
      // Only return false for ENOENT (file not found)
      // Other errors should be handled appropriately
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return false;
      }
      // For other errors (like permission issues), we should still return false
      // but could log the issue if needed
      return false;
    }
  }

  /**
   * Creates default data file if it doesn't exist
   */
  async createDefaultIfNotExists<T>(key: string, defaultData: T): Promise<void> {
    const exists = await this.exists(key);
    if (!exists) {
      await this.save(key, defaultData);
    }
  }

  /**
   * Safely loads data with fallback to default
   */
  async loadWithDefault<T>(key: string, defaultData: T): Promise<T> {
    try {
      const data = await this.load<T>(key);
      return data ?? defaultData;
    } catch (error) {
      // If loading fails, return default and try to save it
      // Only attempt to save if the error is recoverable
      if (error instanceof GameError && error.recoverable) {
        try {
          await this.createDefaultIfNotExists(key, defaultData);
        } catch (saveError) {
          // If we can't save defaults, just return them without saving
          // This ensures the application can still function
        }
      }
      return defaultData;
    }
  }
}