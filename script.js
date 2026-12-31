const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const mapCtx = document.getElementById('map').getContext('2d');
const hud = document.getElementById('hud'), msg = document.getElementById('msg');
const T = 16;              // kích thước 1 ô (pixel)
const SCALE = 3;           // độ phóng to
const KEY = 'daoPhaLe3';

// ---------- LƯU / TẢI ----------
function newState() {
  return { seed: 2027, /* chung cho mọi người */ x: 0, y: 0, hp: 10,
           wood: 0, stone: 0, berry: 2, dead: {}, awake: {}, kills: {}, items: {}, sword: false, time: 0, removed: [] };
}
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const S = saved || newState();
const removed = new Set(S.removed);
function save() { // lưu trên máy; players.js gửi bản này lên máy chủ
  if (!account) return; // chưa đăng nhập thì không ghi gì
  S.removed = [...removed];
  store.set(account.localKey, JSON.stringify(S));
}
// Nạp tiến độ của tài khoản sau khi đăng nhập
function loadProgress(data) {
  Object.assign(S, newState(), data);
  removed.clear(); S.removed.forEach(k => removed.add(k));
  mobs = []; shots = []; others = {}; myFight = null;
  if (!canStand(S.x, S.y)) findStart();
}

// ---------- TẠO THẾ GIỚI (vô tận) ----------
function rand(x, y, s = 0) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(S.seed + s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, size, s) {
  const gx = Math.floor(x / size), gy = Math.floor(y / size);
  let fx = x / size - gx, fy = y / size - gy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = rand(gx, gy, s), b = rand(gx + 1, gy, s), c = rand(gx, gy + 1, s), d = rand(gx + 1, gy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const crystals = () => Object.keys(S.dead).length;
const center = (x, y) => Math.hypot(x, y) < 5;
const arena = (x, y) => center(x, y) ? { ground: 'rock' } : BOSSES.find(b => Math.hypot(x - b.x, y - b.y) < 8);
// Mỗi hướng là một vùng đất riêng
function region(x, y) {
  if (Math.hypot(x, y) < 25) return null;
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'forest' : 'rock') : (y > 0 ? 'sand' : 'snow');
}
function ground(x, y) {
  const a = arena(x, y);
  if (a) return a.ground;
  const g = terrain(x, y), r = region(x, y);
  // lối đi bắc qua nước để luôn tới được boss
  const path = Math.abs(x) < 2 || Math.abs(y) < 2 || (x > 0 && Math.abs(x + y) < 3);
  if (g === 'water') return path ? 'sand' : g;
  return r || g;
}
function terrain(x, y) {
  const h = noise(x, y, 24, 1) * 0.7 + noise(x, y, 7, 2) * 0.3;
  if (h < 0.34) return 'water';
  if (h < 0.39) return 'sand';
  if (h > 0.74) return 'snow';
  if (h > 0.64) return 'rock';
  return noise(x, y, 14, 3) > 0.6 ? 'forest' : 'grass';
}
function object(x, y) {
  if (removed.has(x + ',' + y) || arena(x, y)) return null;
  const g = ground(x, y), r = rand(x, y, 9);
  if (g === 'water') return null;
  if (g === 'sand' && r < 0.02) return 'bush';
  if (g === 'forest' && r < 0.25) return 'tree';
  if (g === 'grass') return r < 0.03 ? 'tree' : r < 0.05 ? 'bush' : r < 0.06 ? 'stone' : null;
  if ((g === 'rock' || g === 'snow') && r < 0.12) return 'stone';
  return null;
}
const blocked = (px, py) => {
  const x = Math.floor(px / T), y = Math.floor(py / T), o = object(x, y);
  return ground(x, y) === 'water' || (o && o !== 'crystal');
};
const canStand = (px, py) => Math.hypot(px - 8, py - 8) > 15 && [[-5, 0], [5, 0], [-5, 6], [5, 6]].every(([a, b]) => !blocked(px + a, py + b));

// ---------- VẼ PIXEL ----------
const COLORS = { water: ['#29adff', '#73c8ff'], sand: ['#ffd9a0', '#e8b878'], grass: ['#3fb950', '#2e9e45'],
                 forest: ['#1f7a4d', '#17643e'], rock: ['#8b8f9e', '#6f7385'], snow: ['#eef4ff', '#c9d8f0'] };
function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function drawTile(x, y, sx, sy, now) {
  const g = ground(x, y), [base, detail] = COLORS[g];
  rect(sx, sy, T, T, base);
  const shift = g === 'water' ? Math.floor(now / 500) : 0;
  for (let i = 0; i < 3; i++)
    rect(sx + (Math.floor(rand(x, y, i + 20) * 13) + shift) % 13, sy + rand(x, y, i + 30) * 14, g === 'water' ? 3 : 2, 1, detail);
  const r = rand(x, y, 50), px = sx + 3 + Math.floor(rand(x, y, 51) * 9), py = sy + 4 + Math.floor(rand(x, y, 52) * 8);
  if (g === 'grass' && r < 0.12) { rect(px, py, 1, 4, '#1f7a4d'); rect(px - 1, py - 2, 3, 3, r < 0.04 ? '#ff77a8' : r < 0.08 ? '#ffec27' : '#fff1e8'); }
  else if ((g === 'grass' || g === 'forest') && r < 0.4) { rect(px, py, 1, 3, '#5fd36a'); rect(px + 2, py + 1, 1, 2, '#5fd36a'); }
  if ((g === 'sand' || g === 'rock') && r < 0.1) { rect(px, py, 3, 2, '#7a6f68'); rect(px, py, 2, 1, '#e0d6cc'); }
  if (g === 'snow' && r < 0.15) rect(px, py, 1, 1, '#fff');
  if (g === 'water' && ground(x, y - 1) !== 'water') rect(sx, sy, T, 2, '#fff1e8');
}
function drawObject(o, x, y, g) {
  rect(x + 2, y + 13, 13, 3, '#0004');
  if (o === 'bush' && g === 'sand') { rect(x + 6, y - 1, 4, 16, '#168a4a'); rect(x + 2, y + 4, 3, 6, '#168a4a'); rect(x + 11, y + 2, 3, 6, '#168a4a'); rect(x + 7, y - 3, 2, 2, '#ff004d'); rect(x + 7, y + 2, 1, 10, '#5fd36a'); return; }
  if (o === 'tree' && g === 'snow') { rect(x + 6, y + 10, 4, 6, '#5a3520'); [[1, 7, 14], [3, 2, 10], [5, -3, 6]].forEach(([a, b, w]) => { rect(x + a, y + b, w, 5, '#1d5c4a'); rect(x + a, y + b, w, 1, '#fff'); }); return; }
  if (o === 'tree') { rect(x + 6, y + 9, 4, 7, '#7e4a2b'); rect(x + 1, y + 1, 14, 9, '#0f5c36'); rect(x + 3, y - 4, 10, 6, '#168a4a'); rect(x + 4, y - 2, 3, 2, '#5fd36a'); }
  if (o === 'stone') { rect(x + 2, y + 6, 12, 8, '#5f6375'); rect(x + 4, y + 4, 8, 3, '#9a9fb0'); rect(x + 4, y + 7, 3, 2, '#c2c3c7'); }
  if (o === 'bush') { rect(x + 2, y + 5, 12, 9, '#168a4a'); [[4, 7], [10, 8], [7, 11]].forEach(p => rect(x + p[0], y + p[1], 2, 2, '#ff004d')); }
  if (o === 'crystal') { rect(x + 6, y + 2, 4, 12, '#ff77a8'); rect(x + 4, y + 5, 8, 6, '#ff77a8'); rect(x + 7, y + 4, 2, 5, '#fff1e8'); }
}
function drawPlayer(x, y, step, look = { face, swing, sword: S.sword, color: '#ff004d' }) {
  const { face, swing, sword, color } = look;
  rect(x - 6, y + 6, 12, 2, '#0005');
  rect(x - 4, y + 3, 3, 4 - step, '#1d2b53'); rect(x + 1, y + 3, 3, 3 + step, '#1d2b53');
  rect(x - 5, y - 3, 10, 7, color); rect(x - 5, y + 1, 10, 1, '#ffec27'); rect(x - 7, y - 2, 2, 5, '#ffccaa'); rect(x + 5, y - 2, 2, 5, '#ffccaa');
  rect(x - 4, y - 10, 8, 7, '#ffccaa'); rect(x - 5, y - 12, 10, 4, '#7e2553');
  if (face.y >= 0) { rect(x - 3 + face.x * 2, y - 7, 2, 2, '#000'); rect(x + 1 + face.x * 2, y - 7, 2, 2, '#000'); }
  if (sword) rect(x + 6, y - 8, 2, 11, '#c2c3c7');
  if (swing > 0) rect(x + face.x * 12 - 4, y + face.y * 12 - 4, 8, 8, '#fff9');
}

// ---------- NGƯỜI CHƠI & QUÁI ----------
const keys = {};
let face = { x: 0, y: 1 }, swing = 0, hurt = 0, mobs = [], msgTime = 0, spawnTimer = 0;
function say(text, sec = 3) { msg.textContent = text; msg.hidden = false; msgTime = sec; }
function findStart() {
  for (let r = 0; r < 500; r++) for (let a = 0; a < 8; a++) {
    const x = Math.round(Math.cos(a * Math.PI / 4) * r) * T + 8, y = Math.round(Math.sin(a * Math.PI / 4) * r) * T + 8;
    if (canStand(x, y)) { S.x = x; S.y = y; return; }
  }
}
if (!saved) findStart();
const night = () => (1 - Math.cos(Date.now() / 1000 / 120 * Math.PI * 2)) / 2; // 1 ngày = 120 giây

function damage() { return 1 + (S.sword ? 2 : 0) + (S.items.axe ? 2 : 0); }
let shots = [];
function hit(m, d) {
  if (m.hp <= 0) return;
  if (m.boss) { m.dealt = (m.dealt || 0) + d; myFight = { id: m.boss.id, dmg: m.dealt, at: now_() }; settle(m); return; }
  m.hp -= d;
  if (m.hp > 0) return;
  {
    S.kills[m.type] = (S.kills[m.type] || 0) + 1;
    if (Math.random() < 0.25) { S.berry++; say('Quái rơi 1 quả.'); }
  }
}
// Sát thương của đồng đội đang đánh cùng boss cũng được tính
function settle(m) {
  m.hp = m.boss.hp - (m.dealt || 0) - teamDamage(m.boss.id);
  if (m.hp > 0 || S.dead[m.boss.id]) return;
  S.dead[m.boss.id] = true; S.items[m.boss.reward] = true; S.hp = 10; shots = [];
  say(crystals() === 5 ? 'Đủ 5 pha lê! Về cột đá giữa đảo và nhấn G.' : `Hạ ${m.boss.name}! +1 pha lê. Nhận: ${m.boss.loot}`, 8);
  save();
}
function offer() {
  if (S.won) return say('Bạn đã phá đảo rồi!');
  if (Math.hypot(S.x - 8, S.y - 8) > 40) return say('Hãy đứng sát cột đá ở giữa đảo.');
  if (crystals() < 5) return say(`Cột đá cần 5 pha lê (${crystals()}/5).`);
  S.won = Math.round(S.time); save(); showWin();
}
function attack() {
  if (swing > 0) return;
  swing = 0.25;
  const hx = S.x + face.x * 14, hy = S.y + face.y * 14;
  for (const m of mobs) if (Math.hypot(m.x - hx, m.y - hy) < (m.boss ? 26 : 16)) hit(m, damage());
  const tx = Math.floor(hx / T), ty = Math.floor(hy / T), o = object(tx, ty);
  if (!o) return;
  removed.add(tx + ',' + ty);
  const k = S.items.axe ? 2 : 1;
  if (o === 'tree') { S.wood += 2 * k; say(`+${2 * k} gỗ`); }
  if (o === 'stone') { S.stone += k; say(`+${k} đá`); }
  if (o === 'bush') { S.berry += 2; say('+2 quả'); }
}
function shoot() {
  if (!S.items.bow) return say('Hạ Chúa Rừng để nhận cung.');
  if (swing > 0) return;
  swing = 0.4;
  shots.push({ x: S.x, y: S.y, vx: face.x * 160, vy: face.y * 160, life: 1, mine: true });
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!playerName) return; // đang nhập tên
  if (k.startsWith('arrow') || k === ' ') e.preventDefault();
  keys[k] = true;
  if (e.repeat) return;
  if (k === ' ') attack();
  if (k === 'f') shoot();
  if (k === 'g') offer();
  if (k === 'e') {
    if (S.berry > 0 && S.hp < 10) { S.berry--; S.hp = Math.min(10, S.hp + 2); say('Hồi 2 máu.'); }
    else say(S.berry ? 'Máu đang đầy.' : 'Hết quả. Hãy đập bụi cây.');
  }
  if (k === 'c') {
    if (S.sword) say('Bạn đã có kiếm.');
    else if (S.wood >= 6 && S.stone >= 3) { S.wood -= 6; S.stone -= 3; S.sword = true; say('Đã chế kiếm!'); }
    else say('Cần 6 gỗ và 3 đá để chế kiếm.');
  }
  if (k === 'n' && confirm('Xóa dữ liệu và tạo thế giới mới?')) {
    loadProgress({}); save(); pushCloud();
  }
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
addEventListener('blur', () => Object.keys(keys).forEach(k => keys[k] = false));

function move(obj, dx, dy) {
  if (canStand(obj.x + dx, obj.y)) obj.x += dx;
  if (canStand(obj.x, obj.y + dy)) obj.y += dy;
}
function wound(d) {
  if (hurt > 0) return;
  S.hp -= S.items.cloak ? Math.ceil(d / 2) : d; hurt = 1;
}
function spawn(type, x, y) {
  if (canStand(x, y)) mobs.push({ type, x, y, hp: MOBS[type].hp });
}
// Boss ngủ cho tới khi làm xong nhiệm vụ
function checkBosses() {
  for (const b of BOSSES) {
    const bx = b.x * T + 8, by = b.y * T + 8;
    if (S.dead[b.id] || Math.hypot(S.x - bx, S.y - by) > 100 || mobs.some(m => m.boss === b)) continue;
    if (!S.awake[b.id]) {
      const n = b.need;
      const have = n.kill ? S.kills[n.kill] || 0 : n.item ? S[n.item] : crystals();
      if (have < n.n) { say(`${b.name} đang ngủ. ${b.quest} (${have}/${n.n})`, 1); continue; }
      if (n.item) S[n.item] -= n.n;
      S.awake[b.id] = true;
    }
    mobs.push({ boss: b, x: bx, y: by, hp: b.hp, t: 2 });
    say(`${b.name} đã thức giấc!`);
  }
}
function bossSkill(m) {
  const b = m.boss, skill = b.skill === 'all' ? ['ring', 'summon', 'charge'][Math.floor(Math.random() * 3)] : b.skill;
  const aim = Math.atan2(S.y - m.y, S.x - m.x);
  if (skill === 'ring') for (let i = 0; i < 8; i++) {
    const a = aim + i * Math.PI / 4;
    shots.push({ x: m.x, y: m.y, vx: Math.cos(a) * 65, vy: Math.sin(a) * 65, life: 2.5, dmg: b.dmg, color: b.color });
  }
  if (skill === 'summon' && mobs.length < 6) { spawn('spider', m.x - 24, m.y); spawn('spider', m.x + 24, m.y); }
  if (skill === 'charge') m.dash = 0.7;
}
function update(dt) {
  S.time += dt; swing -= dt; hurt -= dt; msgTime -= dt; spawnTimer -= dt;
  if (msgTime <= 0) msg.hidden = true;
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  if (dx || dy) {
    face = { x: dx, y: dx ? 0 : dy };
    const sp = (S.items.boots ? 105 : 70) * dt / Math.hypot(dx, dy);
    move(S, dx * sp, dy * sp);
  }
  checkBosses();
  const tx = Math.floor(S.x / T), ty = Math.floor(S.y / T);
  if (spawnTimer <= 0 && !arena(tx, ty) && mobs.length < 6 + night() * 8) {
    spawnTimer = 1.2;
    const a = Math.random() * Math.PI * 2, r = region(tx, ty);
    const local = { snow: 'wolf', forest: 'spider', sand: 'scorpion', rock: 'golemling' }[r];
    spawn(local && Math.random() < 0.75 ? local : 'slime', S.x + Math.cos(a) * 150, S.y + Math.sin(a) * 150);
  }
  for (const m of mobs) {
    const info = m.boss || MOBS[m.type], d = Math.hypot(S.x - m.x, S.y - m.y) || 1;
    let speed = info.speed;
    if (m.boss) {
      m.t -= dt; m.dash -= dt;
      if (m.t <= 0) { m.t = m.hp < m.boss.hp / 2 ? 1.1 : 2; bossSkill(m); }
      if (m.dash > 0) speed = 135;
      settle(m);
    }
    if (d < (m.boss ? 200 : 120)) move(m, (S.x - m.x) / d * speed * dt, (S.y - m.y) / d * speed * dt);
    if (d < (m.boss ? 18 : 10)) wound(info.dmg);
  }
  for (const p of shots) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.mine) {
      const m = mobs.find(m => m.hp > 0 && Math.hypot(m.x - p.x, m.y - p.y) < (m.boss ? 16 : 9));
      if (m) { hit(m, damage()); p.life = 0; }
    } else if (Math.hypot(S.x - p.x, S.y - p.y) < 8) { wound(p.dmg); p.life = 0; }
  }
  shots = shots.filter(p => p.life > 0);
  mobs = mobs.filter(m => m.hp > 0 && Math.hypot(S.x - m.x, S.y - m.y) < 320);
  if (S.hp <= 0) {
    S.hp = 10; S.wood = Math.floor(S.wood / 2); S.stone = Math.floor(S.stone / 2);
    mobs = []; shots = []; findStart(); say('Bạn ngất xỉu, mất nửa số gỗ và đá.', 5);
  }
}

