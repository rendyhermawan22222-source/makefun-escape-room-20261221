// The Tide Ledger — all room art is drawn here, in code, on one 1280x640 canvas.
// No images, no fonts, no network: bricks, sea, moonlight, brass and floodwater.
export const W = 1280, H = 640;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function box(c, x, y, w, h, fill, stroke, r = 4) {
  rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function txt(c, s, x, y, size, color, align = 'center', font = 'Georgia,serif', bold = false) {
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.font = `${bold ? 'bold ' : ''}${size}px ${font}`; c.fillText(s, x, y);
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
// deterministic pseudo-random from a seed, so the room looks identical every frame
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function wallAndFloor(c) {
  grad(c, 0, 0, W, 500, [[0, '#2b3d4f'], [0.7, '#22364a'], [1, '#1a2c3e']]);
  const r = rnd(7);
  c.strokeStyle = 'rgba(10,18,28,.55)'; c.lineWidth = 2;
  for (let y = 26; y < 500; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let row = 0; row < 15; row++)
    for (let x = (row % 2) * 55; x < W; x += 110) {
      c.beginPath(); c.moveTo(x, row * 34); c.lineTo(x, row * 34 + 34); c.stroke();
      if (r() > 0.72) { c.fillStyle = 'rgba(255,235,190,.045)'; c.fillRect(x + 3, row * 34 + 3, 104, 28); }
    }
  grad(c, 0, 500, W, 140, [[0, '#5a3d24'], [1, '#3a2615']]);           // floor
  c.strokeStyle = 'rgba(20,10,4,.7)';
  for (let x = -200; x < W + 200; x += 92) {                            // plank seams, slight perspective
    c.beginPath(); c.moveTo(x, 500); c.lineTo(x + (x - 640) * 0.16, 640); c.stroke();
  }
  c.fillStyle = '#142636'; c.fillRect(0, 486, W, 16);                   // skirting
  c.fillStyle = '#b08a3e'; c.fillRect(0, 486, W, 3);
  grad(c, 0, 0, W, 34, [[0, '#101e2c'], [1, 'rgba(16,30,44,0)']]);     // ceiling shadow
}

function windowSea(c, t) {
  const x = 84, y = 52, w = 252, h = 306;
  // arched frame drawn after the sea
  c.save();
  c.beginPath();                                                        // arched opening
  c.moveTo(x, y + h); c.lineTo(x, y + 90); c.quadraticCurveTo(x + w / 2, y - 66, x + w, y + 90);
  c.lineTo(x + w, y + h); c.closePath(); c.clip();
  grad(c, x, y - 40, w, h + 40, [[0, '#0a1c38'], [0.55, '#123a5e'], [0.72, '#0d4a63'], [1, '#08344a']]);
  const r = rnd(31);
  c.fillStyle = '#dfeeff';
  for (let i = 0; i < 70; i++) { const sx = x + r() * w, sy = y - 20 + r() * 190;
    c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i)); c.fillRect(sx, sy, 2, 2); }
  c.globalAlpha = 1;
  const mg = c.createRadialGradient(x + 196, y + 52, 6, x + 196, y + 52, 66);
  mg.addColorStop(0, 'rgba(255,246,205,.95)'); mg.addColorStop(0.35, 'rgba(255,240,190,.35)');
  mg.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = mg;
  c.fillRect(x + 120, y - 30, 160, 170);
  c.beginPath(); c.arc(x + 196, y + 52, 27, 0, 7); c.fillStyle = '#fdf3cf'; c.fill();
  c.beginPath(); c.arc(x + 186, y + 44, 6, 0, 7); c.fillStyle = '#e8d9a8'; c.fill();
  c.beginPath(); c.arc(x + 206, y + 62, 4, 0, 7); c.fill();
  // lighthouse on the rocks, beam sweeping
  c.fillStyle = '#0a1622';
  c.beginPath(); c.moveTo(x + 8, y + 238); c.lineTo(x + 66, y + 196); c.lineTo(x + 112, y + 238);
  c.lineTo(x + 112, y + h); c.lineTo(x + 8, y + h); c.closePath(); c.fill();
  for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#c8433c' : '#e9e2d2';
    const ly = y + 196 - i * 17, lw = 30 - i * 2.6;
    c.beginPath(); c.moveTo(x + 60 - lw / 2, ly); c.lineTo(x + 60 + lw / 2, ly);
    c.lineTo(x + 60 + (lw - 2.6) / 2, ly - 17); c.lineTo(x + 60 - (lw - 2.6) / 2, ly - 17);
    c.closePath(); c.fill(); }
  box(c, x + 47, y + 96, 26, 18, '#20303f', '#0a1622', 3);
  const beamA = Math.sin(t * 0.45) * 0.5 - 0.12;
  c.save(); c.translate(x + 60, y + 105); c.rotate(beamA);
  const bg = c.createLinearGradient(0, 0, 250, 0);
  bg.addColorStop(0, 'rgba(255,238,170,.55)'); bg.addColorStop(1, 'rgba(255,238,170,0)');
  c.fillStyle = bg; c.beginPath(); c.moveTo(0, 0); c.lineTo(250, -34); c.lineTo(250, 34);
  c.closePath(); c.fill(); c.restore();
  c.beginPath(); c.arc(x + 60, y + 105, 7, 0, 7); c.fillStyle = '#fff2bb'; c.fill();
  // sea with moon glitter
  for (let i = 0; i < 26; i++) {
    const wy = y + 238 + i * 2.9, off = Math.sin(t * 1.6 + i * 1.7) * 7;
    c.strokeStyle = i % 3 ? 'rgba(120,205,230,.4)' : 'rgba(255,242,190,.55)'; c.lineWidth = 2;
    c.beginPath();
    for (let sx = 0; sx <= w; sx += 16) c.lineTo(x + sx, wy + Math.sin(sx * 0.09 + t * 2.2 + i) * 1.8 + off * 0.12);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = '#5a4028'; c.lineWidth = 13;                          // frame + mullions
  c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 90);
  c.quadraticCurveTo(x + w / 2, y - 66, x + w, y + 90); c.lineTo(x + w, y + h); c.stroke();
  c.lineWidth = 7; c.beginPath(); c.moveTo(x + w / 2, y + 14); c.lineTo(x + w / 2, y + h);
  c.moveTo(x, y + 168); c.lineTo(x + w, y + 168); c.stroke();
  box(c, x - 20, y + h + 2, w + 40, 14, '#5a4028', '#33220f', 3);       // sill
  txt(c, '🌿', x + 34, y + h - 8, 30, '#fff');                          // sill plant
  box(c, x + 20, y + h - 2, 28, 20, '#a0522d', '#5f2f16', 3);
}

