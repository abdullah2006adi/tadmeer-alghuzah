// ===================== أدوات مساعدة =====================
const V3 = THREE.Vector3;
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3();
const _q1 = new THREE.Quaternion();
const _m1 = new THREE.Matrix4();

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const DEG = Math.PI / 180;
const randRange = (r) => (Array.isArray(r) ? rand(r[0], r[1]) : r);

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// تخزين آمن في المتصفح
const store = {
  get(key, def) {
    try {
      const v = localStorage.getItem('qa_sniper_' + key);
      return v == null ? def : JSON.parse(v);
    } catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem('qa_sniper_' + key, JSON.stringify(val)); } catch (e) { /* ignore */ }
  },
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const FONT = "Cairo, 'Segoe UI', Tahoma, 'Noto Sans Arabic', Arial, sans-serif";

// تقسيم النص العربي إلى أسطر بحيث يناسب مستطيلاً
function fitText(ctx, text, maxW, maxH, maxSize, minSize, weight) {
  const words = String(text).trim().split(/\s+/);
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = `${weight || 800} ${size}px ${FONT}`;
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW || !cur) cur = test;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    const lh = size * 1.18;
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (lines.length * lh <= maxH && widest <= maxW) return { size, lines, lh };
  }
  ctx.font = `${weight || 800} ${minSize}px ${FONT}`;
  return { size: minSize, lines: [text], lh: minSize * 1.18 };
}

function drawCenteredLines(ctx, fit, cx, cy, color, stroke) {
  ctx.font = `${800} ${fit.size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  const total = fit.lines.length * fit.lh;
  fit.lines.forEach((line, i) => {
    const y = cy - total / 2 + fit.lh * (i + 0.5) + fit.size * 0.06;
    if (stroke) { ctx.lineWidth = stroke.w; ctx.strokeStyle = stroke.c; ctx.strokeText(line, cx, y); }
    ctx.fillStyle = color;
    ctx.fillText(line, cx, y);
  });
}

// اختبار تقاطع شعاع مع صندوق محوري
function rayAABB(ox, oy, oz, dx, dy, dz, b, maxT) {
  let tmin = 0, tmax = maxT, nAxis = -1, nSign = 0;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  const mn = [b.minX, b.minY, b.minZ], mx = [b.maxX, b.maxY, b.maxZ];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < mn[i] || o[i] > mx[i]) return null;
    } else {
      const inv = 1 / d[i];
      let t1 = (mn[i] - o[i]) * inv, t2 = (mx[i] - o[i]) * inv;
      let s = -1;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
      if (t1 > tmin) { tmin = t1; nAxis = i; nSign = s; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  if (nAxis < 0) return null; // البداية داخل الصندوق
  const n = [0, 0, 0];
  n[nAxis] = nSign;
  return { t: tmin, nx: n[0], ny: n[1], nz: n[2] };
}

// تقاطع شعاع مع أسطوانة عمودية
function rayCylinder(ox, oy, oz, dx, dy, dz, c, maxT) {
  const px = ox - c.x, pz = oz - c.z;
  const a = dx * dx + dz * dz;
  if (a < 1e-9) return null;
  const b = 2 * (px * dx + pz * dz);
  const cc = px * px + pz * pz - c.r * c.r;
  const disc = b * b - 4 * a * cc;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t < 0 || t > maxT) {
    // ربما من الأعلى
    if (dy < 0) {
      const tt = (c.y1 - oy) / dy;
      if (tt > 0 && tt < maxT) {
        const hx = px + dx * tt, hz = pz + dz * tt;
        if (hx * hx + hz * hz < c.r * c.r) return { t: tt, nx: 0, ny: 1, nz: 0 };
      }
    }
    return null;
  }
  const hy = oy + dy * t;
  if (hy < c.y0) return null;
  if (hy > c.y1) {
    if (dy < 0) {
      const tt = (c.y1 - oy) / dy;
      if (tt > 0 && tt < maxT) {
        const hx = px + dx * tt, hz = pz + dz * tt;
        if (hx * hx + hz * hz < c.r * c.r) return { t: tt, nx: 0, ny: 1, nz: 0 };
      }
    }
    return null;
  }
  const hx = px + dx * t, hz = pz + dz * t;
  const l = Math.hypot(hx, hz) || 1;
  return { t, nx: hx / l, ny: 0, nz: hz / l };
}

// أقصر مسافة بين قطعتين مستقيمتين
function segSegDist2(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z;
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
  const a = d1x * d1x + d1y * d1y + d1z * d1z;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const f = d2x * rx + d2y * ry + d2z * rz;
  let s, t;
  if (a <= 1e-9 && e <= 1e-9) { s = t = 0; }
  else if (a <= 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = d1x * rx + d1y * ry + d1z * rz;
    if (e <= 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
    else {
      const b = d1x * d2x + d1y * d2y + d1z * d2z;
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); }
      else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
    }
  }
  const cx = p1.x + d1x * s - (p2.x + d2x * t);
  const cy = p1.y + d1y * s - (p2.y + d2y * t);
  const cz = p1.z + d1z * s - (p2.z + d2z * t);
  return { d2: cx * cx + cy * cy + cz * cz, s, t };
}
