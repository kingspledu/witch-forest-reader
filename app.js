let SCENES = [];
let VOCAB = [];
let VOCAB_MAP = new Map();
let AVAILABLE = new Set();
let BOOKMARKS = new Set();
let current = 0;
let mode = 'landscape';
let fontPt = 30;
let lineHeight = 1.55;
let wcScale = 1.0;
let ttsRate = 0.95;
let autoReading = false;
let autoAdvance = true;
let zoom = 1;
let panX = 0;
let panY = 0;

const $ = id => document.getElementById(id);
const STORAGE_KEY = 'witch_forest_reader_prefs_v2';

function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (p.theme) document.documentElement.dataset.theme = p.theme;
    if (p.fontPt) fontPt = Math.min(70, Math.max(16, p.fontPt));
    if (p.lineHeight) lineHeight = Math.min(2.2, Math.max(1.2, p.lineHeight));
    if (p.wcScale) wcScale = Math.min(8, Math.max(0.8, p.wcScale));
    if (p.ttsRate) ttsRate = Math.min(1.6, Math.max(0.6, p.ttsRate));
    if (typeof p.autoAdvance === 'boolean') autoAdvance = p.autoAdvance;
    if (Array.isArray(p.bookmarks)) BOOKMARKS = new Set(p.bookmarks);
    if (typeof p.lastScene === 'number') current = Math.max(0, p.lastScene);
  } catch (e) {}
  applyPrefsUI();
}

function savePrefs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: document.documentElement.dataset.theme,
      fontPt, lineHeight, wcScale, ttsRate, autoAdvance,
      bookmarks: [...BOOKMARKS],
      lastScene: current
    }));
  } catch (e) {}
}

function applyPrefsUI() {
  document.documentElement.style.setProperty('--font-pt', `${fontPt}pt`);
  document.documentElement.style.setProperty('--lh', lineHeight);
  document.documentElement.style.setProperty('--wc-scale', wcScale);
  $('fontVal').textContent = `${fontPt}pt`;
  $('lhVal').textContent = lineHeight.toFixed(2);
  $('wcScaleVal').textContent = `${wcScale.toFixed(1)}×`;
  $('ttsRateVal').textContent = `${ttsRate.toFixed(2)}×`;
  $('autoAdvanceChk').checked = autoAdvance;
  document.querySelectorAll('[data-theme]').forEach(x => {
    x.classList.toggle('active', x.dataset.theme === document.documentElement.dataset.theme);
  });
}

async function init() {
  loadPrefs();
  const [scenesRes, availRes, vocabRes] = await Promise.all([
    fetch('data/scenes.json').then(r => r.json()),
    fetch('data/available_images.json').then(r => r.json()).catch(() => ({ scenes: [] })),
    fetch('data/vocab.json').then(r => r.json()).catch(() => ({ words: [] }))
  ]);
  SCENES = scenesRes.scenes;
  AVAILABLE = new Set(availRes.scenes || []);
  VOCAB = vocabRes.words || [];
  VOCAB_MAP = new Map(VOCAB.map(v => [v.word.toLowerCase(), v]));
  $('vocabCount').textContent = VOCAB.length;
  renderVocab('');

  $('totalIdx').textContent = SCENES.length;
  $('sceneSlider').max = SCENES.length;
  $('imgProgressBadge').textContent = `삽화 ${AVAILABLE.size} / ${SCENES.length}`;

  const hash = location.hash.match(/scene=(\d+)/);
  if (hash) current = Math.max(0, Math.min(SCENES.length - 1, parseInt(hash[1], 10) - 1));
  else if (current >= SCENES.length) current = 0;

  buildTOC();
  buildBookmarks();
  buildScroll();
  render();
  bindEvents();
}

