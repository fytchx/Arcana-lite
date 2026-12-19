const ENC_URL = '../../data/mage-s3.enc.json';
const SESSION_KEY = 'arcana_mage_s3_unlocked';
const LOCAL_KEY = 'arcana_mage_s3_unlocked_persist';
const NOTES_KEY = 'arcana_mage_notes_v1';
const AUTHOR_KEY = 'arcana_mage_author';

const CHAPTER_TAGS = [
  'overview',
  'skill-trees',
  'current-meta',
  'alt-metas',
  'tips-secrets',
  'avoid',
  'math-formulas',
];

const gateEl = document.getElementById('gate');
const gateForm = document.getElementById('gate-form');
const gatePass = document.getElementById('gate-pass');
const gateRemember = document.getElementById('gate-remember');
const gateErr = document.getElementById('gate-err');
const appEl = document.getElementById('app');

const notesToggle = document.getElementById('notes-toggle');
const notesDrawer = document.getElementById('notes-drawer');
const lockBtn = document.getElementById('lock-btn');
const filterChips = document.getElementById('filter-chips');
const noteForm = document.getElementById('note-form');
const noteInput = document.getElementById('note-input');
const tagMenu = document.getElementById('tag-menu');
const notesList = document.getElementById('notes-list');
const exportBtn = document.getElementById('export-notes');
const importBtn = document.getElementById('import-notes');
const importFile = document.getElementById('import-file');

let activeFilter = 'all';
let activeAuthor = localStorage.getItem(AUTHOR_KEY) === 'Friend' ? 'Friend' : 'Zane';
let notes = loadNotes();
let activeSpec = null;
let activePresetId = '';

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function decryptPayload(encObj, password) {
  const enc = new TextEncoder();
  const salt = b64ToBytes(encObj.salt);
  const iv = b64ToBytes(encObj.iv);
  const ct = b64ToBytes(encObj.ct);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: encObj.iterations || 250000, hash: encObj.hash || 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(plain));
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatSkillLine(skill, rank) {
  const r = rank > 0 ? rank : skill.max;
  const vars = ['a', 'b', 'c'];
  let out = skill.line || '';
  (skill.numbers || []).forEach((n, idx) => {
    const key = vars[idx];
    if (!key) return;
    let val = '';
    if (Array.isArray(n.ranks)) {
      val = n.ranks[Math.max(0, Math.min(n.ranks.length - 1, r - 1))];
    } else if (typeof n.per_rank === 'number') {
      const raw = n.per_rank * r;
      val = typeof n.limit === 'number' ? Math.min(n.limit, raw) : raw;
    }
    out = out.replace(`{${key}}`, String(val));
  });
  return out;
}

function renderSkillTrees(spec) {
  const tabsEl = document.getElementById('preset-tabs');
  const noteEl = document.getElementById('preset-note');
  const gridEl = document.getElementById('trees-grid');
  const presets = spec.presets || [];
  const trees = spec.skillTrees || [];
  if (!presets.length || !trees.length) return;
  if (!activePresetId) activePresetId = presets[0].id;
  const preset = presets.find((p) => p.id === activePresetId) || presets[0];

  tabsEl.replaceChildren();
  for (const p of presets) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'a-btn';
    btn.setAttribute('aria-pressed', String(p.id === preset.id));
    btn.textContent = p.name;
    btn.addEventListener('click', () => {
      activePresetId = p.id;
      renderSkillTrees(spec);
    });
    tabsEl.appendChild(btn);
  }

  noteEl.innerHTML = `<strong>${esc(preset.focus)}</strong> — ${esc(preset.note)}`;

  gridEl.replaceChildren();
  const ranks = preset.ranks || {};
  for (const t of trees) {
    const spent = t.skills.reduce((sum, k) => sum + (ranks[k.id] || 0), 0);
    const col = document.createElement('div');
    col.className = 'm-tree';
    col.innerHTML = `<div class="m-tree-head"><span>${esc(t.name)}</span><span class="a-badge">${spent} pts</span></div>`;
    for (const k of t.skills) {
      const r = ranks[k.id] || 0;
      const card = document.createElement('div');
      card.className = 'm-skill' + (r > 0 ? ' active' : '') + (k.ultimate ? ' ult' : '');
      const tag = k.ultimate ? 'ULT' : `T${k.tier}`;
      card.innerHTML = `
        <div class="m-skill-top">
          <span>${esc(k.name)}</span>
          <span class="m-rank">${tag} &middot; ${r}/${k.max}</span>
        </div>
        <div class="m-skill-desc">${esc(formatSkillLine(k, r))}</div>
      `;
      col.appendChild(card);
    }
    gridEl.appendChild(col);
  }
}

