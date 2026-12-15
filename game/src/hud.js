// HUD updates: counter, timer, pips, overlay. Pure DOM, driven by main.js state.
const $ = (id) => document.getElementById(id);
export const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export function updateHud(state) {
  const total = state.level.diffs.length;
  const found = state.found.size;
  $('counter').textContent = `${found} of ${total} found · ${total - found} remain`;
  $('timer').textContent = fmtTime(state.elapsed);
  $('mistakes').textContent = `✕ ${state.mistakes} mistakes`;
  $('hints').textContent = `💡 ${state.hintsLeft} hints`;
  $('score').textContent = `Score ${state.score}`;
  $('levelName').textContent = state.level.name;
  $('levelSub').textContent = state.level.sub;
  $('pips').innerHTML = state.level.diffs
    .map((d) => `<span class="pip${state.found.has(d.id) ? ' on' : ''}"></span>`).join('');
  document.querySelectorAll('.lvl-btn').forEach((b, i) =>
    b.classList.toggle('active', i === state.levelIdx));
  $('hintBtn').disabled = state.hintsLeft <= 0 || state.complete;
}

export function setMessage(text, kind = '') {
  const el = $('message');
  el.textContent = text;
  el.className = `message ${kind}`;
}

export function showOverlay(state) {
  const o = $('overlay');
  if (!state.complete) { o.hidden = true; return; }
  o.hidden = false;
  $('overlayTitle').textContent = '🎉 Harbour cleared!';
  $('overlayBody').textContent =
    `All ${state.level.diffs.length} differences found in ${fmtTime(state.elapsed)} · ` +
    `${state.mistakes} mistakes · Score ${state.score}`;
  $('nextBtn').textContent = state.levelIdx < 2 ? `Next: ${['', 'Dawn Market', 'Night Festival'][state.levelIdx + 1]} →` : 'Play again from Level 1';
}
