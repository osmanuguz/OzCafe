export const RECIPES = [
  { id: 'cay', name: 'İnce Belli Demli Çay', icon: '🫖', station: 'espresso', unlockLv: 1, cookSec: 3, cost: 6, price: 18, portions: 5, xp: 12, hot: true },
  { id: 'oralet', name: 'Portakallı Oralet', icon: '🍊', station: 'espresso', unlockLv: 1, cookSec: 3.5, cost: 8, price: 22, portions: 5, xp: 13, hot: true },
  { id: 'turk_kahvesi', name: 'Türk Kahvesi + Lokum', icon: '☕', station: 'espresso', unlockLv: 1, cookSec: 4, cost: 10, price: 26, portions: 4, xp: 15, hot: true },
  { id: 'kasarli_tost', name: 'Kaşarlı Kıraathane Tostu', icon: '🥪', station: 'stove', unlockLv: 1, cookSec: 4.5, cost: 12, price: 28, portions: 4, xp: 16 },
  { id: 'kruvasan', name: 'Tereyağlı Kruvasan', icon: '🥐', station: 'stove', unlockLv: 1, cookSec: 5, cost: 14, price: 30, portions: 4, xp: 18 },
  { id: 'sahlep', name: 'Tarçınlı Sahlep', icon: '🥛', station: 'espresso', unlockLv: 2, cookSec: 5.5, cost: 16, price: 38, portions: 5, xp: 24, hot: true },
  { id: 'menemen', name: 'Sucuklu Menemen', icon: '🥘', station: 'stove', unlockLv: 2, cookSec: 7, cost: 22, price: 48, portions: 5, xp: 30 },
  { id: 'latte', name: 'Latte Art', icon: '🧋', station: 'espresso', unlockLv: 2, cookSec: 6, cost: 18, price: 36, portions: 5, xp: 22, hot: true },
  { id: 'baklava', name: 'Fıstıklı Baklava', icon: '🍯', station: 'stove', unlockLv: 3, cookSec: 9, cost: 34, price: 66, portions: 6, xp: 40 },
  { id: 'cheesecake', name: 'San Sebastian', icon: '🍰', station: 'stove', unlockLv: 3, cookSec: 9, cost: 32, price: 60, portions: 6, xp: 36 },
  { id: 'milkshake', name: 'Çilekli Milkshake', icon: '🍓', station: 'espresso', unlockLv: 3, cookSec: 7, cost: 28, price: 54, portions: 5, xp: 34 },
  { id: 'waffle', name: 'Belçika Waffle', icon: '🧇', station: 'stove', unlockLv: 4, cookSec: 10, cost: 40, price: 74, portions: 6, xp: 44 },
  { id: 'tiramisu', name: 'İtalyan Tiramisu', icon: '🍮', station: 'stove', unlockLv: 4, cookSec: 12, cost: 48, price: 88, portions: 7, xp: 56 },
  { id: 'burger', name: 'Şefin Burgeri', icon: '🍔', station: 'stove', unlockLv: 5, cookSec: 13, cost: 58, price: 105, portions: 7, xp: 66 },
  { id: 'sicak_cikolata', name: 'Belçika Sıcak Çikolata', icon: '🍫', station: 'espresso', unlockLv: 5, cookSec: 9, cost: 45, price: 84, portions: 7, xp: 52, hot: true },
  { id: 'sef_pasta', name: 'Özel Şef Pastası', icon: '🎂', station: 'stove', unlockLv: 6, cookSec: 16, cost: 80, price: 145, portions: 8, xp: 95 },
];

