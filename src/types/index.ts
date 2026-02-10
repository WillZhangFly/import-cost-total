/**
 * Represents a single import statement found in a source file
 */
export interface ImportStatement {
  packageName: string;
  filePath: string;
  line: number;
}

/**
 * Package size information from bundlephobia API
 */
export interface PackageSize {
  name: string;
  version: string;
  size: number;      // Size in bytes
  gzip: number;      // Gzipped size in bytes
}

/**
 * Aggregated information about a dependency across the project
 */
export interface DependencyInfo {
  name: string;
  size: number;           // Total size in bytes
  gzip: number;           // Gzipped size in bytes
  fileCount: number;      // Number of files importing this package
  files: string[];        // List of files importing this package
  percentage: number;     // Percentage of total bundle size
}

/**
 * Complete analysis result for the project
 */
export interface AggregatedResult {
  totalSize: number;          // Total bundle size in bytes
  totalGzipSize: number;      // Total gzipped bundle size in bytes
  packageCount: number;       // Number of unique packages
  fileCount: number;          // Number of files analyzed
  dependencies: DependencyInfo[];
}

/**
 * Optimization suggestion for reducing bundle size
 */
export interface Suggestion {
  type: 'replace' | 'optimize';
  packageName: string;
  currentSize: number;        // Current size in bytes
  suggestion: string;         // Human-readable suggestion
  potentialSavings: number;   // Potential savings in bytes
  priority: 'high' | 'medium' | 'low';
}

/**
 * CLI options
 */
export interface CliOptions {
  path: string;               // Project directory to analyze
  cache: boolean;             // Enable/disable caching
  cacheTtl: number;           // Cache TTL in seconds
  suggestions: boolean;       // Show optimization suggestions
  json: boolean;              // Output as JSON
  top: number;                // Number of top dependencies to show
  threshold?: number;         // Only show packages above this size (in KB)
  watch: boolean;             // Watch mode
  badge: boolean;             // Generate badge
  html?: string;              // HTML report output path
  ci: boolean;                // CI-friendly output
  duplicates: boolean;        // Show duplicate packages
  diff: boolean;              // Compare with last run
  parallel: number;           // Number of parallel API requests
}

/**
 * Scan options for file scanner
 */
export interface ScanOptions {
  ignorePatterns?: string[];  // Additional patterns to ignore
}

/**
 * Duplicate package info
 */
export interface DuplicateInfo {
  name: string;
  versions: string[];
  locations: string[];
}

/**
 * History entry for tracking changes
 */
export interface HistoryEntry {
  timestamp: string;
  projectPath: string;
  totalSize: number;
  totalGzipSize: number;
  packageCount: number;
}
