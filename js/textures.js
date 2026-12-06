// Zero-lag pre-baked procedural CanvasPattern material library (generated once at startup => locked 60 FPS)

function makePattern(ctx, w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w, h);
  return ctx.createPattern(c, 'repeat');
}

// Deterministic pseudo-random so textures look crisp & consistent
function rng(seed) {
  let s = seed % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createMaterialLibrary(ctx) {
  const r = rng(4219);

  // 1. Realistic Asphalt Aggregate Texture
  const asphalt = makePattern(ctx, 96, 96, (g, w, h) => {
    g.fillStyle = '#2b2f36';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = r() * w;
      const y = r() * h;
      const bright = r() > 0.5;
      g.fillStyle = bright ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.16)';
      g.fillRect(x, y, 1.4, 1.4);
    }
    // Subtle road tar streaks
    g.strokeStyle = 'rgba(15, 18, 22, 0.22)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 28);
    g.lineTo(w, 32);
    g.moveTo(0, 74);
    g.lineTo(w, 70);
    g.stroke();
  });

  // 2. Lush Textured Park Grass
  const grassEvening = makePattern(ctx, 96, 96, (g, w, h) => {
    g.fillStyle = '#29452e';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      const x = r() * w;
      const y = r() * h;
      g.fillStyle = r() > 0.5 ? 'rgba(104, 168, 92, 0.14)' : 'rgba(14, 30, 18, 0.2)';
      g.fillRect(x, y, 2, 1.4);
    }
  });

  const grassSunny = makePattern(ctx, 96, 96, (g, w, h) => {
    g.fillStyle = '#477240';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      const x = r() * w;
      const y = r() * h;
      g.fillStyle = r() > 0.5 ? 'rgba(163, 217, 119, 0.18)' : 'rgba(30, 62, 26, 0.16)';
      g.fillRect(x, y, 2, 1.5);
    }
  });

  // 3. Textured Granite Sidewalk Paving
  const sidewalk = makePattern(ctx, 64, 64, (g, w, h) => {
    g.fillStyle = '#979084';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,252,245,0.08)' : 'rgba(40,35,30,0.1)';
      g.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
    g.strokeStyle = 'rgba(55, 48, 42, 0.18)';
    g.lineWidth = 1;
    g.strokeRect(0.5, 0.5, w - 1, h - 1);
  });

  // 4. Rich Walnut Hardwood Parquet Grain
  const walnut = makePattern(ctx, 96, 48, (g, w, h) => {
    g.fillStyle = '#8f5d34';
    g.fillRect(0, 0, w, h);
    // Plank variations
    g.fillStyle = 'rgba(65, 34, 14, 0.18)';
    g.fillRect(0, 0, w, 12);
    g.fillRect(0, 24, w, 12);
    // Fine wood grain fibers
    for (let i = 0; i < 42; i++) {
      const y = r() * h;
      g.strokeStyle = r() > 0.5 ? 'rgba(255, 224, 180, 0.08)' : 'rgba(42, 20, 8, 0.14)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.33, y + (r() - 0.5) * 3, w * 0.66, y + (r() - 0.5) * 3, w, y);
      g.stroke();
    }
    // Subtle plank seam lines
    g.strokeStyle = 'rgba(38, 18, 7, 0.25)';
    for (let y = 12; y < h; y += 12) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
  });

  // 5. Mahogany Lambri Wood Paneling
  const mahogany = makePattern(ctx, 64, 64, (g, w, h) => {
    g.fillStyle = '#5a311c';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = x % 32 === 0 ? 'rgba(255,215,170,0.05)' : 'rgba(0,0,0,0.08)';
      g.fillRect(x, 0, 15, h);
      g.fillStyle = 'rgba(26, 12, 5, 0.35)';
      g.fillRect(x + 15, 0, 1, h);
    }
  });

  // 6. Warm Plaster Wall Texture
  const plaster = makePattern(ctx, 64, 64, (g, w, h) => {
    g.fillStyle = '#d4b996';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,250,240,0.07)' : 'rgba(90,60,35,0.06)';
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  });

  // 7. Terracotta Clay Roof Tile Pattern (Ottoman Kiremit)
  const roofTile = makePattern(ctx, 32, 24, (g, w, h) => {
    g.fillStyle = '#9a3412';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = (x + y) % 16 === 0 ? 'rgba(251, 146, 60, 0.18)' : 'rgba(67, 20, 7, 0.25)';
        g.beginPath();
        g.arc(x + 4, y + 6, 4, Math.PI, 0);
        g.fill();
      }
    }
  });

  // 8. Woven Billiard Green Felt Texture (Yeşil Çuha)
  const greenFelt = makePattern(ctx, 48, 48, (g, w, h) => {
    g.fillStyle = '#15803d';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(134, 239, 172, 0.08)' : 'rgba(5, 46, 22, 0.14)';
      g.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
  });

  return {
    asphalt,
    grassEvening,
    grassSunny,
    sidewalk,
    walnut,
    mahogany,
    plaster,
    roofTile,
    greenFelt,
  };
}
