# import-cost-total

> Analyze total import costs across your TypeScript/JavaScript project

[![npm version](https://img.shields.io/npm/v/import-cost-total.svg)](https://www.npmjs.com/package/import-cost-total)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Problem

VSCode's "Import Cost" extension shows cost per file. But what's the **TOTAL bundle impact** across your entire project?

## Solution

`import-cost-total` shows the total cost of all imports across your project, identifies the biggest dependencies, and suggests optimizations.

## Installation

```bash
# Run directly with npx (recommended)
npx import-cost-total

# Or install globally
npm install -g import-cost-total

# Or install as dev dependency
npm install --save-dev import-cost-total
```

## Usage

### Basic Usage

```bash
# Analyze current directory
npx import-cost-total

# Analyze specific directory
npx import-cost-total --path ./my-project

# Show top 20 dependencies
npx import-cost-total --top 20

# Only show packages above 50KB
npx import-cost-total --threshold 50

# Disable suggestions
npx import-cost-total --no-suggestions

# Output as JSON (useful for CI/CD)
npx import-cost-total --json
```

## Example Output

```
📦 Total Import Cost Analysis:

┌───┬─────────────────────┬────────────────────┬────────┬────────────┐
│ # │ Package             │ Size (Gzip)        │ Files  │ % of Total │
├───┼─────────────────────┼────────────────────┼────────┼────────────┤
│ 1 │ moment              │ 70.7 KB (288.8 KB) │ 12     │ 45.8%      │
│ 2 │ lodash              │ 24.4 KB (72.5 KB)  │ 23     │ 15.8%      │
│ 3 │ chart.js            │ 67.8 KB (243.1 KB) │ 5      │ 43.9%      │
└───┴─────────────────────┴────────────────────┴────────┴────────────┘

📊 Summary:
   Total packages: 15
   Total files analyzed: 142
   Total bundle size: 154.4 KB (684.2 KB uncompressed)
   Top 3 contribute: 162.9 KB (105.5% of bundle)

💡 Optimization Suggestions:

   🔥 Replace moment → date-fns (Modular, tree-shakeable, similar API with better performance)
      → Potential savings: 450.0 KB

   🔥 Replace moment → dayjs (Drop-in replacement with moment-compatible API, only 2KB)
      → Potential savings: 480.0 KB

   ⚡ Import specific functions for lodash - Use import debounce from "lodash/debounce" instead of import _ from "lodash"
      → Potential savings: 250.0 KB
```

## Features

✅ **Bundle size = performance = $$$**
- See total import cost across your entire project
- Identify the biggest dependencies
- Track import usage across files

✅ **Actionable Suggestions**
- Replace heavy packages with lighter alternatives
- Optimize imports for better tree-shaking
- Based on proven alternatives (moment → date-fns, lodash optimization, etc.)

✅ **Easy to Use**
- No configuration needed
- Works with TypeScript and JavaScript
- Supports all modern import syntaxes (ES6 imports, require, dynamic imports)

✅ **Fast & Cached**
- Disk cache for package sizes
- Parallel file processing
- Rate-limited API requests

## CLI Options

| Option | Description | Default |
|--------|-------------|---------|
| `-p, --path <dir>` | Project directory to analyze | `process.cwd()` |
| `--no-cache` | Disable caching of package size data | Enabled |
| `--cache-ttl <seconds>` | Cache time-to-live in seconds | `86400` (24h) |
| `--no-suggestions` | Hide optimization suggestions | Shown |
| `--json` | Output results as JSON | `false` |
| `--top <n>` | Number of top dependencies to show | `10` |
| `--threshold <kb>` | Only show packages above size (KB) | None |

## How It Works

1. **Scans** all JavaScript/TypeScript files in your project
2. **Extracts** import statements using TypeScript Compiler API
3. **Fetches** package sizes from [bundlephobia API](https://bundlephobia.com)
4. **Aggregates** costs by dependency
5. **Suggests** optimizations based on proven alternatives

## Use Cases

- **Optimization Sprints**: Identify low-hanging fruit for bundle size reduction
- **Code Reviews**: Catch heavy dependencies before they're merged
- **CI/CD**: Track bundle size over time with `--json` output
- **Migration Planning**: See which packages to replace first

## Why It Works

- Import Cost extension has **3M+ installs** (proven demand)
- Bundle size directly impacts performance and user experience
- Clear ROI: Reduced bundle = faster load times = better conversion rates

## Supported Package Managers

- npm
- yarn
- pnpm
- bun

## Requirements

- Node.js 18.0.0 or higher

## Alternatives Database

The tool includes optimizations for popular packages:

- **Date/Time**: moment → date-fns, dayjs
- **Utilities**: lodash optimization patterns
- **UI Libraries**: Material-UI, Ant Design tree-shaking
- **HTTP Clients**: axios → native fetch
- **And many more...**

## JSON Output

Use `--json` for CI/CD integration:

```bash
npx import-cost-total --json > bundle-analysis.json
```

Output format:
```json
{
  "summary": {
    "totalPackages": 15,
    "totalFiles": 142,
    "totalSize": 700825,
    "totalGzipSize": 158106
  },
  "dependencies": [...],
  "suggestions": [...]
}
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Related Projects

- [Import Cost VSCode Extension](https://marketplace.visualstudio.com/items?itemName=wix.vscode-import-cost) - Shows import cost per file
- [Bundlephobia](https://bundlephobia.com) - Find the cost of adding npm packages
- [webpack-bundle-analyzer](https://github.com/webpack-contrib/webpack-bundle-analyzer) - Visualize webpack bundle

## Support

If this tool helped reduce your bundle size, consider:
- ⭐ Starring the repo
- 📢 Sharing with your team
- ☕ [Buy me a coffee](https://buymeacoffee.com/willzhangfly) (if you reduced bundle by 40%+)

---

**Made with ❤️ for better web performance**
