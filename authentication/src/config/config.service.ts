import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';

export interface BypassPath {
  path: string;
  method: string;
  description: string;
}

export interface BypassConfig {
  bypassPaths: BypassPath[];
}

@Injectable()
export class ConfigService {
  private bypassConfig: BypassConfig;

  constructor() {
    this.loadBypassConfig();
  }

  loadBypassConfig() {
    try {
      const configPath = join(process.cwd(), 'src/config/bypass-paths.json');
      const configData = readFileSync(configPath, 'utf8');
      this.bypassConfig = JSON.parse(configData) as BypassConfig;
    } catch (error) {
      console.error('Failed to load bypass paths config:', error);
      // Default config if file not found
      this.bypassConfig = {
        bypassPaths: [
          {
            path: '/authen-service/auth/login',
            method: 'POST',
            description: 'User login endpoint',
          },
        ],
      };
    }
  }

  isPathBypassed(path: string, method: string): boolean {
    return this.bypassConfig.bypassPaths.some(
      (bypassPath) =>
        bypassPath.path === path &&
        bypassPath.method.toUpperCase() === method.toUpperCase(),
    );
  }

  getBypassPaths(): BypassPath[] {
    return this.bypassConfig.bypassPaths;
  }

  // Method to reload config (useful for dynamic updates)
  reloadConfig() {
    this.loadBypassConfig();
  }
}
