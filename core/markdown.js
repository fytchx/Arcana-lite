// ============================================================
// Tiny Markdown renderer for guides and info pages.
// Understands Arcana's guide syntax so archived guides drop straight in:
//   ## Heading / ### Subheading     - bullets / 1. steps
//   **bold** *italic* `code`        [words](url)
//   > note   (> **Warning:** ... renders as a warning note)
//   | table | rows |  (a line "Table: caption" right above names it)
//   [[page-id]] or [[page-id|words]] or [[tool:id|words]]  → links to registry pages
// ============================================================
import { h } from './ui.js';

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slug = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function inline(text, linkFor) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, words) => {
    const label = words || target.replace(/^(tool|guide|info|list):/, '').replace(/-/g, ' ');
    const href = linkFor?.(target.trim());
    return href ? `<a href="${href}">${label}</a>` : `<span>${label}</span>`;
  });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, w, u) => {
    if (/^#\//.test(u)) { const href = linkFor?.(u.split(/[/?=]/).filter(Boolean).pop()); return href ? `<a href="${href}">${w}</a>` : w; } // old Arcana routes
    return /^(https?:|\.|\/|#)/.test(u) ? `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${w}</a>` : w;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s;
}

export function renderMarkdown(src, { linkFor } = {}) {
  const lines = src.replace(/\r/g, '').replace(/^---\n[\s\S]*?\n---\n/, '').split('\n');
  const out = []; const headings = [];
  let i = 0;
  const para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '), linkFor)}</p>`); para.length = 0; } };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { flush(); i++; continue; }
    let m;
    if ((m = line.match(/^(#{1,3})\s+(.*)/))) {
      flush();
      const level = Math.max(2, m[1].length); const text = m[2].trim(); const id = slug(text);
      if (m[1].length === 1) { out.push(`<h2 id="${id}">${inline(text, linkFor)}</h2>`); }
      else out.push(`<h${level} id="${id}">${inline(text, linkFor)}</h${level}>`);
      if (level === 2) headings.push({ id, text: text.replace(/\*\*/g, '') });
      i++; continue;
    }
    if (/^>\s?/.test(line)) {
      flush(); const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      const body = buf.join(' ');
      const kind = /^\*\*(warning|caution|important)/i.test(body) ? ' warn' : '';
      out.push(`<div class="a-note${kind}">${inline(body, linkFor)}</div>`); continue;
    }
    if (/^Table:\s/.test(line) || /^\|/.test(line)) {
      flush(); let caption = '';
      if (/^Table:\s/.test(line)) { caption = line.replace(/^Table:\s*/, ''); i++; }
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const body = rows.filter(r => !/^\|\s*:?-{2,}/.test(r));
      if (!body.length) continue;
      const [headRow, ...rest] = body;
      out.push(`<div class="a-table-wrap"><table class="a-table">${caption ? `<caption>${inline(caption, linkFor)}</caption>` : ''}<thead><tr>${cells(headRow).map(c => `<th>${inline(c, linkFor)}</th>`).join('')}</tr></thead><tbody>${rest.map(r => `<tr>${cells(r).map(c => `<td>${inline(c, linkFor)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      flush(); const ordered = /^\s*\d/.test(line); const items = [];
      const re = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/;
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ''));
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(t => `<li>${inline(t, linkFor)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    para.push(line.trim()); i++;
  }
  flush();
  return { node: h('article', { class: 'a-prose', html: out.join('\n') }), headings };
}
