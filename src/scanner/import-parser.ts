import ts from 'typescript';
import { readFileSync } from 'fs';
import type { ImportStatement } from '../types/index.js';

/**
 * Extracts the package name from an import path
 *
 * Examples:
 * - 'lodash' → 'lodash'
 * - 'lodash/debounce' → 'lodash'
 * - '@babel/core' → '@babel/core'
 * - '@babel/core/lib/index' → '@babel/core'
 *
 * @param importPath - The import specifier string
 * @returns The package name or null if it's a relative import
 */
export function extractPackageName(importPath: string): string | null {
  // Ignore relative imports (starting with . or /)
  if (importPath.startsWith('.') || importPath.startsWith('/')) {
    return null;
  }

  // Ignore Node.js built-in modules
  const builtInModules = [
    'fs', 'path', 'http', 'https', 'crypto', 'util', 'os', 'events',
    'stream', 'buffer', 'url', 'querystring', 'assert', 'child_process',
    'cluster', 'dgram', 'dns', 'net', 'readline', 'repl', 'tls', 'tty',
    'zlib', 'process', 'v8', 'vm', 'worker_threads', 'perf_hooks',
    'async_hooks', 'timers', 'module', 'console', 'inspector',
    // Node.js protocol imports
    'node:fs', 'node:path', 'node:http', 'node:https', 'node:crypto',
    'node:util', 'node:os', 'node:events', 'node:stream', 'node:buffer',
  ];

  const baseModule = importPath.startsWith('node:')
    ? importPath
    : importPath.split('/')[0];

  if (builtInModules.includes(baseModule)) {
    return null;
  }

  // Handle scoped packages (@org/pkg or @org/pkg/sub)
  if (importPath.startsWith('@')) {
    const parts = importPath.split('/');
    if (parts.length >= 2) {
      return `${parts[0]}/${parts[1]}`;
    }
    return importPath; // Malformed, but return as-is
  }

  // Handle regular packages (pkg or pkg/sub)
  return importPath.split('/')[0];
}

/**
 * Checks if an import path is for a third-party package
 *
 * @param importPath - The import specifier string
 * @returns True if it's a third-party package, false otherwise
 */
export function isThirdPartyPackage(importPath: string): boolean {
  return extractPackageName(importPath) !== null;
}

/**
 * Parses a single file and extracts all import statements
 *
 * @param filePath - Absolute path to the file to parse
 * @returns Array of import statements found in the file
 */
export async function parseImports(filePath: string): Promise<ImportStatement[]> {
  try {
    const sourceCode = readFileSync(filePath, 'utf-8');
    const sourceFile = ts.createSourceFile(
      filePath,
      sourceCode,
      ts.ScriptTarget.Latest,
      true
    );

    const imports: ImportStatement[] = [];

    function visit(node: ts.Node): void {
      // Handle ES6 import declarations (import ... from 'pkg')
      if (ts.isImportDeclaration(node)) {
        const moduleSpecifier = node.moduleSpecifier;
        if (ts.isStringLiteral(moduleSpecifier)) {
          const importPath = moduleSpecifier.text;
          const packageName = extractPackageName(importPath);

          if (packageName) {
            const { line } = sourceFile.getLineAndCharacterOfPosition(
              node.getStart()
            );
            imports.push({
              packageName,
              filePath,
              line: line + 1, // 1-indexed
            });
          }
        }
      }

      // Handle require() calls (const pkg = require('pkg'))
      if (ts.isCallExpression(node)) {
        const { expression, arguments: args } = node;

        // Check if it's a require() call
        if (
          ts.isIdentifier(expression) &&
          expression.text === 'require' &&
          args.length > 0
        ) {
          const firstArg = args[0];
          if (ts.isStringLiteral(firstArg)) {
            const importPath = firstArg.text;
            const packageName = extractPackageName(importPath);

            if (packageName) {
              const { line } = sourceFile.getLineAndCharacterOfPosition(
                node.getStart()
              );
              imports.push({
                packageName,
                filePath,
                line: line + 1, // 1-indexed
              });
            }
          }
        }
      }

      // Handle dynamic imports (await import('pkg'))
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const args = node.arguments;
        if (args.length > 0) {
          const firstArg = args[0];
          if (ts.isStringLiteral(firstArg)) {
            const importPath = firstArg.text;
            const packageName = extractPackageName(importPath);

            if (packageName) {
              const { line } = sourceFile.getLineAndCharacterOfPosition(
                node.getStart()
              );
              imports.push({
                packageName,
                filePath,
                line: line + 1, // 1-indexed
              });
            }
          }
        }
      }

      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
    return imports;
  } catch (error) {
    // If parsing fails, log and return empty array (graceful degradation)
    console.warn(`Failed to parse ${filePath}:`, error);
    return [];
  }
}

/**
 * Parses multiple files in parallel and extracts all imports
 *
 * @param filePaths - Array of absolute file paths to parse
 * @returns Array of all import statements found across all files
 */
export async function parseMultipleFiles(
  filePaths: string[]
): Promise<ImportStatement[]> {
  const results = await Promise.all(
    filePaths.map(filePath => parseImports(filePath))
  );
  return results.flat();
}