function tideChart(c) {
  const x = 378, y = 62, w = 158, h = 238;
  box(c, x, y, w, h, '#e9dcba', '#8a6d3b', 3);
  box(c, x + 6, y + 6, w - 12, h - 12, null, '#b39b5e', 2);
  txt(c, 'TIDE TABLE', x + w / 2, y + 26, 19, '#4a3418', 'center', 'Georgia,serif', true);
  txt(c, '· harbour office ·', x + w / 2, y + 46, 12, '#7a5c2e');
  const rows = [['00:12', '1.2m'], ['01:40', '2.0m'], ['02:55', '2.9m'],
                ['04:17', '4.8m'], ['05:30', '3.6m'], ['07:02', '1.8m']];
  rows.forEach(([tm, ht], i) => {
    const ry = y + 76 + i * 25, hot = i === 3;
    if (hot) { c.strokeStyle = '#c0392b'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(x + w / 2, ry, 62, 13, -0.04, 0, 7); c.stroke(); }
    txt(c, tm, x + 46, ry, 16, hot ? '#c0392b' : '#4a3418', 'center', 'Georgia,serif', hot);
    txt(c, ht, x + 112, ry, 16, hot ? '#c0392b' : '#4a3418', 'center', 'Georgia,serif', hot);
  });
  txt(c, 'highest water circled', x + w / 2, y + h - 16, 11.5, '#7a5c2e');
  c.fillStyle = '#c0392b'; c.beginPath(); c.arc(x + 12, y + 10, 5, 0, 7); c.fill();
  c.beginPath(); c.arc(x + w - 12, y + 10, 5, 0, 7); c.fill();
}

