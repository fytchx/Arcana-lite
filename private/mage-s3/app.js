const ENC_URL = '../../data/mage-s3.enc.json';
const SESSION_KEY = 'arcana_mage_s3_unlocked';
const LOCAL_KEY = 'arcana_mage_s3_unlocked_persist';
const NOTES_KEY = 'arcana_mage_notes_v1';
const AUTHOR_KEY = 'arcana_mage_author';

const CHAPTER_TAGS = [
  'overview',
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

function renderSpec(spec) {
  document.getElementById('spec-title').textContent = spec.title || 'S3 Mage — Private Spec Sheet';
  document.getElementById('spec-updated').textContent = `Last updated: ${spec.updated || 'unknown'}`;

  const toc = document.getElementById('toc-list');
  const container = document.getElementById('spec-sections');
  toc.replaceChildren();
  container.replaceChildren();

  for (const sec of spec.sections || []) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${sec.id}`;
    a.textContent = sec.label;
    li.appendChild(a);
    toc.appendChild(li);

    const card = document.createElement('section');
    card.className = 'spec-section';
    card.id = sec.id;
    card.innerHTML = `<h2><span>${esc(sec.label)}</span><span class="sec-tag">@${esc(sec.id)}</span></h2>${sec.html}`;
    container.appendChild(card);
  }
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

// Notes storage & collaboration (offline-first localStorage)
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
  const hits = text.match(/@(overview|current-meta|alt-metas|tips-secrets|avoid|math-formulas)\b/g) || [];
  return [...new Set(hits.map((h) => h.slice(1)))];
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatNoteHtml(text) {
  return esc(text).replace(
    /@(overview|current-meta|alt-metas|tips-secrets|avoid|math-formulas)\b/g,
    '<a class="tag-link" data-jump="$1">@$1</a>'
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
  document.querySelectorAll('.nb-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.author === activeAuthor);
  });
}

document.querySelectorAll('.nb-pill').forEach((btn) => {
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
    b.className = 'chip' + (activeFilter === tag ? ' active' : '');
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
    empty.className = 'spec-meta';
    empty.textContent = activeFilter === 'all' ? 'No notes yet.' : `No notes tagged @${activeFilter}.`;
    notesList.appendChild(empty);
    return;
  }

  for (const n of [...filtered].sort((a, b) => b.updatedAt - a.updatedAt)) {
    const card = document.createElement('div');
    card.className = 'note-card';
    const stamp = new Date(n.updatedAt).toLocaleString();
    card.innerHTML = `
      <div class="note-meta">
        <span><span class="note-author">${esc(n.author)}</span> · ${esc(stamp)}</span>
        <button type="button" class="note-del" data-del="${esc(n.id)}">del</button>
      </div>
      <div class="note-body">${formatNoteHtml(n.text)}</div>
    `;
    card.querySelectorAll('.tag-link').forEach((a) => {
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        jumpToSection(a.dataset.jump);
      });
    });
    card.querySelector('.note-del').addEventListener('click', () => {
      notes = notes.filter((x) => x.id !== n.id);
      saveNotes();
      renderNotes();
    });
    notesList.appendChild(card);
  }
}

// @ tag autocomplete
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
    opt.className = 'tag-opt';
    opt.textContent = `@${tag}`;
    opt.addEventListener('click', () => {
      const after = noteInput.value.slice(pos);
      const replaced = before.replace(/@([a-z0-9-]*)$/i, `@${tag} `);
      noteInput.value = replaced + after;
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

// Export / Import Notes JSON (deduplicated merge by id + updatedAt)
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

// Register offline Service Worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Auto-restore cached unlocked spec
const cachedJson = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(LOCAL_KEY);
if (cachedJson) {
  try {
    showUnlocked(JSON.parse(cachedJson));
  } catch {
    lockSpec();
  }
}
