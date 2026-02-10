import { Command } from 'commander';
import type { CliOptions } from '../types/index.js';

/**
 * Parses command-line arguments and returns CLI options
 */
export function parseArgs(argv?: string[]): CliOptions {
  const program = new Command();

  program
    .name('import-cost-total')
    .description('Analyze total import costs across your TypeScript/JavaScript project')
    .version('0.2.0')
    .option(
      '-p, --path <dir>',
      'Project directory to analyze',
      process.cwd()
    )
    .option(
      '--no-cache',
      'Disable caching of package size data'
    )
    .option(
      '--cache-ttl <seconds>',
      'Cache time-to-live in seconds',
      '86400'
    )
    .option(
      '--no-suggestions',
      'Hide optimization suggestions'
    )
    .option(
      '--json',
      'Output results as JSON',
      false
    )
    .option(
      '--top <n>',
      'Number of top dependencies to show',
      '10'
    )
    .option(
      '--threshold <kb>',
      'Only show packages above this size threshold (in KB)'
    )
    .option(
      '-w, --watch',
      'Watch mode: re-analyze on file changes',
      false
    )
    .option(
      '--badge',
      'Generate README badge for bundle size',
      false
    )
    .option(
      '--html <file>',
      'Generate HTML treemap report'
    )
    .option(
      '--ci',
      'CI-friendly markdown output',
      false
    )
    .option(
      '--duplicates',
      'Show duplicate packages in node_modules',
      false
    )
    .option(
      '--diff',
      'Compare with last run (history tracking)',
      false
    )
    .option(
      '--parallel <n>',
      'Number of parallel API requests',
      '5'
    );

  program.parse(argv);

  const options = program.opts();

  return {
    path: options.path,
    cache: options.cache !== false,
    cacheTtl: parseInt(options.cacheTtl, 10),
    suggestions: options.suggestions !== false,
    json: options.json,
    top: parseInt(options.top, 10),
    threshold: options.threshold ? parseInt(options.threshold, 10) : undefined,
    watch: options.watch,
    badge: options.badge,
    html: options.html,
    ci: options.ci,
    duplicates: options.duplicates,
    diff: options.diff,
    parallel: parseInt(options.parallel, 10),
  };
}