function updateDpsCalc() {
  const g = Math.max(0.1, parseFloat(document.getElementById('c-target').value) || 10) / 100;
  const ad = Math.max(0, parseFloat(document.getElementById('c-ad').value) || 0) / 100;
  const cc = Math.max(0, Math.min(100, parseFloat(document.getElementById('c-cc').value) || 0)) / 100;
  const cd = Math.max(0, parseFloat(document.getElementById('c-cd').value) || 0) / 100;
  const dd = Math.max(0, Math.min(100, parseFloat(document.getElementById('c-dd').value) || 0)) / 100;
  const eh = Math.max(0, Math.min(100, parseFloat(document.getElementById('c-eh').value) || 0)) / 100;
  const ps = Math.max(1, Math.min(99, parseFloat(document.getElementById('c-ps').value) || 26.2)) / 100;
  const pd = Math.max(0, parseFloat(document.getElementById('c-pd').value) || 0) / 100;

  const eqAd = g * (1 + ad) * 100;
  const eqDd = g * (1 + dd) * 100;
  const eqEh = g * (1 + eh) * 100;
  const critMult = 1 + cc * cd;
  const eqCd = cc > 0 ? ((g * critMult) / cc) * 100 : Infinity;
  const eqCc = cd > 0 ? ((g * critMult) / cd) * 100 : Infinity;
  const eqPd = (g / ps) * (1 + pd) * 100;

  const items = [
    ['Additive AD%', `+${eqAd.toFixed(1)}%`],
    ['Crit Damage%', Number.isFinite(eqCd) ? `+${eqCd.toFixed(1)}%` : '—'],
    ['Crit Chance%', Number.isFinite(eqCc) ? `+${eqCc.toFixed(1)}%` : '—'],
    ['Double Dmg%', `+${eqDd.toFixed(1)}%`],
    ['Extra Hit%', `+${eqEh.toFixed(1)}%`],
    ['Pet Damage%', `+${eqPd.toFixed(1)}%`],
  ];

  const out = document.getElementById('calc-out');
  out.replaceChildren();
  for (const [label, val] of items) {
    const el = document.createElement('div');
    el.className = 'm-eq-card';
    el.innerHTML = `<small>${label}</small><strong>${val}</strong>`;
    out.appendChild(el);
  }
}

document.querySelectorAll('#dps-calc input').forEach((inp) => {
  inp.addEventListener('input', updateDpsCalc);
});

