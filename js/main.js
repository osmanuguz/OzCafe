import { sfx } from './audio.js';
import { OzCafeGame } from './game.js';
import { jukebox } from './music.js';
import { CafeRenderer } from './renderer.js';
import { CafeUI } from './ui.js';
import {
  loadRecords,
  saveRecords,
  syncRecordsFromGame,
  evaluateAchievements,
  claimAchievement,
  exportAllSaveData,
  importAllSaveData,
} from './progression.js';

const canvas = document.getElementById('gameCanvas');
const renderer = new CafeRenderer(canvas);
const ui = new CafeUI();

const game = new OzCafeGame(
  renderer,
  () => ui.updateHud(game),
  (msg) => ui.showToast(msg),
  (stationObj) => ui.openModal('recipes', game, stationObj),
  (tab) => ui.openModal('minigames', game, tab || 'okey')
);

const onResize = () => renderer.resize();
window.addEventListener('resize', onResize);
onResize();
ui.updateHud(game);

// Canvas mouse & touch input
const getCanvasPos = (ev) => {
  const rect = canvas.getBoundingClientRect();
  return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
};

canvas.addEventListener('pointermove', (ev) => {
  const { x, y } = getCanvasPos(ev);
  game.hoverTile = renderer.screenToGrid(x, y);
});

let musicStarted = false;
const ensureAmbientMusic = () => {
  if (!musicStarted && sfx.enabled) {
    musicStarted = true;
    jukebox.playSong('hicaz');
  }
};

canvas.addEventListener('pointerdown', (ev) => {
  ensureAmbientMusic();
  const { x, y } = getCanvasPos(ev);
  game.hoverTile = renderer.screenToGrid(x, y);
  game.handleCanvasClick(x, y);
});

// Bottom dock modal buttons
document.querySelectorAll('.dock-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sfx.pop();
    if (game.placingItemId) game.cancelPlacement();
    ui.openModal(btn.dataset.modal, game);
  });
});

// HUD controls
document.getElementById('btnParty').addEventListener('click', () => game.triggerParty());
document.getElementById('btnEditMode')?.addEventListener('click', () => game.toggleEditMode());
document.getElementById('btnSellSelected')?.addEventListener('click', () => game.sellMovingObject());
document.getElementById('btnDerby')?.addEventListener('click', () => game.triggerMatchDay());
document.getElementById('btnWeather')?.addEventListener('click', () => game.cycleWeather(true));
document.getElementById('btnCancelPlace').addEventListener('click', () => game.cancelPlacement());

const btnSpeed = document.getElementById('btnSpeed');
btnSpeed.addEventListener('click', () => {
  game.speed = game.speed === 1 ? 2 : 1;
  btnSpeed.textContent = `${game.speed}x`;
  sfx.pop();
});

const btnSound = document.getElementById('btnSound');
btnSound.addEventListener('click', () => {
  sfx.enabled = !sfx.enabled;
  jukebox.toggleMute(!sfx.enabled);
  btnSound.textContent = sfx.enabled ? '🔊' : '🔇';
});

document.getElementById('btnAcceptSong')?.addEventListener('click', () => {
  musicStarted = true;
  game.acceptSongRequest();
});
document.getElementById('btnRejectSong')?.addEventListener('click', () => {
  game.rejectSongRequest();
});

document.getElementById('btnSaveInfo').addEventListener('click', () => {
  sfx.pop();
  game.save(true);
});

