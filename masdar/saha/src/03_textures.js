// ===================== الخامات المرسومة برمجياً =====================
let MAX_ANISO = 4;
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texFrom(c, opts = {}) {
  const t = new THREE.CanvasTexture(c);
  if (opts.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = opts.aniso || MAX_ANISO;
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
function grain(x, w, h, amt, colorAmt = 0) {
  const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() * 2 - 1) * amt;
    d[i] += n + (Math.random() * 2 - 1) * colorAmt;
    d[i + 1] += n;
    d[i + 2] += n + (Math.random() * 2 - 1) * colorAmt;
  }
  x.putImageData(img, 0, 0);
}
// بقعة دائرية متكررة الحواف (لتكرار الخامة بلا فواصل)
function blot(x, w, h, cx, cy, r, color, a) {
  for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const px = cx + ox * w, py = cy + oy * h;
    if (px + r < 0 || px - r > w || py + r < 0 || py - r > h) continue;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${color},${a})`);
    g.addColorStop(1, `rgba(${color},0)`);
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
}
function crackLine(x, sx, sy, len, col, wid) {
  x.strokeStyle = col; x.lineWidth = wid; x.beginPath(); x.moveTo(sx, sy);
  let ang = rand(0, Math.PI * 2), px = sx, py = sy;
  for (let i = 0; i < len; i++) {
    ang += rand(-0.6, 0.6); px += Math.cos(ang) * 4; py += Math.sin(ang) * 4; x.lineTo(px, py);
  }
  x.stroke();
}

const TEX = {};

function makeTextures() {
  // ---------- حجر رملي ----------
  TEX.sandstone = (() => {
    const W = 512, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#978d77'; x.fillRect(0, 0, W, H);
    let y = 0; const rows = [];
    while (y < H) { let rh = randInt(24, 36); if (H - y < 44) rh = H - y; rows.push([y, rh]); y += rh; }
    const block = (bx, by, bw, bh, r, g, b) => {
      const m = 2;
      x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(bx + m, by + m, bw - 2 * m, bh - 2 * m);
      for (let i = 0; i < 5; i++) {
        const k = rand(0.78, 1.1);
        x.fillStyle = `rgba(${(r * k) | 0},${(g * k) | 0},${(b * k * 0.97) | 0},${rand(0.15, 0.4)})`;
        x.fillRect(bx + m + rand(0, bw * 0.7), by + m + rand(0, bh * 0.6), rand(4, bw * 0.55), rand(3, bh * 0.55));
      }
      x.fillStyle = 'rgba(255,246,222,0.28)'; x.fillRect(bx + m, by + m, bw - 2 * m, 2);
      x.fillStyle = 'rgba(70,52,28,0.38)'; x.fillRect(bx + m, by + bh - m - 2, bw - 2 * m, 2);
      x.fillStyle = 'rgba(70,52,28,0.22)'; x.fillRect(bx + bw - m - 2, by + m, 2, bh - 2 * m);
      if (Math.random() < 0.3) { x.fillStyle = 'rgba(90,70,40,0.35)'; x.beginPath(); x.arc(bx + rand(5, bw - 5), by + rand(5, bh - 5), rand(1.5, 4), 0, 7); x.fill(); }
    };
    for (const [ry, rh] of rows) {
      let bx = -randInt(0, 60);
      while (bx < W) {
        const bw = randInt(44, 104);
        const tone = rand(0.84, 1.08);
        const r = Math.round(214 * tone + rand(-6, 6)), g = Math.round(203 * tone + rand(-6, 6)), b = Math.round(174 * tone + rand(-8, 8));
        block(bx, ry, bw, rh, r, g, b);
        if (bx + bw > W) block(bx - W, ry, bw, rh, r, g, b);
        if (bx < 0) block(bx + W, ry, bw, rh, r, g, b);
        bx += bw;
      }
    }
    for (let i = 0; i < 18; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(30, 120), Math.random() < 0.5 ? '110,90,60' : '235,225,200', rand(0.05, 0.14));
    grain(x, W, H, 9, 3);
    return texFrom(c);
  })();

  // ---------- لياسة ----------
  TEX.plaster = (() => {
    const W = 512, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#e1d8c3'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(20, 140), Math.random() < 0.55 ? '170,156,128' : '246,240,226', rand(0.06, 0.18));
    for (let i = 0; i < 6; i++) { // آثار مياه
      const sx = rand(0, W), sw = rand(8, 40);
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(120,100,70,0.18)'); g.addColorStop(1, 'rgba(120,100,70,0)');
      x.fillStyle = g; x.fillRect(sx, 0, sw, rand(H * 0.3, H));
    }
    for (let i = 0; i < 7; i++) crackLine(x, rand(0, W), rand(0, H), randInt(6, 20), 'rgba(90,72,48,0.45)', 1);
    // مواضع سقطت فيها اللياسة فظهر الطوب
    for (let k = 0; k < 3; k++) {
      const px = rand(40, W - 160), py = rand(40, H - 120), pw = rand(70, 140), ph = rand(40, 90);
      x.save(); x.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.35) { const rr = 1 + rand(-0.25, 0.25); x.lineTo(px + pw / 2 + Math.cos(a) * pw / 2 * rr, py + ph / 2 + Math.sin(a) * ph / 2 * rr); }
      x.closePath(); x.clip();
      x.fillStyle = '#8f846d'; x.fillRect(px - 10, py - 10, pw + 20, ph + 20);
      for (let ry = py - 10; ry < py + ph + 10; ry += 13) for (let rx = px - 10 - ((ry / 13) % 2) * 14; rx < px + pw + 10; rx += 28) {
        const t = rand(0.85, 1.05); x.fillStyle = `rgb(${(196 * t) | 0},${(176 * t) | 0},${(140 * t) | 0})`; x.fillRect(rx + 1.5, ry + 1.5, 25, 10);
      }
      x.restore();
      x.strokeStyle = 'rgba(120,105,80,0.6)'; x.lineWidth = 2; x.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.35) { const rr = 1.02 + rand(-0.2, 0.2); x.lineTo(px + pw / 2 + Math.cos(a) * pw / 2 * rr, py + ph / 2 + Math.sin(a) * ph / 2 * rr); }
      x.closePath(); x.stroke();
    }
    grain(x, W, H, 7, 2);
    return texFrom(c);
  })();

  // ---------- أرض رملية ----------
  TEX.ground = (() => {
    const W = 1024, H = 1024, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#cbbfa3'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(60, 260), '138,124,100', rand(0.05, 0.15));
    for (let i = 0; i < 60; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(40, 200), '238,232,216', rand(0.06, 0.2));
    for (let i = 0; i < 120; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(8, 40), '112,100,80', rand(0.06, 0.16));
    for (let i = 0; i < 900; i++) { // حصى
      const px = rand(0, W), py = rand(0, H), r = rand(0.8, 2.6);
      x.fillStyle = 'rgba(70,58,40,0.35)'; x.beginPath(); x.ellipse(px + 1, py + 1, r, r * 0.8, 0, 0, 7); x.fill();
      const t = randInt(150, 220); x.fillStyle = `rgba(${t},${t - 12},${t - 32},0.85)`; x.beginPath(); x.ellipse(px, py, r, r * 0.8, 0, 0, 7); x.fill();
    }
    for (let i = 0; i < 14; i++) crackLine(x, rand(0, W), rand(0, H), randInt(10, 30), 'rgba(95,80,58,0.35)', 1.2);
    grain(x, W, H, 12, 3);
    return texFrom(c);
  })();

  // ---------- خرسانة ----------
  TEX.concrete = (() => {
    const W = 512, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#bcb4a2'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(20, 120), Math.random() < 0.6 ? '110,98,78' : '210,200,180', rand(0.06, 0.2));
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(60,52,40,${rand(0.1, 0.4)})`; x.fillRect(rand(0, W), rand(0, H), rand(1, 3), rand(1, 3)); }
    for (let i = 0; i < 5; i++) crackLine(x, rand(0, W), rand(0, H), randInt(8, 22), 'rgba(70,60,45,0.5)', 1);
    grain(x, W, H, 10, 2);
    return texFrom(c);
  })();

  // ---------- صناديق خشبية فاتحة ----------
  TEX.crate = (() => {
    const W = 256, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#d9bd88'; x.fillRect(0, 0, W, H);
    const planks = 4, ph = H / planks;
    for (let i = 0; i < planks; i++) {
      const tone = rand(0.92, 1.06);
      x.fillStyle = `rgb(${(222 * tone) | 0},${(193 * tone) | 0},${(140 * tone) | 0})`;
      x.fillRect(0, i * ph + 1, W, ph - 2);
      for (let k = 0; k < 9; k++) { // عروق الخشب
        x.strokeStyle = `rgba(150,110,60,${rand(0.12, 0.3)})`; x.lineWidth = rand(0.6, 1.4);
        x.beginPath();
        const y0 = i * ph + rand(4, ph - 4), amp = rand(1, 4), fr = rand(0.01, 0.04), ph0 = rand(0, 6);
        for (let px = 0; px <= W; px += 4) x.lineTo(px, y0 + Math.sin(px * fr + ph0) * amp);
        x.stroke();
      }
      x.fillStyle = 'rgba(110,80,40,0.55)'; x.fillRect(0, i * ph, W, 2);
    }
    // إطار
    x.strokeStyle = 'rgba(150,115,65,0.9)'; x.lineWidth = 16; x.strokeRect(8, 8, W - 16, H - 16);
    x.strokeStyle = 'rgba(90,65,30,0.6)'; x.lineWidth = 2; x.strokeRect(16, 16, W - 32, H - 32); x.strokeRect(1, 1, W - 2, H - 2);
    x.fillStyle = '#5a4a38';
    [[10, 10], [W - 10, 10], [10, H - 10], [W - 10, H - 10], [W / 2, 10], [W / 2, H - 10], [10, H / 2], [W - 10, H / 2]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 2.2, 0, 7); x.fill(); });
    for (let i = 0; i < 10; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 50), '120,90,50', rand(0.05, 0.12));
    grain(x, W, H, 8, 2);
    return texFrom(c);
  })();

  TEX.pallet = (() => {
    const W = 128, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#2b2116'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { x.fillStyle = `rgb(${randInt(110, 135)},${randInt(82, 98)},${randInt(52, 64)})`; x.fillRect(0, i * 26 + 2, W, 20); }
    grain(x, W, H, 12);
    return texFrom(c);
  })();

  // ---------- أكياس رمل ----------
  TEX.sandbag = (() => {
    const W = 256, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#bfa77a'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(110,90,55,0.22)'; x.lineWidth = 1;
    for (let i = 0; i < W; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
    for (let i = 0; i < H; i += 3) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    for (let i = 0; i < 16; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 40), Math.random() < 0.5 ? '110,90,55' : '230,215,180', rand(0.08, 0.2));
    x.strokeStyle = 'rgba(80,60,35,0.55)'; x.lineWidth = 2; x.setLineDash([4, 3]);
    x.beginPath(); x.moveTo(0, H * 0.12); x.lineTo(W, H * 0.12); x.stroke(); x.setLineDash([]);
    grain(x, W, H, 10);
    return texFrom(c);
  })();

  // ---------- براميل ----------
  const barrel = (r, g, b, rusty) => {
    const W = 256, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 60), Math.random() < 0.6 ? '110,60,30' : '255,255,255', rand(0.05, rusty ? 0.35 : 0.14));
    for (let i = 0; i < 40; i++) { // سيلان صدأ
      const sx = rand(0, W), sy = rand(0, H * 0.7), len = rand(10, 80);
      const gr = x.createLinearGradient(0, sy, 0, sy + len);
      gr.addColorStop(0, `rgba(120,58,25,${rand(0.15, rusty ? 0.6 : 0.35)})`); gr.addColorStop(1, 'rgba(120,58,25,0)');
      x.fillStyle = gr; x.fillRect(sx, sy, rand(1, 4), len);
    }
    const rib = (y) => {
      x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, y, W, 7);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, y - 3, W, 3);
    };
    rib(H * 0.33); rib(H * 0.66);
    x.fillStyle = 'rgba(30,20,10,0.5)'; x.fillRect(0, 0, W, 8); x.fillRect(0, H - 10, W, 10);
    const gr = x.createLinearGradient(0, H * 0.75, 0, H);
    gr.addColorStop(0, 'rgba(90,70,45,0)'); gr.addColorStop(1, 'rgba(90,70,45,0.55)');
    x.fillStyle = gr; x.fillRect(0, H * 0.75, W, H * 0.25);
    grain(x, W, H, 8);
    return texFrom(c);
  };
  TEX.barrelBlue = barrel(64, 126, 158, false);
  TEX.barrelWhite = barrel(206, 205, 196, false);
  TEX.barrelRust = barrel(112, 56, 32, true);
  TEX.barrelTop = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#5b4a3a'; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3;
    [56, 44, 30].forEach((r) => { x.beginPath(); x.arc(64, 64, r, 0, 7); x.stroke(); });
    x.fillStyle = '#3a2e24'; x.beginPath(); x.arc(84, 44, 7, 0, 7); x.fill();
    for (let i = 0; i < 12; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(6, 30), '130,70,30', rand(0.1, 0.4));
    grain(x, W, W, 10);
    return texFrom(c);
  })();

  // ---------- واجهة محل خضراء ----------
  TEX.shopFront = (() => {
    const W = 512, H = 256, c = cnv(W, H), x = c.getContext('2d');
    const frame = '#2d6a5c';
    x.fillStyle = frame; x.fillRect(0, 0, W, H);
    const glass = (gx, gy, gw, gh) => {
      const g = x.createLinearGradient(gx, gy, gx + gw, gy + gh);
      g.addColorStop(0, '#1d2d31'); g.addColorStop(0.45, '#33484c'); g.addColorStop(0.55, '#24363a'); g.addColorStop(1, '#162226');
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
      x.fillStyle = 'rgba(255,255,255,0.06)';
      x.beginPath(); x.moveTo(gx + gw * 0.2, gy); x.lineTo(gx + gw * 0.45, gy); x.lineTo(gx + gw * 0.15, gy + gh); x.lineTo(gx, gy + gh); x.closePath(); x.fill();
    };
    const cols = [[10, 110], [128, 110], [246, 110]];
    cols.forEach(([gx, gw]) => { glass(gx, 12, gw, 70); glass(gx, 92, gw, 150); });
    glass(372, 12, 128, 70);
    x.fillStyle = '#1b2c2b'; x.fillRect(372, 92, 128, 164); // باب
    glass(384, 104, 104, 90);
    x.fillStyle = '#c9c1aa'; x.fillRect(470, 180, 10, 4);
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, W - 3, H - 3);
    grain(x, W, H, 7);
    return texFrom(c, { repeat: false });
  })();

  // ---------- باب معدني منزلق ----------
  TEX.shutter = (() => {
    const W = 256, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#9d9a90'; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8) {
      x.fillStyle = 'rgba(40,40,40,0.35)'; x.fillRect(0, y, W, 2);
      x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(0, y + 2, W, 1);
    }
    for (let i = 0; i < 20; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(10, 60), Math.random() < 0.5 ? '110,80,50' : '60,60,60', rand(0.06, 0.2));
    x.fillStyle = 'rgba(40,40,40,0.6)'; x.fillRect(0, H - 14, W, 14);
    grain(x, W, H, 8);
    return texFrom(c, { repeat: false });
  })();

  // ---------- نوافذ (أطلس من 4 أنواع) ----------
  TEX.windows = (() => {
    const W = 512, H = 256, c = cnv(W, H), x = c.getContext('2d');
    const cell = (i, draw) => { x.save(); x.translate(i * 128, 0); draw(); x.restore(); };
    const glassFill = (gx, gy, gw, gh) => {
      const g = x.createLinearGradient(gx, gy, gx + gw, gy + gh);
      g.addColorStop(0, '#1b2328'); g.addColorStop(0.5, '#3a4a52'); g.addColorStop(1, '#141a1e');
      x.fillStyle = g; x.fillRect(gx, gy, gw, gh);
    };
    cell(0, () => { // زجاج بإطار فاتح
      x.fillStyle = '#d9d2c0'; x.fillRect(4, 4, 120, 248);
      glassFill(16, 16, 96, 224);
      x.fillStyle = '#d9d2c0'; x.fillRect(60, 16, 8, 224); x.fillRect(16, 110, 96, 8);
    });
    cell(1, () => { // درف خشبية زرقاء مغلقة
      x.fillStyle = '#41606e'; x.fillRect(4, 4, 120, 248);
      for (let y = 12; y < 244; y += 10) { x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(10, y, 108, 3); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(10, y + 3, 108, 2); }
      x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(62, 4, 4, 248);
      for (let i = 0; i < 10; i++) blot(x, 128, 256, rand(0, 128), rand(0, 256), rand(8, 30), '200,200,190', rand(0.08, 0.2));
    });
    cell(2, () => { // زجاج مع حماية حديدية
      x.fillStyle = '#6b5a45'; x.fillRect(4, 4, 120, 248);
      glassFill(14, 14, 100, 228);
      x.fillStyle = '#2a2a2a';
      for (let i = 0; i < 6; i++) x.fillRect(18 + i * 18, 14, 4, 228);
      x.fillRect(14, 60, 100, 4); x.fillRect(14, 190, 100, 4);
    });
    cell(3, () => { // درف خضراء نصف مفتوحة
      x.fillStyle = '#2f5a48'; x.fillRect(4, 4, 120, 248);
      glassFill(30, 14, 68, 228);
      for (let y = 12; y < 244; y += 10) { x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(6, y, 22, 3); x.fillRect(100, y, 22, 3); }
    });
    grain(x, W, H, 6);
    return texFrom(c, { repeat: false });
  })();

  // ---------- درابزين الشرفة المزخرف ----------
  TEX.balcony = (() => {
    const W = 256, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    const col = '#8c7556';
    x.fillStyle = col; x.fillRect(0, 0, W, 14); x.fillRect(0, H - 12, W, 12);
    x.strokeStyle = col; x.lineWidth = 6;
    for (let i = 0; i <= 8; i++) { const px = i * 32; x.beginPath(); x.moveTo(px, 14); x.lineTo(px, H - 12); x.stroke(); }
    x.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const cx = i * 32 + 16, cy = 64;
      x.beginPath(); x.moveTo(cx, cy - 34); x.lineTo(cx + 13, cy); x.lineTo(cx, cy + 34); x.lineTo(cx - 13, cy); x.closePath(); x.stroke();
      x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.stroke();
    }
    const img = x.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0) { const n = rand(-14, 14); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(img, 0, 0);
    return texFrom(c);
  })();

  // ---------- ملصقات جدارية ----------
  TEX.posters = (() => {
    const W = 512, H = 176, c = cnv(W, H), x = c.getContext('2d');
    const cols = ['#c23b2a', '#2a6fb0', '#2f8a4a', '#b08a2a'];
    for (let i = 0; i < 4; i++) {
      x.save(); x.translate(i * 128, 0);
      x.fillStyle = '#e8e1cf'; x.fillRect(6, 6, 116, 164);
      x.fillStyle = cols[i]; x.fillRect(12, 12, 104, 34);
      x.fillStyle = 'rgba(40,40,40,0.75)';
      for (let k = 0; k < 9; k++) x.fillRect(rand(14, 30), 56 + k * 12, rand(60, 96), 4);
      for (let k = 0; k < 6; k++) blot(x, 128, 176, rand(0, 128), rand(0, 176), rand(8, 30), '140,120,80', rand(0.08, 0.25));
      x.restore();
    }
    grain(x, W, H, 6);
    return texFrom(c, { repeat: false });
  })();

  // ---------- عبارات على الجدران ----------
  TEX.graffiti = (() => {
    const W = 512, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    const words = [['العلم نور', 70, 140, '#b0261d'], ['اقرأ', 400, 90, '#1f5fa0']];
    words.forEach(([t, px, py, col]) => {
      x.font = `900 64px ${FONT}`; x.textAlign = 'center'; x.direction = 'rtl';
      x.fillStyle = col; x.globalAlpha = 0.78;
      x.save(); x.translate(px + 120 * (t === 'اقرأ' ? 0 : 1), py); x.rotate(-0.06); x.fillText(t, 0, 0); x.restore();
    });
    x.globalAlpha = 1;
    return texFrom(c, { repeat: false });
  })();

  // ---------- النخيل ----------
  TEX.frond = (() => {
    const W = 128, H = 512, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) {
      const t = i / 110, y = 14 + t * (H - 22);
      const len = (1 - Math.pow(t - 0.35, 2) * 1.6) * 60;
      const g = (88 + t * 38 + rand(-10, 10)) | 0;
      const dry = Math.random() < 0.12;
      x.strokeStyle = dry ? `rgb(${rand(140, 165) | 0},${rand(118, 135) | 0},${rand(62, 80) | 0})` : `rgb(${(62 + t * 28) | 0},${g},${(38 + t * 10) | 0})`;
      x.lineWidth = rand(3.5, 6.5);
      x.beginPath(); x.moveTo(64, y); x.lineTo(64 - len, y + len * 0.55); x.stroke();
      x.beginPath(); x.moveTo(64, y); x.lineTo(64 + len, y + len * 0.55); x.stroke();
    }
    x.strokeStyle = '#7c7a3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, H); x.stroke();
    return texFrom(c, { repeat: false });
  })();
  TEX.trunk = (() => {
    const W = 64, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#7a6750'; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 12) {
      x.fillStyle = 'rgba(40,30,20,0.5)'; x.fillRect(0, y, W, 3);
      x.fillStyle = 'rgba(200,180,150,0.2)'; x.fillRect(0, y + 3, W, 2);
      for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(50,40,25,0.3)'; x.fillRect(rand(0, W), y + 4, rand(4, 10), 6); }
    }
    grain(x, W, H, 10);
    return texFrom(c);
  })();

  // ---------- قبة/قوس ----------
  TEX.dome = TEX.plaster;
  makeExtraTextures();

  // ---------- ثقب الرصاصة ----------
  TEX.hole = (() => {
    const W = 64, c = cnv(W, W), x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(15,12,10,1)'); g.addColorStop(0.25, 'rgba(25,20,15,0.95)'); g.addColorStop(0.45, 'rgba(60,50,40,0.6)'); g.addColorStop(1, 'rgba(60,50,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(20,15,10,0.6)'; x.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { const a = rand(0, 7); x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * rand(12, 22), 32 + Math.sin(a) * rand(12, 22)); x.stroke(); }
    return texFrom(c, { repeat: false });
  })();

  // ---------- أطلس الجسيمات ----------
  TEX.particles = (() => {
    const W = 256, c = cnv(W, W), x = c.getContext('2d');
    x.clearRect(0, 0, W, W);
    // 0: دخان
    (() => {
      const ox = 0, oy = 0;
      for (let i = 0; i < 26; i++) {
        const px = ox + 64 + rand(-26, 26), py = oy + 64 + rand(-26, 26), r = rand(18, 36);
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
      }
    })();
    // 1: شرارة/وهج
    (() => {
      const ox = 128, oy = 0;
      const g = x.createRadialGradient(ox + 64, oy + 64, 0, ox + 64, oy + 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.15, 'rgba(255,240,200,0.9)'); g.addColorStop(0.4, 'rgba(255,200,120,0.3)'); g.addColorStop(1, 'rgba(255,160,60,0)');
      x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
    })();
    // 2: لهب
    (() => {
      const ox = 0, oy = 128;
      for (let i = 0; i < 18; i++) {
        const px = ox + 64 + rand(-22, 22), py = oy + 64 + rand(-22, 22), r = rand(16, 34);
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, 'rgba(255,250,220,0.55)'); g.addColorStop(0.4, 'rgba(255,190,90,0.35)'); g.addColorStop(1, 'rgba(255,90,20,0)');
        x.fillStyle = g; x.fillRect(ox, oy, 128, 128);
      }
    })();
    // 3: شظية
    (() => {
      const ox = 128, oy = 128;
      x.fillStyle = 'rgba(255,255,255,1)';
      x.beginPath();
      const n = 7;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = rand(26, 50); x.lineTo(ox + 64 + Math.cos(a) * r, oy + 64 + Math.sin(a) * r); }
      x.closePath(); x.fill();
    })();
    return texFrom(c, { repeat: false, srgb: false });
  })();

  // ---------- وميض الفوهة ----------
  TEX.flash = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.translate(64, 64);
    for (let i = 0; i < 7; i++) {
      x.rotate((Math.PI * 2) / 7 + rand(-0.2, 0.2));
      const len = rand(40, 62);
      const g = x.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(1, 'rgba(255,140,30,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, -7); x.lineTo(len, 0); x.lineTo(0, 7); x.closePath(); x.fill();
    }
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 34);
    g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.5, 'rgba(255,200,100,0.7)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    x.fillStyle = g; x.fillRect(-64, -64, 128, 128);
    return texFrom(c, { repeat: false, srgb: false });
  })();

  // ---------- خامات الأسلحة والشخصيات ----------
  TEX.gunMetal = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#4a4b4e'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 30; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(4, 24), Math.random() < 0.5 ? '28,28,30' : '125,125,128', rand(0.08, 0.25));
    grain(x, W, W, 10);
    return texFrom(c);
  })();
  TEX.wood = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#8b4a24'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = `rgba(${randInt(50, 80)},${randInt(22, 36)},10,${rand(0.2, 0.5)})`; x.lineWidth = rand(0.8, 2.2);
      x.beginPath(); const y0 = rand(0, W), amp = rand(1, 4), fr = rand(0.03, 0.08), p0 = rand(0, 6);
      for (let px = 0; px <= W; px += 3) x.lineTo(px, y0 + Math.sin(px * fr + p0) * amp);
      x.stroke();
    }
    for (let i = 0; i < 8; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(10, 40), '190,110,60', rand(0.08, 0.2));
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.rail = (() => {
    const W = 128, H = 64, c = cnv(W, H), x = c.getContext('2d');
    x.fillStyle = '#2b2c2e'; x.fillRect(0, 0, W, H);
    for (let i = 4; i < W; i += 12) { x.fillStyle = '#121314'; x.fillRect(i, 8, 6, H - 16); x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(i + 6, 8, 1, H - 16); }
    grain(x, W, H, 6);
    return texFrom(c);
  })();
  TEX.plaid = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#b89a6e'; x.fillRect(0, 0, W, W);
    x.globalAlpha = 0.45;
    for (let i = 0; i < W; i += 32) {
      x.fillStyle = '#6b4a2e'; x.fillRect(i, 0, 10, W); x.fillRect(0, i, W, 10);
      x.fillStyle = '#e9dcc2'; x.fillRect(i + 18, 0, 3, W); x.fillRect(0, i + 18, W, 3);
      x.fillStyle = '#8a2f22'; x.fillRect(i + 24, 0, 2, W); x.fillRect(0, i + 24, W, 2);
    }
    x.globalAlpha = 1;
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.fabricDark = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#2a3242'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 40; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(6, 22), Math.random() < 0.5 ? '18,22,30' : '60,70,88', rand(0.1, 0.35));
    x.strokeStyle = 'rgba(0,0,0,0.15)';
    for (let i = 0; i < W; i += 2) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 8, W); x.stroke(); }
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.glove = (() => {
    const W = 128, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#26272a'; x.fillRect(0, 0, W, W);
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1;
    for (let i = 0; i < W; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, W); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    for (let i = 0; i < 18; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(6, 26), '80,80,84', rand(0.1, 0.3));
    grain(x, W, W, 8);
    return texFrom(c);
  })();
  TEX.skin = (() => {
    const W = 64, c = cnv(W, W), x = c.getContext('2d');
    x.fillStyle = '#b98461'; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 20; i++) blot(x, W, W, rand(0, W), rand(0, W), rand(4, 16), Math.random() < 0.5 ? '150,95,65' : '210,160,125', rand(0.1, 0.25));
    grain(x, W, W, 5);
    return texFrom(c);
  })();
}