function draw(now) {
  const W = canvas.width, H = canvas.height, cx = Math.round(S.x - W / 2), cy = Math.round(S.y - H / 2);
  const list = [];
  for (let y = Math.floor(cy / T); y <= (cy + H) / T + 1; y++)
    for (let x = Math.floor(cx / T); x <= (cx + W) / T; x++) {
      drawTile(x, y, x * T - cx, y * T - cy, now);
      const o = object(x, y);
      if (o) list.push({ y: y * T + 8, f: () => drawObject(o, x * T - cx, y * T - cy, ground(x, y)) });
    }
  const walking = keys.w || keys.a || keys.s || keys.d || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright;
  if (hurt <= 0 || Math.floor(now / 100) % 2)
    list.push({ y: S.y, f: () => drawPlayer(S.x - cx, S.y - cy, walking ? Math.floor(now / 150) % 2 : 0) });
  for (const m of mobs) list.push({ y: m.y, f: () => {
    const x = m.x - cx, y = m.y - cy, b = Math.floor(now / 300) % 2, k = m.boss ? 3 : 1;
    const c = (m.boss || MOBS[m.type]).color;
    rect(x - 6 * k, y - 3 * k + b, 12 * k, 9 * k - b, c); rect(x - 4 * k, y - 5 * k + b, 8 * k, 2 * k, c);
    rect(x - 3 * k, y - k, 2 * k, 2 * k, '#ff004d'); rect(x + k, y - k, 2 * k, 2 * k, '#ff004d');
    rect(x - 4 * k, y + 4 * k, 8 * k, k, '#0005');
    if (m.type === 'wolf') { rect(x - 5, y - 8, 3, 4, c); rect(x + 2, y - 8, 3, 4, c); rect(x - 2, y + 2, 4, 2, '#333'); }
    if (m.type === 'spider') for (let i = 0; i < 3; i++) { rect(x - 10, y - 2 + i * 3 + b, 4, 1, c); rect(x + 6, y - 2 + i * 3 - b, 4, 1, c); }
    if (m.type === 'scorpion') { rect(x + 5, y - 9, 2, 7, c); rect(x + 2, y - 10, 4, 2, '#ffec27'); rect(x - 10, y, 4, 4, c); }
    if (m.type === 'golemling') { rect(x - 8, y - 1, 3, 7, c); rect(x + 5, y - 1, 3, 7, c); }
    if (m.boss) { rect(x - 24, y - 4 + b * 2, 7, 14, c); rect(x + 17, y - 4 + b * 2, 7, 14, c); rect(x - 7, y + 6, 14, 3, '#000'); for (let i = -6; i < 6; i += 4) rect(x + i, y + 6, 2, 2, '#fff'); }
    if (m.boss) {
      rect(x - 14, y - 16 * k / 2 - 2, 4, 7, '#ff77a8'); // sừng pha lê
      rect(x + 10, y - 26, 4, 7, '#ff77a8');
      rect(x - 20, y - 34, 40, 4, '#000'); rect(x - 20, y - 34, Math.ceil(40 * m.hp / m.boss.hp), 4, '#ff004d');
    }
  } });
  const lit = S.won ? 5 : 0;
  list.push({ y: 8, f: () => {
    const x = 8 - cx, y = 8 - cy;
    rect(x - 18, y + 6, 36, 8, '#4a4e60'); rect(x - 14, y + 2, 28, 6, '#6f7385');
    rect(x - 8, y - 38, 16, 42, '#9a9fb0'); rect(x + 3, y - 38, 5, 42, '#6f7385'); rect(x - 11, y - 43, 22, 6, '#c2c3c7');
    for (let i = 0; i < 5; i++) rect(x - 2, y - 33 + i * 7, 4, 5, i < lit ? '#ff77a8' : '#1d2b53');
    if (lit) rect(x - 3, y - 200, 6, 157, `rgba(255,119,168,${0.4 + 0.3 * Math.sin(now / 200)})`);
  } });
  for (const o of Object.values(others)) {
    o.vx += (o.x - o.vx) * 0.25; o.vy += (o.y - o.vy) * 0.25;
    list.push({ y: o.vy, f: () => {
      const x = o.vx - cx, y = o.vy - cy;
      drawPlayer(x, y, Math.hypot(o.x - o.vx, o.y - o.vy) > 1 ? Math.floor(now / 150) % 2 : 0,
        { face: { x: o.fx, y: o.fy }, swing: o.sw, sword: o.sword, color: '#29adff' });
      ctx.fillStyle = '#fff'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.fillText(o.name, x, y - 15);
    } });
  }
  list.sort((a, b) => a.y - b.y).forEach(i => i.f());
  rect(0, 0, W, H, `rgba(20, 20, 70, ${night() * 0.6})`);
  for (const p of shots) rect(p.x - cx - 2, p.y - cy - 2, 4, 4, p.mine ? '#ffec27' : p.color);
  const t = target();
  if (t) { // mũi tên vàng chỉ hướng boss gần nhất
    const a = Math.atan2(t.y * T - S.y, t.x * T - S.x);
    if (Math.hypot(t.x * T - S.x, t.y * T - S.y) > 120)
      for (let i = 0; i < 4; i++) rect(W / 2 + Math.cos(a) * (28 + i * 3) - 2, H / 2 + Math.sin(a) * (28 + i * 3) - 2, 5 - i, 5 - i, '#ffec27');
  }
}
function drawMap() {
  const tx = Math.floor(S.x / T), ty = Math.floor(S.y / T);
  for (let y = 0; y < 96; y += 2) for (let x = 0; x < 96; x += 2) {
    const wx = tx + x - 48, wy = ty + y - 48;
    mapCtx.fillStyle = COLORS[ground(wx, wy)][0];
    mapCtx.fillRect(x, y, 2, 2);
  }
  for (const b of BOSSES) if (!S.dead[b.id]) { // boss ở xa nằm sát mép bản đồ
    const clamp = v => Math.max(3, Math.min(93, v));
    mapCtx.fillStyle = '#000'; mapCtx.fillRect(clamp(b.x - tx + 48) - 3, clamp(b.y - ty + 48) - 3, 7, 7);
    mapCtx.fillStyle = b.color; mapCtx.fillRect(clamp(b.x - tx + 48) - 2, clamp(b.y - ty + 48) - 2, 5, 5);
  }
  mapCtx.fillStyle = '#fff'; mapCtx.fillRect(Math.max(2, Math.min(92, 48 - tx)), Math.max(2, Math.min(92, 48 - ty)), 3, 6);
  mapCtx.fillStyle = '#29adff';
  for (const o of Object.values(others)) mapCtx.fillRect(o.x / T - tx + 47, o.y / T - ty + 47, 3, 3);
  mapCtx.fillStyle = '#ff004d';
  mapCtx.fillRect(46, 46, 4, 4);
}

