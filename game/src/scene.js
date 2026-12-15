// Procedural harbour scene. Deterministic: a seeded RNG builds every scattered detail
// (stars, sparkles, window lights, planks) from the level seed alone, so the left and
// right panels are pixel-identical except where a listed difference is applied.
// side 0 = original, side 1 = twin with differences.
import { W, H } from './levels.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TAU = Math.PI * 2;
function circ(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function poly(c, pts, fill) {
  c.fillStyle = fill; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}

export function drawScene(c, level, side) {
  const R = rng(level.seed);
  const diff = (id) => side === 1 && level.diffs.some((d) => d.id === id);
  const night = level.mode === 'night';
  const dawn = level.mode === 'dawn';

  // --- sky ---
  const sky = c.createLinearGradient(0, 0, 0, 320);
  level.sky.forEach((col, i) => sky.addColorStop(i / (level.sky.length - 1), col));
  rect(c, 0, 0, W, 322, sky);

  // stars (dusk + night)
  if (!dawn) {
    for (let i = 0; i < 90; i++) {
      const x = R() * W, y = R() * 200, r = 0.6 + R() * 1.5;
      c.globalAlpha = (night ? 0.95 : 0.55) * (0.35 + R() * 0.65);
      circ(c, x, y, r, '#fff8e0');
    }
    c.globalAlpha = 1;
  }
  // the one bright star that can go out (night)
  if (night && !diff('star')) {
    circ(c, 452, 52, 3.2, '#ffffff');
    line(c, 452, 42, 452, 62, 'rgba(255,255,255,.8)', 1.6);
    line(c, 442, 52, 462, 52, 'rgba(255,255,255,.8)', 1.6);
  }

  // sun / moon
  const s = level.sun;
  const sunR = diff('sun') ? s.r * 0.72 : s.r;
  const glow = c.createRadialGradient(s.x, s.y, 4, s.x, s.y, sunR * 3.4);
  glow.addColorStop(0, s.glow); glow.addColorStop(1, 'rgba(0,0,0,0)');
  rect(c, s.x - sunR * 3.4, s.y - sunR * 3.4, sunR * 6.8, sunR * 6.8, glow);
  circ(c, s.x, s.y, sunR, diff('sun') ? '#f2a7b8' : s.core);
  if (night) {
    circ(c, s.x - 8, s.y - 4, 5, '#ddd2b8');
    circ(c, s.x + 9, s.y + 10, 4, '#ddd2b8');
    if (diff('moon')) circ(c, s.x + 4, s.y - 12, 6.5, '#cbbd9c');
  }

  // clouds: fixed puffs, one extra puff is a difference
  const cloudCol = night ? 'rgba(70,70,120,.75)' : dawn ? 'rgba(255,246,230,.92)' : 'rgba(255,190,160,.85)';
  const cloud = (x, y, sc) => {
    c.fillStyle = cloudCol;
    for (const [dx, dy, r] of [[0, 0, 22], [24, -7, 17], [46, 0, 20], [23, 7, 18], [-22, 5, 15]]) {
      c.beginPath(); c.arc(x + dx * sc, y + dy * sc, r * sc, 0, TAU); c.fill();
    }
  };
  cloud(210, 52, 0.9); cloud(368, 96, 0.7); cloud(70, 150, 0.62);
  if (!dawn) cloud(398, 58, 0.78);
  if (diff('cloud')) cloud(398, 34, 0.55);
  if (dawn) { cloud(150, 70, 0.8); cloud(330, 48, 0.65); }

  // fireworks (night)
  if (night) {
    const burst = (x, y, col, n, len) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.3;
        line(c, x + Math.cos(a) * 8, y + Math.sin(a) * 8, x + Math.cos(a) * len, y + Math.sin(a) * len, col, 2.2);
        circ(c, x + Math.cos(a) * len, y + Math.sin(a) * len, 2, col);
      }
      circ(c, x, y, 3, '#fff');
    };
    burst(205, 92, '#ff7ab0', 14, 34);
    if (!diff('firework')) burst(330, 84, '#ffd166', 16, 40);
    burst(520, 130, '#7ae0d4', 12, 28);
  }

  // birds: little double-arcs; specific birds can vanish
  const bird = (x, y, sc, col) => {
    c.strokeStyle = col; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.arc(x - 7 * sc, y, 7 * sc, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
    c.beginPath(); c.arc(x + 7 * sc, y, 7 * sc, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
  };
  const birdCol = night ? '#aab4e0' : '#2e2440';
  const flock = [[200, 96], [232, 82], [296, 92], [330, 74], [150, 120], [420, 140]];
  for (const [x, y] of flock) bird(x, y, 0.9, birdCol);
  if (!diff('bird')) bird(262, 66, 1.15, birdCol);
  if (dawn && !diff('bird2')) bird(96, 88, 1.1, '#33505a');
  if (dawn) { bird(140, 66, 0.85, '#33505a'); bird(60, 118, 0.8, '#33505a'); }

  // distant hills + headland
  poly(c, [[0, 322], [0, 272], [90, 238], [190, 266], [300, 244], [420, 272], [600, 252], [600, 322]], level.hill);
  poly(c, [[0, 322], [0, 300], [140, 282], [320, 300], [600, 288], [600, 322]], night ? '#262650' : dawn ? '#7d9c86' : '#553a66');

  // --- sea ---
  const sea = c.createLinearGradient(0, 318, 0, 438);
  level.sea.forEach((col, i) => sea.addColorStop(i / (level.sea.length - 1), col));
  rect(c, 0, 318, W, 122, sea);
  // sparkles
  for (let i = 0; i < 130; i++) {
    const x = R() * W, y = 324 + R() * 108, len = 5 + R() * 16;
    c.globalAlpha = 0.12 + R() * 0.4;
    line(c, x, y, x + len, y, night ? '#cdd8ff' : '#ffe0b0', 1.6);
  }
  c.globalAlpha = 1;
  // sun/moon glitter path
  for (let i = 0; i < 42; i++) {
    const y = 326 + i * 2.7, spread = 8 + i * 1.15;
    const x = s.x + (R() - 0.5) * spread * 2;
    c.globalAlpha = 0.5 - i * 0.009;
    line(c, x - 6 - R() * 10, y, x + 6 + R() * 10, y, night ? '#efe6cc' : '#ffcf8a', 2.2);
  }
  c.globalAlpha = 1;

  // --- harbour houses row ---
  const houseY = 322;
  const widths = [64, 58, 70, 56, 66, 58];
  let hx = 28;
  const winLit = night ? '#ffd98a' : dawn ? '#fff2cf' : '#ffca7a';
  widths.forEach((w, i) => {
    const hgt = 52 + ((i * 37) % 26);
    const top = houseY - hgt;
    rect(c, hx, top, w, hgt, level.house[i]);
    // roof + chimney
    poly(c, [[hx - 5, top + 2], [hx + w / 2, top - 24], [hx + w + 5, top + 2]], level.roof[i]);
    rect(c, hx + w - 16, top - 30, 9, 20, level.roof[i]);
    // windows: deterministic lit pattern
    for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
      const wx = hx + 9 + col * ((w - 18) / 2) - 5, wy = top + 12 + r * 24;
      const lit = ((i * 7 + r * 3 + col * 5) % 4) !== 0;
      let fill = lit ? winLit : (night ? '#141c36' : '#3a3450');
      // named difference windows
      if (i === 2 && r === 1 && col === 1) { /* near 186,292 handled below */ }
      rect(c, wx, wy, 10, 13, fill);
      line(c, wx + 5, wy, wx + 5, wy + 13, 'rgba(0,0,0,.35)', 1.2);
    }
    // door
    rect(c, hx + w / 2 - 6, houseY - 20, 12, 20, 'rgba(30,18,24,.85)');
    circ(c, hx + w / 2 + 3, houseY - 10, 1.6, '#ffd98a');
    hx += w + 8;
  });
  // difference windows painted exactly at their coordinates
  const paintWindow = (x, y, dark) => {
    rect(c, x - 7, y - 9, 14, 18, dark ? '#141c36' : winLit);
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.6; c.strokeRect(x - 7, y - 9, 14, 18);
    line(c, x, y - 9, x, y + 9, 'rgba(0,0,0,.35)', 1.2);
  };
  if (!dawn && !night) paintWindow(186, 292, diff('window'));
  if (dawn) paintWindow(410, 292, diff('window2'));
  if (night) paintWindow(318, 292, diff('window3'));

  // chimney smoke (dawn difference)
  if (dawn && !diff('smoke')) {
    c.fillStyle = 'rgba(255,255,255,.75)';
    [[226, 238, 7], [232, 226, 9], [240, 212, 11]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
  }
  // round shop sign (dawn)
  if (dawn) {
    circ(c, 282, 300, 11, diff('sign') ? '#3a7a8a' : '#e2603a');
    circ(c, 282, 300, 6, '#fff3d6');
    line(c, 282, 289, 282, 278, '#4a3428', 2.5);
  }

  // harbour flag pole on the middle roofline
  line(c, 306, 262, 306, 224, '#2c2030', 3);
  const flagCol = night ? (diff('flag3') ? '#7ae0d4' : '#ff5c7a') : (diff('flag') ? '#3aa655' : '#e23a3a');
  poly(c, [[306, 224], [332, 231], [306, 240]], flagCol);

  // festival string lights / market bunting across the houses
  if (night || dawn) {
    for (let span = 0; span < 3; span++) {
      const x0 = 30 + span * 190, x1 = x0 + 190, y0 = 206 + (span % 2) * 14;
      c.strokeStyle = 'rgba(20,16,30,.7)'; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2, y0 + 44, x1, y0); c.stroke();
      const cols = ['#ff5c7a', '#ffd166', '#7ae0d4', '#ff9a5c', '#b48aff'];
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + 44) + t * t * y0;
        let col = cols[(i + span * 2) % cols.length];
        if (night && span === 0 && i === 9 && diff('bulb')) col = '#ffffff';
        if (night && span === 0 && i === 9) { circ(c, 201, 219, 0.1, col); }
        circ(c, x, y + 5, night ? 4.2 : 3.4, col);
        if (night) { c.globalAlpha = 0.3; circ(c, x, y + 5, 8, col); c.globalAlpha = 1; }
      }
    }
    // pin the named bulb exactly at its difference coordinate
    if (night) {
      const col = diff('bulb') ? '#ffffff' : '#b48aff';
      c.globalAlpha = 0.35; circ(c, 201, 219, 10, col); c.globalAlpha = 1;
      circ(c, 201, 219, 5, col);
    }
  }

  // market stalls (dawn) / festival lanterns (night) along the quay
  if (dawn) {
    const stall = (x, awnA, awnB) => {
      rect(c, x, 332, 62, 26, '#8a5f42');
      rect(c, x + 4, 338, 54, 8, '#c98a4a');
      for (let i = 0; i < 6; i++) rect(c, x - 3 + i * 12, 316, 12, 14, i % 2 ? awnA : awnB);
      poly(c, [[x - 5, 330], [x + 67, 330], [x + 62, 316], [x, 316]], 'rgba(0,0,0,.12)');
      line(c, x + 3, 330, x + 3, 358, '#5a3c28', 3);
      line(c, x + 59, 330, x + 59, 358, '#5a3c28', 3);
      // goods: fruit dots
      const fruit = ['#e23a3a', '#ff9a3a', '#ffd166', '#7ab54a'];
      for (let i = 0; i < 9; i++) circ(c, x + 9 + i * 6, 342 - (i % 2) * 3, 3.2, fruit[i % 4]);
    };
    stall(104, diff('awning') ? '#3a7a8a' : '#e2603a', '#fff3d6');
    stall(196, '#3a8a6a', '#fff3d6');
    stall(356, '#7a5ab5', '#ffe9b0');
    // stall lantern that can vanish
    if (!diff('lantern')) { circ(c, 392, 322, 7, '#ffb35c'); circ(c, 392, 322, 3.4, '#fff0c0'); line(c, 392, 315, 392, 306, '#4a3428', 2); }
  }
  if (night) {
    const lantern = (x, y, col, tall) => {
      line(c, x, y - 26, x, y - 12, '#0e0e22', 2);
      c.fillStyle = col;
      c.beginPath(); c.ellipse(x, y, tall ? 8 : 11, tall ? 14 : 10, 0, 0, TAU); c.fill();
      c.globalAlpha = 0.3; circ(c, x, y, 18, col); c.globalAlpha = 1;
      line(c, x, y + (tall ? 14 : 10), x, y + (tall ? 22 : 18), col, 2);
    };
    lantern(128, 336, '#ff7a5c', diff('lantern3'));
    lantern(246, 340, '#ffd166', false);
    lantern(470, 338, '#7ae0d4', true);
  }

  // --- lighthouse (right headland) ---
  const lx = 516;
  poly(c, [[lx - 42, 322], [lx - 18, 292], [lx + 30, 292], [lx + 52, 322]], night ? '#23234a' : '#5a4460');
  // beam first, behind tower top
  if (!dawn && !diff('beam')) {
    const beam = c.createLinearGradient(lx, 140, lx - 190, 108);
    beam.addColorStop(0, 'rgba(255,240,180,.75)'); beam.addColorStop(1, 'rgba(255,240,180,0)');
    poly(c, [[lx - 4, 132], [lx - 196, 96], [lx - 196, 152], [lx - 4, 150]], beam);
  }
  // tower with stripes
  for (let i = 0; i < 5; i++) {
    const y0 = 292 - i * 30, w0 = 30 - i * 2.6, w1 = 30 - (i + 1) * 2.6;
    poly(c, [[lx - w0 / 2, y0], [lx + w0 / 2, y0], [lx + w1 / 2, y0 - 30], [lx - w1 / 2, y0 - 30]],
      i % 2 ? '#e8e2d4' : (night ? '#c23a4e' : '#d84a3a'));
  }
  rect(c, lx - 14, 128, 28, 16, '#2c2030');
  circ(c, lx, 136, 7, dawn ? '#8a94a0' : '#ffe9a0');
  if (!dawn && !diff('beam')) { c.globalAlpha = 0.4; circ(c, lx, 136, 15, '#ffe9a0'); c.globalAlpha = 1; }
  poly(c, [[lx - 16, 128], [lx, 108], [lx + 16, 128]], '#2c2030');
  rect(c, lx - 5, 262, 10, 16, '#2c2030');
  rect(c, lx - 4, 206, 8, 11, night ? '#ffd98a' : '#3a3450');

  // --- boats ---
  const boat = (x, y, sc, hull, sailCol, opts = {}) => {
    // reflection
    c.globalAlpha = 0.25;
    poly(c, [[x - 34 * sc, y + 16 * sc], [x + 34 * sc, y + 16 * sc], [x + 22 * sc, y + 30 * sc], [x - 22 * sc, y + 30 * sc]], hull);
    c.globalAlpha = 1;
    line(c, x, y - 58 * sc, x, y + 4 * sc, '#3a2a20', 3 * sc);
    // main sail
    poly(c, [[x + 3 * sc, y - 56 * sc], [x + 3 * sc, y - 4 * sc], [x + 34 * sc, y - 4 * sc]], sailCol);
    poly(c, [[x - 3 * sc, y - 50 * sc], [x - 3 * sc, y - 4 * sc], [x - 26 * sc, y - 4 * sc]], opts.jib || '#f2ead8');
    if (opts.spots) {
      circ(c, x + 13 * sc, y - 34 * sc, 4 * sc, '#e2603a');
      circ(c, x + 20 * sc, y - 18 * sc, 3.4 * sc, '#3a7a8a');
      circ(c, x + 9 * sc, y - 14 * sc, 3 * sc, '#e8b13a');
    }
    if (opts.stripes) {
      c.save(); c.beginPath();
      c.moveTo(x + 3 * sc, y - 56 * sc); c.lineTo(x + 3 * sc, y - 4 * sc); c.lineTo(x + 34 * sc, y - 4 * sc);
      c.closePath(); c.clip();
      for (let i = 0; i < 4; i++) rect(c, x, y - 52 * sc + i * 13 * sc, 38 * sc, 6 * sc, 'rgba(255,255,255,.75)');
      c.restore();
    }
    // pennant
    poly(c, [[x, y - 58 * sc], [x + 15 * sc, y - 53 * sc], [x, y - 48 * sc]], opts.pennant || '#e23a3a');
    // hull
    poly(c, [[x - 38 * sc, y], [x + 38 * sc, y], [x + 26 * sc, y + 15 * sc], [x - 26 * sc, y + 15 * sc]], hull);
    rect(c, x - 38 * sc, y - 3 * sc, 76 * sc, 4 * sc, 'rgba(255,255,255,.35)');
    if (opts.lamp) { circ(c, x, y - 62 * sc, 4.5 * sc, opts.lamp); c.globalAlpha = 0.35; circ(c, x, y - 62 * sc, 10 * sc, opts.lamp); c.globalAlpha = 1; }
  };
  if (dawn) {
    boat(152, 402, 1.0, '#7a4a2e', '#fff6e0', { spots: !diff('saildot'), pennant: '#3a8a6a' });
  } else if (night) {
    boat(152, 402, 1.0, '#4a3050', '#d8d2e8', { pennant: '#ffd166', lamp: '#ffd98a' });
  } else {
    boat(152, 402, 1.0, '#6a3a2e', diff('sail') ? '#d83a3a' : '#f6eedd', { stripes: diff('sail'), pennant: '#ffb35c' });
  }
  boat(428, 416, 0.72, diff('hull') ? '#2e8a6a' : '#8a3a3a', '#efe6d0', {
    pennant: '#3aa6c9',
    lamp: night ? (diff('boatlight') ? '#7ae0d4' : '#ffb35c') : null,
  });
  boat(292, 392, 0.55, '#3a5a7a', '#e8dfca', { pennant: '#e8b13a' });

  // buoy (dawn difference, present in all for density)
  const buoyCol = dawn ? (diff('buoy') ? '#3a7a8a' : '#e23a3a') : '#c94a3a';
  poly(c, [[310, 416], [326, 416], [322, 402], [314, 402]], buoyCol);
  rect(c, 312, 408, 12, 4, '#fff3d6');
  circ(c, 318, 398, 3.4, night ? '#ffd98a' : '#8a94a0');

  // --- pier foreground ---
  rect(c, 0, 438, W, 62, night ? '#241c34' : dawn ? '#8a6a4e' : '#4a3040');
  for (let x = 0; x < W; x += 42) line(c, x, 438, x - 14, 500, 'rgba(0,0,0,.28)', 2.5);
  line(c, 0, 438, W, 438, night ? '#3a2e52' : '#c98a5c', 4);
  line(c, 0, 466, W, 466, 'rgba(0,0,0,.22)', 2);
  // posts into the water
  for (const px of [40, 180, 356, 470, 565]) {
    rect(c, px, 424, 9, 30, night ? '#1c1628' : '#3a2830');
    rect(c, px - 2, 420, 13, 7, night ? '#2c2240' : '#54383e');
  }
  // lamp posts
  const lampPost = (x) => {
    line(c, x, 470, x, 398, '#1e1826', 4);
    circ(c, x, 392, 7, night || !dawn ? '#ffe0a0' : '#fff6da');
    c.globalAlpha = 0.3; circ(c, x, 392, 16, '#ffdf9e'); c.globalAlpha = 1;
    poly(c, [[x - 9, 386], [x, 376], [x + 9, 386]], '#1e1826');
  };
  lampPost(238); lampPost(548);

  // crates + barrels
  const crate = (x, y, s, stencil) => {
    rect(c, x, y, s, s, '#9a6c42');
    c.strokeStyle = '#5f3f24'; c.lineWidth = 2.5; c.strokeRect(x + 1, y + 1, s - 2, s - 2);
    line(c, x, y, x + s, y + s, 'rgba(95,63,36,.7)', 2);
    line(c, x + s, y, x, y + s, 'rgba(95,63,36,.7)', 2);
    if (stencil) {
      c.fillStyle = '#fff3d6'; c.font = `bold ${Math.round(s * 0.42)}px Georgia, serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(stencil, x + s / 2, y + s / 2 + 1);
    }
  };
  const barrel = (x, y, bands) => {
    c.fillStyle = '#7a5230';
    c.beginPath(); c.ellipse(x, y, 15, 24, 0, 0, TAU); c.fill();
    c.strokeStyle = '#4a3018'; c.lineWidth = 2;
    for (const dy of bands) { c.beginPath(); c.ellipse(x, y + dy, 15, 5, 0, 0, Math.PI); c.stroke(); }
    c.beginPath(); c.ellipse(x, y - 24, 15, 5, 0, 0, TAU); c.fillStyle = '#96683e'; c.fill();
  };
  crate(28, 452, 40, night ? (diff('crate3') ? '★' : '⚓') : null);
  if (diff('crate')) crate(56, 440, 36, null); // extra crate, dusk twin only
  crate(452, 456, 34, null);
  barrel(120, 468, [-12, 2, 15]);
  barrel(150, 472, [-12, 2, 15]);
  barrel(520, 468, diff('barrel') ? [-12, 15] : [-12, 2, 15]);
  // rope coil + buckets
  c.strokeStyle = '#c9a86a'; c.lineWidth = 3;
  for (const r of [13, 9, 5]) { c.beginPath(); c.ellipse(300, 478, r + 6, r * 0.55, 0, 0, TAU); c.stroke(); }
  poly(c, [[196, 462], [216, 462], [212, 484], [200, 484]], '#5a7a8a');
  poly(c, [[404, 466], [422, 466], [419, 486], [407, 486]], '#8a5a4a');

  // gull on the middle post (can vanish)
  const gull = (x, y) => {
    c.fillStyle = '#f4f1e8';
    c.beginPath(); c.ellipse(x, y, 15, 9, -0.25, 0, TAU); c.fill();
    circ(c, x + 13, y - 8, 6.5, '#f4f1e8');
    poly(c, [[x + 18, y - 8], [x + 27, y - 5], [x + 18, y - 3]], '#ff9a3a');
    circ(c, x + 15, y - 9, 1.5, '#1c1c28');
    poly(c, [[x - 12, y - 3], [x - 26, y - 9], [x - 14, y + 3]], '#c9ccd4');
    c.strokeStyle = '#9aa0ac'; c.lineWidth = 2;
    c.beginPath(); c.arc(x - 1, y - 2, 9, Math.PI * 1.05, Math.PI * 1.8); c.stroke();
    line(c, x + 2, y + 8, x + 2, y + 15, '#ff9a3a', 2);
    line(c, x + 8, y + 8, x + 8, y + 15, '#ff9a3a', 2);
  };
  if (!diff('gull') && !diff('gull3')) gull(362, 428);
  gull(44, 414);

  // vignette
  const vg = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,6,20,.34)');
  rect(c, 0, 0, W, H, vg);
}
