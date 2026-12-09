import { sfx } from './audio.js';
import { SONGS, jukebox } from './music.js';
import {
  ACHIEVEMENTS,
  CAFE_RANKS,
  CAFE_THEMES,
  CUSTOMER_CHATTER,
  CUSTOMER_TYPES,
  EXPANSIONS,
  QUEST_TEMPLATES,
  RECIPES,
  SHOP_ITEMS,
  STAFF_CATALOG,
  WHEEL_REWARDS,
  getRecipeById,
  getShopItemById,
  getThemeById,
  xpForLevel,
} from './data.js';

const SAVE_KEY = 'ozcafe_save_v1';

export class OzCafeGame {
  constructor(renderer, onUIUpdate, onToast, onOpenRecipeModal, onOpenMiniGames) {
    this.renderer = renderer;
    this.onUIUpdate = onUIUpdate;
    this.onToast = onToast;
    this.onOpenRecipeModal = onOpenRecipeModal;
    this.onOpenMiniGames = onOpenMiniGames;

    this.time = 0;
    this.speed = 1;
    this.partyTimer = 0;
    this.matchDayTimer = 0;
    this.matchDayCooldown = 0;
    this.matchScore = { home: 2, away: 1 };
    this.weather = 'evening'; // 'sunny' | 'evening' | 'rain'
    this.weatherTimer = 50;
    this.spawnCooldown = 1.2;
    this.autoSaveTimer = 0;
    this.songRequestTimer = 9;
    this.pendingSongRequest = null;

    this.cat = { gx: 2.5, gy: 4.2, tx: 4.0, ty: 4.8, anim: 0, wait: 1.5, petCooldown: 0 };

    this.placingItemId = null;
    this.editMode = false;
    this.movingObject = null;
    this.hoverTile = null;

    this.customers = [];
    this.staffAgents = [];
    this.particles = [];
    this.floatingTexts = [];
    this.streetCars = [
      { pos: 0.08, speed: 0.09, dir: 1, color: '#facc15', type: 'taxi' },
      { pos: 0.52, speed: 0.072, dir: 1, color: '#f8fafc', type: 'dolmus' },
      { pos: 0.78, speed: 0.082, dir: -1, color: '#facc15', type: 'taxi' },
      { pos: 0.34, speed: 0.068, dir: -1, color: '#991b1b', type: 'sedan' },
    ];
    this.streetWalkers = [
      { pos: 0.14, speed: 0.034, dir: 1, coat: '#334155', pants: '#1e293b', hair: '#1c1917', skin: '#f1c29b', side: 'front', phase: 0 },
      { pos: 0.48, speed: 0.029, dir: -1, coat: '#9f1239', pants: '#1f2937', hair: '#451a03', skin: '#e8b48a', side: 'front', phase: 1.8 },
      { pos: 0.82, speed: 0.032, dir: 1, coat: '#1e3a5f', pants: '#0f172a', hair: '#78716c', skin: '#f3cfa8', side: 'front', phase: 3.1, mustache: true },
      { pos: 0.28, speed: 0.027, dir: 1, coat: '#166534', pants: '#27272a', hair: '#291d18', skin: '#deb088', side: 'right', phase: 0.9 },
      { pos: 0.72, speed: 0.031, dir: -1, coat: '#7c2d12', pants: '#1e293b', hair: '#1c1917', skin: '#f1c29b', side: 'right', phase: 2.5 },
    ];
    this._nextCustId = 1;

    this.state = this._createDefaultState();
    this.load();
    this._ensureCashRegister();
    this._syncStaffAgents();
    if (!this.state.cateringOrder) {
      this._generateCateringOrder();
    }
    // Welcome initial guests so the kıraathane is visibly bustling from second 1
    this._trySpawnCustomer(true);
    this._trySpawnCustomer(true);
    this._trySpawnCustomer(false);
  }

  _createDefaultState() {
    return {
      coins: 350,
      gems: 12,
      level: 1,
      xp: 0,
      hype: 20,
      gridSize: 8,
      stats: {
        cooked: 0,
        served: 0,
        cleaned: 0,
        placed: 0,
        parties: 0,
        cateringDone: 0,
        gamesWon: 0,
        catPets: 0,
        songsAccepted: 0,
        veresiyePaid: 0,
        derbies: 0,
      },
      claimedQuests: [],
      claimedAchievements: [],
      themeId: 'kiraathane',
      unlockedThemes: ['kiraathane'],
      veresiyeList: [
        { id: 'v_init', name: 'Kemal Amca', amount: 45, readyAt: Date.now() + 8000 },
      ],
      lastWheelSpin: 0,
      trophies: 0,
      staff: { waiter: 0, barista: 0, chef: 0 },
      cateringOrder: null,
      lastSavedAt: Date.now(),
      objects: [
        { id: 'o1', itemId: 'stove', type: 'stove', gx: 1, gy: 0, cooking: null },
        { id: 'o2', itemId: 'espresso', type: 'espresso', gx: 3, gy: 0, cooking: null },
        { id: 'o3', itemId: 'counter', type: 'counter', gx: 1, gy: 2, dishId: 'kruvasan', portions: 4 },
        { id: 'o4', itemId: 'counter', type: 'counter', gx: 3, gy: 2, dishId: 'turk_kahvesi', portions: 4 },
        { id: 'o_kasa', itemId: 'cash_register', type: 'register', gx: 5, gy: 2, pendingCoins: 25 },
        { id: 'o5', itemId: 'table_wood', type: 'table', gx: 1, gy: 5, occupiedBy: null, dirty: false },
        { id: 'o6', itemId: 'table_game', type: 'game_table', gx: 3, gy: 5, occupiedBy: null, dirty: false },
        { id: 'o7', itemId: 'table_wood', type: 'table', gx: 5, gy: 4, occupiedBy: null, dirty: false },
        { id: 'o8', itemId: 'decor_plant', type: 'decor', gx: 6, gy: 1 },
        { id: 'o9', itemId: 'decor_jukebox', type: 'decor', gx: 5, gy: 0 },
      ],
    };
  }

  _ensureCashRegister() {
    if (!Array.isArray(this.state.objects)) return;
    if (this.state.objects.some((o) => o.type === 'register')) return;
    const candidates = [
      [5, 2],
      [4, 2],
      [2, 2],
      [0, 2],
      [6, 2],
      [4, 1],
    ];
    for (const [gx, gy] of candidates) {
      if (this.canPlaceAt(gx, gy)) {
        this.state.objects.push({
          id: 'o_kasa_' + Date.now(),
          itemId: 'cash_register',
          type: 'register',
          gx,
          gy,
          pendingCoins: 25,
        });
        break;
      }
    }
  }

