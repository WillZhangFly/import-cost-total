import type {
  ImportStatement,
  PackageSize,
  DependencyInfo,
  AggregatedResult,
} from '../types/index.js';

/**
 * Aggregates import statements with package size data
 *
 * @param imports - Array of import statements found in the project
 * @param sizeMap - Map of package names to their size information
 * @returns Aggregated analysis result
 */
export function aggregateImports(
  imports: ImportStatement[],
  sizeMap: Map<string, PackageSize>
): AggregatedResult {
  // Group imports by package name
  const packageMap = new Map<string, Set<string>>();

  for (const importStmt of imports) {
    const { packageName, filePath } = importStmt;

    if (!packageMap.has(packageName)) {
      packageMap.set(packageName, new Set());
    }

    packageMap.get(packageName)!.add(filePath);
  }

  // Get unique file count
  const allFiles = new Set<string>();
  for (const importStmt of imports) {
    allFiles.add(importStmt.filePath);
  }

  // Build dependency info for each package
  const dependencies: DependencyInfo[] = [];
  let totalSize = 0;
  let totalGzipSize = 0;

  for (const [packageName, files] of packageMap.entries()) {
    const sizeInfo = sizeMap.get(packageName);

    // Skip packages we couldn't get size info for
    if (!sizeInfo) {
      continue;
    }

    const depInfo: DependencyInfo = {
      name: packageName,
      size: sizeInfo.size,
      gzip: sizeInfo.gzip,
      fileCount: files.size,
      files: Array.from(files),
      percentage: 0, // Will be calculated after we know total
    };

    dependencies.push(depInfo);
    totalSize += sizeInfo.size;
    totalGzipSize += sizeInfo.gzip;
  }

  // Calculate percentages
  for (const dep of dependencies) {
    dep.percentage = totalGzipSize > 0 ? (dep.gzip / totalGzipSize) * 100 : 0;
  }

  // Sort by gzipped size (descending)
  dependencies.sort((a, b) => b.gzip - a.gzip);

  return {
    totalSize,
    totalGzipSize,
    packageCount: dependencies.length,
    fileCount: allFiles.size,
    dependencies,
  };
}

/**
 * Gets the top N dependencies by size
 *
 * @param result - Aggregated result
 * @param count - Number of top dependencies to return
 * @returns Array of top dependencies
 */
export function getTopDependencies(
  result: AggregatedResult,
  count: number
): DependencyInfo[] {
  return result.dependencies.slice(0, count);
}

/**
 * Calculates the combined size of top N dependencies
 *
 * @param result - Aggregated result
 * @param count - Number of top dependencies to consider
 * @returns Object with combined size and percentage
 */
export function getTopDependenciesImpact(
  result: AggregatedResult,
  count: number
): { size: number; gzip: number; percentage: number } {
  const topDeps = getTopDependencies(result, count);

  const totalGzip = topDeps.reduce((sum, dep) => sum + dep.gzip, 0);
  const totalSize = topDeps.reduce((sum, dep) => sum + dep.size, 0);
  const percentage =
    result.totalGzipSize > 0 ? (totalGzip / result.totalGzipSize) * 100 : 0;

  return {
    size: totalSize,
    gzip: totalGzip,
    percentage,
  };
}

/**
 * Filters dependencies by size threshold
 *
 * @param result - Aggregated result
 * @param thresholdKB - Minimum size in kilobytes
 * @returns Filtered result with only dependencies above threshold
 */
export function filterByThreshold(
  result: AggregatedResult,
  thresholdKB: number
): AggregatedResult {
  const thresholdBytes = thresholdKB * 1024;
  const filteredDeps = result.dependencies.filter(
    dep => dep.gzip >= thresholdBytes
  );

  return {
    ...result,
    dependencies: filteredDeps,
  };
}
