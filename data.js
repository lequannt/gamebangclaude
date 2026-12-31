// Sửa file này để đổi boss, nhiệm vụ, quái. Tọa độ tính theo ô (x: đông, y: nam)
const BOSSES = [
  { id: 'ice', name: 'Vua Tuyết', dir: 'Bắc', x: 0, y: -70, ground: 'snow', color: '#73c8ff', hp: 90, speed: 31, dmg: 2,
    skill: 'ring', need: { kill: 'wolf', n: 8 }, quest: 'Hạ 8 sói băng', reward: 'cloak', loot: 'Áo choàng (giảm nửa sát thương)' },
  { id: 'wood', name: 'Chúa Rừng', dir: 'Đông', x: 70, y: 0, ground: 'forest', color: '#8fd14f', hp: 105, speed: 25, dmg: 2,
    skill: 'summon', need: { item: 'wood', n: 30 }, quest: 'Dâng 30 gỗ', reward: 'bow', loot: 'Cung (phím F)' },
  { id: 'sand', name: 'Bọ Cạp Chúa', dir: 'Nam', x: 0, y: 70, ground: 'sand', color: '#ff8c1a', hp: 105, speed: 27, dmg: 3,
    skill: 'charge', need: { kill: 'scorpion', n: 10 }, quest: 'Hạ 10 bọ cạp', reward: 'boots', loot: 'Giày gió (chạy nhanh)' },
  { id: 'rock', name: 'Golem Đá', dir: 'Tây', x: -70, y: 0, ground: 'rock', color: '#c2c3c7', hp: 150, speed: 20, dmg: 4,
    skill: 'ring', need: { item: 'stone', n: 20 }, quest: 'Dâng 20 đá', reward: 'axe', loot: 'Rìu chiến (mạnh hơn, khai thác x2)' },
  { id: 'dark', name: 'Rồng Bóng Tối', dir: 'Đông Bắc', x: 60, y: -60, ground: 'rock', color: '#7e2553', hp: 240, speed: 35, dmg: 3,
    skill: 'all', need: { crystals: 4 }, quest: 'Gom đủ 4 pha lê', reward: 'crown', loot: 'Vương miện' },
];
const MOBS = {
  slime:    { color: '#a35cff', hp: 6, speed: 37, dmg: 1 },
  wolf:     { color: '#dbe7ff', hp: 10, speed: 60, dmg: 1 },
  spider:   { color: '#2b2b3a', hp: 8, speed: 50, dmg: 1 },
  scorpion: { color: '#d9480f', hp: 12, speed: 40, dmg: 1 },
  golemling:{ color: '#6f7385', hp: 18, speed: 25, dmg: 2 },
};