function renderSpec(spec) {
  activeSpec = spec;
  document.getElementById('spec-title').textContent = spec.title || 'S3 Mage Playbook';
  document.getElementById('spec-updated').textContent = `Updated ${spec.updated || '2026-12-18'} · Live planner rev a90ce01e37a6`;

  const toc = document.getElementById('toc-list');
  const container = document.getElementById('spec-sections');
  toc.replaceChildren();
  container.replaceChildren();

  const tocItems = [
    { id: 'skill-trees', label: 'Mock Skill Trees (30 Live Skills)' },
    ...(spec.sections || []).map((s) => ({ id: s.id, label: s.label })),
    { id: 'dps-calc', label: 'Same-DPS Calculator' },
  ];
  for (const item of tocItems) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${item.id}`;
    a.textContent = item.label;
    li.appendChild(a);
    toc.appendChild(li);
  }

  renderSkillTrees(spec);

  for (const sec of spec.sections || []) {
    const card = document.createElement('section');
    card.className = 'a-card m-section';
    card.id = sec.id;
    card.innerHTML = `<div class="m-sec-head"><h2>${esc(sec.label)}</h2><span class="m-sec-tag">@${esc(sec.id)}</span></div>${sec.html}`;
    container.appendChild(card);
  }

  updateDpsCalc();
}

function showUnlocked(spec) {
  gateEl.hidden = true;
  appEl.hidden = false;
  renderSpec(spec);
  syncAuthorUI();
  renderFilterChips();
  renderNotes();
}

function lockSpec() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(LOCAL_KEY);
  appEl.hidden = true;
  gateEl.hidden = false;
  gatePass.value = '';
  gateErr.hidden = true;
}

gateForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  gateErr.hidden = true;
  const pwd = gatePass.value;
  if (!pwd) return;

  try {
    const res = await fetch(ENC_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Encrypted payload missing (data/mage-s3.enc.json).');
    const encObj = await res.json();
    const spec = await decryptPayload(encObj, pwd);
    const json = JSON.stringify(spec);
    sessionStorage.setItem(SESSION_KEY, json);
    if (gateRemember.checked) localStorage.setItem(LOCAL_KEY, json);
    else localStorage.removeItem(LOCAL_KEY);
    showUnlocked(spec);
  } catch (err) {
    gateErr.textContent =
      err && err.message && err.message.includes('missing')
        ? err.message
        : 'Invalid password.';
    gateErr.hidden = false;
  }
});

lockBtn.addEventListener('click', lockSpec);

// Notes storage & collab
function loadNotes() {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveNotes() {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  notesToggle.textContent = `Notes (${notes.length})`;
}

function extractTags(text) {
  const hits = text.match(/@(overview|skill-trees|current-meta|alt-metas|tips-secrets|avoid|math-formulas)\b/g) || [];
  return [...new Set(hits.map((h) => h.slice(1)))];
}

function formatNoteHtml(text) {
  return esc(text).replace(
    /@(overview|skill-trees|current-meta|alt-metas|tips-secrets|avoid|math-formulas)\b/g,
    '<a class="m-tag-link" data-jump="$1">@$1</a>'
  );
}

function jumpToSection(id) {
  if (window.innerWidth < 760) notesDrawer.hidden = true;
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  target.classList.remove('flash');
  void target.offsetWidth;
  target.classList.add('flash');
  setTimeout(() => target.classList.remove('flash'), 1200);
}

function syncAuthorUI() {
  document.querySelectorAll('.m-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.author === activeAuthor);
  });
}

document.querySelectorAll('.m-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeAuthor = btn.dataset.author === 'Friend' ? 'Friend' : 'Zane';
    localStorage.setItem(AUTHOR_KEY, activeAuthor);
    syncAuthorUI();
  });
});

notesToggle.addEventListener('click', () => {
  notesDrawer.hidden = !notesDrawer.hidden;
  if (!notesDrawer.hidden) renderNotes();
});

function renderFilterChips() {
  const all = ['all', ...CHAPTER_TAGS];
  filterChips.replaceChildren();
  for (const tag of all) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'm-chip' + (activeFilter === tag ? ' active' : '');
    b.textContent = tag === 'all' ? 'All' : `@${tag}`;
    b.addEventListener('click', () => {
      activeFilter = tag;
      renderFilterChips();
      renderNotes();
    });
    filterChips.appendChild(b);
  }
}

function renderNotes() {
  notesToggle.textContent = `Notes (${notes.length})`;
  const filtered =
    activeFilter === 'all'
      ? notes
      : notes.filter((n) => Array.isArray(n.tags) && n.tags.includes(activeFilter));

  notesList.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'm-muted';
    empty.textContent = activeFilter === 'all' ? 'No notes yet.' : `No notes tagged @${activeFilter}.`;
    notesList.appendChild(empty);
    return;
  }

  for (const n of [...filtered].sort((a, b) => b.updatedAt - a.updatedAt)) {
    const card = document.createElement('div');
    card.className = 'm-note-card';
    const stamp = new Date(n.updatedAt).toLocaleString();
    card.innerHTML = `
      <div class="m-note-meta">
        <span><span class="m-note-author">${esc(n.author)}</span> · ${esc(stamp)}</span>
        <button type="button" class="m-note-del">del</button>
      </div>
      <div class="m-note-body">${formatNoteHtml(n.text)}</div>
    `;
    card.querySelectorAll('.m-tag-link').forEach((a) => {
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        jumpToSection(a.dataset.jump);
      });
    });
    card.querySelector('.m-note-del').addEventListener('click', () => {
      notes = notes.filter((x) => x.id !== n.id);
      saveNotes();
      renderNotes();
    });
    notesList.appendChild(card);
  }
}

noteInput.addEventListener('input', () => {
  const pos = noteInput.selectionStart || noteInput.value.length;
  const before = noteInput.value.slice(0, pos);
  const m = before.match(/@([a-z0-9-]*)$/i);
  if (!m) {
    tagMenu.hidden = true;
    return;
  }
  const q = m[1].toLowerCase();
  const matches = CHAPTER_TAGS.filter((t) => t.startsWith(q));
  if (!matches.length) {
    tagMenu.hidden = true;
    return;
  }
  tagMenu.replaceChildren();
  for (const tag of matches) {
    const opt = document.createElement('button');
    opt.type = 'button';
    opt.className = 'm-tag-opt';
    opt.textContent = `@${tag}`;
    opt.addEventListener('click', () => {
      const after = noteInput.value.slice(pos);
      noteInput.value = before.replace(/@([a-z0-9-]*)$/i, `@${tag} `) + after;
      noteInput.focus();
      tagMenu.hidden = true;
    });
    tagMenu.appendChild(opt);
  }
  tagMenu.hidden = false;
});

noteForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = noteInput.value.trim();
  if (!text) return;
  const now = Date.now();
  notes.unshift({
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    author: activeAuthor,
    text,
    tags: extractTags(text),
    createdAt: now,
    updatedAt: now,
  });
  noteInput.value = '';
  tagMenu.hidden = true;
  saveNotes();
  renderNotes();
});

exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ v: 1, notes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mage-s3-notes-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
});

importBtn.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', async () => {
  const file = importFile.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incoming = Array.isArray(parsed) ? parsed : Array.isArray(parsed.notes) ? parsed.notes : [];
    const byId = new Map(notes.map((n) => [n.id, n]));
    for (const item of incoming) {
      if (!item || !item.id || typeof item.text !== 'string') continue;
      const existing = byId.get(item.id);
      if (!existing || (item.updatedAt || 0) > (existing.updatedAt || 0)) {
        byId.set(item.id, {
          id: String(item.id),
          author: item.author === 'Friend' ? 'Friend' : 'Zane',
          text: item.text,
          tags: Array.isArray(item.tags) ? item.tags : extractTags(item.text),
          createdAt: item.createdAt || item.updatedAt || Date.now(),
          updatedAt: item.updatedAt || item.createdAt || Date.now(),
        });
      }
    }
    notes = [...byId.values()];
    saveNotes();
    renderNotes();
  } catch {
    alert('Invalid notes JSON.');
  }
  importFile.value = '';
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

const cachedJson = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(LOCAL_KEY);
if (cachedJson) {
  try {
    showUnlocked(JSON.parse(cachedJson));
  } catch {
    lockSpec();
  }
}
