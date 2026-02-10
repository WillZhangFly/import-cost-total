/**
 * HTML treemap report generator
 */

import { writeFileSync } from 'fs';
import type { AggregatedResult, Suggestion } from '../types/index.js';

/**
 * Generates an HTML treemap report
 */
export function generateHtmlReport(
  result: AggregatedResult,
  suggestions: Suggestion[] = [],
  outputPath: string
): void {
  const html = buildHtmlReport(result, suggestions);
  writeFileSync(outputPath, html);
}

/**
 * Builds the HTML content
 */
function buildHtmlReport(result: AggregatedResult, suggestions: Suggestion[]): string {
  const treemapData = result.dependencies.map(dep => ({
    name: dep.name,
    value: dep.gzip,
    percentage: dep.percentage,
    files: dep.fileCount,
  }));

  const totalKB = (result.totalGzipSize / 1024).toFixed(1);
  const rawKB = (result.totalSize / 1024).toFixed(1);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bundle Size Analysis - import-cost-total</title>
  <script src="https://cdn.jsdelivr.net/npm/d3@7"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #1a1a2e;
      color: #eee;
      min-height: 100vh;
    }
    .container { max-width: 1400px; margin: 0 auto; padding: 20px; }
    h1 { font-size: 24px; margin-bottom: 10px; }
    .summary {
      display: flex;
      gap: 30px;
      margin: 20px 0;
      flex-wrap: wrap;
    }
    .stat {
      background: #16213e;
      padding: 15px 25px;
      border-radius: 8px;
    }
    .stat-value { font-size: 28px; font-weight: bold; color: #0f3460; }
    .stat-value.green { color: #4ade80; }
    .stat-value.yellow { color: #fbbf24; }
    .stat-value.red { color: #f87171; }
    .stat-label { font-size: 12px; color: #888; margin-top: 5px; }
    #treemap {
      width: 100%;
      height: 500px;
      background: #16213e;
      border-radius: 8px;
      margin: 20px 0;
    }
    .node {
      cursor: pointer;
      transition: opacity 0.2s;
    }
    .node:hover { opacity: 0.8; }
    .node text {
      font-size: 11px;
      fill: white;
      pointer-events: none;
    }
    .table-container {
      background: #16213e;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
      overflow-x: auto;
    }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #333; }
    th { color: #888; font-weight: 500; }
    .size { font-family: monospace; }
    .bar {
      height: 8px;
      background: linear-gradient(90deg, #4ade80, #fbbf24, #f87171);
      border-radius: 4px;
    }
    .suggestions {
      background: #16213e;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .suggestion {
      padding: 15px;
      margin: 10px 0;
      background: #1a1a2e;
      border-radius: 6px;
      border-left: 4px solid #4ade80;
    }
    .suggestion.high { border-color: #f87171; }
    .suggestion.medium { border-color: #fbbf24; }
    .footer {
      text-align: center;
      padding: 20px;
      color: #666;
      font-size: 12px;
    }
    .footer a { color: #4ade80; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📦 Bundle Size Analysis</h1>

    <div class="summary">
      <div class="stat">
        <div class="stat-value ${getSizeClass(result.totalGzipSize)}">${totalKB} KB</div>
        <div class="stat-label">Total Size (gzip)</div>
      </div>
      <div class="stat">
        <div class="stat-value">${rawKB} KB</div>
        <div class="stat-label">Uncompressed</div>
      </div>
      <div class="stat">
        <div class="stat-value">${result.packageCount}</div>
        <div class="stat-label">Packages</div>
      </div>
      <div class="stat">
        <div class="stat-value">${result.fileCount}</div>
        <div class="stat-label">Files Analyzed</div>
      </div>
    </div>

    <div id="treemap"></div>

    <div class="table-container">
      <h2 style="margin-bottom: 15px;">Dependencies by Size</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Package</th>
            <th>Size (gzip)</th>
            <th>Files</th>
            <th>% of Total</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${result.dependencies.map((dep, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${dep.name}</td>
            <td class="size">${(dep.gzip / 1024).toFixed(1)} KB</td>
            <td>${dep.fileCount}</td>
            <td>${dep.percentage.toFixed(1)}%</td>
            <td style="width: 100px;">
              <div class="bar" style="width: ${Math.min(dep.percentage, 100)}%"></div>
            </td>
          </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    ${suggestions.length > 0 ? `
    <div class="suggestions">
      <h2 style="margin-bottom: 15px;">💡 Optimization Suggestions</h2>
      ${suggestions.map(s => `
      <div class="suggestion ${s.priority}">
        <strong>${s.packageName}</strong>: ${s.suggestion}
        ${s.potentialSavings > 0 ? `<br><small>Potential savings: ${s.potentialSavings} KB</small>` : ''}
      </div>
      `).join('')}
    </div>
    ` : ''}

    <div class="footer">
      Generated by <a href="https://github.com/willzhangfly/import-cost-total">import-cost-total</a>
      on ${new Date().toLocaleString()}
    </div>
  </div>

  <script>
    const data = ${JSON.stringify(treemapData)};
    const width = document.getElementById('treemap').clientWidth;
    const height = 500;

    const color = d3.scaleOrdinal(d3.schemeTableau10);

    const treemap = d3.treemap()
      .size([width, height])
      .padding(2)
      .round(true);

    const root = d3.hierarchy({ children: data })
      .sum(d => d.value)
      .sort((a, b) => b.value - a.value);

    treemap(root);

    const svg = d3.select('#treemap')
      .append('svg')
      .attr('width', width)
      .attr('height', height);

    const nodes = svg.selectAll('g')
      .data(root.leaves())
      .enter()
      .append('g')
      .attr('class', 'node')
      .attr('transform', d => \`translate(\${d.x0},\${d.y0})\`);

    nodes.append('rect')
      .attr('width', d => d.x1 - d.x0)
      .attr('height', d => d.y1 - d.y0)
      .attr('fill', (d, i) => color(i))
      .attr('rx', 3);

    nodes.append('text')
      .attr('x', 5)
      .attr('y', 15)
      .text(d => d.data.name)
      .each(function(d) {
        const width = d.x1 - d.x0;
        if (this.getComputedTextLength() > width - 10) {
          d3.select(this).text(d.data.name.slice(0, Math.floor(width / 8)) + '...');
        }
      });

    nodes.append('text')
      .attr('x', 5)
      .attr('y', 30)
      .style('font-size', '10px')
      .style('opacity', 0.7)
      .text(d => (d.data.value / 1024).toFixed(1) + ' KB');

    nodes.append('title')
      .text(d => \`\${d.data.name}\\n\${(d.data.value / 1024).toFixed(1)} KB (gzip)\\n\${d.data.percentage.toFixed(1)}% of total\\nUsed in \${d.data.files} file(s)\`);
  </script>
</body>
</html>`;
}

/**
 * Gets CSS class based on size
 */
function getSizeClass(bytes: number): string {
  const kb = bytes / 1024;
  if (kb < 100) return 'green';
  if (kb < 300) return 'yellow';
  return 'red';
}