  get popularity() {
    let total = 5;
    for (const o of this.state.objects) {
      const item = getShopItemById(o.itemId);
      if (item) total += item.pop;
    }
    return total;
  }

  get rankName() {
    const idx = Math.min(CAFE_RANKS.length - 1, Math.floor((this.state.level - 1) / 2));
    return CAFE_RANKS[idx];
  }

  get cookSpeedMultiplier() {
    return 1 + (this.state.staff.chef || 0) * 0.14;
  }

  get currentTheme() {
    return getThemeById(this.state.themeId);
  }

  get hasTV() {
    return this.state.objects.some((o) => o.itemId === 'decor_tv');
  }

  cycleWeather(manual = true) {
    const order = ['sunny', 'evening', 'rain'];
    const next = order[(order.indexOf(this.weather) + 1) % order.length];
    this.weather = next;
    this.weatherTimer = 55;
    if (manual) {
      const labels = {
        sunny: '☀️ Güneşli Sabah! Cadde ışıl ışıl.',
        evening: '🌆 İstanbul Akşamı! Sokak lambaları yandı.',
        rain: '🌧️ Yağmur Başladı! Sıcak çay ve içecek satışları +%50!',
      };
      sfx.pop();
      this.onToast(labels[next]);
      this.onUIUpdate();
    }
  }

  triggerMatchDay() {
    if (!this.hasTV) {
      this.onToast('📺 Önce Mağaza\'dan "Dev Ekran Kıraathane TV" alıp yerleştirmelisin!');
      return;
    }
    if (this.matchDayTimer > 0) return;
    if (this.matchDayCooldown > 0) {
      this.onToast(`📺 Sonraki Derbi Maçı için ${Math.ceil(this.matchDayCooldown)} sn kaldı!`);
      return;
    }
    this.matchDayTimer = 25;
    this.matchDayCooldown = 75;
    this.matchScore = { home: 1 + Math.floor(Math.random() * 3), away: Math.floor(Math.random() * 3) };
    this.state.stats.derbies = (this.state.stats.derbies || 0) + 1;
    sfx.party();
    this.spawnConfetti();
    this.onToast('📺⚽ DERBİ GÜNÜ BAŞLADI! 25 saniye boyunca 2x bahşiş ve taraftar akını!');
    this.save();
    this.onUIUpdate();
  }

  buyOrSelectTheme(themeId) {
    const theme = getThemeById(themeId);
    if (!theme) return;
    if (!Array.isArray(this.state.unlockedThemes)) this.state.unlockedThemes = ['kiraathane'];
    if (this.state.unlockedThemes.includes(theme.id)) {
      this.state.themeId = theme.id;
      sfx.pop();
      this.save();
      this.onUIUpdate();
      this.onToast(`🎨 Tema değiştirildi: ${theme.name}`);
      return;
    }
    if (this.state.coins < theme.price) {
      this.onToast(`Bu tema için ${theme.price} 🪙 gerekli!`);
      return;
    }
    this.state.coins -= theme.price;
    this.state.unlockedThemes.push(theme.id);
    this.state.themeId = theme.id;
    sfx.levelUp();
    this.save();
    this.onUIUpdate();
    this.onToast(`🎨 Yeni tema açıldı: ${theme.name}!`);
  }

  collectVeresiye(id) {
    if (!Array.isArray(this.state.veresiyeList)) return;
    const idx = this.state.veresiyeList.findIndex((v) => v.id === id);
    if (idx === -1) return;
    const entry = this.state.veresiyeList[idx];
    if (Date.now() < entry.readyAt) {
      const left = Math.ceil((entry.readyAt - Date.now()) / 1000);
      this.onToast(`${entry.name} hesabını ${left} sn sonra ödeyecek!`);
      return;
    }
    const payout = Math.round(entry.amount * 1.4);
    this.state.veresiyeList.splice(idx, 1);
    this.state.coins += payout;
    this.state.stats.veresiyePaid = (this.state.stats.veresiyePaid || 0) + 1;
    this.addXp(18);
    sfx.coin();
    this.save();
    this.onUIUpdate();
    this.onToast(`📓 ${entry.name} veresiyeyi bahşişiyle ödedi: +${payout} 🪙!`);
  }

  canSpinWheel() {
    const cooldownMs = 120000; // 2 minutes between free spins
    return Date.now() - (this.state.lastWheelSpin || 0) >= cooldownMs;
  }

  getWheelCooldownSec() {
    const left = 120000 - (Date.now() - (this.state.lastWheelSpin || 0));
    return Math.max(0, Math.ceil(left / 1000));
  }

  spinWheel() {
    if (!this.canSpinWheel()) return null;
    this.state.lastWheelSpin = Date.now();
    const reward = WHEEL_REWARDS[Math.floor(Math.random() * WHEEL_REWARDS.length)];
    if (reward.type === 'coins') this.state.coins += reward.amount;
    else if (reward.type === 'gems') this.state.gems += reward.amount;
    else if (reward.type === 'hype') this.state.hype = Math.min(100, this.state.hype + reward.amount);
    else if (reward.type === 'xp') this.addXp(reward.amount);
    sfx.party();
    this.spawnConfetti();
    this.save();
    this.onUIUpdate();
    this.onToast(`🎡 Çarkıfelek Ödülü: ${reward.label}!`);
    return reward;
  }

  claimAchievement(achId) {
    const a = ACHIEVEMENTS.find((x) => x.id === achId);
    if (!a) return;
    if (!Array.isArray(this.state.claimedAchievements)) this.state.claimedAchievements = [];
    if (this.state.claimedAchievements.includes(achId)) return;
    if ((this.state.stats[a.metric] || 0) < a.target) return;
    this.state.claimedAchievements.push(achId);
    this.state.coins += a.rewardCoins;
    this.state.gems += a.rewardGems;
    sfx.levelUp();
    this.save();
    this.onUIUpdate();
    this.onToast(`🏅 Başarım Rozeti: "${a.title}" (+${a.rewardCoins} 🪙, +${a.rewardGems} 💎)`);
  }

