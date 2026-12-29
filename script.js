const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const mapCtx = document.getElementById('map').getContext('2d');
const hud = document.getElementById('hud'), msg = document.getElementById('msg');
const T = 16;              // kích thước 1 ô (pixel)
const SCALE = 3;           // độ phóng to
const KEY = 'daoPhaLe2';

// ---------- LƯU / TẢI ----------
function newState() {
  return { seed: Math.floor(Math.random() * 1e6), x: 0, y: 0, hp: 10,
           wood: 0, stone: 0, berry: 2, dead: {}, awake: {}, kills: {}, items: {}, sword: false, time: 0, removed: [] };
}
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const S = saved || newState();
const removed = new Set(S.removed);
let resetting = false;
function save() {
  if (resetting) return;
  S.removed = [...removed];
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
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
const arena = (x, y) => BOSSES.find(b => Math.hypot(x - b.x, y - b.y) < 8);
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
const canStand = (px, py) => [[-5, 0], [5, 0], [-5, 6], [5, 6]].every(([a, b]) => !blocked(px + a, py + b));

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
}
function drawObject(o, x, y) {
  if (o === 'tree') { rect(x + 6, y + 9, 4, 7, '#7e4a2b'); rect(x + 1, y + 1, 14, 9, '#0f5c36'); rect(x + 3, y - 4, 10, 6, '#168a4a'); rect(x + 4, y - 2, 3, 2, '#5fd36a'); }
  if (o === 'stone') { rect(x + 2, y + 6, 12, 8, '#5f6375'); rect(x + 4, y + 4, 8, 3, '#9a9fb0'); rect(x + 4, y + 7, 3, 2, '#c2c3c7'); }
  if (o === 'bush') { rect(x + 2, y + 5, 12, 9, '#168a4a'); [[4, 7], [10, 8], [7, 11]].forEach(p => rect(x + p[0], y + p[1], 2, 2, '#ff004d')); }
  if (o === 'crystal') { rect(x + 6, y + 2, 4, 12, '#ff77a8'); rect(x + 4, y + 5, 8, 6, '#ff77a8'); rect(x + 7, y + 4, 2, 5, '#fff1e8'); }
}
function drawPlayer(x, y, step) {
  rect(x - 6, y + 6, 12, 2, '#0005');
  rect(x - 4, y + 3, 3, 4 - step, '#1d2b53'); rect(x + 1, y + 3, 3, 3 + step, '#1d2b53');
  rect(x - 5, y - 3, 10, 7, '#ff004d');
  rect(x - 4, y - 10, 8, 7, '#ffccaa'); rect(x - 5, y - 12, 10, 4, '#7e2553');
  if (face.y >= 0) { rect(x - 3 + face.x * 2, y - 7, 2, 2, '#000'); rect(x + 1 + face.x * 2, y - 7, 2, 2, '#000'); }
  if (S.sword) rect(x + 6, y - 8, 2, 11, '#c2c3c7');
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
const night = () => (1 - Math.cos(S.time / 120 * Math.PI * 2)) / 2; // 1 ngày = 120 giây

function damage() { return 1 + (S.sword ? 2 : 0) + (S.items.axe ? 2 : 0); }
let shots = [];
function hit(m, d) {
  if (m.hp <= 0) return;
  m.hp -= d;
  if (m.hp > 0) return;
  if (m.boss) {
    S.dead[m.boss.id] = true; S.items[m.boss.reward] = true; S.hp = 10; shots = [];
    say(m.boss.id === 'dark' ? '🏆 Bạn đã phá đảo!' : `Hạ ${m.boss.name}! +1 pha lê. Nhận: ${m.boss.loot}`, 7);
    save();
  } else {
    S.kills[m.type] = (S.kills[m.type] || 0) + 1;
    if (Math.random() < 0.5) { S.berry++; say('Quái rơi 1 quả.'); }
  }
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
  if (k === 'e') {
    if (S.berry > 0 && S.hp < 10) { S.berry--; S.hp = Math.min(10, S.hp + 3); say('Hồi 3 máu.'); }
    else say(S.berry ? 'Máu đang đầy.' : 'Hết quả. Hãy đập bụi cây.');
  }
  if (k === 'c') {
    if (S.sword) say('Bạn đã có kiếm.');
    else if (S.wood >= 6 && S.stone >= 3) { S.wood -= 6; S.stone -= 3; S.sword = true; say('Đã chế kiếm!'); }
    else say('Cần 6 gỗ và 3 đá để chế kiếm.');
  }
  if (k === 'n' && confirm('Xóa dữ liệu và tạo thế giới mới?')) {
    resetting = true; localStorage.removeItem(KEY); location.reload();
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
  if (spawnTimer <= 0 && !arena(tx, ty) && mobs.length < 3 + night() * 6) {
    spawnTimer = 2;
    const a = Math.random() * Math.PI * 2, r = region(tx, ty);
    const local = { snow: 'wolf', forest: 'spider', sand: 'scorpion', rock: 'golemling' }[r];
    spawn(local && Math.random() < 0.75 ? local : 'slime', S.x + Math.cos(a) * 150, S.y + Math.sin(a) * 150);
  }
  for (const m of mobs) {
    const info = m.boss || MOBS[m.type], d = Math.hypot(S.x - m.x, S.y - m.y) || 1;
    let speed = info.speed;
    if (m.boss) {
      m.t -= dt; m.dash -= dt;
      if (m.t <= 0) { m.t = 2.5; bossSkill(m); }
      if (m.dash > 0) speed = 110;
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
      if (o) list.push({ y: y * T + 8, f: () => drawObject(o, x * T - cx, y * T - cy) });
    }
  const walking = keys.w || keys.a || keys.s || keys.d || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright;
  if (hurt <= 0 || Math.floor(now / 100) % 2)
    list.push({ y: S.y, f: () => drawPlayer(S.x - cx, S.y - cy, walking ? Math.floor(now / 150) % 2 : 0) });
  for (const m of mobs) list.push({ y: m.y, f: () => {
    const x = m.x - cx, y = m.y - cy, b = Math.floor(now / 300) % 2, k = m.boss ? 3 : 1;
    const c = (m.boss || MOBS[m.type]).color;
    rect(x - 6 * k, y - 3 * k + b, 12 * k, 9 * k - b, c); rect(x - 4 * k, y - 5 * k + b, 8 * k, 2 * k, c);
    rect(x - 3 * k, y - k, 2 * k, 2 * k, '#ff004d'); rect(x + k, y - k, 2 * k, 2 * k, '#ff004d');
    if (m.boss) {
      rect(x - 14, y - 16 * k / 2 - 2, 4, 7, '#ff77a8'); // sừng pha lê
      rect(x + 10, y - 26, 4, 7, '#ff77a8');
      rect(x - 20, y - 34, 40, 4, '#000'); rect(x - 20, y - 34, Math.ceil(40 * m.hp / m.boss.hp), 4, '#ff004d');
    }
  } });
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
  mapCtx.fillStyle = '#ff004d';
  mapCtx.fillRect(46, 46, 4, 4);
}

// Boss gần nhất; Rồng chỉ được chỉ đường khi đã đủ 4 pha lê
function target() {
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
