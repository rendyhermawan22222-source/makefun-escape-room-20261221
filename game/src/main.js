// The Tide Ledger — game logic.
// One room, three chained locks, every clue written on the room itself:
//   ① keypad safe   — code is the circled highest tide (and the stopped clock): 04:17
//   ② chained door  — the brass key inside the safe
//   ③ tide-wheel    — oil it, fit the crank, turn gull → anchor → star (045°/180°/270°)
// The tide rises the whole time; wrong codes let the sea in faster.
import { drawRoom, box, txt, rr, W, H } from './art.js';

const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const SAFE_CODE = '0417', BEARINGS = [45, 180, 270], NAMES = ['GULL 🕊️', 'ANCHOR ⚓', 'STAR ⭐'];
const ITEMS = {
  key:   { ico: '🗝️', name: 'brass key' },
  crank: { ico: '🔩', name: 'crank handle' },
  oil:   { ico: '🛢️', name: 'oil can' },
  note:  { ico: '🧾', name: 'keeper’s note' },
};

let S;
function fresh() {
  return {
    t0: performance.now(), left: 600, tide: 0.03, over: false, won: false,
    safeOpen: false, tookSafe: false, chainOpen: false, dialOpen: false,
    inv: [], sel: null, panel: null, code: '', dial: 0, bearingStep: 0,
    oiled: false, cranked: false, hints: 3, wrong: 0, hover: null, frozen: false,
    log: 'The harbour office door slammed behind you. The tide gauge is climbing — get out before the room floods.',
  };
}
S = fresh();

// ---------- tiny synth: clicks, clunks, chimes, splashes (no audio files) ----------
let AC = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.06, slide = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(freq + slide, 30), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* silent is fine */ }
}
const sfx = {
  click: () => beep(660, 0.05, 'triangle'),
  key:   () => beep(880 + Math.random() * 120, 0.06, 'square', 0.03),
  bad:   () => { beep(160, 0.25, 'sawtooth', 0.05, -70); beep(320, 0.3, 'sine', 0.04, -180); },
  good:  () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.07), i * 95)),
  clunk: () => beep(110, 0.18, 'square', 0.07, -40),
  win:   () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.08), i * 140)),
};

// ---------- HUD ----------
function locksOpen() { return (S.safeOpen ? 1 : 0) + (S.chainOpen ? 1 : 0) + (S.dialOpen ? 1 : 0); }
function score() {
  return Math.max(0, Math.round(S.left) * 10 + locksOpen() * 500
    - (3 - S.hints) * 150 - S.wrong * 100);
}
function objective() {
  if (S.won) return 'You are out. Dawn over the harbour — the ledger stays dry.';
  if (S.over) return 'The room flooded. Restart and read the walls faster.';
  if (!S.safeOpen) return 'Open lock ①, the keypad safe. Its code is written on this room — look for the hour the sea comes highest.';
  if (!S.tookSafe) return 'Take the brass key and crank handle from the safe.';
  if (!S.chainOpen) return 'Unlock lock ②: use the brass key on the chained door (click the padlock).';
  if (!S.oiled && !S.inv.includes('oil')) return 'Lock ③, the tide-wheel, is rusted stiff. Find oil — search the bookshelf.';
  if (!S.oiled) return 'Oil the tide-wheel (click it with the oil can), then fit the crank handle.';
  if (!S.cranked) return 'Fit the crank handle onto the tide-wheel.';
  return `Turn the tide-wheel home: gull, anchor, star. Next bearing: ${NAMES[S.bearingStep]} ${String(BEARINGS[S.bearingStep]).padStart(3, '0')}° — click the wheel.`;
}
function renderHud() {
  const m = Math.floor(S.left / 60), s = Math.floor(S.left % 60);
  $('clock').textContent = `${m}:${String(s).padStart(2, '0')}`;
  $('clock').style.color = S.left < 90 ? '#ff8a7a' : '';
  $('locks').querySelector('b').textContent =
    [S.safeOpen, S.chainOpen, S.dialOpen].map(o => o ? '✓' : '🔒').join('');
  $('locks').querySelector('span').textContent = `locks ${locksOpen()} / 3`;
  $('tidefill').style.width = `${Math.min(100, S.tide * 100)}%`;
  $('score').textContent = score().toLocaleString('en-US');
  $('objective').textContent = objective();
  $('log').textContent = S.log;
  $('hint').textContent = `💡 Hint (${S.hints})`;
  const inv = $('inv'); inv.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const id = S.inv[i], d = document.createElement('div');
    d.className = 'slot' + (id ? ' full' : '') + (S.sel === id && id ? ' sel' : '');
    d.innerHTML = id ? `<span class="ico">${ITEMS[id].ico}</span>${ITEMS[id].name}`
                     : `<span class="ico">·</span>empty`;
    if (id) d.onclick = () => { S.sel = S.sel === id ? null : id; sfx.click();
      S.log = S.sel ? `${ITEMS[id].ico} ${ITEMS[id].name} in hand — click where to use it.` : 'Put away.';
      renderHud(); };
    inv.appendChild(d);
  }
}
function say(msg) { S.log = msg; renderHud(); }
function give(id) { if (!S.inv.includes(id)) S.inv.push(id); }