function tokenizeWords(text) {
  return text.split(/(\s+)/).map(part => {
    if (!part.trim()) return part;
    const clean = part.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '');
    if (!clean) return part;
    return `<span class="word-tok" data-word="${clean.replace(/"/g, '&quot;')}">${part}</span>`;
  }).join('');
}

function preloadNext() {
  const next = SCENES[current + 1];
  if (next && AVAILABLE.has(next.scene_id)) {
    const pre = new Image();
    pre.src = `assets/scenes/${next.scene_id}.webp`;
  }
}

function render() {
  const s = SCENES[current];
  const hasImg = AVAILABLE.has(s.scene_id);
  const src = `assets/scenes/${s.scene_id}.webp`;

  $('curIdx').textContent = current + 1;
  $('sceneSlider').value = current + 1;
  history.replaceState(null, '', `#scene=${current + 1}`);
  savePrefs();

  const isBm = BOOKMARKS.has(s.scene_id);
  $('bookmarkBtn').textContent = isBm ? '★' : '☆';
  $('bookmarkBtn').classList.toggle('bookmarked', isBm);

  $('spreadChapter').textContent = s.chapter;
  $('spreadSceneId').textContent = `${s.scene_id} (${current + 1}/${SCENES.length})`;
  $('spreadText').innerHTML = tokenizeWords(s.text);

  const img = $('sceneImg');
  const ph = $('scenePlaceholder');
  resetZoom();
  if (hasImg) {
    img.src = src;
    img.classList.add('loaded');
    ph.classList.add('hidden');
  } else {
    img.classList.remove('loaded');
    img.removeAttribute('src');
    ph.classList.remove('hidden');
    $('phId').textContent = `${s.scene_id} · ${s.chapter}`;
    $('phCam').textContent = s.camera;
  }

  $('pageCard').innerHTML = `
    <div style="text-align:center;margin-bottom:14px;">
      <span class="chapter-tag">${s.chapter}</span>
      <span class="scene-tag" style="margin-left:8px;">${s.scene_id}</span>
    </div>
    ${hasImg ? `<img src="${src}" alt="${s.scene_id}" loading="lazy"/>` : `<div class="scene-placeholder" style="margin:0 auto 20px;"><div class="ph-icon">✨</div><div class="ph-id">${s.scene_id}</div><div class="ph-msg">삽화 생성 중</div></div>`}
    <div class="text-body">${tokenizeWords(s.text)}</div>
  `;

  preloadNext();
}

function buildTOC() {
  const body = $('tocBody');
  const chapters = [];
  SCENES.forEach((s, idx) => {
    if (!chapters.length || chapters[chapters.length - 1].name !== s.chapter) {
      chapters.push({ name: s.chapter, start: idx, count: 1, imgs: AVAILABLE.has(s.scene_id) ? 1 : 0 });
    } else {
      const last = chapters[chapters.length - 1];
      last.count++;
      if (AVAILABLE.has(s.scene_id)) last.imgs++;
    }
  });
  body.innerHTML = chapters.map(c => `
    <button class="toc-ch-btn" data-jump="${c.start}">
      ${c.name}
      <small>Scene ${c.start + 1}–${c.start + c.count} · 삽화 ${c.imgs}/${c.count}</small>
    </button>
  `).join('');
  body.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoRead();
      current = parseInt(btn.dataset.jump, 10);
      render();
      $('tocDrawer').classList.remove('open');
    });
  });
}

function buildBookmarks() {
  $('bmCount').textContent = BOOKMARKS.size;
  const body = $('bmBody');
  if (BOOKMARKS.size === 0) {
    body.innerHTML = `<p class="muted-msg">저장된 북마크가 없습니다.<br/>상단 ☆ 버튼으로 장면을 저장하세요.</p>`;
    return;
  }
  const items = SCENES.map((s, idx) => ({ s, idx })).filter(x => BOOKMARKS.has(x.s.scene_id));
  body.innerHTML = items.map(({ s, idx }) => `
    <button class="toc-ch-btn" data-jump="${idx}">
      ★ ${s.scene_id} · Scene ${idx + 1}
      <small>${s.text}</small>
    </button>
  `).join('');
  body.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoRead();
      current = parseInt(btn.dataset.jump, 10);
      setMode('landscape');
      render();
      $('tocDrawer').classList.remove('open');
    });
  });
}

