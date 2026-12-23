#!/usr/bin/env node
// Sanity check before you push: every live/hidden entry has a folder, the folder's
// data-page matches, ids are unique, icons exist. Runs in CI too.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ENTRIES, CATEGORIES } = await import(pathToFileURL(path.join(ROOT, 'registry.js')).href);
const errors = [];
const ids = new Set();
const cats = new Set(CATEGORIES.map(c => c.id));
for (const e of ENTRIES) {
  if (ids.has(e.id)) errors.push(`Duplicate id: ${e.id}`); ids.add(e.id);
  if (!cats.has(e.category)) errors.push(`${e.id}: unknown category '${e.category}'`);
  if (!['live', 'soon', 'hidden'].includes(e.status)) errors.push(`${e.id}: status must be live, soon or hidden`);
  if (e.icon && !fs.existsSync(path.join(ROOT, 'assets/icons', e.icon + '.svg'))) errors.push(`${e.id}: icon not found: assets/icons/${e.icon}.svg`);
  if (e.status === 'soon') continue;
  if (!e.path) { errors.push(`${e.id}: missing path`); continue; }
  const html = path.join(ROOT, e.path, 'index.html');
  if (!fs.existsSync(html)) { errors.push(`${e.id}: ${e.path}index.html not found`); continue; }
  const page = fs.readFileSync(html, 'utf8').match(/data-page="([^"]+)"/)?.[1];
  if (page !== (e.pageId || e.id)) errors.push(`${e.id}: ${e.path}index.html has data-page="${page}"`);
}
if (errors.length) { console.error('✗ ' + errors.join('\n✗ ')); process.exit(1); }
console.log(`✓ ${ENTRIES.length} registry entries OK`);