function clockFace(c) {
  const x = 622, y = 118, r = 54;
  c.beginPath(); c.arc(x, y, r + 9, 0, 7); c.fillStyle = '#5a4028'; c.fill();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#f0e4c4'; c.fill();
  c.strokeStyle = '#8a6d3b'; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    txt(c, ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][i],
        x + Math.sin(a) * (r - 13), y - Math.cos(a) * (r - 13), 12, '#4a3418');
  }
  const hand = (a, len, wdt, col) => { c.strokeStyle = col; c.lineWidth = wdt; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * len, y - Math.cos(a) * len); c.stroke(); };
  hand((4 + 17 / 60) * Math.PI / 6, 27, 7, '#2c1e0e');                  // stopped at 4:17
  hand(17 * Math.PI / 30, 41, 4.5, '#2c1e0e');
  c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = '#b08a3e'; c.fill();
  txt(c, 'stopped', x, y + r + 22, 12.5, '#9fc3d8');
}

function safeBox(c, S) {
  const x = 560, y = 216, w = 150, h = 138;
  box(c, x - 8, y - 8, w + 16, h + 16, '#101c28', null, 8);
  grad(c, x, y, w, h, [[0, '#3d5a74'], [0.5, '#2c4358'], [1, '#1e3145']]);
  box(c, x, y, w, h, 'rgba(0,0,0,0)', '#0c1622', 8);
  box(c, x + 10, y + 10, w - 20, h - 20, null, S.safeOpen ? '#37d99a' : '#b08a3e', 6);
  if (S.safeOpen) {
    box(c, x + 16, y + 16, w - 32, h - 32, '#0a141f', null, 5);
    txt(c, S.tookSafe ? 'empty' : '🗝️  🔩', x + w / 2, y + h / 2 - 8, 30, '#ffe9b0');
    txt(c, S.tookSafe ? 'the safe is empty' : 'click to take both', x + w / 2, y + h / 2 + 26, 13, '#9fc3d8');
  } else {
    txt(c, 'HARBOUR SAFE', x + w / 2, y + 26, 13, '#cfe3ee', 'center', 'Georgia,serif', true);
    for (let i = 0; i < 4; i++) {                                       // keypad dots
      c.beginPath(); c.arc(x + 42 + i * 22, y + 52, 7, 0, 7);
      c.fillStyle = '#0a141f'; c.fill(); c.strokeStyle = '#b08a3e'; c.lineWidth = 2; c.stroke();
    }
    for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 3; cI++)
      box(c, x + 34 + cI * 30, y + 70 + rI * 20, 24, 16, '#16283a', '#3d5a74', 3);
    c.beginPath(); c.arc(x + w - 26, y + h / 2 + 18, 15, 0, 7);         // handle wheel
    c.strokeStyle = '#d9b45c'; c.lineWidth = 5; c.stroke();
    txt(c, 'LOCK ① · keypad', x + w / 2, y + h + 24, 13.5, '#ffd97a', 'center', 'Georgia,serif', true);
  }
}

function paintings(c) {
  const items = [['🕊️', 'GULL', 'NE · 045°'], ['⚓', 'ANCHOR', 'S · 180°'], ['⭐', 'STAR', 'W · 270°']];
  items.forEach(([ico, name, bear], i) => {
    const x = 718 + i * 96, y = 56, w = 88, h = 112;
    box(c, x, y, w, h, '#6b4d26', '#3a2812', 3);
    grad(c, x + 7, y + 7, w - 14, h - 14, [[0, '#274b63'], [1, '#132c42']]);
    txt(c, ico, x + w / 2, y + 42, 38, '#fff');
    txt(c, name, x + w / 2, y + 76, 13, '#f2d492', 'center', 'Georgia,serif', true);
    txt(c, bear, x + w / 2, y + 94, 13.5, '#bfeef7');
  });
  txt(c, 'bearings painted under each painting', 858, 186, 12.5, '#8fb2c9');
}

