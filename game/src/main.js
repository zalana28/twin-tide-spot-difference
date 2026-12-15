// Twin Tide — spot the difference. Two procedural harbour panels, identical except
// for a listed set of differences. Click either panel to mark one.
import { LEVELS, W, H } from './levels.js';
import { drawScene } from './scene.js';
import { attachInput } from './input.js';
import { updateHud, setMessage, showOverlay } from './hud.js';
import { sfx, setSound, soundOn } from './audio.js';

const panels = [document.getElementById('panelL'), document.getElementById('panelR')];
const ctxs = panels.map((p) => p.getContext('2d'));
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  levelIdx: 0, level: LEVELS[0], found: new Set(), mistakes: 0,
  hintsLeft: 3, hintsUsed: 0, elapsed: 0, score: 0, complete: false,
  wrongMarks: [], hintMark: null, cursor: { x: 300, y: 250, panel: 0, visible: false },
  startedAt: performance.now(), frozen: false,
};

function loadLevel(idx, keepScore = false) {
  state.levelIdx = idx;
  state.level = LEVELS[idx];
  state.found = new Set();
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.elapsed = 0;
  state.complete = false;
  state.wrongMarks = [];
  state.hintMark = null;
  if (!keepScore) state.score = 0;
  state.startedAt = performance.now();
  setMessage(`Find ${state.level.diffs.length} differences — click either harbour.`);
  showOverlay(state);
  updateHud(state);
}

function recomputeScore() {
  state.score = Math.max(0,
    state.found.size * 100 - state.mistakes * 25 - state.hintsUsed * 30 +
    (state.complete ? Math.max(0, 300 - Math.floor(state.elapsed)) : 0));
}

function mark(x, y, panel) {
  if (state.complete) return;
  state.cursor = { x, y, panel, visible: state.cursor.visible };
  const hit = state.level.diffs.find((d) =>
    !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 27));
  if (hit) {
    state.found.add(hit.id);
    sfx.found();
    const remain = state.level.diffs.length - state.found.size;
    setMessage(remain ? `✓ Found: ${hit.label}. ${remain} to go.` : `✓ Found: ${hit.label}.`, 'good');
    if (remain === 0) {
      state.complete = true;
      recomputeScore();
      sfx.win();
      showOverlay(state);
    }
  } else if (state.level.diffs.some((d) => state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 27))) {
    setMessage('Already marked — keep hunting.');
  } else {
    state.mistakes += 1;
    state.wrongMarks.push({ x, y, panel, t: performance.now() });
    sfx.wrong();
    setMessage('✕ No difference there.', 'bad');
    const wrap = panels[panel].parentElement;
    wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');
  }
  recomputeScore();
  updateHud(state);
}

function hint() {
  if (state.complete || state.hintsLeft <= 0) return;
  const left = state.level.diffs.filter((d) => !state.found.has(d.id));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.hintMark = { x: pick.x, y: pick.y, t: performance.now() };
  sfx.hint();
  setMessage('💡 Watch the pulsing rings…');
  recomputeScore();
  updateHud(state);
}