// Başarımlar, Rekorlar ve Kayıt Yedekleme Modalı
function openRecordsModal() {
  let records = syncRecordsFromGame(game, loadRecords());
  saveRecords(records);
  const list = evaluateAchievements(records);

  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const backdrop = document.getElementById('modalBackdrop');
  modalTitle.textContent = '🏅 Başarımlar, Rekorlar & Yedek';

  modalBody.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-bottom:14px;">
      <div style="background:rgba(255,255,255,0.06);padding:10px;border-radius:10px;text-align:center;">
        <div style="font-size:11px;opacity:.75;">En Yüksek Kasa</div>
        <div style="font-size:18px;font-weight:700;color:#fbbf24;">🪙 ${records.maxCoins}</div>
      </div>
      <div style="background:rgba(255,255,255,0.06);padding:10px;border-radius:10px;text-align:center;">
        <div style="font-size:11px;opacity:.75;">En Yüksek Popülerlik</div>
        <div style="font-size:18px;font-weight:700;color:#38bdf8;">⭐ ${records.maxPop}</div>
      </div>
      <div style="background:rgba(255,255,255,0.06);padding:10px;border-radius:10px;text-align:center;">
        <div style="font-size:11px;opacity:.75;">En Yüksek Seviye</div>
        <div style="font-size:18px;font-weight:700;color:#4ade80;">Lv.${records.level}</div>
      </div>
    </div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
      ${list
        .map(
          (a) => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;background:rgba(255,255,255,0.05);padding:10px;border-radius:10px;">
          <div>
            <div style="font-weight:700;">${a.icon} ${a.title} <span style="font-size:11px;opacity:.7;">(${Math.min(a.current, a.target)}/${a.target})</span></div>
            <div style="font-size:12px;opacity:.8;">${a.desc} • Ödül: +${a.rewardCoins} 🪙 +${a.rewardGems} 💎</div>
          </div>
          ${
            a.claimed
              ? '<span style="font-size:12px;color:#4ade80;font-weight:700;">✅ Alındı</span>'
              : a.unlocked
              ? `<button class="hud-btn" data-claim-ach="${a.id}" style="background:#16a34a;color:#fff;">Ödülü Al</button>`
              : `<span style="font-size:12px;opacity:.6;">%${a.pct}</span>`
          }
        </div>`
        )
        .join('')}
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid rgba(255,255,255,0.1);padding-top:12px;">
      <button id="btnExportSave" class="hud-btn">⬇️ Kaydı JSON İndir</button>
      <button id="btnImportSave" class="hud-btn">⬆️ Yedekten Yükle</button>
    </div>
  `;

  modalBody.querySelectorAll('[data-claim-ach]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = claimAchievement(records, btn.dataset.claimAch);
      if (res.ok) {
        records = res.records;
        saveRecords(records);
        game.coins += res.rewardCoins;
        game.gems += res.rewardGems;
        game.save(false);
        ui.updateHud(game);
        ui.showToast(`🏅 Başarım ödülü alındı: +${res.rewardCoins} 🪙, +${res.rewardGems} 💎`);
        openRecordsModal();
      }
    });
  });

  modalBody.querySelector('#btnExportSave')?.addEventListener('click', () => {
    const blob = new Blob([exportAllSaveData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ozcafe-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    ui.showToast('💾 OzCafe yedeği indirildi!');
  });

  modalBody.querySelector('#btnImportSave')?.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        importAllSaveData(await file.text());
        ui.showToast('✅ Yedek yüklendi, sayfa yenileniyor...');
        setTimeout(() => location.reload(), 700);
      } catch {
        ui.showToast('❌ Geçersiz yedek dosyası!');
      }
    };
    input.click();
  });

  backdrop.classList.remove('hidden');
}

document.getElementById('btnRecords')?.addEventListener('click', () => {
  sfx.pop();
  openRecordsModal();
});

// Modal closing
document.getElementById('modalClose').addEventListener('click', () => ui.closeModal());
document.getElementById('modalBackdrop').addEventListener('click', (ev) => {
  if (ev.target.id === 'modalBackdrop') ui.closeModal();
});
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (game.placingItemId || game.editMode) game.cancelPlacement();
    else ui.closeModal();
  }
});

// Main 60fps loop
let lastTs = performance.now();
let hudTick = 0;

function loop(now) {
  const dt = (now - lastTs) / 1000;
  lastTs = now;

  game.update(dt);
  renderer.render(game);

  hudTick += dt;
  if (hudTick >= 0.35) {
    hudTick = 0;
    ui.updateHud(game);
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
ui.showToast('☕ OzCafe\'ye hoş geldin! Ocağa veya espresso makinesine tıklayıp pişirmeye başla!');