function bookshelf(c, S) {
  const x = 716, y = 206, w = 196, h = 272;
  // shelf carcass
  box(c, x, y, w, h, '#4a341f', '#2c1e0e', 4);
  const r = rnd(99), cols = ['#8e3b34', '#2e5e4e', '#33526e', '#7a5c2e', '#5e3a5e', '#946b2d'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = y + 14 + shelf * 86;
    box(c, x + 8, sy + 62, w - 16, 9, '#33220f', null, 2);
    let bx = x + 14;
    while (bx < x + w - 34) {
      const bw = 13 + r() * 12, bh = 44 + r() * 16;
      box(c, bx, sy + 62 - bh, bw, bh, cols[(r() * 6) | 0], 'rgba(0,0,0,.4)', 2);
      c.fillStyle = 'rgba(255,233,176,.75)'; c.fillRect(bx + 2, sy + 62 - bh + 7, bw - 4, 3);
      bx += bw + 3;
      if (shelf === 1 && bx > x + 118 && bx < x + 150) bx = x + 152;   // gap for the oil can
    }
  }
  if (!S.oil) { txt(c, '🛢️', x + 140, y + 14 + 86 + 40, 34, '#fff');
    txt(c, 'oil can', x + 140, y + 14 + 86 + 66, 11, '#ffd97a'); }
  txt(c, '🧭', x + 34, y + 14 + 172 + 38, 30, '#fff');
  txt(c, '🕯️', x + w - 30, y + 14 + 172 + 40, 28, '#fff');
}

function desk(c, t) {
  const x = 56, y = 452;
  box(c, x, y, 372, 26, '#6b4d26', '#3a2812', 4);                       // top
  box(c, x + 14, y + 26, 344, 96, '#54391c', '#33220f', 3);             // body
  box(c, x + 34, y + 42, 140, 40, '#63451f', '#33220f', 3);             // drawer
  c.beginPath(); c.arc(x + 104, y + 62, 7, 0, 7); c.fillStyle = '#d9b45c'; c.fill();
  box(c, x + 196, y + 42, 140, 40, '#63451f', '#33220f', 3);
  c.beginPath(); c.arc(x + 266, y + 62, 7, 0, 7); c.fill();
  // open ledger with the dial rhyme
  c.save(); c.translate(x + 152, y - 8); c.rotate(-0.03);
  box(c, -92, -34, 184, 52, '#e9dcba', '#8a6d3b', 3);
  c.strokeStyle = '#b39b5e'; c.beginPath(); c.moveTo(0, -34); c.lineTo(0, 18); c.stroke();
  txt(c, '“Turn her home:', -46, -20, 13.5, '#4a3418');
  txt(c, 'gull, anchor, star.”', -46, -2, 13.5, '#4a3418');
  txt(c, '— keeper’s hand', -46, 12, 11, '#7a5c2e');
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(74,52,24,.5)';
    c.fillRect(12, -24 + i * 11, 66 - i * 9, 3); }
  c.restore();
  // oil lamp with flickering glow
  const lx = x + 316, ly = y - 26, fl = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
  const lg = c.createRadialGradient(lx, ly, 4, lx, ly, 150 * fl);
  lg.addColorStop(0, 'rgba(255,205,110,.5)'); lg.addColorStop(1, 'rgba(255,205,110,0)');
  c.fillStyle = lg; c.fillRect(lx - 160, ly - 160, 320, 320);
  box(c, lx - 16, ly + 16, 32, 12, '#8a6d3b', '#4a3418', 3);
  c.beginPath(); c.ellipse(lx, ly, 11, 20, 0, 0, 7); c.fillStyle = 'rgba(255,230,170,.9)'; c.fill();
  c.beginPath(); c.ellipse(lx, ly + 3, 5.5, 11 * fl, 0, 0, 7); c.fillStyle = '#ff9d3c'; c.fill();
  txt(c, '🫖', x + 40, y - 16, 32, '#fff');                              // kettle
  txt(c, '📜', x + 238, y - 12, 28, '#fff');                             // rolled chart
  txt(c, '🔔', x + 352, y - 10, 24, '#fff');                             // desk bell
}

