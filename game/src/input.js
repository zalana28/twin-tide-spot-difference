// Pointer + keyboard input. Converts client pixels to the 600x500 scene space
// so clicks land identically whatever size the panels are rendered at.
import { W, H } from './levels.js';

export function attachInput(panels, handlers) {
  panels.forEach((canvas, panel) => {
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W;
      const y = ((e.clientY - r.top) / r.height) * H;
      handlers.mark(x, y, panel);
    });
  });

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'h') handlers.hint();
    else if (k === 'r') handlers.restart();
    else if (k === '1' || k === '2' || k === '3') handlers.level(Number(k) - 1);
    else if (k === 'tab') { e.preventDefault(); handlers.cursorPanel(); }
    else if (k.startsWith('arrow')) {
      e.preventDefault();
      const step = e.shiftKey ? 28 : 12;
      handlers.cursorMove(
        k === 'arrowleft' ? -step : k === 'arrowright' ? step : 0,
        k === 'arrowup' ? -step : k === 'arrowdown' ? step : 0,
      );
    } else if (k === 'enter' || k === ' ') {
      if (document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        handlers.cursorMark();
      }
    }
  });
}