// ---------- hotspots: 26 things to search in one frame ----------
const SPOTS = [
  { id: 'window', x: 84, y: 52, w: 252, h: 306, label: 'arched window — sea & lighthouse',
    act: () => say('Through the glass: the lighthouse sweeping, the sea already over the harbour steps. The window is barred with harbour iron — no way out but the door.') },
  { id: 'chart', x: 378, y: 62, w: 158, h: 238, label: 'tide table — one row circled in red',
    act: () => { S.panel = 'chart'; sfx.click(); } },
  { id: 'clock', x: 560, y: 56, w: 124, h: 140, label: 'wall clock — stopped',
    act: () => say('The clock stopped when the door slammed: 4:17. The keeper always said the sea keeps that hour.') },
  { id: 'safe', x: 552, y: 208, w: 166, h: 154, label: 'LOCK ① harbour safe — keypad',
    act: () => {
      if (S.safeOpen && !S.tookSafe) {
        S.tookSafe = true; give('key'); give('crank'); sfx.good();
        say('Inside the safe: a brass key 🗝️ and a crank handle 🔩. Both pocketed. The chained door is next.');
      } else if (S.safeOpen) say('The safe is empty but for a smell of tar and old coins.');
      else { S.panel = 'keypad'; S.code = ''; sfx.click(); }
    } },
  { id: 'paintings', x: 718, y: 56, w: 282, h: 112, label: 'three paintings — gull, anchor, star',
    act: () => say('Three harbour paintings, a bearing painted under each: GULL 🕊️ NE 045°, ANCHOR ⚓ S 180°, STAR ⭐ W 270°. The ledger says: turn her home in that order.') },
  { id: 'shelf', x: 716, y: 206, w: 196, h: 272, label: 'bookshelf — ledgers & harbour junk',
    act: () => {
      if (!S.inv.includes('oil') && !S.oiled) {
        give('oil'); sfx.good();
        say('Between “Tides 1901” and a jar of screws: an oil can 🛢️, still half full. Pocketed.');
      } else say('Forty years of tide ledgers, a compass that points at the door, and a candle burned to a stub.');
    } },
  { id: 'desk', x: 56, y: 400, w: 372, h: 150, label: 'keeper’s desk — open ledger',
    act: () => { S.panel = 'ledger'; sfx.click(); } },
  { id: 'rug', x: 444, y: 508, w: 392, h: 116, label: 'compass-rose rug — and a cat',
    act: () => say('A compass rose woven into the rug: N up, E right, S down, W left — bearings run clockwise from north. The harbour cat sleeps through the flood alarm. Typical.') },
  { id: 'door', x: 1036, y: 64, w: 196, h: 150, label: 'the only door — porthole',
    act: () => say(S.dialOpen ? 'Dawn, gulls, and dry stone. Out you go.'
      : 'Through the porthole: harbour steps, already underwater. The door itself is sound oak — its locks are the problem.') },
  { id: 'chain', x: 1030, y: 272, w: 208, h: 110, label: 'LOCK ② chain & brass padlock',
    act: () => {
      if (S.chainOpen) return say('The chain lies in the floodwater, done with.');
      if (!S.inv.includes('key'))
        return say('A harbour chain and a brass padlock, LOCK ②. It wants a brass key — the safe probably keeps one.');
      S.chainOpen = true; S.sel = null; sfx.clunk(); setTimeout(() => sfx.good(), 160);
      say('🗝️ The brass key turns sweetly. Chain off — LOCK ② open! Only the tide-wheel still holds the door.');
    } },
  { id: 'dial', x: 1064, y: 382, w: 140, h: 170, label: 'LOCK ③ tide-wheel dial',
    act: () => {
      if (S.dialOpen) return say('The tide-wheel rests at its last bearing, the door wide to the dawn.');
      if (!S.chainOpen) return say('The tide-wheel, LOCK ③ — but the chain still crosses the door. One lock at a time.');
      S.panel = 'dial'; sfx.click();
    } },
  { id: 'gauge', x: 966, y: 176, w: 58, h: 280, label: 'tide gauge board',
    act: () => say(`The gauge board: floodwater at ${(S.tide * 2.4).toFixed(1)} m and climbing. At 2.4 m the ledgers — and you — are done.` ) },
  { id: 'valve', x: 646, y: 22, w: 66, h: 58, label: 'ceiling pipe valve',
    act: () => say('The valve feeds the harbour pump. It turns, gurgles… and the tide outside does not care. The sea is bigger than plumbing.') },
  { id: 'barrel', x: 14, y: 536, w: 84, h: 100, label: 'fish barrel',
    act: () => say('Salt fish for the winter. If the room floods, they will be the only ones pleased.') },
  { id: 'crate', x: 934, y: 506, w: 96, h: 122, label: 'crate & basket',
    act: () => say('Rope, corks, a net-mending needle, and a basket of yesterday’s mussels. Nothing that opens locks.') },
  { id: 'lantern', x: 596, y: 34, w: 92, h: 84, label: 'hanging lantern',
    act: () => say('The lantern sways with the building as waves shoulder the harbour wall. It will burn till dawn, flood or not.') },
];