function rugCat(c, t) {
  const x = 640, y = 566;
  c.beginPath(); c.ellipse(x, y, 196, 58, 0, 0, 7); c.fillStyle = '#5e2f35'; c.fill();
  c.strokeStyle = '#b08a3e'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.ellipse(x, y, 168, 46, 0, 0, 7); c.strokeStyle = '#8a6d3b'; c.stroke();
  // compass rose woven into the rug — the dial's bearings, in plain sight
  c.save(); c.translate(x, y); c.scale(1, 0.34);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, long = i % 2 === 0;
    c.save(); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(9, -14); c.lineTo(0, long ? -128 : -82);
    c.lineTo(-9, -14); c.closePath();
    c.fillStyle = long ? '#d9b45c' : '#7fa3ba'; c.fill(); c.restore();
  }
  c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fillStyle = '#e9dcba'; c.fill();
  c.restore();
  txt(c, 'N', x, y - 52, 15, '#ffd97a', 'center', 'Georgia,serif', true);
  txt(c, 'E', x + 182, y, 15, '#ffd97a', 'center', 'Georgia,serif', true);
  txt(c, 'S', x, y + 52, 15, '#ffd97a', 'center', 'Georgia,serif', true);
  txt(c, 'W', x - 182, y, 15, '#ffd97a', 'center', 'Georgia,serif', true);
  const breathe = Math.sin(t * 1.8) * 1.6;                              // sleeping harbour cat
  txt(c, '🐈', x + 108, y + 16 + breathe * 0.3, 42, '#fff');
  txt(c, 'z', x + 136, y - 12 + Math.sin(t * 1.8) * 3, 15, '#9fc3d8');
  txt(c, 'z', x + 148, y - 26 + Math.sin(t * 1.8 + 1) * 3, 19, '#9fc3d8');
}

