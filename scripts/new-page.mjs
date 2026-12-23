#!/usr/bin/env node
// Create a new page from a template and register it.
//   node scripts/new-page.mjs tool  upgrade-costs "Upgrade Costs"  "Gold and materials for every slot"
//   node scripts/new-page.mjs info  rune-words    "Rune Words"
//   node scripts/new-page.mjs guide retaliation-warrior "Retaliation Warrior"
// If the id already exists in registry.js as status 'soon', it's switched to 'live' and given a path.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [kind, id, title, blurb = ''] = process.argv.slice(2);
const FOLDERS = { tool: 'tools', info: 'info', guide: 'guides' };
const CATS = { tool: 'tools', info: 'info', guide: 'guides' };
const ICONS = { tool: 'ui/calculator', info: 'ui/info', guide: 'ui/book' };

if (!FOLDERS[kind] || !/^[a-z0-9][a-z0-9-]*$/.test(id || '') || !title) {
  console.log('Usage: node scripts/new-page.mjs <tool|info|guide> <id-with-dashes> "Title" ["One-line description"]');
  process.exit(1);
}
const rel = `${FOLDERS[kind]}/${id}/`;
const dest = path.join(ROOT, rel);
if (fs.existsSync(dest)) { console.log(`✗ ${rel} already exists.`); process.exit(1); }

fs.cpSync(path.join(ROOT, FOLDERS[kind], '_template'), dest, { recursive: true });
const html = path.join(dest, 'index.html');
fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace(/data-page="[^"]+"/, `data-page="${id}"`));
if (kind === 'tool') {
  const js = path.join(dest, 'tool.js');
  fs.writeFileSync(js, fs.readFileSync(js, 'utf8').replace("store('tool-template')", `store('${id}')`));
}

const regPath = path.join(ROOT, 'registry.js');
let reg = fs.readFileSync(regPath, 'utf8');
const q = s => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const existing = new RegExp(`\\{[^{}]*id:\\s*'${id}'[^{}]*\\}`);
if (existing.test(reg)) {
  reg = reg.replace(existing, block => {
    let b = block.replace(/status:\s*'[^']*'/, "status: 'live'");
    if (!/path:/.test(b)) b = b.replace(/(id:\s*'[^']*',)/, `$1 path: ${q(rel)},`);
    return b;
  });
  console.log(`✓ Existing registry entry '${id}' set live.`);
} else {
  const entry = `  {\n    id: ${q(id)}, category: ${q(CATS[kind])}, status: 'live',\n    title: ${q(title)}, blurb: ${q(blurb)},\n    path: ${q(rel)}, icon: ${q(ICONS[kind])}, updated: ${q(new Date().toISOString().slice(0, 10))},\n  },\n`;
  // Insert at the end of this category's section (just before the next "// ---------- X" header).
  const header = { tool: 'Tools', info: 'Info', guide: 'Guides' }[kind];
  const start = reg.indexOf(`// ---------- ${header} ----------`);
  const next = start < 0 ? -1 : reg.indexOf('// ----------', start + 10);
  if (next > 0) {
    const cut = reg.lastIndexOf('\n', next - 1);
    reg = reg.slice(0, cut).replace(/\s*$/, '\n') + entry + '\n' + reg.slice(cut + 1);
  } else reg = reg.replace(/\n\];\s*$/, `\n${entry}];\n`);
  console.log(`✓ Added '${id}' to registry.js`);
}
fs.writeFileSync(regPath, reg);
console.log(`✓ Created ${rel}\n  Edit ${rel}${kind === 'tool' ? 'tool.js' : 'content.md'} and you're done.`);