// ---------- panels (close-ups), drawn on the canvas ----------
let buttons = [];
function panelBase(title, sub) {
  ctx.fillStyle = 'rgba(4,10,17,.72)'; ctx.fillRect(0, 0, W, H);
  box(ctx, 340, 66, 600, 508, '#122336', '#b08a3e', 16);
  box(ctx, 352, 78, 576, 484, null, '#3d5a74', 12);
  txt(ctx, title, 640, 116, 30, '#f2d492', 'center', 'Georgia,serif', true);
  txt(ctx, sub, 640, 148, 15.5, '#9fc3d8');
  buttons = [{ x: 884, y: 84, w: 40, h: 40, label: '✕', act: closePanel }];
  txt(ctx, '✕', 904, 105, 22, '#ffd97a');
}
function closePanel() { S.panel = null; sfx.click(); renderHud(); }
function btn(x, y, w, h, label, act, hot = false) {
  box(ctx, x, y, w, h, hot ? '#2f567c' : '#1a3049', '#b08a3e', 10);
  txt(ctx, label, x + w / 2, y + h / 2 + 1, h > 52 ? 26 : 19, '#ffe9b0', 'center', 'Georgia,serif', true);
  buttons.push({ x, y, w, h, act });
}
function drawKeypad() {
  panelBase('LOCK ① — HARBOUR SAFE', 'four digits. The room itself keeps the hour the sea comes highest.');
  for (let i = 0; i < 4; i++) {
    box(ctx, 500 + i * 76, 176, 62, 74, '#0a141f', '#b08a3e', 10);
    txt(ctx, S.code[i] || '·', 531 + i * 76, 214, 44, '#bfeef7', 'center', 'Georgia,serif', true);
  }
  '123456789'.split('').forEach((d, i) =>
    btn(492 + (i % 3) * 104, 272 + Math.floor(i / 3) * 76, 92, 64, d, () => typeDigit(d)));
  btn(492, 500, 92, 56, 'C', () => { S.code = ''; sfx.click(); });
  btn(596, 500, 92, 56, '0', () => typeDigit('0'));
  btn(700, 500, 92, 56, '⌫', () => { S.code = S.code.slice(0, -1); sfx.click(); });
}
function typeDigit(d) {
  if (S.code.length >= 4) return;
  S.code += d; sfx.key();
  if (S.code.length === 4) {
    if (S.code === SAFE_CODE) {
      S.safeOpen = true; S.panel = null; sfx.clunk(); setTimeout(() => sfx.good(), 180);
      say('04:17 — the hour of highest water. The safe swings open: a brass key and a crank handle inside. LOCK ① open!');
    } else {
      S.wrong++; S.left = Math.max(0, S.left - 30); S.code = ''; sfx.bad();
      say('Wrong code — the safe buzzes and somewhere a sluice sighs open. The sea comes in faster (−30s). Read the room again.');
    }
  }
  renderHud();
}
function drawDial() {
  panelBase('LOCK ③ — THE TIDE-WHEEL',
    S.oiled ? (S.cranked ? 'turn her home: gull, anchor, star — set each bearing, then SET'
                         : 'oiled and smooth. It still wants its crank handle fitted.')
            : 'rusted stiff with harbour salt. It will not turn dry.');
  const cx = 520, cy = 356, r = 128;
  ctx.beginPath(); ctx.arc(cx, cy, r + 16, 0, 7); ctx.fillStyle = '#0a141f'; ctx.fill();
  ctx.strokeStyle = '#b08a3e'; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, big = i % 6 === 0;
    ctx.strokeStyle = big ? '#ffd97a' : '#5f7d94'; ctx.lineWidth = big ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * (r - 16), cy - Math.cos(a) * (r - 16));
    ctx.lineTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r); ctx.stroke();
    if (big) txt(ctx, ['N 000', 'E 090', 'S 180', 'W 270'][i / 6],
      cx + Math.sin(a) * (r + 34), cy - Math.cos(a) * (r + 34), 15, '#bfeef7', 'center', 'Georgia,serif', true);
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(S.dial * Math.PI / 180);
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#d9b45c'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r + 26); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -r + 18, 12, 0, 7); ctx.fillStyle = '#d9b45c'; ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fillStyle = '#8a6d3b'; ctx.fill();
  txt(ctx, '▲', cx, cy - r - 24, 22, '#ff7a6b');
  txt(ctx, `${String(S.dial).padStart(3, '0')}°`, 800, 528, 30, '#bfeef7', 'center', 'Georgia,serif', true);
  // right column: state + controls
  const rx = 720;
  txt(ctx, S.oiled ? '🛢️ oiled ✓' : '🛢️ dry & rusted', rx + 80, 196, 18, S.oiled ? '#37d99a' : '#ff8a7a', 'center', 'Georgia,serif', true);
  txt(ctx, S.cranked ? '🔩 crank fitted ✓' : '🔩 no crank fitted', rx + 80, 226, 18, S.cranked ? '#37d99a' : '#ff8a7a', 'center', 'Georgia,serif', true);
  NAMES.forEach((n, i) => {
    const done = i < S.bearingStep, next = i === S.bearingStep;
    txt(ctx, `${done ? '✓' : next ? '➤' : '·'} ${n} ${String(BEARINGS[i]).padStart(3, '0')}°`,
      rx + 80, 264 + i * 30, 18, done ? '#37d99a' : next ? '#ffd97a' : '#7fa3ba', 'center', 'Georgia,serif', true);
  });
  if (!S.oiled) btn(rx, 368, 160, 54, '🛢️ Oil it', () => {
    if (!S.inv.includes('oil')) { sfx.bad(); return say('No oil in your pockets — search the bookshelf.'); }
    S.oiled = true; S.inv = S.inv.filter(i => i !== 'oil'); sfx.clunk();
    say('Oil worked into the hub. The tide-wheel sighs and loosens. Now fit the crank.'); renderHud();
  }, true);
  else if (!S.cranked) btn(rx, 368, 160, 54, '🔩 Fit crank', () => {
    if (!S.inv.includes('crank')) { sfx.bad(); return say('The crank handle is still in the safe.'); }
    S.cranked = true; S.inv = S.inv.filter(i => i !== 'crank'); sfx.clunk();
    say('Crank fitted. Turn her home: gull 045°, anchor 180°, star 270°.'); renderHud();
  }, true);
  else {
    btn(rx - 8, 356, 82, 54, '−15°', () => turn(-15));
    btn(rx + 86, 356, 82, 54, '+15°', () => turn(15));
    btn(rx - 8, 422, 176, 58, `SET ${NAMES[S.bearingStep].split(' ')[0]}`, setBearing, true);
  }
}
function turn(d) { S.dial = (S.dial + d + 360) % 360; sfx.click(); }
function setBearing() {
  if (S.dial === BEARINGS[S.bearingStep]) {
    sfx.clunk(); S.bearingStep++;
    if (S.bearingStep >= 3) {
      S.dialOpen = true; S.panel = 'win'; S.won = true; S.over = true; sfx.win();
      say('Star bearing set — bolts draw back, the tide-wheel spins free, and the door opens on the dawn. You are out!');
    } else { sfx.good(); say(`${NAMES[S.bearingStep - 1]} bearing holds with a deep clunk. Next: ${NAMES[S.bearingStep]} ${String(BEARINGS[S.bearingStep]).padStart(3, '0')}°.`); }
  } else {
    S.wrong++; S.left = Math.max(0, S.left - 30); sfx.bad();
    say(`The wheel grinds and a sluice sighs — wrong bearing (−30s). The paintings keep the order: gull, anchor, star.`);
  }
  renderHud();
}
function drawChart() {
  panelBase('THE TIDE TABLE', 'pinned by the window, in plain sight all along. One row is circled in red.');
  box(ctx, 470, 176, 340, 330, '#e9dcba', '#8a6d3b', 6);
  txt(ctx, 'TIDE TABLE', 640, 208, 27, '#4a3418', 'center', 'Georgia,serif', true);
  txt(ctx, '· harbour office · highest water circled ·', 640, 236, 14.5, '#7a5c2e');
  [['00:12', '1.2 m'], ['01:40', '2.0 m'], ['02:55', '2.9 m'],
   ['04:17', '4.8 m'], ['05:30', '3.6 m'], ['07:02', '1.8 m']].forEach(([tm, ht], i) => {
    const y = 276 + i * 36, hot = i === 3;
    if (hot) { ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(640, y, 128, 19, -0.03, 0, 7); ctx.stroke(); }
    txt(ctx, tm, 576, y, 23, hot ? '#c0392b' : '#4a3418', 'center', 'Georgia,serif', hot);
    txt(ctx, ht, 700, y, 23, hot ? '#c0392b' : '#4a3418', 'center', 'Georgia,serif', hot);
  });
  txt(ctx, 'the stopped clock keeps the same hour: 4:17', 640, 540, 16, '#9fc3d8');
}
function drawLedger() {
  panelBase('THE KEEPER’S LEDGER', 'last entry, in a careful hand — and a note tucked inside.');
  box(ctx, 430, 180, 420, 300, '#e9dcba', '#8a6d3b', 6);
  ctx.strokeStyle = '#b39b5e'; ctx.beginPath(); ctx.moveTo(640, 180); ctx.lineTo(640, 480); ctx.stroke();
  txt(ctx, '“If the door locks you in,', 535, 226, 18, '#4a3418');
  txt(ctx, 'read the room, not your fear.', 535, 254, 18, '#4a3418');
  txt(ctx, 'The safe keeps the hour', 535, 292, 18, '#4a3418');
  txt(ctx, 'the sea comes highest.', 535, 320, 18, '#4a3418');
  txt(ctx, 'Turn her home:', 535, 366, 19, '#4a3418', 'center', 'Georgia,serif', true);
  txt(ctx, 'gull, anchor, star.”', 535, 396, 19, '#4a3418', 'center', 'Georgia,serif', true);
  txt(ctx, '🕊️ 045°   ⚓ 180°   ⭐ 270°', 745, 250, 19, '#4a3418', 'center', 'Georgia,serif', true);
  txt(ctx, 'oil the wheel first —', 745, 306, 17, '#4a3418');
  txt(ctx, 'she rusts every winter.', 745, 332, 17, '#4a3418');
  txt(ctx, '— M. Vane, keeper', 745, 392, 16, '#7a5c2e');
  if (!S.inv.includes('note')) btn(560, 502, 160, 50, '🧾 Take note', () => {
    give('note'); sfx.good(); say('Keeper’s note pocketed: safe = highest-water hour; wheel = gull, anchor, star; oil first.'); renderHud();
  }, true);
}
function drawEnd(win) {
  panelBase(win ? '🌅 YOU ARE OUT — DAWN!' : '🌊 THE ROOM FLOODED',
    win ? 'three locks, one room, every clue in plain sight' : 'the ledgers float. The cat, somehow, is dry.');
  const rows = [
    ['⏱️ time to spare', `${Math.floor(S.left / 60)}:${String(Math.floor(S.left % 60)).padStart(2, '0')}  × 10 = ${Math.round(S.left) * 10}`],
    ['🔓 locks opened', `${locksOpen()} / 3  × 500 = ${locksOpen() * 500}`],
    ['💡 hints used', `${3 - S.hints}  × −150 = ${-(3 - S.hints) * 150}`],
    ['🌊 wrong codes', `${S.wrong}  × −100 = ${-S.wrong * 100}`],
  ];
  rows.forEach(([a, b], i) => {
    txt(ctx, a, 470, 226 + i * 52, 21, '#cfe3ee', 'left');
    txt(ctx, b, 812, 226 + i * 52, 21, '#ffe9b0', 'right', 'Georgia,serif', true);
  });
  ctx.strokeStyle = '#b08a3e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(450, 436); ctx.lineTo(830, 436); ctx.stroke();
  txt(ctx, 'SCORE', 470, 472, 26, '#f2d492', 'left', 'Georgia,serif', true);
  txt(ctx, score().toLocaleString('en-US'), 812, 472, 34, '#ffd97a', 'right', 'Georgia,serif', true);
  btn(560, 506, 160, 52, '↻ Play again', restart, true);
}
function restart() { S = fresh(); sfx.click(); renderHud(); }