function buildScroll() {
  const wrap = $('scrollWrap');
  let curCh = null;
  const parts = [];
  SCENES.forEach((s, idx) => {
    if (s.chapter !== curCh) {
      curCh = s.chapter;
      parts.push(`<h2 class="scroll-chapter">${curCh}</h2>`);
    }
    const thumb = AVAILABLE.has(s.scene_id)
      ? `<img src="assets/scenes/${s.scene_id}.webp" alt="${s.scene_id}" loading="lazy"/>`
      : `<div class="scroll-thumb-ph">${s.scene_id}</div>`;
    parts.push(`
      <article class="scroll-item" data-idx="${idx}">
        ${thumb}
        <div>
          <div class="scroll-sid">${s.scene_id}</div>
          <div class="scroll-text">${s.text}</div>
        </div>
      </article>
    `);
  });
  wrap.innerHTML = parts.join('');
  wrap.querySelectorAll('[data-idx]').forEach(el => {
    el.addEventListener('click', () => {
      stopAutoRead();
      current = parseInt(el.dataset.idx, 10);
      setMode('landscape');
      render();
    });
  });
}

function setMode(m) {
  mode = m;
  document.querySelectorAll('.mode-btn[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
  $('landscapeView').classList.toggle('active', m === 'landscape');
  $('pageView').classList.toggle('active', m === 'page');
  $('scrollView').classList.toggle('active', m === 'scroll');
}

function go(delta) {
  const next = Math.max(0, Math.min(SCENES.length - 1, current + delta));
  if (next !== current) { current = next; render(); }
}

function applyZoom() {
  $('zoomStage').style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  $('zoomLabel').textContent = `${zoom.toFixed(1)}×`;
}
function resetZoom() { zoom = 1; panX = 0; panY = 0; applyZoom(); }

// TTS READ-ALOUD
function speakSentence(text, onEnd) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = ttsRate;
  u.onend = () => { if (onEnd) onEnd(); };
  speechSynthesis.speak(u);
}

function startAutoRead() {
  autoReading = true;
  $('audioBtn').classList.add('playing');
  $('audioBtn').textContent = '⏸ 정지';
  const readCurrent = () => {
    if (!autoReading) return;
    speakSentence(SCENES[current].text, () => {
      if (!autoReading) return;
      if (autoAdvance && current < SCENES.length - 1) {
        current++;
        render();
        setTimeout(readCurrent, 420);
      } else {
        stopAutoRead();
      }
    });
  };
  readCurrent();
}

