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

export function renderMiniGameHub(container, game, initialTab = 'okey') {
  let active = initialTab;
  let currentBet = 0;

  const draw = () => {
    container.innerHTML = '';

    // Tournament Bet & Trophy Bar
    const betBar = document.createElement('div');
    betBar.className = 'mg-bet-bar';
    betBar.innerHTML = `
      <span>🏆 Turnuva Kupası: <strong>${game.state.trophies || 0}</strong> • Bahis Masası:</span>
      <div class="mg-bet-pills">
        ${[0, 50, 150, 300]
          .map(
            (b) =>
              `<button class="mg-bet-btn ${currentBet === b ? 'active' : ''}" data-bet="${b}">${
                b === 0 ? 'Ücretsiz' : `${b} 🪙`
              }</button>`
          )
          .join('')}
      </div>
    `;
    betBar.querySelectorAll('.mg-bet-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.bet);
        if (val > 0 && game.state.coins < val) {
          game.onToast(`Bu masa için en az ${val} 🪙 gerekli!`);
          return;
        }
        sfx.pop();
        currentBet = val;
        draw();
      });
    });
    container.appendChild(betBar);

    const tabs = document.createElement('div');
    tabs.className = 'mg-tabs';
    [
      { id: 'okey', label: '🎲 Okey' },
      { id: 'pisti', label: '🃏 Pişti' },
      { id: 'uno', label: '🌈 UNO' },
      { id: 'tavla', label: '🎯 Tavla' },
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

    const getBet = () => currentBet;
    if (active === 'okey') mountOkey(stage, game, getBet);
    else if (active === 'pisti') mountPisti(stage, game, getBet);
    else if (active === 'uno') mountUno(stage, game, getBet);
    else mountTavla(stage, game, getBet);
  };

  draw();
}

