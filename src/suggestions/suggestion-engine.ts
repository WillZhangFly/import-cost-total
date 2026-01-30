import type { AggregatedResult, Suggestion } from '../types/index.js';
import { findAlternatives, getOptimizationPattern } from './alternatives.js';

/**
 * Determines the priority of a suggestion based on potential savings
 *
 * @param savingsKB - Potential savings in kilobytes
 * @returns Priority level
 */
function determinePriority(savingsKB: number): 'high' | 'medium' | 'low' {
  if (savingsKB >= 200) return 'high';
  if (savingsKB >= 50) return 'medium';
  return 'low';
}

/**
 * Generates optimization suggestions based on analysis results
 *
 * @param result - Aggregated analysis result
 * @param minSavingsKB - Minimum savings threshold in KB (default: 10)
 * @returns Array of suggestions sorted by priority and potential savings
 */
export function generateSuggestions(
  result: AggregatedResult,
  minSavingsKB: number = 10
): Suggestion[] {
  const suggestions: Suggestion[] = [];

  for (const dep of result.dependencies) {
    const packageName = dep.name;
    const currentSizeKB = dep.gzip / 1024;

    // Check for package alternatives
    const alternatives = findAlternatives(packageName);

    for (const alt of alternatives) {
      const savingsKB = alt.sizeSavings;

      // Skip if savings are below threshold
      if (savingsKB < minSavingsKB) {
        continue;
      }

      let suggestionText: string;

      if (alt.alternative) {
        // Replacement suggestion
        suggestionText = `Replace ${packageName} → ${alt.alternative}`;

        if (alt.notes) {
          suggestionText += ` (${alt.notes})`;
        }

        suggestions.push({
          type: 'replace',
          packageName,
          currentSize: dep.gzip,
          suggestion: suggestionText,
          potentialSavings: savingsKB * 1024, // Convert back to bytes
          priority: determinePriority(savingsKB),
        });
      } else if (alt.optimization) {
        // Optimization suggestion
        suggestionText = `${alt.optimization} for ${packageName}`;

        if (alt.notes) {
          suggestionText += ` - ${alt.notes}`;
        }

        suggestions.push({
          type: 'optimize',
          packageName,
          currentSize: dep.gzip,
          suggestion: suggestionText,
          potentialSavings: savingsKB * 1024, // Convert back to bytes
          priority: determinePriority(savingsKB),
        });
      }
    }

    // Check for general optimization patterns
    const optimizationPattern = getOptimizationPattern(packageName);

    if (optimizationPattern) {
      // Only add if we haven't already added an optimization for this package
      const hasOptimization = suggestions.some(
        s => s.packageName === packageName && s.type === 'optimize'
      );

      if (!hasOptimization) {
        // Estimate savings based on package size (conservative 20-30%)
        const estimatedSavingsKB = currentSizeKB * 0.25;

        if (estimatedSavingsKB >= minSavingsKB) {
          suggestions.push({
            type: 'optimize',
            packageName,
            currentSize: dep.gzip,
            suggestion: `${packageName}: ${optimizationPattern}`,
            potentialSavings: estimatedSavingsKB * 1024,
            priority: determinePriority(estimatedSavingsKB),
          });
        }
      }
    }
  }

  // Sort by priority (high > medium > low) then by potential savings (desc)
  suggestions.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];

    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    return b.potentialSavings - a.potentialSavings;
  });

  return suggestions;
}

/**
 * Calculates the total potential savings from all suggestions
 *
 * @param suggestions - Array of suggestions
 * @returns Total potential savings in bytes
 */
export function calculateTotalSavings(suggestions: Suggestion[]): number {
  return suggestions.reduce((total, s) => total + s.potentialSavings, 0);
}

/**
 * Groups suggestions by priority
 *
 * @param suggestions - Array of suggestions
 * @returns Map of priority to suggestions
 */
export function groupByPriority(
  suggestions: Suggestion[]
): Map<'high' | 'medium' | 'low', Suggestion[]> {
  const grouped = new Map<'high' | 'medium' | 'low', Suggestion[]>();
  grouped.set('high', []);
  grouped.set('medium', []);
  grouped.set('low', []);

  for (const suggestion of suggestions) {
    grouped.get(suggestion.priority)!.push(suggestion);
  }

  return grouped;
}
