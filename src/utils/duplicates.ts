/**
 * Duplicate dependency detection
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

interface DuplicateInfo {
  name: string;
  versions: string[];
  locations: string[];
  totalSize: number;
  wastedSize: number;
}

interface LockfilePackage {
  version: string;
  resolved?: string;
  dependencies?: Record<string, LockfilePackage>;
}

interface PackageLock {
  packages?: Record<string, { version: string }>;
  dependencies?: Record<string, LockfilePackage>;
}

/**
 * Finds duplicate packages in node_modules
 */
export function findDuplicates(projectPath: string): DuplicateInfo[] {
  const lockPath = join(projectPath, 'package-lock.json');

  if (!existsSync(lockPath)) {
    return [];
  }

  try {
    const lockContent = readFileSync(lockPath, 'utf-8');
    const lock: PackageLock = JSON.parse(lockContent);

    const packageVersions = new Map<string, Set<string>>();
    const packageLocations = new Map<string, string[]>();

    // Parse lockfile v2/v3 (packages field)
    if (lock.packages) {
      for (const [path, info] of Object.entries(lock.packages)) {
        if (path === '' || !info.version) continue;

        const name = extractPackageName(path);
        if (!name) continue;

        if (!packageVersions.has(name)) {
          packageVersions.set(name, new Set());
          packageLocations.set(name, []);
        }

        packageVersions.get(name)!.add(info.version);
        packageLocations.get(name)!.push(path);
      }
    }

    // Parse lockfile v1 (dependencies field)
    else if (lock.dependencies) {
      parseDependenciesRecursive(lock.dependencies, '', packageVersions, packageLocations);
    }

    // Find duplicates (packages with multiple versions)
    const duplicates: DuplicateInfo[] = [];

    for (const [name, versions] of packageVersions.entries()) {
      if (versions.size > 1) {
        duplicates.push({
          name,
          versions: Array.from(versions).sort(),
          locations: packageLocations.get(name) || [],
          totalSize: 0, // Would need to calculate from node_modules
          wastedSize: 0,
        });
      }
    }

    // Sort by number of duplicate versions
    return duplicates.sort((a, b) => b.versions.length - a.versions.length);

  } catch {
    return [];
  }
}

/**
 * Recursively parses dependencies from lockfile v1
 */
function parseDependenciesRecursive(
  deps: Record<string, LockfilePackage>,
  parentPath: string,
  packageVersions: Map<string, Set<string>>,
  packageLocations: Map<string, string[]>
): void {
  for (const [name, info] of Object.entries(deps)) {
    const path = parentPath ? `${parentPath}/node_modules/${name}` : `node_modules/${name}`;

    if (!packageVersions.has(name)) {
      packageVersions.set(name, new Set());
      packageLocations.set(name, []);
    }

    packageVersions.get(name)!.add(info.version);
    packageLocations.get(name)!.push(path);

    // Recurse into nested dependencies
    if (info.dependencies) {
      parseDependenciesRecursive(info.dependencies, path, packageVersions, packageLocations);
    }
  }
}

/**
 * Extracts package name from lockfile path
 */
function extractPackageName(path: string): string | null {
  // node_modules/@scope/package or node_modules/package
  const match = path.match(/node_modules\/(.+)/);
  if (!match) return null;

  const segments = match[1].split('/node_modules/');
  return segments[segments.length - 1];
}

/**
 * Formats duplicate info for display
 */
export function formatDuplicates(duplicates: DuplicateInfo[]): string[] {
  if (duplicates.length === 0) {
    return ['No duplicate packages found'];
  }

  const lines: string[] = [
    `Found ${duplicates.length} package(s) with multiple versions:`,
    '',
  ];

  for (const dup of duplicates.slice(0, 10)) {
    lines.push(`  ${dup.name}: ${dup.versions.join(', ')}`);
  }

  if (duplicates.length > 10) {
    lines.push(`  ... and ${duplicates.length - 10} more`);
  }

  return lines;
}

/**
 * Suggests deduplication strategies
 */
export function suggestDeduplication(duplicates: DuplicateInfo[]): string[] {
  if (duplicates.length === 0) {
    return [];
  }

  return [
    '',
    'To reduce duplicates:',
    '  1. Run `npm dedupe` to flatten dependency tree',
    '  2. Use `npm ls <package>` to see why multiple versions exist',
    '  3. Consider using pnpm which handles duplicates better',
    '  4. Pin specific versions in package.json resolutions (yarn) or overrides (npm)',
  ];
}
