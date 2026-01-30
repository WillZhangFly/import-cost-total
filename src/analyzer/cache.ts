import NodeCache from 'node-cache';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import type { PackageSize } from '../types/index.js';

const DEFAULT_TTL = 86400; // 24 hours in seconds
const CACHE_DIR = join(homedir(), '.cache', 'import-cost-total');
const CACHE_FILE = join(CACHE_DIR, 'package-sizes.json');

interface CacheEntry {
  data: PackageSize;
  timestamp: number;
}

interface DiskCache {
  [key: string]: CacheEntry;
}

/**
 * Two-tier cache manager for package size data
 * - In-memory cache for current session (fast)
 * - Disk cache for persistence across sessions
 */
export class CacheManager {
  private memoryCache: NodeCache;
  private ttl: number;
  private diskCacheEnabled: boolean;

  constructor(ttl: number = DEFAULT_TTL, enableDiskCache: boolean = true) {
    this.memoryCache = new NodeCache({
      stdTTL: ttl,
      checkperiod: 600, // Check for expired keys every 10 minutes
    });
    this.ttl = ttl;
    this.diskCacheEnabled = enableDiskCache;

    // Ensure cache directory exists
    if (this.diskCacheEnabled) {
      this.ensureCacheDir();
    }
  }

  /**
   * Ensures the cache directory exists
   */
  private ensureCacheDir(): void {
    try {
      if (!existsSync(CACHE_DIR)) {
        mkdirSync(CACHE_DIR, { recursive: true });
      }
    } catch (error) {
      console.warn('Failed to create cache directory:', error);
      this.diskCacheEnabled = false;
    }
  }

  /**
   * Generates a cache key for a package
   */
  private getCacheKey(packageName: string, version?: string): string {
    return version ? `${packageName}@${version}` : packageName;
  }

  /**
   * Loads the disk cache into memory
   */
  private loadDiskCache(): DiskCache {
    if (!this.diskCacheEnabled) {
      return {};
    }

    try {
      if (existsSync(CACHE_FILE)) {
        const content = readFileSync(CACHE_FILE, 'utf-8');
        return JSON.parse(content);
      }
    } catch (error) {
      console.warn('Failed to load disk cache:', error);
    }

    return {};
  }

  /**
   * Saves the disk cache to file
   */
  private saveDiskCache(cache: DiskCache): void {
    if (!this.diskCacheEnabled) {
      return;
    }

    try {
      writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf-8');
    } catch (error) {
      console.warn('Failed to save disk cache:', error);
    }
  }

  /**
   * Checks if a cache entry is still valid
   */
  private isValid(entry: CacheEntry): boolean {
    const age = (Date.now() - entry.timestamp) / 1000; // in seconds
    return age < this.ttl;
  }

  /**
   * Gets a value from the cache
   *
   * @param packageName - The package name
   * @param version - Optional package version
   * @returns The cached package size or null if not found/expired
   */
  async get(packageName: string, version?: string): Promise<PackageSize | null> {
    const key = this.getCacheKey(packageName, version);

    // Check memory cache first (fastest)
    const memoryValue = this.memoryCache.get<PackageSize>(key);
    if (memoryValue) {
      return memoryValue;
    }

    // Check disk cache
    if (this.diskCacheEnabled) {
      const diskCache = this.loadDiskCache();
      const entry = diskCache[key];

      if (entry && this.isValid(entry)) {
        // Load into memory cache for faster subsequent access
        this.memoryCache.set(key, entry.data);
        return entry.data;
      }
    }

    return null;
  }

  /**
   * Sets a value in the cache
   *
   * @param packageName - The package name
   * @param data - The package size data
   * @param version - Optional package version
   */
  async set(packageName: string, data: PackageSize, version?: string): Promise<void> {
    const key = this.getCacheKey(packageName, version);

    // Set in memory cache
    this.memoryCache.set(key, data);

    // Set in disk cache
    if (this.diskCacheEnabled) {
      const diskCache = this.loadDiskCache();
      diskCache[key] = {
        data,
        timestamp: Date.now(),
      };
      this.saveDiskCache(diskCache);
    }
  }

  /**
   * Checks if a value exists in the cache
   *
   * @param packageName - The package name
   * @param version - Optional package version
   * @returns True if the value exists and is valid
   */
  async has(packageName: string, version?: string): Promise<boolean> {
    const value = await this.get(packageName, version);
    return value !== null;
  }

  /**
   * Clears all cached data
   */
  async clear(): Promise<void> {
    this.memoryCache.flushAll();

    if (this.diskCacheEnabled) {
      this.saveDiskCache({});
    }
  }

  /**
   * Gets cache statistics
   */
  getStats(): { keys: number; hits: number; misses: number } {
    const stats = this.memoryCache.getStats();
    return {
      keys: stats.keys,
      hits: stats.hits,
      misses: stats.misses,
    };
  }
}
