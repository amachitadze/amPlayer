/**
 * ენების შემოწმება: node scripts/i18n-check.mjs
 * აჩვენებს თითოეულ ენაში გამოტოვებულ და ზედმეტ ფრაზებს (ka.ts არის სტანდარტი).
 * ასევე ამოწმებს, რომ {placeholder}-ები თარგმანში ორიგინალს ემთხვევა.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import path from 'node:path';
import os from 'node:os';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'locales', 'lang');
const codes = readdirSync(dir).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).map((f) => f.slice(0, -3));

async function load(code) {
  const out = path.join(os.tmpdir(), `i18n-${code}-${Date.now()}.mjs`);
  await build({ entryPoints: [path.join(dir, code + '.ts')], outfile: out, bundle: false, format: 'esm', logLevel: 'silent' });
  return (await import(pathToFileURL(out).href)).default;
}
const flat = (o, p = '', r = {}) => {
  for (const [k, v] of Object.entries(o)) typeof v === 'object' ? flat(v, p + k + '.', r) : (r[p + k] = v);
  return r;
};
const ph = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

const base = flat(await load('ka'));
let problems = 0;
for (const code of codes.filter((c) => c !== 'ka')) {
  const cur = flat(await load(code));
  const missing = Object.keys(base).filter((k) => !(k in cur) || cur[k] === '');
  const extra = Object.keys(cur).filter((k) => !(k in base));
  const badPh = Object.keys(cur).filter((k) => k in base && ph(cur[k]) !== ph(base[k]));
  const pct = Math.round(((Object.keys(base).length - missing.length) / Object.keys(base).length) * 100);
  console.log(`\n[${code}] ${pct}% (${Object.keys(base).length - missing.length}/${Object.keys(base).length})`);
  if (missing.length) console.log('  გამოტოვებული:', missing.slice(0, 25).join(', '), missing.length > 25 ? `… +${missing.length - 25}` : '');
  if (extra.length) console.log('  ზედმეტი:', extra.join(', '));
  if (badPh.length) console.log('  placeholder-ის შეუსაბამობა:', badPh.join(', '));
  problems += extra.length + badPh.length;
}
process.exit(problems ? 1 : 0);