function stopAutoRead() {
  autoReading = false;
  $('audioBtn').classList.remove('playing');
  $('audioBtn').textContent = '🔊 낭독';
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// WORD POPUP + INSTANT VOCAB LOOKUP (KO + EN)
async function showWord(word) {
  const lower = word.toLowerCase();
  const baseMatch = VOCAB_MAP.get(lower)
    || VOCAB_MAP.get(lower.replace(/(ed|ing|es|s)$/, ''))
    || VOCAB_MAP.get(lower.replace(/ied$/, 'y'));

  $('wpWord').textContent = word;
  $('wpKo').textContent = baseMatch ? `${baseMatch.ko} (${baseMatch.pos})` : '';
  $('wpPhonetic').textContent = '';
  $('wpDef').textContent = baseMatch ? baseMatch.en : '뜻을 불러오는 중...';
  $('wpDict').href = `https://en.dict.naver.com/#/search?query=${encodeURIComponent(word)}`;
  $('wordPopup').classList.add('open');

  if (baseMatch) return;

  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`);
    if (!res.ok) throw new Error('not found');
    const data = await res.json();
    const entry = data[0];
    $('wpPhonetic').textContent = entry.phonetic || (entry.phonetics?.find(p => p.text)?.text || '');
    const m = entry.meanings?.[0];
    const def = m?.definitions?.[0]?.definition || '';
    $('wpDef').textContent = def ? `(${m.partOfSpeech}) ${def}` : '네이버 사전에서 자세한 뜻을 확인하세요.';
  } catch (e) {
    $('wpDef').textContent = '네이버 사전에서 뜻을 확인하세요.';
  }
}

function renderVocab(q) {
  const box = $('vocabList');
  const query = q.trim().toLowerCase();
  const list = query
    ? VOCAB.filter(v => v.word.toLowerCase().includes(query) || v.ko.toLowerCase().includes(query) || v.en.toLowerCase().includes(query))
    : VOCAB;
  if (list.length === 0) {
    box.innerHTML = `<p class="muted-msg">"${q}" 단어가 없습니다.</p>`;
    return;
  }
  box.innerHTML = list.map(v => {
    const idx = SCENES.findIndex(s => s.scene_id === v.scene);
    return `
      <div class="vocab-item">
        <div class="vocab-head">
          <div><span class="vocab-word">${v.word}</span><span class="vocab-pos">${v.pos}</span></div>
          <div class="vocab-actions">
            <button class="vocab-mini-btn" data-speak="${v.word}">🔊 발음</button>
            ${idx >= 0 ? `<button class="vocab-mini-btn" data-vjump="${idx}">${v.scene} 보기 ↗</button>` : ''}
          </div>
        </div>
        <div class="vocab-ko">${v.ko}</div>
        <div class="vocab-en">${v.en}</div>
      </div>
    `;
  }).join('');
  box.querySelectorAll('[data-speak]').forEach(b => b.addEventListener('click', () => speakSentence(b.dataset.speak)));
  box.querySelectorAll('[data-vjump]').forEach(b => b.addEventListener('click', () => {
    stopAutoRead();
    current = parseInt(b.dataset.vjump, 10);
    setMode('landscape');
    render();
    $('vocabModal').classList.remove('open');
  }));
}

// SEARCH
function runSearch(q) {
  const box = $('searchResults');
  const query = q.trim().toLowerCase();
  if (!query) {
    box.innerHTML = `<p class="muted-msg">검색어를 입력하면 500장면 전체에서 찾습니다.</p>`;
    return;
  }
  const hits = SCENES.map((s, idx) => ({ s, idx })).filter(x =>
    x.s.text.toLowerCase().includes(query) || x.s.scene_id.toLowerCase().includes(query)
  );
  if (hits.length === 0) {
    box.innerHTML = `<p class="muted-msg">"${q}" 검색 결과가 없습니다.</p>`;
    return;
  }
  const esc = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${esc})`, 'ig');
  box.innerHTML = hits.slice(0, 80).map(({ s, idx }) => `
    <button class="sr-item" data-jump="${idx}">
      <div class="sr-meta">${s.scene_id} · Scene ${idx + 1} · ${s.chapter}</div>
      <div>${s.text.replace(re, '<mark>$1</mark>')}</div>
    </button>
  `).join('');
  box.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoRead();
      current = parseInt(btn.dataset.jump, 10);
      setMode('landscape');
      render();
      $('searchModal').classList.remove('open');
    });
  });
}