// ---------- input ----------
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
cv.addEventListener('mousemove', e => {
  const p = toGame(e), tip = $('tip');
  S.hover = S.panel ? null : SPOTS.find(s => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) || null;
  if (S.hover) {
    tip.style.display = 'block'; tip.textContent = S.hover.label;
    const r = cv.getBoundingClientRect();
    tip.style.left = `${e.clientX - r.left + 14}px`; tip.style.top = `${e.clientY - r.top + 10}px`;
  } else tip.style.display = 'none';
});
cv.addEventListener('click', e => {
  const p = toGame(e);
  if (S.panel) {
    const b = [...buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (b) b.act();
    return;
  }
  if (S.over) return;
  const s = SPOTS.find(s => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h);
  if (s) { s.act(); renderHud(); }
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.panel && S.panel !== 'win' && S.panel !== 'lose') closePanel();
  else if (S.panel === 'keypad' && /^[0-9]$/.test(e.key)) typeDigit(e.key);
  else if (S.panel === 'keypad' && e.key === 'Backspace') S.code = S.code.slice(0, -1);
  else if (S.panel === 'dial' && S.cranked && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
    turn(e.key === 'ArrowLeft' ? -15 : 15);
  else if (S.panel === 'dial' && S.cranked && e.key === 'Enter') setBearing();
});
$('hint').onclick = () => {
  if (S.hints <= 0) return say('No hints left — the room itself is the hint sheet. Chart, clock, paintings, ledger.');
  S.hints--; sfx.click();
  say('💡 ' + (!S.safeOpen ? 'The safe code is a time of day: the circled row on the tide table, the hour on the stopped clock.'
    : !S.chainOpen ? 'Brass key from the safe, straight onto the padlock.'
    : !S.oiled ? 'Oil can: bookshelf, middle shelf, between the ledgers.'
    : !S.cranked ? 'Fit the crank handle from the safe onto the oiled wheel.'
    : 'Bearings clockwise from north: gull NE 045°, anchor S 180°, star W 270°.'));
  renderHud();
};
$('restart').onclick = restart;

// ---------- screenshot staging (?shot=cover|keypad|dial|win) ----------
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  S.frozen = true;
  if (shot === 'cover') {
    Object.assign(S, { left: 462, tide: 0.34, safeOpen: true, tookSafe: true,
      inv: ['key', 'crank', 'oil'], hover: SPOTS.find(s => s.id === 'chain') });
    S.log = 'Safe open at 04:17 — brass key, crank and oil in hand. The chained door is next; the tide is at your ankles.';
  } else if (shot === 'keypad') {
    Object.assign(S, { left: 541, tide: 0.16, panel: 'keypad', code: '041' });
    S.log = 'Lock ①: the circled tide row and the stopped clock agree — 04:17.';
  } else if (shot === 'dial') {
    Object.assign(S, { left: 318, tide: 0.52, safeOpen: true, tookSafe: true, chainOpen: true,
      oiled: true, cranked: true, dial: 180, bearingStep: 1, panel: 'dial', inv: ['note'] });
    S.log = 'Chain off, wheel oiled and cranked. Gull 045° holds — now anchor, due south.';
  } else if (shot === 'win') {
    Object.assign(S, { left: 274, tide: 0.61, safeOpen: true, tookSafe: true, chainOpen: true,
      dialOpen: true, oiled: true, cranked: true, dial: 270, bearingStep: 3,
      won: true, over: true, panel: 'win', inv: ['note'] });
    S.log = 'Star bearing set — the door opens on the dawn. You are out!';
  }
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  if (!S.frozen && !S.over) {
    S.left -= dt;
    S.tide = Math.min(1, 0.03 + (1 - S.left / 600) * 0.97);
    if (S.left <= 0) {
      S.left = 0; S.over = true; S.panel = 'lose'; sfx.bad();
      say('The water reaches the ledger shelf. The room, the locks and the cat win this round.');
    }
    renderHud();
  }
  drawRoom(ctx, S, now / 1000);
  buttons = [];
  if (S.panel === 'keypad') drawKeypad();
  else if (S.panel === 'dial') drawDial();
  else if (S.panel === 'chart') drawChart();
  else if (S.panel === 'ledger') drawLedger();
  else if (S.panel === 'win') drawEnd(true);
  else if (S.panel === 'lose') drawEnd(false);
  requestAnimationFrame(frame);
}
renderHud();
requestAnimationFrame(frame);