// ------------------------------------------------------------
// 1. PİŞTİ (GERÇEK TÜRK PİŞTİ — 52 KART vs KIRAATHANE AI)
// ------------------------------------------------------------
function mountPisti(stage, game, getBet) {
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
          game.awardMiniGameWin('Pişti', 100, 40, getBet());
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
// 2. 4 KİŞİLİK GERÇEK OKEY (SEN vs AHMET ABİ, HASAN USTA, KEMAL BEY)
// ------------------------------------------------------------
function mountOkey(stage, game, getBet) {
  const colors = [
    { id: 'red', hex: '#dc2626', label: 'Kırmızı' },
    { id: 'blue', hex: '#2563eb', label: 'Mavi' },
    { id: 'black', hex: '#1e293b', label: 'Siyah' },
    { id: 'yellow', hex: '#ca8a04', label: 'Sarı' },
  ];

  let pool = [];
  let rack = [];
  let bots = [];
  let discard = null; // Tile passed to your left from Kemal Bey (seat 3)
  let okeyTile = null;
  let turnIdx = 0; // 0 = Sen, 1 = Ahmet Abi, 2 = Hasan Usta, 3 = Kemal Bey
  let phase = 'discard'; // 'draw' | 'discard'
  let gameOver = false;
  let status = '4 Kişilik Okey masası kuruldu! İlk taşını atarak oyunu başlat.';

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

  const countValidTiles = (tiles) => {
    const used = new Set();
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
    bots = [
      { name: 'Ahmet Abi', avatar: '🧔', seat: 'Sağ', rack: pool.splice(0, 14), lastAction: 'Hazır' },
      { name: 'Hasan Usta', avatar: '👴', seat: 'Karşı', rack: pool.splice(0, 14), lastAction: 'Hazır' },
      { name: 'Kemal Bey', avatar: '👨', seat: 'Sol', rack: pool.splice(0, 14), lastAction: 'Hazır' },
    ];
    discard = pool.pop();
    turnIdx = 0;
    phase = 'discard';
    gameOver = false;
    status = `4 Kişilik Okey başladı! Okey: ${okeyTile.num} (${colors.find((c) => c.id === okeyTile.color).label}). İlk 1 taşı at!`;
    render();
  };

  const runBotTurns = (botStep, prevDiscard) => {
    if (gameOver) return;
    if (botStep >= 3) {
      discard = prevDiscard;
      turnIdx = 0;
      phase = 'draw';
      status = `Kemal Bey ${discard ? `${discard.num} attı` : 'pas geçti'}. Sıra sende: Ortadan veya Yandan taş çek!`;
      render();
      return;
    }

    turnIdx = botStep + 1;
    const bot = bots[botStep];
    status = `⏳ Sıra ${bot.name}'de (${bot.seat})...`;
    render();

    setTimeout(() => {
      if (gameOver) return;
      // Bot draws from prevDiscard or pool
      let drawn = null;
      if (prevDiscard && Math.random() < 0.25) {
        drawn = prevDiscard;
        bot.lastAction = `Yandan ${drawn.num} aldı`;
      } else if (pool.length > 0) {
        drawn = pool.pop();
        bot.lastAction = 'Ortadan çekti';
      }
      if (drawn) bot.rack.push(drawn);

      // Bot discards a non-matching tile
      const valid = countValidTiles(bot.rack);
      let dropIdx = bot.rack.findIndex((t) => !valid.has(t.id) && !isOkey(t));
      if (dropIdx === -1) dropIdx = 0;
      const dropped = bot.rack.splice(dropIdx, 1)[0];
      bot.lastAction = `${dropped.num} attı`;
      sfx.pop();

      // Check if bot finished (rare enough to keep player fun)
      if (countValidTiles(bot.rack).size >= 14) {
        gameOver = true;
        status = `😅 ${bot.name} Okey açtı ve eli kazandı! "Yeni El" ile rövanş al.`;
        render();
        return;
      }

      runBotTurns(botStep + 1, dropped);
    }, 380);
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
    const canFinish = !gameOver && turnIdx === 0 && rack.length === 14 && validSet.size >= 12;

    stage.innerHTML = `
      <div class="mg-header">
        <span>🎲 <strong>4 Kişilik Okey</strong> • Kalan Taş: ${pool.length} • Okey: <strong style="color:${okeyTile.hex}">${okeyTile.num}</strong> • Eşleşen: <strong>${validSet.size}/14</strong></span>
        <div style="display:flex;gap:6px;">
          <button id="btnOkeySortRun" class="action-btn" style="width:auto;padding:5px 9px;font-size:11.5px;">Seri Diz</button>
          <button id="btnOkeySortSet" class="action-btn" style="width:auto;padding:5px 9px;font-size:11.5px;">Per Diz</button>
          <button id="btnOkeyNew" class="action-btn" style="width:auto;padding:5px 9px;font-size:11.5px;">Yeni El</button>
        </div>
      </div>

      <div class="okey-players-bar">
        ${bots
          .map(
            (b, i) => `
          <div class="okey-seat ${turnIdx === i + 1 ? 'active' : ''}">
            <span class="os-ico">${b.avatar}</span>
            <div>
              <div class="os-name">${b.name} (${b.seat})</div>
              <div class="os-meta">${b.rack.length} taş • ${b.lastAction}</div>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="mg-status">${status}</div>
      <div class="mg-table-area" style="display:flex;justify-content:center;align-items:center;gap:18px;flex-wrap:wrap;">
        <button id="btnDrawDeck" class="action-btn" style="width:auto;" ${
          gameOver || turnIdx !== 0 || phase !== 'draw' || pool.length === 0 ? 'disabled' : ''
        }>🧱 Ortadan Çek (${pool.length})</button>
        <div id="okeyDiscardSlot" style="display:flex;align-items:center;gap:8px;"></div>
        <button id="btnOkeyFinish" class="action-btn green" style="width:auto;" ${canFinish ? '' : 'disabled'}>🏆 Okey Bitir! (${validSet.size}/12+)</button>
      </div>
      <div class="mg-hand-label">Senin Istakan (${rack.length} taş — ${
        turnIdx !== 0 ? 'Diğer oyuncular oynuyor...' : phase === 'discard' ? 'Atmak için 1 taşa tıkla' : 'Önce taş çek'
      }):</div>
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
      if (gameOver || turnIdx !== 0 || phase !== 'draw' || pool.length === 0) return;
      rack.push(pool.pop());
      phase = 'discard';
      status = 'Ortadan taş çektin! Şimdi ıstakandan 1 taş at.';
      sfx.pop();
      render();
    });
    stage.querySelector('#btnOkeyFinish').addEventListener('click', () => {
      if (!canFinish) return;
      gameOver = true;
      game.awardMiniGameWin('4 Kişilik Okey', 150, 55, getBet());
      status = '🏆 TEBRİKLER! 4 kişilik masada Okey açtın ve +150 🪙 kazandın!';
      render();
    });

    const dSlot = stage.querySelector('#okeyDiscardSlot');
    if (discard) {
      const lbl = document.createElement('span');
      lbl.style.fontSize = '12px';
      lbl.textContent = 'Kemal Bey\'den Yandan Al:';
      dSlot.appendChild(lbl);
      dSlot.appendChild(
        renderTile(discard, false, !gameOver && turnIdx === 0 && phase === 'draw', () => {
          rack.push(discard);
          discard = null;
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
        renderTile(t, validSet.has(t.id), !gameOver && turnIdx === 0 && phase === 'discard', () => {
          const thrown = rack.splice(idx, 1)[0];
          sfx.pop();
          runBotTurns(0, thrown);
        })
      );
    });
  };

  init();
}

