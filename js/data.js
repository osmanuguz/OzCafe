export const RECIPES = [
  { id: 'cay', name: 'İnce Belli Demli Çay', icon: '🫖', station: 'espresso', unlockLv: 1, cookSec: 3, cost: 6, price: 18, portions: 5, xp: 12 },
  { id: 'turk_kahvesi', name: 'Türk Kahvesi', icon: '☕', station: 'espresso', unlockLv: 1, cookSec: 4, cost: 10, price: 24, portions: 4, xp: 14 },
  { id: 'kruvasan', name: 'Tereyağlı Kruvasan', icon: '🥐', station: 'stove', unlockLv: 1, cookSec: 5, cost: 14, price: 30, portions: 4, xp: 18 },
  { id: 'latte', name: 'Latte Art', icon: '🥛', station: 'espresso', unlockLv: 1, cookSec: 6, cost: 18, price: 36, portions: 5, xp: 22 },
  { id: 'avokado_tost', name: 'Avokado Tost', icon: '🥑', station: 'stove', unlockLv: 2, cookSec: 7, cost: 24, price: 46, portions: 5, xp: 28 },
  { id: 'cheesecake', name: 'San Sebastian', icon: '🍰', station: 'stove', unlockLv: 2, cookSec: 9, cost: 32, price: 60, portions: 6, xp: 36 },
  { id: 'milkshake', name: 'Çilekli Milkshake', icon: '🍓', station: 'espresso', unlockLv: 3, cookSec: 7, cost: 28, price: 54, portions: 5, xp: 34 },
  { id: 'waffle', name: 'Belçika Waffle', icon: '🧇', station: 'stove', unlockLv: 3, cookSec: 10, cost: 40, price: 74, portions: 6, xp: 44 },
  { id: 'matcha', name: 'Iced Matcha Latte', icon: '🍵', station: 'espresso', unlockLv: 4, cookSec: 8, cost: 36, price: 68, portions: 6, xp: 42 },
  { id: 'tiramisu', name: 'İtalyan Tiramisu', icon: '🍮', station: 'stove', unlockLv: 4, cookSec: 12, cost: 48, price: 88, portions: 7, xp: 56 },
  { id: 'burger', name: 'Şefin Burgeri', icon: '🍔', station: 'stove', unlockLv: 5, cookSec: 13, cost: 58, price: 105, portions: 7, xp: 66 },
  { id: 'sicak_cikolata', name: 'Belçika Sıcak Çikolata', icon: '🍫', station: 'espresso', unlockLv: 5, cookSec: 9, cost: 45, price: 84, portions: 7, xp: 52 },
  { id: 'sef_pasta', name: 'Özel Şef Pastası', icon: '🎂', station: 'stove', unlockLv: 6, cookSec: 16, cost: 80, price: 145, portions: 8, xp: 95 },
];

export const SHOP_ITEMS = [
  { id: 'stove', name: 'Profesyonel Ocak', icon: '🍳', type: 'stove', price: 140, pop: 4, desc: 'Yemek ve tatlı pişirme istasyonu.' },
  { id: 'espresso', name: 'Espresso Makinesi', icon: '☕', type: 'espresso', price: 160, pop: 5, desc: 'Kahve ve soğuk içecek istasyonu.' },
  { id: 'counter', name: 'Servis Tezgâhı', icon: '🍽️', type: 'counter', price: 110, pop: 3, desc: 'Pişen yemekleri müşterilere sunar.' },
  { id: 'table_wood', name: 'Ahşap Kafe Masası', icon: '🪑', type: 'table', price: 95, pop: 4, tipBonus: 0, desc: 'Müşterilerin oturup yediği sıcak masa.' },
  { id: 'table_game', name: 'Yeşil Çuhalı Oyun Masası', icon: '🎲', type: 'game_table', price: 180, pop: 15, tipBonus: 0.2, desc: 'Okey, Pişti ve UNO oynanabilen gerçek kıraathane masası!' },
  { id: 'table_lux', name: 'Mermer VIP Masa', icon: '🛋️', type: 'table', price: 240, pop: 12, tipBonus: 0.25, desc: '+%25 bahşiş ve yüksek popülerlik sağlar.' },
  { id: 'decor_plant', name: 'Monstera Bitkisi', icon: '🪴', type: 'decor', price: 75, pop: 8, desc: 'Kafeye ferahlık ve +8 popülerlik katar.' },
  { id: 'decor_neon', name: 'Neon Kahve Tabelası', icon: '✨', type: 'decor', price: 190, pop: 18, desc: 'Akşamları parlar, +18 popülerlik verir.' },
  { id: 'decor_jukebox', name: 'Retro Müzik Kutusu', icon: '📻', type: 'decor', price: 320, pop: 30, desc: 'Müşteri sabrını ve popülerliği +30 artırır.' },
  { id: 'decor_vitrin', name: 'Pasta Vitrini', icon: '🧁', type: 'decor', price: 260, pop: 24, desc: 'Göz alıcı tatlı vitrini (+24 popülerlik).' },
];

