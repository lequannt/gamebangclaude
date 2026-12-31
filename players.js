// Dán địa chỉ Firebase Realtime Database vào đây để bạn bè thấy nhau trong danh sách.
// Ví dụ: 'https://ten-du-an-default-rtdb.asia-southeast1.firebasedatabase.app'
// Để trống thì danh sách chỉ hiện tên của chính bạn.
const FIREBASE_URL = 'https://daophale-a256d-default-rtdb.asia-southeast1.firebasedatabase.app';

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const playerId = store.get('daoPhaLeId') || 'p' + Math.random().toString(36).slice(2, 10);
store.set('daoPhaLeId', playerId);
let playerName = '';

const $ = id => document.getElementById(id);
$('nameInput').value = store.get('daoPhaLeTen') || '';
$('nameForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('nameInput').value.trim().slice(0, 16);
  if (!name) return $('nameInput').focus();
  playerName = name;
  store.set('daoPhaLeTen', name);
  $('start').hidden = true;
  $('nameInput').blur();
  syncPlayers();
});

let others = {}, myFight = null, offset = 0, busy = false, lastBody = '', lastPut = 0;
const now_ = () => Date.now() + offset; // giờ máy chủ, tránh lệch đồng hồ giữa các máy

function fillList(id, lines) {
  const el = $(id);
  el.textContent = '';
  lines.forEach(text => {
    const li = document.createElement('li');
    li.textContent = text; // textContent: tên không thể chèn mã HTML
    el.appendChild(li);
  });
}
const teamDamage = id => Object.values(others)
  .filter(o => o.fight && o.fight.id === id && now_() - o.fight.at < 15000)
  .reduce((sum, o) => sum + (Number(o.fight.dmg) || 0), 0);

async function api(path, body) {
  const url = `${FIREBASE_URL}/${path}.json`;
  const res = await fetch(url, body && { method: 'PUT', body: JSON.stringify(body) });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}
async function syncPlayers() {
  if (!playerName || busy) return;
  busy = true;
  try {
    const me = { name: playerName, crystals: Object.keys(S.dead).length, x: Math.round(S.x), y: Math.round(S.y),
      fx: face.x, fy: face.y, sw: swing > 0 ? 0.2 : 0, sword: S.sword, fight: myFight };
    const body = JSON.stringify(me);
    if (body !== lastBody || Date.now() - lastPut > 3000) {
      const saved = await api(`players/${playerId}`, { ...me, t: { '.sv': 'timestamp' } });
      offset = saved.t - Date.now(); lastBody = body; lastPut = Date.now();
    }
    const all = await api('players') || {}, next = {};
    for (const [id, p] of Object.entries(all)) {
      if (id === playerId || !p || now_() - p.t > 12000 || !Number.isFinite(p.x)) continue;
      const old = others[id];
      next[id] = { ...p, name: String(p.name).slice(0, 16), vx: old ? old.vx : p.x, vy: old ? old.vy : p.y };
    }
    others = next;
    const list = [me, ...Object.values(others)];
    fillList('playerList', list.map(p => `${p.name} ◆${Number(p.crystals) || 0}/5`));
    $('playerNote').textContent = `${list.length} người đang chơi`;
  } catch (e) {
    $('playerNote').textContent = 'Lỗi kết nối, kiểm tra Firebase';
  }
  busy = false;
}
const clock = s => `${Math.floor(s / 60)}p${String(s % 60).padStart(2, '0')}`;
function showWin() {
  $('winInfo').textContent = `${playerName} · thời gian ${clock(S.won)}`;
  $('win').hidden = false;
  report();
}
// Gửi kết quả phá đảo về máy chủ, lỗi thì tự gửi lại
async function report() {
  if (!playerName) return;
  try {
    if (S.won && !S.reported) {
      await api(`winners/${playerId}`, { name: playerName, time: S.won, t: { '.sv': 'timestamp' } });
      S.reported = true; save();
    }
    const w = Object.values(await api('winners') || {}).sort((a, b) => a.time - b.time).slice(0, 5);
    fillList('winnerList', w.map(p => `${String(p.name).slice(0, 16)} ${clock(Number(p.time) || 0)}`));
  } catch (e) {}
}
$('win').addEventListener('click', () => $('win').hidden = true);
setInterval(syncPlayers, 300);
setInterval(report, 10000);