function door(c, S, t) {
  const x = 1036, y = 64, w = 196, h = 516;
  box(c, x - 14, y - 14, w + 28, h + 14, '#33220f', null, 6);
  const open = S.dialOpen;
  c.save();
  if (open) { c.translate(x + w, 0); c.transform(0.32, 0, 0, 1, 0, 0); c.translate(-(x + w), 0);
    grad(c, x, y, w, h, [[0, '#ffe9b0'], [1, '#f7b955']]); }           // dawn behind the door
  for (let i = 0; i < 5; i++) {
    const px = x + i * (w / 5);
    grad(c, px, y, w / 5 - 3, h, [[0, open ? '#7a5a30' : '#5f4525'], [1, '#43301a']]);
    const r = rnd(50 + i);
    c.strokeStyle = 'rgba(30,18,6,.5)'; c.lineWidth = 1.6;
    for (let gI = 0; gI < 4; gI++) { const gx = px + 6 + r() * (w / 5 - 14);
      c.beginPath(); c.moveTo(gx, y + 8); c.bezierCurveTo(gx + 4, y + h * 0.35, gx - 4, y + h * 0.65, gx, y + h - 8); c.stroke(); }
  }
  box(c, x, y + 58, w, 26, '#4a341f', '#2c1e0e', 3);                    // cross braces
  box(c, x, y + h - 92, w, 26, '#4a341f', '#2c1e0e', 3);
  c.beginPath(); c.arc(x + w / 2, y + 128, 42, 0, 7);                   // porthole
  c.fillStyle = open ? '#fff3cf' : '#123a5e'; c.fill();
  c.strokeStyle = '#b08a3e'; c.lineWidth = 8; c.stroke();
  if (!open) { txt(c, '🌊', x + w / 2, y + 132, 34, '#fff'); }
  else txt(c, '🌅', x + w / 2, y + 132, 40, '#fff');
  // chain + padlock (lock 2)
  if (!S.chainOpen) {
    c.strokeStyle = '#9aa7b4'; c.lineWidth = 7; c.setLineDash([11, 7]);
    c.beginPath(); c.moveTo(x - 6, y + 216); c.quadraticCurveTo(x + w / 2, y + 262, x + w + 6, y + 216); c.stroke();
    c.beginPath(); c.moveTo(x - 6, y + 300); c.quadraticCurveTo(x + w / 2, y + 262, x + w + 6, y + 300); c.stroke();
    c.setLineDash([]);
    box(c, x + w / 2 - 27, y + 238, 54, 48, '#c9a227', '#6e5410', 8);
    c.beginPath(); c.arc(x + w / 2, y + 238, 19, Math.PI, 0);
    c.strokeStyle = '#8f9aa6'; c.lineWidth = 8; c.stroke();
    c.beginPath(); c.arc(x + w / 2, y + 258, 7, 0, 7); c.fillStyle = '#33270a'; c.fill();
    c.fillRect(x + w / 2 - 3, y + 258, 6, 14);
    txt(c, 'LOCK ② · brass key', x + w / 2, y + 316, 13.5, '#ffd97a', 'center', 'Georgia,serif', true);
  } else {
    txt(c, '⛓️‍💥', x + 26, y + h - 40, 34, '#fff');
    txt(c, 'chain off ✓', x + w / 2, y + 262, 15, '#37d99a', 'center', 'Georgia,serif', true);
  }
  // tide-wheel dial (lock 3)
  const dx = x + w / 2, dy = y + 392;
  c.beginPath(); c.arc(dx, dy, 56, 0, 7); c.fillStyle = '#16283a'; c.fill();
  c.strokeStyle = S.dialOpen ? '#37d99a' : '#b08a3e'; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12;
    c.strokeStyle = i % 6 === 0 ? '#ffd97a' : '#5f7d94'; c.lineWidth = i % 6 === 0 ? 3.4 : 2;
    c.beginPath(); c.moveTo(dx + Math.sin(a) * 44, dy - Math.cos(a) * 44);
    c.lineTo(dx + Math.sin(a) * 52, dy - Math.cos(a) * 52); c.stroke(); }
  const da = S.dial * Math.PI / 180;
  c.save(); c.translate(dx, dy); c.rotate(da);
  for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2);
    c.strokeStyle = '#d9b45c'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.stroke();
    c.beginPath(); c.arc(0, -44, 7, 0, 7); c.fillStyle = '#d9b45c'; c.fill(); }
  c.restore();
  c.beginPath(); c.arc(dx, dy, 12, 0, 7); c.fillStyle = '#8a6d3b'; c.fill();
  txt(c, '▲', dx, dy - 68, 17, '#ff7a6b');
  txt(c, `${String(S.dial).padStart(3, '0')}°`, dx, dy + 74, 17, '#bfeef7', 'center', 'Georgia,serif', true);
  txt(c, S.dialOpen ? 'TIDE-WHEEL OPEN ✓' : 'LOCK ③ · tide-wheel dial', dx, dy + 98, 13.5,
      S.dialOpen ? '#37d99a' : '#ffd97a', 'center', 'Georgia,serif', true);
  c.restore();
}

