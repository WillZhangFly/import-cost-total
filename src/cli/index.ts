#!/usr/bin/env node

import { existsSync } from 'fs';
import { resolve } from 'path';
import ora from 'ora';
import { parseArgs } from './args.js';
import { scanProject } from '../scanner/file-scanner.js';
import { parseMultipleFiles } from '../scanner/import-parser.js';
import { getMultiplePackageSizes } from '../analyzer/bundlephobia-client.js';
import { CacheManager } from '../analyzer/cache.js';
import { aggregateImports, filterByThreshold } from '../analyzer/aggregator.js';
import { generateSuggestions } from '../suggestions/suggestion-engine.js';
import { saveToHistory, compareWithLast } from '../utils/history.js';
import { findDuplicates } from '../utils/duplicates.js';
import { createWatchRunner } from '../utils/watch.js';
import { generateHtmlReport } from '../reporters/html.js';
import {
  displayResults,
  displaySuggestions,
  displayJSON,
  displayError,
  displayWarning,
  displayBadge,
  displayCI,
  displayDiff,
  displayDuplicates,
} from './output.js';
import type { PackageSize, AggregatedResult, Suggestion } from '../types/index.js';

/**
 * Main analysis function
 */
async function analyze(projectPath: string, options: ReturnType<typeof parseArgs>): Promise<{
  result: AggregatedResult;
  suggestions: Suggestion[];
}> {
  const spinner = ora();

  if (!options.json && !options.ci) {
    spinner.start('Scanning project files...');
  }

  // Step 1: Find all source files
  const files = await scanProject(projectPath);

  if (files.length === 0) {
    throw new Error('No JavaScript or TypeScript files found in the project');
  }

  if (!options.json && !options.ci) {
    spinner.text = `Found ${files.length} files. Parsing imports...`;
  }

  // Step 2: Parse all imports
  const allImports = await parseMultipleFiles(files);

  if (allImports.length === 0) {
    throw new Error('No imports found in the project');
  }

  // Step 3: Get unique packages
  const uniquePackages = Array.from(
    new Set(allImports.map(i => i.packageName))
  );

  if (!options.json && !options.ci) {
    spinner.text = `Analyzing ${uniquePackages.length} unique packages...`;
  }

  // Step 4: Fetch package sizes (with caching and parallel requests)
  const cache = new CacheManager(options.cacheTtl, options.cache);
  const sizeMap = new Map<string, PackageSize>();
  let cached = 0;

  // Check cache first
  const uncachedPackages: string[] = [];

  for (const packageName of uniquePackages) {
    const cachedSize = await cache.get(packageName);

    if (cachedSize) {
      sizeMap.set(packageName, cachedSize);
      cached++;
    } else {
      uncachedPackages.push(packageName);
    }
  }

  // Fetch uncached packages in parallel
  if (uncachedPackages.length > 0) {
    const fetchedSizes = await getMultiplePackageSizes(
      uncachedPackages,
      (current, total, pkg) => {
        if (!options.json && !options.ci) {
          spinner.text = `Analyzing packages... ${cached + current}/${uniquePackages.length} (${cached} cached)`;
        }
      },
      options.parallel
    );

    // Add to cache and sizeMap
    for (const [packageName, size] of fetchedSizes.entries()) {
      sizeMap.set(packageName, size);
      await cache.set(packageName, size);
    }
  }

  if (!options.json && !options.ci) {
    spinner.text = 'Aggregating results...';
  }

  // Step 5: Aggregate results
  let result = aggregateImports(allImports, sizeMap);

  // Apply threshold filter if specified
  if (options.threshold) {
    result = filterByThreshold(result, options.threshold);
  }

  // Step 6: Generate suggestions (if enabled)
  let suggestions: Suggestion[] = [];
  if (options.suggestions) {
    suggestions = generateSuggestions(result);
  }

  if (!options.json && !options.ci) {
    spinner.succeed('Analysis complete!');
  }

  // Save to history
  saveToHistory(projectPath, result);

  return { result, suggestions };
}

/**
 * Main CLI entry point
 */
async function main(): Promise<void> {
  try {
    const options = parseArgs();
    const projectPath = resolve(options.path);

    if (!existsSync(projectPath)) {
      displayError(`Project directory not found: ${projectPath}`);
      process.exit(1);
    }

    // Watch mode
    if (options.watch) {
      console.log('\n👀 Starting watch mode...\n');

      const runner = createWatchRunner(projectPath, async () => {
        try {
          const { result, suggestions } = await analyze(projectPath, options);
          displayResults(result, options.top);
          if (options.suggestions && suggestions.length > 0) {
            displaySuggestions(suggestions);
          }
        } catch (error: any) {
          displayError(error.message);
        }
      });

      // Initial analysis
      const { result, suggestions } = await analyze(projectPath, options);
      displayResults(result, options.top);
      if (options.suggestions && suggestions.length > 0) {
        displaySuggestions(suggestions);
      }

      runner.start();

      // Handle exit
      process.on('SIGINT', () => {
        runner.stop();
        console.log('\n👋 Watch mode stopped\n');
        process.exit(0);
      });

      return;
    }

    // Regular analysis
    const { result, suggestions } = await analyze(projectPath, options);

    // Display duplicates
    if (options.duplicates) {
      const duplicates = findDuplicates(projectPath);
      displayDuplicates(duplicates);
    }

    // Display diff with last run
    if (options.diff) {
      const diff = compareWithLast(projectPath, result);
      displayDiff(diff);
    }

    // Generate HTML report
    if (options.html) {
      generateHtmlReport(result, suggestions, options.html);
      console.log(`📄 HTML report saved to: ${options.html}\n`);
    }

    // Output based on mode
    if (options.json) {
      displayJSON(result, suggestions);
    } else if (options.badge) {
      displayBadge(result);
    } else if (options.ci) {
      displayCI(result, suggestions);
    } else {
      displayResults(result, options.top);

      if (options.suggestions && suggestions.length > 0) {
        displaySuggestions(suggestions);
      }
    }

  } catch (error: any) {
    if (error.message) {
      displayError(error.message);
    } else {
      displayError('An unexpected error occurred');
      console.error(error);
    }
    process.exit(1);
  }
}

main();
