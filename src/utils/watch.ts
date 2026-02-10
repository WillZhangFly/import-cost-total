/**
 * Watch mode for continuous analysis
 */

import { watch } from 'fs';
import { join } from 'path';
import { EventEmitter } from 'events';

export interface WatchOptions {
  debounceMs?: number;
  ignorePatterns?: string[];
}

export class FileWatcher extends EventEmitter {
  private watchers: ReturnType<typeof watch>[] = [];
  private debounceTimer: NodeJS.Timeout | null = null;
  private debounceMs: number;
  private ignorePatterns: RegExp[];

  constructor(options: WatchOptions = {}) {
    super();
    this.debounceMs = options.debounceMs ?? 500;
    this.ignorePatterns = (options.ignorePatterns ?? [
      'node_modules',
      '.git',
      'dist',
      'build',
      '.next',
      'coverage',
    ]).map(p => new RegExp(p));
  }

  /**
   * Starts watching a directory
   */
  start(projectPath: string): void {
    const srcDirs = ['src', 'lib', 'app', 'pages', 'components', '.'];

    for (const dir of srcDirs) {
      const fullPath = join(projectPath, dir);
      try {
        const watcher = watch(fullPath, { recursive: true }, (event, filename) => {
          if (filename && this.shouldWatch(filename)) {
            this.scheduleRebuild(filename);
          }
        });

        this.watchers.push(watcher);
      } catch {
        // Directory doesn't exist, skip
      }
    }

    if (this.watchers.length > 0) {
      this.emit('started');
    }
  }

  /**
   * Stops all watchers
   */
  stop(): void {
    for (const watcher of this.watchers) {
      watcher.close();
    }
    this.watchers = [];

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    this.emit('stopped');
  }

  /**
   * Checks if a file should trigger a rebuild
   */
  private shouldWatch(filename: string): boolean {
    // Check if matches ignore patterns
    for (const pattern of this.ignorePatterns) {
      if (pattern.test(filename)) {
        return false;
      }
    }

    // Only watch JS/TS files
    return /\.(js|jsx|ts|tsx|mjs|cjs)$/.test(filename);
  }

  /**
   * Schedules a rebuild with debouncing
   */
  private scheduleRebuild(filename: string): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      this.emit('change', filename);
      this.debounceTimer = null;
    }, this.debounceMs);
  }
}

/**
 * Creates a watch mode runner
 */
export function createWatchRunner(
  projectPath: string,
  onRebuild: () => Promise<void>,
  options: WatchOptions = {}
): { start: () => void; stop: () => void } {
  const watcher = new FileWatcher(options);

  watcher.on('change', async (filename: string) => {
    console.log(`\n📝 File changed: ${filename}`);
    console.log('🔄 Re-analyzing...\n');

    try {
      await onRebuild();
    } catch (error) {
      console.error('Analysis failed:', error);
    }
  });

  watcher.on('started', () => {
    console.log('👀 Watching for changes... (press Ctrl+C to stop)\n');
  });

  return {
    start: () => watcher.start(projectPath),
    stop: () => watcher.stop(),
  };
}
