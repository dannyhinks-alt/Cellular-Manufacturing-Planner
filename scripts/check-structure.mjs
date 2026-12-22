#!/usr/bin/env node
/**
 * Structure guardrails:
 *  1. Every source file is <= 250 lines.
 *  2. src/engine/ is pure TypeScript: no React, no DOM, no JSX.
 *  3. src/engine/ is self-contained: production code imports nothing outside it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname, dirname, resolve, sep } from 'node:path';

const ROOT = process.cwd();
const MAX_LINES = 250;
const SOURCE_EXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.css']);
const SCAN = ['src', 'scripts'];
const ENGINE = join('src', 'engine');
const FORBIDDEN = [
  { re: /from\s+['"]react(-dom)?(\/[^'"]*)?['"]/, why: 'imports React' },
  { re: /from\s+['"]lucide-react['"]/, why: 'imports UI icons' },
  { re: /\b(document|window|localStorage|navigator|HTMLElement)\b/, why: 'touches the DOM' },
];

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const problems = [];
let count = 0;
for (const top of SCAN) {
  for (const file of walk(join(ROOT, top))) {
    if (!SOURCE_EXT.has(extname(file))) continue;
    count += 1;
    const rel = relative(ROOT, file);
    const text = readFileSync(file, 'utf8');
    const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
    if (lines > MAX_LINES) problems.push(`${rel}: ${lines} lines (max ${MAX_LINES})`);
    if (rel.startsWith(ENGINE)) {
      if (extname(file) === '.tsx') problems.push(`${rel}: engine must not contain JSX`);
      const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      for (const f of FORBIDDEN) if (f.re.test(code)) problems.push(`${rel}: engine ${f.why}`);
      if (!rel.includes('__tests__')) {
        const engineRoot = resolve(ROOT, ENGINE) + sep;
        for (const m of code.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
          const spec = m[1];
          if (!spec.startsWith('.')) {
            problems.push(`${rel}: engine imports package '${spec}' (engine must be dependency-free)`);
            continue;
          }
          const target = resolve(dirname(file), spec);
          if (!(target + sep).startsWith(engineRoot) && !target.startsWith(engineRoot)) problems.push(`${rel}: engine imports from outside src/engine ('${spec}')`);
        }
      }
    }
  }
}

if (problems.length) {
  console.error(`✖ Structure check failed (${problems.length}):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`✔ Structure check passed — ${count} files, all <= ${MAX_LINES} lines, engine is pure, self-contained TypeScript.`);
