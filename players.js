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

function showPlayers(list, note) {
  const ul = $('playerList');
  ul.textContent = '';
  list.sort((a, b) => b.crystals - a.crystals).slice(0, 10).forEach(p => {
    const li = document.createElement('li');
    li.textContent = `${p.name}  ◆${p.crystals}/5`; // textContent: tên không thể chèn mã HTML
    ul.appendChild(li);
  });
  $('playerNote').textContent = note;
}

async function syncPlayers() {
  if (!playerName) return;
  const me = { name: playerName, crystals: Object.keys(S.dead).length };
  if (!FIREBASE_URL) return showPlayers([me], 'Chưa nối mạng');
  const base = FIREBASE_URL.replace(/\/$/, '');
  try {
    const put = await fetch(`${base}/players/${playerId}.json`, {
      method: 'PUT', body: JSON.stringify({ ...me, t: { '.sv': 'timestamp' } })
    });
    const res = await fetch(`${base}/players.json`);
    if (!put.ok || !res.ok) throw new Error('Firebase từ chối');
    const all = Object.values(await res.json() || {});
    // Đang online = có cập nhật trong 30 giây gần nhất
    const online = all.filter(p => Date.now() - p.t < 30000);
    showPlayers(online, `${online.length} người đang chơi`);
  } catch (e) {
    showPlayers([me], 'Lỗi kết nối, kiểm tra Firebase');
  }
}
setInterval(syncPlayers, 8000);