// Boss gần nhất; Rồng chỉ được chỉ đường khi đã đủ 4 pha lê
function target() {
  if (crystals() === 5) return S.won ? null : { x: 0, y: 0 };
  return BOSSES.filter(b => !S.dead[b.id] && (b.id !== 'dark' || crystals() >= 4))
    .sort((a, b) => Math.hypot(a.x * T - S.x, a.y * T - S.y) - Math.hypot(b.x * T - S.x, b.y * T - S.y))[0];
}
function questText() {
  return BOSSES.map(b => {
    const n = b.need, have = n.kill ? S.kills[n.kill] || 0 : n.item ? S[n.item] : crystals();
    const state = S.dead[b.id] ? '✔ xong' : S.awake[b.id] ? 'đánh boss!' : `${b.quest} ${Math.min(have, n.n)}/${n.n}`;
    return `${b.dir}: ${state}`;
  }).join('\n');
}
function resize() {
  canvas.width = Math.ceil(innerWidth / SCALE);
  canvas.height = Math.ceil(innerHeight / SCALE);
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);
resize();

let last = performance.now(), slow = 0;
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (playerName) update(dt);
  draw(now);
  const gear = [S.sword && 'kiếm', S.items.cloak && 'áo', S.items.bow && 'cung', S.items.boots && 'giày', S.items.axe && 'rìu', S.items.crown && 'vương miện'].filter(Boolean).join(', ') || 'chưa có';
  hud.textContent = `Máu ${'♥'.repeat(Math.max(0, S.hp))}
Gỗ ${S.wood}  Đá ${S.stone}  Quả ${S.berry}
Pha lê ${crystals()}/5  ${night() > 0.5 ? 'Đêm' : 'Ngày'}
Đồ: ${gear}

${questText()}`;
  slow -= dt;
  if (slow <= 0) { slow = 1; drawMap(); save(); }
  requestAnimationFrame(loop);
}
say('Đi theo mũi tên vàng. Làm nhiệm vụ để đánh thức từng boss!', 6);
requestAnimationFrame(loop);
addEventListener('beforeunload', save);
