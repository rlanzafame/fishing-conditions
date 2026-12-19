// Prints the changelog section of a version: the text of its GitHub release.
//   node scripts/release-notes.mjs [version]   (default: the version in package.json)
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
export const version = () => JSON.parse(read('package.json')).version;

/** The section for a version without its heading, or null when there is none. */
export function notes(v, text = read('CHANGELOG.md')) {
  const part = text.split(/^## /m).find((s) => s.startsWith(`[${v}]`));
  return part ? part.slice(part.indexOf('\n') + 1).replace(/^\[[^\]]+\]: .*$/gm, '').trim() || null : null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.argv[2] || version(), n = notes(v);
  if (!n) { console.error(`CHANGELOG.md has no text for ${v}`); process.exit(1); }
  console.log(n);
}