// ------------------------------------------------------------
// 3. UNO (RENKLİ KARTLAR + +2 / SKIP / WILD vs KIRAATHANE AI)
// ------------------------------------------------------------
function mountUno(stage, game, getBet) {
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
            game.awardMiniGameWin('UNO', 110, 42, getBet());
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

// ------------------------------------------------------------
// 4. TAVLA (GERÇEK ZAR & PUL TAŞIMA — KIRAATHANE KLASİĞİ)
// ------------------------------------------------------------
function mountTavla(stage, game, getBet) {
  // 24 points: positive = player white checkers (moves 0 -> 23 -> bear off)
  //            negative = AI dark checkers (moves 23 -> 0 -> bear off)
  let board = [];
  let pBar = 0;
  let aiBar = 0;
  let pOff = 0;
  let aiOff = 0;
  let dice = [];
  let turn = 'p';
  let status = 'Tavla hazır! Zar At butonuna bas ve beyaz pullarını sağ alta (24) topla.';
  let gameOver = false;

  const init = () => {
    board = new Array(24).fill(0);
    // Classic Turkish Tavla starting setup (streamlined 15 checkers each)
    board[0] = 2;
    board[11] = 5;
    board[16] = 3;
    board[18] = 5;

    board[23] = -2;
    board[12] = -5;
    board[7] = -3;
    board[5] = -5;

    pBar = 0;
    aiBar = 0;
    pOff = 0;
    aiOff = 0;
    dice = [];
    turn = 'p';
    gameOver = false;
    status = 'Yeni Tavla eli! Zar At butonuna bas.';
    render();
  };

  const canPlayerBearOff = () => {
    if (pBar > 0) return false;
    for (let i = 0; i < 18; i++) if (board[i] > 0) return false;
    return true;
  };

  const canAiBearOff = () => {
    if (aiBar > 0) return false;
    for (let i = 6; i < 24; i++) if (board[i] < 0) return false;
    return true;
  };

  const getPlayerValidDieFor = (fromIdx) => {
    if (pBar > 0) {
      if (fromIdx !== -1) return -1;
      for (let i = 0; i < dice.length; i++) {
        const dest = dice[i] - 1;
        if (board[dest] >= -1) return i;
      }
      return -1;
    }
    if (fromIdx < 0 || board[fromIdx] <= 0) return -1;
    for (let i = 0; i < dice.length; i++) {
      const dest = fromIdx + dice[i];
      if (dest < 24 && board[dest] >= -1) return i;
      if (dest >= 24 && canPlayerBearOff()) return i;
    }
    return -1;
  };

  const hasAnyPlayerMove = () => {
    if (pBar > 0) return getPlayerValidDieFor(-1) !== -1;
    for (let i = 0; i < 24; i++) {
      if (board[i] > 0 && getPlayerValidDieFor(i) !== -1) return true;
    }
    return false;
  };

  const applyPlayerMove = (fromIdx) => {
    const dieIdx = getPlayerValidDieFor(fromIdx);
    if (dieIdx === -1) return;
    const step = dice.splice(dieIdx, 1)[0];

    if (fromIdx === -1) {
      pBar--;
      const dest = step - 1;
      if (board[dest] === -1) {
        board[dest] = 1;
        aiBar++;
        status = `Kırık pulun girdi ve rakibin pulunu kırdın! 💥`;
      } else {
        board[dest]++;
        status = `Kırık pulun ${dest + 1}. haneye girdi.`;
      }
    } else {
      board[fromIdx]--;
      const dest = fromIdx + step;
      if (dest >= 24) {
        pOff++;
        status = `Pul topladın! (${pOff}/15)`;
      } else if (board[dest] === -1) {
        board[dest] = 1;
        aiBar++;
        status = `${dest + 1}. hanede rakip pulu kırdın! 💥`;
      } else {
        board[dest]++;
        status = `Pul ${fromIdx + 1} → ${dest + 1} taşındı.`;
      }
    }
    sfx.pop();

    if (pOff >= 15) {
      gameOver = true;
      status = '🏆 TAVLA KAZANDIN! +140 🪙 ve +55 XP kazandın!';
      game.awardMiniGameWin('Tavla', 140, 55, getBet());
      render();
      return;
    }

    if (dice.length === 0 || !hasAnyPlayerMove()) {
      dice = [];
      turn = 'ai';
      status += ' Sıra rakipte...';
      render();
      setTimeout(runAiTurn, 550);
    } else {
      render();
    }
  };

  const runAiTurn = () => {
    if (gameOver) return;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    let aiDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    let moved = 0;

    while (aiDice.length > 0 && !gameOver) {
      const step = aiDice.shift();
      if (aiBar > 0) {
        const dest = 24 - step;
        if (board[dest] <= 1) {
          aiBar--;
          if (board[dest] === 1) {
            board[dest] = -1;
            pBar++;
          } else {
            board[dest]--;
          }
          moved++;
        }
        continue;
      }
      // Find best AI move from highest point down
      let didMove = false;
      for (let i = 23; i >= 0; i--) {
        if (board[i] < 0) {
          const dest = i - step;
          if (dest >= 0 && board[dest] <= 1) {
            board[i]++;
            if (board[dest] === 1) {
              board[dest] = -1;
              pBar++;
            } else {
              board[dest]--;
            }
            didMove = true;
            moved++;
            break;
          } else if (dest < 0 && canAiBearOff()) {
            board[i]++;
            aiOff++;
            didMove = true;
            moved++;
            break;
          }
        }
      }
      if (!didMove) break;
    }

    if (aiOff >= 15) {
      gameOver = true;
      status = '😅 Rakip pullarını önce topladı! Yeni el açıp rövanş al.';
    } else {
      turn = 'p';
      status = `Rakip ${d1}-${d2} attı (${moved} hamle). Sıra sende, Zar At!`;
    }
    render();
  };

  const rollPlayerDice = () => {
    if (gameOver || turn !== 'p' || dice.length > 0) return;
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    sfx.pop();
    if (!hasAnyPlayerMove()) {
      status = `Zar: ${d1}-${d2} — Geçecek açık hane yok! Sıra rakipte...`;
      dice = [];
      turn = 'ai';
      render();
      setTimeout(runAiTurn, 650);
      return;
    }
    status = `Zar: 🎲 ${d1} - ${d2}${d1 === d2 ? ' (ÇİFT!)' : ''} — Parlayan beyaz puluna tıkla!`;
    render();
  };

  const renderPoint = (idx) => {
    const val = board[idx];
    const movable = turn === 'p' && dice.length > 0 && getPlayerValidDieFor(idx) !== -1;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `tv-point ${idx % 2 === 0 ? 'dark' : 'light'} ${movable ? 'movable' : ''}`;
    el.disabled = !movable;
    const count = Math.abs(val);
    const isPlayer = val > 0;
    const dots = Math.min(5, count);
    let checkersHtml = '';
    for (let k = 0; k < dots; k++) {
      checkersHtml += `<span class="tv-checker ${isPlayer ? 'white' : 'black'}">${k === dots - 1 && count > 5 ? count : ''}</span>`;
    }
    el.innerHTML = `<span class="tv-num">${idx + 1}</span><div class="tv-stack">${checkersHtml}</div>`;
    if (movable) el.addEventListener('click', () => applyPlayerMove(idx));
    return el;
  };

  const render = () => {
    stage.innerHTML = `
      <div class="mg-header">
        <span>🎯 <strong>Tavla</strong> • Toplanan: Sen <strong>${pOff}/15</strong> • Rakip <strong>${aiOff}/15</strong></span>
        <div style="display:flex;gap:6px;align-items:center;">
          <button id="btnTvRoll" class="action-btn green" style="width:auto;padding:5px 12px;font-size:12px;" ${
            turn !== 'p' || dice.length > 0 || gameOver ? 'disabled' : ''
          }>🎲 Zar At</button>
          <button id="btnTvNew" class="action-btn" style="width:auto;padding:5px 10px;font-size:12px;">Yeni El</button>
        </div>
      </div>
      <div class="mg-status">${status} ${dice.length > 0 ? `| Kalan Zar: <strong>[${dice.join(', ')}]</strong>` : ''}</div>
      ${
        pBar > 0
          ? `<div style="text-align:center;margin-bottom:8px;">
               <button id="btnTvBar" class="action-btn" style="width:auto;padding:6px 14px;" ${
                 getPlayerValidDieFor(-1) === -1 ? 'disabled' : ''
               }>💥 Kırık Pulunu Oyuna Sok (${pBar})</button>
             </div>`
          : ''
      }
      <div class="tv-board">
        <div id="tvTop" class="tv-row"></div>
        <div class="tv-divider">KIRAATHANE TAVLA TAHTASI (Sen: Beyaz ⚪ → 24 | Rakip: Siyah ⚫ → 1)</div>
        <div id="tvBot" class="tv-row"></div>
      </div>
    `;
    stage.querySelector('#btnTvRoll').addEventListener('click', rollPlayerDice);
    stage.querySelector('#btnTvNew').addEventListener('click', init);
    stage.querySelector('#btnTvBar')?.addEventListener('click', () => applyPlayerMove(-1));

    const topRow = stage.querySelector('#tvTop');
    for (let i = 12; i <= 23; i++) topRow.appendChild(renderPoint(i));
    const botRow = stage.querySelector('#tvBot');
    for (let i = 11; i >= 0; i--) botRow.appendChild(renderPoint(i));
  };

  init();
}
