import { getRecipeById, getShopItemById } from './data.js';
import { jukebox } from './music.js';

export class CafeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.tileW = 74;
    this.tileH = 37;
    this.originX = 0;
    this.originY = 0;
    this.w = 800;
    this.h = 600;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = rect.width;
    this.h = rect.height;
  }

  updateCamera(gridSize) {
    const fitW = (this.w * 0.78) / gridSize;
    const fitH = (this.h * 0.64) / (gridSize * 0.5);
    this.tileW = Math.max(44, Math.min(78, Math.min(fitW, fitH)));
    this.tileH = this.tileW * 0.5;
    this.originX = this.w * 0.5;
    this.originY = Math.max(108, this.h * 0.48 - (gridSize * this.tileH) * 0.46);
  }

  gridToScreen(gx, gy) {
    return {
      x: this.originX + (gx - gy) * (this.tileW * 0.5),
      y: this.originY + (gx + gy) * (this.tileH * 0.5),
    };
  }

  screenToGrid(sx, sy) {
    const dx = sx - this.originX;
    const dy = sy - this.originY;
    const hw = this.tileW * 0.5;
    const hh = this.tileH * 0.5;
    const gx = Math.floor((dx / hw + dy / hh) * 0.5);
    const gy = Math.floor((dy / hh - dx / hw) * 0.5);
    return { gx, gy };
  }

  drawDiamond(cx, cy, w, h, fill, stroke = null, lw = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + w * 0.5, cy + h * 0.5);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx - w * 0.5, cy + h * 0.5);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  drawQuad(p1, p2, p3, p4, fill, stroke = null, lw = 1) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  drawIsoBox(cx, cy, w, h, height, topCol, leftCol, rightCol, strokeCol = 'rgba(0,0,0,0.16)') {
    const ctx = this.ctx;
    const hw = w * 0.5;
    const hh = h * 0.5;

    // Left face
    ctx.beginPath();
    ctx.moveTo(cx - hw, cy + hh);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx, cy + h - height);
    ctx.lineTo(cx - hw, cy + hh - height);
    ctx.closePath();
    ctx.fillStyle = leftCol;
    ctx.fill();

    // Right face
    ctx.beginPath();
    ctx.moveTo(cx + hw, cy + hh);
    ctx.lineTo(cx, cy + h);
    ctx.lineTo(cx, cy + h - height);
    ctx.lineTo(cx + hw, cy + hh - height);
    ctx.closePath();
    ctx.fillStyle = rightCol;
    ctx.fill();

    // Top face
    this.drawDiamond(cx, cy - height, w, h, topCol, strokeCol, 1);
  }

  render(game) {
    const ctx = this.ctx;
    const N = game.state.gridSize;
    this.updateCamera(N);

    // 1. Living Neighborhood Backdrop + Street + Sidewalks
    this.drawStreetBackdrop(N, game);

    // 2. Cafe Foundation & Building Exterior Base
    this.drawBuildingBase(N);

    // 3. Realistic Turkish Kıraathane Walls, Windows, Framed Art & Sign
    this.drawWalls(N, game);

    // 4. Floor Tiles (Theme-Aware Kitchen + Salon Parquet)
    this.drawFloor(N, game);

    // 5. Placement Highlight
    if (game.placingItemId && game.hoverTile) {
      const { gx, gy } = game.hoverTile;
      if (gx >= 0 && gy >= 0 && gx < N && gy < N) {
        const valid = game.canPlaceAt(gx, gy);
        const p = this.gridToScreen(gx, gy);
        this.drawDiamond(
          p.x,
          p.y,
          this.tileW,
          this.tileH,
          valid ? 'rgba(34, 197, 94, 0.45)' : 'rgba(239, 68, 68, 0.5)',
          valid ? '#22c55e' : '#ef4444',
          2.5
        );
      }
    }

    // 6. Depth-sorted Entities (Furniture + Customers + Staff)
    const drawList = [];
    for (const obj of game.state.objects) {
      drawList.push({ depth: obj.gx + obj.gy, kind: 'obj', data: obj });
    }
    for (const c of game.customers) {
      drawList.push({ depth: c.gx + c.gy + 0.15, kind: 'customer', data: c });
    }
    for (const s of game.staffAgents) {
      drawList.push({ depth: s.gx + s.gy + 0.2, kind: 'staff', data: s });
    }
    if (game.cat) {
      drawList.push({ depth: game.cat.gx + game.cat.gy + 0.18, kind: 'cat', data: game.cat });
    }
    drawList.sort((a, b) => a.depth - b.depth);

    for (const entry of drawList) {
      if (entry.kind === 'obj') this.drawObject(entry.data, game);
      else if (entry.kind === 'customer') this.drawCustomer(entry.data);
      else if (entry.kind === 'cat') this.drawCat(entry.data, game);
      else this.drawStaff(entry.data);
    }

    // 7. Storefront Striped Awning & Front Street Props (Trees, Lamps, Cars, Walkers)
    this.drawFrontAwning(N);
    this.drawStreetActors(N, game);
    this.drawWarmCeilingLights(N, game);
    if (game.weather === 'rain') this.drawRain(game);

    // 8. Party Mode Disco Glow
    if (game.partyTimer > 0) {
      const grad = ctx.createRadialGradient(this.w * 0.5, this.h * 0.45, 30, this.w * 0.5, this.h * 0.5, this.w * 0.55);
      grad.addColorStop(0, 'rgba(236, 72, 153, 0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // 9. Particles (Steam, Music Notes & Confetti)
    for (const pt of game.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Floating Texts (+🪙, +XP)
    for (const ft of game.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = '800 14px Segoe UI';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20, 10, 6, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  drawStreetBackdrop(N, game) {
    const ctx = this.ctx;
    const isSunny = game.weather === 'sunny';
    const isRain = game.weather === 'rain';

    // Dynamic Sky & Neighborhood Backdrop (Sunny / Evening / Rain)
    const sky = ctx.createLinearGradient(0, 0, 0, this.h);
    if (isSunny) {
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(0.32, '#93c5fd');
      sky.addColorStop(0.55, '#4d7c47');
      sky.addColorStop(1, '#365e33');
    } else if (isRain) {
      sky.addColorStop(0, '#1e293b');
      sky.addColorStop(0.32, '#334155');
      sky.addColorStop(0.55, '#2b4436');
      sky.addColorStop(1, '#1d2f26');
    } else {
      sky.addColorStop(0, '#2a3c54');
      sky.addColorStop(0.28, '#53475c');
      sky.addColorStop(0.55, '#3b5740');
      sky.addColorStop(1, '#263a2a');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.w, this.h);

    // Sun glow in sunny mode
    if (isSunny) {
      const sunGrad = ctx.createRadialGradient(this.w * 0.14, 52, 8, this.w * 0.14, 52, 76);
      sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(this.w * 0.14, 52, 76, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Istanbul neighborhood buildings along the horizon
    const skylineY = Math.max(48, this.originY - this.tileH * 1.6);
    const buildings = [
      { x: 0.02, w: 0.08, h: 95, col: '#2c3042' },
      { x: 0.09, w: 0.09, h: 120, col: '#35384b' },
      { x: 0.17, w: 0.07, h: 85, col: '#292e40' },
      { x: 0.24, w: 0.08, h: 110, col: '#3b3749' },
      { x: 0.68, w: 0.08, h: 115, col: '#36394c' },
      { x: 0.76, w: 0.09, h: 130, col: '#2d3144' },
      { x: 0.85, w: 0.08, h: 96, col: '#383649' },
      { x: 0.92, w: 0.09, h: 112, col: '#2a2f41' },
    ];
    for (const b of buildings) {
      const bx = b.x * this.w;
      const bw = b.w * this.w;
      const by = skylineY - b.h + 55;
      ctx.fillStyle = b.col;
      ctx.fillRect(bx, by, bw, b.h + 40);
      // Warm apartment windows
      ctx.fillStyle = 'rgba(253, 224, 71, 0.42)';
      for (let wy = by + 10; wy < by + b.h - 10; wy += 16) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
          if (((wx + wy) | 0) % 3 !== 0) {
            ctx.fillRect(wx, wy, 7, 9);
          }
        }
      }
    }

    // Lush park courtyard around the cafe
    this.drawQuad(
      this.gridToScreen(-3.2, -2.5),
      this.gridToScreen(N + 4.5, -2.5),
      this.gridToScreen(N + 4.5, N + 4.5),
      this.gridToScreen(-3.2, N + 4.5),
      '#3a5f3d'
    );

    // Stone Sidewalk apron wrapping the front-left & front-right of the cafe
    this.drawQuad(
      this.gridToScreen(-1.2, -0.8),
      this.gridToScreen(N + 1.4, -0.8),
      this.gridToScreen(N + 1.4, N + 1.5),
      this.gridToScreen(-1.2, N + 1.5),
      '#9b9488',
      '#6e675d',
      1.5
    );

    // Sidewalk stone tile lines (lightweight loop)
    ctx.strokeStyle = 'rgba(65, 58, 50, 0.25)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= N + 1; i++) {
      const a = this.gridToScreen(i, N);
      const b = this.gridToScreen(i, N + 1.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const c = this.gridToScreen(N, i);
      const d = this.gridToScreen(N + 1.4, i);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    }

    // MAIN ASPHALT AVENUE (Front-Right Boulevard: gy from N+1.5 to N+3.8)
    this.drawQuad(
      this.gridToScreen(-4, N + 1.5),
      this.gridToScreen(N + 6, N + 1.5),
      this.gridToScreen(N + 6, N + 3.9),
      this.gridToScreen(-4, N + 3.9),
      '#2d3138'
    );

    // Side Street (Front-Left Avenue: gx from N+1.4 to N+3.6)
    this.drawQuad(
      this.gridToScreen(N + 1.4, -4),
      this.gridToScreen(N + 3.8, -4),
      this.gridToScreen(N + 3.8, N + 3.9),
      this.gridToScreen(N + 1.4, N + 3.9),
      '#31363e'
    );

    // Raised curbstone edge along main avenue
    this.drawQuad(
      this.gridToScreen(-3, N + 1.42),
      this.gridToScreen(N + 1.42, N + 1.42),
      this.gridToScreen(N + 1.42, N + 1.58),
      this.gridToScreen(-3, N + 1.58),
      '#c5beb2'
    );
    this.drawQuad(
      this.gridToScreen(N + 1.32, -3),
      this.gridToScreen(N + 1.48, -3),
      this.gridToScreen(N + 1.48, N + 1.58),
      this.gridToScreen(N + 1.32, N + 1.58),
      '#b8b0a4'
    );

    // Dashed Avenue Lane Markings
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([14, 12]);
    const roadStart = this.gridToScreen(-3.5, N + 2.7);
    const roadEnd = this.gridToScreen(N + 5.5, N + 2.7);
    ctx.beginPath();
    ctx.moveTo(roadStart.x, roadStart.y);
    ctx.lineTo(roadEnd.x, roadEnd.y);
    ctx.stroke();

    const sideStart = this.gridToScreen(N + 2.6, -3.5);
    const sideEnd = this.gridToScreen(N + 2.6, N + 1.3);
    ctx.beginPath();
    ctx.moveTo(sideStart.x, sideStart.y);
    ctx.lineTo(sideEnd.x, sideEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Zebra Crosswalk in front of Cafe Entrance
    ctx.fillStyle = 'rgba(241, 245, 249, 0.75)';
    for (let z = 0; z < 4; z++) {
      const gy0 = N + 1.72 + z * 0.52;
      this.drawQuad(
        this.gridToScreen(N - 1.1, gy0),
        this.gridToScreen(N - 0.1, gy0),
        this.gridToScreen(N - 0.1, gy0 + 0.28),
        this.gridToScreen(N - 1.1, gy0 + 0.28),
        'rgba(241, 245, 249, 0.72)'
      );
    }

    // Back-side Plane Trees (behind cafe walls)
    this.drawTree(this.gridToScreen(-1.3, 1.2), 1.05);
    this.drawTree(this.gridToScreen(1.4, -1.3), 0.95);
    this.drawTree(this.gridToScreen(N + 0.2, -1.2), 1.0);
  }

  drawBuildingBase(N) {
    const left = this.gridToScreen(0, N);
    const bottom = this.gridToScreen(N, N);
    const right = this.gridToScreen(N, 0);
    const depth = 14;

    // Exterior foundation plinth
    this.drawQuad(
      left,
      bottom,
      { x: bottom.x, y: bottom.y + depth },
      { x: left.x, y: left.y + depth },
      '#3c2315'
    );
    this.drawQuad(
      bottom,
      right,
      { x: right.x, y: right.y + depth },
      { x: bottom.x, y: bottom.y + depth },
      '#51311f'
    );
  }

  drawFloor(N, game) {
    const ctx = this.ctx;
    const th = game.currentTheme;
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const p = this.gridToScreen(gx, gy);
        const isKitchen = gy < 2;
        const even = (gx + gy) % 2 === 0;
        let col;
        if (isKitchen) {
          col = even ? th.kitchenA : th.kitchenB;
        } else {
          col = even ? th.floorA : th.floorB;
        }

        // Entrance Turkish Kilim Mat at (N-1, N-1)
        const isEntrance = gx === N - 1 && gy === N - 1;
        this.drawDiamond(p.x, p.y, this.tileW, this.tileH, col, 'rgba(42, 22, 10, 0.26)', 1);

        // Parquet wood grain subtle highlight
        if (!isKitchen && !isEntrance) {
          ctx.strokeStyle = 'rgba(255, 226, 184, 0.08)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x - this.tileW * 0.22, p.y + this.tileH * 0.38);
          ctx.lineTo(p.x + this.tileW * 0.22, p.y + this.tileH * 0.62);
          ctx.stroke();
        }

        if (isEntrance) {
          this.drawDiamond(p.x, p.y + 3, this.tileW * 0.82, this.tileH * 0.82, '#7f1d1d', '#f59e0b', 1.8);
          ctx.fillStyle = '#fef3c7';
          ctx.font = `800 ${Math.round(this.tileW * 0.14)}px Segoe UI`;
          ctx.textAlign = 'center';
          ctx.fillText('GİRİŞ', p.x, p.y + this.tileH * 0.6);
        }
      }
    }
  }

  drawWalls(N, game) {
    const ctx = this.ctx;
    const th = game.currentTheme;
    const wallH = this.tileH * 2.45;
    const top = this.gridToScreen(0, 0);
    const leftCorner = this.gridToScreen(0, N);
    const rightCorner = this.gridToScreen(N, 0);

    // Left Back Wall (Theme-aware Upper + Lower Wood Lambri)
    const wainscotH = wallH * 0.42;
    this.drawQuad(
      top,
      leftCorner,
      { x: leftCorner.x, y: leftCorner.y - wallH },
      { x: top.x, y: top.y - wallH },
      th.wallTopL,
      '#3a2013',
      2
    );
    this.drawQuad(
      top,
      leftCorner,
      { x: leftCorner.x, y: leftCorner.y - wainscotH },
      { x: top.x, y: top.y - wainscotH },
      th.wainscotL,
      '#361c10',
      1.5
    );

    // Right Back Wall (Theme-aware Upper + Lower Wood Lambri)
    this.drawQuad(
      top,
      rightCorner,
      { x: rightCorner.x, y: rightCorner.y - wallH },
      { x: top.x, y: top.y - wallH },
      th.wallTopR,
      '#3a2013',
      2
    );
    this.drawQuad(
      top,
      rightCorner,
      { x: rightCorner.x, y: rightCorner.y - wainscotH },
      { x: top.x, y: top.y - wainscotH },
      th.wainscotR,
      '#361c10',
      1.5
    );

    // Crown molding top beam
    ctx.strokeStyle = '#3d2113';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(leftCorner.x, leftCorner.y - wallH);
    ctx.lineTo(top.x, top.y - wallH);
    ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
    ctx.stroke();

    // Warm Arched Kıraathane Windows on Left Wall
    for (let i = 1; i <= Math.min(3, Math.floor(N / 2)); i++) {
      const gy = i * 2 - 0.5;
      if (gy >= N - 0.8) break;
      const wp = this.gridToScreen(0, gy);
      const wy = wp.y - wallH * 0.78;
      // Window frame
      ctx.fillStyle = '#3b2113';
      ctx.beginPath();
      ctx.roundRect(wp.x - 18, wy, 36, 40, [14, 14, 3, 3]);
      ctx.fill();
      // Warm evening glass glow
      const wg = ctx.createLinearGradient(wp.x, wy, wp.x, wy + 36);
      wg.addColorStop(0, '#475569');
      wg.addColorStop(0.55, '#fbbf24');
      wg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.roundRect(wp.x - 14, wy + 4, 28, 32, [11, 11, 2, 2]);
      ctx.fill();
      // Mullion crossbars
      ctx.strokeStyle = '#3b2113';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wp.x, wy + 4);
      ctx.lineTo(wp.x, wy + 36);
      ctx.moveTo(wp.x - 14, wy + 20);
      ctx.lineTo(wp.x + 14, wy + 20);
      ctx.stroke();
    }

    // Vintage Framed Istanbul Wall Art on Right Wall
    const artPos = this.gridToScreen(Math.max(1.8, N * 0.28), 0);
    const artY = artPos.y - wallH * 0.82;
    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.fillRect(artPos.x - 20, artY, 40, 28);
    ctx.strokeRect(artPos.x - 20, artY, 40, 28);
    // Miniature sunset & Galata silhouette inside frame
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(artPos.x - 17, artY + 3, 34, 22);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(artPos.x - 3, artY + 7, 6, 18);
    ctx.beginPath();
    ctx.moveTo(artPos.x - 4, artY + 7);
    ctx.lineTo(artPos.x, artY + 3);
    ctx.lineTo(artPos.x + 4, artY + 7);
    ctx.fill();

    // Classic Wooden Wall Clock near corner
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(top.x, top.y - wallH * 0.72, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - wallH * 0.72);
    ctx.lineTo(top.x, top.y - wallH * 0.72 - 6);
    ctx.moveTo(top.x, top.y - wallH * 0.72);
    ctx.lineTo(top.x + 4, top.y - wallH * 0.72 + 2);
    ctx.stroke();

    // Classic Carved Brass & Wood OzCafe Kıraathane Sign (mounted high above right wall)
    const signPos = this.gridToScreen(N * 0.72, 0);
    ctx.save();
    ctx.fillStyle = '#23130b';
    ctx.strokeStyle = game.partyTimer > 0 ? '#ec4899' : '#f5b942';
    ctx.lineWidth = 2.5;
    const sw = 152;
    const sh = 30;
    const sy = signPos.y - wallH - 18;
    ctx.beginPath();
    ctx.roundRect(signPos.x - sw * 0.5, sy, sw, sh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 12.5px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(th.signTitle, signPos.x, sy + 19.5);
    ctx.restore();
  }

  drawFrontAwning(N) {
    // Red-and-cream striped Turkish cafe awning over the entrance corner
    const ctx = this.ctx;
    const pA = this.gridToScreen(N - 1.7, N);
    const pB = this.gridToScreen(N, N);
    const awH = 42;
    const stripes = 6;

    for (let i = 0; i < stripes; i++) {
      const t0 = i / stripes;
      const t1 = (i + 1) / stripes;
      const x0 = pA.x + (pB.x - pA.x) * t0;
      const y0 = pA.y + (pB.y - pA.y) * t0;
      const x1 = pA.x + (pB.x - pA.x) * t1;
      const y1 = pA.y + (pB.y - pA.y) * t1;

      ctx.beginPath();
      ctx.moveTo(x0, y0 - awH);
      ctx.lineTo(x1, y1 - awH);
      ctx.lineTo(x1 - 12, y1 - awH + 16);
      ctx.lineTo(x0 - 12, y0 - awH + 16);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  drawWarmCeilingLights(N, game) {
    // Subtle warm amber brass pendant light pools (very fast radial gradients)
    const ctx = this.ctx;
    const spots = [
      this.gridToScreen(N * 0.35, N * 0.52),
      this.gridToScreen(N * 0.68, N * 0.56),
    ];
    for (const sp of spots) {
      const grad = ctx.createRadialGradient(sp.x, sp.y + 8, 4, sp.x, sp.y + 8, this.tileW * 1.45);
      grad.addColorStop(0, 'rgba(253, 211, 107, 0.14)');
      grad.addColorStop(1, 'rgba(253, 211, 107, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y + 8, this.tileW * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTree(pos, scale = 1) {
    const ctx = this.ctx;
    const x = pos.x;
    const y = pos.y;
    const s = scale * (this.tileW / 70);

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.beginPath();
    ctx.ellipse(x + 4 * s, y + 6 * s, 22 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(x - 4 * s, y - 24 * s, 8 * s, 28 * s);

    // Layered plane-tree foliage
    const puffs = [
      { dx: -11, dy: -28, r: 14, col: '#2f6a37' },
      { dx: 11, dy: -26, r: 14, col: '#27592e' },
      { dx: 0, dy: -38, r: 16, col: '#3d8244' },
      { dx: -4, dy: -42, r: 10, col: '#57a158' },
    ];
    for (const pf of puffs) {
      ctx.fillStyle = pf.col;
      ctx.beginPath();
      ctx.arc(x + pf.dx * s, y + pf.dy * s, pf.r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStreetLamp(pos) {
    const ctx = this.ctx;
    const x = pos.x;
    const y = pos.y;

    // Pole
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 46);
    ctx.stroke();

    // Lamp lantern head
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x, y - 48, 5, 0, Math.PI * 2);
    ctx.fill();

    // Warm streetlamp glow halo
    const glow = ctx.createRadialGradient(x, y - 46, 2, x, y - 46, 36);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
    glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 46, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStreetActors(N, game) {
    // Sidewalk trees & streetlamps in front of the cafe
    this.drawStreetLamp(this.gridToScreen(1.0, N + 1.1));
    this.drawStreetLamp(this.gridToScreen(N - 2.2, N + 1.1));
    this.drawStreetLamp(this.gridToScreen(N + 1.0, 2.0));

    this.drawTree(this.gridToScreen(-0.8, N + 0.9), 0.95);
    this.drawTree(this.gridToScreen(N + 0.9, N + 0.9), 0.9);

    // Animated Pedestrians on the front sidewalk
    for (const w of game.streetWalkers) {
      const gx = -1.5 + w.pos * (N + 2.5);
      const gy = N + 0.72;
      const p = this.gridToScreen(gx, gy);
      const bob = Math.abs(Math.sin(w.phase)) * 3;
      const ctx = this.ctx;

      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = w.color;
      ctx.beginPath();
      ctx.roundRect(p.x - 6, p.y - 16 - bob, 12, 16, 4);
      ctx.fill();

      ctx.fillStyle = '#fde6c4';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 21 - bob, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Cars & Yellow Istanbul Taxi on the Main Avenue
    for (const car of game.streetCars) {
      const gx = -3.0 + car.pos * (N + 7.5);
      const laneGy = car.dir > 0 ? N + 2.15 : N + 3.25;
      const p = this.gridToScreen(gx, laneGy);
      this.drawIsoCar(p.x, p.y, car);
    }
  }

  drawIsoCar(x, y, car) {
    const ctx = this.ctx;
    const cw = this.tileW * 0.95;
    const ch = this.tileH * 0.75;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y + ch * 0.55, cw * 0.52, ch * 0.42, 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Car chassis
    const bodyDark = car.type === 'taxi' ? '#ca8a04' : car.type === 'van' ? '#0284c7' : '#b91c1c';
    const bodyMid = car.type === 'taxi' ? '#eab308' : car.type === 'van' ? '#0ea5e9' : '#dc2626';
    this.drawIsoBox(x, y, cw, ch, 13, car.color, bodyDark, bodyMid, 'rgba(0,0,0,0.25)');

    // Cabin roof
    this.drawIsoBox(x, y - 12, cw * 0.58, ch * 0.62, 10, '#e2e8f0', '#334155', '#475569', 'rgba(0,0,0,0.2)');

    // Istanbul Taxi roof sign
    if (car.type === 'taxi') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(x - 10, y - 27, 20, 7);
      ctx.fillStyle = '#facc15';
      ctx.font = '900 6px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText('TAKSİ', x, y - 21.5);
    }

    // Headlight beam dot
    const hlX = car.dir > 0 ? x + cw * 0.34 : x - cw * 0.34;
    const hlY = car.dir > 0 ? y + ch * 0.58 : y + ch * 0.25;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.beginPath();
    ctx.arc(hlX, hlY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawObject(obj, game) {
    const ctx = this.ctx;
    const p = this.gridToScreen(obj.gx, obj.gy);
    const w = this.tileW * 0.84;
    const h = this.tileH * 0.84;
    const cy = p.y + (this.tileH - h) * 0.5;
    const item = getShopItemById(obj.itemId);

    if (obj.type === 'stove') {
      this.drawIsoBox(p.x, cy, w, h, 24, '#e2e8f0', '#64748b', '#475569');
      // 2 metallic burners
      ctx.fillStyle = obj.cooking ? '#f97316' : '#1e293b';
      ctx.beginPath();
      ctx.ellipse(p.x - w * 0.14, cy + h * 0.44 - 24, w * 0.14, h * 0.14, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + w * 0.14, cy + h * 0.56 - 24, w * 0.14, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawStationOverlay(obj, p.x, cy - 26, game);
    } else if (obj.type === 'espresso') {
      // Brass Turkish Çay Semaveri & Espresso Bar
      this.drawIsoBox(p.x, cy, w * 0.92, h * 0.92, 26, '#d97706', '#78350f', '#92400e');
      // Brass samovar cylinder
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.roundRect(p.x - 10, cy - 36, 20, 22, 6);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Small teapot on top
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(p.x, cy - 38, 6, 0, Math.PI * 2);
      ctx.fill();
      this.drawStationOverlay(obj, p.x, cy - 36, game);
    } else if (obj.type === 'counter') {
      this.drawIsoBox(p.x, cy, w, h, 21, '#f8f1e5', '#9a5b32', '#7c4522');
      if (obj.dishId && obj.portions > 0) {
        const rec = getRecipeById(obj.dishId);
        ctx.font = `${Math.round(this.tileW * 0.34)}px Segoe UI`;
        ctx.textAlign = 'center';
        ctx.fillText(rec ? rec.icon : '🍽️', p.x, cy - 5);
        // Portion badge
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.roundRect(p.x + 10, cy - 24, 24, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '800 10px Segoe UI';
        ctx.fillText(`x${obj.portions}`, p.x + 22, cy - 12);
      }
    } else if (obj.type === 'game_table') {
      // REALISTIC GREEN-FELT TURKISH KIRAATHANE GAME TABLE (Okey / Pişti / UNO)
      // 2 side chairs behind table
      this.drawMiniChair(p.x - w * 0.36, cy + 2);
      this.drawMiniChair(p.x + w * 0.36, cy + 2);

      // Mahogany wood table rim
      this.drawIsoBox(p.x, cy, w * 0.88, h * 0.88, 17, '#5c2d0c', '#3d1c07', '#4d2309');
      // Rich Billiard Green Felt playing surface
      this.drawDiamond(p.x, cy - 15, w * 0.72, h * 0.72, '#15803d', '#14532d', 1.2);

      // Miniature Wooden Okey Racks & Tea Glasses on the felt!
      ctx.fillStyle = '#d97706';
      ctx.fillRect(p.x - 11, cy - 5, 22, 3);
      ctx.fillRect(p.x - 11, cy + 4, 22, 3);
      // Tiny ivory Okey tiles
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(p.x - 7, cy - 8, 4, 4);
      ctx.fillRect(p.x - 1, cy - 8, 4, 4);
      ctx.fillRect(p.x + 5, cy - 8, 4, 4);
      // Tiny Turkish tea glass (ince belli)
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(p.x + 13, cy + 1, 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (obj.dirty) {
        ctx.font = '18px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🧹', p.x, cy - 12);
      } else {
        // Subtle "🎲 OYNA" pill on hover or idle
        const hovered = game.hoverTile && game.hoverTile.gx === obj.gx && game.hoverTile.gy === obj.gy;
        if (hovered || !obj.occupiedBy) {
          ctx.fillStyle = hovered ? '#16a34a' : 'rgba(20, 83, 45, 0.88)';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(p.x - 24, cy - 31, 48, 15, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fefce8';
          ctx.font = '800 9px Segoe UI';
          ctx.textAlign = 'center';
          ctx.fillText('🎲 OYNA', p.x, cy - 20.5);
        }
      }
    } else if (obj.type === 'table') {
      const lux = obj.itemId === 'table_lux';
      this.drawMiniChair(p.x - w * 0.34, cy + 3);
      this.drawMiniChair(p.x + w * 0.34, cy + 3);
      this.drawIsoBox(
        p.x,
        cy,
        w * 0.78,
        h * 0.78,
        16,
        lux ? '#f8fafc' : '#b45309',
        lux ? '#94a3b8' : '#78350f',
        lux ? '#cbd5e1' : '#5c2d0c'
      );
      if (obj.dirty) {
        ctx.font = '18px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🧹', p.x, cy - 10);
      } else if (obj.occupiedBy) {
        ctx.font = '15px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🫖', p.x, cy - 4);
      }
    } else if (obj.itemId === 'decor_tv') {
      // Dev Ekran Kıraathane TV (Live Derby Pitch during Match Day!)
      this.drawIsoBox(p.x, cy, w * 0.65, h * 0.65, 14, '#334155', '#1e293b', '#0f172a');
      // Stand & Flatscreen TV
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = game.matchDayTimer > 0 ? '#22c55e' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(p.x - 24, cy - 42, 48, 28, 4);
      ctx.fill();
      ctx.stroke();
      // Live pitch screen
      ctx.fillStyle = game.matchDayTimer > 0 ? '#16a34a' : '#1e3a5f';
      ctx.fillRect(p.x - 21, cy - 39, 42, 22);
      if (game.matchDayTimer > 0) {
        // Animated football dot & live score
        const bx = p.x + Math.sin(game.time * 4) * 12;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, cy - 28, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 8px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText(`⚽ ${game.matchScore.home}-${game.matchScore.away}`, p.x, cy - 20);
      } else {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '800 8px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('📺 TV', p.x, cy - 25);
      }
    } else if (obj.itemId === 'decor_jukebox') {
      // Vintage Glowing Wurlitzer Jukebox
      this.drawIsoBox(p.x, cy, w * 0.68, h * 0.68, 28, '#7c2d12', '#451a03', '#5c2d0c');
      // Glowing neon arch
      ctx.strokeStyle = jukebox.playing ? '#facc15' : '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, cy - 18, 10, Math.PI, 0);
      ctx.stroke();
      ctx.font = '14px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText('🎵', p.x, cy - 14 + (jukebox.playing ? Math.sin(game.time * 5) * 2.5 : 0));
    } else {
      // General Decor
      this.drawIsoBox(p.x, cy, w * 0.65, h * 0.65, 12, '#78350f', '#451a03', '#5c2d0c');
      ctx.font = `${Math.round(this.tileW * 0.38)}px Segoe UI`;
      ctx.textAlign = 'center';
      ctx.fillText(item ? item.icon : '🪴', p.x, cy - 6);
    }
  }

  drawMiniChair(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 8, 10, 11, 3);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(x - 4, y - 14, 8, 6);
  }

  drawStationOverlay(obj, x, y, game) {
    const ctx = this.ctx;
    if (!obj.cooking) {
      ctx.fillStyle = 'rgba(255, 250, 243, 0.88)';
      ctx.font = '700 11px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText('+ Pişir', x, y - 6);
      return;
    }

    const rec = getRecipeById(obj.cooking.recipeId);
    const pct = Math.min(1, obj.cooking.elapsed / obj.cooking.duration);

    if (pct >= 1) {
      const bob = Math.sin(game.time * 6) * 3;
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x - 32, y - 34 + bob, 64, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '800 11px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(`${rec?.icon || '🍽️'} AL!`, x, y - 19 + bob);
    } else {
      ctx.font = '18px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(rec?.icon || '🍳', x, y - 14);
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(x - 24, y - 6, 48, 7);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x - 23, y - 5, 46 * pct, 5);
    }
  }

  drawCustomer(c) {
    const ctx = this.ctx;
    const p = this.gridToScreen(c.gx, c.gy);
    const bob = c.state === 'walking' || c.state === 'to_counter' || c.state === 'to_table' || c.state === 'leaving'
      ? Math.abs(Math.sin(c.anim * 8)) * 3.5
      : 0;
    const x = p.x;
    const y = p.y + this.tileH * 0.45 - bob;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + this.tileH * 0.55, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Coat / Shirt body
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 22, 18, 22, 7);
    ctx.fill();

    // Collar detail
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x - 3, y - 22, 6, 5);

    // Head
    ctx.fillStyle = '#f5cfa0';
    ctx.beginPath();
    ctx.arc(x, y - 29, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Hair cap
    ctx.fillStyle = '#291d18';
    ctx.beginPath();
    ctx.arc(x, y - 31, 8.5, Math.PI, Math.PI * 2);
    ctx.fill();

    if (c.hat) {
      ctx.font = '13px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(c.hat, x, y - 40);
    }

    if (c.state === 'eating') {
      const pct = Math.min(1, c.eatElapsed / c.eatDuration);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 16, y - 48, 32, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x - 15, y - 47, 30 * pct, 3);
      if (c.chatter) {
        ctx.save();
        ctx.font = '700 10.5px Segoe UI';
        const tw = Math.min(150, ctx.measureText(c.chatter).width + 14);
        ctx.fillStyle = 'rgba(255, 251, 235, 0.95)';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(x - tw * 0.5, y - 70, tw, 18, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#29150c';
        ctx.textAlign = 'center';
        ctx.fillText(c.chatter, x, y - 57.5);
        ctx.restore();
      }
    } else if (c.wantedIcon) {
      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.beginPath();
      ctx.roundRect(x - 14, y - 56, 28, 20, 7);
      ctx.fill();
      ctx.font = '12px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(c.wantedIcon, x, y - 42);
    }
  }

  drawStaff(s) {
    const ctx = this.ctx;
    const p = this.gridToScreen(s.gx, s.gy);
    const bob = Math.abs(Math.sin(s.anim * 9)) * 3;
    const x = p.x;
    const y = p.y + this.tileH * 0.45 - bob;

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + this.tileH * 0.55, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Uniform body + apron
    ctx.fillStyle = s.role === 'waiter' ? '#1e293b' : '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 22, 18, 22, 6);
    ctx.fill();
    ctx.fillStyle = s.role === 'waiter' ? '#991b1b' : '#b45309';
    ctx.fillRect(x - 7, y - 12, 14, 11);

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(x, y - 29, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '14px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(s.icon, x, y - 39);
  }

  drawCat(cat, game) {
    const ctx = this.ctx;
    const p = this.gridToScreen(cat.gx, cat.gy);
    const bob = cat.wait <= 0 ? Math.abs(Math.sin(cat.anim * 10)) * 2.5 : 0;
    const x = p.x;
    const y = p.y + this.tileH * 0.5 - bob;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + this.tileH * 0.54, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated wagging tail
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 4);
    ctx.quadraticCurveTo(x - 14, y - 12 + Math.sin(game.time * 6) * 3, x - 11, y - 16);
    ctx.stroke();

    // Ginger tabby body
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(x, y - 5, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head & pointy ears
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(x + 7, y - 10, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 14);
    ctx.lineTo(x + 5, y - 19);
    ctx.lineTo(x + 7, y - 15);
    ctx.moveTo(x + 8, y - 15);
    ctx.lineTo(x + 11, y - 19);
    ctx.lineTo(x + 12, y - 13);
    ctx.fill();
  }

  drawRain(game) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.32)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const t = game.time * 420;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 97 + t * 0.35) % (this.w + 80)) - 40;
      const ry = (i * 61 + t) % (this.h + 40);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 18);
    }
    ctx.stroke();
    ctx.restore();
  }
}
