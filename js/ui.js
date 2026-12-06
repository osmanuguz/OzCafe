import { sfx } from './audio.js';
import { renderMiniGameHub } from './minigames.js';
import { SONGS, jukebox } from './music.js';
import {
  ACHIEVEMENTS,
  CAFE_THEMES,
  EXPANSIONS,
  QUEST_TEMPLATES,
  RECIPES,
  SHOP_ITEMS,
  STAFF_CATALOG,
  WHEEL_REWARDS,
  getRecipeById,
  getShopItemById,
  xpForLevel,
} from './data.js';

export class CafeUI {
  constructor() {
    this.el = {
      rankText: document.getElementById('cafeRankText'),
      level: document.getElementById('hudLevel'),
      xpText: document.getElementById('hudXpText'),
      xpFill: document.getElementById('hudXpFill'),
      coins: document.getElementById('hudCoins'),
      gems: document.getElementById('hudGems'),
      pop: document.getElementById('hudPop'),
      hypeFill: document.getElementById('hudHypeFill'),
      hypeText: document.getElementById('hudHypeText'),
      btnParty: document.getElementById('btnParty'),
      btnWeather: document.getElementById('btnWeather'),
      partyBanner: document.getElementById('partyBanner'),
      partyTimer: document.getElementById('partyTimer'),
      derbyBanner: document.getElementById('derbyBanner'),
      derbyTimer: document.getElementById('derbyTimer'),
      placementBanner: document.getElementById('placementBanner'),
      placementText: document.getElementById('placementText'),
      btnSellSelected: document.getElementById('btnSellSelected'),
      btnEditMode: document.getElementById('btnEditMode'),
      cateringBadge: document.getElementById('cateringBadge'),
      questBadge: document.getElementById('questBadge'),
      wheelBadge: document.getElementById('wheelBadge'),
      extrasBadge: document.getElementById('extrasBadge'),
      expandBadge: document.getElementById('expandBadge'),
      toast: document.getElementById('toast'),
      modalBackdrop: document.getElementById('modalBackdrop'),
      modalTitle: document.getElementById('modalTitle'),
      modalBody: document.getElementById('modalBody'),
      modalClose: document.getElementById('modalClose'),
      songRequestBox: document.getElementById('songRequestBox'),
      srText: document.getElementById('srText'),
      srReward: document.getElementById('srReward'),
    };
    this._toastTimer = null;
    this.activeModal = null;
    this.activeStation = null;
  }

