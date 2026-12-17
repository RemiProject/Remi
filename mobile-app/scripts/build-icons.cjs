// Regenerates the glyph tables in src/components/ui/icon.tsx from scripts/signature-glyphs.cjs.
// Existing glyph names are kept (every consumer keeps working); Signature shapes replace or extend them.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '../src/components/ui/icon.tsx');
const src = fs.readFileSync(file, 'utf8');
const { outline, filled } = require('./signature-glyphs.cjs');
const start = src.indexOf('const glyphs = {');
const end = src.indexOf('} satisfies Record<string, Shape[]>;', start);
if (start < 0 || end < 0) throw new Error('glyph table not found');
const current = Function('return ' + src.slice(start + 15, end + 1))();
const merged = { ...current, ...outline };
const lit = shapes => '[' + shapes.map(s => JSON.stringify(s).replace(/"(\w)":/g, '$1:').replace(/"/g, "'")).join(', ') + ']';
const table = obj => Object.entries(obj).map(([k, v]) => '  ' + k + ': ' + lit(v) + ',').join('\n');
const block = 'const glyphs = {\n' + table(merged) + '\n} satisfies Record<string, Shape[]>;';
let next = src.slice(0, start) + block + src.slice(end + '} satisfies Record<string, Shape[]>;'.length);
const fStart = next.indexOf('const filledGlyphs');
const fBlock = 'const filledGlyphs: Partial<Record<IconName, Shape[]>> = {\n' + table(filled) + '\n};';
if (fStart >= 0) next = next.slice(0, fStart) + fBlock + next.slice(next.indexOf('\n};', fStart) + 3);
else next = next.replace('export type IconName = keyof typeof glyphs;', 'export type IconName = keyof typeof glyphs;\n\n/** Solid navigation variants; details marked x are drawn in the surface colour. */\n' + fBlock);
fs.writeFileSync(file, next);
console.log(Object.keys(merged).length + ' glyphs, ' + Object.keys(filled).length + ' filled');
