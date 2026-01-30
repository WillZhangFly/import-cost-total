import { Command } from 'commander';
import type { CliOptions } from '../types/index.js';

/**
 * Parses command-line arguments and returns CLI options
 *
 * @param argv - Command-line arguments (default: process.argv)
 * @returns Parsed CLI options
 */
export function parseArgs(argv?: string[]): CliOptions {
  const program = new Command();

  program
    .name('import-cost-total')
    .description('Analyze total import costs across your TypeScript/JavaScript project')
    .version('1.0.0')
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
      '86400' // 24 hours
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
    );

  program.parse(argv);

  const options = program.opts();

  const cliOptions: CliOptions = {
    path: options.path,
    cache: options.cache !== false, // Handle --no-cache flag
    cacheTtl: parseInt(options.cacheTtl, 10),
    suggestions: options.suggestions !== false, // Handle --no-suggestions flag
    json: options.json,
    top: parseInt(options.top, 10),
    threshold: options.threshold ? parseInt(options.threshold, 10) : undefined,
  };

  return cliOptions;
}