export const SHOP_ITEMS = [
  { id: 'stove', name: 'Profesyonel Ocak', icon: '🍳', type: 'stove', price: 140, pop: 4, desc: 'Yemek ve tatlı pişirme istasyonu.' },
  { id: 'espresso', name: 'Espresso Makinesi', icon: '☕', type: 'espresso', price: 160, pop: 5, desc: 'Kahve ve soğuk içecek istasyonu.' },
  { id: 'counter', name: 'Servis Tezgâhı', icon: '🍽️', type: 'counter', price: 110, pop: 3, desc: 'Pişen yemekleri müşterilere sunar.' },
  { id: 'cash_register', name: 'Yazar Kasa', icon: '🧾', type: 'register', price: 150, pop: 10, desc: 'Müşteri ödemelerinden +%25 kasa primi biriktirir; tıklayıp tahsil et!' },
  { id: 'table_wood', name: 'Ahşap Kafe Masası', icon: '🪑', type: 'table', price: 95, pop: 4, tipBonus: 0, desc: 'Müşterilerin oturup yediği sıcak masa.' },
  { id: 'table_game', name: 'Yeşil Çuhalı Oyun Masası', icon: '🎲', type: 'game_table', price: 180, pop: 15, tipBonus: 0.2, desc: 'Okey, Pişti, UNO ve Tavla oynanabilen gerçek kıraathane masası!' },
  { id: 'decor_tv', name: 'Dev Ekran Kıraathane TV', icon: '📺', type: 'decor', price: 290, pop: 28, desc: 'Derbi Günü etkinliğini açar! Maç saatinde 2x bahşiş & kalabalık!' },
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
  { size: 8, label: '8 × 8 Butik Kıraathane', cost: 0, minLv: 1, bonus: 'Başlangıç alanı' },
  { size: 10, label: '10 × 10 Mahalle Kıraathanesi', cost: 450, minLv: 1, bonus: '+1 Ücretsiz 4\'lü Okey Masası!' },
  { size: 12, label: '12 × 12 Cadde Konağı', cost: 950, minLv: 2, bonus: '+1 Ücretsiz 4\'lü Okey Masası!' },
  { size: 14, label: '14 × 14 Büyük Kıraathane', cost: 1800, minLv: 3, bonus: '+1 Ücretsiz Mermer VIP Masa!' },
  { size: 16, label: '16 × 16 Kafe İmparatorluğu', cost: 3200, minLv: 5, bonus: '+2 Ücretsiz Oyun & VIP Masası!' },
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

export const CAFE_THEMES = [
  {
    id: 'kiraathane',
    name: 'Klasik Türk Kıraathanesi',
    icon: '🫖',
    price: 0,
    floorA: '#9b673c',
    floorB: '#8a5931',
    kitchenA: '#e9dfd1',
    kitchenB: '#d5c3ad',
    wallTopL: '#c8a986',
    wallTopR: '#d8bc99',
    wainscotL: '#58321e',
    wainscotR: '#6b3f26',
    signTitle: '☕ OzCafe Kıraathane',
  },
  {
    id: 'modern',
    name: '3. Nesil Modern Kahveci',
    icon: '✨',
    price: 450,
    floorA: '#cbd5e1',
    floorB: '#94a3b8',
    kitchenA: '#f1f5f9',
    kitchenB: '#e2e8f0',
    wallTopL: '#334155',
    wallTopR: '#475569',
    wainscotL: '#1e293b',
    wainscotR: '#0f172a',
    signTitle: '☕ OzCafe Roastery',
  },
  {
    id: 'bosphorus',
    name: 'Boğaz Manzaralı Teras',
    icon: '🌊',
    price: 750,
    floorA: '#c29b6c',
    floorB: '#b0895c',
    kitchenA: '#e0f2fe',
    kitchenB: '#bae6fd',
    wallTopL: '#0369a1',
    wallTopR: '#0284c7',
    wainscotL: '#0c4a6e',
    wainscotR: '#075985',
    signTitle: '🌊 OzCafe Boğaz Terası',
  },
];

export const ACHIEVEMENTS = [
  { id: 'ach_tea', title: 'Çay Ustası', icon: '🫖', desc: '15 müşteri servisi tamamla', metric: 'served', target: 15, rewardCoins: 250, rewardGems: 3 },
  { id: 'ach_games', title: 'Mahalle Şampiyonu', icon: '🏆', desc: '3 masa oyunu kazan (Okey/Pişti/UNO/Tavla)', metric: 'gamesWon', target: 3, rewardCoins: 400, rewardGems: 5 },
  { id: 'ach_cat', title: 'Kedi Dostu', icon: '🐱', desc: 'Kafe kedisini 5 kez sev', metric: 'catPets', target: 5, rewardCoins: 180, rewardGems: 2 },
  { id: 'ach_music', title: 'DJ Kıraathane', icon: '🎵', desc: '3 müşteri şarkı talebini kabul et', metric: 'songsAccepted', target: 3, rewardCoins: 240, rewardGems: 3 },
  { id: 'ach_veresiye', title: 'Güvenilir Esnaf', icon: '📓', desc: '3 veresiye hesabı tahsil et', metric: 'veresiyePaid', target: 3, rewardCoins: 300, rewardGems: 4 },
  { id: 'ach_derby', title: 'Derbi Kralı', icon: '📺', desc: '1 kez Derbi Günü başlat', metric: 'derbies', target: 1, rewardCoins: 350, rewardGems: 5 },
];

export const CUSTOMER_CHATTER = [
  'Çaylar taze mi usta? 🫖',
  'Okey dönecek 4. var mı?',
  'Bir portakallı oralet çek!',
  'Müzik çok iyi gidiyor 🎵',
  'Tavla atan gelsin 🎲',
  'Yağmurda çay başka güzel!',
  'Maç kaç kaç acaba? ⚽',
  'Eline sağlık şef! 😋',
  'Tekir kedi çok tatlı 🐱',
  'Bugün kahve köpüklü!',
];

export const WHEEL_REWARDS = [
  { id: 'c100', label: '+120 🪙 Altın', type: 'coins', amount: 120, color: '#d97706' },
  { id: 'g4', label: '+4 💎 Elmas', type: 'gems', amount: 4, color: '#0284c7' },
  { id: 'c250', label: '+250 🪙 Büyük Altın', type: 'coins', amount: 250, color: '#ca8a04' },
  { id: 'hype', label: '+50% 🎉 Parti Hype', type: 'hype', amount: 50, color: '#db2777' },
  { id: 'xp80', label: '+80 ⭐ Tecrübe', type: 'xp', amount: 80, color: '#7c3aed' },
  { id: 'c500', label: 'JACKPOT +500 🪙', type: 'coins', amount: 500, color: '#16a34a' },
];

export const getRecipeById = (id) => RECIPES.find((r) => r.id === id);
export const getShopItemById = (id) => SHOP_ITEMS.find((i) => i.id === id);
export const getThemeById = (id) => CAFE_THEMES.find((t) => t.id === id) || CAFE_THEMES[0];
export const xpForLevel = (lv) => Math.round(100 * Math.pow(1.42, lv - 1));
