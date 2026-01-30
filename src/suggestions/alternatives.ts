/**
 * Represents a package alternative or optimization
 */
export interface PackageAlternative {
  package: string;
  alternative?: string;
  optimization?: string;
  sizeSavings: number; // Approximate savings in KB
  notes: string;
  migrationDifficulty: 'easy' | 'medium' | 'hard';
}

/**
 * Database of package alternatives and optimizations
 */
export const ALTERNATIVES: PackageAlternative[] = [
  // Date/Time libraries
  {
    package: 'moment',
    alternative: 'date-fns',
    sizeSavings: 450,
    notes: 'Modular, tree-shakeable, similar API with better performance',
    migrationDifficulty: 'medium',
  },
  {
    package: 'moment',
    alternative: 'dayjs',
    sizeSavings: 480,
    notes: 'Drop-in replacement with moment-compatible API, only 2KB',
    migrationDifficulty: 'easy',
  },
  {
    package: 'moment',
    alternative: 'Temporal',
    sizeSavings: 500,
    notes: 'Native JavaScript Temporal API (Stage 3), future-proof',
    migrationDifficulty: 'hard',
  },

  // Utility libraries
  {
    package: 'lodash',
    optimization: 'Import specific functions',
    sizeSavings: 250,
    notes: 'Use import debounce from "lodash/debounce" instead of import _ from "lodash"',
    migrationDifficulty: 'easy',
  },
  {
    package: 'lodash',
    alternative: 'lodash-es',
    sizeSavings: 0,
    notes: 'ESM version with better tree-shaking support (use with bundler)',
    migrationDifficulty: 'easy',
  },

  // UI Libraries
  {
    package: 'antd',
    optimization: 'Use babel-plugin-import',
    sizeSavings: 300,
    notes: 'Enable tree-shaking with babel-plugin-import to only import used components',
    migrationDifficulty: 'easy',
  },
  {
    package: '@material-ui/core',
    optimization: 'Import specific components',
    sizeSavings: 200,
    notes: 'Use import Button from "@material-ui/core/Button" instead of named imports',
    migrationDifficulty: 'easy',
  },
  {
    package: '@mui/material',
    optimization: 'Import specific components',
    sizeSavings: 200,
    notes: 'Use import Button from "@mui/material/Button" for better tree-shaking',
    migrationDifficulty: 'easy',
  },

  // HTTP clients
  {
    package: 'axios',
    alternative: 'native fetch',
    sizeSavings: 15,
    notes: 'Use native fetch API if you only need basic HTTP functionality',
    migrationDifficulty: 'medium',
  },
  {
    package: 'request',
    alternative: 'axios or native fetch',
    sizeSavings: 50,
    notes: 'Request is deprecated. Use axios or native fetch instead',
    migrationDifficulty: 'medium',
  },

  // Reactive programming
  {
    package: 'rxjs',
    optimization: 'Import specific operators',
    sizeSavings: 100,
    notes: 'Use import { map, filter } from "rxjs/operators" for better tree-shaking',
    migrationDifficulty: 'easy',
  },

  // Validation
  {
    package: 'validator',
    optimization: 'Import specific validators',
    sizeSavings: 30,
    notes: 'Import only the validators you need instead of the entire library',
    migrationDifficulty: 'easy',
  },

  // Animation
  {
    package: 'gsap',
    alternative: 'CSS animations or Framer Motion',
    sizeSavings: 100,
    notes: 'Consider CSS animations for simple cases, Framer Motion for React',
    migrationDifficulty: 'medium',
  },

  // Charting
  {
    package: 'chart.js',
    alternative: 'recharts or lightweight-charts',
    sizeSavings: 150,
    notes: 'Recharts for React (composable), lightweight-charts for performance',
    migrationDifficulty: 'medium',
  },

  // Markdown
  {
    package: 'marked',
    alternative: 'markdown-it',
    sizeSavings: 20,
    notes: 'markdown-it is smaller and more extensible',
    migrationDifficulty: 'easy',
  },

  // UUID generation
  {
    package: 'uuid',
    alternative: 'crypto.randomUUID()',
    sizeSavings: 10,
    notes: 'Use native crypto.randomUUID() in modern browsers and Node.js 14.17+',
    migrationDifficulty: 'easy',
  },

  // Clipboard
  {
    package: 'clipboard',
    alternative: 'navigator.clipboard API',
    sizeSavings: 10,
    notes: 'Use native Clipboard API for modern browsers',
    migrationDifficulty: 'easy',
  },

  // Format/Parse
  {
    package: 'numeral',
    alternative: 'Intl.NumberFormat',
    sizeSavings: 30,
    notes: 'Use native Intl.NumberFormat for number formatting',
    migrationDifficulty: 'medium',
  },

  // Deep clone
  {
    package: 'clone-deep',
    alternative: 'structuredClone()',
    sizeSavings: 5,
    notes: 'Use native structuredClone() in modern environments',
    migrationDifficulty: 'easy',
  },
];

/**
 * Optimization patterns for specific packages
 */
export const OPTIMIZATION_PATTERNS: Record<string, string> = {
  'lodash': 'Import specific functions: import debounce from "lodash/debounce"',
  'lodash-es': 'Use named imports for tree-shaking: import { debounce } from "lodash-es"',
  'antd': 'Use babel-plugin-import for automatic tree-shaking',
  '@mui/material': 'Import components directly: import Button from "@mui/material/Button"',
  '@material-ui/core': 'Import components directly: import Button from "@material-ui/core/Button"',
  'rxjs': 'Import specific operators: import { map } from "rxjs/operators"',
  'date-fns': 'Already tree-shakeable, ensure using named imports',
  '@ant-design/icons': 'Import specific icons: import { HomeOutlined } from "@ant-design/icons"',
};

/**
 * Finds alternatives for a given package
 *
 * @param packageName - The package to find alternatives for
 * @returns Array of alternatives
 */
export function findAlternatives(packageName: string): PackageAlternative[] {
  return ALTERNATIVES.filter(alt => alt.package === packageName);
}

/**
 * Gets optimization pattern for a package
 *
 * @param packageName - The package to get optimization for
 * @returns Optimization pattern or undefined
 */
export function getOptimizationPattern(packageName: string): string | undefined {
  return OPTIMIZATION_PATTERNS[packageName];
}
