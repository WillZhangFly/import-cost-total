import chalk from 'chalk';
import Table from 'cli-table3';
import type { AggregatedResult, Suggestion } from '../types/index.js';
import { getTopDependencies, getTopDependenciesImpact } from '../analyzer/aggregator.js';

/**
 * Formats bytes to human-readable size
 *
 * @param bytes - Size in bytes
 * @param decimals - Number of decimal places (default: 1)
 * @returns Formatted size string (e.g., "123.4 KB")
 */
export function formatBytes(bytes: number, decimals: number = 1): string {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${(bytes / Math.pow(k, i)).toFixed(decimals)} ${sizes[i]}`;
}

/**
 * Formats percentage to string with color
 *
 * @param percentage - Percentage value
 * @returns Formatted percentage string
 */
function formatPercentage(percentage: number): string {
  const pct = percentage.toFixed(1);
  if (percentage >= 20) return chalk.red(`${pct}%`);
  if (percentage >= 10) return chalk.yellow(`${pct}%`);
  return chalk.green(`${pct}%`);
}

/**
 * Displays analysis results in a formatted table
 *
 * @param result - Aggregated analysis result
 * @param topN - Number of top dependencies to show
 */
export function displayResults(result: AggregatedResult, topN: number = 10): void {
  console.log(chalk.bold.blue('\n📦 Total Import Cost Analysis:\n'));

  // Top dependencies table
  const table = new Table({
    head: [
      chalk.bold('#'),
      chalk.bold('Package'),
      chalk.bold('Size (Gzip)'),
      chalk.bold('Files'),
      chalk.bold('% of Total'),
    ],
    colWidths: [5, 35, 18, 8, 12],
    style: {
      head: [],
      border: [],
    },
  });

  const topDeps = getTopDependencies(result, topN);

  topDeps.forEach((dep, idx) => {
    table.push([
      (idx + 1).toString(),
      chalk.yellow(dep.name),
      `${formatBytes(dep.gzip)} ${chalk.dim(`(${formatBytes(dep.size)})`)}`,
      dep.fileCount.toString(),
      formatPercentage(dep.percentage),
    ]);
  });

  console.log(table.toString());

  // Summary statistics
  console.log(chalk.bold(`\n📊 Summary:`));
  console.log(`   Total packages: ${chalk.cyan(result.packageCount)}`);
  console.log(`   Total files analyzed: ${chalk.cyan(result.fileCount)}`);
  console.log(`   Total bundle size: ${chalk.cyan(formatBytes(result.totalGzipSize))} ${chalk.dim(`(${formatBytes(result.totalSize)} uncompressed)`)}`);

  // Top 3 impact
  const top3Impact = getTopDependenciesImpact(result, 3);
  if (result.dependencies.length >= 3) {
    console.log(
      `   ${chalk.bold('Top 3 contribute:')} ${chalk.yellow(formatBytes(top3Impact.gzip))} ${chalk.dim(`(${top3Impact.percentage.toFixed(1)}% of bundle)`)}`
    );
  }

  console.log('');
}

/**
 * Displays optimization suggestions
 *
 * @param suggestions - Array of suggestions
 * @param maxToShow - Maximum number of suggestions to show (default: 10)
 */
export function displaySuggestions(suggestions: Suggestion[], maxToShow: number = 10): void {
  if (suggestions.length === 0) {
    console.log(chalk.green('✨ No optimization suggestions found. Your bundle is well-optimized!\n'));
    return;
  }

  console.log(chalk.bold.green('💡 Optimization Suggestions:\n'));

  const toShow = suggestions.slice(0, maxToShow);

  for (const suggestion of toShow) {
    const icon = suggestion.priority === 'high' ? '🔥' : suggestion.priority === 'medium' ? '⚡' : '💡';
    const savingsStr = formatBytes(suggestion.potentialSavings);

    console.log(`   ${icon} ${suggestion.suggestion}`);
    console.log(`      ${chalk.dim(`→ Potential savings: ${chalk.green(savingsStr)}`)}`);
    console.log('');
  }

  if (suggestions.length > maxToShow) {
    console.log(chalk.dim(`   ... and ${suggestions.length - maxToShow} more suggestions\n`));
  }
}

/**
 * Outputs results as JSON
 *
 * @param result - Aggregated analysis result
 * @param suggestions - Array of suggestions
 */
export function displayJSON(result: AggregatedResult, suggestions: Suggestion[]): void {
  const output = {
    summary: {
      totalPackages: result.packageCount,
      totalFiles: result.fileCount,
      totalSize: result.totalSize,
      totalGzipSize: result.totalGzipSize,
    },
    dependencies: result.dependencies.map(dep => ({
      name: dep.name,
      size: dep.size,
      gzip: dep.gzip,
      fileCount: dep.fileCount,
      percentage: dep.percentage,
    })),
    suggestions: suggestions.map(s => ({
      type: s.type,
      packageName: s.packageName,
      suggestion: s.suggestion,
      potentialSavings: s.potentialSavings,
      priority: s.priority,
    })),
  };

  console.log(JSON.stringify(output, null, 2));
}

/**
 * Displays an error message
 *
 * @param message - Error message to display
 */
export function displayError(message: string): void {
  console.error(chalk.red(`\n❌ Error: ${message}\n`));
}

/**
 * Displays a warning message
 *
 * @param message - Warning message to display
 */
export function displayWarning(message: string): void {
  console.warn(chalk.yellow(`\n⚠️  Warning: ${message}\n`));
}

/**
 * Displays a success message
 *
 * @param message - Success message to display
 */
export function displaySuccess(message: string): void {
  console.log(chalk.green(`\n✅ ${message}\n`));
}
