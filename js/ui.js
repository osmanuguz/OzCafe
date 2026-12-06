import { sfx } from './audio.js';
import { renderMiniGameHub } from './minigames.js';
import { SONGS, jukebox } from './music.js';
import {
  EXPANSIONS,
  QUEST_TEMPLATES,
  RECIPES,
  SHOP_ITEMS,
  STAFF_CATALOG,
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
      partyBanner: document.getElementById('partyBanner'),
      partyTimer: document.getElementById('partyTimer'),
      placementBanner: document.getElementById('placementBanner'),
      placementText: document.getElementById('placementText'),
      cateringBadge: document.getElementById('cateringBadge'),
      questBadge: document.getElementById('questBadge'),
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

    if (game.placingItemId) {
      const it = getShopItemById(game.placingItemId);
      this.el.placementText.textContent = `${it.icon} ${it.name} (${it.price} 🪙) — Yerleştirmek için kafede boş bir kareye dokun`;
      this.el.placementBanner.classList.remove('hidden');
    } else {
      this.el.placementBanner.classList.add('hidden');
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
    else if (type === 'expand') this._renderExpand(game);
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
        <div class="shop-meta">Daha fazla masa, ocak ve popülerlik dekoru için ekstra alan açar.</div>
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
