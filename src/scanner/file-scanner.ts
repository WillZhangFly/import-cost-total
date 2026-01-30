import glob from 'fast-glob';
import type { ScanOptions } from '../types/index.js';

/**
 * Default patterns to ignore when scanning for files
 */
const DEFAULT_IGNORE_PATTERNS = [
  '**/node_modules/**',
  '**/dist/**',
  '**/build/**',
  '**/.next/**',
  '**/.nuxt/**',
  '**/out/**',
  '**/coverage/**',
  '**/.cache/**',
  '**/vendor/**',
  '**/*.min.js',
  '**/*.bundle.js',
];

/**
 * Scans a project directory for all JavaScript and TypeScript files
 *
 * @param rootDir - The root directory to scan
 * @param options - Additional scan options
 * @returns Array of absolute file paths
 */
export async function scanProject(
  rootDir: string,
  options?: ScanOptions
): Promise<string[]> {
  const ignorePatterns = [
    ...DEFAULT_IGNORE_PATTERNS,
    ...(options?.ignorePatterns || []),
  ];

  const files = await glob('**/*.{js,jsx,ts,tsx,mjs,cjs}', {
    cwd: rootDir,
    absolute: true,
    ignore: ignorePatterns,
    onlyFiles: true,
    followSymbolicLinks: false,
  });

  return files;
}

/**
 * Gets the default ignore patterns
 *
 * @returns Array of default ignore patterns
 */
export function getDefaultIgnorePatterns(): string[] {
  return [...DEFAULT_IGNORE_PATTERNS];
}
