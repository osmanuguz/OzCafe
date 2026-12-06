import { sfx } from './audio.js';

// ============================================================
// OZCAFE KIRAATHANE MİNİ OYUNLARI: OKEY • PİŞTİ • UNO
// ============================================================

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export function renderMiniGameHub(container, game, initialTab = 'pisti') {
  let active = initialTab;

  const draw = () => {
    container.innerHTML = '';
    const tabs = document.createElement('div');
    tabs.className = 'mg-tabs';
    [
      { id: 'okey', label: '🎲 Okey' },
      { id: 'pisti', label: '🃏 Pişti' },
      { id: 'uno', label: '🌈 UNO' },
    ].forEach((t) => {
      const b = document.createElement('button');
      b.className = `mg-tab ${active === t.id ? 'active' : ''}`;
      b.textContent = t.label;
      b.addEventListener('click', () => {
        sfx.pop();
        active = t.id;
        draw();
      });
      tabs.appendChild(b);
    });
    container.appendChild(tabs);

    const stage = document.createElement('div');
    stage.className = 'mg-felt';
    container.appendChild(stage);

    if (active === 'okey') mountOkey(stage, game);
    else if (active === 'pisti') mountPisti(stage, game);
    else mountUno(stage, game);
  };

  draw();
}

// ------------------------------------------------------------
// 1. PİŞTİ (GERÇEK TÜRK PİŞTİ — 52 KART vs KIRAATHANE AI)
// ------------------------------------------------------------
function mountPisti(stage, game) {
  const suits = ['♠', '♥', '♦', '♣'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let deck = [];
  let table = [];
  let pHand = [];
  let aiHand = [];
  let pCaptured = [];
  let aiCaptured = [];
  let pPisti = 0;
  let aiPisti = 0;
  let lastCapturer = null;
  let status = 'Sıra sende! Ortadaki kartla aynı sayıyı veya Vale (J) atarak masayı topla.';
  let locked = false;

  const cardVal = (c) => {
    if (c.rank === 'A' || c.rank === 'J') return 1;
    if (c.suit === '♣' && c.rank === '2') return 2;
    if (c.suit === '♦' && c.rank === '10') return 3;
    return 0;
  };

  const calcScore = (cards, pistiCount, otherCount) => {
    let pts = pistiCount * 10;
    for (const c of cards) pts += cardVal(c);
    if (cards.length > otherCount) pts += 3;
    return pts;
  };

  const dealRound = () => {
    pHand = deck.splice(0, 4);
    aiHand = deck.splice(0, 4);
  };

  const init = () => {
    deck = [];
    for (const s of suits) {
      for (const r of ranks) deck.push({ suit: s, rank: r });
    }
    deck = shuffle(deck);
    table = deck.splice(0, 4);
    pCaptured = [];
    aiCaptured = [];
    pPisti = 0;
    aiPisti = 0;
    lastCapturer = null;
    locked = false;
    dealRound();
    status = 'Yeni Pişti eli başladı! Sıra sende.';
    render();
  };

  const playCard = (who, idx) => {
    const hand = who === 'p' ? pHand : aiHand;
    const card = hand.splice(idx, 1)[0];
    const top = table[table.length - 1];
    let captured = false;

    if (top && (card.rank === top.rank || card.rank === 'J')) {
      const isPisti = table.length === 1 && card.rank === top.rank;
      const wonCards = [...table, card];
      table = [];
      if (who === 'p') {
        pCaptured.push(...wonCards);
        if (isPisti) pPisti++;
        lastCapturer = 'p';
        status = isPisti ? '🔥 PİŞTİ YAPTIN! (+10 Puan!)' : `Masadaki ${wonCards.length} kartı topladın!`;
      } else {
        aiCaptured.push(...wonCards);
        if (isPisti) aiPisti++;
        lastCapturer = 'ai';
        status = isPisti ? 'Rakip Pişti yaptı!' : `Rakip ${wonCards.length} kart topladı.`;
      }
      captured = true;
      sfx.coin();
    } else {
      table.push(card);
      sfx.pop();
      if (who === 'ai') status = `Rakip ${card.suit}${card.rank} attı. Sıra sende!`;
    }
    return captured;
  };

  const checkNext = () => {
    if (pHand.length === 0 && aiHand.length === 0) {
      if (deck.length >= 8) {
        dealRound();
        status += ' Yeni 4\'er kart dağıtıldı!';
      } else {
        if (table.length > 0 && lastCapturer) {
          if (lastCapturer === 'p') pCaptured.push(...table);
          else aiCaptured.push(...table);
          table = [];
        }
        const pPts = calcScore(pCaptured, pPisti, aiCaptured.length);
        const aiPts = calcScore(aiCaptured, aiPisti, pCaptured.length);
        if (pPts >= aiPts) {
          status = `🏆 KAZANDIN! Sen: ${pPts} puan — Rakip: ${aiPts} puan`;
          game.awardMiniGameWin('Pişti', 100, 40);
        } else {
          status = `😅 Rakip kazandı. Sen: ${pPts} — Rakip: ${aiPts}. Tekrar dene!`;
        }
      }
    }
  };

  const aiTurn = () => {
    if (aiHand.length === 0) return;
    const top = table[table.length - 1];
    let pick = top ? aiHand.findIndex((c) => c.rank === top.rank) : -1;
    if (pick === -1 && top && table.length >= 2) pick = aiHand.findIndex((c) => c.rank === 'J');
    if (pick === -1) pick = aiHand.findIndex((c) => c.rank !== 'J');
    if (pick === -1) pick = 0;
    playCard('ai', pick);
    checkNext();
    locked = false;
    render();
  };

  const renderCard = (c, clickable, onClick) => {
    const isRed = c.suit === '♥' || c.suit === '♦';
    const d = document.createElement('button');
    d.type = 'button';
    d.className = `play-card ${isRed ? 'red' : 'black'}`;
    d.disabled = !clickable;
    d.innerHTML = `<span class="pc-top">${c.rank}</span><span class="pc-suit">${c.suit}</span>`;
    if (clickable) d.addEventListener('click', onClick);
    return d;
  };

  const render = () => {
    const pPts = calcScore(pCaptured, pPisti, aiCaptured.length);
    const aiPts = calcScore(aiCaptured, aiPisti, pCaptured.length);
    stage.innerHTML = `
      <div class="mg-header">
        <span>🃏 <strong>Pişti</strong> • Kalan Deste: ${deck.length}</span>
        <span>Sen: <strong>${pPts}</strong> (Pişti: ${pPisti}) • Rakip: <strong>${aiPts}</strong></span>
        <button id="btnPistiNew" class="action-btn" style="width:auto;padding:5px 10px;font-size:12px;">Yeni El</button>
      </div>
      <div class="mg-status">${status}</div>
      <div class="mg-table-area">
        <div class="mg-pile-info">Masa (${table.length} kart)</div>
        <div id="pistiTableCards" class="mg-card-row"></div>
      </div>
      <div class="mg-hand-label">Senin Elin:</div>
      <div id="pistiPlayerHand" class="mg-card-row"></div>
    `;
    stage.querySelector('#btnPistiNew').addEventListener('click', init);

    const tRow = stage.querySelector('#pistiTableCards');
    if (table.length === 0) {
      tRow.innerHTML = '<span style="color:#bbf7d0;font-size:13px;">Masa boş</span>';
    } else {
      tRow.appendChild(renderCard(table[table.length - 1], false));
    }

    const pRow = stage.querySelector('#pistiPlayerHand');
    pHand.forEach((c, idx) => {
      pRow.appendChild(
        renderCard(c, !locked, () => {
          locked = true;
          playCard('p', idx);
          checkNext();
          render();
          if (aiHand.length > 0) setTimeout(aiTurn, 480);
          else locked = false;
        })
      );
    });
  };

  init();
}

// ------------------------------------------------------------
// 2. OKEY (HIZLI KLASİK OKEY — 14 TAŞ ISTAKA + OKEY BİTİR)
// ------------------------------------------------------------
function mountOkey(stage, game) {
  const colors = [
    { id: 'red', hex: '#dc2626', label: 'Kırmızı' },
    { id: 'blue', hex: '#2563eb', label: 'Mavi' },
    { id: 'black', hex: '#1e293b', label: 'Siyah' },
    { id: 'yellow', hex: '#ca8a04', label: 'Sarı' },
  ];

  let pool = [];
  let rack = [];
  let discard = null;
  let okeyTile = null;
  let phase = 'discard'; // 'draw' | 'discard'
  let status = 'Elinde 15 taş var! Bir taş atarak başla; 3+ seri veya per yapıp Okey Bitir!';

  const makePool = () => {
    const p = [];
    for (let copy = 0; copy < 2; copy++) {
      for (const col of colors) {
        for (let n = 1; n <= 13; n++) {
          p.push({ id: `${col.id}_${n}_${copy}`, color: col.id, hex: col.hex, num: n });
        }
      }
    }
    return shuffle(p);
  };

  const isOkey = (t) => okeyTile && t.color === okeyTile.color && t.num === okeyTile.num;

  // Count how many tiles belong to valid 3+ runs or same-number 3+ sets
  const countValidTiles = (tiles) => {
    const used = new Set();
    // Check same-color runs (e.g. 5-6-7)
    for (const col of colors) {
      const same = tiles
        .filter((t) => t.color === col.id && !isOkey(t))
        .sort((a, b) => a.num - b.num);
      let run = [];
      for (const t of same) {
        if (!run.length || t.num === run[run.length - 1].num + 1) {
          run.push(t);
        } else if (t.num !== run[run.length - 1].num) {
          if (run.length >= 3) run.forEach((x) => used.add(x.id));
          run = [t];
        }
      }
      if (run.length >= 3) run.forEach((x) => used.add(x.id));
    }
    // Check same-number different-color sets (e.g. R7 B7 K7)
    for (let n = 1; n <= 13; n++) {
      const group = [];
      const seenCol = new Set();
      for (const t of tiles) {
        if (t.num === n && !used.has(t.id) && !seenCol.has(t.color) && !isOkey(t)) {
          seenCol.add(t.color);
          group.push(t);
        }
      }
      if (group.length >= 3) group.forEach((x) => used.add(x.id));
    }
    // Okey wild tiles always count as valid!
    for (const t of tiles) {
      if (isOkey(t)) used.add(t.id);
    }
    return used;
  };

  const init = () => {
    pool = makePool();
    const gosterge = pool.pop();
    okeyTile = { color: gosterge.color, hex: gosterge.hex, num: gosterge.num === 13 ? 1 : gosterge.num + 1 };
    rack = pool.splice(0, 15);
    discard = pool.pop();
    phase = 'discard';
    status = `Okey taşı: ${okeyTile.num} (${colors.find((c) => c.id === okeyTile.color).label})! Önce bir taş at, sonra çek-at ile 12+ taşını per/seri yap!`;
    render();
  };

  const renderTile = (t, isValid, clickable, onClick) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `okey-tile ${isValid ? 'valid' : ''} ${isOkey(t) ? 'wild' : ''}`;
    el.disabled = !clickable;
    el.innerHTML = `<span style="color:${t.hex};font-weight:900;font-size:18px;">${t.num}</span><span class="okey-dot" style="background:${t.hex}"></span>`;
    if (clickable) el.addEventListener('click', onClick);
    return el;
  };

  const render = () => {
    const validSet = countValidTiles(rack);
    const canFinish = rack.length === 14 && validSet.size >= 12;

    stage.innerHTML = `
      <div class="mg-header">
        <span>🎲 <strong>Okey</strong> • Kalan Taş: ${pool.length} • Eşleşen: <strong>${validSet.size}/14</strong></span>
        <div style="display:flex;gap:6px;">
          <button id="btnOkeySortRun" class="action-btn" style="width:auto;padding:5px 9px;font-size:11.5px;">Seri Diz</button>
          <button id="btnOkeySortSet" class="action-btn" style="width:auto;padding:5px 9px;font-size:11.5px;">Per Diz</button>
          <button id="btnOkeyNew" class="action-btn" style="width:auto;padding:5px 9px;font-size:11.5px;">Yeni El</button>
        </div>
      </div>
      <div class="mg-status">${status}</div>
      <div class="mg-table-area" style="display:flex;justify-content:center;align-items:center;gap:18px;flex-wrap:wrap;">
        <button id="btnDrawDeck" class="action-btn" style="width:auto;" ${phase !== 'draw' || pool.length === 0 ? 'disabled' : ''}>🧱 Ortadan Çek (${pool.length})</button>
        <div id="okeyDiscardSlot" style="display:flex;align-items:center;gap:8px;"></div>
        <button id="btnOkeyFinish" class="action-btn green" style="width:auto;" ${canFinish ? '' : 'disabled'}>🏆 Okey Bitir! (${validSet.size}/12+)</button>
      </div>
      <div class="mg-hand-label">Istakan (${rack.length} taş — ${phase === 'discard' ? 'Atmak için bir taşa tıkla' : 'Önce taş çek'}):</div>
      <div id="okeyRack" class="okey-rack"></div>
    `;

    stage.querySelector('#btnOkeyNew').addEventListener('click', init);
    stage.querySelector('#btnOkeySortRun').addEventListener('click', () => {
      rack.sort((a, b) => a.color.localeCompare(b.color) || a.num - b.num);
      sfx.pop();
      render();
    });
    stage.querySelector('#btnOkeySortSet').addEventListener('click', () => {
      rack.sort((a, b) => a.num - b.num || a.color.localeCompare(b.color));
      sfx.pop();
      render();
    });
    stage.querySelector('#btnDrawDeck').addEventListener('click', () => {
      if (phase !== 'draw' || pool.length === 0) return;
      rack.push(pool.pop());
      phase = 'discard';
      status = 'Taş çektin! Şimdi ıstakandan işine yaramayan 1 taşı at.';
      sfx.pop();
      render();
    });
    stage.querySelector('#btnOkeyFinish').addEventListener('click', () => {
      if (!canFinish) return;
      game.awardMiniGameWin('Okey', 130, 50);
      status = '🏆 TEBRİKLER! Okey elini açtın ve +130 🪙 kazandın!';
      render();
    });

    const dSlot = stage.querySelector('#okeyDiscardSlot');
    if (discard) {
      const lbl = document.createElement('span');
      lbl.style.fontSize = '12px';
      lbl.textContent = 'Yandan Al:';
      dSlot.appendChild(lbl);
      dSlot.appendChild(
        renderTile(discard, false, phase === 'draw', () => {
          rack.push(discard);
          discard = pool.length ? pool.pop() : null;
          phase = 'discard';
          status = 'Yandaki taşı aldın! Şimdi ıstakandan 1 taş at.';
          sfx.pop();
          render();
        })
      );
    }

    const rEl = stage.querySelector('#okeyRack');
    rack.forEach((t, idx) => {
      rEl.appendChild(
        renderTile(t, validSet.has(t.id), phase === 'discard', () => {
          discard = rack.splice(idx, 1)[0];
          // Simulate opponent drawing/discarding a fresh tile
          if (pool.length > 0 && Math.random() < 0.65) {
            discard = pool.pop();
          }
          phase = 'draw';
          status = 'Taş attın! Sıra tekrar sende: ortadan veya yandan taş çek.';
          sfx.pop();
          render();
        })
      );
    });
  };

  init();
}

