/**
 * History tracking for bundle size comparisons
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { homedir } from 'os';
import type { AggregatedResult } from '../types/index.js';

interface HistoryEntry {
  timestamp: string;
  projectPath: string;
  totalSize: number;
  totalGzipSize: number;
  packageCount: number;
  fileCount: number;
  topPackages: Array<{ name: string; gzip: number }>;
}

interface HistoryFile {
  version: number;
  entries: HistoryEntry[];
}

const HISTORY_DIR = join(homedir(), '.import-cost-total');
const HISTORY_FILE = join(HISTORY_DIR, 'history.json');
const MAX_ENTRIES = 100;

/**
 * Ensures history directory exists
 */
function ensureHistoryDir(): void {
  if (!existsSync(HISTORY_DIR)) {
    mkdirSync(HISTORY_DIR, { recursive: true });
  }
}

/**
 * Loads history from disk
 */
function loadHistory(): HistoryFile {
  ensureHistoryDir();

  if (!existsSync(HISTORY_FILE)) {
    return { version: 1, entries: [] };
  }

  try {
    const content = readFileSync(HISTORY_FILE, 'utf-8');
    return JSON.parse(content);
  } catch {
    return { version: 1, entries: [] };
  }
}

/**
 * Saves history to disk
 */
function saveHistory(history: HistoryFile): void {
  ensureHistoryDir();
  writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}

/**
 * Saves a new analysis result to history
 */
export function saveToHistory(projectPath: string, result: AggregatedResult): void {
  const history = loadHistory();

  const entry: HistoryEntry = {
    timestamp: new Date().toISOString(),
    projectPath,
    totalSize: result.totalSize,
    totalGzipSize: result.totalGzipSize,
    packageCount: result.packageCount,
    fileCount: result.fileCount,
    topPackages: result.dependencies.slice(0, 5).map(d => ({
      name: d.name,
      gzip: d.gzip,
    })),
  };

  history.entries.unshift(entry);

  // Limit history size
  if (history.entries.length > MAX_ENTRIES) {
    history.entries = history.entries.slice(0, MAX_ENTRIES);
  }

  saveHistory(history);
}

/**
 * Gets history for a specific project
 */
export function getProjectHistory(projectPath: string, limit = 10): HistoryEntry[] {
  const history = loadHistory();
  return history.entries
    .filter(e => e.projectPath === projectPath)
    .slice(0, limit);
}

/**
 * Compares current result with the last run
 */
export function compareWithLast(projectPath: string, current: AggregatedResult): {
  hasHistory: boolean;
  sizeDiff: number;
  sizeDiffPercent: number;
  packageDiff: number;
  isIncrease: boolean;
  lastRun?: string;
} | null {
  const history = getProjectHistory(projectPath, 1);

  if (history.length === 0) {
    return null;
  }

  const last = history[0];
  const sizeDiff = current.totalGzipSize - last.totalGzipSize;
  const sizeDiffPercent = last.totalGzipSize > 0
    ? (sizeDiff / last.totalGzipSize) * 100
    : 0;

  return {
    hasHistory: true,
    sizeDiff,
    sizeDiffPercent,
    packageDiff: current.packageCount - last.packageCount,
    isIncrease: sizeDiff > 0,
    lastRun: last.timestamp,
  };
}

/**
 * Formats a diff for display
 */
export function formatDiff(diff: ReturnType<typeof compareWithLast>): string {
  if (!diff) {
    return 'No previous run to compare';
  }

  const sizeChange = diff.sizeDiff >= 0 ? `+${formatBytes(diff.sizeDiff)}` : formatBytes(diff.sizeDiff);
  const percentChange = diff.sizeDiffPercent >= 0
    ? `+${diff.sizeDiffPercent.toFixed(1)}%`
    : `${diff.sizeDiffPercent.toFixed(1)}%`;

  const icon = diff.isIncrease ? '📈' : '📉';
  const status = diff.isIncrease ? 'increased' : 'decreased';

  return `${icon} Bundle size ${status} by ${sizeChange} (${percentChange}) since last run`;
}

/**
 * Formats bytes to human readable
 */
function formatBytes(bytes: number): string {
  const abs = Math.abs(bytes);
  if (abs >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/**
 * Clears history for a project
 */
export function clearProjectHistory(projectPath: string): void {
  const history = loadHistory();
  history.entries = history.entries.filter(e => e.projectPath !== projectPath);
  saveHistory(history);
}

/**
 * Clears all history
 */
export function clearAllHistory(): void {
  saveHistory({ version: 1, entries: [] });
}