// لوحة نصية (لافتة)
function signTexture(text, bg, fg, w = 512, h = 150, border = '#ffffff') {
  const c = cnv(w, h), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = border; x.lineWidth = 8; x.strokeRect(6, 6, w - 12, h - 12);
  const fit = fitText(x, text, w - 50, h - 30, 96, 30, 900);
  drawCenteredLines(x, fit, w / 2, h / 2, fg);
  for (let i = 0; i < 8; i++) blot(x, w, h, rand(0, w), rand(0, h), rand(10, 50), '90,70,40', rand(0.05, 0.15));
  grain(x, w, h, 6);
  return texFrom(c, { repeat: false });
}

// ===== خرائط التضاريس (normal maps) من سطوع الخامة =====
function normalFromCanvas(src, strength = 2.5, blur = 1) {
  const w = src.width, h = src.height;
  const sd = src.getContext('2d').getImageData(0, 0, w, h).data;
  let L = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) L[i] = (sd[i * 4] * 0.299 + sd[i * 4 + 1] * 0.587 + sd[i * 4 + 2] * 0.114) / 255;
  for (let b = 0; b < blur; b++) {
    const T = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = ((y + h - 1) % h) * w, y1 = y * w, y2 = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const x0 = (x + w - 1) % w, x2 = (x + 1) % w;
        T[y1 + x] = (L[y0 + x0] + L[y0 + x] + L[y0 + x2] + L[y1 + x0] + L[y1 + x] * 2 + L[y1 + x2] + L[y2 + x0] + L[y2 + x] + L[y2 + x2]) / 10;
      }
    }
    L = T;
  }
  const c = cnv(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) {
    const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yr = y * w;
    for (let xx = 0; xx < w; xx++) {
      const nx = (L[yr + (xx + w - 1) % w] - L[yr + (xx + 1) % w]) * strength;
      const ny = (L[yd + xx] - L[yu + xx]) * strength;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const i = (yr + xx) * 4;
      d[i] = (nx * inv * 0.5 + 0.5) * 255; d[i + 1] = (ny * inv * 0.5 + 0.5) * 255; d[i + 2] = (inv * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  return texFrom(c, { srgb: false });
}

// غيوم (ضوضاء متكررة الحواف)
function makeCloudTexture() {
  const N = 256, c = cnv(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data;
  const grid = (g) => { const a = new Float32Array(g * g); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
  const octs = [[4, 0.5], [8, 0.25], [16, 0.13], [32, 0.07], [64, 0.04]].map(([g, a]) => ({ g, a, v: grid(g) }));
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
    let v = 0;
    for (const o of octs) {
      const fx = (xx / N) * o.g, fy = (y / N) * o.g;
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
      const g = o.g, A = o.v;
      const a = A[(y0 % g) * g + (x0 % g)], b = A[(y0 % g) * g + ((x0 + 1) % g)];
      const cc = A[((y0 + 1) % g) * g + (x0 % g)], dd = A[((y0 + 1) % g) * g + ((x0 + 1) % g)];
      v += o.a * lerp(lerp(a, b, tx), lerp(cc, dd, tx), ty);
    }
    const i = (y * N + xx) * 4;
    d[i] = d[i + 1] = d[i + 2] = Math.min(255, v * 255); d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = texFrom(c, { srgb: false });
  t.anisotropy = 1;
  return t;
}

function makeExtraTextures() {
  // باب خشبي مقوّس
  TEX.door = (() => {
    const W = 128, H = 256, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    x.save(); x.beginPath(); x.moveTo(0, H); x.lineTo(0, 64); x.arc(64, 64, 64, Math.PI, 0); x.lineTo(W, H); x.closePath(); x.clip();
    x.fillStyle = '#5a3a22'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${randInt(70, 100)},${randInt(42, 60)},${randInt(22, 34)},0.9)`; x.fillRect(i * 14 + 1, 0, 12, H); }
    x.fillStyle = 'rgba(0,0,0,0.45)'; x.fillRect(62, 0, 4, H);
    x.fillStyle = '#2a2a2a'; for (const yy of [110, 200]) x.fillRect(4, yy, W - 8, 7);
    x.fillStyle = '#1b1b1b'; for (let k = 0; k < 18; k++) { x.beginPath(); x.arc(10 + (k % 9) * 13.5, k < 9 ? 113 : 203, 2.2, 0, 7); x.fill(); }
    x.fillStyle = '#c9a646'; x.beginPath(); x.arc(52, 160, 4, 0, 7); x.fill(); x.beginPath(); x.arc(76, 160, 4, 0, 7); x.fill();
    for (let i = 0; i < 10; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(8, 30), '200,170,120', rand(0.05, 0.14));
    x.restore();
    grain(x, W, H, 8);
    return texFrom(c, { repeat: false });
  })();
  // مظلة قماشية مخططة
  TEX.awning = (() => {
    const W = 256, H = 128, c = cnv(W, H), x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#e9e1c8' : '#2f6b4f'; x.fillRect(i * 32, 0, 32, H); }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) blot(x, W, H, rand(0, W), rand(0, H), rand(8, 40), '120,100,70', rand(0.05, 0.16));
    x.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, H - 14); x.quadraticCurveTo(i * 32 + 16, H + 6, i * 32 + 32, H - 14); x.lineTo(i * 32 + 32, H); x.lineTo(i * 32, H); x.fill(); }
    grain(x, W, H, 8);
    return texFrom(c);
  })();
  // أعشاب جافة
  TEX.weeds = (() => {
    const W = 128, H = 128, c = cnv(W, H), x = c.getContext('2d');
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {
      const bx0 = rand(20, 108), len = rand(30, 110), lean = rand(-28, 28);
      x.strokeStyle = Math.random() < 0.6 ? `rgb(${randInt(150, 190)},${randInt(130, 160)},${randInt(80, 105)})` : `rgb(${randInt(90, 120)},${randInt(100, 125)},${randInt(50, 70)})`;
      x.lineWidth = rand(1.2, 2.6);
      x.beginPath(); x.moveTo(bx0, H); x.quadraticCurveTo(bx0 + lean * 0.3, H - len * 0.6, bx0 + lean, H - len); x.stroke();
    }
    return texFrom(c, { repeat: false });
  })();
  TEX.clouds = makeCloudTexture();
  // خرائط التضاريس
  TEX.nSandstone = normalFromCanvas(TEX.sandstone.image, 3.2, 1);
  TEX.nPlaster = normalFromCanvas(TEX.plaster.image, 1.6, 2);
  TEX.nGround = normalFromCanvas(TEX.ground.image, 2.4, 1);
  TEX.nConcrete = normalFromCanvas(TEX.concrete.image, 2.0, 1);
  TEX.nCrate = normalFromCanvas(TEX.crate.image, 3.0, 1);
  TEX.nSandbag = normalFromCanvas(TEX.sandbag.image, 2.5, 1);
  TEX.nShutter = normalFromCanvas(TEX.shutter.image, 3.0, 0);
}