export const STAFF_CATALOG = [
  { id: 'waiter', name: 'Garson (Ali)', icon: '🧑‍💼', basePrice: 180, maxLv: 5, desc: 'Kirli masaları otomatik temizler ve bahşişi artırır.' },
  { id: 'barista', name: 'Barista (Zeynep)', icon: '👩‍🍳', basePrice: 260, maxLv: 5, desc: 'Boş espresso makinelerinde otomatik kahve hazırlar ve servis eder.' },
  { id: 'chef', name: 'Şef Yardımcısı (Can)', icon: '👨‍🍳', basePrice: 340, maxLv: 5, desc: 'Boş ocaklarda otomatik yemek pişirir ve tüm pişirme hızını artırır.' },
];

export const EXPANSIONS = [
  { size: 8, label: '8 × 8 Butik Kafe', cost: 0, minLv: 1 },
  { size: 10, label: '10 × 10 Cadde Kafesi', cost: 650, minLv: 3 },
  { size: 12, label: '12 × 12 Kafe İmparatorluğu', cost: 1600, minLv: 5 },
];

export const CAFE_RANKS = [
  'Butik Kafe',
  'Mahalle Gözdesi',
  'Cadde Kafesi',
  'Gurme Bistro',
  'Şehir Efsanesi',
  'Kafe İmparatorluğu',
];

export const CUSTOMER_TYPES = [
  { id: 'regular', name: 'Misafir', color: '#60a5fa', hat: null, tipMult: 1.0, xpMult: 1.0, hype: 8 },
  { id: 'student', name: 'Öğrenci', color: '#34d399', hat: null, tipMult: 0.9, xpMult: 1.0, hype: 7 },
  { id: 'business', name: 'İş İnsanı', color: '#a78bfa', hat: '💼', tipMult: 1.4, xpMult: 1.2, hype: 10 },
  { id: 'gourmet', name: 'Gurme Eleştirmen', color: '#fbbf24', hat: '👑', tipMult: 2.6, xpMult: 2.2, hype: 18 },
  { id: 'influencer', name: 'Fenomen', color: '#f472b6', hat: '📸', tipMult: 1.8, xpMult: 1.6, hype: 35 },
];

export const QUEST_TEMPLATES = [
  { id: 'q_cook', title: 'Mutfak Ateşi', desc: '5 kez yemek veya kahve pişir', target: 5, metric: 'cooked', rewardCoins: 150, rewardGems: 2 },
  { id: 'q_serve', title: 'Mutlu Misafirler', desc: '10 müşteriye servis yap', target: 10, metric: 'served', rewardCoins: 220, rewardGems: 3 },
  { id: 'q_clean', title: 'Pırıl Pırıl Salon', desc: '6 masa temizle', target: 6, metric: 'cleaned', rewardCoins: 130, rewardGems: 2 },
  { id: 'q_decor', title: 'İç Mimar', desc: 'Mağazadan 3 eşya yerleştir', target: 3, metric: 'placed', rewardCoins: 260, rewardGems: 4 },
  { id: 'q_party', title: 'Parti Zamanı', desc: '1 kez Kafe Partisi başlat', target: 1, metric: 'parties', rewardCoins: 300, rewardGems: 5 },
  { id: 'q_catering', title: 'Büyük Sipariş', desc: '2 Katering siparişi teslim et', target: 2, metric: 'cateringDone', rewardCoins: 420, rewardGems: 6 },
];

export const getRecipeById = (id) => RECIPES.find((r) => r.id === id);
export const getShopItemById = (id) => SHOP_ITEMS.find((i) => i.id === id);
export const xpForLevel = (lv) => Math.round(100 * Math.pow(1.42, lv - 1));