// ------------------------------------------------------------
// 3. UNO (RENKLİ KARTLAR + +2 / SKIP / WILD vs KIRAATHANE AI)
// ------------------------------------------------------------
function mountUno(stage, game) {
  const unoColors = [
    { id: 'red', hex: '#dc2626', label: 'Kırmızı' },
    { id: 'blue', hex: '#2563eb', label: 'Mavi' },
    { id: 'green', hex: '#16a34a', label: 'Yeşil' },
    { id: 'yellow', hex: '#ca8a04', label: 'Sarı' },
  ];

  let deck = [];
  let pHand = [];
  let aiHand = [];
  let topCard = null;
  let activeColor = 'red';
  let status = 'UNO başladı! Renk veya sayı eşleştirerek elini ilk bitiren kazanır.';
  let gameOver = false;

  const buildDeck = () => {
    const d = [];
    for (const c of unoColors) {
      for (let n = 0; n <= 9; n++) d.push({ color: c.id, val: String(n) });
      d.push({ color: c.id, val: '+2' });
      d.push({ color: c.id, val: '⊘' });
    }
    for (let i = 0; i < 4; i++) d.push({ color: 'wild', val: '★' });
    return shuffle(d);
  };

  const drawCards = (target, n) => {
    for (let i = 0; i < n; i++) {
      if (deck.length === 0) deck = buildDeck();
      target.push(deck.pop());
    }
  };

  const canPlay = (c) => c.color === 'wild' || c.color === activeColor || c.val === topCard.val;

  const init = () => {
    deck = buildDeck();
    pHand = [];
    aiHand = [];
    drawCards(pHand, 7);
    drawCards(aiHand, 7);
    do {
      topCard = deck.pop();
    } while (topCard.color === 'wild');
    activeColor = topCard.color;
    gameOver = false;
    status = 'Sıra sende! Parlayan kartlardan birini oyna veya kart çek.';
    render();
  };

  const colorHex = (id) => (unoColors.find((c) => c.id === id) || { hex: '#1e293b' }).hex;

  const aiTurn = () => {
    if (gameOver) return;
    const idx = aiHand.findIndex(canPlay);
    if (idx === -1) {
      drawCards(aiHand, 1);
      status = 'Rakip kart çekti. Sıra sende!';
      render();
      return;
    }
    const card = aiHand.splice(idx, 1)[0];
    topCard = card;
    if (card.color === 'wild') {
      activeColor = unoColors[Math.floor(Math.random() * 4)].id;
    } else {
      activeColor = card.color;
    }
    sfx.pop();

    if (aiHand.length === 0) {
      gameOver = true;
      status = '😅 Rakip UNO\'yu kazandı! Yeni el açıp rövanşı al.';
      render();
      return;
    }
    if (card.val === '+2') {
      drawCards(pHand, 2);
      status = 'Rakip +2 attı! 2 kart çektin.';
    } else if (card.val === '⊘') {
      status = 'Rakip pas (⊘) attı, bir daha oynuyor!';
      render();
      setTimeout(aiTurn, 550);
      return;
    } else {
      status = `Rakip oynadı (${aiHand.length} kartı kaldı). Sıra sende!`;
    }
    render();
  };

  const renderUnoCard = (c, playable, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `uno-card ${playable ? 'playable' : ''}`;
    b.style.background = colorHex(c.color);
    b.disabled = !playable;
    b.textContent = c.val;
    if (playable) b.addEventListener('click', onClick);
    return b;
  };

  const render = () => {
    stage.innerHTML = `
      <div class="mg-header">
        <span>🌈 <strong>UNO</strong> • Rakip Kart: <strong>${aiHand.length}</strong></span>
        <span>Aktif Renk: <strong style="color:${colorHex(activeColor)}">● ${unoColors.find((c) => c.id === activeColor)?.label}</strong></span>
        <button id="btnUnoNew" class="action-btn" style="width:auto;padding:5px 10px;font-size:12px;">Yeni El</button>
      </div>
      <div class="mg-status">${status}</div>
      <div class="mg-table-area" style="display:flex;justify-content:center;align-items:center;gap:18px;">
        <div id="unoTopSlot"></div>
        <button id="btnUnoDraw" class="action-btn" style="width:auto;" ${gameOver ? 'disabled' : ''}>➕ Kart Çek</button>
      </div>
      <div class="mg-hand-label">Senin Elin (${pHand.length} kart):</div>
      <div id="unoPlayerHand" class="mg-card-row"></div>
    `;
    stage.querySelector('#btnUnoNew').addEventListener('click', init);
    stage.querySelector('#btnUnoDraw').addEventListener('click', () => {
      if (gameOver) return;
      drawCards(pHand, 1);
      sfx.pop();
      status = '1 kart çektin. Sıra rakipte...';
      render();
      setTimeout(aiTurn, 500);
    });

    stage.querySelector('#unoTopSlot').appendChild(renderUnoCard(topCard, false));

    const pRow = stage.querySelector('#unoPlayerHand');
    pHand.forEach((c, idx) => {
      pRow.appendChild(
        renderUnoCard(c, !gameOver && canPlay(c), () => {
          const played = pHand.splice(idx, 1)[0];
          topCard = played;
          if (played.color === 'wild') {
            // Pick player's most common color automatically for fast flow
            const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
            pHand.forEach((x) => { if (counts[x.color] !== undefined) counts[x.color]++; });
            activeColor = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
          } else {
            activeColor = played.color;
          }
          sfx.pop();

          if (pHand.length === 0) {
            gameOver = true;
            status = '🏆 UNO KAZANDIN! +110 🪙 ve +42 XP hesabına eklendi!';
            game.awardMiniGameWin('UNO', 110, 42);
            render();
            return;
          }
          if (pHand.length === 1) status = '🔥 UNO!! Son 1 kartın kaldı!';
          if (played.val === '+2') {
            drawCards(aiHand, 2);
            status = 'Rakibe +2 çektirdin!';
          } else if (played.val === '⊘') {
            status = 'Rakip pas geçti (⊘), sıra yine sende!';
            render();
            return;
          }
          render();
          setTimeout(aiTurn, 520);
        })
      );
    });
  };

  init();
}
