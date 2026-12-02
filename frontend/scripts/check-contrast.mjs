import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cssPath = path.resolve(__dirname, '../src/index.css');
const css = fs.readFileSync(cssPath, 'utf8');

function parseBlock(selector) {
  const escaped = selector.replace('.', '\\.');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`));
  if (!match) {
    throw new Error(`Could not find ${selector} block in src/index.css`);
  }
  const tokens = {};
  for (const line of match[1].split('\n')) {
    const m = line.match(/--([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+)\s*;/);
    if (m) {
      tokens[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
    }
  }
  return tokens;
}

function relativeLuminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(rgb1, rgb2) {
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const themes = {
  light: parseBlock(':root'),
  dark: parseBlock('.dark'),
};

const pairs = [
  ['ink', 'bg', 4.5],
  ['ink-2', 'bg', 4.5],
  ['muted', 'bg', 4.5],
  ['ink', 'surface', 4.5],
  ['ink-2', 'surface', 4.5],
  ['muted', 'surface', 4.5],
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ['accent', 'bg', 4.5],
  ['accent', 'surface', 4.5],
  ['success', 'success-bg', 4.5],
  ['success', 'bg', 4.5],
  ['success', 'surface', 4.5],
  ['danger', 'danger-bg', 4.5],
  ['danger', 'bg', 4.5],
  ['danger', 'surface', 4.5],
  ['info', 'info-bg', 4.5],
  ['info', 'bg', 4.5],
  ['info', 'surface', 4.5],
];

let failed = false;
for (const [themeName, tokens] of Object.entries(themes)) {
  for (const [fg, bg, minRatio] of pairs) {
    if (!tokens[fg] || !tokens[bg]) {
      console.error(`[FAIL] ${themeName}: missing token ${fg} or ${bg}`);
      failed = true;
      continue;
    }
    const ratio = contrastRatio(tokens[fg], tokens[bg]);
    const ok = ratio >= minRatio;
    const status = ok ? 'PASS' : 'FAIL';
    console.log(`[${status}] ${themeName}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1 (min ${minRatio}:1)`);
    if (!ok) failed = true;
  }
}

if (failed) {
  process.exit(1);
}
console.log('All semantic token contrast checks passed.');