  save(manual = false) {
    this.state.lastSavedAt = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      if (manual) this.onToast('💾 Kafen başarıyla kaydedildi!');
    } catch {
      // ignore storage quota errors
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.objects)) return;
      this.state = {
        ...this._createDefaultState(),
        ...parsed,
        stats: { ...this._createDefaultState().stats, ...(parsed.stats || {}) },
      };
      // Clear transient occupancy & dirty flags so reloaded cafe immediately welcomes guests
      for (const o of this.state.objects) {
        if (o.type === 'table' || o.type === 'game_table') {
          o.occupiedBy = null;
          o.dirty = false;
          o.dirtyTimer = 0;
        }
      }
      // Migrate older saves so returning players also get the green-felt game table & jukebox
      if (!this.state.objects.some((o) => o.type === 'game_table')) {
        const firstTbl = this.state.objects.find((o) => o.type === 'table');
        if (firstTbl) {
          firstTbl.itemId = 'table_game';
          firstTbl.type = 'game_table';
        }
      }
      if (!this.state.objects.some((o) => o.itemId === 'decor_jukebox')) {
        if (!this.state.objects.some((o) => o.gx === 5 && o.gy === 0)) {
          this.state.objects.push({ id: 'o_jb', itemId: 'decor_jukebox', type: 'decor', gx: 5, gy: 0 });
        }
      }
      // Offline earnings calculation (up to 4 hours)
      const elapsedSec = Math.min(14400, Math.floor((Date.now() - (parsed.lastSavedAt || Date.now())) / 1000));
      if (elapsedSec > 90) {
        const earned = Math.round((elapsedSec / 60) * (4 + this.popularity * 0.35));
        if (earned > 10) {
          this.state.coins += earned;
          setTimeout(() => this.onToast(`☀️ Hoş geldin! Çevrimdışı kazanç: +${earned} 🪙`), 600);
        }
      }
    } catch {
      // fallback to default
    }
  }

  resetSave() {
    localStorage.removeItem(SAVE_KEY);
    this.customers = [];
    this.particles = [];
    this.floatingTexts = [];
    this.partyTimer = 0;
    this.state = this._createDefaultState();
    this._generateCateringOrder();
    this._syncStaffAgents();
    this.onUIUpdate();
    this.onToast('Kafe sıfırlandı, yeni başlangıç hazır!');
  }

  _syncStaffAgents() {
    const roles = [
      { role: 'waiter', icon: '🧑‍💼', gx: 4, gy: 4 },
      { role: 'barista', icon: '👩‍🍳', gx: 3, gy: 1 },
      { role: 'chef', icon: '👨‍🍳', gx: 1, gy: 1 },
    ];
    // Always have the friendly Kıraathane Çaycı Usta tending the kitchen
    this.staffAgents = [
      { role: 'owner', icon: '🫖', gx: 2.2, gy: 1.1, tx: 2.2, ty: 1.1, anim: 0, cooldown: 2.0 },
    ];
    for (const r of roles) {
      if ((this.state.staff[r.role] || 0) > 0) {
        this.staffAgents.push({
          role: r.role,
          icon: r.icon,
          gx: r.gx,
          gy: r.gy,
          tx: r.gx,
          ty: r.gy,
          anim: 0,
          cooldown: 1.0,
        });
      }
    }
  }

  addXp(amount, sx, sy) {
    this.state.xp += amount;
    if (sx !== undefined) this.spawnFloat(`+${amount} XP`, sx, sy - 16, '#7dd3fc');
    while (this.state.xp >= xpForLevel(this.state.level)) {
      this.state.xp -= xpForLevel(this.state.level);
      this.state.level += 1;
      this.state.gems += 3;
      this.state.coins += 120 * this.state.level;
      sfx.levelUp();
      this.onToast(`🎉 SEVİYE ${this.state.level}! +${120 * this.state.level} 🪙 ve +3 💎 kazandın!`);
    }
  }

  spawnFloat(text, x, y, color = '#fde047') {
    this.floatingTexts.push({ text, x, y, color, life: 1.0 });
  }

  spawnSteam(x, y) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 14,
      y,
      vx: (Math.random() - 0.5) * 8,
      vy: -20 - Math.random() * 14,
      size: 3 + Math.random() * 3,
      color: 'rgba(255, 250, 243, 0.75)',
      life: 0.9,
    });
  }

  spawnConfetti() {
    const colors = ['#ec4899', '#f59e0b', '#22c55e', '#38bdf8', '#fde047'];
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: Math.random() * this.renderer.w,
        y: -8,
        vx: (Math.random() - 0.5) * 50,
        vy: 55 + Math.random() * 75,
        size: 3 + Math.random() * 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.4,
      });
    }
  }

  canPlaceAt(gx, gy) {
    const N = this.state.gridSize;
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) return false;
    if (gx === N - 1 && gy === N - 1) return false; // Entrance tile
    return !this.state.objects.some((o) => o.gx === gx && o.gy === gy);
  }

  startPlacement(itemId) {
    const item = getShopItemById(itemId);
    if (!item) return;
    if (this.state.coins < item.price) {
      this.onToast(`Yeterli altın yok! (${item.price} 🪙 gerekli)`);
      return;
    }
    this.editMode = false;
    this.movingObject = null;
    this.placingItemId = itemId;
    this.onUIUpdate();
  }

  cancelPlacement() {
    this.placingItemId = null;
    this.editMode = false;
    this.movingObject = null;
    this.onUIUpdate();
  }

  toggleEditMode() {
    this.placingItemId = null;
    this.editMode = !this.editMode;
    this.movingObject = null;
    sfx.pop();
    if (this.editMode) {
      this.onToast('🛠️ Düzenleme Modu açıldı! Taşımak istediğin eşyaya tıkla.');
    } else {
      this.onToast('✅ Kafe düzeni kaydedildi!');
      this.save();
    }
    this.onUIUpdate();
  }

  sellMovingObject() {
    if (!this.movingObject) return;
    const obj = this.movingObject;
    const sameTypeCount = this.state.objects.filter((o) => o.type === obj.type).length;
    if ((obj.type === 'stove' || obj.type === 'counter' || obj.type === 'espresso') && sameTypeCount <= 1) {
      this.onToast('Son mutfak ekipmanını satamazsın!');
      return;
    }
    const item = getShopItemById(obj.itemId);
    const refund = Math.round((item?.price || 80) * 0.5);
    this.state.objects = this.state.objects.filter((o) => o.id !== obj.id);
    this.state.coins += refund;
    this.movingObject = null;
    sfx.coin();
    this.save();
    this.onUIUpdate();
    this.onToast(`💰 ${item?.name || 'Eşya'} satıldı (+${refund} 🪙)`);
  }

  handleCanvasClick(sx, sy) {
    const { gx, gy } = this.renderer.screenToGrid(sx, sy);
    const N = this.state.gridSize;
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;

    // Check if player clicked the Cafe Cat (Tekir)
    const catPos = this.renderer.gridToScreen(this.cat.gx, this.cat.gy);
    if (Math.hypot(sx - catPos.x, sy - (catPos.y + 8)) < 26 && !this.placingItemId && !this.editMode) {
      if (this.cat.petCooldown <= 0) {
        this.cat.petCooldown = 3.5;
        this.state.coins += 12;
        this.state.hype = Math.min(100, this.state.hype + 8);
        this.state.stats.catPets = (this.state.stats.catPets || 0) + 1;
        this.addXp(6, catPos.x, catPos.y - 18);
        this.spawnFloat('🐱 Mırrr! +12 🪙', catPos.x, catPos.y - 32, '#fde047');
        sfx.pop();
        this.onUIUpdate();
      } else {
        this.spawnFloat('🐱 Mırrr ♥', catPos.x, catPos.y - 24, '#f9a8d4');
      }
      return;
    }

    // Edit / Move Furniture Mode
    if (this.editMode) {
      const clickedObj = this.state.objects.find((o) => o.gx === gx && o.gy === gy);
      if (!this.movingObject) {
        if (clickedObj) {
          this.movingObject = clickedObj;
          const it = getShopItemById(clickedObj.itemId);
          sfx.pop();
          this.onToast(`📦 ${it?.name || 'Eşya'} seçildi — Taşımak için boş bir kareye tıkla!`);
          this.onUIUpdate();
        } else {
          this.onToast('Önce taşımak istediğin bir masa, tezgâh veya dekor seç.');
        }
        return;
      }

      // If user clicks another object while moving, switch selection to it
      if (clickedObj && clickedObj.id !== this.movingObject.id) {
        this.movingObject = clickedObj;
        const it = getShopItemById(clickedObj.itemId);
        sfx.pop();
        this.onToast(`📦 ${it?.name || 'Eşya'} seçildi — Boş bir kareye tıkla!`);
        this.onUIUpdate();
        return;
      }

      // If user clicks the same tile, deselect
      if (clickedObj && clickedObj.id === this.movingObject.id) {
        this.movingObject = null;
        sfx.pop();
        this.onUIUpdate();
        return;
      }

      // Move to empty valid tile
      if (!this.canPlaceAt(gx, gy)) {
        this.onToast('Giriş kapısına yerleştiremezsin! Başka bir boş kare seç.');
        return;
      }
      this.movingObject.gx = gx;
      this.movingObject.gy = gy;
      const p = this.renderer.gridToScreen(gx, gy);
      this.spawnFloat('✨ Taşındı!', p.x, p.y - 14, '#86efac');
      this.movingObject = null;
      sfx.pop();
      this.save();
      this.onUIUpdate();
      return;
    }

    // Placement mode
    if (this.placingItemId) {
      if (!this.canPlaceAt(gx, gy)) {
        this.onToast('Bu kare dolu veya giriş kapısı! Boş bir kare seç.');
        return;
      }
      const item = getShopItemById(this.placingItemId);
      if (this.state.coins < item.price) {
        this.cancelPlacement();
        return;
      }
      this.state.coins -= item.price;
      const newObj = {
        id: 'o_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        itemId: item.id,
        type: item.type,
        gx,
        gy,
      };
      if (item.type === 'stove' || item.type === 'espresso') newObj.cooking = null;
      if (item.type === 'counter') {
        newObj.dishId = null;
        newObj.portions = 0;
      }
      if (item.type === 'table' || item.type === 'game_table') {
        newObj.occupiedBy = null;
        newObj.dirty = false;
      }
      this.state.objects.push(newObj);
      this.state.stats.placed += 1;
      const p = this.renderer.gridToScreen(gx, gy);
      this.spawnFloat(`+${item.pop} ⭐`, p.x, p.y - 10, '#fdba74');
      this.addXp(15, p.x, p.y - 24);
      sfx.pop();
      this.placingItemId = null;
      this.save();
      this.onUIUpdate();
      this.onToast(`${item.icon} ${item.name} kafeye yerleştirildi!`);
      return;
    }

    // Interact with clicked object
    const obj = this.state.objects.find((o) => o.gx === gx && o.gy === gy);
    if (!obj) return;

    if (obj.type === 'stove' || obj.type === 'espresso') {
      if (!obj.cooking) {
        this.onOpenRecipeModal(obj);
      } else if (obj.cooking.elapsed >= obj.cooking.duration) {
        this.serveReadyStation(obj);
      } else {
        const left = Math.ceil(obj.cooking.duration - obj.cooking.elapsed);
        this.onToast(`Pişiyor... (${left} sn kaldı)`);
      }
    } else if ((obj.type === 'table' || obj.type === 'game_table') && obj.dirty) {
      this.cleanTable(obj);
    } else if (obj.type === 'game_table') {
      if (this.onOpenMiniGames) this.onOpenMiniGames('okey');
    } else if (obj.type === 'counter') {
      if (obj.dishId && obj.portions > 0) {
        const rec = getRecipeById(obj.dishId);
        this.onToast(`${rec?.icon || '🍽️'} ${rec?.name || 'Yemek'} — ${obj.portions} porsiyon hazır!`);
      } else {
        this.onToast('Boş servis tezgâhı. Ocak veya espresso makinesinden yemek pişir!');
      }
    } else if (obj.type === 'register') {
      const pending = Math.floor(obj.pendingCoins || 0);
      if (pending > 0) {
        this.state.coins += pending;
        obj.pendingCoins = 0;
        const p = this.renderer.gridToScreen(obj.gx, obj.gy);
        this.spawnFloat(`🧾 Kasa +${pending} 🪙`, p.x, p.y - 26, '#fde047');
        this.addXp(4, p.x, p.y - 42);
        sfx.coin();
        this.onToast(`🧾 Kasadan +${pending} 🪙 tahsil edildi!`);
        this.save(false);
        this.onUIUpdate();
      } else {
        sfx.pop();
        this.onToast('🧾 Yazar Kasa hazır! Müşteriler hesap ödedikçe +%25 kasa primi burada birikir.');
      }
    }
  }

  startCooking(stationObj, recipeId) {
    const rec = getRecipeById(recipeId);
    if (!rec) return false;
    if (this.state.coins < rec.cost) {
      this.onToast(`Malzeme için ${rec.cost} 🪙 gerekli!`);
      return false;
    }
    this.state.coins -= rec.cost;
    stationObj.cooking = {
      recipeId: rec.id,
      elapsed: 0,
      duration: Math.max(1.8, rec.cookSec / this.cookSpeedMultiplier),
      notified: false,
    };
    sfx.cookStart();
    this.onUIUpdate();
    return true;
  }

  serveReadyStation(stationObj, silent = false) {
    if (!stationObj.cooking || stationObj.cooking.elapsed < stationObj.cooking.duration) return false;
    const rec = getRecipeById(stationObj.cooking.recipeId);
    if (!rec) return false;

    // Find counter with same dish or empty counter
    let counter =
      this.state.objects.find((o) => o.type === 'counter' && o.dishId === rec.id && o.portions < 20) ||
      this.state.objects.find((o) => o.type === 'counter' && (!o.dishId || o.portions === 0));

    if (!counter) {
      if (!silent) this.onToast('Boş servis tezgâhı yok! Mağazadan yeni Servis Tezgâhı al.');
      return false;
    }

    counter.dishId = rec.id;
    counter.portions = (counter.portions || 0) + rec.portions;
    stationObj.cooking = null;
    this.state.stats.cooked += 1;

    const p = this.renderer.gridToScreen(counter.gx, counter.gy);
    this.spawnFloat(`+${rec.portions} ${rec.icon}`, p.x, p.y - 16, '#86efac');
    this.addXp(rec.xp, p.x, p.y - 26);
    if (!silent) sfx.readyDing();
    this.onUIUpdate();
    return true;
  }

  cleanTable(tableObj, byStaff = false) {
    if (!tableObj.dirty) return;
    tableObj.dirty = false;
    this.state.stats.cleaned += 1;
    const bonus = 6 + (this.state.staff.waiter || 0) * 3;
    this.state.coins += bonus;
    const p = this.renderer.gridToScreen(tableObj.gx, tableObj.gy);
    this.spawnFloat(`🧹 +${bonus} 🪙`, p.x, p.y - 12, '#fde047');
    if (!byStaff) sfx.clean();
    this.onUIUpdate();
  }

  acceptSongRequest() {
    const req = this.pendingSongRequest;
    if (!req) return;
    jukebox.playSong(req.song.id);
    this.state.coins += req.rewardCoins;
    this.state.hype = Math.min(100, this.state.hype + req.rewardHype);
    this.state.stats.songsAccepted = (this.state.stats.songsAccepted || 0) + 1;
    this.pendingSongRequest = null;
    sfx.coin();
    this.onToast(`🎵 "${req.song.title}" çalıyor! +${req.rewardCoins} 🪙 ve +%${req.rewardHype} Hype`);
    this.onUIUpdate();
  }

  rejectSongRequest() {
    this.pendingSongRequest = null;
    this.onUIUpdate();
  }

  placeMiniGameBet(bet) {
    if (bet <= 0) return true;
    if (this.state.coins < bet) {
      this.onToast(`Turnuva bahsi için ${bet} 🪙 gerekli!`);
      return false;
    }
    this.state.coins -= bet;
    this.onUIUpdate();
    return true;
  }

  awardMiniGameWin(gameName, coins, xp, bet = 0) {
    const totalCoins = coins + bet * 2;
    this.state.coins += totalCoins;
    this.state.stats.gamesWon = (this.state.stats.gamesWon || 0) + 1;
    if (bet > 0) this.state.trophies = (this.state.trophies || 0) + 1;
    this.addXp(xp);
    this.state.hype = Math.min(100, this.state.hype + 18);
    sfx.levelUp();
    this.spawnConfetti();
    this.save();
    this.onUIUpdate();
    this.onToast(
      `🏆 ${gameName} kazandın! +${totalCoins} 🪙, +${xp} XP${bet > 0 ? ' ve +1 Turnuva Kupası!' : ''}`
    );
  }

  triggerParty() {
    if (this.state.hype < 100 || this.partyTimer > 0) return;
    this.state.hype = 0;
    this.partyTimer = 22;
    this.state.stats.parties += 1;
    sfx.party();
    this.onToast('🎉 KAFE PARTİSİ BAŞLADI! 22 sn boyunca 2x Bahşiş ve Müşteri Akını!');
    this.onUIUpdate();
  }

  hireOrUpgradeStaff(staffId) {
    const def = STAFF_CATALOG.find((s) => s.id === staffId);
    if (!def) return;
    const curLv = this.state.staff[staffId] || 0;
    if (curLv >= def.maxLv) return;
    const price = Math.round(def.basePrice * Math.pow(1.65, curLv));
    if (this.state.coins < price) {
      this.onToast(`Yeterli altın yok! (${price} 🪙 gerekli)`);
      return;
    }
    this.state.coins -= price;
    this.state.staff[staffId] = curLv + 1;
    this._syncStaffAgents();
    sfx.levelUp();
    this.save();
    this.onUIUpdate();
    this.onToast(`${def.icon} ${def.name} Seviye ${curLv + 1} oldu!`);
  }

  expandCafe(targetSize) {
    const exp = EXPANSIONS.find((e) => e.size === targetSize);
    if (!exp || this.state.gridSize >= exp.size) return;
    if (this.state.level < exp.minLv) {
      this.onToast(`Bu genişletme için Seviye ${exp.minLv} gerekli!`);
      return;
    }
    if (this.state.coins < exp.cost) {
      this.onToast(`Yeterli altın yok! (${exp.cost} 🪙 gerekli)`);
      return;
    }
    this.state.coins -= exp.cost;
    const oldSize = this.state.gridSize;
    this.state.gridSize = exp.size;
    // Award a free bonus table in the newly opened wing!
    const bonusGx = Math.min(exp.size - 2, oldSize);
    const bonusGy = Math.min(exp.size - 3, oldSize - 2);
    if (!this.state.objects.some((o) => o.gx === bonusGx && o.gy === bonusGy)) {
      const isVip = exp.size >= 14;
      this.state.objects.push({
        id: 'o_exp_' + Date.now(),
        itemId: isVip ? 'table_lux' : 'table_game',
        type: isVip ? 'table' : 'game_table',
        gx: bonusGx,
        gy: bonusGy,
        occupiedBy: null,
        dirty: false,
      });
    }
    sfx.levelUp();
    this.spawnConfetti();
    this.save();
    this.onUIUpdate();
    this.onToast(`📐 Mekân ${exp.label} boyutuna büyütüldü! ${exp.bonus || ''}`);
  }

  claimQuest(questId) {
    const q = QUEST_TEMPLATES.find((t) => t.id === questId);
    if (!q || this.state.claimedQuests.includes(questId)) return;
    if ((this.state.stats[q.metric] || 0) < q.target) return;
    this.state.claimedQuests.push(questId);
    this.state.coins += q.rewardCoins;
    this.state.gems += q.rewardGems;
    sfx.levelUp();
    this.save();
    this.onUIUpdate();
    this.onToast(`🏆 Görev tamamlandı! +${q.rewardCoins} 🪙 ve +${q.rewardGems} 💎`);
  }

  _generateCateringOrder() {
    const unlocked = RECIPES.filter((r) => r.unlockLv <= this.state.level);
    const pick1 = unlocked[Math.floor(Math.random() * unlocked.length)];
    const pick2 = unlocked.length > 1
      ? unlocked.filter((r) => r.id !== pick1.id)[Math.floor(Math.random() * (unlocked.length - 1))]
      : pick1;
    const qty1 = 3 + Math.min(4, this.state.level);
    const qty2 = 2 + Math.min(3, this.state.level);
    const items = pick1.id === pick2.id
      ? [{ recipeId: pick1.id, qty: qty1 + 2 }]
      : [
          { recipeId: pick1.id, qty: qty1 },
          { recipeId: pick2.id, qty: qty2 },
        ];
    const baseVal = items.reduce((s, it) => s + (getRecipeById(it.recipeId)?.price || 30) * it.qty, 0);
    this.state.cateringOrder = {
      client: ['Üniversite Etkinliği', 'Ofis Kahvaltısı', 'Doğum Günü Partisi', 'Kitap Kulübü'][
        Math.floor(Math.random() * 4)
      ],
      items,
      rewardCoins: Math.round(baseVal * 1.65),
      rewardGems: 2 + Math.floor(this.state.level / 2),
      rewardXp: 75 + this.state.level * 25,
    };
  }

  getCounterStock(recipeId) {
    return this.state.objects
      .filter((o) => o.type === 'counter' && o.dishId === recipeId)
      .reduce((sum, o) => sum + (o.portions || 0), 0);
  }

  canDeliverCatering() {
    const ord = this.state.cateringOrder;
    if (!ord) return false;
    return ord.items.every((it) => this.getCounterStock(it.recipeId) >= it.qty);
  }

  deliverCatering() {
    if (!this.canDeliverCatering()) {
      this.onToast('Tezgâhlarda yeterli porsiyon yok! Önce tarifleri pişir.');
      return;
    }
    const ord = this.state.cateringOrder;
    for (const it of ord.items) {
      let rem = it.qty;
      for (const c of this.state.objects) {
        if (c.type === 'counter' && c.dishId === it.recipeId && c.portions > 0 && rem > 0) {
          const take = Math.min(c.portions, rem);
          c.portions -= take;
          rem -= take;
          if (c.portions === 0) c.dishId = null;
        }
      }
    }
    this.state.coins += ord.rewardCoins;
    this.state.gems += ord.rewardGems;
    this.state.stats.cateringDone += 1;
    this.addXp(ord.rewardXp);
    sfx.party();
    this.onToast(`🚚 Katering teslim edildi! +${ord.rewardCoins} 🪙 ve +${ord.rewardGems} 💎`);
    this._generateCateringOrder();
    this.save();
    this.onUIUpdate();
  }

  update(rawDt) {
    const dt = Math.min(0.08, rawDt) * this.speed;
    this.time += dt;

    // Party mode timer & confetti
    if (this.partyTimer > 0) {
      this.partyTimer = Math.max(0, this.partyTimer - dt);
      if (Math.random() < dt * 8) this.spawnConfetti();
    }

    // Match Day (Derbi Günü) timer & cooldown
    if (this.matchDayTimer > 0) {
      this.matchDayTimer = Math.max(0, this.matchDayTimer - dt);
    }
    if (this.matchDayCooldown > 0) {
      this.matchDayCooldown = Math.max(0, this.matchDayCooldown - rawDt);
    }

    // Dynamic Weather / Day-Night cycle
    this.weatherTimer -= rawDt;
    if (this.weatherTimer <= 0) {
      this.cycleWeather(false);
    }

    // Cafe Cat (Tekir) cozy roaming
    const N = this.state.gridSize;
    if (this.cat.petCooldown > 0) this.cat.petCooldown = Math.max(0, this.cat.petCooldown - rawDt);
    if (this.cat.wait > 0) {
      this.cat.wait -= dt;
    } else {
      const arrived = this._moveToward(this.cat, this.cat.tx, this.cat.ty, 1.15, dt);
      this.cat.facing = this.cat.tx >= this.cat.gx ? 1 : -1;
      if (arrived) {
        this.cat.wait = 2.0 + Math.random() * 2.5;
        this.cat.tx = 1.2 + Math.random() * (N - 2.6);
        this.cat.ty = 2.5 + Math.random() * (N - 3.6);
      }
    }

    // Update cooking stations
    for (const obj of this.state.objects) {
      if ((obj.type === 'stove' || obj.type === 'espresso') && obj.cooking) {
        if (obj.cooking.elapsed < obj.cooking.duration) {
          obj.cooking.elapsed += dt;
          if (Math.random() < dt * 4) {
            const p = this.renderer.gridToScreen(obj.gx, obj.gy);
            this.spawnSteam(p.x, p.y - 12);
          }
          if (obj.cooking.elapsed >= obj.cooking.duration && !obj.cooking.notified) {
            obj.cooking.notified = true;
            sfx.readyDing();
          }
        }
      }
    }

    // Auto-clean dirty tables after 8s so customer flow NEVER stalls empty
    for (const obj of this.state.objects) {
      if ((obj.type === 'table' || obj.type === 'game_table') && obj.dirty) {
        obj.dirtyTimer = (obj.dirtyTimer || 0) + dt;
        if (obj.dirtyTimer >= 8) {
          obj.dirty = false;
          obj.dirtyTimer = 0;
        }
      }
    }

    // Spawn customers steadily
    const maxCust = Math.min(
      14,
      4 + Math.floor(this.popularity / 10) + (this.partyTimer > 0 ? 4 : 0) + (this.matchDayTimer > 0 ? 4 : 0)
    );
    this.spawnCooldown -= dt;
    if (this.spawnCooldown <= 0 && this.customers.length < maxCust) {
      this._trySpawnCustomer();
      this.spawnCooldown =
        this.partyTimer > 0 || this.matchDayTimer > 0 ? 0.9 : Math.max(1.3, 2.8 - this.popularity * 0.02);
    }

    // Update customers
    this._updateCustomers(dt);

    // Update staff automation
    this._updateStaff(dt);

    // Update particles & floating text
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt * 0.9;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 28 * dt;
      ft.life -= dt * 0.85;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // Street cars & pedestrians animation (60fps lightweight)
    for (const car of this.streetCars) {
      car.pos += car.speed * car.dir * rawDt;
      if (car.pos > 1.25) car.pos = -0.25;
      if (car.pos < -0.25) car.pos = 1.25;
    }
    for (const w of this.streetWalkers) {
      w.pos += w.speed * w.dir * rawDt;
      w.phase += rawDt * 7;
      if (w.pos > 1.15) w.pos = -0.15;
      if (w.pos < -0.15) w.pos = 1.15;
    }

    // Customer Song Request generator
    if (!this.pendingSongRequest) {
      this.songRequestTimer -= rawDt;
      if (this.songRequestTimer <= 0) {
        this.songRequestTimer = 22 + Math.random() * 14;
        const candidates = SONGS.filter((s) => s.id !== jukebox.currentSong.id);
        const pick = candidates[Math.floor(Math.random() * candidates.length)] || SONGS[0];
        const names = ['Ahmet Bey', 'Zeynep Hanım', 'Kerem', 'Elif', 'Hasan Abi', 'Selin'];
        this.pendingSongRequest = {
          customerName: names[Math.floor(Math.random() * names.length)],
          song: pick,
          rewardCoins: 30 + this.state.level * 10,
          rewardHype: 15,
        };
        sfx.pop();
        this.onUIUpdate();
      }
    }

    // Auto-save every 15s
    this.autoSaveTimer += rawDt;
    if (this.autoSaveTimer >= 15) {
      this.autoSaveTimer = 0;
      this.save(false);
    }
  }

  _trySpawnCustomer(startSeated = false) {
    const stockedCounters = this.state.objects.filter(
      (o) => o.type === 'counter' && o.dishId && o.portions > 0
    );
    const freeTables = this.state.objects.filter(
      (o) => (o.type === 'table' || o.type === 'game_table') && !o.occupiedBy && !o.dirty
    );
    if (!freeTables.length) return;

    const table = freeTables[Math.floor(Math.random() * freeTables.length)];
    const hasFood = stockedCounters.length > 0;
    const counter = hasFood ? stockedCounters[Math.floor(Math.random() * stockedCounters.length)] : null;
    const rec = counter ? getRecipeById(counter.dishId) : null;

    // Roll customer archetype (higher popularity => more VIPs!)
    const roll = Math.random();
    let archetype = CUSTOMER_TYPES[0];
    const vipChance = Math.min(0.32, 0.08 + this.popularity * 0.0025);
    if (roll < vipChance * 0.45) archetype = CUSTOMER_TYPES[3]; // Gourmet
    else if (roll < vipChance) archetype = CUSTOMER_TYPES[4]; // Influencer
    else if (roll < 0.55) archetype = CUSTOMER_TYPES[2]; // Business
    else if (roll < 0.8) archetype = CUSTOMER_TYPES[1]; // Student

    const skins = ['#f3cfb0', '#eab990', '#e0ac80', '#f6dac0'];
    const hairs = ['#1c1917', '#3b2416', '#573720', '#78716c', '#292524'];
    const coats = ['#334155', '#1e3a5f', '#7c2d12', '#14532d', '#4c1d95', '#831843', '#475569'];
    const pants = ['#0f172a', '#1e293b', '#27272a', '#3f3f46'];

    const N = this.state.gridSize;
    const cid = 'c_' + this._nextCustId++;
    table.occupiedBy = cid;

    // Pick one of the 4 chair seats around the table so customer sits ON a chair, not on the table!
    const seatSlots = [
      { dx: -0.34, dy: 0.22 }, // front-left chair
      { dx: 0.34, dy: 0.22 },  // front-right chair
      { dx: -0.34, dy: -0.18 }, // back-left chair
      { dx: 0.34, dy: -0.18 },  // back-right chair
    ];
    const seat = seatSlots[Math.floor(Math.random() * 2)]; // front-facing chairs look super natural

    this.customers.push({
      id: cid,
      archetype,
      color: coats[Math.floor(Math.random() * coats.length)],
      pants: pants[Math.floor(Math.random() * pants.length)],
      skin: skins[Math.floor(Math.random() * skins.length)],
      hair: hairs[Math.floor(Math.random() * hairs.length)],
      mustache: Math.random() < 0.32,
      hat: archetype.hat,
      seatDx: seat.dx,
      seatDy: seat.dy,
      gx: startSeated ? table.gx + seat.dx : N - 0.6,
      gy: startSeated ? table.gy + seat.dy : N + 0.55,
      state: startSeated ? 'eating' : counter && rec ? 'to_counter' : 'to_table',
      counterId: counter ? counter.id : null,
      tableId: table.id,
      recipeId: rec ? rec.id : 'cay',
      wantedIcon: startSeated ? null : rec ? rec.icon : table.type === 'game_table' ? '🎲' : '🫖',
      chatter: startSeated ? CUSTOMER_CHATTER[Math.floor(Math.random() * CUSTOMER_CHATTER.length)] : null,
      chatterTimer: startSeated ? 4.0 : 0,
      carrying: false,
      eatElapsed: 0,
      eatDuration: 5.5 + Math.random() * 3.0,
      anim: 0,
    });
  }

  _moveToward(agent, tx, ty, speed, dt) {
    const dx = tx - agent.gx;
    const dy = ty - agent.gy;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.08) {
      agent.gx = tx;
      agent.gy = ty;
      return true;
    }
    const step = Math.min(dist, speed * dt);
    agent.gx += (dx / dist) * step;
    agent.gy += (dy / dist) * step;
    agent.anim += dt;
    return false;
  }

  _updateCustomers(dt) {
    const N = this.state.gridSize;
    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const table = this.state.objects.find((o) => o.id === c.tableId);
      const counter = this.state.objects.find((o) => o.id === c.counterId);

      if (c.state === 'to_counter') {
        if (!counter || !counter.dishId || counter.portions <= 0 || !table) {
          if (table) table.occupiedBy = null;
          c.state = 'leaving';
          c.wantedIcon = '😕';
          continue;
        }
        const arrived = this._moveToward(c, counter.gx, counter.gy + 0.65, 2.3, dt);
        if (arrived) {
          counter.portions -= 1;
          if (counter.portions <= 0) counter.dishId = null;
          c.carrying = true;
          c.state = 'to_table';
        }
      } else if (c.state === 'to_table') {
        if (!table) {
          c.state = 'leaving';
          continue;
        }
        const arrived = this._moveToward(
          c,
          table.gx + (c.seatDx || -0.34),
          table.gy + (c.seatDy || 0.22),
          2.3,
          dt
        );
        if (arrived) {
          c.state = 'eating';
          c.wantedIcon = null;
          if (Math.random() < 0.45) {
            c.chatter = CUSTOMER_CHATTER[Math.floor(Math.random() * CUSTOMER_CHATTER.length)];
            c.chatterTimer = 3.2;
          }
        }
      } else if (c.state === 'eating') {
        if (c.chatterTimer > 0) {
          c.chatterTimer -= dt;
          if (c.chatterTimer <= 0) c.chatter = null;
        }
        c.eatElapsed += dt;
        if (c.eatElapsed >= c.eatDuration) {
          const rec = getRecipeById(c.recipeId);
          const tblDef = table ? getShopItemById(table.itemId) : null;
          const partyMult = this.partyTimer > 0 ? 2.0 : 1.0;
          const derbyMult = this.matchDayTimer > 0 ? 2.0 : 1.0;
          const rainHotMult = this.weather === 'rain' && rec?.hot ? 1.5 : 1.0;
          const waiterBonus = 1 + (this.state.staff.waiter || 0) * 0.08;
          const luxBonus = 1 + (tblDef?.tipBonus || 0);
          const payout = Math.round(
            (rec?.price || 25) * c.archetype.tipMult * partyMult * derbyMult * rainHotMult * waiterBonus * luxBonus
          );
          const xpGain = Math.round(8 * c.archetype.xpMult);

          if (!Array.isArray(this.state.veresiyeList)) this.state.veresiyeList = [];
          if (this.state.veresiyeList.length < 4 && Math.random() < 0.16) {
            const vNames = ['Mahmut Abi', 'Selma Teyze', 'Fikret Usta', 'Derya', 'Orhan Bey'];
            const vName = vNames[Math.floor(Math.random() * vNames.length)];
            this.state.veresiyeList.push({
              id: 'v_' + Date.now() + '_' + Math.floor(Math.random() * 999),
              name: vName,
              amount: payout,
              readyAt: Date.now() + 18000,
            });
            const pv = this.renderer.gridToScreen(c.gx, c.gy);
            this.spawnFloat(`📓 Veresiye (${payout} 🪙)`, pv.x, pv.y - 24, '#93c5fd');
          } else {
            this.state.coins += payout;
            const p = this.renderer.gridToScreen(c.gx, c.gy);
            this.spawnFloat(`+${payout} 🪙`, p.x, p.y - 24, '#fde047');
            const reg = this.state.objects.find((o) => o.type === 'register');
            if (reg) {
              const registerBonus = Math.max(5, Math.round(payout * 0.25));
              reg.pendingCoins = (reg.pendingCoins || 0) + registerBonus;
            }
            sfx.coin();
          }

          this.state.stats.served += 1;
          if (this.partyTimer <= 0) {
            this.state.hype = Math.min(100, this.state.hype + c.archetype.hype);
          }

          const p = this.renderer.gridToScreen(c.gx, c.gy);
          this.addXp(xpGain, p.x, p.y - 38);

          if (c.archetype.id === 'influencer' && this.partyTimer <= 0) {
            this.onToast('📸 Fenomen kafeni paylaştı! +35% Parti Hype!');
          }

          if (table) {
            table.occupiedBy = null;
            table.dirty = true;
          }
          c.state = 'leaving';
          c.wantedIcon = '😋';
          this.onUIUpdate();
        }
      } else if (c.state === 'leaving') {
        const arrived = this._moveToward(c, N - 0.5, N + 0.65, 2.4, dt);
        if (arrived) {
          this.customers.splice(i, 1);
        }
      }
    }
  }

  _updateStaff(dt) {
    for (const s of this.staffAgents) {
      s.cooldown -= dt;
      this._moveToward(s, s.tx, s.ty, 2.6, dt);
      if (s.cooldown > 0) continue;

      const lv = this.state.staff[s.role] || 1;
      s.cooldown = Math.max(0.9, 3.0 - lv * 0.4);

      if (s.role === 'waiter') {
        const dirtyTbl = this.state.objects.find((o) => (o.type === 'table' || o.type === 'game_table') && o.dirty);
        if (dirtyTbl) {
          s.tx = dirtyTbl.gx;
          s.ty = dirtyTbl.gy + 0.5;
          this.cleanTable(dirtyTbl, true);
        }
      } else if (s.role === 'barista') {
        const readyEsp = this.state.objects.find(
          (o) => o.type === 'espresso' && o.cooking && o.cooking.elapsed >= o.cooking.duration
        );
        if (readyEsp) {
          s.tx = readyEsp.gx;
          s.ty = readyEsp.gy + 0.6;
          this.serveReadyStation(readyEsp, true);
          continue;
        }
        const idleEsp = this.state.objects.find((o) => o.type === 'espresso' && !o.cooking);
        if (idleEsp) {
          const unlocked = RECIPES.filter((r) => r.station === 'espresso' && r.unlockLv <= this.state.level);
          const pick = unlocked[unlocked.length - 1];
          if (pick && this.state.coins >= pick.cost) {
            s.tx = idleEsp.gx;
            s.ty = idleEsp.gy + 0.6;
            this.startCooking(idleEsp, pick.id);
          }
        }
      } else if (s.role === 'chef') {
        const readyStove = this.state.objects.find(
          (o) => o.type === 'stove' && o.cooking && o.cooking.elapsed >= o.cooking.duration
        );
        if (readyStove) {
          s.tx = readyStove.gx;
          s.ty = readyStove.gy + 0.6;
          this.serveReadyStation(readyStove, true);
          continue;
        }
        const idleStove = this.state.objects.find((o) => o.type === 'stove' && !o.cooking);
        if (idleStove) {
          const unlocked = RECIPES.filter((r) => r.station === 'stove' && r.unlockLv <= this.state.level);
          const pick = unlocked[unlocked.length - 1];
          if (pick && this.state.coins >= pick.cost) {
            s.tx = idleStove.gx;
            s.ty = idleStove.gy + 0.6;
            this.startCooking(idleStove, pick.id);
          }
        }
      }
    }
  }
}