function extras(c, t) {
  // pipes along the ceiling with a valve
  c.strokeStyle = '#3d5a74'; c.lineWidth = 15; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 26); c.lineTo(1010, 26); c.stroke();
  c.strokeStyle = '#5f7d94'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(0, 21); c.lineTo(1010, 21); c.stroke();
  txt(c, '🎡', 678, 52, 32, '#fff');
  txt(c, 'valve', 678, 78, 11.5, '#8fb2c9');
  // hanging lantern, swaying
  const sway = Math.sin(t * 0.9) * 14;
  c.strokeStyle = '#0c1622'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(640, 0); c.lineTo(640 + sway, 52); c.stroke();
  const lg = c.createRadialGradient(640 + sway, 76, 4, 640 + sway, 76, 130);
  lg.addColorStop(0, 'rgba(255,214,130,.42)'); lg.addColorStop(1, 'rgba(255,214,130,0)');
  c.fillStyle = lg; c.fillRect(500 + sway, 0, 280, 220);
  txt(c, '🏮', 640 + sway, 78, 42, '#fff');
  // barrel + crates, left foreground
  box(c, 18, 540, 74, 92, '#5f4525', '#33220f', 10);
  c.strokeStyle = '#8f9aa6'; c.lineWidth = 5;
  [556, 586, 616].forEach(yy => { c.beginPath(); c.moveTo(18, yy); c.lineTo(92, yy); c.stroke(); });
  txt(c, '🐟', 55, 578, 28, '#fff');
  box(c, 940, 540, 84, 84, '#6b4d26', '#3a2812', 3);
  c.strokeStyle = '#3a2812'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(940, 540); c.lineTo(1024, 624); c.moveTo(1024, 540); c.lineTo(940, 624); c.stroke();
  txt(c, '🧺', 982, 522, 34, '#fff');
  // tide gauge board beside the door — the mechanic, labelled
  box(c, 972, 182, 46, 268, '#e9dcba', '#8a6d3b', 3);
  txt(c, 'TIDE', 995, 200, 14, '#4a3418', 'center', 'Georgia,serif', true);
  for (let i = 0; i <= 10; i++) {
    const gy = 432 - i * 21;
    c.strokeStyle = i >= 8 ? '#c0392b' : '#4a3418'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(978, gy); c.lineTo(i % 5 === 0 ? 1002 : 992, gy); c.stroke();
    if (i % 2 === 0) txt(c, String(i), 1008, gy, 11, i >= 8 ? '#c0392b' : '#4a3418');
  }
}

function flood(c, S, t) {
  const depth = 14 + S.tide * 132;                                      // water climbs the room
  const y0 = H - depth;
  const g = c.createLinearGradient(0, y0, 0, H);
  g.addColorStop(0, 'rgba(55,182,217,.42)'); g.addColorStop(1, 'rgba(10,70,100,.78)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 16)
    c.lineTo(x, y0 + Math.sin(x * 0.02 + t * 2.4) * 4 + Math.sin(x * 0.055 - t * 3.4) * 2.4);
  c.lineTo(W, H); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(230,250,255,.85)'; c.lineWidth = 2.6;
  c.beginPath();
  for (let x = 0; x <= W; x += 16)
    c.lineTo(x, y0 + Math.sin(x * 0.02 + t * 2.4) * 4 + Math.sin(x * 0.055 - t * 3.4) * 2.4);
  c.stroke();
  const r = rnd(5);
  c.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 26; i++) {
    const bx = r() * W, by = y0 + 8 + ((r() * depth + t * 22 * (0.4 + r())) % Math.max(depth - 8, 4));
    c.beginPath(); c.arc(bx, by, 1.6 + r() * 2.6, 0, 7); c.fill();
  }
  if (S.tide > 0.02) txt(c, `🌊 floodwater ${(S.tide * 2.4).toFixed(1)} m and rising`, 118, y0 - 16, 14.5, '#bfeef7', 'left');
}

export function drawRoom(c, S, t) {
  wallAndFloor(c);
  windowSea(c, t);
  tideChart(c);
  clockFace(c);
  safeBox(c, S);
  paintings(c);
  bookshelf(c, S);
  extras(c, t);
  rugCat(c, t);
  desk(c, t);
  door(c, S, t);
  flood(c, S, t);
  const vg = c.createRadialGradient(640, 320, 340, 640, 320, 860);      // vignette
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,8,14,.55)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  if (S.hover) {                                                        // hotspot glow
    const h = S.hover;
    c.strokeStyle = 'rgba(255,217,122,.95)'; c.lineWidth = 3; c.setLineDash([8, 6]);
    c.lineDashOffset = -t * 26;
    rr(c, h.x, h.y, h.w, h.h, 10); c.stroke(); c.setLineDash([]);
  }
}
export { rr, box, txt, grad };
