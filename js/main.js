import { sfx } from './audio.js';
import { OzCafeGame } from './game.js';
import { jukebox } from './music.js';
import { CafeRenderer } from './renderer.js';
import { CafeUI } from './ui.js';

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
