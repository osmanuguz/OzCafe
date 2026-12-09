import { getRecipeById, getShopItemById } from './data.js';
import { jukebox } from './music.js';
import { createMaterialLibrary } from './textures.js';

export class CafeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.mat = createMaterialLibrary(this.ctx);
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

    // 5. Placement & Edit-Mode Highlights
    if (game.editMode && game.movingObject) {
      const mp = this.gridToScreen(game.movingObject.gx, game.movingObject.gy);
      this.drawDiamond(mp.x, mp.y, this.tileW, this.tileH, 'rgba(250, 204, 21, 0.35)', '#facc15', 3);
    }
    if ((game.placingItemId || (game.editMode && game.movingObject)) && game.hoverTile) {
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
    } else if (game.editMode && game.hoverTile) {
      const { gx, gy } = game.hoverTile;
      if (gx >= 0 && gy >= 0 && gx < N && gy < N) {
        const hasObj = game.state.objects.some((o) => o.gx === gx && o.gy === gy);
        if (hasObj) {
          const p = this.gridToScreen(gx, gy);
          this.drawDiamond(p.x, p.y, this.tileW, this.tileH, 'rgba(250, 204, 21, 0.28)', '#fde047', 2.2);
        }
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

    // 7. Storefront Entrance Door, Cutaway Facade, Awning & Front Street Props
    this.drawFrontAwning(N, game);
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

    // Sun / Crescent Moon & Soft Sky Atmosphere (clean horizon — no clunky 2D boxes!)
    if (isSunny) {
      const sunGrad = ctx.createRadialGradient(this.w * 0.14, 52, 8, this.w * 0.14, 52, 76);
      sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(this.w * 0.14, 52, 76, 0, Math.PI * 2);
      ctx.fill();
      // Soft daytime clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (const cl of [
        { x: 0.25, y: 42, r: 22 },
        { x: 0.55, y: 34, r: 26 },
        { x: 0.82, y: 48, r: 24 },
      ]) {
        const cx = this.w * cl.x;
        ctx.beginPath();
        ctx.arc(cx, cl.y, cl.r, 0, Math.PI * 2);
        ctx.arc(cx + cl.r * 0.9, cl.y + 4, cl.r * 0.78, 0, Math.PI * 2);
        ctx.arc(cx - cl.r * 0.85, cl.y + 5, cl.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (!isRain) {
      // Soft evening stars & warm crescent moon
      ctx.fillStyle = 'rgba(254, 249, 195, 0.75)';
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 137) % 94 + 3) * 0.01 * this.w;
        const sy = 14 + ((i * 53) % 72);
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(this.w * 0.88, 48, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2a3c54';
      ctx.beginPath();
      ctx.arc(this.w * 0.88 + 6, 44, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Full endless textured neighborhood ground (zero-lag CanvasPattern grass!)
    const INF = 30;
    ctx.fillStyle = isSunny ? this.mat.grassSunny : this.mat.grassEvening;
    ctx.fillRect(0, 0, this.w, this.h);

    // Subtle upper evening/day sky glow strip at very top (behind far rooftops)
    const topSky = ctx.createLinearGradient(0, 0, 0, Math.max(90, this.h * 0.22));
    if (isSunny) {
      topSky.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
      topSky.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else if (isRain) {
      topSky.addColorStop(0, 'rgba(30, 41, 59, 0.95)');
      topSky.addColorStop(1, 'rgba(30, 41, 59, 0)');
    } else {
      topSky.addColorStop(0, 'rgba(30, 41, 66, 0.95)');
      topSky.addColorStop(1, 'rgba(30, 41, 66, 0)');
    }
    ctx.fillStyle = topSky;
    ctx.fillRect(0, 0, this.w, Math.max(90, this.h * 0.22));

    // BACK PARALLEL CITY STREETS (textured asphalt)
    this.drawQuad(
      this.gridToScreen(-INF, -6.4),
      this.gridToScreen(N + INF, -6.4),
      this.gridToScreen(N + INF, -4.3),
      this.gridToScreen(-INF, -4.3),
      this.mat.asphalt
    );
    this.drawQuad(
      this.gridToScreen(-6.4, -INF),
      this.gridToScreen(-4.3, -INF),
      this.gridToScreen(-4.3, N + INF),
      this.gridToScreen(-6.4, N + INF),
      this.mat.asphalt
    );
    // Dashed lane markings on the back parallel avenues
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    const backH1 = this.gridToScreen(-INF, -5.35);
    const backH2 = this.gridToScreen(N + INF, -5.35);
    ctx.beginPath();
    ctx.moveTo(backH1.x, backH1.y);
    ctx.lineTo(backH2.x, backH2.y);
    ctx.stroke();
    const backV1 = this.gridToScreen(-5.35, -INF);
    const backV2 = this.gridToScreen(-5.35, N + INF);
    ctx.beginPath();
    ctx.moveTo(backV1.x, backV1.y);
    ctx.lineTo(backV2.x, backV2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Endless Textured Granite Sidewalks strictly along both sides of the main avenues
    this.drawQuad(
      this.gridToScreen(-INF, N),
      this.gridToScreen(N + 1.4, N),
      this.gridToScreen(N + 1.4, N + 1.5),
      this.gridToScreen(-INF, N + 1.5),
      this.mat.sidewalk
    );
    this.drawQuad(
      this.gridToScreen(N, -INF),
      this.gridToScreen(N + 1.4, -INF),
      this.gridToScreen(N + 1.4, N + 1.5),
      this.gridToScreen(N, N + 1.5),
      this.mat.sidewalk
    );
    // Far-side sidewalks across the main intersection
    this.drawQuad(
      this.gridToScreen(-INF, N + 3.9),
      this.gridToScreen(N + INF, N + 3.9),
      this.gridToScreen(N + INF, N + 5.1),
      this.gridToScreen(-INF, N + 5.1),
      this.mat.sidewalk
    );
    this.drawQuad(
      this.gridToScreen(N + 3.8, -INF),
      this.gridToScreen(N + 5.0, -INF),
      this.gridToScreen(N + 5.0, N + INF),
      this.gridToScreen(N + 3.8, N + INF),
      this.mat.sidewalk
    );

    // Sidewalk stone tile lines around the cafe
    ctx.strokeStyle = 'rgba(65, 58, 50, 0.25)';
    ctx.lineWidth = 1;
    for (let i = -8; i <= N + 1; i++) {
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

    // ENDLESS MAIN ASPHALT BOULEVARD (textured real aggregate asphalt!)
    this.drawQuad(
      this.gridToScreen(-INF, N + 1.5),
      this.gridToScreen(N + INF, N + 1.5),
      this.gridToScreen(N + INF, N + 3.9),
      this.gridToScreen(-INF, N + 3.9),
      this.mat.asphalt
    );

    // ENDLESS CROSS AVENUE (textured real aggregate asphalt!)
    this.drawQuad(
      this.gridToScreen(N + 1.4, -INF),
      this.gridToScreen(N + 3.8, -INF),
      this.gridToScreen(N + 3.8, N + INF),
      this.gridToScreen(N + 1.4, N + INF),
      this.mat.asphalt
    );

    // Glossy wet-asphalt reflection sheen when raining
    if (isRain) {
      this.drawQuad(
        this.gridToScreen(-INF, N + 1.5),
        this.gridToScreen(N + INF, N + 1.5),
        this.gridToScreen(N + INF, N + 3.9),
        this.gridToScreen(-INF, N + 3.9),
        'rgba(125, 211, 252, 0.08)'
      );
    }

    // Endless Raised Curbstones (drawn BEFORE houses so roofs are never crossed!)
    this.drawQuad(
      this.gridToScreen(-INF, N + 1.42),
      this.gridToScreen(N + 1.42, N + 1.42),
      this.gridToScreen(N + 1.42, N + 1.58),
      this.gridToScreen(-INF, N + 1.58),
      '#c5beb2'
    );
    this.drawQuad(
      this.gridToScreen(N + 1.32, -INF),
      this.gridToScreen(N + 1.48, -INF),
      this.gridToScreen(N + 1.48, N + 1.58),
      this.gridToScreen(N + 1.32, N + 1.58),
      '#b8b0a4'
    );
    this.drawQuad(
      this.gridToScreen(-INF, N + 3.86),
      this.gridToScreen(N + 1.42, N + 3.86),
      this.gridToScreen(N + 1.42, N + 4.02),
      this.gridToScreen(-INF, N + 4.02),
      '#b8b0a4'
    );
    this.drawQuad(
      this.gridToScreen(N + 3.76, -INF),
      this.gridToScreen(N + 3.92, -INF),
      this.gridToScreen(N + 3.92, N + 1.58),
      this.gridToScreen(N + 3.76, N + 1.58),
      '#b8b0a4'
    );

    // Endless Dashed Yellow Avenue Lane Markings (both directions)
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([14, 12]);
    const roadStart = this.gridToScreen(-INF, N + 2.7);
    const roadEnd = this.gridToScreen(N + INF, N + 2.7);
    ctx.beginPath();
    ctx.moveTo(roadStart.x, roadStart.y);
    ctx.lineTo(roadEnd.x, roadEnd.y);
    ctx.stroke();

    const sideStart = this.gridToScreen(N + 2.6, -INF);
    const sideEnd = this.gridToScreen(N + 2.6, N + INF);
    ctx.beginPath();
    ctx.moveTo(sideStart.x, sideStart.y);
    ctx.lineTo(sideEnd.x, sideEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Zebra Crosswalks on both arms of the intersection
    for (let z = 0; z < 4; z++) {
      const gy0 = N + 1.72 + z * 0.52;
      this.drawQuad(
        this.gridToScreen(N - 1.1, gy0),
        this.gridToScreen(N - 0.1, gy0),
        this.gridToScreen(N - 0.1, gy0 + 0.28),
        this.gridToScreen(N - 1.1, gy0 + 0.28),
        'rgba(241, 245, 249, 0.72)'
      );
      const gx0 = N + 1.62 + z * 0.52;
      this.drawQuad(
        this.gridToScreen(gx0, N - 0.9),
        this.gridToScreen(gx0 + 0.28, N - 0.9),
        this.gridToScreen(gx0 + 0.28, N + 0.1),
        this.gridToScreen(gx0, N + 0.1),
        'rgba(241, 245, 249, 0.72)'
      );
    }

    // ENDLESS 2.5D ISTANBUL NEIGHBORHOOD BLOCKS (sorted back-to-front so roofs overlap cleanly!)
    const isNight = !isSunny;
    const backHouses = [
      // Outer far-back row (beyond the back parallel streets!)
      { gx: -9.4, gy: -3.6, w: 2.3, d: 2.3, f: 3, p: { left: '#a67c52', right: '#c49a6c', roof: '#7c2d12', awning: '#1e3a8a' }, lbl: '' },
      { gx: -9.4, gy: -0.4, w: 2.3, d: 2.3, f: 2, p: { left: '#8da1b9', right: '#abc0d6', roof: '#9a3412', awning: '#0f766e' }, lbl: '' },
      { gx: -9.4, gy: 2.8, w: 2.3, d: 2.3, f: 3, p: { left: '#c48f7b', right: '#dcab98', roof: '#7c2d12', awning: '#9f1239' }, lbl: 'ECZANE' },
      { gx: -9.4, gy: 5.8, w: 2.3, d: 2.3, f: 2, p: { left: '#d4b88c', right: '#ead4b0', roof: '#b45309', awning: '#15803d' }, lbl: 'TERZİ' },

      { gx: -3.6, gy: -9.4, w: 2.3, d: 2.3, f: 3, p: { left: '#7c9a8b', right: '#9bb8a9', roof: '#7c2d12', awning: '#b45309' }, lbl: '' },
      { gx: -0.4, gy: -9.4, w: 2.3, d: 2.3, f: 2, p: { left: '#c87d55', right: '#e09a72', roof: '#9a3412', awning: '#1d4ed8' }, lbl: '' },
      { gx: 2.8, gy: -9.4, w: 2.3, d: 2.3, f: 3, p: { left: '#ccb693', right: '#e5d2b3', roof: '#7c2d12', awning: '#9f1239' }, lbl: '' },
      { gx: 5.8, gy: -9.4, w: 2.3, d: 2.3, f: 2, p: { left: '#8da1b9', right: '#abc0d6', roof: '#9a3412', awning: '#0f766e' }, lbl: '' },

      // Far-right block across the cross avenue
      { gx: N + 5.2, gy: -3.6, w: 2.3, d: 2.3, f: 3, p: { left: '#c48f7b', right: '#dcab98', roof: '#7c2d12', awning: '#b45309' }, lbl: 'LOKANTA' },
      { gx: N + 5.2, gy: -0.4, w: 2.3, d: 2.3, f: 2, p: { left: '#7c9a8b', right: '#9bb8a9', roof: '#9a3412', awning: '#1d4ed8' }, lbl: 'KIRTASIYE' },
      { gx: N + 5.2, gy: 2.8, w: 2.3, d: 2.3, f: 3, p: { left: '#d4b88c', right: '#ead4b0', roof: '#b45309', awning: '#9f1239' }, lbl: 'ÇİÇEKÇİ' },

      // Inner neighborhood row right behind OzCafe
      { gx: -3.8, gy: -3.7, w: 2.2, d: 2.2, f: 3, p: { left: '#b5835a', right: '#d1a178', roof: '#7c2d12', awning: '#1e40af' }, lbl: 'KUAFÖR' },
      { gx: -3.8, gy: -0.4, w: 2.2, d: 2.4, f: 3, p: { left: '#c87d55', right: '#e09a72', roof: '#9a3412', awning: '#15803d' }, lbl: 'FIRIN' },
      { gx: -3.8, gy: 2.6, w: 2.2, d: 2.4, f: 2, p: { left: '#d4b88c', right: '#ead4b0', roof: '#b45309', awning: '#b91c1c' }, lbl: 'BAKKAL' },
      { gx: -3.8, gy: 5.6, w: 2.2, d: 2.2, f: 2, p: { left: '#7c9a8b', right: '#9bb8a9', roof: '#9a3412', awning: '#1d4ed8' }, lbl: 'MANAV' },

      { gx: -0.4, gy: -3.7, w: 2.4, d: 2.2, f: 3, p: { left: '#c48f7b', right: '#dcab98', roof: '#7c2d12', awning: '#9f1239' }, lbl: 'PASTANE' },
      { gx: 2.6, gy: -3.7, w: 2.4, d: 2.2, f: 2, p: { left: '#ccb693', right: '#e5d2b3', roof: '#9a3412', awning: '#0f766e' }, lbl: 'KİTAPÇI' },
      { gx: 5.6, gy: -3.7, w: 2.2, d: 2.2, f: 3, p: { left: '#8da1b9', right: '#abc0d6', roof: '#7c2d12', awning: '#b45309' }, lbl: 'BERBER' },
    ];
    backHouses.sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    for (const h of backHouses) {
      this.drawIsoHouse(h.gx, h.gy, h.w, h.d, h.f, h.p, h.lbl, isNight);
    }

    // Extra Trees along the far sidewalks (drawn cleanly after cars in drawStreetActors!)
    this.drawTree(this.gridToScreen(N + 4.6, 1.5), 0.92);

    // Back-side Plane Trees (behind cafe walls)
    this.drawTree(this.gridToScreen(-1.3, 1.2), 1.05);
    this.drawTree(this.gridToScreen(1.4, -1.3), 0.95);
    this.drawTree(this.gridToScreen(N + 0.2, -1.2), 1.0);
  }

  drawIsoHouse(gx, gy, wTiles, dTiles, floors, pal, shopLabel, isNight) {
    const ctx = this.ctx;
    const pTop = this.gridToScreen(gx, gy);
    const pRight = this.gridToScreen(gx + wTiles, gy);
    const pBot = this.gridToScreen(gx + wTiles, gy + dTiles);
    const pLeft = this.gridToScreen(gx, gy + dTiles);

    const floorH = Math.max(20, this.tileH * 0.72);
    const totalH = floorH * floors;
    const roofPeakH = this.tileH * 0.78;

    const lift = (pt, dy) => ({ x: pt.x, y: pt.y - dy });

    // Soft ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.moveTo(pLeft.x - 6, pLeft.y + 4);
    ctx.lineTo(pBot.x, pBot.y + 8);
    ctx.lineTo(pRight.x + 8, pRight.y + 4);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.closePath();
    ctx.fill();

    // Left facade (facing front-left)
    this.drawQuad(
      pLeft,
      pBot,
      lift(pBot, totalH),
      lift(pLeft, totalH),
      pal.left,
      'rgba(30, 18, 10, 0.45)',
      1.2
    );

    // Right facade (facing front-right)
    this.drawQuad(
      pBot,
      pRight,
      lift(pRight, totalH),
      lift(pBot, totalH),
      pal.right,
      'rgba(30, 18, 10, 0.45)',
      1.2
    );

    // Stone foundation plinth
    const baseH = 7;
    this.drawQuad(pLeft, pBot, lift(pBot, baseH), lift(pLeft, baseH), '#57534e');
    this.drawQuad(pBot, pRight, lift(pRight, baseH), lift(pBot, baseH), '#78716c');

    // Isometric windows on each floor (aligned cleanly to wall slope)
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const winFill = isNight ? '#fde047' : '#bae6fd';
    const winFrame = '#3f2a1d';

    for (let f = 0; f < floors; f++) {
      const yBase = f * floorH + floorH * 0.28;
      const yTop = f * floorH + floorH * 0.78;
      // Skip ground-floor left windows if shop awning occupies it
      for (const t0 of [0.18, 0.58]) {
        const t1 = t0 + 0.22;
        if (f > 0) {
          // Left wall windows
          const wl1 = lift(lerp(pLeft, pBot, t0), yBase);
          const wl2 = lift(lerp(pLeft, pBot, t1), yBase);
          const wl3 = lift(lerp(pLeft, pBot, t1), yTop);
          const wl4 = lift(lerp(pLeft, pBot, t0), yTop);
          this.drawQuad(wl1, wl2, wl3, wl4, winFill, winFrame, 1.4);
        }
        // Right wall windows
        const wr1 = lift(lerp(pBot, pRight, t0), yBase);
        const wr2 = lift(lerp(pBot, pRight, t1), yBase);
        const wr3 = lift(lerp(pBot, pRight, t1), yTop);
        const wr4 = lift(lerp(pBot, pRight, t0), yTop);
        this.drawQuad(wr1, wr2, wr3, wr4, f === 0 ? '#fef3c7' : winFill, winFrame, 1.4);
      }
    }

    // Ground-floor Turkish shop awning on left facade
    const awY = floorH * 0.88;
    const awA = lift(lerp(pLeft, pBot, 0.08), awY);
    const awB = lift(lerp(pLeft, pBot, 0.92), awY);
    this.drawQuad(
      awA,
      awB,
      { x: awB.x - 5, y: awB.y + 9 },
      { x: awA.x - 5, y: awA.y + 9 },
      pal.awning,
      'rgba(0,0,0,0.35)',
      1
    );
    if (shopLabel) {
      const mid = lerp(awA, awB, 0.5);
      ctx.fillStyle = '#fefce8';
      ctx.font = '800 7.5px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(shopLabel, mid.x - 2, mid.y + 6);
    }

    // Pitched Terracotta Tiled Roof (pyramid-gable hybrid aligned to isometric footprint)
    const rTop = lift(pTop, totalH);
    const rRight = lift(pRight, totalH);
    const rBot = lift(pBot, totalH);
    const rLeft = lift(pLeft, totalH);
    const ridgeA = { x: (rTop.x + rLeft.x) * 0.5, y: (rTop.y + rLeft.y) * 0.5 - roofPeakH };
    const ridgeB = { x: (rRight.x + rBot.x) * 0.5, y: (rRight.y + rBot.y) * 0.5 - roofPeakH };

    // Back roof slope (real Ottoman clay roof tile texture!)
    this.drawQuad(rTop, rRight, ridgeB, ridgeA, '#6e250e', '#431407', 1);
    // Front roof slope with textured clay tiles
    this.drawQuad(rLeft, rBot, ridgeB, ridgeA, this.mat.roofTile, '#431407', 1.2);
    // Right gable triangle
    ctx.beginPath();
    ctx.moveTo(rBot.x, rBot.y);
    ctx.lineTo(rRight.x, rRight.y);
    ctx.lineTo(ridgeB.x, ridgeB.y);
    ctx.closePath();
    ctx.fillStyle = pal.right;
    ctx.fill();
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Cute brick chimney
    const chX = (ridgeA.x + ridgeB.x) * 0.5;
    const chY = (ridgeA.y + ridgeB.y) * 0.5;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(chX - 4, chY - 9, 8, 11);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(chX - 5, chY - 10, 10, 2.5);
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
        } else if (th.id === 'kiraathane') {
          col = this.mat.walnut;
        } else {
          col = even ? th.floorA : th.floorB;
        }

        // Entrance Turkish Kilim Mat at (N-1, N-1)
        const isEntrance = gx === N - 1 && gy === N - 1;
        this.drawDiamond(p.x, p.y, this.tileW, this.tileH, col, 'rgba(38, 18, 8, 0.28)', 1);
        if (!isKitchen && th.id === 'kiraathane' && !even) {
          this.drawDiamond(p.x, p.y, this.tileW, this.tileH, 'rgba(28, 12, 4, 0.1)');
        }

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

    // Ambient Occlusion Contact Shadow along interior base of both back walls + Window Light Spills
    const topC = this.gridToScreen(0, 0);
    const leftC = this.gridToScreen(0, N);
    const rightC = this.gridToScreen(N, 0);
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.34)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(leftC.x, leftC.y);
    ctx.lineTo(topC.x, topC.y);
    ctx.lineTo(rightC.x, rightC.y);
    ctx.stroke();

    // Subtle warm sunlight/evening light spills on the parquet floor from the 3 left windows
    for (const wy of [N * 0.22, N * 0.52, N * 0.8]) {
      const sp = this.gridToScreen(0.55, wy);
      const wg = ctx.createRadialGradient(sp.x, sp.y + 8, 4, sp.x + 14, sp.y + 12, this.tileW * 0.95);
      wg.addColorStop(0, game.weather === 'sunny' ? 'rgba(254, 249, 195, 0.22)' : 'rgba(251, 191, 36, 0.14)');
      wg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(sp.x + 14, sp.y + 12, this.tileW * 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWalls(N, game) {
    const ctx = this.ctx;
    const th = game.currentTheme;
    const wallH = this.tileH * 2.45;
    const top = this.gridToScreen(0, 0);
    const leftCorner = this.gridToScreen(0, N);
    const rightCorner = this.gridToScreen(N, 0);

    // Left Back Wall (Textured Plaster + Mahogany Wood Lambri)
    const wainscotH = wallH * 0.42;
    this.drawQuad(
      top,
      leftCorner,
      { x: leftCorner.x, y: leftCorner.y - wallH },
      { x: top.x, y: top.y - wallH },
      th.id === 'kiraathane' ? this.mat.plaster : th.wallTopL,
      '#3a2013',
      2
    );
    this.drawQuad(
      top,
      leftCorner,
      { x: leftCorner.x, y: leftCorner.y - wainscotH },
      { x: top.x, y: top.y - wainscotH },
      th.id === 'kiraathane' ? this.mat.mahogany : th.wainscotL,
      '#361c10',
      1.5
    );

    // Right Back Wall (Textured Plaster + Mahogany Wood Lambri)
    this.drawQuad(
      top,
      rightCorner,
      { x: rightCorner.x, y: rightCorner.y - wallH },
      { x: top.x, y: top.y - wallH },
      th.id === 'kiraathane' ? this.mat.plaster : th.wallTopR,
      '#3a2013',
      2
    );
    this.drawQuad(
      top,
      rightCorner,
      { x: rightCorner.x, y: rightCorner.y - wainscotH },
      { x: top.x, y: top.y - wainscotH },
      th.id === 'kiraathane' ? this.mat.mahogany : th.wainscotR,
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

    // True Isometric Kıraathane Windows on Left Wall (3 evenly spaced bays)
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const winBot = wainscotH + 6;
    const winTop = wallH - 12;
    const leftBays = [
      [0.12, 0.32],
      [0.41, 0.61],
      [0.7, 0.9],
    ];
    for (const [t0, t1] of leftBays) {
      this.drawIsoWallWindow(lerp(top, leftCorner, t0), lerp(top, leftCorner, t1), winBot, winTop, game);
    }

    // Matching Isometric Window on Right Wall (far right bay, clear of Galata frame)
    this.drawIsoWallWindow(lerp(top, rightCorner, 0.68), lerp(top, rightCorner, 0.89), winBot, winTop, game);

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

  drawIsoWallWindow(pA, pB, yBot, yTop, game) {
    const ctx = this.ctx;
    const lift = (pt, dy) => ({ x: pt.x, y: pt.y - dy });
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

    const bl = lift(pA, yBot);
    const br = lift(pB, yBot);
    const tr = lift(pB, yTop);
    const tl = lift(pA, yTop);

    // Outer carved mahogany wood frame
    this.drawQuad(bl, br, tr, tl, '#3b1e0f', '#241007', 2);

    // Inner glass pane inset
    const iA = lerp(pA, pB, 0.08);
    const iB = lerp(pA, pB, 0.92);
    const gbl = lift(iA, yBot + 4);
    const gbr = lift(iB, yBot + 4);
    const gtr = lift(iB, yTop - 4);
    const gtl = lift(iA, yTop - 4);

    // Weather-reactive glass gradient
    const glassGrad = ctx.createLinearGradient(gtl.x, gtl.y, gbr.x, gbr.y);
    if (game.weather === 'sunny') {
      glassGrad.addColorStop(0, '#7dd3fc');
      glassGrad.addColorStop(0.55, '#bae6fd');
      glassGrad.addColorStop(1, '#e0f2fe');
    } else if (game.weather === 'rain') {
      glassGrad.addColorStop(0, '#334155');
      glassGrad.addColorStop(0.55, '#475569');
      glassGrad.addColorStop(1, '#64748b');
    } else {
      glassGrad.addColorStop(0, '#334155');
      glassGrad.addColorStop(0.45, '#f59e0b');
      glassGrad.addColorStop(1, '#fde047');
    }
    this.drawQuad(gbl, gbr, gtr, gtl, glassGrad);

    // Subtle glass reflection sheen stripe
    this.drawQuad(
      lerp(gbl, gbr, 0.15),
      lerp(gbl, gbr, 0.34),
      lerp(gtl, gtr, 0.48),
      lerp(gtl, gtr, 0.28),
      'rgba(255, 255, 255, 0.22)'
    );

    // Cozy drawn-back kıraathane curtains at top corners
    ctx.fillStyle = 'rgba(127, 29, 29, 0.78)';
    ctx.beginPath();
    ctx.moveTo(gtl.x, gtl.y);
    ctx.lineTo(lerp(gtl, gtr, 0.28).x, lerp(gtl, gtr, 0.28).y);
    ctx.lineTo(lerp(gtl, gbl, 0.55).x, lerp(gtl, gbl, 0.55).y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(gtr.x, gtr.y);
    ctx.lineTo(lerp(gtr, gtl, 0.28).x, lerp(gtr, gtl, 0.28).y);
    ctx.lineTo(lerp(gtr, gbr, 0.55).x, lerp(gtr, gbr, 0.55).y);
    ctx.closePath();
    ctx.fill();

    // Isometric wooden mullion crossbars
    const midBot = lerp(gbl, gbr, 0.5);
    const midTop = lerp(gtl, gtr, 0.5);
    const midL = lerp(gbl, gtl, 0.5);
    const midR = lerp(gbr, gtr, 0.5);
    ctx.strokeStyle = '#3b1e0f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midBot.x, midBot.y);
    ctx.lineTo(midTop.x, midTop.y);
    ctx.moveTo(midL.x, midL.y);
    ctx.lineTo(midR.x, midR.y);
    ctx.stroke();

    // Protruding wooden windowsill (pervaz)
    this.drawQuad(
      { x: bl.x, y: bl.y + 3 },
      { x: br.x, y: br.y + 3 },
      { x: br.x, y: br.y - 2 },
      { x: bl.x, y: bl.y - 2 },
      '#6b3f26',
      '#241007',
      1.2
    );
  }

  drawFrontAwning(N, game) {
    const ctx = this.ctx;
    const th = game.currentTheme;
    const lift = (pt, dy) => ({ x: pt.x, y: pt.y - dy });
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

    // 1. Cutaway Front-Left Storefront Wall (0, N) -> (N - 1.55, N)
    const flStart = this.gridToScreen(0, N);
    const doorLeft = this.gridToScreen(N - 1.55, N);
    const doorRight = this.gridToScreen(N - 0.15, N);
    const frontCorner = this.gridToScreen(N, N);
    const frEnd = this.gridToScreen(N, 0);

    const lowH = 14;
    const glassH = 25;
    // Left low mahogany wainscot + transparent cafe glass pane
    this.drawQuad(flStart, doorLeft, lift(doorLeft, lowH), lift(flStart, lowH), th.wainscotL, '#2a150b', 1.4);
    this.drawQuad(
      lift(flStart, lowH),
      lift(doorLeft, lowH),
      lift(doorLeft, glassH),
      lift(flStart, glassH),
      'rgba(186, 230, 253, 0.18)',
      'rgba(245, 185, 66, 0.55)',
      1.2
    );
    // Right low mahogany wainscot + transparent cafe glass pane
    this.drawQuad(frontCorner, frEnd, lift(frEnd, lowH), lift(frontCorner, lowH), th.wainscotR, '#2a150b', 1.4);
    this.drawQuad(
      lift(frontCorner, lowH),
      lift(frEnd, lowH),
      lift(frEnd, glassH),
      lift(frontCorner, glassH),
      'rgba(186, 230, 253, 0.16)',
      'rgba(245, 185, 66, 0.55)',
      1.2
    );

    // 2. Stone Entrance Step outside the door
    this.drawQuad(
      doorLeft,
      doorRight,
      { x: doorRight.x - 8, y: doorRight.y + 6 },
      { x: doorLeft.x - 8, y: doorLeft.y + 6 },
      '#d6d3d1',
      '#78716c',
      1
    );

    // 3. Authentic Double Wooden & Glass Kıraathane Door (auto-opens when a customer passes!)
    const doorH = 44;
    const customerNearDoor = game.customers.some(
      (c) => c.gx > N - 2.3 && c.gx < N + 0.8 && c.gy > N - 1.6 && c.gy < N + 1.2
    );
    const doorMid = lerp(doorLeft, doorRight, 0.5);

    // Door Frame Pillars (left & right carved mahogany posts)
    ctx.strokeStyle = '#3b1e0f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(doorLeft.x, doorLeft.y);
    ctx.lineTo(doorLeft.x, doorLeft.y - doorH);
    ctx.moveTo(doorRight.x, doorRight.y);
    ctx.lineTo(doorRight.x, doorRight.y - doorH);
    ctx.stroke();

    // Door Header Lintel Beam
    this.drawQuad(
      lift(doorLeft, doorH - 4),
      lift(doorRight, doorH - 4),
      lift(doorRight, doorH + 3),
      lift(doorLeft, doorH + 3),
      '#451a03',
      '#f59e0b',
      1.2
    );

    // Swinging Double Glass Doors
    const drawDoorLeaf = (hinge, edgeClosed, openShiftX, openShiftY) => {
      const edge = customerNearDoor
        ? { x: hinge.x + (edgeClosed.x - hinge.x) * 0.42 + openShiftX, y: hinge.y + (edgeClosed.y - hinge.y) * 0.42 + openShiftY }
        : edgeClosed;
      // Lower wooden panel
      this.drawQuad(hinge, edge, lift(edge, 15), lift(hinge, 15), '#6b3719', '#2a150b', 1.3);
      // Upper warm glass pane
      this.drawQuad(
        lift(hinge, 15),
        lift(edge, 15),
        lift(edge, doorH - 4),
        lift(hinge, doorH - 4),
        'rgba(254, 243, 199, 0.32)',
        '#3b1e0f',
        1.5
      );
      // Brass door handle
      const handlePos = lift(lerp(hinge, edge, 0.82), 20);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(handlePos.x, handlePos.y, 2, 0, Math.PI * 2);
      ctx.fill();
    };

    drawDoorLeaf(doorLeft, doorMid, 8, -9);
    drawDoorLeaf(doorRight, doorMid, 10, -7);

    // Small glowing "AÇIK" plaque clearly visible below the awning
    if (!customerNearDoor) {
      const signPt = lift(doorMid, 20);
      ctx.fillStyle = '#14532d';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(signPt.x - 12, signPt.y - 5, 24, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fefce8';
      ctx.font = '800 6.5px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText('AÇIK', signPt.x, signPt.y + 2.5);
    }

    // Two warm glowing vintage entrance lanterns on the door posts
    for (const post of [doorLeft, doorRight]) {
      const lx = post.x;
      const ly = post.y - doorH + 10;
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
      lg.addColorStop(0, 'rgba(253, 224, 71, 0.75)');
      lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(lx, ly, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Red-and-Cream Striped Turkish Cafe Awning mounted cleanly on the door lintel!
    const pA = lift(doorLeft, doorH + 2);
    const pB = lift(doorRight, doorH + 2);
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      const t0 = i / stripes;
      const t1 = (i + 1) / stripes;
      const x0 = pA.x + (pB.x - pA.x) * t0;
      const y0 = pA.y + (pB.y - pA.y) * t0;
      const x1 = pA.x + (pB.x - pA.x) * t1;
      const y1 = pA.y + (pB.y - pA.y) * t1;

      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1 - 11, y1 + 14);
      ctx.lineTo(x0 - 11, y0 + 14);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#b91c1c' : '#fef3c7';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  drawWarmCeilingLights(N, game) {
    // Hanging Brass Edison Pendant Lamps + Volumetric Warm Light Pools + Cinematic Vignette
    const ctx = this.ctx;
    const spots = [
      this.gridToScreen(N * 0.34, N * 0.48),
      this.gridToScreen(N * 0.66, N * 0.56),
      this.gridToScreen(N * 0.46, N * 0.72),
    ];
    for (const sp of spots) {
      // Soft golden pool on floor & tables
      const grad = ctx.createRadialGradient(sp.x, sp.y + 8, 4, sp.x, sp.y + 8, this.tileW * 1.55);
      grad.addColorStop(0, 'rgba(253, 211, 107, 0.19)');
      grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.07)');
      grad.addColorStop(1, 'rgba(253, 211, 107, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y + 8, this.tileW * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // Subtle brass pendant dome + warm Edison bulb suspended overhead
      const ly = sp.y - 62;
      ctx.strokeStyle = 'rgba(69, 26, 3, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sp.x, ly - 24);
      ctx.lineTo(sp.x, ly);
      ctx.stroke();

      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(sp.x, ly + 2, 7.5, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sp.x, ly + 3.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle cinematic vignette around viewport edges for rich atmospheric depth
    const vig = ctx.createRadialGradient(
      this.w * 0.5,
      this.h * 0.5,
      Math.min(this.w, this.h) * 0.36,
      this.w * 0.5,
      this.h * 0.5,
      Math.max(this.w, this.h) * 0.75
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, game.weather === 'sunny' ? 'rgba(15, 23, 42, 0.14)' : 'rgba(10, 8, 16, 0.32)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.w, this.h);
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
    this.drawTree(this.gridToScreen(N + 1.15, N + 0.45), 0.88);

    // Realistic Animated Pedestrians on BOTH Sidewalks (front & right)
    for (const w of game.streetWalkers) {
      let p;
      if (w.side === 'right') {
        const gy = -0.8 + w.pos * (N + 1.8);
        p = this.gridToScreen(N + 0.68, gy);
      } else {
        const gx = -1.6 + w.pos * (N + 2.8);
        p = this.gridToScreen(gx, N + 0.72);
      }
      this.drawRealisticHuman(p.x, p.y + 4, {
        coat: w.coat || '#334155',
        pants: w.pants || '#1e293b',
        skin: w.skin || '#f1c29b',
        hair: w.hair || '#1c1917',
        mustache: !!w.mustache,
        phase: w.phase,
        walking: true,
        scale: 0.88,
      });
    }

    // Realistic Istanbul Taxis, Dolmuş & Sedans aligned with the Endless Avenue (enter/exit off-screen)
    const orderedCars = [...game.streetCars].sort((a, b) => (b.dir > 0 ? 1 : 0) - (a.dir > 0 ? 1 : 0));
    for (const car of orderedCars) {
      const gx = -10.0 + car.pos * (N + 22.0);
      const laneGy = car.dir > 0 ? N + 2.12 : N + 3.28;
      const p = this.gridToScreen(gx, laneGy);
      this.drawIsoCar(p.x, p.y, car, game);
    }

    // Foreground Far-Sidewalk Trees & Opposite-Side Neighborhood Houses (drawn AFTER cars for true 2.5D depth!)
    const isNight = game.weather !== 'sunny';
    this.drawTree(this.gridToScreen(-2.2, N + 4.65), 0.92);
    this.drawTree(this.gridToScreen(2.2, N + 4.65), 0.92);
    this.drawTree(this.gridToScreen(N + 4.65, 5.8), 0.92);

    this.drawIsoHouse(-3.8, N + 5.4, 2.4, 2.2, 2, {
      left: '#c87d55', right: '#e09a72', roof: '#9a3412', awning: '#0f766e',
    }, 'SİMİTÇİ', isNight);
    this.drawIsoHouse(-0.2, N + 5.4, 2.4, 2.2, 2, {
      left: '#8da1b9', right: '#abc0d6', roof: '#7c2d12', awning: '#9f1239',
    }, 'BÖREKÇİ', isNight);
    this.drawIsoHouse(N + 5.4, 5.8, 2.3, 2.3, 2, {
      left: '#d4b88c', right: '#ead4b0', roof: '#b45309', awning: '#15803d',
    }, 'TATLICI', isNight);
  }

  drawIsoCar(x, y, car, game) {
    const ctx = this.ctx;
    const roadAngle = Math.atan2(this.tileH, this.tileW);
    const scale = this.tileW / 72;
    const isDolmus = car.type === 'dolmus';
    const isTaxi = car.type === 'taxi';
    const len = (isDolmus ? 74 : 64) * scale;
    const hgt = (isDolmus ? 26 : 21) * scale;

    ctx.save();
    ctx.translate(x, y + 6 * scale);
    ctx.rotate(roadAngle);
    if (car.dir < 0) ctx.scale(-1, 1);

    // Realistic headlight beam cone on asphalt during evening / rain
    if (game && game.weather !== 'sunny') {
      const beam = ctx.createLinearGradient(len * 0.45, 0, len * 1.35, 0);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(len * 0.46, -5 * scale);
      ctx.lineTo(len * 1.35, -16 * scale);
      ctx.lineTo(len * 1.35, 14 * scale);
      ctx.lineTo(len * 0.46, 5 * scale);
      ctx.closePath();
      ctx.fill();
    }

    // Ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, 5 * scale, len * 0.56, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower body chassis with metallic gradient
    const bodyGrad = ctx.createLinearGradient(0, -hgt, 0, 4 * scale);
    if (isTaxi) {
      bodyGrad.addColorStop(0, '#fde047');
      bodyGrad.addColorStop(0.55, '#eab308');
      bodyGrad.addColorStop(1, '#a16207');
    } else if (isDolmus) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.6, '#e2e8f0');
      bodyGrad.addColorStop(1, '#94a3b8');
    } else {
      bodyGrad.addColorStop(0, '#dc2626');
      bodyGrad.addColorStop(0.55, '#991b1b');
      bodyGrad.addColorStop(1, '#450a0a');
    }

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-len * 0.5, -hgt * 0.58, len, hgt * 0.68, [6 * scale, 9 * scale, 4 * scale, 4 * scale]);
    ctx.fill();
    ctx.stroke();

    // Sloped Cabin / Glass Greenhouse
    ctx.fillStyle = isDolmus ? '#f8fafc' : isTaxi ? '#facc15' : '#b91c1c';
    ctx.beginPath();
    if (isDolmus) {
      ctx.roundRect(-len * 0.46, -hgt * 1.08, len * 0.86, hgt * 0.58, [6 * scale, 8 * scale, 2, 2]);
    } else {
      ctx.moveTo(-len * 0.34, -hgt * 0.54);
      ctx.lineTo(-len * 0.2, -hgt * 1.05);
      ctx.lineTo(len * 0.16, -hgt * 1.05);
      ctx.lineTo(len * 0.32, -hgt * 0.54);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Tinted Realistic Windows + Sky Reflection Sheen
    const winGrad = ctx.createLinearGradient(0, -hgt * 1.02, 0, -hgt * 0.56);
    winGrad.addColorStop(0, '#38bdf8');
    winGrad.addColorStop(0.4, '#1e293b');
    winGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = winGrad;
    if (isDolmus) {
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-len * 0.4 + i * len * 0.2, -hgt * 0.98, len * 0.16, hgt * 0.36);
      }
      // Classic Istanbul Dolmuş blue stripe
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-len * 0.48, -hgt * 0.38, len * 0.96, 3.2 * scale);
    } else {
      ctx.beginPath();
      ctx.moveTo(-len * 0.27, -hgt * 0.58);
      ctx.lineTo(-len * 0.17, -hgt * 0.96);
      ctx.lineTo(len * 0.13, -hgt * 0.96);
      ctx.lineTo(len * 0.26, -hgt * 0.58);
      ctx.closePath();
      ctx.fill();
      // Window B-pillar
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-len * 0.02, -hgt * 0.96);
      ctx.lineTo(-len * 0.02, -hgt * 0.58);
      ctx.stroke();
    }

    // Classic Black-and-White Checkered Istanbul Taxi Stripe + Glowing TAKSİ Roof Sign
    if (isTaxi) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = c % 2 === 0 ? '#111827' : '#ffffff';
        ctx.fillRect(-len * 0.36 + c * (len * 0.09), -hgt * 0.34, len * 0.09, 3 * scale);
      }
      // Glowing roof taxi lamp (keep text un-mirrored in both directions)
      ctx.save();
      if (car.dir < 0) ctx.scale(-1, 1);
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(-10 * scale, -hgt * 1.32, 20 * scale, 6.5 * scale, 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.font = `900 ${Math.max(5.5, 6 * scale)}px Segoe UI`;
      ctx.textAlign = 'center';
      ctx.fillText('TAKSİ', 0, -hgt * 1.32 + 5 * scale);
      ctx.restore();
    }

    // Front Headlight & Rear Red Brake Taillight
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(len * 0.44, -hgt * 0.4, 4 * scale, 4.5 * scale);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-len * 0.5, -hgt * 0.4, 3.5 * scale, 4.5 * scale);

    // Rubber Tires + Silver Alloy Rims
    const wheelXs = [-len * 0.3, len * 0.3];
    for (const wx of wheelXs) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, 2 * scale, 6.2 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(wx, 2 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(wx, 2 * scale, 1.1 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawRealisticHuman(x, y, opts) {
    const ctx = this.ctx;
    const s = opts.scale || 1;
    const stride = opts.walking ? Math.sin(opts.phase || 0) : 0;
    const bob = opts.walking ? Math.abs(Math.sin(opts.phase || 0)) * 2.4 * s : 0;
    const seated = !!opts.seated;
    const baseY = y - bob;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * s, 9.5 * s, 4.2 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated legs & shoes
    if (!seated) {
      const legOffset = stride * 4.5 * s;
      // Left leg
      ctx.strokeStyle = opts.pants || '#1e293b';
      ctx.lineWidth = 3.6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 3 * s, baseY - 11 * s);
      ctx.lineTo(x - 3 * s + legOffset, baseY - 1.5 * s);
      ctx.stroke();
      // Right leg
      ctx.beginPath();
      ctx.moveTo(x + 3 * s, baseY - 11 * s);
      ctx.lineTo(x + 3 * s - legOffset, baseY - 1.5 * s);
      ctx.stroke();
      // Shoes
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(x - 3 * s + legOffset, baseY - 0.5 * s, 2.8 * s, 1.6 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 3 * s - legOffset, baseY - 0.5 * s, 2.8 * s, 1.6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Torso / Tailored Jacket
    const torsoY = seated ? baseY - 21 * s : baseY - 25 * s;
    ctx.fillStyle = opts.coat || '#334155';
    ctx.beginPath();
    ctx.roundRect(x - 7.5 * s, torsoY, 15 * s, 15.5 * s, 5 * s);
    ctx.fill();

    // Shirt collar / V-neck detail
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(x - 2.6 * s, torsoY);
    ctx.lineTo(x + 2.6 * s, torsoY);
    ctx.lineTo(x, torsoY + 5 * s);
    ctx.closePath();
    ctx.fill();

    // Apron for staff
    if (opts.apronColor) {
      ctx.fillStyle = opts.apronColor;
      ctx.fillRect(x - 6 * s, torsoY + 6.5 * s, 12 * s, 9 * s);
    }

    // Swinging Arms & Hands
    const armSwing = stride * 3.5 * s;
    ctx.strokeStyle = opts.coat || '#334155';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x - 7.5 * s, torsoY + 2.5 * s);
    ctx.lineTo(x - 9.5 * s - armSwing, torsoY + 11.5 * s);
    ctx.moveTo(x + 7.5 * s, torsoY + 2.5 * s);
    ctx.lineTo(x + 9.5 * s + armSwing, torsoY + 11.5 * s);
    ctx.stroke();

    // Hands
    ctx.fillStyle = opts.skin || '#f1c29b';
    ctx.beginPath();
    ctx.arc(x - 9.5 * s - armSwing, torsoY + 12 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.arc(x + 9.5 * s + armSwing, torsoY + 12 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();

    // Carrying tea/food tray
    if (opts.carrying) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 5 * s, torsoY + 7 * s, 10 * s, 2.2 * s);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + 8.5 * s, torsoY + 3.5 * s, 3 * s, 3.5 * s);
    }

    // Neck + Head
    const headY = torsoY - 6.2 * s;
    ctx.fillStyle = opts.skin || '#f1c29b';
    ctx.fillRect(x - 2 * s, torsoY - 2 * s, 4 * s, 3 * s);
    ctx.beginPath();
    ctx.arc(x, headY, 6.4 * s, 0, Math.PI * 2);
    ctx.fill();

    // Realistic Hair Cap
    ctx.fillStyle = opts.hair || '#1c1917';
    ctx.beginPath();
    ctx.arc(x, headY - 1.5 * s, 6.5 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    // Eyes & optional Turkish Mustache
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(x - 2.4 * s, headY - 0.5 * s, 1.3 * s, 1.4 * s);
    ctx.fillRect(x + 1.2 * s, headY - 0.5 * s, 1.3 * s, 1.4 * s);
    if (opts.mustache) {
      ctx.fillStyle = opts.hair || '#292524';
      ctx.fillRect(x - 2.6 * s, headY + 2.2 * s, 5.2 * s, 1.4 * s);
    }
  }

  drawObject(obj, game) {
    const ctx = this.ctx;
    const p = this.gridToScreen(obj.gx, obj.gy);
    const w = this.tileW * 0.84;
    const h = this.tileH * 0.84;
    const cy = p.y + (this.tileH - h) * 0.5;
    const item = getShopItemById(obj.itemId);

    if (obj.type === 'stove') {
      // High-detail Commercial Stainless Stove with 4 burners & copper pan
      this.drawIsoBox(p.x, cy, w, h, 24, '#e2e8f0', '#64748b', '#475569');
      // Stainless specular highlight
      this.drawDiamond(p.x, cy - 23.5, w * 0.88, h * 0.88, 'rgba(255,255,255,0.22)');
      const burners = [
        { dx: -w * 0.16, dy: -24 + h * 0.38 },
        { dx: w * 0.16, dy: -24 + h * 0.38 },
        { dx: -w * 0.12, dy: -24 + h * 0.62 },
        { dx: w * 0.14, dy: -24 + h * 0.62 },
      ];
      for (const b of burners) {
        ctx.fillStyle = obj.cooking ? '#f97316' : '#1e293b';
        ctx.beginPath();
        ctx.ellipse(p.x + b.dx, cy + b.dy, w * 0.1, h * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (obj.cooking) {
        // Copper frying pan on stove
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(p.x - w * 0.12, cy - 24 + h * 0.52, w * 0.15, h * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawStationOverlay(obj, p.x, cy - 28, game);
    } else if (obj.type === 'espresso') {
      // Gleaming Brass Turkish Çay Ocağı & Semaver
      this.drawIsoBox(p.x, cy, w * 0.92, h * 0.92, 26, '#d97706', '#78350f', '#92400e');
      // Polished copper-brass samovar boiler
      const samGrad = ctx.createLinearGradient(p.x - 12, cy - 42, p.x + 12, cy - 14);
      samGrad.addColorStop(0, '#fef08a');
      samGrad.addColorStop(0.5, '#f59e0b');
      samGrad.addColorStop(1, '#92400e');
      ctx.fillStyle = samGrad;
      ctx.beginPath();
      ctx.roundRect(p.x - 11, cy - 40, 22, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Twin demlik teapots on top
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(p.x - 4, cy - 42, 5.2, 0, Math.PI * 2);
      ctx.arc(p.x + 5, cy - 41, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Brass faucet tap
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, cy - 23);
      ctx.lineTo(p.x, cy - 18);
      ctx.stroke();
      this.drawStationOverlay(obj, p.x, cy - 40, game);
    } else if (obj.type === 'counter') {
      // Polished Marble & Brass Glass Showcase Counter
      this.drawIsoBox(p.x, cy, w, h, 21, '#f8f1e5', '#9a5b32', '#7c4522');
      // Transparent glass vitrin dome
      this.drawIsoBox(
        p.x,
        cy - 21,
        w * 0.88,
        h * 0.88,
        11,
        'rgba(224, 242, 254, 0.25)',
        'rgba(186, 230, 253, 0.18)',
        'rgba(186, 230, 253, 0.22)',
        'rgba(245, 185, 66, 0.55)'
      );
      if (obj.dishId && obj.portions > 0) {
        const rec = getRecipeById(obj.dishId);
        ctx.font = `${Math.round(this.tileW * 0.34)}px Segoe UI`;
        ctx.textAlign = 'center';
        ctx.fillText(rec ? rec.icon : '🍽️', p.x, cy - 7);
        // Portion badge
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.roundRect(p.x + 10, cy - 28, 24, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '800 10px Segoe UI';
        ctx.fillText(`x${obj.portions}`, p.x + 22, cy - 16);
      }
    } else if (obj.type === 'register') {
      // 2.5D Ahşap Kasa Tezgâhı + Yazar Kasa
      this.drawIsoBox(p.x, cy, w, h, 21, '#e7d5bc', '#8c522b', '#6b3b1d');
      // Kasa gövdesi (koyu metalik + pirinç detay)
      this.drawIsoBox(p.x, cy - 21, w * 0.62, h * 0.62, 12, '#334155', '#1e293b', '#0f172a', '#f59e0b');
      // Dijital yeşil fiyat ekranı
      ctx.fillStyle = '#052e16';
      ctx.beginPath();
      ctx.roundRect(p.x - 13, cy - 41, 26, 11, 3);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#4ade80';
      ctx.font = '800 8px monospace';
      ctx.textAlign = 'center';
      const pending = Math.floor(obj.pendingCoins || 0);
      ctx.fillText(pending > 0 ? `${pending}₺` : 'KASA', p.x, cy - 33);
      // Beyaz fiş rulosu
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(p.x + 7, cy - 46, 5, 8);
      // Biriken nakit rozeti (zıplayan altın kapsül)
      if (pending > 0) {
        const bob = Math.sin(game.time * 5) * 3;
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.roundRect(p.x - 24, cy - 64 + bob, 48, 17, 8);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 10px Segoe UI';
        ctx.fillText(`🪙+${pending}`, p.x, cy - 52 + bob);
      }
    } else if (obj.type === 'game_table') {
      // REALISTIC 4-LEGGED, 4-CHAIR GREEN-FELT TURKISH OKEY TABLE!
      const tw = w * 0.92;
      const th = h * 0.92;
      // 2 back chairs + 2 back players seated on them
      this.drawMiniChair(p.x - tw * 0.34, cy + 4, 'back');
      this.drawMiniChair(p.x + tw * 0.34, cy + 4, 'back');
      this.drawRealisticHuman(p.x - tw * 0.32, cy + 6, {
        coat: '#1e3a5f', skin: '#f1c29b', hair: '#1c1917', mustache: true, seated: true, scale: 0.72,
      });
      this.drawRealisticHuman(p.x + tw * 0.32, cy + 6, {
        coat: '#7c2d12', skin: '#e8b48a', hair: '#78716c', mustache: true, seated: true, scale: 0.72,
      });

      // Floor shadow + 4 tapered mahogany table legs
      this.drawTableLegs(p.x, cy, tw, th, 14, '#3d1c07');

      // Thin beveled mahogany tabletop rim + textured woven billiard green felt
      this.drawIsoBox(p.x, cy - 12, tw, th, 5, '#5c2d0c', '#3d1c07', '#4d2309');
      this.drawDiamond(p.x, cy - 16, tw * 0.8, th * 0.8, this.mat.greenFelt, '#14532d', 1.2);

      // 4 Miniature Wooden Okey Racks + Ivory Tiles + 4 Ince Belli Tea Glasses
      ctx.fillStyle = '#d97706';
      ctx.fillRect(p.x - 11, cy - 6, 22, 2.5);
      ctx.fillRect(p.x - 11, cy + 4, 22, 2.5);
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(p.x - 8, cy - 8, 3.5, 3.5);
      ctx.fillRect(p.x - 2, cy - 8, 3.5, 3.5);
      ctx.fillRect(p.x + 4, cy - 8, 3.5, 3.5);
      ctx.fillStyle = '#dc2626';
      for (const [tx, ty] of [[-14, -1], [14, -1], [-10, 6], [10, 6]]) {
        ctx.beginPath();
        ctx.arc(p.x + tx, cy + ty, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2 front chairs + 2 front players seated cleanly on them
      this.drawMiniChair(p.x - tw * 0.32, cy + th * 0.86, 'front');
      this.drawMiniChair(p.x + tw * 0.32, cy + th * 0.86, 'front');
      this.drawRealisticHuman(p.x - tw * 0.3, cy + th * 0.82, {
        coat: '#14532d', skin: '#f3cfa8', hair: '#3b2416', seated: true, scale: 0.72,
      });
      this.drawRealisticHuman(p.x + tw * 0.3, cy + th * 0.82, {
        coat: '#4c1d95', skin: '#f1c29b', hair: '#1c1917', mustache: true, seated: true, scale: 0.72,
      });

      if (obj.dirty) {
        ctx.font = '18px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🧹', p.x, cy - 18);
      } else {
        const hovered = game.hoverTile && game.hoverTile.gx === obj.gx && game.hoverTile.gy === obj.gy;
        ctx.fillStyle = hovered ? '#16a34a' : 'rgba(20, 83, 45, 0.9)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(p.x - 28, cy - 36, 56, 15, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fefce8';
        ctx.font = '800 8.5px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🎲 4\'LÜ OKEY', p.x, cy - 25.5);
      }
    } else if (obj.type === 'table') {
      // REALISTIC 4-LEGGED CAFE TABLE WITH 4 CUSHIONED CHAIRS!
      const lux = obj.itemId === 'table_lux';
      const tw = w * 0.82;
      const th = h * 0.82;

      // 2 back chairs
      this.drawMiniChair(p.x - tw * 0.34, cy + 5, 'back');
      this.drawMiniChair(p.x + tw * 0.34, cy + 5, 'back');

      // Floor shadow + 4 realistic wooden/brass table legs
      this.drawTableLegs(p.x, cy, tw, th, 13, lux ? '#64748b' : '#451a03');

      // Thin beveled tabletop slab (real table silhouette, not a solid cube!)
      this.drawIsoBox(
        p.x,
        cy - 12,
        tw,
        th,
        4.5,
        lux ? '#f8fafc' : '#b86b35',
        lux ? '#94a3b8' : '#7c4018',
        lux ? '#cbd5e1' : '#5c2d0c'
      );
      // Wood-grain / marble tabletop highlight sheen
      this.drawDiamond(p.x, cy - 16, tw * 0.72, th * 0.72, 'rgba(255,255,255,0.14)');

      // Porcelain saucers + ince belli Turkish tea glasses on top
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(p.x - 7, cy - 2, 4.2, 2.3, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + 7, cy + 2, 4.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(p.x - 7, cy - 3.5, 1.9, 0, Math.PI * 2);
      ctx.arc(p.x + 7, cy + 0.5, 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 2 front chairs (completing 4 chairs per table!)
      this.drawMiniChair(p.x - tw * 0.34, cy + th * 0.88, 'front');
      this.drawMiniChair(p.x + tw * 0.34, cy + th * 0.88, 'front');

      if (obj.dirty) {
        ctx.font = '18px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🧹', p.x, cy - 12);
      } else if (obj.occupiedBy) {
        ctx.font = '14px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🫖', p.x, cy - 7);
      }
    } else if (obj.itemId === 'decor_plant') {
      // Rich Botanical Monstera in Terracotta Pot
      this.drawIsoBox(p.x, cy, w * 0.52, h * 0.52, 14, '#c2410c', '#9a3412', '#7c2d12');
      const leaves = [
        { dx: -9, dy: -22, rx: 8, ry: 5, rot: -0.4, col: '#15803d' },
        { dx: 9, dy: -22, rx: 8, ry: 5, rot: 0.4, col: '#166534' },
        { dx: 0, dy: -28, rx: 9, ry: 6, rot: 0, col: '#22c55e' },
        { dx: -5, dy: -16, rx: 7, ry: 4.5, rot: -0.2, col: '#16a34a' },
        { dx: 6, dy: -16, rx: 7, ry: 4.5, rot: 0.25, col: '#15803d' },
      ];
      for (const lf of leaves) {
        ctx.fillStyle = lf.col;
        ctx.beginPath();
        ctx.ellipse(p.x + lf.dx, cy + lf.dy, lf.rx, lf.ry, lf.rot, 0, Math.PI * 2);
        ctx.fill();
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

  drawTableLegs(cx, cy, w, h, legH, legCol) {
    const ctx = this.ctx;
    // Soft shadow under table
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + h * 0.54, w * 0.44, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 tapered wooden/metal table legs
    const legs = [
      { x: cx, y: cy + h * 0.12 },
      { x: cx - w * 0.38, y: cy + h * 0.5 },
      { x: cx + w * 0.38, y: cy + h * 0.5 },
      { x: cx, y: cy + h * 0.86 },
    ];
    ctx.strokeStyle = legCol;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const lg of legs) {
      ctx.moveTo(lg.x, lg.y);
      ctx.lineTo(lg.x, lg.y - legH);
    }
    ctx.stroke();
  }

  drawMiniChair(x, y, side = 'back') {
    const ctx = this.ctx;
    // Chair legs
    ctx.strokeStyle = '#3b1d0a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y + 3);
    ctx.lineTo(x - 4.5, y - 5);
    ctx.moveTo(x + 4.5, y + 3);
    ctx.lineTo(x + 4.5, y - 5);
    ctx.stroke();

    // Wooden seat + burgundy cushion pad
    ctx.fillStyle = '#6b3719';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 7, 12, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(x - 4.5, y - 6.5, 9, 3);

    // Slatted wooden backrest (drawn higher on back chairs, subtle low rim on front chairs)
    if (side === 'back') {
      ctx.fillStyle = '#5c2d0c';
      ctx.fillRect(x - 5.5, y - 15, 1.8, 9);
      ctx.fillRect(x + 3.7, y - 15, 1.8, 9);
      ctx.fillStyle = '#7c4018';
      ctx.fillRect(x - 5.5, y - 15, 11, 3.2);
      ctx.fillRect(x - 5, y - 11, 10, 2);
    }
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
    const walking = c.state !== 'eating';
    const x = p.x;
    const y = p.y + this.tileH * 0.52;

    this.drawRealisticHuman(x, y, {
      coat: c.color || '#334155',
      pants: c.pants || '#1e293b',
      skin: c.skin || '#f3cfb0',
      hair: c.hair || '#291d18',
      mustache: !!c.mustache,
      phase: c.anim * 8,
      walking,
      seated: c.state === 'eating',
      carrying: !!c.carrying && c.state === 'to_table',
      scale: 0.96,
    });

    if (c.hat) {
      ctx.font = '13px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(c.hat, x, y - 42);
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
      ctx.roundRect(x - 14, y - 58, 28, 20, 7);
      ctx.fill();
      ctx.font = '12px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(c.wantedIcon, x, y - 44);
    }
  }

  drawStaff(s) {
    const ctx = this.ctx;
    const p = this.gridToScreen(s.gx, s.gy);
    const x = p.x;
    const y = p.y + this.tileH * 0.52;

    this.drawRealisticHuman(x, y, {
      coat: s.role === 'waiter' ? '#1e293b' : '#f8fafc',
      pants: '#0f172a',
      skin: '#fed7aa',
      hair: '#1c1917',
      apronColor: s.role === 'waiter' ? '#991b1b' : '#b45309',
      phase: s.anim * 9,
      walking: true,
      scale: 0.98,
    });

    ctx.font = '14px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(s.icon, x, y - 42);
  }

  drawCat(cat, game) {
    const ctx = this.ctx;
    const p = this.gridToScreen(cat.gx, cat.gy);
    const walking = cat.wait <= 0;
    const stride = walking ? Math.sin(cat.anim * 11) : 0;
    const bob = walking ? Math.abs(stride) * 1.8 : 0;
    const x = p.x;
    const y = p.y + this.tileH * 0.5 - bob;
    const dir = cat.facing || 1;

    ctx.save();
    ctx.translate(x, y);
    // Soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 3 + bob, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (dir < 0) ctx.scale(-1, 1);

    // Gracefully curved striped tabby tail
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.bezierCurveTo(-15, -8, -16, -16 + Math.sin(game.time * 5) * 2.5, -10, -18);
    ctx.stroke();

    // 4 Animated Paws (ginger legs + white socks!)
    const pawSwing = stride * 3.2;
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    // Back legs
    ctx.moveTo(-5, -3);
    ctx.lineTo(-6 - pawSwing, 2);
    ctx.moveTo(-2, -3);
    ctx.lineTo(-2 + pawSwing, 2);
    // Front legs
    ctx.moveTo(4, -3);
    ctx.lineTo(4 + pawSwing, 2);
    ctx.moveTo(7, -3);
    ctx.lineTo(8 - pawSwing, 2);
    ctx.stroke();
    // Cute white paw tips
    ctx.fillStyle = '#fff7ed';
    for (const px of [-6 - pawSwing, -2 + pawSwing, 4 + pawSwing, 8 - pawSwing]) {
      ctx.beginPath();
      ctx.arc(px, 2.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tabby Body + Cream Belly Patch
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, -6, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffedd5';
    ctx.beginPath();
    ctx.ellipse(2, -3.5, 6, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark orange Tekir tabby stripes on back
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -11);
    ctx.lineTo(-4, -6.5);
    ctx.moveTo(0, -11.5);
    ctx.lineTo(0, -6.5);
    ctx.moveTo(4, -11);
    ctx.lineTo(4, -6.5);
    ctx.stroke();

    // Proportional Head + Pointy Ears with Pink Inner Ears
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(9, -11, 5.4, 0, Math.PI * 2);
    ctx.fill();
    // Outer ears
    ctx.beginPath();
    ctx.moveTo(5.5, -14.5);
    ctx.lineTo(6.5, -20);
    ctx.lineTo(9.2, -16);
    ctx.moveTo(9.5, -16);
    ctx.lineTo(12.2, -20);
    ctx.lineTo(13, -14);
    ctx.fill();
    // Pink inner ears
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(6.5, -15.5);
    ctx.lineTo(7, -18.5);
    ctx.lineTo(8.5, -16);
    ctx.moveTo(10.3, -16);
    ctx.lineTo(11.8, -18.5);
    ctx.lineTo(12.3, -15);
    ctx.fill();

    // Bright Green Cat Eyes + Tiny Pink Nose + Delicate White Whiskers
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(8, -12.3, 1.8, 1.8);
    ctx.fillRect(11.2, -12.3, 1.8, 1.8);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(10.1, -10.2, 1.4, 1.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(12.5, -10);
    ctx.lineTo(16, -10.8);
    ctx.moveTo(12.5, -9.2);
    ctx.lineTo(16, -8.8);
    ctx.stroke();

    ctx.restore();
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