  showToast(msg) {
    this.el.toast.textContent = msg;
    this.el.toast.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.el.toast.classList.add('hidden'), 2600);
  }

  updateHud(game) {
    const s = game.state;
    const needXp = xpForLevel(s.level);
    this.el.rankText.textContent = `${game.rankName} • Seviye ${s.level}`;
    this.el.level.textContent = String(s.level);
    this.el.xpText.textContent = `${s.xp}/${needXp} XP`;
    this.el.xpFill.style.width = `${Math.min(100, (s.xp / needXp) * 100)}%`;

    this.el.coins.textContent = String(s.coins);
    this.el.gems.textContent = String(s.gems);
    this.el.pop.textContent = String(game.popularity);

    const hypePct = Math.round(s.hype);
    this.el.hypeFill.style.width = `${hypePct}%`;
    this.el.hypeText.textContent = `${hypePct}%`;

    this.el.btnParty.classList.toggle('hidden', hypePct < 100 || game.partyTimer > 0);
    this.el.partyBanner.classList.toggle('hidden', game.partyTimer <= 0);
    if (game.partyTimer > 0) {
      this.el.partyTimer.textContent = String(Math.ceil(game.partyTimer));
    }

    if (this.el.derbyBanner) {
      this.el.derbyBanner.classList.toggle('hidden', game.matchDayTimer <= 0);
      if (game.matchDayTimer > 0) {
        this.el.derbyTimer.textContent = String(Math.ceil(game.matchDayTimer));
      }
    }
    if (this.el.btnWeather) {
      this.el.btnWeather.textContent = game.weather === 'sunny' ? '☀️' : game.weather === 'rain' ? '🌧️' : '🌆';
    }
    if (this.el.wheelBadge) {
      this.el.wheelBadge.classList.toggle('hidden', !game.canSpinWheel());
    }
    if (this.el.extrasBadge) {
      const readyVer = (s.veresiyeList || []).filter((v) => Date.now() >= v.readyAt).length;
      const readyAch = ACHIEVEMENTS.filter(
        (a) => !(s.claimedAchievements || []).includes(a.id) && (s.stats[a.metric] || 0) >= a.target
      ).length;
      this.el.extrasBadge.classList.toggle('hidden', readyVer + readyAch === 0);
    }
    if (this.el.expandBadge) {
      const nextExp = EXPANSIONS.find((e) => e.size > s.gridSize);
      const canExp = nextExp && s.level >= nextExp.minLv && s.coins >= nextExp.cost;
      this.el.expandBadge.classList.toggle('hidden', !canExp);
    }

    if (game.placingItemId) {
      const it = getShopItemById(game.placingItemId);
      this.el.placementText.textContent = `${it.icon} ${it.name} (${it.price} 🪙) — Yerleştirmek için kafede boş bir kareye dokun`;
      this.el.placementBanner.classList.remove('hidden');
      this.el.btnSellSelected?.classList.add('hidden');
    } else if (game.editMode) {
      if (game.movingObject) {
        const it = getShopItemById(game.movingObject.itemId);
        this.el.placementText.textContent = `📦 ${it?.icon || '🪑'} ${it?.name || 'Eşya'} seçildi — Taşımak için boş bir kareye tıkla!`;
        this.el.btnSellSelected?.classList.remove('hidden');
      } else {
        this.el.placementText.textContent = '🛠️ Düzenleme Modu: Taşımak istediğin masa, ocak, tezgâh veya dekora tıkla!';
        this.el.btnSellSelected?.classList.add('hidden');
      }
      this.el.placementBanner.classList.remove('hidden');
    } else {
      this.el.placementBanner.classList.add('hidden');
      this.el.btnSellSelected?.classList.add('hidden');
    }
    if (this.el.btnEditMode) {
      this.el.btnEditMode.textContent = game.editMode ? '✅ Bitir' : '🛠️ Düzenle';
    }

    // Quest badge
    const claimable = QUEST_TEMPLATES.filter(
      (q) => !s.claimedQuests.includes(q.id) && (s.stats[q.metric] || 0) >= q.target
    ).length;
    this.el.questBadge.textContent = String(claimable);
    this.el.questBadge.classList.toggle('hidden', claimable === 0);

    // Catering ready badge
    this.el.cateringBadge.classList.toggle('hidden', !game.canDeliverCatering());

    // Customer Song Request floating card
    if (game.pendingSongRequest && this.el.songRequestBox) {
      const req = game.pendingSongRequest;
      this.el.srText.textContent = `${req.customerName}: "${req.song.title}" çalabilir misin?`;
      this.el.srReward.textContent = `Ödül: +${req.rewardCoins} 🪙 • +${req.rewardHype}% Hype`;
      this.el.songRequestBox.classList.remove('hidden');
    } else if (this.el.songRequestBox) {
      this.el.songRequestBox.classList.add('hidden');
    }
  }

  closeModal() {
    this.el.modalBackdrop.classList.add('hidden');
    this.activeModal = null;
    this.activeStation = null;
  }

  openModal(type, game, stationObj = null) {
    this.activeModal = type;
    this.activeStation = stationObj;
    this.el.modalBody.innerHTML = '';
    this.el.modalBackdrop.classList.remove('hidden');

    if (type === 'recipes') this._renderRecipes(game, stationObj);
    else if (type === 'shop') this._renderShop(game);
    else if (type === 'staff') this._renderStaff(game);
    else if (type === 'catering') this._renderCatering(game);
    else if (type === 'quests') this._renderQuests(game);
    else if (type === 'minigames') this._renderMiniGames(game, stationObj || 'okey');
    else if (type === 'music') this._renderMusic(game);
    else if (type === 'wheel') this._renderWheel(game);
    else if (type === 'extras') this._renderExtras(game, typeof stationObj === 'string' ? stationObj : 'veresiye');
    else if (type === 'expand') this._renderExpand(game);
  }

  _renderWheel(game) {
    this.el.modalTitle.textContent = '🎡 Günlük Kıraathane Çarkıfeleği';
    const grid = document.createElement('div');
    grid.className = 'wheel-grid';
    const slices = WHEEL_REWARDS.map((r) => {
      const d = document.createElement('div');
      d.className = 'wheel-slice';
      d.style.background = r.color;
      d.textContent = r.label;
      grid.appendChild(d);
      return d;
    });
    this.el.modalBody.appendChild(grid);

    const canSpin = game.canSpinWheel();
    const btn = document.createElement('button');
    btn.className = 'action-btn green';
    btn.disabled = !canSpin;
    btn.textContent = canSpin
      ? '🎡 ÇARKI ÜCRETSİZ ÇEVİR!'
      : `⏳ Sonraki Çevirme: ${game.getWheelCooldownSec()} sn`;
    btn.addEventListener('click', () => {
      if (!game.canSpinWheel()) return;
      btn.disabled = true;
      let step = 0;
      const timer = setInterval(() => {
        slices.forEach((el) => el.classList.remove('lit'));
        slices[step % slices.length].classList.add('lit');
        sfx.pop();
        step++;
        if (step >= 12) {
          clearInterval(timer);
          const reward = game.spinWheel();
          if (reward) {
            const winIdx = WHEEL_REWARDS.findIndex((x) => x.id === reward.id);
            slices.forEach((el) => el.classList.remove('lit'));
            if (winIdx >= 0) slices[winIdx].classList.add('lit');
          }
          btn.textContent = `⏳ Sonraki Çevirme: ${game.getWheelCooldownSec()} sn`;
        }
      }, 90);
    });
    this.el.modalBody.appendChild(btn);
  }

  _renderExtras(game, activeTab = 'veresiye') {
    this.el.modalTitle.textContent = '📓 Veresiye Defteri • Temalar • Başarımlar';
    const tabs = document.createElement('div');
    tabs.className = 'mg-tabs';
    [
      { id: 'veresiye', label: '📓 Veresiye' },
      { id: 'themes', label: '🎨 Temalar' },
      { id: 'achievements', label: '🏅 Başarımlar' },
    ].forEach((t) => {
      const b = document.createElement('button');
      b.className = `mg-tab ${activeTab === t.id ? 'active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        sfx.pop();
        this.openModal('extras', game, t.id);
      });
      tabs.appendChild(b);
    });
    this.el.modalBody.appendChild(tabs);

    const grid = document.createElement('div');
    grid.className = 'item-grid';

    if (activeTab === 'veresiye') {
      const list = game.state.veresiyeList || [];
      if (list.length === 0) {
        this.el.modalBody.insertAdjacentHTML(
          'beforeend',
          '<p style="color:#d6c0aa;font-size:13px;">Şu an açık veresiye yok. Müdavimler oturdukça yeni kayıtlar eklenecek!</p>'
        );
        return;
      }
      for (const v of list) {
        const ready = Date.now() >= v.readyAt;
        const payout = Math.round(v.amount * 1.4);
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div class="shop-name">📓 ${v.name}</div>
          <div class="shop-meta">Hesap: ${v.amount} 🪙 → Bahşişli Ödeme: <strong>+${payout} 🪙</strong></div>
        `;
        const btn = document.createElement('button');
        btn.className = ready ? 'action-btn green' : 'action-btn';
        btn.disabled = !ready;
        btn.textContent = ready
          ? `💰 Tahsil Et (+${payout} 🪙)`
          : `⏳ ${Math.ceil((v.readyAt - Date.now()) / 1000)} sn sonra ödeyecek`;
        btn.addEventListener('click', () => {
          game.collectVeresiye(v.id);
          this.openModal('extras', game, 'veresiye');
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
    } else if (activeTab === 'themes') {
      const unlocked = game.state.unlockedThemes || ['kiraathane'];
      for (const th of CAFE_THEMES) {
        const owned = unlocked.includes(th.id);
        const active = game.state.themeId === th.id;
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div class="shop-top">
            <div class="shop-ico">${th.icon}</div>
            <div>
              <div class="shop-name">${th.name}</div>
              <div class="shop-meta">${th.signTitle}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = active ? 'action-btn green' : 'action-btn';
        btn.disabled = active || (!owned && game.state.coins < th.price);
        btn.textContent = active ? '✅ Aktif Tema' : owned ? '🎨 Temayı Uygula' : `Satın Al (${th.price} 🪙)`;
        btn.addEventListener('click', () => {
          game.buyOrSelectTheme(th.id);
          this.openModal('extras', game, 'themes');
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
    } else {
      const claimed = game.state.claimedAchievements || [];
      for (const a of ACHIEVEMENTS) {
        const val = game.state.stats[a.metric] || 0;
        const done = val >= a.target;
        const isClaimed = claimed.includes(a.id);
        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div class="shop-top">
            <div class="shop-ico">${a.icon}</div>
            <div>
              <div class="shop-name">${a.title}</div>
              <div class="shop-meta">${a.desc} (${Math.min(val, a.target)}/${a.target})</div>
            </div>
          </div>
          <div class="shop-meta">Ödül: <strong>+${a.rewardCoins} 🪙</strong> • <strong>+${a.rewardGems} 💎</strong></div>
        `;
        const btn = document.createElement('button');
        btn.className = done && !isClaimed ? 'action-btn green' : 'action-btn';
        btn.disabled = !done || isClaimed;
        btn.textContent = isClaimed ? '🏅 Kazanıldı' : done ? '🎁 Rozeti Al' : 'Devam Ediyor...';
        btn.addEventListener('click', () => {
          game.claimAchievement(a.id);
          this.openModal('extras', game, 'achievements');
        });
        card.appendChild(btn);
        grid.appendChild(card);
      }
    }
    this.el.modalBody.appendChild(grid);
  }

  _renderMiniGames(game, initialTab) {
    this.el.modalTitle.textContent = '🎲 OzCafe Kıraathane — Okey • Pişti • UNO';
    renderMiniGameHub(this.el.modalBody, game, typeof initialTab === 'string' ? initialTab : 'okey');
  }

  _renderMusic(game) {
    this.el.modalTitle.textContent = '🎵 Kıraathane Müzik Kutusu (Jukebox)';
    const nowBar = document.createElement('div');
    nowBar.className = 'music-now';
    nowBar.innerHTML = `
      <span>🎶 Şu an: <strong>${jukebox.playing ? `${jukebox.currentSong.icon} ${jukebox.currentSong.title}` : 'Durduruldu'}</strong> • ${jukebox.currentSong.bpm} BPM</span>
      <button id="btnStopMusic" class="action-btn" style="width:auto;padding:5px 10px;font-size:12px;">${jukebox.playing ? '⏹ Durdur' : '▶ Başlat'}</button>
    `;
    this.el.modalBody.appendChild(nowBar);
    nowBar.querySelector('#btnStopMusic').addEventListener('click', () => {
      if (jukebox.playing) jukebox.stop();
      else jukebox.playSong(jukebox.currentSong.id);
      this.openModal('music', game);
    });

    const grid = document.createElement('div');
    grid.className = 'item-grid';
    for (const song of SONGS) {
      const playing = jukebox.playing && jukebox.currentSong.id === song.id;
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-top">
          <div class="shop-ico">${playing ? '🔊' : song.icon}</div>
          <div>
            <div class="shop-name">${song.title}</div>
            <div class="shop-meta">Canlı Kıraathane Melodisi • ${song.bpm} BPM</div>
          </div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = playing ? 'action-btn green' : 'action-btn';
      btn.textContent = playing ? '🎶 Çalıyor' : '▶ Bu Şarkıyı Çal';
      btn.addEventListener('click', () => {
        jukebox.playSong(song.id);
        this.showToast(`🎵 Çalıyor: ${song.title}`);
        this.openModal('music', game);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
    this.el.modalBody.appendChild(grid);
  }

  _renderRecipes(game, stationObj) {
    const filterStation = stationObj ? stationObj.type : null;
    this.el.modalTitle.textContent = filterStation === 'espresso'
      ? '☕ Espresso & İçecek Tarifleri'
      : filterStation === 'stove'
        ? '🍳 Ocak & Tatlı Tarifleri'
        : '📖 Şefin Tarif Kitabı';

    const grid = document.createElement('div');
    grid.className = 'item-grid';

    const list = filterStation ? RECIPES.filter((r) => r.station === filterStation) : RECIPES;
    for (const r of list) {
      const locked = game.state.level < r.unlockLv;
      const card = document.createElement('div');
      card.className = locked ? 'shop-card locked' : 'shop-card';
      const cookTime = Math.max(1.8, r.cookSec / game.cookSpeedMultiplier).toFixed(1);
      card.innerHTML = `
        <div class="shop-top">
          <div class="shop-ico">${r.icon}</div>
          <div>
            <div class="shop-name">${r.name}</div>
            <div class="shop-meta">${r.station === 'espresso' ? 'Espresso' : 'Ocak'} • ${cookTime} sn • ${r.portions} porsiyon</div>
          </div>
        </div>
        <div class="shop-meta">
          Maliyet: <strong>${r.cost} 🪙</strong> • Satış: <strong>${r.price} 🪙/porsiyon</strong> • +${r.xp} XP
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'action-btn';
      if (locked) {
        btn.disabled = true;
        btn.textContent = `🔒 Seviye ${r.unlockLv} Gerekli`;
      } else {
        btn.textContent = `Pişir (${r.cost} 🪙)`;
        btn.addEventListener('click', () => {
          const target =
            stationObj && !stationObj.cooking
              ? stationObj
              : game.state.objects.find((o) => o.type === r.station && !o.cooking);
          if (!target) {
            this.showToast(`Boş ${r.station === 'espresso' ? 'Espresso Makinesi' : 'Ocak'} yok!`);
            return;
          }
          if (game.startCooking(target, r.id)) {
            this.closeModal();
          }
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    }
    this.el.modalBody.appendChild(grid);
  }

  _renderShop(game) {
    this.el.modalTitle.textContent = '🛋️ Kafe Mağazası (Ekipman & Dekor)';
    const grid = document.createElement('div');
    grid.className = 'item-grid';

    for (const item of SHOP_ITEMS) {
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-top">
          <div class="shop-ico">${item.icon}</div>
          <div>
            <div class="shop-name">${item.name}</div>
            <div class="shop-meta">+${item.pop} ⭐ Popülerlik</div>
          </div>
        </div>
        <div class="shop-meta">${item.desc}</div>
      `;
      const btn = document.createElement('button');
      btn.className = 'action-btn';
      btn.disabled = game.state.coins < item.price;
      btn.textContent = `Al ve Yerleştir (${item.price} 🪙)`;
      btn.addEventListener('click', () => {
        sfx.pop();
        this.closeModal();
        game.startPlacement(item.id);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
    this.el.modalBody.appendChild(grid);
  }

  _renderStaff(game) {
    this.el.modalTitle.textContent = '👨‍🍳 Personel Yönetimi';
    const grid = document.createElement('div');
    grid.className = 'item-grid';

    for (const st of STAFF_CATALOG) {
      const lv = game.state.staff[st.id] || 0;
      const maxed = lv >= st.maxLv;
      const price = Math.round(st.basePrice * Math.pow(1.65, lv));
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-top">
          <div class="shop-ico">${st.icon}</div>
          <div>
            <div class="shop-name">${st.name}</div>
            <div class="shop-meta">${lv === 0 ? 'İşe Alınmadı' : `Seviye ${lv} / ${st.maxLv}`}</div>
          </div>
        </div>
        <div class="shop-meta">${st.desc}</div>
      `;
      const btn = document.createElement('button');
      btn.className = maxed ? 'action-btn green' : 'action-btn';
      btn.disabled = maxed || game.state.coins < price;
      btn.textContent = maxed
        ? '✅ Maksimum Seviye'
        : `${lv === 0 ? 'İşe Al' : 'Yükselt'} (${price} 🪙)`;
      btn.addEventListener('click', () => {
        game.hireOrUpgradeStaff(st.id);
        this.openModal('staff', game);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
    this.el.modalBody.appendChild(grid);
  }

  _renderCatering(game) {
    this.el.modalTitle.textContent = '🚚 Katering & Toplu Sipariş Kamyonu';
    const ord = game.state.cateringOrder;
    if (!ord) return;

    const wrap = document.createElement('div');
    wrap.className = 'shop-card';
    const itemsHtml = ord.items
      .map((it) => {
        const rec = getRecipeById(it.recipeId);
        const have = game.getCounterStock(it.recipeId);
        const ok = have >= it.qty;
        return `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.08);">
          <span>${rec?.icon || '🍽️'} <strong>${rec?.name || it.recipeId}</strong></span>
          <span style="color:${ok ? '#4ade80' : '#fca5a5'};font-weight:800;">${have} / ${it.qty}</span>
        </div>`;
      })
      .join('');

    wrap.innerHTML = `
      <div class="shop-top">
        <div class="shop-ico">🚚</div>
        <div>
          <div class="shop-name">${ord.client}</div>
          <div class="shop-meta">Ödül: <strong>+${ord.rewardCoins} 🪙</strong> • <strong>+${ord.rewardGems} 💎</strong> • +${ord.rewardXp} XP</div>
        </div>
      </div>
      <div style="margin:6px 0;">${itemsHtml}</div>
    `;

    const btn = document.createElement('button');
    btn.className = 'action-btn green';
    btn.disabled = !game.canDeliverCatering();
    btn.textContent = game.canDeliverCatering()
      ? '🚚 Siparişi Teslim Et ve Ödülü Al!'
      : 'Tezgâhlarda Yeterli Porsiyon Hazırla';
    btn.addEventListener('click', () => {
      game.deliverCatering();
      this.openModal('catering', game);
    });
    wrap.appendChild(btn);
    this.el.modalBody.appendChild(wrap);
  }

  _renderQuests(game) {
    this.el.modalTitle.textContent = '🏆 Günlük Görevler & Ödüller';
    const grid = document.createElement('div');
    grid.className = 'item-grid';

    for (const q of QUEST_TEMPLATES) {
      const val = game.state.stats[q.metric] || 0;
      const done = val >= q.target;
      const claimed = game.state.claimedQuests.includes(q.id);
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-name">${q.title}</div>
        <div class="shop-meta">${q.desc} (${Math.min(val, q.target)} / ${q.target})</div>
        <div class="shop-meta">Ödül: <strong>+${q.rewardCoins} 🪙</strong> • <strong>+${q.rewardGems} 💎</strong></div>
      `;
      const btn = document.createElement('button');
      btn.className = done && !claimed ? 'action-btn green' : 'action-btn';
      btn.disabled = !done || claimed;
      btn.textContent = claimed ? '✅ Alındı' : done ? '🎁 Ödülü Topla' : 'Devam Ediyor...';
      btn.addEventListener('click', () => {
        game.claimQuest(q.id);
        this.openModal('quests', game);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
    this.el.modalBody.appendChild(grid);
  }

  _renderExpand(game) {
    this.el.modalTitle.textContent = '📐 Kafe Genişletme & Kayıt';
    const grid = document.createElement('div');
    grid.className = 'item-grid';

    for (const exp of EXPANSIONS) {
      const owned = game.state.gridSize >= exp.size;
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <div class="shop-top">
          <div class="shop-ico">📐</div>
          <div>
            <div class="shop-name">${exp.label}</div>
            <div class="shop-meta">Gerekli Seviye: ${exp.minLv}</div>
          </div>
        </div>
        <div class="shop-meta">${exp.bonus || 'Daha fazla masa, ocak ve popülerlik dekoru için ekstra alan açar.'}</div>
      `;
      const btn = document.createElement('button');
      btn.className = owned ? 'action-btn green' : 'action-btn';
      btn.disabled = owned || game.state.level < exp.minLv || game.state.coins < exp.cost;
      btn.textContent = owned
        ? '✅ Açık'
        : game.state.level < exp.minLv
          ? `🔒 Seviye ${exp.minLv}`
          : `Genişlet (${exp.cost} 🪙)`;
      btn.addEventListener('click', () => {
        game.expandCafe(exp.size);
        this.openModal('expand', game);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
    this.el.modalBody.appendChild(grid);

    const resetWrap = document.createElement('div');
    resetWrap.style.marginTop = '16px';
    const resetBtn = document.createElement('button');
    resetBtn.className = 'action-btn';
    resetBtn.style.background = '#7f1d1d';
    resetBtn.textContent = '🗑️ Kaydı Sıfırla ve Yeni Kafe Aç';
    resetBtn.addEventListener('click', () => {
      if (confirm('Tüm kafe ilerlemeni sıfırlamak istediğine emin misin?')) {
        game.resetSave();
        this.closeModal();
      }
    });
    resetWrap.appendChild(resetBtn);
    this.el.modalBody.appendChild(resetWrap);
  }
}
