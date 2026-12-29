// Sửa file này để đổi boss, nhiệm vụ, quái. Tọa độ tính theo ô (x: đông, y: nam)
const BOSSES = [
  { id: 'ice', name: 'Vua Tuyết', dir: 'Bắc', x: 0, y: -70, ground: 'snow', color: '#73c8ff', hp: 30, speed: 25, dmg: 1,
    skill: 'ring', need: { kill: 'wolf', n: 4 }, quest: 'Hạ 4 sói băng', reward: 'cloak', loot: 'Áo choàng (giảm nửa sát thương)' },
  { id: 'wood', name: 'Chúa Rừng', dir: 'Đông', x: 70, y: 0, ground: 'forest', color: '#8fd14f', hp: 35, speed: 20, dmg: 1,
    skill: 'summon', need: { item: 'wood', n: 15 }, quest: 'Dâng 15 gỗ', reward: 'bow', loot: 'Cung (phím F)' },
  { id: 'sand', name: 'Bọ Cạp Chúa', dir: 'Nam', x: 0, y: 70, ground: 'sand', color: '#ff8c1a', hp: 35, speed: 22, dmg: 2,
    skill: 'charge', need: { kill: 'scorpion', n: 5 }, quest: 'Hạ 5 bọ cạp', reward: 'boots', loot: 'Giày gió (chạy nhanh)' },
  { id: 'rock', name: 'Golem Đá', dir: 'Tây', x: -70, y: 0, ground: 'rock', color: '#c2c3c7', hp: 50, speed: 16, dmg: 3,
    skill: 'ring', need: { item: 'stone', n: 10 }, quest: 'Dâng 10 đá', reward: 'axe', loot: 'Rìu chiến (mạnh hơn, khai thác x2)' },
  { id: 'dark', name: 'Rồng Bóng Tối', dir: 'Đông Bắc', x: 60, y: -60, ground: 'rock', color: '#7e2553', hp: 80, speed: 28, dmg: 2,
    skill: 'all', need: { crystals: 4 }, quest: 'Gom đủ 4 pha lê', reward: 'crown', loot: 'Vương miện' },
];
const MOBS = {
  slime:    { color: '#a35cff', hp: 3, speed: 30, dmg: 1 },
  wolf:     { color: '#dbe7ff', hp: 5, speed: 48, dmg: 1 },
  spider:   { color: '#2b2b3a', hp: 4, speed: 40, dmg: 1 },
  scorpion: { color: '#d9480f', hp: 6, speed: 32, dmg: 1 },
  golemling:{ color: '#6f7385', hp: 9, speed: 20, dmg: 2 },
};
