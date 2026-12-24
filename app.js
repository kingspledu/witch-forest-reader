let SCENES = [];
let AVAILABLE = new Set();
let current = 0; // 0-based index
let mode = 'landscape';
let fontPt = 30;
let lineHeight = 1.55;
let zoom = 1;
let panX = 0;
let panY = 0;

const $ = id => document.getElementById(id);

async function init() {
  const [scenesRes, availRes] = await Promise.all([
    fetch('data/scenes.json').then(r => r.json()),
    fetch('data/available_images.json').then(r => r.json()).catch(() => ({ scenes: [] }))
  ]);
  SCENES = scenesRes.scenes;
  AVAILABLE = new Set(availRes.scenes || []);

  $('totalIdx').textContent = SCENES.length;
  $('sceneSlider').max = SCENES.length;
  $('imgProgressBadge').textContent = `삽화 ${AVAILABLE.size} / ${SCENES.length}`;

  buildTOC();
  buildScroll();

  const hash = location.hash.match(/scene=(\d+)/);
  if (hash) current = Math.max(0, Math.min(SCENES.length - 1, parseInt(hash[1], 10) - 1));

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

function render() {
  const s = SCENES[current];
  const hasImg = AVAILABLE.has(s.scene_id);
  const src = `assets/scenes/${s.scene_id}.webp`;

  $('curIdx').textContent = current + 1;
  $('sceneSlider').value = current + 1;
  history.replaceState(null, '', `#scene=${current + 1}`);

  // Landscape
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

  // Page mode
  $('pageCard').innerHTML = `
    <div style="text-align:center;margin-bottom:14px;">
      <span class="chapter-tag">${s.chapter}</span>
      <span class="scene-tag" style="margin-left:8px;">${s.scene_id}</span>
    </div>
    ${hasImg ? `<img src="${src}" alt="${s.scene_id}" loading="lazy"/>` : `<div class="scene-placeholder" style="margin:0 auto 20px;"><div class="ph-icon">✨</div><div class="ph-id">${s.scene_id}</div><div class="ph-msg">삽화 생성 중</div></div>`}
    <div class="text-body">${tokenizeWords(s.text)}</div>
  `;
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
      current = parseInt(btn.dataset.jump, 10);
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

function showWord(word) {
  $('wpWord').textContent = word;
  $('wpDict').href = `https://en.dict.naver.com/#/search?query=${encodeURIComponent(word)}`;
  $('wordPopup').classList.add('open');
}

function bindEvents() {
  $('prevBtn').addEventListener('click', () => go(-1));
  $('nextBtn').addEventListener('click', () => go(1));
  $('sceneSlider').addEventListener('input', e => { current = parseInt(e.target.value, 10) - 1; render(); });

  document.querySelectorAll('.mode-btn[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  $('tocBtn').addEventListener('click', () => $('tocDrawer').classList.toggle('open'));
  $('closeToc').addEventListener('click', () => $('tocDrawer').classList.remove('open'));
  $('settingsBtn').addEventListener('click', () => $('settingsPanel').classList.toggle('open'));

  document.querySelectorAll('[data-theme]').forEach(b => {
    b.addEventListener('click', () => {
      document.documentElement.dataset.theme = b.dataset.theme;
      document.querySelectorAll('[data-theme]').forEach(x => x.classList.toggle('active', x === b));
    });
  });

  $('fontPlus').addEventListener('click', () => { fontPt = Math.min(70, fontPt + 4); document.documentElement.style.setProperty('--font-pt', `${fontPt}pt`); $('fontVal').textContent = `${fontPt}pt`; });
  $('fontMinus').addEventListener('click', () => { fontPt = Math.max(16, fontPt - 4); document.documentElement.style.setProperty('--font-pt', `${fontPt}pt`); $('fontVal').textContent = `${fontPt}pt`; });
  $('lhPlus').addEventListener('click', () => { lineHeight = Math.min(2.2, +(lineHeight + 0.1).toFixed(2)); document.documentElement.style.setProperty('--lh', lineHeight); $('lhVal').textContent = lineHeight.toFixed(2); });
  $('lhMinus').addEventListener('click', () => { lineHeight = Math.max(1.2, +(lineHeight - 0.1).toFixed(2)); document.documentElement.style.setProperty('--lh', lineHeight); $('lhVal').textContent = lineHeight.toFixed(2); });

  // Fullscreen
  $('fsBtn').addEventListener('click', () => {
    setMode('landscape');
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const isFs = !!document.fullscreenElement;
    document.body.classList.toggle('is-fullscreen', isFs);
    if (!isFs) document.body.classList.remove('menu-open');
  });
  $('floatingMenuBtn').addEventListener('click', () => document.body.classList.toggle('menu-open'));

  // Keyboard navigation
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    else if (e.key === 'Escape') { $('tocDrawer').classList.remove('open'); $('settingsPanel').classList.remove('open'); $('wordPopup').classList.remove('open'); }
  });

  // Word click popup
  document.addEventListener('click', e => {
    const tok = e.target.closest('.word-tok');
    if (tok) showWord(tok.dataset.word);
  });
  $('closeWp').addEventListener('click', () => $('wordPopup').classList.remove('open'));
  $('wpSpeak').addEventListener('click', () => {
    const w = $('wpWord').textContent;
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(w);
      u.lang = 'en-US';
      speechSynthesis.speak(u);
    }
  });

  // Zoom & Drag Pan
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

  let dragging = false, sx = 0, sy = 0;
  left.addEventListener('pointerdown', e => { if (zoom <= 1) return; dragging = true; sx = e.clientX - panX; sy = e.clientY - panY; });
  window.addEventListener('pointermove', e => { if (!dragging) return; panX = e.clientX - sx; panY = e.clientY - sy; applyZoom(); });
  window.addEventListener('pointerup', () => dragging = false);
}

init();
