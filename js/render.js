/* Rendu canvas : nébuleuse, grille d'espace-temps, corps célestes, comète, particules */
const Render = (() => {
  const P = Physics;
  let cv, cx, W = 0, H = 0, dpr = 1, scale = 1, ox = 0, oy = 0;
  let bgCanvas = null, bgHue = -1;
  let twinkles = [];
  const sprites = new Map();
  const particles = [];
  const ripples = [];
  let shake = 0, flash = 0, flashColor = '255,255,255';

  function init(canvas) {
    cv = canvas;
    cx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    scale = Math.min(W / P.W, H / P.H) * 0.94;
    ox = (W - P.W * scale) / 2;
    oy = (H - P.H * scale) / 2;
    sprites.clear();
    bgHue = -1;
  }

  const toWorld = (sx, sy) => ({ x: (sx - ox) / scale, y: (sy - oy) / scale });
  const toScreen = (wx, wy) => ({ x: wx * scale + ox, y: wy * scale + oy });

  /* ───── fond ───── */
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildBackground(hue) {
    bgHue = hue;
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = cv.width;
    bgCanvas.height = cv.height;
    const g = bgCanvas.getContext('2d');
    const w = bgCanvas.width, h = bgCanvas.height;
    const R = rng(hue * 7919 + 13);
    g.fillStyle = `hsl(${hue + 20}, 45%, 3.5%)`;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 34; i++) {
      const x = R() * w, y = h * (0.5 + (R() - 0.5) * (0.4 + R() * 0.9));
      const rad = (0.12 + R() * 0.38) * Math.max(w, h);
      const hh = hue + (R() - 0.5) * 110;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      const a = 0.025 + R() * 0.045;
      grd.addColorStop(0, `hsla(${hh}, 80%, 55%, ${a})`);
      grd.addColorStop(0.5, `hsla(${hh + 20}, 70%, 35%, ${a * 0.4})`);
      grd.addColorStop(1, 'hsla(0,0%,0%,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }
    // poussière sombre
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 18; i++) {
      const x = R() * w, y = R() * h, rad = (0.05 + R() * 0.2) * w;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, 'rgba(0,0,0,0.35)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }
    // étoiles fixes
    g.globalCompositeOperation = 'lighter';
    const n = Math.floor((w * h) / 2600);
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = R() * h, s = Math.pow(R(), 3) * 1.6 * dpr + 0.3;
      const tint = R();
      g.fillStyle = tint < 0.15 ? `hsla(${hue},80%,80%,${0.3 + R() * 0.6})` :
        tint < 0.25 ? `hsla(40,90%,80%,${0.3 + R() * 0.5})` : `rgba(255,255,255,${0.2 + R() * 0.7})`;
      g.beginPath();
      g.arc(x, y, s, 0, Math.PI * 2);
      g.fill();
    }
    twinkles = [];
    for (let i = 0; i < 70; i++) twinkles.push({ x: R() * W, y: R() * H, p: R() * 6.28, s: 0.6 + R() * 1.6, f: 0.5 + R() * 2 });
    // vignette
    g.globalCompositeOperation = 'source-over';
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.65)');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
  }

  function drawBackground(hue, time) {
    if (bgHue !== hue || !bgCanvas) buildBackground(hue);
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.drawImage(bgCanvas, 0, 0);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.globalCompositeOperation = 'lighter';
    for (const t of twinkles) {
      const a = 0.5 + 0.5 * Math.sin(time * t.f + t.p);
      cx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
      const s = t.s * (0.6 + a * 0.6);
      cx.fillRect(t.x - s * 2, t.y - 0.4, s * 4, 0.8);
      cx.fillRect(t.x - 0.4, t.y - s * 2, 0.8, s * 4);
    }
    cx.globalCompositeOperation = 'source-over';
  }

  /* ───── grille d'espace-temps ───── */
  const GS = 50, GX0 = -150, GY0 = -150, GNX = Math.ceil((P.W + 300) / GS) + 1, GNY = Math.ceil((P.H + 300) / GS) + 1;
  const gx = new Float32Array(GNX * GNY), gy = new Float32Array(GNX * GNY), gd = new Float32Array(GNX * GNY);

  function computeGrid(world, comet, time) {
    for (let j = 0; j < GNY; j++) {
      for (let i = 0; i < GNX; i++) {
        const k = j * GNX + i;
        const px = GX0 + i * GS, py = GY0 + j * GS;
        let dx = 0, dy = 0;
        if (world) {
          for (const b of world.bodies) {
            const vx = b.x - px, vy = b.y - py;
            const d = Math.sqrt(vx * vx + vy * vy) + 0.001;
            let m = b.mu * 1e-6 * (b.kind === 'blackhole' ? 2.4 : 1);
            let disp = (m * 150) / (d + 70);
            if (disp > 0) disp = Math.min(disp, d * 0.82);
            else disp = Math.max(disp, -140);
            dx += (vx / d) * disp;
            dy += (vy / d) * disp;
          }
        }
        if (comet) {
          const vx = comet.x - px, vy = comet.y - py;
          const d = Math.sqrt(vx * vx + vy * vy) + 0.001;
          const disp = Math.min(900 / (d + 40), d * 0.6);
          dx += (vx / d) * disp;
          dy += (vy / d) * disp;
        }
        for (const r of ripples) {
          const vx = px - r.x, vy = py - r.y;
          const d = Math.sqrt(vx * vx + vy * vy) + 0.001;
          const front = r.t * 700;
          const x = (d - front) / 60;
          const amp = r.amp * Math.exp(-x * x) * Math.exp(-r.t * 1.4);
          dx += (vx / d) * amp;
          dy += (vy / d) * amp;
        }
        gx[k] = px + dx;
        gy[k] = py + dy;
        gd[k] = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 60);
      }
    }
  }

  function drawGrid(world, comet, hue, time) {
    computeGrid(world, comet, time);
    cx.lineWidth = 1;
    const buckets = 5;
    for (let bk = 0; bk < buckets; bk++) {
      cx.beginPath();
      for (let j = 0; j < GNY; j++) {
        for (let i = 0; i < GNX; i++) {
          const k = j * GNX + i;
          if (i + 1 < GNX) {
            const k2 = k + 1;
            const v = Math.min(buckets - 1, Math.floor(((gd[k] + gd[k2]) / 2) * buckets));
            if (v === bk) { const a = toScreen(gx[k], gy[k]), b = toScreen(gx[k2], gy[k2]); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); }
          }
          if (j + 1 < GNY) {
            const k2 = k + GNX;
            const v = Math.min(buckets - 1, Math.floor(((gd[k] + gd[k2]) / 2) * buckets));
            if (v === bk) { const a = toScreen(gx[k], gy[k]), b = toScreen(gx[k2], gy[k2]); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); }
          }
        }
      }
      cx.strokeStyle = `hsla(${hue + bk * 12}, 85%, ${55 + bk * 6}%, ${0.07 + bk * 0.07})`;
      cx.stroke();
    }
  }

  /* ───── sprites de planètes ───── */
  function planetSprite(b) {
    const key = `${b.r}|${b.hue}|${b.ring ? 1 : 0}`;
    if (sprites.has(key)) return sprites.get(key);
    const R = b.r * scale * dpr;
    const size = Math.ceil(R * 2 + 4);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const m = size / 2;
    const h = b.hue ?? 200;
    const rnd = rng(Math.round(b.r * 31 + h * 17));
    g.save();
    g.beginPath();
    g.arc(m, m, R, 0, Math.PI * 2);
    g.clip();
    const base = g.createRadialGradient(m - R * 0.35, m - R * 0.4, R * 0.05, m, m, R * 1.05);
    base.addColorStop(0, `hsl(${h}, 70%, 72%)`);
    base.addColorStop(0.45, `hsl(${h + 8}, 55%, 45%)`);
    base.addColorStop(1, `hsl(${h + 20}, 60%, 14%)`);
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    // bandes / continents
    const bands = 5 + Math.floor(rnd() * 6);
    for (let i = 0; i < bands; i++) {
      const y = m - R + rnd() * R * 2;
      const th = R * (0.04 + rnd() * 0.16);
      g.fillStyle = `hsla(${h + (rnd() - 0.5) * 50}, 60%, ${30 + rnd() * 40}%, ${0.15 + rnd() * 0.25})`;
      g.beginPath();
      g.moveTo(m - R, y);
      for (let x = -R; x <= R; x += R / 12) g.lineTo(m + x, y + Math.sin(x / R * 5 + i) * th * 0.6);
      for (let x = R; x >= -R; x -= R / 12) g.lineTo(m + x, y + th + Math.sin(x / R * 4 + i * 2) * th * 0.5);
      g.closePath();
      g.fill();
    }
    // terminateur
    const sh = g.createRadialGradient(m - R * 0.5, m - R * 0.5, R * 0.6, m - R * 0.2, m - R * 0.2, R * 1.9);
    sh.addColorStop(0, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,10,0.92)');
    g.fillStyle = sh;
    g.fillRect(0, 0, size, size);
    g.restore();
    // liseré atmosphérique
    g.strokeStyle = `hsla(${h}, 90%, 75%, 0.55)`;
    g.lineWidth = Math.max(1, R * 0.03);
    g.beginPath();
    g.arc(m, m, R - g.lineWidth / 2, Math.PI * 0.9, Math.PI * 1.65);
    g.stroke();
    sprites.set(key, c);
    return c;
  }

  function drawRing(b, s, front) {
    const R = b.r * scale;
    cx.save();
    cx.translate(s.x, s.y);
    cx.rotate(-0.35);
    cx.scale(1, 0.28);
    cx.beginPath();
    if (front) cx.arc(0, 0, R * 1.75, 0, Math.PI);
    else cx.arc(0, 0, R * 1.75, Math.PI, Math.PI * 2);
    cx.strokeStyle = `hsla(${(b.hue ?? 200) + 30}, 60%, 75%, 0.55)`;
    cx.lineWidth = R * 0.32;
    cx.stroke();
    cx.strokeStyle = `hsla(${(b.hue ?? 200) + 30}, 80%, 85%, 0.4)`;
    cx.lineWidth = R * 0.06;
    cx.stroke();
    cx.restore();
  }

  function drawPlanet(b) {
    const s = toScreen(b.x, b.y);
    const R = b.r * scale;
    const h = b.hue ?? 200;
    const glow = cx.createRadialGradient(s.x, s.y, R * 0.9, s.x, s.y, R * 1.9);
    glow.addColorStop(0, `hsla(${h}, 90%, 60%, 0.28)`);
    glow.addColorStop(1, `hsla(${h}, 90%, 50%, 0)`);
    cx.fillStyle = glow;
    cx.beginPath();
    cx.arc(s.x, s.y, R * 1.9, 0, Math.PI * 2);
    cx.fill();
    if (b.ring) drawRing(b, s, false);
    const sp = planetSprite(b);
    const size = sp.width / dpr;
    cx.drawImage(sp, s.x - size / 2, s.y - size / 2, size, size);
    if (b.ring) drawRing(b, s, true);
  }

  function drawBlackHole(b, time) {
    const s = toScreen(b.x, b.y);
    const R = b.r * scale;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const glow = cx.createRadialGradient(s.x, s.y, R, s.x, s.y, R * 7);
    glow.addColorStop(0, 'rgba(255,140,60,0.35)');
    glow.addColorStop(0.4, 'rgba(160,50,120,0.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = glow;
    cx.beginPath();
    cx.arc(s.x, s.y, R * 7, 0, Math.PI * 2);
    cx.fill();
    // disque d'accrétion (moitié arrière)
    const disc = (front) => {
      cx.save();
      cx.translate(s.x, s.y);
      cx.rotate(0.25);
      cx.scale(1, 0.3);
      for (let i = 0; i < 26; i++) {
        const rr = R * (1.6 + i * 0.12);
        const sp = time * (2.6 - i * 0.07) + i * 1.7;
        const a0 = front ? 0 : Math.PI;
        cx.beginPath();
        cx.arc(0, 0, rr, a0 + (sp % 0.6), a0 + Math.PI - 0.15 + Math.sin(sp) * 0.1);
        const t = i / 26;
        cx.strokeStyle = `hsla(${38 - t * 30}, 100%, ${78 - t * 35}%, ${0.32 * (1 - t)})`;
        cx.lineWidth = R * 0.16;
        cx.stroke();
      }
      cx.restore();
    };
    disc(false);
    cx.restore();
    // ombre
    cx.fillStyle = '#000';
    cx.beginPath();
    cx.arc(s.x, s.y, R * 1.15, 0, Math.PI * 2);
    cx.fill();
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    // anneau de photons
    cx.strokeStyle = 'rgba(255,210,150,0.9)';
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.arc(s.x, s.y, R * 1.2, 0, Math.PI * 2);
    cx.stroke();
    // lentille : arc au dessus
    cx.strokeStyle = 'rgba(255,170,90,0.35)';
    cx.lineWidth = R * 0.3;
    cx.beginPath();
    cx.ellipse(s.x, s.y, R * 1.5, R * 1.35, 0.25, Math.PI * 1.05, Math.PI * 1.95);
    cx.stroke();
    disc(true);
    cx.restore();
  }

  function drawRepulsor(b, time) {
    const s = toScreen(b.x, b.y);
    const R = b.r * scale;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.45 + i / 4) % 1;
      cx.strokeStyle = `rgba(170,230,255,${0.4 * (1 - t)})`;
      cx.lineWidth = 2;
      cx.beginPath();
      cx.arc(s.x, s.y, R * (1 + t * 2.6), 0, Math.PI * 2);
      cx.stroke();
    }
    const g = cx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R * 2.2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(200,240,255,0.9)');
    g.addColorStop(0.46, 'rgba(100,190,255,0.35)');
    g.addColorStop(1, 'rgba(40,80,255,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(s.x, s.y, R * 2.2, 0, Math.PI * 2);
    cx.fill();
    // aigrettes
    const L = R * (3.2 + Math.sin(time * 3) * 0.3);
    for (let i = 0; i < 2; i++) {
      cx.save();
      cx.translate(s.x, s.y);
      cx.rotate(i * Math.PI / 2 + Math.PI / 4 * 0 + time * 0.1);
      const lg = cx.createLinearGradient(-L, 0, L, 0);
      lg.addColorStop(0, 'rgba(150,220,255,0)');
      lg.addColorStop(0.5, 'rgba(220,245,255,0.8)');
      lg.addColorStop(1, 'rgba(150,220,255,0)');
      cx.fillStyle = lg;
      cx.fillRect(-L, -1, L * 2, 2);
      cx.restore();
    }
    cx.restore();
  }

  function drawGoal(g, time, won) {
    const s = toScreen(g.x, g.y);
    const R = g.r * scale;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const pulse = 1 + Math.sin(time * 3) * 0.05 + (won ? 0.3 : 0);
    const gl = cx.createRadialGradient(s.x, s.y, 0, s.x, s.y, R * 3 * pulse);
    gl.addColorStop(0, 'rgba(255,240,200,0.55)');
    gl.addColorStop(0.3, 'rgba(255,190,90,0.18)');
    gl.addColorStop(1, 'rgba(255,120,40,0)');
    cx.fillStyle = gl;
    cx.beginPath();
    cx.arc(s.x, s.y, R * 3 * pulse, 0, Math.PI * 2);
    cx.fill();
    const rings = [[1.0, 1.4, 4, 3], [1.35, -0.9, 3, 1.5], [1.7, 0.5, 6, 1]];
    for (const [rr, sp, n, lw] of rings) {
      for (let i = 0; i < n; i++) {
        const a = time * sp + (i / n) * Math.PI * 2;
        cx.beginPath();
        cx.arc(s.x, s.y, R * rr * pulse, a, a + (Math.PI * 2) / n * 0.62);
        cx.strokeStyle = `rgba(255,${210 + rr * 20},${140 + rr * 50},${0.85 - rr * 0.3})`;
        cx.lineWidth = lw;
        cx.stroke();
      }
    }
    // spirale intérieure
    for (let i = 0; i < 3; i++) {
      cx.beginPath();
      for (let k = 0; k < 30; k++) {
        const t = k / 30;
        const a = time * 2.5 + i * 2.09 + t * 4;
        const r = R * 0.85 * (1 - t);
        const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
        k ? cx.lineTo(x, y) : cx.moveTo(x, y);
      }
      cx.strokeStyle = 'rgba(255,230,180,0.45)';
      cx.lineWidth = 1.5;
      cx.stroke();
    }
    cx.restore();
  }

  function drawShard(sh, i, time, taken) {
    const s = toScreen(sh.x, sh.y + Math.sin(time * 2 + i * 2) * 3);
    const R = 11 * scale * 1.2;
    cx.save();
    cx.translate(s.x, s.y);
    if (taken) {
      cx.rotate(Math.PI / 4);
      cx.strokeStyle = 'rgba(160,230,255,0.15)';
      cx.lineWidth = 1;
      cx.strokeRect(-R * 0.5, -R * 0.5, R, R);
      cx.restore();
      return;
    }
    cx.globalCompositeOperation = 'lighter';
    const gl = cx.createRadialGradient(0, 0, 0, 0, 0, R * 3);
    gl.addColorStop(0, 'rgba(120,230,255,0.5)');
    gl.addColorStop(1, 'rgba(120,120,255,0)');
    cx.fillStyle = gl;
    cx.beginPath();
    cx.arc(0, 0, R * 3, 0, Math.PI * 2);
    cx.fill();
    const sq = Math.cos(time * 2.2 + i);
    cx.scale(0.35 + Math.abs(sq) * 0.65, 1);
    const grd = cx.createLinearGradient(0, -R * 1.3, 0, R * 1.3);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.5, sq > 0 ? '#7fe8ff' : '#c89bff');
    grd.addColorStop(1, '#3b6bff');
    cx.fillStyle = grd;
    cx.beginPath();
    cx.moveTo(0, -R * 1.3);
    cx.lineTo(R * 0.75, 0);
    cx.lineTo(0, R * 1.3);
    cx.lineTo(-R * 0.75, 0);
    cx.closePath();
    cx.fill();
    cx.restore();
  }

  function drawWall(w, time) {
    const a = toScreen(w.x1, w.y1), b = toScreen(w.x2, w.y2);
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.lineCap = 'round';
    const fl = 0.8 + Math.sin(time * 23) * 0.1 + Math.sin(time * 7.3) * 0.1;
    cx.strokeStyle = `rgba(255,40,140,${0.12 * fl})`;
    cx.lineWidth = 18;
    cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
    cx.strokeStyle = `rgba(255,70,170,${0.35 * fl})`;
    cx.lineWidth = 6;
    cx.stroke();
    // crépitement
    cx.strokeStyle = `rgba(255,200,240,${0.9 * fl})`;
    cx.lineWidth = 1.5;
    cx.beginPath();
    const n = Math.max(4, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 14));
    const nx = -(b.y - a.y), ny = b.x - a.x, nl = Math.hypot(nx, ny) || 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const j = i === 0 || i === n ? 0 : (Math.sin(i * 12.9898 + Math.floor(time * 20) * 78.233) * 43758.5453 % 1) * 3;
      const x = a.x + (b.x - a.x) * t + (nx / nl) * j, y = a.y + (b.y - a.y) * t + (ny / nl) * j;
      i ? cx.lineTo(x, y) : cx.moveTo(x, y);
    }
    cx.stroke();
    for (const p of [a, b]) {
      cx.fillStyle = 'rgba(255,120,200,0.9)';
      cx.beginPath(); cx.arc(p.x, p.y, 4, 0, Math.PI * 2); cx.fill();
    }
    cx.restore();
  }

  function drawStart(st, time, active) {
    const s = toScreen(st.x, st.y);
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.strokeStyle = `rgba(140,220,255,${active ? 0.5 : 0.18})`;
    cx.setLineDash([4, 6]);
    cx.lineDashOffset = -time * 20;
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.arc(s.x, s.y, 22 * scale + 6, 0, Math.PI * 2);
    cx.stroke();
    cx.setLineDash([]);
    cx.restore();
  }

  /* ───── comète ───── */
  function drawTrail(trail, color) {
    if (trail.length < 4) return;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    cx.lineCap = 'round';
    const n = trail.length / 2;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const a = toScreen(trail[(i - 1) * 2], trail[(i - 1) * 2 + 1]);
      const b = toScreen(trail[i * 2], trail[i * 2 + 1]);
      cx.strokeStyle = `hsla(${color + t * 30}, 100%, ${55 + t * 30}%, ${t * t * 0.9})`;
      cx.lineWidth = 1 + t * 7 * scale;
      cx.beginPath();
      cx.moveTo(a.x, a.y);
      cx.lineTo(b.x, b.y);
      cx.stroke();
    }
    cx.restore();
  }

  function drawComet(x, y, time, size) {
    const s = toScreen(x, y);
    const R = (size || 1) * scale;
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const g = cx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 26 * R);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(200,245,255,0.9)');
    g.addColorStop(0.35, 'rgba(90,180,255,0.25)');
    g.addColorStop(1, 'rgba(60,80,255,0)');
    cx.fillStyle = g;
    cx.beginPath();
    cx.arc(s.x, s.y, 26 * R, 0, Math.PI * 2);
    cx.fill();
    cx.restore();
  }

  function drawGhost(path, alpha) {
    if (!path || path.length < 6) return;
    cx.save();
    cx.setLineDash([2, 7]);
    cx.strokeStyle = `rgba(160,200,255,${alpha})`;
    cx.lineWidth = 1;
    cx.beginPath();
    for (let k = 0; k < path.length; k += 2) {
      const s = toScreen(path[k], path[k + 1]);
      k ? cx.lineTo(s.x, s.y) : cx.moveTo(s.x, s.y);
    }
    cx.stroke();
    cx.restore();
  }

  function drawAim(start, angle, power, preview, time) {
    const s = toScreen(start.x, start.y);
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    const hue = 195 - power * 170;
    // élastique
    const L = 40 + power * 120;
    const bx = s.x - Math.cos(angle) * L * scale, by = s.y - Math.sin(angle) * L * scale;
    cx.strokeStyle = `hsla(${hue},100%,70%,0.5)`;
    cx.lineWidth = 2;
    cx.beginPath();
    cx.moveTo(s.x, s.y);
    cx.lineTo(bx, by);
    cx.stroke();
    cx.fillStyle = `hsla(${hue},100%,75%,0.9)`;
    cx.beginPath();
    cx.arc(bx, by, 4, 0, Math.PI * 2);
    cx.fill();
    // arc de puissance
    cx.strokeStyle = `hsla(${hue},100%,65%,0.8)`;
    cx.lineWidth = 3;
    cx.beginPath();
    cx.arc(s.x, s.y, 30 * scale + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * power);
    cx.stroke();
    // aperçu de trajectoire
    const n = preview.length / 2;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const p = toScreen(preview[i * 2], preview[i * 2 + 1]);
      cx.fillStyle = `hsla(${hue},100%,80%,${(1 - t) * 0.9})`;
      cx.beginPath();
      cx.arc(p.x, p.y, (2.4 - t * 1.4) * Math.max(0.7, scale), 0, Math.PI * 2);
      cx.fill();
    }
    cx.restore();
  }

  /* ───── particules & effets ───── */
  function burst(x, y, n, opts) {
    opts = opts || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 200) * (0.2 + Math.random());
      particles.push({
        x, y,
        vx: Math.cos(a) * sp + (opts.vx || 0), vy: Math.sin(a) * sp + (opts.vy || 0),
        life: 0, max: (opts.life || 1) * (0.5 + Math.random()),
        size: (opts.size || 2.5) * (0.5 + Math.random()),
        hue: (opts.hue ?? 200) + (Math.random() - 0.5) * (opts.hueVar ?? 40),
        drag: opts.drag ?? 1.5,
        sink: opts.sink || null,
      });
    }
  }
  function spark(x, y, vx, vy, hue) {
    particles.push({ x, y, vx, vy, life: 0, max: 0.5 + Math.random() * 0.5, size: 1 + Math.random() * 1.6, hue, drag: 2 });
  }
  function ripple(x, y, amp) { ripples.push({ x, y, t: 0, amp: amp || 18 }); }
  function addShake(v) { shake = Math.min(30, shake + v); }
  function addFlash(v, color) { flash = Math.min(1, flash + v); flashColor = color || '255,255,255'; }

  function updateFx(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.max) { particles.splice(i, 1); continue; }
      if (p.sink) {
        const dx = p.sink.x - p.x, dy = p.sink.y - p.y, d = Math.hypot(dx, dy) + 1;
        p.vx += (dx / d) * 1600 * dt + (-dy / d) * 900 * dt;
        p.vy += (dy / d) * 1600 * dt + (dx / d) * 900 * dt;
        if (d < 10) { p.life = p.max; }
      }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].t += dt;
      if (ripples[i].t > 2.5) ripples.splice(i, 1);
    }
    shake *= Math.exp(-8 * dt);
    flash *= Math.exp(-5 * dt);
  }

  function drawParticles() {
    cx.save();
    cx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      const t = 1 - p.life / p.max;
      const s = toScreen(p.x, p.y);
      cx.fillStyle = `hsla(${p.hue}, 100%, ${60 + t * 30}%, ${t})`;
      const r = p.size * scale * (0.5 + t);
      cx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    }
    cx.restore();
  }

  function begin() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0.3) cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  function end() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (flash > 0.01) {
      cx.fillStyle = `rgba(${flashColor},${flash * 0.5})`;
      cx.fillRect(0, 0, W, H);
    }
  }

  function drawWorldFrame() {
    // fin liseré de la zone de jeu
    const a = toScreen(0, 0), b = toScreen(P.W, P.H);
    cx.strokeStyle = 'rgba(255,255,255,0.04)';
    cx.lineWidth = 1;
    cx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }

  function drawBodies(world, time) {
    for (const b of world.bodies) {
      if (b.kind === 'blackhole') drawBlackHole(b, time);
      else if (b.kind === 'repulsor') drawRepulsor(b, time);
      else drawPlanet(b);
    }
  }

  function drawOrbits(world) {
    cx.save();
    cx.setLineDash([3, 9]);
    cx.strokeStyle = 'rgba(255,255,255,0.09)';
    cx.lineWidth = 1;
    for (const b of world.bodies) {
      if (!b.orbit) continue;
      const c = toScreen(b.orbit.cx, b.orbit.cy);
      cx.beginPath();
      cx.arc(c.x, c.y, b.orbit.R * scale, 0, Math.PI * 2);
      cx.stroke();
    }
    cx.restore();
  }

  return {
    init, resize, toWorld, toScreen, begin, end,
    get ctx() { return cx; }, get scale() { return scale; }, get W() { return W; }, get H() { return H; },
    drawBackground, drawGrid, drawBodies, drawOrbits, drawGoal, drawShard, drawWall, drawStart,
    drawTrail, drawComet, drawGhost, drawAim, drawParticles, drawWorldFrame,
    drawPlanet, drawBlackHole, drawRepulsor,
    burst, spark, ripple, addShake, addFlash, updateFx,
    get particleCount() { return particles.length; },
    clearFx() { particles.length = 0; ripples.length = 0; },
  };
})();
