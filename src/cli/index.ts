#!/usr/bin/env node

import { existsSync } from 'fs';
import { resolve } from 'path';
import ora from 'ora';
import { parseArgs } from './args.js';
import { scanProject } from '../scanner/file-scanner.js';
import { parseMultipleFiles } from '../scanner/import-parser.js';
import { getPackageSize } from '../analyzer/bundlephobia-client.js';
import { CacheManager } from '../analyzer/cache.js';
import { aggregateImports, filterByThreshold } from '../analyzer/aggregator.js';
import { generateSuggestions } from '../suggestions/suggestion-engine.js';
import {
  displayResults,
  displaySuggestions,
  displayJSON,
  displayError,
  displayWarning,
} from './output.js';
import type { PackageSize } from '../types/index.js';

/**
 * Delay helper for rate limiting
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Main CLI entry point
 */
async function main(): Promise<void> {
  try {
    // Parse command-line arguments
    const options = parseArgs();

    // Validate project directory
    const projectPath = resolve(options.path);
    if (!existsSync(projectPath)) {
      displayError(`Project directory not found: ${projectPath}`);
      process.exit(1);
    }

    // Initialize spinner
    const spinner = ora();

    if (!options.json) {
      spinner.start('Scanning project files...');
    }

    // Step 1: Find all source files
    const files = await scanProject(projectPath);

    if (files.length === 0) {
      if (!options.json) {
        spinner.fail('No JavaScript or TypeScript files found in the project');
      } else {
        displayError('No JavaScript or TypeScript files found');
      }
      process.exit(1);
    }

    if (!options.json) {
      spinner.text = `Found ${files.length} files. Parsing imports...`;
    }

    // Step 2: Parse all imports
    const allImports = await parseMultipleFiles(files);

    if (allImports.length === 0) {
      if (!options.json) {
        spinner.warn('No imports found in the project');
      } else {
        displayWarning('No imports found in the project');
      }
      process.exit(0);
    }

    // Step 3: Get unique packages
    const uniquePackages = Array.from(
      new Set(allImports.map(i => i.packageName))
    );

    if (!options.json) {
      spinner.text = `Analyzing ${uniquePackages.length} unique packages...`;
    }

    // Step 4: Fetch package sizes (with caching)
    const cache = new CacheManager(options.cacheTtl, options.cache);
    const sizeMap = new Map<string, PackageSize>();
    let processed = 0;
    let cached = 0;
    let failed = 0;

    for (const packageName of uniquePackages) {
      // Check cache first
      const cachedSize = await cache.get(packageName);

      if (cachedSize) {
        sizeMap.set(packageName, cachedSize);
        cached++;
        processed++;

        if (!options.json) {
          spinner.text = `Analyzing packages... ${processed}/${uniquePackages.length} ${cached > 0 ? `(${cached} cached)` : ''}`;
        }
        continue;
      }

      // Fetch from API
      const size = await getPackageSize(packageName);

      if (size) {
        sizeMap.set(packageName, size);
        await cache.set(packageName, size);
      } else {
        failed++;
      }

      processed++;

      if (!options.json) {
        spinner.text = `Analyzing packages... ${processed}/${uniquePackages.length} ${cached > 0 ? `(${cached} cached)` : ''}`;
      }

      // Rate limiting (only for non-cached requests)
      await delay(100);
    }

    if (!options.json) {
      spinner.text = 'Aggregating results...';
    }

    // Step 5: Aggregate results
    let result = aggregateImports(allImports, sizeMap);

    // Apply threshold filter if specified
    if (options.threshold) {
      result = filterByThreshold(result, options.threshold);
    }

    if (result.dependencies.length === 0) {
      if (!options.json) {
        spinner.warn('No dependencies found or all below threshold');
      } else {
        displayWarning('No dependencies found matching criteria');
      }
      process.exit(0);
    }

    // Step 6: Generate suggestions (if enabled)
    let suggestions: any[] = [];
    if (options.suggestions) {
      if (!options.json) {
        spinner.text = 'Generating optimization suggestions...';
      }
      suggestions = generateSuggestions(result);
    }

    if (!options.json) {
      spinner.succeed('Analysis complete!');
    }

    // Step 7: Display results
    if (options.json) {
      displayJSON(result, suggestions);
    } else {
      displayResults(result, options.top);

      if (options.suggestions && suggestions.length > 0) {
        displaySuggestions(suggestions);
      }

      // Show warnings if any packages failed
      if (failed > 0) {
        displayWarning(
          `Could not fetch size information for ${failed} package(s). They are excluded from the results.`
        );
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

// Run the CLI
main();
