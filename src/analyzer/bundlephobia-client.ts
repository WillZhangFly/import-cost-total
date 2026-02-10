import axios from 'axios';
import type { PackageSize } from '../types/index.js';

const BUNDLEPHOBIA_API = 'https://bundlephobia.com/api/size';
const REQUEST_DELAY_MS = 100;
const MAX_RETRIES = 3;

/**
 * Delay helper for rate limiting
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Fetches package size information from bundlephobia API
 */
export async function getPackageSize(
  packageName: string,
  version: string = 'latest'
): Promise<PackageSize | null> {
  const packageSpec = version === 'latest' ? packageName : `${packageName}@${version}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      await delay(REQUEST_DELAY_MS);

      const response = await axios.get(BUNDLEPHOBIA_API, {
        params: { package: packageSpec },
        timeout: 10000,
      });

      const data = response.data;

      return {
        name: data.name || packageName,
        version: data.version || version,
        size: data.size || 0,
        gzip: data.gzip || 0,
      };
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        if (status === 404) {
          return null;
        }

        if (status === 429) {
          const retryAfter = parseInt(error.response?.headers['retry-after'] || '5', 10);
          await delay(retryAfter * 1000);
          continue;
        }

        if (status && status >= 500) {
          if (attempt < MAX_RETRIES) {
            const backoffDelay = Math.pow(2, attempt) * 1000;
            await delay(backoffDelay);
            continue;
          }
        }

        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
          if (attempt < MAX_RETRIES) {
            await delay(2000);
            continue;
          }
        }
      }

      if (attempt === MAX_RETRIES) {
        return null;
      }
    }
  }

  return null;
}

/**
 * Fetches package sizes for multiple packages in parallel batches
 */
export async function getMultiplePackageSizes(
  packageNames: string[],
  onProgress?: (current: number, total: number, packageName: string) => void,
  concurrency: number = 5
): Promise<Map<string, PackageSize>> {
  const sizeMap = new Map<string, PackageSize>();
  let completed = 0;

  // Process in parallel batches
  for (let i = 0; i < packageNames.length; i += concurrency) {
    const batch = packageNames.slice(i, i + concurrency);

    const promises = batch.map(async (packageName) => {
      const size = await getPackageSize(packageName);

      completed++;
      if (onProgress) {
        onProgress(completed, packageNames.length, packageName);
      }

      if (size) {
        sizeMap.set(packageName, size);
      }

      return { packageName, size };
    });

    await Promise.all(promises);

    // Small delay between batches to avoid rate limiting
    if (i + concurrency < packageNames.length) {
      await delay(200);
    }
  }

  return sizeMap;
}

/**
 * Fetches package sizes sequentially (for rate-limited scenarios)
 */
export async function getPackageSizesSequential(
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
