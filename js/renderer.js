import { getRecipeById, getShopItemById } from './data.js';

export class CafeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tileW = 76;
    this.tileH = 38;
    this.originX = 0;
    this.originY = 0;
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
    const fitW = (this.w * 0.88) / gridSize;
    const fitH = (this.h * 0.72) / (gridSize * 0.5);
    this.tileW = Math.max(46, Math.min(82, Math.min(fitW, fitH)));
    this.tileH = this.tileW * 0.5;
    this.originX = this.w * 0.5;
    this.originY = Math.max(110, this.h * 0.52 - (gridSize * this.tileH) * 0.48);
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

  drawIsoBox(cx, cy, w, h, height, topCol, leftCol, rightCol) {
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
    this.drawDiamond(cx, cy - height, w, h, topCol, 'rgba(0,0,0,0.12)', 1);
  }

  render(game) {
    const ctx = this.ctx;
    const N = game.state.gridSize;
    this.updateCamera(N);

    ctx.clearRect(0, 0, this.w, this.h);

    // Subtle party glow backdrop
    if (game.partyTimer > 0) {
      const grad = ctx.createRadialGradient(this.w * 0.5, this.h * 0.4, 40, this.w * 0.5, this.h * 0.5, this.w * 0.6);
      grad.addColorStop(0, 'rgba(236, 72, 153, 0.22)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    this.drawWalls(N, game);

    // Floor tiles
    for (let gy = 0; gy < N; gy++) {
      for (let gx = 0; gx < N; gx++) {
        const p = this.gridToScreen(gx, gy);
        const isKitchen = gy < 2;
        const even = (gx + gy) % 2 === 0;
        let col;
        if (isKitchen) {
          col = even ? '#e7ded2' : '#d6c8b6';
        } else {
          col = even ? '#c79a6b' : '#b88959';
        }
        // Entrance mat at (N-1, N-1)
        if (gx === N - 1 && gy === N - 1) {
          col = '#7c2d12';
        }
        this.drawDiamond(p.x, p.y, this.tileW, this.tileH, col, 'rgba(60, 32, 18, 0.2)', 1);
        if (gx === N - 1 && gy === N - 1) {
          ctx.fillStyle = '#fef3c7';
          ctx.font = `700 ${Math.round(this.tileW * 0.14)}px Segoe UI`;
          ctx.textAlign = 'center';
          ctx.fillText('GİRİŞ', p.x, p.y + this.tileH * 0.58);
        }
      }
    }

    // Placement highlight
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

    // Depth-sorted entities (furniture + customers + staff)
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
    drawList.sort((a, b) => a.depth - b.depth);

    for (const entry of drawList) {
      if (entry.kind === 'obj') this.drawObject(entry.data, game);
      else if (entry.kind === 'customer') this.drawCustomer(entry.data);
      else this.drawStaff(entry.data);
    }

    // Particles (steam & confetti)
    for (const pt of game.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts (+₺, +XP, etc.)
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

  drawWalls(N, game) {
    const ctx = this.ctx;
    const wallH = this.tileH * 2.15;
    const top = this.gridToScreen(0, 0);
    const leftCorner = this.gridToScreen(0, N);
    const rightCorner = this.gridToScreen(N, 0);

    // Left back wall
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(leftCorner.x, leftCorner.y);
    ctx.lineTo(leftCorner.x, leftCorner.y - wallH);
    ctx.lineTo(top.x, top.y - wallH);
    ctx.closePath();
    ctx.fillStyle = '#5c3a27';
    ctx.fill();
    ctx.strokeStyle = '#3b2215';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Right back wall
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(rightCorner.x, rightCorner.y);
    ctx.lineTo(rightCorner.x, rightCorner.y - wallH);
    ctx.lineTo(top.x, top.y - wallH);
    ctx.closePath();
    ctx.fillStyle = '#6e4730';
    ctx.fill();
    ctx.strokeStyle = '#3b2215';
    ctx.stroke();

    // Neon OzCafe sign high on the right back wall (clear of kitchen station labels)
    const signPos = this.gridToScreen(Math.floor(N * 0.68), 0);
    ctx.save();
    ctx.fillStyle = '#23140e';
    ctx.strokeStyle = game.partyTimer > 0 ? '#ec4899' : '#f5b942';
    ctx.lineWidth = 2.5;
    const sw = 108, sh = 30;
    ctx.beginPath();
    ctx.roundRect(signPos.x - sw * 0.5, signPos.y - wallH * 0.92, sw, sh, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 13px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText('☕ OzCafe', signPos.x, signPos.y - wallH * 0.92 + 20);
    ctx.restore();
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
      // Burners
      ctx.fillStyle = obj.cooking ? '#f97316' : '#1e293b';
      ctx.beginPath();
      ctx.ellipse(p.x, cy + h * 0.5 - 24, w * 0.22, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      this.drawStationOverlay(obj, p.x, cy - 26, game);
    } else if (obj.type === 'espresso') {
      this.drawIsoBox(p.x, cy, w * 0.9, h * 0.9, 28, '#92400e', '#451a03', '#78350f');
      ctx.fillStyle = '#fde68a';
      ctx.font = `${Math.round(this.tileW * 0.28)}px Segoe UI`;
      ctx.textAlign = 'center';
      ctx.fillText('☕', p.x, cy - 10);
      this.drawStationOverlay(obj, p.x, cy - 28, game);
    } else if (obj.type === 'counter') {
      this.drawIsoBox(p.x, cy, w, h, 20, '#fef3c7', '#b45309', '#92400e');
      if (obj.dishId && obj.portions > 0) {
        const rec = getRecipeById(obj.dishId);
        ctx.font = `${Math.round(this.tileW * 0.34)}px Segoe UI`;
        ctx.textAlign = 'center';
        ctx.fillText(rec ? rec.icon : '🍽️', p.x, cy - 4);
        // Portion badge
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.roundRect(p.x + 10, cy - 22, 24, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '800 10px Segoe UI';
        ctx.fillText(`x${obj.portions}`, p.x + 22, cy - 10);
      }
    } else if (obj.type === 'table') {
      const lux = obj.itemId === 'table_lux';
      this.drawIsoBox(
        p.x,
        cy,
        w * 0.76,
        h * 0.76,
        16,
        lux ? '#f8fafc' : '#d97706',
        lux ? '#94a3b8' : '#92400e',
        lux ? '#cbd5e1' : '#78350f'
      );
      if (obj.dirty) {
        ctx.font = '18px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🧹', p.x, cy - 10);
      } else if (obj.occupiedBy) {
        ctx.font = '16px Segoe UI';
        ctx.textAlign = 'center';
        ctx.fillText('🍽️', p.x, cy - 4);
      }
    } else {
      // Decor
      this.drawIsoBox(p.x, cy, w * 0.65, h * 0.65, 12, '#78350f', '#451a03', '#5c2d0c');
      ctx.font = `${Math.round(this.tileW * 0.38)}px Segoe UI`;
      ctx.textAlign = 'center';
      ctx.fillText(item ? item.icon : '🪴', p.x, cy - 6);
    }
  }

  drawStationOverlay(obj, x, y, game) {
    const ctx = this.ctx;
    if (!obj.cooking) {
      // Subtle "+" prompt for empty stove/espresso
      ctx.fillStyle = 'rgba(255, 250, 243, 0.75)';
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
      // Progress bar + icon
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
    const bob = c.state === 'walking' ? Math.abs(Math.sin(c.anim * 8)) * 4 : 0;
    const x = p.x;
    const y = p.y + this.tileH * 0.45 - bob;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + this.tileH * 0.55, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 22, 18, 22, 7);
    ctx.fill();

    // Head
    ctx.fillStyle = '#fde6c4';
    ctx.beginPath();
    ctx.arc(x, y - 29, 9, 0, Math.PI * 2);
    ctx.fill();

    // VIP Hat / Badge
    if (c.hat) {
      ctx.font = '13px Segoe UI';
      ctx.textAlign = 'center';
      ctx.fillText(c.hat, x, y - 39);
    }

    // Eating progress or wanted icon
    if (c.state === 'eating') {
      const pct = Math.min(1, c.eatElapsed / c.eatDuration);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x - 16, y - 48, 32, 5);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x - 15, y - 47, 30 * pct, 3);
    } else if (c.wantedIcon) {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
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

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + this.tileH * 0.55, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Uniform body
    ctx.fillStyle = s.role === 'waiter' ? '#1e293b' : '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x - 9, y - 22, 18, 22, 6);
    ctx.fill();

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(x, y - 29, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '14px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(s.icon, x, y - 39);
  }
}
