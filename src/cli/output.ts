import chalk from 'chalk';
import Table from 'cli-table3';
import type { AggregatedResult, Suggestion } from '../types/index.js';
import { getTopDependencies, getTopDependenciesImpact } from '../analyzer/aggregator.js';
import { generateBadgeSnippets, generateCIReport } from '../utils/badge.js';

/**
 * Formats bytes to human-readable size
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
 */
function formatPercentage(percentage: number): string {
  const pct = percentage.toFixed(1);
  if (percentage >= 20) return chalk.red(`${pct}%`);
  if (percentage >= 10) return chalk.yellow(`${pct}%`);
  return chalk.green(`${pct}%`);
}

/**
 * Displays analysis results in a formatted table
 */
export function displayResults(result: AggregatedResult, topN: number = 10): void {
  console.log(chalk.bold.blue('\n📦 Total Import Cost Analysis:\n'));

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
 */
export function displayError(message: string): void {
  console.error(chalk.red(`\n❌ Error: ${message}\n`));
}

/**
 * Displays a warning message
 */
export function displayWarning(message: string): void {
  console.warn(chalk.yellow(`\n⚠️  Warning: ${message}\n`));
}

/**
 * Displays a success message
 */
export function displaySuccess(message: string): void {
  console.log(chalk.green(`\n✅ ${message}\n`));
}

/**
 * Displays badge information
 */
export function displayBadge(result: AggregatedResult): void {
  const badge = generateBadgeSnippets(result);

  console.log(chalk.bold.blue('\n📛 README Badge:\n'));
  console.log(chalk.dim(badge.summary));
  console.log('');

  console.log(chalk.bold('Markdown:'));
  console.log(chalk.green(badge.markdown));
  console.log('');

  console.log(chalk.bold('HTML:'));
  console.log(chalk.green(badge.html));
  console.log('');

  console.log(chalk.bold('URL:'));
  console.log(chalk.cyan(badge.url));
  console.log('');
}

/**
 * Displays CI report
 */
export function displayCI(result: AggregatedResult, suggestions: Suggestion[]): void {
  console.log(generateCIReport(result, suggestions));
}

/**
 * Displays history diff
 */
export function displayDiff(diff: {
  sizeDiff: number;
  sizeDiffPercent: number;
  packageDiff: number;
  isIncrease: boolean;
  lastRun?: string;
} | null): void {
  if (!diff) {
    console.log(chalk.dim('\n📊 No previous run to compare (first analysis)\n'));
    return;
  }

  const icon = diff.isIncrease ? '📈' : '📉';
  const color = diff.isIncrease ? chalk.red : chalk.green;
  const sign = diff.sizeDiff >= 0 ? '+' : '';

  console.log(chalk.bold('\n📊 Comparison with last run:\n'));
  console.log(`   ${icon} Bundle size: ${color(`${sign}${formatBytes(diff.sizeDiff)} (${sign}${diff.sizeDiffPercent.toFixed(1)}%)`)}`);

  if (diff.packageDiff !== 0) {
    const pkgSign = diff.packageDiff > 0 ? '+' : '';
    console.log(`   📦 Packages: ${pkgSign}${diff.packageDiff}`);
  }

  if (diff.lastRun) {
    console.log(chalk.dim(`   Last run: ${new Date(diff.lastRun).toLocaleString()}`));
  }

  console.log('');
}

/**
 * Displays duplicate packages
 */
export function displayDuplicates(duplicates: Array<{ name: string; versions: string[] }>): void {
  if (duplicates.length === 0) {
    console.log(chalk.green('\n✅ No duplicate packages found\n'));
    return;
  }

  console.log(chalk.bold.yellow(`\n⚠️  Found ${duplicates.length} package(s) with multiple versions:\n`));

  for (const dup of duplicates.slice(0, 10)) {
    console.log(`   ${chalk.yellow(dup.name)}: ${dup.versions.join(', ')}`);
  }

  if (duplicates.length > 10) {
    console.log(chalk.dim(`   ... and ${duplicates.length - 10} more`));
  }

  console.log(chalk.dim('\n   Run `npm dedupe` to flatten dependency tree\n'));
}
