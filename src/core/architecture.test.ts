import { expect, test } from 'bun:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const SRC = join(import.meta.dir, '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

const importsOf = (src: string): string[] =>
  [...src.matchAll(/(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)].map(
    (m) => (m[1] ?? m[2])!,
  );

/** Strip comments so documentation can mention forbidden APIs. */
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const isTest = (f: string) => /\.test\.ts$|\/testing\//.test(f);

const rules: { dir: string; forbidImports: RegExp[]; forbidCode?: RegExp[] }[] = [
  {
    dir: 'core',
    forbidImports: [/\/ui\//, /^\.\.\/ui/, /\/save\//, /^\.\.\/save/, /^react/, /^idb-keyval/],
    forbidCode: [/\bDate\.now\b/, /\bnew Date\(/, /\bMath\.random\b/, /\bperformance\.now\b/, /\bwindow\./, /\bdocument\./, /\blocalStorage\b/],
  },
  { dir: 'content', forbidImports: [/\/ui\//, /^\.\.\/ui/, /\/save\//, /^\.\.\/save/, /^react/] },
  { dir: 'save', forbidImports: [/\/ui\//, /^\.\.\/ui/, /^react/] },
];

for (const rule of rules)
  test(`${rule.dir}/ respects layer boundaries`, () => {
    const violations: string[] = [];
    for (const f of files(join(SRC, rule.dir))) {
      if (isTest(f)) continue;
      const src = readFileSync(f, 'utf8');
      for (const imp of importsOf(src))
        if (rule.forbidImports.some((re) => re.test(imp))) violations.push(`${relative(SRC, f)} imports "${imp}"`);
      for (const re of rule.forbidCode ?? [])
        if (re.test(code(src))) violations.push(`${relative(SRC, f)} uses ${re.source}`);
    }
    expect(violations).toEqual([]);
  });