// --- overlay drawing (markers, wrong X, hint pulse, keyboard cursor) ---
function drawOverlays(c, panel, now) {
  for (const d of state.level.diffs) {
    if (!state.found.has(d.id)) continue;
    const r = Math.max(20, d.r * 0.78);
    c.strokeStyle = '#37e08b'; c.lineWidth = 4;
    c.beginPath(); c.arc(d.x, d.y, r, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(d.x, d.y, r + 3.5, 0, Math.PI * 2); c.stroke();
    // check badge
    c.fillStyle = '#37e08b';
    c.beginPath(); c.arc(d.x + r * 0.72, d.y - r * 0.72, 10, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#07301c'; c.lineWidth = 2.6; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(d.x + r * 0.72 - 4.5, d.y - r * 0.72);
    c.lineTo(d.x + r * 0.72 - 1, d.y - r * 0.72 + 3.5);
    c.lineTo(d.x + r * 0.72 + 5, d.y - r * 0.72 - 4);
    c.stroke();
  }
  state.wrongMarks = state.wrongMarks.filter((m) => now - m.t < 900);
  for (const m of state.wrongMarks) {
    if (m.panel !== panel) continue;
    c.globalAlpha = 1 - (now - m.t) / 900;
    c.strokeStyle = '#ff4757'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(m.x - 13, m.y - 13); c.lineTo(m.x + 13, m.y + 13);
    c.moveTo(m.x + 13, m.y - 13); c.lineTo(m.x - 13, m.y + 13);
    c.stroke();
    c.globalAlpha = 1;
  }
  if (state.hintMark && now - state.hintMark.t < 1800) {
    const p = (now - state.hintMark.t) / 1800;
    const r = 26 + Math.sin(p * Math.PI * 6) * 9;
    c.strokeStyle = '#ffd166'; c.lineWidth = 4.5;
    c.setLineDash([9, 7]);
    c.beginPath(); c.arc(state.hintMark.x, state.hintMark.y, r, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
  }
  if (state.cursor.visible && state.cursor.panel === panel) {
    const { x, y } = state.cursor;
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.stroke();
    c.beginPath();
    c.moveTo(x - 24, y); c.lineTo(x - 8, y); c.moveTo(x + 8, y); c.lineTo(x + 24, y);
    c.moveTo(x, y - 24); c.lineTo(x, y - 8); c.moveTo(x, y + 8); c.lineTo(x, y + 24);
    c.stroke();
  }
}

function frame(now) {
  if (!state.frozen && !state.complete) {
    state.elapsed = (now - state.startedAt) / 1000;
    if (Math.floor(state.elapsed) !== frame.lastSec) {
      frame.lastSec = Math.floor(state.elapsed);
      updateHud(state);
    }
  }
  panels.forEach((_, i) => {
    drawScene(ctxs[i], state.level, i);
    drawOverlays(ctxs[i], i, now);
  });
  requestAnimationFrame(frame);
}

attachInput(panels, {
  mark,
  hint,
  restart: () => { sfx.click(); loadLevel(state.levelIdx); },
  level: (i) => { sfx.click(); loadLevel(i); },
  cursorPanel: () => { state.cursor.panel = 1 - state.cursor.panel; state.cursor.visible = true; },
  cursorMove: (dx, dy) => {
    state.cursor.visible = true;
    state.cursor.x = Math.min(W - 8, Math.max(8, state.cursor.x + dx));
    state.cursor.y = Math.min(H - 8, Math.max(8, state.cursor.y + dy));
  },
  cursorMark: () => mark(state.cursor.x, state.cursor.y, state.cursor.panel),
});

document.getElementById('hintBtn').addEventListener('click', hint);
document.getElementById('restartBtn').addEventListener('click', () => loadLevel(state.levelIdx));
document.querySelectorAll('.lvl-btn').forEach((b, i) =>
  b.addEventListener('click', () => loadLevel(i)));
document.getElementById('nextBtn').addEventListener('click', () =>
  loadLevel((state.levelIdx + 1) % LEVELS.length, true));
document.getElementById('soundBtn').addEventListener('click', (e) => {
  setSound(!soundOn());
  e.currentTarget.textContent = soundOn() ? '🔊 Sound' : '🔇 Muted';
});

// --- screenshot states: ?shot=cover|level2|level3|complete (frozen timer) ---
function applyShot() {
  if (!shot) return;
  state.frozen = true;
  const preFind = (n) => state.level.diffs.slice(0, n).forEach((d) => state.found.add(d.id));
  if (shot === 'cover') {
    loadLevel(0); state.frozen = true; preFind(4);
    state.mistakes = 1; state.hintsLeft = 2; state.hintsUsed = 1; state.elapsed = 47;
    setMessage('✓ Found: a lit window went dark. 6 to go.', 'good');
  } else if (shot === 'level2') {
    loadLevel(1); state.frozen = true; preFind(3);
    state.mistakes = 2; state.elapsed = 63;
    setMessage('✓ Found: the buoy changed colour. 6 to go.', 'good');
  } else if (shot === 'level3') {
    loadLevel(2); state.frozen = true; preFind(5);
    state.mistakes = 1; state.hintsLeft = 1; state.hintsUsed = 2; state.elapsed = 88;
    setMessage('✓ Found: the boat lamp changed colour. 5 to go.', 'good');
  } else if (shot === 'complete') {
    loadLevel(0); state.frozen = true; preFind(state.level.diffs.length);
    state.mistakes = 2; state.elapsed = 74; state.complete = true;
    recomputeScore(); showOverlay(state);
    setMessage('✓ Found: an extra crate appeared.', 'good');
  }
  recomputeScore();
  if (shot === 'complete') showOverlay(state);
  updateHud(state);
}

loadLevel(Math.min(2, Math.max(0, Number(params.get('level') || 1) - 1)));
applyShot();
requestAnimationFrame(frame);
window.__game = { state, mark, hint, loadLevel };
window.__ready = true;