function bindEvents() {
  $('prevBtn').addEventListener('click', () => { stopAutoRead(); go(-1); });
  $('nextBtn').addEventListener('click', () => { stopAutoRead(); go(1); });
  $('sceneSlider').addEventListener('input', e => { stopAutoRead(); current = parseInt(e.target.value, 10) - 1; render(); });

  document.querySelectorAll('.mode-btn[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  // TOC & Bookmarks tabs
  $('tocBtn').addEventListener('click', () => $('tocDrawer').classList.toggle('open'));
  $('closeToc').addEventListener('click', () => $('tocDrawer').classList.remove('open'));
  $('tabChapters').addEventListener('click', () => {
    $('tabChapters').classList.add('active'); $('tabBookmarks').classList.remove('active');
    $('tocBody').style.display = 'block'; $('bmBody').style.display = 'none';
  });
  $('tabBookmarks').addEventListener('click', () => {
    $('tabBookmarks').classList.add('active'); $('tabChapters').classList.remove('active');
    $('tocBody').style.display = 'none'; $('bmBody').style.display = 'block';
    buildBookmarks();
  });
  $('bookmarkBtn').addEventListener('click', () => {
    const sid = SCENES[current].scene_id;
    if (BOOKMARKS.has(sid)) BOOKMARKS.delete(sid); else BOOKMARKS.add(sid);
    savePrefs();
    buildBookmarks();
    render();
  });

  // Search
  $('searchBtn').addEventListener('click', () => {
    $('searchModal').classList.add('open');
    setTimeout(() => $('searchInput').focus(), 50);
  });
  $('closeSearch').addEventListener('click', () => $('searchModal').classList.remove('open'));
  $('searchModal').addEventListener('click', e => { if (e.target === $('searchModal')) $('searchModal').classList.remove('open'); });
  $('searchInput').addEventListener('input', e => runSearch(e.target.value));

  // Audio & Vocab & Quick Font Size
  $('audioBtn').addEventListener('click', () => autoReading ? stopAutoRead() : startAutoRead());
  $('inlineAudioBtn').addEventListener('click', () => { stopAutoRead(); speakSentence(SCENES[current].text); });
  $('vocabBtn').addEventListener('click', () => {
    $('vocabModal').classList.add('open');
    setTimeout(() => $('vocabSearchInput').focus(), 50);
  });
  $('closeVocab').addEventListener('click', () => $('vocabModal').classList.remove('open'));
  $('vocabModal').addEventListener('click', e => { if (e.target === $('vocabModal')) $('vocabModal').classList.remove('open'); });
  $('vocabSearchInput').addEventListener('input', e => renderVocab(e.target.value));
  $('quickFontPlus').addEventListener('click', () => { fontPt = Math.min(70, fontPt + 4); applyPrefsUI(); savePrefs(); });
  $('quickFontMinus').addEventListener('click', () => { fontPt = Math.max(16, fontPt - 4); applyPrefsUI(); savePrefs(); });

  // Settings
  $('settingsBtn').addEventListener('click', () => $('settingsPanel').classList.toggle('open'));
  document.querySelectorAll('[data-theme]').forEach(b => {
    b.addEventListener('click', () => {
      document.documentElement.dataset.theme = b.dataset.theme;
      applyPrefsUI(); savePrefs();
    });
  });
  $('fontPlus').addEventListener('click', () => { fontPt = Math.min(70, fontPt + 4); applyPrefsUI(); savePrefs(); });
  $('fontMinus').addEventListener('click', () => { fontPt = Math.max(16, fontPt - 4); applyPrefsUI(); savePrefs(); });
  $('lhPlus').addEventListener('click', () => { lineHeight = Math.min(2.2, +(lineHeight + 0.1).toFixed(2)); applyPrefsUI(); savePrefs(); });
  $('lhMinus').addEventListener('click', () => { lineHeight = Math.max(1.2, +(lineHeight - 0.1).toFixed(2)); applyPrefsUI(); savePrefs(); });
  $('wcPlus').addEventListener('click', () => { wcScale = Math.min(8.0, +(wcScale + 0.25).toFixed(2)); applyPrefsUI(); savePrefs(); });
  $('wcMinus').addEventListener('click', () => { wcScale = Math.max(0.8, +(wcScale - 0.25).toFixed(2)); applyPrefsUI(); savePrefs(); });
  $('ratePlus').addEventListener('click', () => { ttsRate = Math.min(1.6, +(ttsRate + 0.1).toFixed(2)); applyPrefsUI(); savePrefs(); });
  $('rateMinus').addEventListener('click', () => { ttsRate = Math.max(0.6, +(ttsRate - 0.1).toFixed(2)); applyPrefsUI(); savePrefs(); });
  $('autoAdvanceChk').addEventListener('change', e => { autoAdvance = e.target.checked; savePrefs(); });

  // Fullscreen
  $('fsBtn').addEventListener('click', () => {
    setMode('landscape');
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    const isFs = !!document.fullscreenElement;
    document.body.classList.toggle('is-fullscreen', isFs);
    if (!isFs) document.body.classList.remove('menu-open');
  });
  $('floatingMenuBtn').addEventListener('click', () => document.body.classList.toggle('menu-open'));

  // Keyboard
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); stopAutoRead(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stopAutoRead(); go(-1); }
    else if (e.key === 'Escape') {
      $('tocDrawer').classList.remove('open');
      $('settingsPanel').classList.remove('open');
      $('searchModal').classList.remove('open');
      $('vocabModal').classList.remove('open');
      $('wordPopup').classList.remove('open');
    }
  });

  // Word popup
  document.addEventListener('click', e => {
    const tok = e.target.closest('.word-tok');
    if (tok) showWord(tok.dataset.word);
  });
  $('closeWp').addEventListener('click', () => $('wordPopup').classList.remove('open'));
  $('wpSpeak').addEventListener('click', () => speakSentence($('wpWord').textContent));

  // Zoom, Double-tap, Drag Pan & Two-Finger Pinch Zoom
  $('zoomIn').addEventListener('click', () => { zoom = Math.min(4, +(zoom + 0.4).toFixed(1)); applyZoom(); });
  $('zoomOut').addEventListener('click', () => { zoom = Math.max(1, +(zoom - 0.4).toFixed(1)); if (zoom === 1) { panX = 0; panY = 0; } applyZoom(); });
  $('zoomReset').addEventListener('click', resetZoom);

  const left = $('spreadLeft');
  left.addEventListener('wheel', e => {
    e.preventDefault();
    zoom = Math.max(1, Math.min(4, +(zoom + (e.deltaY < 0 ? 0.25 : -0.25)).toFixed(2)));
    if (zoom === 1) { panX = 0; panY = 0; }
    applyZoom();
  }, { passive: false });
  left.addEventListener('dblclick', () => {
    if (zoom > 1) resetZoom();
    else { zoom = 2; applyZoom(); }
  });

  const pointers = new Map();
  let dragging = false, sx = 0, sy = 0, pinchStartDist = 0, pinchStartZoom = 1;
  left.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y);
      pinchStartZoom = zoom;
      dragging = false;
    } else if (zoom > 1) {
      dragging = true; sx = e.clientX - panX; sy = e.clientY - panY;
    }
  });
  window.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && pinchStartDist > 0) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoom = Math.max(1, Math.min(4, +(pinchStartZoom * (d / pinchStartDist)).toFixed(2)));
      if (zoom === 1) { panX = 0; panY = 0; }
      applyZoom();
    } else if (dragging) {
      panX = e.clientX - sx; panY = e.clientY - sy; applyZoom();
    }
  });
  const endPtr = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinchStartDist = 0; if (pointers.size === 0) dragging = false; };
  window.addEventListener('pointerup', endPtr);
  window.addEventListener('pointercancel', endPtr);

  // Touch swipe left/right on text pane
  const right = $('spreadRight');
  let touchStartX = 0, touchStartY = 0;
  right.addEventListener('touchstart', e => {
    if (e.touches.length === 1) { touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; }
  }, { passive: true });
  right.addEventListener('touchend', e => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      stopAutoRead();
      go(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}

init();
