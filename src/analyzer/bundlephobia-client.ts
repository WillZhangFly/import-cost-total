import axios from 'axios';
import type { PackageSize } from '../types/index.js';

const BUNDLEPHOBIA_API = 'https://bundlephobia.com/api/size';
const REQUEST_DELAY_MS = 100; // Rate limiting delay
const MAX_RETRIES = 3;

/**
 * Delay helper for rate limiting
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetches package size information from bundlephobia API
 *
 * @param packageName - The package name (e.g., 'lodash', '@babel/core')
 * @param version - Optional specific version. If not provided, uses 'latest'
 * @returns Package size information or null if package not found
 */
export async function getPackageSize(
  packageName: string,
  version: string = 'latest'
): Promise<PackageSize | null> {
  const packageSpec = version === 'latest' ? packageName : `${packageName}@${version}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      // Rate limiting
      await delay(REQUEST_DELAY_MS);

      const response = await axios.get(BUNDLEPHOBIA_API, {
        params: { package: packageSpec },
        timeout: 10000, // 10 second timeout
      });

      const data = response.data;

      return {
        name: data.name || packageName,
        version: data.version || version,
        size: data.size || 0,
        gzip: data.gzip || 0,
      };
    } catch (error: any) {
      // Handle specific error cases
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        // Package not found - not an error, just doesn't exist
        if (status === 404) {
          console.warn(`Package not found: ${packageSpec}`);
          return null;
        }

        // Rate limiting - wait longer and retry
        if (status === 429) {
          const retryAfter = parseInt(error.response?.headers['retry-after'] || '5', 10);
          console.warn(`Rate limited. Waiting ${retryAfter}s before retry...`);
          await delay(retryAfter * 1000);
          continue;
        }

        // Server error - retry with exponential backoff
        if (status && status >= 500) {
          if (attempt < MAX_RETRIES) {
            const backoffDelay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
            console.warn(`Server error (${status}). Retrying in ${backoffDelay / 1000}s...`);
            await delay(backoffDelay);
            continue;
          }
        }

        // Network errors - retry
        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          if (attempt < MAX_RETRIES) {
            console.warn(`Network timeout. Retrying (${attempt}/${MAX_RETRIES})...`);
            await delay(2000);
            continue;
          }
        }
      }

      // Final attempt failed or unrecoverable error
      if (attempt === MAX_RETRIES) {
        console.error(`Failed to fetch size for ${packageSpec} after ${MAX_RETRIES} attempts:`, error.message);
        return null;
      }
    }
  }

  return null;
}

/**
 * Fetches package sizes for multiple packages in series (with rate limiting)
 *
 * @param packageNames - Array of package names
 * @param onProgress - Optional callback to track progress
 * @returns Map of package names to their size information
 */
export async function getMultiplePackageSizes(
  packageNames: string[],
  onProgress?: (current: number, total: number, packageName: string) => void
): Promise<Map<string, PackageSize>> {
  const sizeMap = new Map<string, PackageSize>();

  for (let i = 0; i < packageNames.length; i++) {
    const packageName = packageNames[i];

    if (onProgress) {
      onProgress(i + 1, packageNames.length, packageName);
    }

    const size = await getPackageSize(packageName);
    if (size) {
      sizeMap.set(packageName, size);
    }
  }

  return sizeMap;
}
