(function(){
'use strict';
// ---- config ----
// ===================== الإعدادات العامة =====================
// الحركة والتصويب والإصابة: قيم اللعبة الأولى كما هي. المأخوذ من نسخة الساحة: شكل الأسلحة والشخصيات والساحة والشاشة الرئيسية.
const CFG = {
  fovY: 74,              // زاوية الرؤية العمودية للمشهد
  vmFov: 60,             // زاوية رؤية السلاح (مجسمات الأسلحة الجديدة مضبوطة عليها)
  gravity: 20,
  jumpVel: 7.1,
  stepHeight: 0.5,
  playerRadius: 0.32,
  standHull: 1.78,
  crouchHull: 1.22,
  standEye: 1.62,
  crouchEye: 1.02,
  crouchSpeedMul: 0.36,
  maxHealth: 100,
  aimAssist: 2.2,        // هامش الإصابة حول الخصم بالدرجات: يجعل الخصم هدفاً واسعاً كلوحات اللعبة الأولى
};

// المستويات: إطلاق الخصوم كإطلاق طائرات اللعبة الأولى (رصاص مرئي يمكن تفاديه، وضرر خفيف)
const DIFFS = {
  easy: {
    key: 'easy', name: 'سهل', bots: 2, hp: 2,
    fireInterval: [3.0, 3.9], burst: 2, burstGap: 0.16, bulletSpeed: 24, bulletDmg: 3,
    spread: 1.7, lead: 0.0, spawnDelay: 2.6, move: 0.75, relocate: [9, 13], dist: [13, 22],
  },
  medium: {
    key: 'medium', name: 'متوسط', bots: 3, hp: 3,
    fireInterval: [3.0, 4.0], burst: 2, burstGap: 0.13, bulletSpeed: 30, bulletDmg: 4,
    spread: 1.15, lead: 0.45, spawnDelay: 2.0, move: 1.0, relocate: [7, 11], dist: [13, 24],
  },
  hard: {
    key: 'hard', name: 'صعب', bots: 4, hp: 3,
    fireInterval: [2.9, 3.7], burst: 3, burstGap: 0.11, bulletSpeed: 36, bulletDmg: 4,
    spread: 0.95, lead: 0.75, spawnDelay: 1.6, move: 1.25, relocate: [5.5, 9], dist: [14, 26],
  },
};

// الأسلحة: أرقام اللعبة الأولى كما هي (model = المجسم الجديد المستعمل للشكل فقط)
const WEAPONS = {
  ak: {
    kind: 'rifle', name: 'كلاشنكوف', model: 'ak', auto: true, interval: 0.1, mag: 30, mags: 4, reload: 1.7, draw: 0.62,
    dmg: 1, spreadBase: 0.22, spreadMove: 2.8, spreadAir: 5.5, spreadFire: 0.42, maxFireSpread: 3.4,
    kick: 0.95, kickYaw: 0.5, kickMax: 8, speed: 4.55, sound: 'ak',
  },
  m4: {
    kind: 'rifle', name: 'رشاش M4', model: 'm4', auto: true, interval: 0.1, mag: 30, mags: 4, reload: 1.8, draw: 0.62,
    dmg: 1, spreadBase: 0.18, spreadMove: 2.4, spreadAir: 5.5, spreadFire: 0.36, maxFireSpread: 3.0,
    kick: 0.8, kickYaw: 0.38, kickMax: 7, speed: 4.7, sound: 'm4',
  },
  deagle: {
    kind: 'pistol', name: 'المسدس الأبيض', model: 'deagle', auto: true, interval: 0.15, mag: 10, mags: 4, reload: 1.45, draw: 0.5,
    dmg: 2, spreadBase: 0.28, spreadMove: 2.6, spreadAir: 5, spreadFire: 1.4, maxFireSpread: 3.0,
    kick: 2.6, kickYaw: 0.7, kickMax: 7, speed: 5.0, sound: 'deagle',
  },
  elites: {
    kind: 'dual', name: 'المسدسان', model: 'kimber', auto: true, interval: 0.12, mag: 10, mags: 4, reload: 3.5, draw: 0.55,
    dmg: 1, spreadBase: 0.32, spreadMove: 2.2, spreadAir: 4.5, spreadFire: 0.5, maxFireSpread: 2.6,
    kick: 0.95, kickYaw: 0.45, kickMax: 6, speed: 5.0, sound: 'elites',
  },
  he: {
    kind: 'grenade', name: 'القنبلة', model: 'grenade', auto: false, interval: 1, mag: 1, reload: 0, draw: 0.45,
    speed: 5.2, radius: 4.5,
  },
};

// الخرائط: الساحة المستوية للتجربة، وخريطة اللعبة الأولى محفوظة كما هي
const MAPS = {
  arena: { key: 'arena', name: 'الساحة المستوية', sub: 'ساحة التجربة الحالية' },
  town: { key: 'town', name: 'الحي القديم', sub: 'خريطة اللعبة الأولى' },
};

const CHARACTERS = {
  gutrah:   { name: 'صاحب الغترة' },
  robe:     { name: 'صاحب الثوب' },
  desert:   { name: 'جندي الصحراء' },
  plaid:    { name: 'المقاتل الجوّال' },
  muscle:   { name: 'المقاتل القوي' },
  redcap:   { name: 'صاحب القبعة الحمراء' },
  terror:   { name: 'الملثّم' },
  business: { name: 'رجل الأعمال' },
  asian:    { name: 'الرجل الآسيوي' },
  doctor:   { name: 'الطبيب' },
  forest:   { name: 'جندي الغابة' },
  police:   { name: 'الشرطي' },
  swat:     { name: 'القوات الخاصة' },
};
const CHAR_KEYS = Object.keys(CHARACTERS);

// مستويات الخصوم

// ---- dars ----
// ===================== إعدادات لعبة الدرس: طائرات تحمل ثلاث لوحات =====================
// المستويات الثلاثة: يختارها اللاعب من شاشة البداية. الطائرات ترمي في كل المستويات، ويزيد عدد الرصاص وسرعته ودقته مع المستوى
const LEVELS = {
  easy: { name: 'سهل', fireInterval: [2.6, 3.5], burst: 5, burstGap: 0.11, bulletSpeed: 34, bulletDmg: 2, spread: 1.9, lead: 0, walk: 5, rocketEvery: null, rocketDmg: 0, wrongPenalty: 6, boardHP: 2, hoverDist: [15, 17.5], hoverAlt: [8, 9.5], planeMove: 0.65, relocate: [11, 15], firstFire: 0.7 },
  medium: { name: 'متوسط', fireInterval: [1.9, 2.7], burst: 8, burstGap: 0.085, bulletSpeed: 42, bulletDmg: 4, spread: 1.6, lead: 0.35, walk: 6, rocketEvery: [10, 14], rocketDmg: 12, wrongPenalty: 10, boardHP: 3, hoverDist: [15.5, 18.5], hoverAlt: [8, 10.5], planeMove: 0.9, relocate: [8, 11], firstFire: 0.5 },
  hard: { name: 'صعب', fireInterval: [1.2, 1.9], burst: 12, burstGap: 0.068, bulletSpeed: 54, bulletDmg: 6, spread: 1.15, lead: 0.7, walk: 7, rocketEvery: [6, 9], rocketDmg: 18, wrongPenalty: 15, boardHP: 5, hoverDist: [16.5, 20], hoverAlt: [8.5, 12], planeMove: 1.25, relocate: [5, 8], firstFire: 0.3 },
};
// ترتيب الألوان الثابت في ألعاب الدروس من اليمين: أحمر ثم أزرق ثم أخضر
const OPT_COLORS = ['#ef4444', '#2563eb', '#16a34a'];
const DEMO = { lvl: 2, rounds: [
  { q: 'كم عدد أركان الإسلام؟', opts: [{ t: 'خمسة' }, { t: 'ستة' }, { t: 'أربعة' }], a: 0 },
  { q: 'الركن الثاني من أركان الإسلام:', opts: [{ t: 'الصلاة' }, { t: 'الزكاة' }, { t: 'الحج' }], a: 0 },
  { q: 'الصوم الواجب يكون في شهر:', opts: [{ t: 'رمضان' }, { t: 'شعبان' }, { t: 'رجب' }], a: 0 },
  { q: 'يجب الحج على المستطيع في العمر:', opts: [{ t: 'مرة واحدة' }, { t: 'كل عام' }, { t: 'مرتين' }], a: 0 },
  { q: 'كم عدد الصلوات المفروضة في اليوم والليلة؟', opts: [{ t: 'خمس' }, { t: 'ثلاث' }, { t: 'ست' }], a: 0 },
] };

// ---- 01_util ----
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

// ---- 02_audio ----
// ===================== الأصوات (مُولَّدة برمجياً) =====================
const SFX = {
  ctx: null, master: null, sfxBus: null, enabled: store.get('sound', true), noise: null,
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { this.ctx = null; return; }
    const ctx = this.ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -9; comp.knee.value = 8; comp.ratio.value = 3;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.85 : 0;
    const lim = this.lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12; const out = ctx.createGain(); out.gain.value = 0.97;
    this.master.connect(comp); comp.connect(lim); lim.connect(out); out.connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.master);
    // ضوضاء بيضاء
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // ضوضاء بنية للمحركات
    const bbuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const bd = bbuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5; }
    this.brown = bbuf;
    this.makeReverb();
    this.loadSamples();
  },
  // صدى خارجي (انعكاسات المباني ثم ذيل منتشر)
  makeReverb() {
    const ctx = this.ctx, sr = ctx.sampleRate, len = Math.floor(sr * 2.4);
    const ir = ctx.createBuffer(2, len, sr);
    const refl = [[0.031, 0.55], [0.058, 0.45], [0.087, 0.38], [0.122, 0.32], [0.171, 0.24], [0.232, 0.18], [0.31, 0.12]];
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (const [t, a] of refl) {
        const i0 = Math.floor((t + Math.random() * 0.008) * sr);
        for (let k = 0; k < 90 && i0 + k < len; k++) d[i0 + k] += (Math.random() * 2 - 1) * a * Math.exp(-k / 18);
      }
      for (let i = 0; i < len; i++) { const t = i / sr; d[i] += (Math.random() * 2 - 1) * 0.22 * Math.exp(-t * 2.6) * Math.min(1, t / 0.06); }
    }
    const conv = ctx.createConvolver(); conv.normalize = true; conv.buffer = ir;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120;
    const wet = ctx.createGain(); wet.gain.value = 0.6;
    conv.connect(lp); lp.connect(hp); hp.connect(wet); wet.connect(this.master);
    this.reverb = conv;
  },
  // تسجيلات حقيقية (مكتبة أصوات أسلحة حرة الاستخدام CC0)
  loadSamples() {
    this.samples = {};
    if (typeof ASSETS === 'undefined' || !ASSETS.sounds) return;
    for (const [name, b64] of Object.entries(ASSETS.sounds)) {
      try {
        const bin = atob(b64), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        this.ctx.decodeAudioData(u.buffer, (ab) => {
          const d = ab.getChannelData(0), n = Math.min(d.length, Math.floor(ab.sampleRate * 0.12));
          let off = 0;
          for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.004) { off = Math.max(0, i / ab.sampleRate - 0.001); break; }
          if (name.startsWith('u_')) off = 0;
          this.samples[name] = { buf: ab, off };
        }, () => {});
      } catch (e) { /* */ }
    }
  },
  has(name) { return !!(this.samples && this.samples[name]); },
  play(name, o = {}) {
    const sm = this.samples && this.samples[name];
    if (!sm || !this.ctx) return null;
    const ctx = this.ctx, t0 = ctx.currentTime + (o.at || 0);
    const src = ctx.createBufferSource(); src.buffer = sm.buf; src.playbackRate.value = o.rate || 1;
    const g = ctx.createGain(); g.gain.value = o.gain != null ? o.gain : 1;
    src.connect(g); g.connect(o.dest || this.sfxBus);
    if (o.rev && this.reverb) { const rs = ctx.createGain(); rs.gain.value = o.rev; g.connect(rs); rs.connect(this.reverb); }
    if (o.loop) { src.loop = true; src.loopStart = o.loop[0]; src.loopEnd = o.loop[1]; }
    if (o.dur) src.start(t0, sm.off + (o.off || 0), o.dur); else src.start(t0, sm.off + (o.off || 0));
    src._g = g;
    return src;
  },
  startAmbience() {
    if (this.amb || !this.ctx) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.4;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 0.6;
    const g = ctx.createGain(); g.gain.value = 0.035;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ctx.createGain(); lg.gain.value = 160;
    lfo.connect(lg); lg.connect(bp.frequency);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.11;
    const lg2 = ctx.createGain(); lg2.gain.value = 0.015;
    lfo2.connect(lg2); lg2.connect(g.gain);
    src.connect(lp); lp.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(); lfo.start(); lfo2.start();
    this.amb = g;
  },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  setEnabled(on) {
    this.enabled = on; store.set('sound', on);
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.05);
  },
  get t() { return this.ctx ? this.ctx.currentTime : 0; },
  listener(camera) {
    if (!this.ctx) return;
    const L = this.ctx.listener;
    const p = camera.position;
    camera.getWorldDirection(_v1);
    _v2.set(0, 1, 0).applyQuaternion(camera.quaternion);
    if (L.positionX) {
      const t = this.ctx.currentTime;
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(_v1.x, t, 0.02); L.forwardY.setTargetAtTime(_v1.y, t, 0.02); L.forwardZ.setTargetAtTime(_v1.z, t, 0.02);
      L.upX.setTargetAtTime(_v2.x, t, 0.02); L.upY.setTargetAtTime(_v2.y, t, 0.02); L.upZ.setTargetAtTime(_v2.z, t, 0.02);
    } else {
      L.setPosition(p.x, p.y, p.z);
      L.setOrientation(_v1.x, _v1.y, _v1.z, _v2.x, _v2.y, _v2.z);
    }
  },
  panner(pos, ref = 8, roll = 1.1) {
    const p = this.ctx.createPanner();
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse';
    p.refDistance = ref; p.rolloffFactor = roll; p.maxDistance = 400;
    if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; }
    else p.setPosition(pos.x, pos.y, pos.z);
    p.connect(this.sfxBus);
    return p;
  },
  // صوت ضوضاء مُرشّح
  nz({ at = 0, dur = 0.2, type = 'lowpass', f = 1000, f2 = null, q = 0.7, g = 0.5, atk = 0.002, dest = null, brown = false, rate = 1 }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = brown ? this.brown : this.noise;
    src.playbackRate.value = rate;
    const flt = ctx.createBiquadFilter();
    flt.type = type; flt.frequency.setValueAtTime(f, t0); flt.Q.value = q;
    if (f2) flt.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(g, t0 + atk);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt); flt.connect(gn); gn.connect(dest || this.sfxBus);
    src.start(t0, Math.random() * Math.max(0, 1.9 - dur)); src.stop(t0 + dur + 0.05);
  },
  tone({ at = 0, dur = 0.2, type = 'sine', f = 440, f2 = null, g = 0.3, atk = 0.005, dest = null }) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime + at;
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t0 + dur);
    const gn = ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t0);
    gn.gain.exponentialRampToValueAtTime(g, t0 + atk);
    gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(gn); gn.connect(dest || this.sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  // ===== أصوات الأسلحة =====
  // ===== أصوات المستخدم: طلقة فردية، ثم مقطع الطلقات المتتابعة إذا استمر الضغط =====
  BURST: { ak: [1.98, 1.0], m4: [1.45, 1.0], elites: [3.02, 1.0], deagle: [1.34, 1.0] },
  SHOT_GAIN: { ak: 1.0, m4: 1.0, elites: 1.0, deagle: 1.0 },
  gun: {},
  fade(src, t = 0.06) {
    if (!src) return;
    try { const now = this.ctx.currentTime; src._g.gain.cancelScheduledValues(now); src._g.gain.setValueAtTime(src._g.gain.value, now); src._g.gain.linearRampToValueAtTime(0.0001, now + t); src.stop(now + t + 0.02); } catch (e) { /* */ }
  },
  shot(kind, interval = 0.1) {
    if (!this.ctx) return;
    const single = 'u_s_' + kind, burst = 'u_b_' + kind;
    if (this.has(single)) {
      const now = this.ctx.currentTime;
      const st = this.gun[kind] || (this.gun[kind] = { last: -9, single: null, burst: null, interval });
      const cont = now - st.last < interval * 1.8 + 0.04;
      st.last = now; st.interval = interval;
      if (st.burst) return;
      const gain = this.SHOT_GAIN[kind];
      if (cont && this.has(burst)) {
        const [bodyEnd] = this.BURST[kind];
        this.fade(st.single, 0.05); st.single = null;
        const ls = Math.min(0.35, bodyEnd * 0.3), le = bodyEnd - 0.12;
        st.burst = this.play(burst, { gain, off: Math.min(interval, 0.15), loop: le - ls > 0.25 ? [ls, le] : null });
        this.burstTick();
        return;
      }
      this.fade(st.single, 0.04);
      st.single = this.play(single, { gain });
      return;
    }
    const v = rand(0.92, 1.08);
    if (kind === 'ak') {
      this.nz({ dur: 0.012, type: 'highpass', f: 3000, g: 0.5 });
      this.nz({ dur: 0.2, type: 'lowpass', f: 2600 * v, f2: 500, g: 0.9 });
      this.tone({ dur: 0.14, f: 120 * v, f2: 42, g: 0.75, type: 'sine' });
      this.nz({ at: 0.02, dur: 0.55, type: 'bandpass', f: 700, q: 0.6, g: 0.14 });
    } else if (kind === 'm4') {
      this.nz({ dur: 0.01, type: 'highpass', f: 3500, g: 0.45 });
      this.nz({ dur: 0.15, type: 'lowpass', f: 3800 * v, f2: 700, g: 0.8 });
      this.tone({ dur: 0.11, f: 140 * v, f2: 55, g: 0.6 });
      this.nz({ at: 0.02, dur: 0.5, type: 'bandpass', f: 900, q: 0.6, g: 0.12 });
    } else if (kind === 'deagle') {
      this.nz({ dur: 0.015, type: 'highpass', f: 2500, g: 0.6 });
      this.nz({ dur: 0.32, type: 'lowpass', f: 2100 * v, f2: 300, g: 1.0 });
      this.tone({ dur: 0.26, f: 95 * v, f2: 32, g: 0.95 });
      this.nz({ at: 0.03, dur: 0.9, type: 'bandpass', f: 520, q: 0.5, g: 0.2 });
    } else if (kind === 'elites') {
      this.nz({ dur: 0.01, type: 'highpass', f: 3500, g: 0.4 });
      this.nz({ dur: 0.1, type: 'lowpass', f: 4800 * v, f2: 900, g: 0.65 });
      this.tone({ dur: 0.08, f: 190 * v, f2: 80, g: 0.45 });
      this.nz({ at: 0.02, dur: 0.38, type: 'bandpass', f: 1100, q: 0.6, g: 0.1 });
    }
  },
  // نهاية الطلقات المتتابعة: ينتقل إلى آخر المقطع (الطلقة الأخيرة وصداها)
  endBurst(kind) {
    const st = this.gun[kind];
    if (!st || !st.burst) return;
    this.fade(st.burst, 0.05); st.burst = null;
    this.play('u_b_' + kind, { gain: this.SHOT_GAIN[kind], off: Math.max(0, this.BURST[kind][0] - 0.1) });
  },
  stopGuns() { for (const k in this.gun) { const st = this.gun[k]; this.fade(st.burst, 0.04); st.burst = null; } },
  burstTick() {
    if (this._bt) return;
    this._bt = setInterval(() => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime; let any = false;
      for (const k in this.gun) {
        const st = this.gun[k];
        if (!st.burst) continue;
        if (now - st.last > st.interval * 1.6 + 0.05) this.endBurst(k); else any = true;
      }
      if (!any) { clearInterval(this._bt); this._bt = null; }
    }, 25);
  },
  equipSnd(key) {
    const g = { ak: 1.5, m4: 1.4, elites: 1.5, deagle: 2.4, he: 6 }[key] || 1;
    if (this.has('u_eq_' + key)) this.play('u_eq_' + key, { gain: g }); else this.switchWpn();
  },
  dry(kind) {
    const nm = kind === 'rifle' ? 'dry_r' : 'dry_p';
    if (this.has(nm)) { this.play(nm, { gain: 0.8 }); return; }
    this.nz({ dur: 0.04, type: 'bandpass', f: 2800, q: 3, g: 0.35 }); this.tone({ dur: 0.03, f: 1800, g: 0.08, type: 'square' });
  },
  cancelReload() { for (const n of this.reloadNodes || []) { try { n.stop(); } catch (e) { /* */ } } this.reloadNodes = []; },
  click(at = 0, f = 2400, g = 0.35) { this.nz({ at, dur: 0.035, type: 'bandpass', f, q: 4, g }); this.tone({ at, dur: 0.02, f: f * 0.8, g: g * 0.25, type: 'triangle' }); },
  reloadSeq(wk, dur) {
    this.cancelReload();
    if (this.has('u_r_' + wk)) { const n = this.play('u_r_' + wk, { gain: 1 }); if (n) this.reloadNodes.push(n); return; }
    const set = { ak: ['ak_out', 'ak_in', 'ak_bolt'], m4: ['m4_out', 'm4_in', 'm4_bolt'], deagle: ['p45_out', 'p45_in', 'p45_slide'], elites: ['p9_out', 'p9_in', 'p9_slide'] }[wk];
    if (set && this.has(set[0])) {
      const rifle = wk === 'ak' || wk === 'm4';
      const times = rifle ? [0.17, 0.56, 0.77] : [0.15, 0.57, 0.8];
      set.forEach((nm, i) => { const n = this.play(nm, { at: times[i] * dur, gain: 0.95, rate: rand(0.97, 1.03) }); if (n) this.reloadNodes.push(n); });
      if (wk === 'elites') [0, 1].forEach((i) => { const n = this.play(set[i], { at: times[i] * dur + 0.12, gain: 0.8, rate: rand(0.95, 1.05) }); if (n) this.reloadNodes.push(n); });
      return;
    }
    const kind = wk === 'ak' || wk === 'm4' ? 'rifle' : 'pistol';
    const k = dur;
    this.click(0.1 * k, 1900, 0.3);          // إخراج المخزن
    this.nz({ at: 0.16 * k, dur: 0.12, type: 'bandpass', f: 600, q: 1, g: 0.12 });
    this.click(0.55 * k, 2600, 0.42);         // إدخال المخزن
    this.click(0.6 * k, 1500, 0.25);
    if (kind === 'rifle') { this.click(0.82 * k, 2000, 0.4); this.click(0.88 * k, 2900, 0.35); }
    else this.click(0.86 * k, 3200, 0.35);    // سحب الأقسام
  },
  switchWpn() { this.nz({ dur: 0.12, type: 'bandpass', f: 900, q: 0.8, g: 0.14 }); this.click(0.08, 2600, 0.22); },
  STEPS: [0.01, 0.42, 0.73, 1.04, 1.36, 1.67, 2.08, 2.64, 3.05, 3.36, 3.67],
  step() {
    if (this.has('u_steps')) { this.stepI = ((this.stepI || 0) + 1 + Math.floor(Math.random() * 3)) % this.STEPS.length; this.play('u_steps', { off: this.STEPS[this.stepI], dur: 0.3, gain: 1.1 }); return; } this.nz({ dur: 0.09, type: 'lowpass', f: rand(420, 650), q: 0.8, g: 0.16, brown: false }); this.nz({ dur: 0.05, type: 'bandpass', f: 2500, q: 1, g: 0.03 }); },
  land() {
    if (this.has('u_jump')) { this.play('u_jump', { off: 0.75, gain: 1 }); return; } this.nz({ dur: 0.16, type: 'lowpass', f: 380, q: 0.9, g: 0.35 }); },
  jump() {
    if (this.has('u_jump')) { this.play('u_jump', { off: 0, dur: 0.68, gain: 1 }); return; } this.nz({ dur: 0.1, type: 'bandpass', f: 700, q: 0.8, g: 0.08 }); },
  hurt() {
    this.nz({ dur: 0.18, type: 'lowpass', f: 420, q: 1, g: 0.7 });
    this.nz({ dur: 0.1, type: 'bandpass', f: 1200, q: 1.5, g: 0.25 });
    this.tone({ dur: 0.18, f: 70, f2: 40, g: 0.5 });
  },
  boardHit() {
    this.tone({ dur: 0.14, f: 1350, f2: 1200, g: 0.12, type: 'triangle' });
    this.tone({ dur: 0.1, f: 2300, g: 0.06 });
    this.nz({ dur: 0.05, type: 'bandpass', f: 3000, q: 2, g: 0.2 });
  },
  hitBody() { this.tone({ dur: 0.08, f: 3400, g: 0.05, type: 'triangle' }); this.nz({ dur: 0.04, type: 'highpass', f: 4000, g: 0.12 }); },
  impact() { this.nz({ dur: 0.06, type: 'bandpass', f: rand(1500, 2600), q: 1.4, g: 0.05 }); },
  correct() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ at: i * 0.085, dur: 0.45, f, g: 0.18, type: 'triangle' }));
    this.tone({ at: 0.34, dur: 0.7, f: 1318.5, g: 0.1, type: 'sine' });
  },
  wrong() {
    this.tone({ dur: 0.22, f: 220, f2: 180, g: 0.2, type: 'square' });
    this.tone({ at: 0.22, dur: 0.38, f: 165, f2: 110, g: 0.2, type: 'square' });
  },
  whiz(pos) {
    if (!this.ctx) return;
    const p = this.panner(pos, 3, 1.6);
    this.nz({ dur: 0.22, type: 'bandpass', f: 3200, f2: 1100, q: 2.5, g: 0.35, dest: p });
  },
  planeGun(pos) {
    if (!this.ctx) return;
    const p = this.panner(pos, 14, 1.0);
    if (this.has('far_1')) { this.play(pick(['far_1', 'far_2']), { dest: p, gain: 1.15, rate: rand(0.86, 1.0), rev: 0.22 }); return; }
    this.nz({ dur: 0.08, type: 'lowpass', f: 1800, f2: 400, g: 0.9, dest: p });
    this.tone({ dur: 0.07, f: 160, f2: 60, g: 0.5, dest: p });
  },
  rocket(pos) {
    if (!this.ctx) return;
    const p = this.panner(pos, 14, 1.0);
    this.nz({ dur: 0.9, type: 'bandpass', f: 600, f2: 1500, q: 0.7, g: 0.7, dest: p });
  },
  grenadeBoom(pos) {
    if (!this.ctx) return;
    if (this.has('u_boom')) { this.play('u_boom', { gain: 1.2, dest: this.panner(pos, 22, 0.6) }); return; }
    this.explosion(pos, 0.9);
  },
  explosion(pos, big = 1) {
    if (!this.ctx) return;
    const p = pos ? this.panner(pos, 18, 0.9) : this.sfxBus;
    if (this.has('far_1')) {
      this.play('far_1', { dest: p, gain: 1.4, rate: 0.34 * rand(0.9, 1.1), rev: 0.55 });
      this.play('far_2', { dest: p, gain: 0.9, rate: 0.52 * rand(0.9, 1.1), rev: 0.3 });
    }
    this.nz({ dur: 1.4 * big, type: 'lowpass', f: 1600, f2: 120, q: 0.6, g: 0.8, dest: p, atk: 0.004 });
    this.tone({ dur: 0.8 * big, f: 70, f2: 24, g: 1.0, dest: p });
    this.nz({ at: 0.05, dur: 1.8 * big, type: 'lowpass', f: 400, f2: 80, q: 0.5, g: 0.5, dest: p, brown: true });
  },
  pin() { this.click(0, 3400, 0.3); this.tone({ at: 0.02, dur: 0.25, f: 4200, g: 0.04 }); },
  throwWhoosh() { this.nz({ dur: 0.3, type: 'bandpass', f: 400, f2: 1400, q: 1.2, g: 0.25 }); },
  ui() { this.tone({ dur: 0.06, f: 900, g: 0.08, type: 'triangle' }); },
  uiSelect() { this.tone({ dur: 0.08, f: 660, g: 0.1, type: 'triangle' }); this.tone({ at: 0.06, dur: 0.12, f: 990, g: 0.1, type: 'triangle' }); },
  win() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    seq.forEach((f, i) => this.tone({ at: i * 0.12, dur: 0.5, f, g: 0.16, type: 'triangle' }));
    [523.25, 659.25, 783.99].forEach((f) => this.tone({ at: 0.86, dur: 1.4, f, g: 0.1, type: 'sine' }));
  },
  lose() {
    [392, 349.2, 311.1, 261.6].forEach((f, i) => this.tone({ at: i * 0.22, dur: 0.6, f, g: 0.16, type: 'triangle' }));
  },
  countdown(final) { this.tone({ dur: final ? 0.4 : 0.15, f: final ? 1046 : 660, g: 0.15, type: 'triangle' }); },
  // ===== محرك الطائرة (صوت مستمر موضعي) =====
  engine(pos) {
    if (!this.ctx) return null;
    const ctx = this.ctx;
    const p = this.panner(pos, 12, 1.2);
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(p);
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
    src.connect(bp); bp.connect(g);
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 78;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
    const og = ctx.createGain(); og.gain.value = 0.5;
    osc.connect(lp); lp.connect(og); og.connect(g);
    src.start(); osc.start();
    g.gain.setTargetAtTime(0.5, ctx.currentTime, 0.5);
    return {
      update(x, y, z, speed) {
        const t = ctx.currentTime;
        if (p.positionX) { p.positionX.setTargetAtTime(x, t, 0.05); p.positionY.setTargetAtTime(y, t, 0.05); p.positionZ.setTargetAtTime(z, t, 0.05); }
        else p.setPosition(x, y, z);
        osc.frequency.setTargetAtTime(72 + speed * 1.6, t, 0.2);
        bp.frequency.setTargetAtTime(480 + speed * 12, t, 0.2);
      },
      stop() {
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(0.0001, t, 0.4);
        setTimeout(() => { try { src.stop(); osc.stop(); p.disconnect(); } catch (e) { /* */ } }, 2500);
      },
    };
  },
};

// ---- 02b_audio ----
// ===================== أصوات إضافية: تعبئة موزونة على الحركة، مدفع الطائرة، السقوط، والانفجار بطبقاته =====================
Object.assign(SFX, {
  // أصوات صاحب اللعبة نفسها، مقسومة على لحظات الحركة في المقطعين: [بداية القطعة، طولها، وقتها]
  RCUT: {
    ak: [[0, 0.5, 0.36, 1], [0.66, 0.5, 0.97, 1.15], [1.2, 0.21, 1.62, 1], [1.42, 0.27, 1.82, 1.1]],
    deagle: [[0, 0.3, 0.12, 1], [0.45, 0.32, 0.26, 0.8], [1.02, 0.22, 0.68, 1.25], [0.78, 0.2, 1.28, 1.6], [1.24, 0.21, 1.5, 1.2]],
  },
  reloadCuts(k) { this.cancelReload(); const nm = 'u_r_' + k; if (!this.has(nm)) { this.reloadSeq(k, 2.2); return; } for (const [off, dur, at, g] of this.RCUT[k]) { const n = this.play(nm, { off, dur, at, gain: g }); if (n) this.reloadNodes.push(n); } },
  pin(at = 0) { this.play('x_tink', { at, gain: 0.55, rate: 1.25 }); this.play('x_tink', { at: at + 0.09, gain: 0.3, rate: 1.7 }); },
  nadeBounce(p) { if (this.ctx) this.play('x_tink', { gain: 0.9, rate: 0.75, dest: this.panner(p, 5, 1.2) }); },
  metal(p, g = 1) { if (this.ctx) this.play('x_metal', { gain: 0.8 * g, rate: rand(0.75, 1.15), dest: this.panner(p, 12, 0.9), rev: 0.2 }); },
  // ===== أصوات صاحب اللعبة: تُشغَّل كما أعطاها، بلا طبقات مضافة ولا صدى ولا تغيير سرعة، وما بدأ منها لا يُقطع حتى ينتهي =====
  RAW: 0.92, tails: [],
  raw(nm, g = 1, p = null, o = {}) {
    if (!this.ctx || !this.rawBus || !this.has(nm)) return null; let dest = this.rawBus;
    if (p) { const cam = Game.camera, q = _v3.copy(p).sub(cam.position), d = q.length() || 1; g *= clamp(1.12 - d / 110, 0.65, 1); if (this.ctx.createStereoPanner) { const s = this.ctx.createStereoPanner(); s.pan.value = clamp(q.dot(_v4.setFromMatrixColumn(cam.matrixWorld, 0)) / d * 0.35, -0.35, 0.35); s.connect(dest); dest = s; } }
    return this.play(nm, Object.assign({ gain: g, dest }, o));
  },
  // صوت القنبلة الذي أعطاه صاحب اللعبة، وحده
  nadeBoom(p) { this.raw('k_nade', 1.2, p); },
  // تدمّر الطائرة: واحد من ثلاثة أصوات عشوائياً، ولا يتكرر الصوت نفسه مرتين متتاليتين
  JET: [['k_jet1', 1.5], ['k_jet2', 1.05], ['k_jet3', 1.4]],
  jetBoom(p) { let k = randInt(0, this.jetI == null ? 2 : 1); if (this.jetI != null && k >= this.jetI) k++; this.jetI = k; this.raw(this.JET[k][0], this.JET[k][1], p); return k; },
  // الأسلحة: لكل ضغطة صوت طلقة كاملة بصداها، ومع استمرار الضغط مقطع الطلقات المتتابعة ثم صداه. step: موضع الطلقة الثانية في المقطع، lag: ما مضى على الطلقة الأخيرة عند أول ملف الصدى
  GUNS: { ak: { one: 'k_ak1', body: 'k_akn', step: 0.105, loop: [2.5314, 3.4854], tail: 'k_akt', lag: 0.05, g: 0.53 }, deagle: { one: 'u_s_deagle', body: 'u_b_deagle', step: 0.15, loop: [0.35, 1.22], tail: 'u_b_deagle', from: 1.24, lag: 0, g: 0.66 } },
  shot(kind, interval = 0.1, pressed = true) {
    const G = this.GUNS[kind]; if (!this.ctx || !G || !this.has(G.one)) return; const now = this.ctx.currentTime, st = this.gun[kind] || (this.gun[kind] = { last: -9, burst: null, interval });
    if (pressed || !this.has(G.body)) {
      this.endBurst(kind); const n = this.raw(G.one, G.g); if (n) { this.tails.push(n); n.onended = () => { const i = this.tails.indexOf(n); if (i >= 0) this.tails.splice(i, 1); }; if (this.tails.length > 30) this.fade(this.tails.shift(), 0.4); }
    } else if (!st.burst) { st.burst = this.raw(G.body, G.g, null, { off: G.step, loop: G.loop }); }
    // احتياط: إن توقفت الطلقات لأي سبب انتهى المقطع وحده
    st.last = now; st.interval = interval; clearTimeout(st.tm); if (st.burst) st.tm = setTimeout(() => this.endBurst(kind), 450);
  },
  // انتهى الضغط أو نفد المخزن: ينتقل المقطع إلى صدى طلقته الأخيرة قبل موعد الطلقة التالية
  endBurst(kind) {
    const st = this.gun[kind], G = this.GUNS[kind]; if (!st || !st.burst || !G) return; const b = st.burst, now = this.ctx.currentTime, at = Math.max(now, st.last + st.interval * 0.85), x = at + 0.035; st.burst = null;
    try { b._g.gain.setValueAtTime(G.g, at); b._g.gain.linearRampToValueAtTime(0.0001, x); b.stop(x + 0.02); } catch (e) { /* */ }
    const t = this.raw(G.tail, G.g, null, { at: at - now, off: (G.from || 0) + Math.max(0, at - st.last - G.lag) }); if (t) { t._g.gain.setValueAtTime(0.0001, at); t._g.gain.linearRampToValueAtTime(G.g, x); }
  },
  stopGuns() { for (const k in this.gun) this.endBurst(k); },
  rocketBoom(p) { if (this.ctx) this.play('x_air', { gain: 0.95, rate: rand(1.1, 1.2), dest: this.panner(p, 14, 0.8), rev: 0.35 }); },
  planeGun(p, gap) {
    if (!this.ctx) return; this.canI = ((this.canI || 0) + 1) % 3; this.play('x_can' + (this.canI + 1), { gain: 0.52, rate: rand(0.93, 1.06), dest: this.panner(p, 17, 0.75), rev: 0.18 });
  },
  loopAt(nm, p, ref, g, len, roll = 1) {
    if (!this.ctx || !this.has(nm)) return null; const pn = this.panner(p, ref, roll), src = this.play(nm, { dest: pn, gain: 0.0001, loop: [0.1, 0.1 + len] }); if (!src) return null; const ctx = this.ctx; src._g.gain.setTargetAtTime(g, ctx.currentTime, 0.25);
    return { src, update: (q, rate) => { const t = ctx.currentTime; if (pn.positionX) { pn.positionX.setTargetAtTime(q.x, t, 0.04); pn.positionY.setTargetAtTime(q.y, t, 0.04); pn.positionZ.setTargetAtTime(q.z, t, 0.04); } else pn.setPosition(q.x, q.y, q.z); if (rate) src.playbackRate.setTargetAtTime(rate, t, 0.1); }, stop: (k = 0.35) => { const t = ctx.currentTime; src._g.gain.cancelScheduledValues(t); src._g.gain.setTargetAtTime(0.0001, t, k); try { src.stop(t + k * 6); } catch (e) { /* */ } } };
  },
  fire(p) { return this.loopAt('x_fire', p, 9, 0.5, 3.0, 1.1); },
  falling(p) { if (!this.ctx || !this.has('x_fall')) return null; const pn = this.panner(p, 24, 0.7), src = this.play('x_fall', { dest: pn, gain: 1.7 }), ctx = this.ctx; return { update: (q, v) => { const t = ctx.currentTime; if (pn.positionX) { pn.positionX.setTargetAtTime(q.x, t, 0.04); pn.positionY.setTargetAtTime(q.y, t, 0.04); pn.positionZ.setTargetAtTime(q.z, t, 0.04); } }, stop: () => { try { const t = ctx.currentTime; src._g.gain.setTargetAtTime(0.0001, t, 0.03); src.stop(t + 0.2); } catch (e) { /* */ } } }; },
  engine(pos) { const l = this.loopAt('x_jet', pos, 15, 0.26, 2.6, 1.0); if (!l) return null; const q = new V3(); return { update: (x, y, z, sp) => l.update(q.set(x, y, z), 0.88 + clamp(sp, 0, 40) * 0.011), stop: () => l.stop(0.12) }; },
  // مسار مستقل لأصوات صاحب اللعبة: إلى الحدّ الأعلى مباشرةً فلا يغيّرها الضغط
  duckInit() { if (this.rawBus || !this.ctx) return; this.rawBus = this.ctx.createGain(); this.rawBus.gain.value = this.enabled ? this.RAW : 0; this.rawBus.connect(this.lim); this.sfxBus.gain.value = 0.62; },
  setEnabled(on) { this.enabled = on; store.set('sound', on); if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(on ? 0.85 : 0, t, 0.05); if (this.rawBus) this.rawBus.gain.setTargetAtTime(on ? this.RAW : 0, t, 0.05); },
  under() { this.nz({ dur: 0.5, type: 'lowpass', f: 300, g: 0.2 }); },
});

// ---- 03c_tex ----
// ===================== صور صغيرة تُرسم عند التحميل: أثر الاحتراق، خيط الدخان، ثقب الرصاصة =====================
const TEX = {};
let MAX_ANISO = 1;
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function makeTextures() {
  const T = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAX_ANISO; return t; }, S = 512;
  { // سواد انفجار: قلب محروق وأشعة رماد متفاوتة
    const c = cnv(S, S), x = c.getContext('2d'); x.translate(S / 2, S / 2);
    let g = x.createRadialGradient(0, 0, 10, 0, 0, S * 0.36); g.addColorStop(0, 'rgba(10,8,7,.96)'); g.addColorStop(0.45, 'rgba(16,13,11,.86)'); g.addColorStop(0.75, 'rgba(26,21,17,.45)'); g.addColorStop(1, 'rgba(30,24,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, S * 0.36, 0, 7); x.fill();
    for (let i = 0; i < 150; i++) { const a = rand(0, 6.283), L = S * rand(0.22, 0.49), w = rand(0.01, 0.055); g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); g.addColorStop(0, 'rgba(14,11,9,.5)'); g.addColorStop(0.6, `rgba(18,14,12,${rand(0.12, 0.4)})`); g.addColorStop(1, 'rgba(20,16,13,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); x.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); x.fill(); }
    for (let i = 0; i < 260; i++) { const a = rand(0, 6.283), r = S * 0.48 * Math.sqrt(Math.random()), k = rand(1, 5); x.fillStyle = `rgba(12,10,8,${rand(0.1, 0.55) * (1 - r / (S * 0.5))})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, k, 0, 7); x.fill(); }
    TEX.burn = T(c);
  }
  { const c = cnv(128, 128), x = c.getContext('2d'); for (let i = 0; i < 40; i++) { const a = rand(0, 6.28), r = rand(0, 34), k = rand(8, 24), g = x.createRadialGradient(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 0, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, k); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } TEX.wisp = T(c); }
  { const c = cnv(128, 128), x = c.getContext('2d'); x.translate(64, 64); let g = x.createRadialGradient(0, 0, 0, 0, 0, 58); g.addColorStop(0, 'rgba(6,5,4,1)'); g.addColorStop(0.2, 'rgba(16,13,10,.98)'); g.addColorStop(0.34, 'rgba(120,108,90,.7)'); g.addColorStop(0.62, 'rgba(140,126,104,.28)'); g.addColorStop(1, 'rgba(140,126,104,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = rand(40, 60); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.strokeStyle = 'rgba(20,16,12,.6)'; for (let i = 0; i < 7; i++) { const a = rand(0, 6.28); x.lineWidth = rand(0.8, 2); x.beginPath(); x.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); x.lineTo(Math.cos(a + 0.2) * 28, Math.sin(a + 0.2) * 28); x.lineTo(Math.cos(a) * rand(34, 54), Math.sin(a) * rand(34, 54)); x.stroke(); } TEX.hole = T(c); }
}

// ---- assets ----
// ===================== تحميل المجسمات (ملفات منفصلة يحفظها المتصفح) =====================
const ASSETS = { sounds: null, vm: null, vmBin: null, vmTex: {}, fx: null, weaponMeta: {"ak": {"name": "ak", "groups": {"mag": {"min": [-0.0144, -0.16, -0.1916], "max": [0.0144, 0.0324, -0.0482], "tris": 2432, "parts": 5}, "body": {"min": [-0.0245, -0.0974, -0.5503], "max": [0.0378, 0.0915, 0.3297], "tris": 14960, "parts": 60}}, "muzzle": [-0.0003, 0.0359, -0.5503], "tris": 17392, "sizeKB": 612}, "deagle": {"name": "deagle", "groups": {"body": {"min": [-0.0211, -0.0809, -0.1665], "max": [0.0163, 0.0702, 0.1035], "tris": 3847, "parts": 9}, "slide": {"min": [-0.0227, 0.0234, -0.136], "max": [0.0227, 0.0703, 0.0794], "tris": 2234, "parts": 4}, "mag": {"min": [-0.0109, -0.0849, 0.0087], "max": [0.0109, 0.043, 0.0756], "tris": 1586, "parts": 1}}, "muzzle": [0, 0.0512, -0.1665], "tris": 7667, "sizeKB": 296}} };
const Assets = {
  weapons: {}, hands: null, loader: null, envMap: null,
  init() { this.loader = new THREE.GLTFLoader(); this.loader.setMeshoptDecoder(THREE.MeshoptDecoder); },
  async get(name, type) {
    for (let k = 0; ; k++) {
      try { const r = await fetch('assets/' + name + '?v=2701010436'); if (!r.ok) throw new Error(r.status); return await r[type || 'arrayBuffer'](); }
      catch (e) { if (k >= 2) throw new Error('تعذّر تنزيل ملفات اللعبة، تأكد من الاتصال ثم أعد المحاولة'); await new Promise((s) => setTimeout(s, 700 * (k + 1))); }
    }
  },
  // صورة بلا أي معالجة من المتصفح (لقطات أنريل فيها ضوء فوق الشفافية، فلا يصح أن تُضرب به)
  async tex(name, o = {}) {
    const b = await this.get(name, 'blob'); let t;
    // تُحفظ الصورة في بطاقة الرسوم وحدها: نسختها في ذاكرة المتصفح تُحذف فور رفعها (كانت تشغل مئات الميغابايت بلا فائدة)
    try { const im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }); t = new THREE.Texture(im); t.flipY = false; t.onUpdate = () => { t.onUpdate = null; im.close(); }; }
    catch (e) { t = await new THREE.TextureLoader().loadAsync(URL.createObjectURL(b)); }
    t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.anisotropy = o.aniso || 1; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
  },
  FXN: ['boomA', 'boomB', 'column', 'flames', 'dust', 'puff', 'flash'],
  async loadCore(onProgress) {
    let done = 0; const list = ['ak.glb', 'deagle.glb', 'jet.glb', 'board.glb', 'grenade.glb', 'vm.bin'], tx = ['glove_c', 'glove_n', 'glove_o', 'arm_c', 'arm_n', 'arm_o'];
    const tick = (x) => { onProgress(++done / (list.length + tx.length + this.FXN.length + 3 + World.files.length + 3)); return x; };
    const R = await Promise.all([...list.map((n) => this.get(n).then(tick)), this.get('vm.json', 'json').then(tick), this.get('sounds.json', 'json').then(tick), this.get('fx/fx.json', 'json').then(tick),
      ...tx.map((n) => this.tex('tex_' + n + '.webp', { srgb: n.endsWith('_c'), aniso: 4 }).then((t) => { ASSETS.vmTex[n] = t; tick(); })), ...this.FXN.map((n) => this.tex('fx/' + n + '_s.webp', { mip: n !== 'puff' }).then((t) => { TEXTURE_FX[n] = t; tick(); })), World.load(tick)]);
    const [ak, de, jet, board, nade, vb, vm, snd, fx] = R; ASSETS.vmBin = vb; ASSETS.vm = vm; ASSETS.sounds = snd; ASSETS.fx = fx;
    const P = (b) => this.loader.parseAsync(b, '').then((g) => g.scene), S = []; for (const b of [ak, de, jet, board, nade]) S.push(await P(b));
    this.weapons.ak = this.prepWeapon('ak', S[0], ASSETS.weaponMeta.ak); this.weapons.deagle = this.prepWeapon('deagle', S[1], ASSETS.weaponMeta.deagle); this.jet = S[2]; this.board = S[3]; this.nade = S[4]; this.nade.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  },
  // الحاسوب: تُستبدل اللقطات بنسخها الكاملة الدقة بعد بدء اللعب دون أن ينتظر اللاعب
  async loadBig() { await World.loadBig(); for (const n of this.FXN) try { const t = await this.tex('fx/' + n + '.webp', { mip: n !== 'puff' }), old = TEXTURE_FX[n]; Game.renderer.initTexture(t); TEXTURE_FX[n] = t; if (n === 'puff') FX.puffs.mat.uniforms.map.value = t; setTimeout(() => old.dispose(), 9000); } catch (e) { return; } },
  // كل جزء متحرك (المخزن، الأقسام) يوضع داخل مجموعة محايدة لتحريكه بسهولة
  prepWeapon(key, scene, meta) {
    const root = new THREE.Group(); root.name = key;
    const parts = {};
    const src = scene.getObjectByName(key) || scene;
    const nodes = [];
    src.traverse((o) => { if (o.isMesh) nodes.push(o); });
    for (const m of nodes) {
      // اسم المجموعة: اسم العقدة التي تحمل الشبكة (body, mag, slide, bolt, lever)
      let n = m; while (n && !(meta.groups[n.name])) n = n.parent;
      const gname = n ? n.name : 'body';
      if (!parts[gname]) { parts[gname] = new THREE.Group(); parts[gname].name = gname; root.add(parts[gname]); }
      m.updateWorldMatrix(true, false);
      const holder = parts[gname];
      const mm = m.clone(false); mm.matrix.copy(m.matrixWorld); mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
      mm.name = gname + '_m'; mm.frustumCulled = false; mm.castShadow = false; mm.receiveShadow = false;
      if (mm.material) { mm.material.envMapIntensity = 1.0; mm.material.side = THREE.FrontSide; }
      holder.add(mm);
    }
    return { root, meta, parts: Object.keys(parts) };
  },
  weaponInstance(key) {
    const tpl = this.weapons[key];
    const root = tpl.root.clone(true);
    const parts = {}; for (const p of tpl.parts) parts[p] = root.getObjectByName(p);
    return { root, parts, meta: tpl.meta };
  },
};

// ---- 04_world ----
// ===================== خريطة «ساحة المطار»: قاعدة جوية صحراوية. سماء مصوّرة، وأرض بثلاث خامات حقيقية، وضوء وظلال محسوبة مسبقاً =====================
const SUN_DIR = new V3(-0.479, 0.742, 0.469).normalize();
const SUN_COL = new THREE.Color(1, 0.93, 0.8), SUN_E = 6.0;
const WORLD = { colliders: [], bounds: null, spawn: { x: 0, z: 6, yaw: 0 }, playCenter: { x: 0, z: 0 } };
const Airbase = {
  name: 'ساحة المطار', T: {}, U: null,
  files: ['sky', 'props_c', 'props_n', 'lm_props', 'lm_ground', 'macro_c', 'macro_m', 'g_sand_c', 'g_sand_n', 'g_grav_c', 'g_grav_n', 'g_asph_c', 'g_asph_n'],
  opt(n) { const g = n.startsWith('g_'); return { mip: n !== 'sky', aniso: g || n.startsWith('macro') ? MAX_ANISO : n.startsWith('props') ? 4 : 1, repeat: g }; },
  async load(tick) {
    const R = await Promise.all([Assets.get('w/near.glb').then(tick), Assets.get('w/far.glb').then(tick), Assets.get('w/col.json', 'json').then(tick), ...this.files.map((n) => Assets.tex(`w/${n}_s.webp`, this.opt(n)).then((t) => { this.T[n] = t; tick(); }))]);
    this.glb = []; for (const b of R.slice(0, 2)) this.glb.push((await Assets.loader.parseAsync(b, '')).scene);
    for (const c of R[2]) WORLD.colliders.push(c[0] === 'c' ? { cyl: true, x: c[1], z: c[2], r: c[3], y0: c[4], y1: c[5], minX: c[1] - c[3], maxX: c[1] + c[3], minZ: c[2] - c[3], maxZ: c[2] + c[3], minY: c[4], maxY: c[5] } : { minX: c[0], maxX: c[1], minY: c[2], maxY: c[3], minZ: c[4], maxZ: c[5], tag: c[6] });
  },
  // النسخ الكاملة الدقة تحلّ محل الصغيرة بعد بدء اللعب
  async loadBig() { for (const n of this.files) try { const t = await Assets.tex(`w/${n}.webp`, this.opt(n)), o = this.T[n]; Game.renderer.initTexture(t); this.T[n] = t; this.U[n].value = t; o.dispose(); } catch (e) { return; } },
  // ضوء الشمس × ظلها المحسوب، وضوء السماء والارتداد من الخريطة الضوئية
  lit(sh, lm) {
    const L = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= wLM.a;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', 'vec4 wLM = ' + lm + '; wLM.rgb = pow(wLM.rgb, vec3(2.2)) * 0.8;\n' + L)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance = vec3(0.0); irradiance = wLM.rgb * 3.14159; radiance *= clamp(dot(wLM.rgb, vec3(1.1)), 0.05, 1.0);');
  },
  async init(scene, renderer) {
    this.scene = scene; const T = this.T, U = this.U = {}; for (const n of this.files) U[n] = { value: T[n] };
    // ---- السماء والتلال: كرة ترافق اللاعب
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { map: U.sky, sun: { value: SUN_DIR }, hor: { value: new THREE.Color(0.83, 0.656, 0.483) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 sun, hor; varying vec3 vD; void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, (el + 2.0) / 92.0);
        vec3 c = pow(texture2D(map, vec2(uv.x, clamp(uv.y, 0.002, 0.999))).rgb, vec3(2.2)) * 1.6; c = mix(hor, c, smoothstep(-2.0, -1.2, el)); float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.9, 0.72) * (pow(s, 2200.0) * 26.0 + pow(s, 90.0) * 0.55 + pow(s, 9.0) * 0.08); gl_FragColor = vec4(c, 1.0); ${Post.on ? '' : 'gl_FragColor.rgb = pow(clamp(c / (0.35 + c * 0.75), 0.0, 1.0), vec3(1.0 / 2.2));'} }` }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); WORLD.sky = sky;
    // انعكاسات البيئة من السماء نفسها ومن رمل مضاء
    const es = new THREE.Scene(), s2 = sky.clone(); s2.material = sky.material.clone(); s2.material.uniforms.map = U.sky; s2.material.fragmentShader = s2.material.fragmentShader.replace('pow(s, 2200.0) * 26.0', '0.0'); es.add(s2); const gd = new THREE.Mesh(new THREE.CircleGeometry(300, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.80, 0.61, 0.41), toneMapped: false })); gd.rotation.x = -Math.PI / 2; gd.position.y = -1.6; es.add(gd);
    const pm = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; WORLD.env = pm.fromScene(es, 0.02, 0.1, 900).texture; renderer.toneMapping = tm; scene.environment = WORLD.env; scene.environmentIntensity = 1.0;
    // ---- الضوء
    const sun = this.sun = new THREE.DirectionalLight(SUN_COL, SUN_E); sun.position.copy(SUN_DIR).multiplyScalar(60); scene.add(sun, sun.target);
    // ---- الأرض
    const gm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    gm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uMac: U.macro_c, uMsk: U.macro_m, uLM: U.lm_ground, sC: U.g_sand_c, sN: U.g_sand_n, gC: U.g_grav_c, gN: U.g_grav_n, aC: U.g_asph_c, aN: U.g_asph_n, fogC: FOGU.fogC, fogK: FOGU.fogK });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uMac, uMsk, uLM, sC, sN, gC, gN, aC, aN; uniform vec3 fogC; uniform float fogK;')
        .replace('#include <map_fragment>', `vec2 P = vWP.xz; vec2 mu = vec2(P.x / 200.0 + 0.5, 0.5 - (P.y + 16.0) / 200.0); vec4 msk = texture2D(uMsk, mu); vec3 mac = pow(texture2D(uMac, mu).rgb, vec3(2.2));
          vec2 em = abs(mu - 0.5); float ed = smoothstep(0.455, 0.498, max(em.x, em.y)); mac = mix(mac, vec3(0.552, 0.425, 0.288), ed); msk = mix(msk, vec4(0.0), ed); if (max(em.x, em.y) > 0.5) { mac = vec3(0.552, 0.425, 0.288); msk = vec4(0.0); }
          { float w = texture2D(sN, P * 0.0041).b * 0.6 + texture2D(sC, P.yx * 0.0013 + 0.37).g; mac *= mix(1.0, 0.72 + 0.42 * w, ed + step(0.5, max(em.x, em.y)) * (1.0 - ed)); msk.g = max(msk.g, smoothstep(0.55, 0.9, w) * 0.7 * ed); }
          vec2 q1 = P * 0.42, q2 = mat2(0.8, -0.6, 0.6, 0.8) * P * 0.097; vec4 snA = texture2D(sN, q1), grA = texture2D(gN, P * 0.31), asA = texture2D(aN, P * 0.27);
          vec3 dS = pow(texture2D(sC, q1).rgb, vec3(2.2)) * (0.55 + 0.9 * pow(texture2D(sC, q2).g, 2.2)), dG = pow(texture2D(gC, P * 0.31).rgb, vec3(2.2)), dA = pow(texture2D(aC, P * 0.27).rgb, vec3(2.2));
          float gk = smoothstep(0.32, 0.62, msk.g * 0.75 + (grA.b - 0.5) * 0.9), ak = smoothstep(0.30, 0.70, msk.r + (snA.b - 0.4) * 0.35);
          vec3 det = mix(mix(dS, dG, gk), dA, ak) * 2.0; diffuseColor.rgb = mac * det;
          vec2 nxy = mix(mix((snA.xy * 2.0 - 1.0) * 1.1, (grA.xy * 2.0 - 1.0) * 1.25, gk), (asA.xy * 2.0 - 1.0) * 0.9, ak);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.97, 0.80, ak);')
        .replace('#include <normal_fragment_maps>', 'vec3 nW = normalize(vec3(nxy.x, 1.0, nxy.y)); normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, 1.0 - exp(-length(vViewPosition) * fogK));');
      this.lit(sh, 'texture2D(uLM, vec2((vWP.x + 44.0) / 88.0, (28.0 - vWP.z) / 88.0)); { vec2 le = smoothstep(vec2(0.0), vec2(0.03), 0.5 - abs(vec2((vWP.x + 44.0) / 88.0, (28.0 - vWP.z) / 88.0) - 0.5)); wLM = mix(vec4(0.70, 0.735, 0.86, 1.0), wLM, le.x * le.y); }');
    };
    const gg = new THREE.CircleGeometry(420, 72); gg.rotateX(-Math.PI / 2); const ground = this.ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.renderOrder = -2; scene.add(ground);
    // ---- المباني والسواتر
    const pmat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    pmat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uC: U.props_c, uN: U.props_n, uLM: U.lm_props, fogC: FOGU.fogC, fogK: FOGU.fogK });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; varying vec2 vA, vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = vec2(uv.x, 1.0 - uv.y); vL = vec2(uv1.x, 1.0 - uv1.y);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA, vL; uniform sampler2D uC, uN, uLM; uniform vec3 fogC; uniform float fogK;')
        .replace('#include <map_fragment>', 'diffuseColor.rgb = pow(texture2D(uC, vA).rgb, vec3(2.2)); vec3 pn = texture2D(uN, vA).rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(pn.b, 0.08, 1.0);')
        .replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vA), s1 = dFdy(vA); vec3 a = cross(q1, normal), b = cross(normal, q0); vec3 Tg = a * s0.x + b * s1.x, Bg = a * s0.y + b * s1.y; float d = max(dot(Tg, Tg), dot(Bg, Bg)); float k = d == 0.0 ? 0.0 : inversesqrt(d); vec2 m = (pn.xy * 2.0 - 1.0); normal = normalize(Tg * m.x * k + Bg * m.y * k + normal * sqrt(max(0.05, 1.0 - dot(m, m)))); }`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, 1.0 - exp(-length(vViewPosition) * fogK));');
      this.lit(sh, 'texture2D(uLM, vL)');
    };
    this.props = []; for (const g of this.glb) { g.traverse((o) => { if (o.isMesh) { o.material = pmat; o.receiveShadow = true; o.castShadow = false; o.matrixAutoUpdate = true; this.props.push(o); } }); scene.add(g); }
    this.scatter(scene);
    if (Game.quality === 'high') { // ظلال الطائرات على الأرض
      sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 10; c.far = 140; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; renderer.shadowMap.autoUpdate = true;
    }
  },
  // أحجار وشجيرات يابسة متناثرة خارج الأرض المرصوفة
  scatter(scene) {
    let seed = 71; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + (b - a) * R();
    const free = (x, z) => { if (Math.abs(x) < 24 && z > -16 && z < 22.5) return false; if (z < -23 && z > -55) return false; if (z < -58 && z > -76 && x > -62 && x < 42) return false; for (const c of WORLD.colliders) if (c.tag !== 'invisible' && x > c.minX - 0.8 && x < c.maxX + 0.8 && z > c.minZ - 0.8 && z < c.maxZ + 0.8) return false; return true; };
    // حجر: كرة مشوّهة بضجيج، ثلاثة أشكال
    const lit = { color: 0xffffff, roughness: 0.95 }, D = new THREE.Object3D();
    for (let k = 0; k < 3; k++) {
      const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, h = [rr(0, 9), rr(0, 9), rr(0, 9)], C = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { const v = _v1.fromBufferAttribute(P, i), n = 1 + 0.24 * Math.sin(v.x * 3.1 + h[0]) * Math.sin(v.y * 2.7 + h[1]) + 0.16 * Math.sin(v.z * 5.3 + h[2] + v.x * 2) + 0.07 * Math.sin(v.y * 11 + v.z * 9); v.multiplyScalar(n); v.y *= 0.62; if (v.y < -0.12) v.y = -0.12; P.setXYZ(i, v.x, v.y, v.z); const s = 0.78 + 0.3 * Math.sin(v.y * 14 + v.x * 3) * 0.3 + v.y * 0.32; C[i * 3] = 0.43 * s; C[i * 3 + 1] = 0.335 * s; C[i * 3 + 2] = 0.235 * s; }
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const N = Game.quality === 'high' ? 90 : 45, m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, flatShading: true }, lit)), N); let c = 0, t = 0;
      while (c < N && t++ < 3000) { const a = rr(0, 6.283), d = 16 + 66 * Math.sqrt(R()), x = Math.cos(a) * d, z = -8 + Math.sin(a) * d; if (!free(x, z)) continue; const s = Math.pow(R(), 3.2) * 0.62 + 0.07; D.position.set(x, 0, z); D.rotation.set(rr(-0.2, 0.2), rr(0, 6.28), rr(-0.2, 0.2)); D.scale.set(s, s * rr(0.7, 1.1), s * rr(0.7, 1.2)); D.updateMatrix(); m.setMatrixAt(c++, D.matrix); }
      m.count = c; m.frustumCulled = false; scene.add(m);
    }
    // شجيرة صحراوية: أغصان يابسة مرسومة على ألواح متقاطعة
    const S = 512, c = cnv(S, S), x = c.getContext('2d'); x.lineCap = 'round';
    const br = (X, Y, a, L, w, dep) => { if (dep > 6 || L < 5) return; const X1 = X + Math.cos(a) * L, Y1 = Y + Math.sin(a) * L, l = rr(0, 1); x.strokeStyle = dep < 3 ? `rgb(${96 + l * 24},${76 + l * 20},${50 + l * 14})` : `rgb(${128 + l * 40},${116 + l * 34},${66 + l * 24})`; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo((X + X1) / 2 + rr(-6, 6), (Y + Y1) / 2 + rr(-6, 6), X1, Y1); x.stroke(); const n = dep < 2 ? 3 : R() < 0.75 ? 2 : 3; for (let i = 0; i < n; i++) br(X1, Y1, a + rr(-0.62, 0.62), L * rr(0.66, 0.9), w * 0.68, dep + 1); if (dep > 3) for (let i = 0; i < 3; i++) { x.fillStyle = `rgb(${120 + rr(0, 45)},${116 + rr(0, 36)},${64 + rr(0, 22)})`; x.beginPath(); x.ellipse(X1 + rr(-7, 7), Y1 + rr(-7, 7), rr(2, 5.5), rr(1.2, 2.4), rr(0, 3), 0, 7); x.fill(); } };
    for (let i = 0; i < 11; i++) br(S / 2 + rr(-26, 26), S - 6, -Math.PI / 2 + rr(-1.02, 1.02), rr(56, 96), rr(3.5, 6), 0);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const pg = [0, 1, 2].map((i) => { const g = new THREE.PlaneGeometry(1.5, 1.15); g.translate(0, 0.53, 0); g.rotateY(i * Math.PI / 3); const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); return g; }), bg = THREE.mergeGeometries(pg), N = Game.quality === 'high' ? 170 : 80, bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1 }), N); let n = 0, t = 0;
    while (n < N && t++ < 4000) { const a = rr(0, 6.283), d = 20 + 78 * Math.sqrt(R()), X = Math.cos(a) * d, Z = -8 + Math.sin(a) * d; if (!free(X, Z)) continue; const s = rr(0.45, 1.15); D.position.set(X, -0.03, Z); D.rotation.set(0, rr(0, 6.28), 0); D.scale.set(s, s * rr(0.7, 1.05), s); D.updateMatrix(); bm.setMatrixAt(n++, D.matrix); } bm.count = n; bm.frustumCulled = false; scene.add(bm);
  },
  update(dt) {
    if (this.sun.castShadow) { const p = Planes.list.length ? Planes.list[Planes.list.length - 1].pos : null, t = this.sun.target.position; if (p) t.set(p.x + 6, 0, p.z - 6); else t.set(0, 0, -12); this.sun.position.copy(t).addScaledVector(SUN_DIR, 70); }
    // غبار خفيف يسوقه الهواء على سطح الأرض
    this.dT = (this.dT || 0) - dt; if (this.dT <= 0 && FX.puffs) { this.dT = rand(0.5, 1.1); const a = rand(0, 6.28), d = rand(12, 30); FX.puffs.spawn({ x: Player.pos.x + Math.cos(a) * d - 6, y: rand(0.2, 0.5), z: Player.pos.z + Math.sin(a) * d, vx: rand(1.6, 3.2), vy: 0.05, vz: rand(-0.4, 0.4), s0: rand(1.4, 2.4), s1: rand(4, 6.5), life: rand(3, 5), c: [0.52, 0.42, 0.3], a: 0.085, fi: 1.4 }); }
  },
};
function worldRaycast(o, d, maxT) {
  let best = null;
  const cols = WORLD.colliders;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (c.tag === 'invisible') continue;
    const r = c.cyl ? rayCylinder(o.x, o.y, o.z, d.x, d.y, d.z, c, maxT) : rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, c, maxT);
    if (r && (!best || r.t < best.t)) { best = r; maxT = r.t; }
  }
  // الأرض
  if (d.y < -1e-6) {
    const t = -o.y / d.y;
    if (t > 0 && t < maxT && (!best || t < best.t)) best = { t, nx: 0, ny: 1, nz: 0, ground: true };
  }
  return best;
}


// ---- 04b_town ----
// ===================== خريطة «الحي القديم»: بُنيت في أنريل بخامات حقيقية وصُوّرت جداراً جداراً، وهنا تُلبس الصور مجسماً خفيفاً =====================
const Town = {
  name: 'الحي القديم', T: {}, U: null, K: 1.7, REF: [1.5, 1.7, 2],
  files: ['sky', 'city', 'sheet0', 'sheet1', 'sheet2', 'ground', 'groundf', 'gw', 'bills'],
  opt(n) { return { aniso: n === 'sky' || n === 'bills' ? 1 : MAX_ANISO, mip: n !== 'sky' }; },
  async load(tick) {
    const R = await Promise.all([Assets.get('t/town.glb').then(tick), Assets.get('t/town.json', 'json').then(tick), Assets.get('t/det_s.webp', 'blob').then((b) => this.grain(b, 512)).then(tick), ...this.files.map((n) => Assets.tex(`t/${n}_s.webp`, this.opt(n)).then((t) => { this.T[n] = t; tick(); }))]);
    this.glb = (await Assets.loader.parseAsync(R[0], '')).scene; this.J = R[1]; this.T.det = R[2]; Object.assign(WORLD.spawn, this.J.spawn); Object.assign(WORLD.playCenter, this.J.center);
    for (const c of this.J.col) WORLD.colliders.push(c[0] === 'c' ? { cyl: true, x: c[1], z: c[2], r: c[3], y0: c[4], y1: c[5], minX: c[1] - c[3], maxX: c[1] + c[3], minZ: c[2] - c[3], maxZ: c[2] + c[3], minY: c[4], maxY: c[5] } : { minX: c[0], maxX: c[1], minY: c[2], maxY: c[3], minZ: c[4], maxZ: c[5], tag: c[6] });
    WORLD.shadeAt = (p) => this.shade(p); WORLD.floorAt = (x, z) => Planes.heightAt(x, z); // ارتفاع سطح البيت في الموضع، أو صفر في الشارع
  },
  // حبيبات الخامات الحقيقية (تسع خامات) في طبقات، تزيد حدة الصور عند الاقتراب
  async grain(blob, n) {
    const im = await createImageBitmap(blob, { colorSpaceConversion: 'none' }), c = cnv(n * 3, n * 3), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n * 3, n * 3);
    const out = new Uint8Array(n * n * 9); for (let i = 0; i < 9; i++) { const d = x.getImageData((i % 3) * n, ((i / 3) | 0) * n, n, n).data; for (let k = 0, o = i * n * n; k < n * n; k++) out[o + k] = d[k * 4]; }
    const t = new THREE.DataArrayTexture(out, n, n, 9); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  },
  async loadBig() {
    for (const n of this.files) try { const t = await Assets.tex(`t/${n}.webp`, this.opt(n)), o = this.T[n]; Game.renderer.initTexture(t); this.T[n] = t; this.U[n].value = t; o.dispose(); } catch (e) { return; }
    try { const t = await this.grain(await Assets.get('t/det.webp', 'blob'), 1024), o = this.T.det; Game.renderer.initTexture(t); this.T.det = t; this.U.det.value = t; o.dispose(); } catch (e) { /* */ }
  },
  // الصورة فيها ضوء الشمس والسماء كما صُوّرت، ولا نضيف إلا وميض الانفجارات وظل الطائرات
  photo(sh, map) {
    Object.assign(sh.uniforms, { uDet: this.U.det, uT: this.U.time, fogC: FOGU.fogC, fogK: FOGU.fogK });
    let L = THREE.ShaderChunk.lights_fragment_begin; const a = L.indexOf('getDirectionalLightInfo( directionalLight, directLight );'), b = L.indexOf('RE_Direct(', a);
    L = L.slice(0, a) + 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color = vec3(1.0);' + L.slice(a + 'getDirectionalLightInfo( directionalLight, directLight );'.length, b) + 'dynS = min(dynS, directLight.color.r); directLight.color = vec3(0.0); ' + L.slice(b);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uDet; uniform vec3 fogC; uniform float fogK, uT; varying vec3 vWP; float dynS = 1.0;')
      .replace('#include <map_fragment>', map + `\n diffuseColor.rgb = lit * 0.40;`).replace('#include <lights_fragment_begin>', L)
      .replace('#include <opaque_fragment>', `outgoingLight = reflectedLight.directDiffuse + lit * (1.0 - (1.0 - dynS) * sunV * 0.70);\n#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, 1.0 - exp(-length(vViewPosition) * fogK));`);
  },
  async init(scene, renderer) {
    this.scene = scene; const T = this.T, U = this.U = { time: { value: 0 }, det: { value: T.det }, eye: { value: new V3() } }; for (const n of this.files) U[n] = { value: T[n] };
    FOGU.fogC.value.setRGB(0.80, 0.76, 0.70); FOGU.fogK.value = 0.0011; const K = this.K.toFixed(2);
    // ---- السماء: صورة حقيقية، شمسها في موضع شمس اللعبة نفسه
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { map: U.sky, sun: { value: SUN_DIR } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec3 vD; void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, clamp((el + 2.0) / 92.0, 0.002, 0.998));
        // تنعيم زرقة السماء الصافية (تزول مربعات ضغط الصورة)
        float h = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853, q = 0.35 + 0.65 * fract(h * 7.31); vec2 o = vec2(cos(h), sin(h)) * q; vec3 e0 = texture2D(map, uv).rgb, e1 = (texture2D(map, uv + o * vec2(0.0045, 0.016)).rgb + texture2D(map, uv - o * vec2(0.0045, 0.016)).rgb + texture2D(map, uv + vec2(o.y, -o.x) * vec2(0.0030, 0.0105)).rgb + texture2D(map, uv - vec2(o.y, -o.x) * vec2(0.0030, 0.0105)).rgb) * 0.25; vec3 df = abs(e1 - e0); e0 = mix(e1, e0, smoothstep(0.010, 0.022, max(df.r, max(df.g, df.b))));
        vec3 c = pow(e0, vec3(2.2)) * 2.6; float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.92, 0.76) * (pow(s, 2600.0) * 22.0 + pow(s, 110.0) * 0.35); gl_FragColor = vec4(c, 1.0); ${Post.on ? '' : 'gl_FragColor.rgb = pow(clamp(c / (0.35 + c * 0.75), 0.0, 1.0), vec3(1.0 / 2.2));'} }` }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); WORLD.sky = sky;
    const es = new THREE.Scene(), s2 = sky.clone(); s2.material = sky.material.clone(); s2.material.uniforms.map = U.sky; s2.material.fragmentShader = s2.material.fragmentShader.replace('pow(s, 2600.0) * 22.0', '0.0'); es.add(s2);
    const gd = new THREE.Mesh(new THREE.CircleGeometry(300, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.70, 0.55, 0.38), toneMapped: false })); gd.rotation.x = -Math.PI / 2; gd.position.y = -1.6; es.add(gd);
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 11, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.46, 0.36, 0.25), side: THREE.BackSide, toneMapped: false })); rg.position.y = 3; es.add(rg);
    const pm = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; WORLD.env = pm.fromScene(es, 0.02, 0.1, 900).texture; renderer.toneMapping = tm; scene.environment = WORLD.env; scene.environmentIntensity = 1.0;
    // ---- بقية المدينة: صورة دائرية من أنريل على أسطوانة بعيدة
    const R = 74, y0 = this.REF[1] + R * Math.tan(this.J.city[0] * DEG), y1 = this.REF[1] + R * Math.tan(this.J.city[1] * DEG), cg = new THREE.CylinderGeometry(R, R, y1 - y0, 96, 1, true); cg.translate(this.REF[0], (y0 + y1) / 2, this.REF[2]);
    const city = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: U.city, ref: { value: new V3(...this.REF) }, el: { value: new THREE.Vector2(...this.J.city) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 ref; uniform vec2 el; varying vec3 vP; void main(){ vec3 d = vP - ref; float u = atan(d.z, d.x) / 6.2831853 + 0.5, e = atan(d.y, length(d.xz)) * 57.29578, u2 = fract(u + 0.5) - 0.5; vec2 q = vec2(u, (e - el.x) / (el.y - el.x)); vec4 c = textureGrad(map, q, vec2(abs(dFdx(u)) < abs(dFdx(u2)) ? dFdx(u) : dFdx(u2), dFdx(q.y)), vec2(abs(dFdy(u)) < abs(dFdy(u2)) ? dFdy(u) : dFdy(u2), dFdy(q.y))); c.rgb = pow(c.rgb, vec3(2.2)) * ${K}; gl_FragColor = vec4(c.rgb * c.a, c.a); }` }));
    city.renderOrder = -9; city.frustumCulled = false; scene.add(city);
    // ---- الضوء: للطائرات والحطام، وظلها على الأرض والجدران
    const sun = this.sun = new THREE.DirectionalLight(SUN_COL, SUN_E); sun.position.copy(SUN_DIR).multiplyScalar(60); scene.add(sun, sun.target);
    // ---- الأرض
    const [N0, N1, M0, M1] = this.J.near, [X0, X1, Z0, Z1] = this.J.ground, gm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    gm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uG: U.ground, uF: U.groundf, uW: U.gw }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;'); sh.fragmentShader = 'uniform sampler2D uG, uF, uW;\n' + sh.fragmentShader;
      this.photo(sh, `vec2 gu = (vWP.xz - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(X1 - X0).toFixed(1)}, ${(Z1 - Z0).toFixed(1)}); gu.y = 1.0 - gu.y; vec2 nu = (vWP.xz - vec2(${N0.toFixed(1)}, ${M0.toFixed(1)})) / vec2(${(N1 - N0).toFixed(1)}, ${(M1 - M0).toFixed(1)}), ne = min(nu, 1.0 - nu); nu.y = 1.0 - nu.y; vec4 ph = mix(texture2D(uF, gu), texture2D(uG, nu), smoothstep(0.0, 0.04, min(ne.x, ne.y))); vec3 w = texture2D(uW, gu).rgb; vec3 lit = pow(ph.rgb, vec3(2.2)) * ${K}; float sunV = ph.a; { vec2 p = vWP.xz; float d = mix(mix(texture(uDet, vec3(p * 0.48, 6.0)).r, texture(uDet, vec3(p * 0.40, 7.0)).r, w.g), texture(uDet, vec3(p * 0.25, 8.0)).r, w.r); lit *= mix(1.0, d * 2.0, 0.9); }`);
    };
    const gg = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0); gg.rotateX(-Math.PI / 2); gg.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const ground = this.ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.renderOrder = -2; scene.add(ground);
    // ---- المباني والأغراض
    this.props = []; const mats = [0, 1, 2].map((i) => {
      const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { uS: U['sheet' + i] });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; attribute vec4 color; uniform float uT; varying vec2 vA, vDu; varying float vL; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = uv; vDu = uv1 * 64.0; vL = floor(color.r * 255.0 + 0.5); vWP = (modelMatrix * vec4(position, 1.0)).xyz; if (vL > 11.5) { float k = clamp(1.0 - vDu.y / 0.9, 0.0, 1.0); transformed += (vec3(0.05, 0.0, 0.035) * sin(uT * 1.7 + vWP.x * 2.3 + vWP.z * 1.9 + vDu.y * 2.0) + vec3(0.02, 0.0, 0.03) * sin(uT * 3.9 + vWP.z * 5.0)) * k / length(modelMatrix[0].xyz); }');
        sh.uniforms.uT = U.time; sh.fragmentShader = 'uniform sampler2D uS; varying vec2 vA, vDu; varying float vL;\nconst vec2 DS[9] = vec2[9](vec2(0.0), vec2(0.0, 0.33333), vec2(1.0, 0.5), vec2(2.0, 0.45454), vec2(3.0, 0.52632), vec2(4.0, 0.25), vec2(3.0, 0.58824), vec2(3.0, 0.6), vec2(5.0, 0.65));\n' + sh.fragmentShader;
        this.photo(sh, `vec4 ph = texture2D(uS, vA); vec3 lit = pow(ph.rgb, vec3(2.2)) * ${K}; float sunV = ph.a; { int l = int(vL + 0.5); vec2 g = l > 0 && l < 9 ? DS[l] : vec2(0.0); float d = texture(uDet, vec3(vec2(vDu.x, 1.0 - vDu.y) * max(g.y, 0.3), g.x)).r; if (g.y > 0.0) lit *= mix(1.0, d * 2.0, 0.85); }`);
      };
      return m;
    });
    this.glb.traverse((o) => { if (o.isMesh) this.props.push(o); }); this.props.forEach((o) => { o.material = mats[+(/s([0-2])$/.exec(o.name) || /s([0-2])$/.exec(o.parent.name))[1]]; o.receiveShadow = true; o.castShadow = false; o.frustumCulled = false; }); scene.add(this.glb);
    // ---- النخيل والأعشاب: صورة كل نبتة في مكانها، تستدير نحو اللاعب وتتمايل قليلاً
    const bl = this.J.bills, n = bl.length, P = new Float32Array(n * 12), Q = new Float32Array(n * 12), V = new Float32Array(n * 8), I = [];
    bl.forEach((b, i) => { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([a, h], k) => { const o = i * 4 + k; P.set([b.x, b.y || 0, b.z], o * 3); Q.set([(b.cx || 0) + a * b.w / 2, b.y0 + h * b.h, b.sway], o * 3); V.set([a < 0 ? b.u[0] : b.u[2], h ? b.u[3] : b.u[1]], o * 2); }); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('q', new THREE.BufferAttribute(Q, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(V, 2)); bg.setIndex(I);
    const bm = this.bills = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: U.bills, eye: U.eye, uT: U.time },
      vertexShader: 'attribute vec3 q; uniform vec3 eye; uniform float uT; varying vec2 vU; void main(){ vU = uv; vec2 d = normalize(eye.xz - position.xz); vec3 r = vec3(d.y, 0.0, -d.x); float s = q.z * (sin(uT * 1.1 + position.x) + 0.5 * sin(uT * 2.7 + position.z)); vec3 p = position + r * (q.x + s * q.y * q.y * 0.01) + vec3(0.0, q.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform sampler2D map; varying vec2 vU; void main(){ vec4 c = texture2D(map, vU); if (c.a < 0.01) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)) * ${K} * c.a, c.a); }` })); bm.frustumCulled = false; bm.renderOrder = -8; scene.add(bm);
    if (Game.quality === 'high') { sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 10; c.far = 140; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; renderer.shadowMap.autoUpdate = true; }
  },
  // هل اللاعب في ظل مبنى؟ لتخفت شمس السلاح واليدين معه
  shade(p) { const now = performance.now(); if (!(now - (this.shT || 0) < 160)) { this.shT = now; const h = worldRaycast(_v1.set(p.x, p.y + 1.5, p.z).clone(), SUN_DIR, 60); this.shV = h && !h.ground ? 1 : 0; } return this.shV || 0; },
  update(dt) {
    this.U.time.value += dt; this.U.eye.value.copy(Game.camera.position);
    if (this.sun.castShadow) { const p = Planes.list.length ? Planes.list[Planes.list.length - 1].pos : null, t = this.sun.target.position; if (p) t.set(p.x + 6, 0, p.z - 6); else t.set(0, 0, -12); this.sun.position.copy(t).addScaledVector(SUN_DIR, 70); }
    this.dT = (this.dT || 0) - dt; if (this.dT <= 0 && FX.puffs) { this.dT = rand(0.9, 1.8); FX.puffs.spawn({ x: Player.pos.x + rand(-14, 8), y: rand(0.15, 0.4), z: Player.pos.z + rand(-16, 6), vx: rand(1.0, 2.2), vy: 0.05, vz: rand(-0.3, 0.3), s0: rand(1.0, 1.8), s1: rand(3, 4.6), life: rand(3, 5), c: [0.62, 0.51, 0.37], a: 0.07, fi: 1.4 }); }
  },
};

// ---- 04c_maps ----
// ===================== الخريطتان: يختار اللاعب واحدة من شاشة البداية فتُحمّل وحدها =====================
const GMAPS = { town: Town, base: Airbase };
const World = (() => { const q = /[?&]map=(\w+)/.exec(location.search), k = q && GMAPS[q[1]] ? q[1] : store.get('map', 'town'), key = GMAPS[k] ? k : 'town'; GMAPS[key].key = key; document.documentElement.dataset.map = key; return GMAPS[key]; })();
function pickMap(k) {
  if (!GMAPS[k] || k === World.key) return; store.set('map', k); const u = new URL(location.href); u.searchParams.set('map', k); u.searchParams.set('lvl', Game.level); location.replace(u.href);
}

// ---- 05_post ----
// ===================== المعالجة النهائية للصورة: ألوان عالية المدى، توهّج، درجات لونية سينمائية =====================
const Post = {
  on: false, bloom: 0.5, exposure: 0.84, flash: 0, hurt: 0,
  init(renderer, q) {
    const gl = renderer.getContext(); this.r = renderer;
    this.on = !!(renderer.capabilities.isWebGL2 !== false && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')));
    this.samples = q === 'high' ? 4 : 2; this.levels = q === 'high' ? 5 : 4;
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.mesh = new THREE.Mesh(geo); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    const mat = (fs, u, extra) => new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }, extra));
    // تصغير متدرّج يُبقي ما زاد سطوعه على سطوع السماء، ثم تكبير بالجمع
    this.mDown = mat(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 g(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.05, 2.6, l) ; c /= (1.0 + l * 0.12); } return c; }
      void main(){ vec3 c = g(vec2(0.0)) * 4.0 + g(vec2(-1.0,-1.0)) + g(vec2(1.0,-1.0)) + g(vec2(-1.0,1.0)) + g(vec2(1.0,1.0)); gl_FragColor = vec4(c / 8.0, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = mat(`uniform sampler2D t; uniform vec2 px; uniform float k;
      vec3 g(float x, float y){ return texture2D(t, vUv + vec2(x, y) * px).rgb; }
      void main(){ vec3 c = g(-2.0,0.0) + g(2.0,0.0) + g(0.0,-2.0) + g(0.0,2.0) + 2.0 * (g(-1.0,1.0) + g(1.0,1.0) + g(-1.0,-1.0) + g(1.0,-1.0)); gl_FragColor = vec4(c / 12.0 * k, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mEnd = mat(`uniform sampler2D t, b; uniform float kb, ex, time, flash, hurt, asp; uniform vec2 shock; uniform float shockR, shockA;
      vec3 fit(vec3 v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
      vec3 aces(vec3 c){
        const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        return clamp(B * fit(A * c), 0.0, 1.0); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv, q = uv - 0.5;
        // موجة الانفجار: حلقة رقيقة تنكسر الصورة خلفها لحظة
        if (shockA > 0.001) { vec2 d = (uv - shock) * vec2(asp, 1.0); float l = length(d); float w = exp(-pow((l - shockR) / 0.035, 2.0)); uv -= d / max(l, 1e-3) * w * shockA / vec2(asp, 1.0); }
        vec3 c;
        float ca = 0.0008 + hurt * 0.006;
        c.r = texture2D(t, uv + q * ca).r; c.g = texture2D(t, uv).g; c.b = texture2D(t, uv - q * ca).b;
        c = min(c, vec3(60.0)) + texture2D(b, uv).rgb * kb;
        c += vec3(1.0, 0.82, 0.58) * flash;
        c = aces(c * ex / 0.6);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.06);
        // ظلال مائلة إلى الزرقة وأضواء دافئة، وتباين خفيف
        c *= mix(vec3(0.93, 0.985, 1.07), vec3(1.03, 1.0, 0.955), smoothstep(0.04, 0.6, l));
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
        float v = dot(q * vec2(1.05, 1.0), q * vec2(1.05, 1.0)); c *= 1.0 - smoothstep(0.10, 0.75, v) * 0.36;
        c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
        c += (h(gl_FragCoord.xy + time) - 0.5) * 0.022;
        gl_FragColor = vec4(c, 1.0);
      }`, { t: { value: null }, b: { value: null }, kb: { value: 0.5 }, ex: { value: 1 }, time: { value: 0 }, flash: { value: 0 }, hurt: { value: 0 }, asp: { value: 1 }, shock: { value: new THREE.Vector2(0.5, 0.5) }, shockR: { value: 0 }, shockA: { value: 0 } });
    this.shockT = 9;
  },
  size() {
    if (!this.on) return;
    const v = this.r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, v.x), h = Math.max(2, v.y);
    if (this.rt && this.rt.width === w && this.rt.height === h) return;
    if (this.rt) { this.rt.dispose(); this.mips.forEach((m) => m.dispose()); }
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, Object.assign({ samples: this.samples, depthBuffer: true }, o));
    this.mips = []; let a = w, b = h;
    for (let i = 0; i < this.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, Object.assign({ depthBuffer: false }, o))); }
  },
  pass(mat, target) { this.mesh.material = mat; this.r.setRenderTarget(target || null); this.r.render(this.scene, this.cam); },
  // موجة في موضع الانفجار على الشاشة
  shockAt(p, amount) {
    const v = _pv.copy(p).project(Game.camera); if (v.z > 1 || Math.abs(v.x) > 1.4 || Math.abs(v.y) > 1.4) return;
    this.mEnd.uniforms.shock.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); this.shockT = 0; this.shockK = amount;
  },
  update(dt) { this.flash = Math.max(0, this.flash - dt * Math.max(0.35, this.flash * 11)); this.hurt = Math.max(0, this.hurt - dt * 2.2); this.shockT += dt; },
  render(draw) {
    const r = this.r;
    if (!this.on) { r.setRenderTarget(null); r.clear(); draw(); return; }
    this.size(); r.setRenderTarget(this.rt); r.clear(); draw();
    const M = this.mips; let src = this.rt;
    r.autoClear = false;
    for (let i = 0; i < M.length; i++) { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.mDown, M[i]); src = M[i]; }
    for (let i = M.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.t.value = M[i].texture; u.px.value.set(0.75 / M[i].width, 0.75 / M[i].height); u.k.value = 0.9; this.pass(this.mUp, M[i - 1]); }
    const u = this.mEnd.uniforms, s = Math.min(1, this.shockT / 0.45);
    u.t.value = this.rt.texture; u.b.value = M[0].texture; u.kb.value = this.bloom; u.ex.value = this.exposure; u.time.value = (performance.now() % 1000) / 10; u.flash.value = this.flash; u.hurt.value = this.hurt; u.asp.value = this.rt.width / this.rt.height;
    u.shockR.value = s * 0.75; u.shockA.value = s < 1 ? (1 - s) * (1 - s) * 0.02 * (this.shockK || 0) : 0;
    this.pass(this.mEnd, null);
  },
};
const _pv = new V3();

// ---- 06_fx ----
// ===================== المؤثرات: لقطات نار ودخان وانفجار مصوّرة في أنريل تُعرض طبقاتٍ داخل المشهد، مع شرار وشظايا وغبار =====================
const FLIP = {
  // ref: نصيب الجسم المصوّر من عرض اللقطة، mid وbot: رفعه حتى يتوسّط الموضع أو يقف على الأرض
  boomA: { gain: 2.5, fps: 24, order: 1, ref: 0.39, mid: 0.092, bot: 0.30 }, boomB: { gain: 2.4, fps: 24, cyl: 0.75, ref: 0.36, mid: 0.2, bot: 0.375 },
  column: { gain: 7, fps: 12, loop: true, cyl: 1, asp: 1.5, base: 0.02 }, flames: { gain: 3.4, fps: 12, loop: true, cyl: 0.8, asp: 216 / 512, base: 0.06 },
  dust: { gain: 1.35, fps: 20, cyl: 1, ref: 0.53, mid: 0.125, bot: 0.39 },
};
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, toneMapped: false, side: THREE.DoubleSide };
const FOGU = { fogC: { value: new THREE.Color(0.47, 0.49, 0.56) }, fogK: { value: 0.00045 } };
const OUT_FIX = () => (Post.on ? '' : 'gl_FragColor.rgb = pow(min(gl_FragColor.rgb / (1.0 + max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) * 0.35), vec3(1.0)), vec3(1.0 / 2.2));');
const TEXTURE_FX = {};

class FlipShot {
  constructor(scene) {
    this.m = new THREE.Mesh(FlipShot.geo, new THREE.ShaderMaterial(Object.assign({
      uniforms: { map: { value: null }, grid: { value: new THREE.Vector2(8, 8) }, r0: { value: new V3() }, r1: { value: new V3() }, f: { value: new THREE.Vector2() }, mx: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, rot: { value: 0 }, cyl: { value: 0 }, base: { value: 0 }, op: { value: 1 }, gain: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, flipX: { value: 1 }, wob: { value: 0 }, fogC: FOGU.fogC, fogK: FOGU.fogK },
      vertexShader: `uniform vec3 r0, r1; uniform vec2 size; uniform float rot, cyl, base, flipX, mx; varying vec2 a0, a1; varying float vD, vY;
        void main(){
          vec3 rr = mix(r0, r1, mx); vec2 p = rr.xy + (uv - 0.5) * rr.z; a0 = a1 = uv;
          vec2 q = (p + vec2(0.0, base)) * size; q.x *= flipX; float c = cos(rot), s = sin(rot); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          R = normalize(mix(R, vec3(R.x, 0.0, R.z), cyl)); U = normalize(mix(U, vec3(0.0, 1.0, 0.0), cyl));
          vec3 w = modelMatrix[3].xyz + R * q.x + U * q.y; vY = w.y; vec4 mv = viewMatrix * vec4(w, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec2 grid, f; uniform float mx, op, gain, fogK; uniform vec3 tint, fogC; uniform float wob; varying vec2 a0, a1; varying float vD, vY;
        vec4 cell(vec2 a, float k){ if (a.x < 0.0 || a.y < 0.0 || a.x > 1.0 || a.y > 1.0) return vec4(0.0); float c = mod(k, grid.x), r = floor(k / grid.x + 0.001); return texture2D(map, (vec2(c, grid.y - 1.0 - r) + a) / grid); }
        void main(){
          vec2 w = 0.011 * step(0.001, wob) * vec2(sin(a0.y * 23.0 + wob) + 0.6 * sin(a0.y * 51.0 + wob * 2.3), sin(a0.x * 19.0 + wob * 1.7) + 0.6 * sin(a0.x * 47.0 + wob * 3.1)); vec4 t = mix(cell(a0 + w, f.x), cell(a1 + w, f.y), mx); if (t.a + t.r < 0.004) discard;
          vec3 c = pow(t.rgb, vec3(2.2)) * gain; float l = max(c.r, max(c.g, c.b)); float fire = smoothstep(0.10, 0.75, l);
          // قلب أصفر مبيضّ ثم برتقالي ثم أحمر داكن عند الأطراف
          c = mix(c * tint, c * mix(vec3(1.35, 0.42, 0.10), vec3(1.55, 0.95, 0.52), smoothstep(0.45, 2.2, l)), fire);
          float g = smoothstep(-0.05, 0.5, vY), fg = 1.0 - exp(-vD * fogK); c = mix(c, fogC * t.a, fg * (1.0 - fire));
          gl_FragColor = vec4(c, t.a) * op * g * smoothstep(0.9, 5.0, vD); ${OUT_FIX()} }`,
    }, PREMUL)));
    this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m); this.live = false;
  }
  play(kind, p, size, o = {}) {
    const K = FLIP[kind], T = TEXTURE_FX[kind], M = ASSETS.fx[kind]; if (!T) return this;
    const u = this.m.material.uniforms; this.kind = kind; this.K = K; this.M = M; this.live = true; this.t = -(o.delay || 0); this.speed = o.speed || 1; this.n = M.n; this.op = o.op != null ? o.op : 1; this.life = o.life || (K.loop ? Infinity : 0); this.fade = o.fade || 0.6; this.grow = o.grow || 0; this.follow = o.follow || null; this.tail = o.tail || 0; this.vy = o.vy || 0; this.sz = size / (K.ref || 1);
    u.map.value = T; u.grid.value.set(M.cols, M.rows); u.gain.value = K.gain * (o.gain || 1); u.rot.value = o.rot || 0; u.cyl.value = o.cyl != null ? o.cyl : K.cyl || 0; u.base.value = K.loop ? 0.5 - K.base : o.ground ? K.bot : K.mid; u.flipX.value = o.flip ? -1 : 1; u.wob.value = K.loop ? 0 : rand(1, 20); u.tint.value.setRGB(...(o.tint || [1, 1, 1]));
    this.f0 = K.loop ? rand(0, M.n) : 0; this.m.position.copy(p); this.m.renderOrder = 5 + (K.order || 0); this.step(0); return this;
  }
  stop() { if (this.live && (this.life === Infinity || this.life > this.t + this.fade)) this.life = this.t + this.fade; }
  kill() { this.live = false; this.m.visible = false; }
  step(dt) {
    this.t += dt; if (this.t < 0) { this.m.visible = false; return; }
    const u = this.m.material.uniforms, K = this.K, M = this.M; let f, op = this.op;
    if (K.loop) { f = (this.f0 + this.t * K.fps * this.speed) % M.n; op *= Math.min(1, this.t / 0.5) * clamp((this.life - this.t) / this.fade, 0, 1); if (this.t >= this.life) { this.kill(); return; } }
    else {
      // النار تمر بسرعتها الحقيقية، ثم يبطؤ الدخان فيبقى معلّقاً في الهواء
      const a = this.t * K.fps * this.speed, k = 14; f = a < k ? a : k + (a - k) / (1 + this.tail); if (f >= M.n - 1.01) { this.kill(); return; }
    }
    const i = Math.floor(f), j = (i + 1) % M.n; u.f.value.set(i, j); u.mx.value = f - i;
    const s = this.sz * (1 + this.grow * this.t); if (M.f) { u.r0.value.fromArray(M.f[i]); u.r1.value.fromArray(M.f[j]); u.size.value.set(s, s); } else { u.r0.value.set(0, 0, 1); u.r1.value.set(0, 0, 1); u.size.value.set(s, s * K.asp); }
    u.op.value = op; if (this.vy) this.m.position.y += this.vy * dt; if (this.follow) this.m.position.copy(this.follow()); this.m.visible = op > 0.004;
  }
}
FlipShot.geo = new THREE.PlaneGeometry(1, 1);

// سحب دخان ونار متتابعة (ذيل الطائرة المحترقة، غبار الرصاص، أثر القنبلة): صورها من لقطة الانفجار نفسها
class Puffs {
  constructor(scene, max) {
    this.max = max; const b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage);
    this.aP = A(4); this.aC = A(4); this.aM = A(4); g.setAttribute('iP', this.aP); g.setAttribute('iC', this.aC); g.setAttribute('iM', this.aM); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial(Object.assign({ uniforms: { map: { value: null }, fogC: FOGU.fogC, fogK: FOGU.fogK },
      vertexShader: `attribute vec4 iP, iC, iM; varying vec2 vUv; varying vec4 vC; varying float vH, vD, vY; varying vec2 vS;
        void main(){ float c = cos(iM.x), s = sin(iM.x); vec2 q = position.xy * iP.w; q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vS = uv * 2.0 - 1.0;
          vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); mv.xy += q; vD = -mv.z; vY = iP.y + q.y; float k = iM.y; vUv = (vec2(mod(k, 4.0), 3.0 - floor(k / 4.0)) + uv) / 4.0; vC = iC; vH = iM.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 fogC; uniform float fogK; varying vec2 vUv; varying vec4 vC; varying float vH, vD, vY; varying vec2 vS;
        void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vC.a; if (a < 0.003) discard;
          vec3 k = pow(t.rgb / max(t.a, 0.02), vec3(2.2)); float l = clamp(dot(k, vec3(0.6)) * 14.0, 0.0, 1.6);
          vec3 c = vC.rgb * (0.35 + 0.75 * l);
          float e = 1.0 - exp(-vD * fogK); c = mix(c, fogC, e);
          // حرارة: أبيض مصفرّ في القلب ثم برتقالي ثم أحمر عند الأطراف
          float h = vH * smoothstep(0.15, 0.95, t.a) * (0.45 + l); vec3 fire = vec3(7.5, 2.3, 0.42) * h * h + vec3(2.6, 0.55, 0.05) * h;
          c = c * (1.0 - clamp(vH, 0.0, 0.85)) + fire; gl_FragColor = vec4(c * a, a * (1.0 - 0.45 * clamp(vH, 0.0, 1.0))) * smoothstep(-0.1, 0.35, vY) * smoothstep(0.5, 2.2, vD); ${OUT_FIX()} }` }, PREMUL));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh); this.list = []; this.pool = [];
  }
  spawn(o) {
    if (this.list.length >= this.max) this.pool.push(this.list.shift());
    const p = this.pool.pop() || {}; p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.t = 0; p.life = o.life || 1; p.s0 = o.s0 || 1; p.s1 = o.s1 || p.s0; p.c = o.c || [0.05, 0.048, 0.045]; p.a = o.a != null ? o.a : 1; p.h = o.h || 0; p.hd = o.hd || 0.3; p.drag = o.drag || 0; p.up = o.up || 0; p.rot = rand(0, 6.28); p.vr = o.vr != null ? o.vr : rand(-0.5, 0.5); p.k = randInt(0, 15); p.fi = o.fi || 0.04; this.list.push(p); return p;
  }
  update(dt) {
    const L = this.list; let n = 0; const c = Game.camera.position;
    for (const p of L) { p.t += dt; if (p.t >= p.life) { this.pool.push(p); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.up * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; p.d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; L[n++] = p; }
    L.length = n; if (this.sortT = !this.sortT) this.ord = L.slice().sort((a, b) => b.d - a.d); else this.ord = (this.ord || []).filter((p) => p.t < p.life).concat(L.filter((p) => !this.ord.includes(p)));
    const P = this.aP.array, C = this.aC.array, M = this.aM.array; let i = 0;
    for (const p of this.ord) { if (i >= this.max) break; const u = p.t / p.life, j = i * 4; P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = lerp(p.s0, p.s1, 1 - (1 - u) * (1 - u)); C[j] = p.c[0]; C[j + 1] = p.c[1]; C[j + 2] = p.c[2]; C[j + 3] = p.a * Math.min(1, p.t / p.fi) * (1 - u) * (1 - u * 0.4) * 1.1; M[j] = p.rot; M[j + 1] = p.k; M[j + 2] = p.h * Math.max(0, 1 - p.t / p.hd); i++; }
    this.mesh.geometry.instanceCount = i; this.aP.needsUpdate = this.aC.needsUpdate = this.aM.needsUpdate = true;
  }
  clear() { this.pool.push(...this.list); this.list.length = 0; this.ord = []; this.mesh.geometry.instanceCount = 0; }
}

// شرار متطاير: خطوط مضيئة تمتد مع سرعتها وتسقط وترتد عن الأرض وتبرد من الأبيض إلى الأحمر
class Sparks {
  constructor(scene, max) {
    this.max = max; const b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage); this.aP = A(4); this.aV = A(4); g.setAttribute('iP', this.aP); g.setAttribute('iV', this.aV); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iP, iV; varying vec2 vUv; varying float vT; void main(){ vUv = uv * 2.0 - 1.0; vT = iV.w; vec4 a = viewMatrix * vec4(iP.xyz, 1.0), v = viewMatrix * vec4(iV.xyz, 0.0); vec2 d = v.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.0, 1.0); float px = max(iP.w, -a.z * 0.0011); vec2 q = d * position.y * (px * 2.0 + min(l * 0.028, 1.6)) + vec2(-d.y, d.x) * position.x * px * 2.0; a.xy += q; gl_Position = projectionMatrix * a; }`,
      fragmentShader: `varying vec2 vUv; varying float vT; void main(){ float a = exp(-vUv.x * vUv.x * 4.0) * (1.0 - vUv.y * vUv.y); float k = vT; vec3 c = mix(vec3(2.4, 0.35, 0.03), vec3(13.0, 7.2, 2.6), k * k); gl_FragColor = vec4(c * a * smoothstep(0.0, 0.18, k), 1.0); ${OUT_FIX()} }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh); this.list = []; this.pool = [];
  }
  spawn(x, y, z, vx, vy, vz, life, size, grav = 9.8, drag = 0.7) { if (this.list.length >= this.max) return; const p = this.pool.pop() || {}; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = 0; p.life = life; p.s = size; p.g = grav; p.k = drag; this.list.push(p); }
  update(dt) {
    const L = this.list, P = this.aP.array, V = this.aV.array; let n = 0;
    for (const p of L) { p.t += dt; if (p.t >= p.life) { this.pool.push(p); continue; } const k = Math.exp(-p.k * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03 && p.vy < 0) { p.y = 0.03; p.vy *= -0.38; p.vx *= 0.6; p.vz *= 0.6; } const j = n * 4; P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = p.s; V[j] = p.vx; V[j + 1] = p.vy; V[j + 2] = p.vz; V[j + 3] = 1 - p.t / p.life; L[n++] = p; }
    L.length = n; this.mesh.geometry.instanceCount = n; this.aP.needsUpdate = this.aV.needsUpdate = true;
  }
  clear() { this.pool.push(...this.list); this.list.length = 0; this.mesh.geometry.instanceCount = 0; }
}

const FX = {
  init(scene) {
    this.scene = scene; const lo = Game.quality !== 'high';
    this.shots = []; for (let i = 0; i < 16; i++) this.shots.push(new FlipShot(scene));
    this.puffs = new Puffs(scene, lo ? 190 : 420); this.sp = new Sparks(scene, lo ? 260 : 520);
    // شظايا معدنية
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.3, 0.6, 0.06, -0.15, 0.15, 0.02, 0.55, -0.1, 0.16, 0.05], 3)); sg.setIndex([0, 2, 3, 2, 1, 3, 1, 0, 3, 0, 1, 2]); sg.toNonIndexed(); sg.computeVertexNormals();
    this.bitN = lo ? 60 : 110; this.bits = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x35332f, roughness: 0.6, metalness: 0.6 }), this.bitN); this.bits.frustumCulled = false; this.bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.bitL = []; this.bitI = 0; scene.add(this.bits);
    for (let i = 0; i < this.bitN; i++) { this.bitL.push({ t: 9, life: 0, p: new V3(), v: new V3(), r: new THREE.Euler(), w: new V3(), s: 0, trail: 0 }); this.bits.setMatrixAt(i, _m1.makeScale(0, 0, 0)); }
    // ثقوب الرصاص وآثار الاحتراق على الأرض
    this.decalMax = 90; const dm = new THREE.MeshStandardMaterial({ map: TEX.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), dm, this.decalMax); this.decals.count = 0; this.decals.frustumCulled = false; this.decals.renderOrder = 2; scene.add(this.decals); this.decalIdx = 0;
    this.burns = []; const bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: TEX.burn, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 - i, color: 0xffffff })); m.visible = false; m.renderOrder = 1; scene.add(m); this.burns.push(m); } this.burnI = 0;
    // خطوط الرصاص: شعاع قصير يقطع المسافة فعلاً
    this.tracers = []; const tg = new THREE.PlaneGeometry(1, 1);
    this.trMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { a: { value: new V3() }, b: { value: new V3() }, w: { value: 0.02 }, col: { value: new THREE.Color(8, 4.4, 1.5) }, op: { value: 1 } },
      vertexShader: 'uniform vec3 a, b; uniform float w; varying vec2 vUv; void main(){ vUv = uv; vec4 A = viewMatrix * vec4(a, 1.0), B = viewMatrix * vec4(b, 1.0); vec4 p = mix(A, B, uv.y); vec2 d = normalize((B.xy / max(0.1, -B.z)) - (A.xy / max(0.1, -A.z)) + vec2(1e-6)); float k = max(w, -p.z * 0.0013); p.xy += vec2(-d.y, d.x) * (uv.x - 0.5) * k * 2.0; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform vec3 col; uniform float op; varying vec2 vUv; void main(){ float x = abs(vUv.x - 0.5) * 2.0; float a = exp(-x * x * 5.0) * pow(vUv.y, 1.6) * smoothstep(1.0, 0.94, vUv.y); gl_FragColor = vec4(col * a * op, 1.0); ${OUT_FIX()} }` });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(tg, this.trMat()); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m); this.tracers.push({ m, on: false, o: new V3(), d: new V3(), h: 0, L: 0 }); }
    this.lights = []; for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffa040, 0, 60, 1.5); scene.add(l); this.lights.push({ l, life: 1, max: 1, peak: 0 }); }
    this.gunLight = new THREE.PointLight(0xffb060, 0, 26, 1.8); scene.add(this.gunLight); this.gunT = 0;
    this.muzzleLight = new THREE.PointLight(0xffc070, 0, 10, 2); scene.add(this.muzzleLight); this.muzzleT = 0;
    // وميض فوهات الطائرة
    this.flares = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(tg, this.flashMaterial()); m.visible = false; m.frustumCulled = false; m.renderOrder = 9; scene.add(m); this.flares.push({ m, t: 0 }); }
    this.pend = [];
  },
  // مادة وميض الفوهة (ثمانية أشكال مصوّرة، يُختار أحدها لكل طلقة)
  flashMaterial(o) {
    return new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { map: { value: TEXTURE_FX.flash || null }, k: { value: 0 }, op: { value: 1 }, rot: { value: 0 }, sz: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'uniform float k, rot; uniform vec2 sz; varying vec2 vUv; void main(){ vUv = (vec2(mod(k, 4.0), 1.0 - floor(k / 4.0)) + uv) / vec2(4.0, 2.0); float c = cos(rot), s = sin(rot); vec2 q = position.xy * sz; q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform sampler2D map; uniform float op; varying vec2 vUv; void main(){ vec3 c = texture2D(map, vUv).rgb; gl_FragColor = vec4(c * c * 6.0 * op, 1.0); ${OUT_FIX()} }` }, o));
  },
  shot(kind, p, size, o) { let s = this.shots.find((x) => !x.live); if (!s) { s = this.shots.filter((x) => !x.K.loop).sort((a, b) => b.t - a.t)[0] || this.shots[0]; s.kill(); } return s.play(kind, p, size, o); },
  after(t, fn) { this.pend.push({ t, fn }); },
  clear() {
    for (const s of this.shots) s.kill(); this.puffs.clear(); this.sp.clear(); this.decals.count = 0; this.decalIdx = 0; this.pend = [];
    for (const t of this.tracers) { t.on = false; t.m.visible = false; } for (const l of this.lights) { l.l.intensity = 0; l.life = l.max; } for (const b of this.burns) b.visible = false; for (const f of this.flares) f.m.visible = false;
    this.bitL.forEach((b, i) => { b.t = 9; b.life = 0; this.bits.setMatrixAt(i, _m1.makeScale(0, 0, 0)); }); this.bits.instanceMatrix.needsUpdate = true;
  },
  update(dt) {
    for (let i = this.pend.length - 1; i >= 0; i--) { const e = this.pend[i]; e.t -= dt; if (e.t <= 0) { this.pend.splice(i, 1); e.fn(); } }
    for (const s of this.shots) if (s.live) s.step(dt);
    this.updateBits(dt); this.puffs.update(dt); this.sp.update(dt);
    for (const t of this.tracers) { if (!t.on) continue; t.h += t.v * dt; const a = Math.max(0, t.h - t.len), b = Math.min(t.L, t.h); if (a >= t.L) { t.on = false; t.m.visible = false; continue; } const u = t.m.material.uniforms; u.a.value.copy(t.o).addScaledVector(t.d, a); u.b.value.copy(t.o).addScaledVector(t.d, b); }
    for (const l of this.lights) { if (l.life >= l.max) { l.l.intensity = 0; continue; } l.life += dt; const k = Math.max(0, 1 - l.life / l.max); l.l.intensity = l.peak * k * k * rand(0.85, 1.1); }
    if (this.muzzleT > 0) { this.muzzleT -= dt; this.muzzleLight.intensity = this.muzzleT > 0 ? 9 * (this.muzzleT / 0.05) : 0; }
    if (this.gunT > 0) { this.gunT -= dt; this.gunLight.intensity = this.gunT > 0 ? 60 * (this.gunT / 0.06) : 0; }
    for (const f of this.flares) if (f.t > 0) { f.t -= dt; f.m.material.uniforms.op.value = clamp(f.t / 0.03, 0, 1) * 2.4; if (f.t <= 0) f.m.visible = false; }
  },
  flashLight(pos, peak, dur, color) { const l = this.lights.reduce((a, b) => (a.life / a.max > b.life / b.max ? a : b)); l.l.position.copy(pos); l.l.color.set(color || 0xffa040); l.peak = peak; l.life = 0; l.max = dur; },
  muzzle(pos) { this.muzzleLight.position.copy(pos); this.muzzleT = 0.05; },
  planeFlash(pos, size = 3.2) { const f = this.flares.reduce((a, b) => (a.t < b.t ? a : b)), u = f.m.material.uniforms; f.m.position.copy(pos); f.t = 0.055; f.m.visible = true; u.map.value = TEXTURE_FX.flash; u.k.value = randInt(0, 7); u.rot.value = rand(0, 6.28); const s = size * rand(0.8, 1.25); u.sz.value.set(s, s); this.gunLight.position.copy(pos); this.gunT = 0.06; },
  decal(p, n) {
    const i = this.decalIdx++ % this.decalMax; this.decals.count = Math.min(this.decalMax, this.decalIdx); _v1.set(n.x, n.y, n.z); _q1.setFromUnitVectors(_zAxis, _v1).multiply(new THREE.Quaternion().setFromAxisAngle(_zAxis, rand(0, 6.28)));
    _m1.compose(new V3(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006), _q1, new V3(1, 1, 1).multiplyScalar(rand(0.8, 1.3))); this.decals.setMatrixAt(i, _m1); this.decals.instanceMatrix.needsUpdate = true;
  },
  tracer(from, to, o = {}) {
    const t = this.tracers.find((x) => !x.on) || this.tracers[0]; t.o.copy(from); t.d.subVectors(to, from); t.L = t.d.length(); if (t.L < 0.5) return; t.d.divideScalar(t.L); t.h = 0; t.v = o.v || 280; t.len = o.len || 11; t.on = true; t.m.visible = true; const u = t.m.material.uniforms; u.w.value = o.w || 0.014; u.op.value = o.op || 1; u.a.value.copy(from); u.b.value.copy(from);
  },
  // ارتطام الرصاصة: نفثة غبار وحبيبات، وشرار على المعدن
  impact(p, n, kind, big = 1) {
    const c = kind === 'ground' ? [0.42, 0.34, 0.23] : kind === 'metal' ? [0.2, 0.19, 0.18] : [0.44, 0.39, 0.31], k = kind === 'metal' ? 1 : 3;
    for (let i = 0; i < k; i++) { const v = rand(1.2, 3.4) * big * (i + 1) * 0.6; this.puffs.spawn({ x: p.x + n.x * 0.06, y: p.y + n.y * 0.06, z: p.z + n.z * 0.06, vx: n.x * v + rand(-0.5, 0.5), vy: n.y * v + rand(0, 0.7), vz: n.z * v + rand(-0.5, 0.5), s0: rand(0.1, 0.2) * big, s1: rand(0.6, 1.15) * big, life: rand(0.5, 1.0), c, a: 0.62, drag: 3.6 }); }
    const m = kind === 'metal' ? 9 : 3; for (let i = 0; i < m; i++) this.sp.spawn(p.x, p.y, p.z, n.x * rand(2, 7) + rand(-3, 3), n.y * rand(2, 7) + rand(-1, 3), n.z * rand(2, 7) + rand(-3, 3), rand(0.12, 0.4), 0.007);
    if (kind !== 'metal') for (let i = 0; i < 2; i++) this.bit(p, new V3(n.x * rand(1, 4) + rand(-1.5, 1.5), n.y * rand(1, 4) + rand(0.5, 2.5), n.z * rand(1, 4) + rand(-1.5, 1.5)), rand(0.02, 0.045) * big, rand(0.6, 1.0));
  },
  sparks(p, count = 8, color, speed = 5) { for (let i = 0; i < count; i++) { const v = dirRand(_v1).multiplyScalar(speed * rand(0.3, 1.2)); this.sp.spawn(p.x, p.y, p.z, v.x, v.y + speed * 0.2, v.z, rand(0.18, 0.5), 0.008); } },
  bit(p, v, s, life, trail) { const b = this.bitL[this.bitI = (this.bitI + 1) % this.bitN]; b.p.copy(p); b.v.copy(v); b.s = s; b.t = 0; b.life = life; b.r.set(rand(0, 6), rand(0, 6), rand(0, 6)); b.w.set(rand(-14, 14), rand(-14, 14), rand(-14, 14)); b.trail = trail || 0; b.tt = 0; },
  updateBits(dt) {
    let ch = false; for (let i = 0; i < this.bitN; i++) {
      const b = this.bitL[i]; if (b.t >= b.life) continue; ch = true; b.t += dt; if (b.t >= b.life) { this.bits.setMatrixAt(i, _m1.makeScale(0, 0, 0)); continue; }
      b.v.y -= 12 * dt; b.v.multiplyScalar(Math.exp(-0.25 * dt)); b.p.addScaledVector(b.v, dt); if (b.p.y < 0.04 && b.v.y < 0) { b.p.y = 0.04; b.v.y *= -0.3; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.55); if (b.v.y < 0.5) b.v.y = 0; }
      b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; const s = b.s * Math.min(1, (b.life - b.t) / 0.4); this.bits.setMatrixAt(i, _m1.compose(b.p, _q1.setFromEuler(b.r), _v1.set(s, s, s)));
      if (b.trail > 0 && b.t < 1.3) { b.tt -= dt; if (b.tt <= 0) { b.tt = 0.035; this.puffs.spawn({ x: b.p.x, y: b.p.y, z: b.p.z, vy: 0.3, s0: 0.35 * b.trail, s1: 1.3 * b.trail, life: rand(0.7, 1.2), c: [0.09, 0.085, 0.08], a: 0.5 * (1 - b.t / 1.3), h: 0.8 * (1 - b.t / 0.6), hd: 0.14, drag: 1 }); if (Math.random() < 0.5) this.sp.spawn(b.p.x, b.p.y, b.p.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), 0.3, 0.01); } }
    } if (ch) this.bits.instanceMatrix.needsUpdate = true;
  },
  burst(p, n, speed, up = 0.25, size = 0.013, life = 1) { for (let i = 0; i < n; i++) { const v = dirRand(_v1); if (p.y < 1 && v.y < 0) v.y = -v.y; v.multiplyScalar(speed * (0.25 + Math.random() ** 1.6)); this.sp.spawn(p.x, p.y, p.z, v.x, v.y + speed * up, v.z, rand(0.35, 1.25) * life, size * rand(0.7, 1.5), 9.8, 1.1); } },
  // انفجار في الهواء (القنبلة، وانفجار الطائرة وهي تطير)
  airburst(p, s = 1, o = {}) {
    this.shot('boomA', p, 7.2 * s, { rot: rand(-0.5, 0.5), flip: Math.random() < 0.5, tail: 0.7, vy: 0.35 });
    if (s > 0.8) this.shot('boomA', _v2.copy(p).add(_v1.set(rand(-1, 1) * s, rand(-0.5, 0.9) * s, rand(-1, 1) * s)), 5 * s, { rot: rand(0, 6), delay: 0.07, tail: 0.5, vy: 0.5 });
    this.burst(p, Math.round(70 * Math.min(1.4, s)), 26 * Math.sqrt(s), 0.12, 0.016);
    for (let i = 0; i < 9 * Math.min(1.5, s); i++) this.bit(p, dirRand(new V3()).multiplyScalar(rand(8, 20) * Math.sqrt(s)).add(_v1.set(0, 4, 0)), rand(0.08, 0.26) * s, rand(1.4, 2.6), i < 6 ? rand(0.7, 1.2) * s : 0);
    this.flashLight(p, 520 * s, 0.75, 0xff9a45); this.blastFeel(p, s);
  },
  // ارتجاج الصورة ووميضها وموجتها بحسب القرب
  blastFeel(p, s) {
    const d = p.distanceTo(Game.camera.position), k = clamp(1 - (d - 4) / (42 * Math.sqrt(s)), 0, 1); Player.shake = Math.min(1.6, Player.shake + k * 1.15 * s); Player.punchP += k * 1.6 * s; Player.punchR += rand(-1, 1) * 0.03 * k * s;
    const v = _pv.copy(p).project(Game.camera), seen = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; Post.flash = Math.max(Post.flash, k * (seen ? 0.13 : 0.05) * Math.min(1.3, s)); Post.shockAt(p, clamp(1.6 - d / 40, 0.2, 1.3) * Math.min(1.2, s));
  },
  // انفجار الارتطام بالأرض: كرة نار صاعدة، حلقة غبار، تربة وشظايا، أثر احتراق
  groundBlast(p, s = 1) {
    // كرة النار أقرب إلى اللاعب قليلاً من الحطام فتبتلعه، ثم ينجلي الدخان عنه
    const by = WORLD.floorAt ? Math.max(0, p.y) : 0, g = _v3.set(p.x, by, p.z).clone(), cam = Game.camera.position, n = new V3(cam.x - g.x, 0, cam.z - g.z).normalize(), f = g.clone().addScaledVector(n, 4.2 * s);
    this.shot('boomB', f, 10.5 * s, { ground: true, tail: 0.9, flip: Math.random() < 0.5 });
    this.shot('boomA', _v1.copy(f).add(_v2.set(rand(-1, 1), 0, rand(-1, 1))), 8.5 * s, { ground: true, speed: 0.9, tail: 0.6 });
    this.shot('boomA', _v1.copy(f).add(_v2.set(rand(-1.5, 1.5) * s, 7.2 * s, 0)), 6.4 * s, { delay: 0.42, rot: rand(0, 6), tail: 0.8, vy: 2.4 });
    for (const [dx, dz, k, d] of [[-3.4, 1.4, 1, 0.02], [3.6, 1.2, 1.1, 0.05], [0.4, 2.8, 1.25, 0.08]]) this.shot('dust', _v1.set(f.x + n.z * dx * s + n.x * dz * s, by, f.z - n.x * dx * s + n.z * dz * s), 10 * s * k, { ground: true, delay: d, flip: dx > 0, op: 0.85, speed: 0.55, tint: [2.6, 2.1, 1.5] });
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), v = rand(7, 17) * s; this.puffs.spawn({ x: g.x + Math.cos(a) * s, y: by + rand(0.2, 0.7) * s, z: g.z + Math.sin(a) * s, vx: Math.cos(a) * v, vy: rand(0.2, 1.6), vz: Math.sin(a) * v, s0: rand(1, 1.8) * s, s1: rand(4.2, 7) * s, life: rand(1.6, 3.2), c: [0.36, 0.29, 0.2], a: 0.55, drag: 2.3 }); }
    this.burst(g.clone().setY(by + 0.6), 130, 30 * Math.sqrt(s), 0.3, 0.02, 1.3);
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), v = rand(4, 16) * Math.sqrt(s); this.bit(g.clone().setY(by + 0.8), new V3(Math.cos(a) * v, rand(6, 19) * Math.sqrt(s), Math.sin(a) * v), rand(0.1, 0.5) * s, rand(2, 4.2), i < 8 ? rand(0.9, 1.6) * s : 0); }
    const mark = by < 0.6 ? this.burn(g, 11 * s) : null; this.flashLight(g.clone().setY(by + 3 * s), 900 * s, 1.1, 0xff8a38); this.blastFeel(g.setY(by + 2), 1.35 * s); return mark;
  },
  burn(p, size) { const b = this.burns[this.burnI++ % this.burns.length]; b.position.set(p.x, (WORLD.floorAt && p.y < 0.6 ? Math.max(0, p.y) : 0) + 0.02 + (this.burnI % 4) * 0.004, p.z); b.scale.set(size, 1, size); b.rotation.y = rand(0, 6); b.visible = true; b.material.opacity = 1; const id = b.userData.id = this.burnI; return (k) => { if (b.userData.id === id) { b.material.opacity = k; b.visible = k > 0; } }; },
};
const _zAxis = new V3(0, 0, 1);
const dirRand = (v) => { let l; do { v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); l = v.lengthSq(); } while (l > 1 || l < 0.01); return v.divideScalar(Math.sqrt(l)); };

// ---- player ----
// ===================== الإدخال واللاعب =====================
const Input = {
  down: new Set(), pressed: new Set(),
  mx: 0, my: 0, fireHeld: false, firePressed: false, wheel: 0, locked: false, fallback: false, lockErrors: 0,
  sens: store.get('sens', 1.0),
  gameKeys: new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ControlLeft', 'ControlRight', 'KeyC', 'Space', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Tab', 'AltLeft', 'AltRight']),
  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (!Game.inPlay()) {
        if (e.code === 'Escape' && Game.state === 'paused') { /* اترك للقوائم */ }
        return;
      }
      if (this.gameKeys.has(e.code) || e.ctrlKey || e.altKey) e.preventDefault();
      if (e.code === 'Escape') { e.preventDefault(); Game.pause(); return; }
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    }, { capture: true });
    window.addEventListener('keyup', (e) => {
      if (Game.inPlay() && (this.gameKeys.has(e.code) || e.ctrlKey)) e.preventDefault();
      this.down.delete(e.code);
    }, { capture: true });
    window.addEventListener('blur', () => { this.down.clear(); this.fireHeld = false; this.adsHeld = false; if (Game.state === 'playing' && !Game.testMode) Game.pause(); });
    document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; if (Game.state !== 'menu' || e.target.tagName === 'CANVAS') e.preventDefault(); });
    window.addEventListener('mousedown', (e) => {
      if (!Game.inPlay()) return;
      if (!this.locked && !this.fallback && !Game.testMode) { this.lock(); return; }
      if (e.button === 0) { this.fireHeld = true; this.firePressed = true; e.preventDefault(); }
      if (e.button === 2) { this.adsHeld = true; e.preventDefault(); }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.fireHeld = false; if (e.button === 2) this.adsHeld = false; });
    window.addEventListener('mousemove', (e) => {
      if ((!this.locked && !this.fallback) || !Game.inPlay()) return;
      if (performance.now() - (this.lockAt || 0) < 250) return;
      const mx = e.movementX || 0, my = e.movementY || 0;
      if (Math.abs(mx) > 600 || Math.abs(my) > 600) return; // قفزات شاذة من بعض المتصفحات
      this.mx += mx; this.my += my;
    });
    window.addEventListener('wheel', (e) => {
      if (Game.inPlay()) {
        e.preventDefault();
        if (e.deltaY !== 0) this.wheel += Math.sign(e.deltaY);
      } else if (e.ctrlKey) e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) { this.lockErrors = 0; this.lockAt = performance.now(); this.mx = this.my = 0; }
      if (!this.locked && Game.state === 'playing' && !Game.testMode && !this.fallback) Game.pause();
    });
    document.addEventListener('pointerlockerror', () => {
      this.locked = false;
      this.lockErrors++; if (this.lockErrors < 3 && Game.state === 'playing') setTimeout(() => { if (!this.locked) this.lock(); }, 350);
      if (this.lockErrors >= 3) this.fallback = true; // المتصفح يرفض حجز المؤشر: نكمل بدونه
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'playing' && !Game.testMode) Game.pause(); });
  },
  lock() {
    if (typeof Touch !== 'undefined' && Touch.enabled) return;
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* */ }
  },
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); },
  endFrame() { this.pressed.clear(); this.mx = 0; this.my = 0; this.firePressed = false; this.wheel = 0; },
  has(code) { return this.down.has(code); },
  hit(code) { return this.pressed.has(code); },
};

const STANCES = [
  { hull: 1.78, eye: 1.62, speed: 1 },     // وقوف
  { hull: 1.22, eye: 1.02, speed: 0.36 },  // انخفاض
  { hull: 0.62, eye: 0.42, speed: 0.2 },   // انبطاح
];
const Player = {
  pos: new V3(), vel: new V3(), yaw: 0, pitch: 0,
  onGround: true, crouching: false, stance: 0, hullH: 1.78, eyeH: 1.62, sprinting: false, viewY: 0,
  health: 100, alive: true, stepAcc: 0, landDip: 0,
  recoilP: 0, recoilY: 0, punchP: 0, punchY: 0, punchR: 0, shake: 0,
  deathT: 0,
  reset() {
    const s = WORLD.spawn;
    this.pos.set(s.x, 0, s.z); this.vel.set(0, 0, 0);
    this.yaw = s.yaw; this.pitch = 0.02;
    this.onGround = true; this.crouching = false; this.stance = 0; this.hullH = STANCES[0].hull; this.eyeH = STANCES[0].eye; this.sprinting = false; this.viewY = 0;
    this.health = CFG.maxHealth; this.alive = true; this.stepAcc = 0; this.landDip = 0;
    this.recoilP = this.recoilY = this.punchP = this.punchY = this.punchR = this.shake = 0;
    this.deathT = 0;
  },
  get speedH() { return Math.hypot(this.vel.x, this.vel.z); },
  hull() { return this.hullH; },
  eye() { return this.eyeH; },
  // مركز الجسم الذي تستهدفه الطائرات
  aimPoint(out) { return out.set(this.pos.x, this.pos.y + this.hull() * 0.62, this.pos.z); },
  collideXZ() {
    const r = CFG.playerRadius;
    const feet = this.pos.y, head = this.pos.y + this.hull();
    const stepY = feet + (this.onGround ? CFG.stepHeight : 0.22);
    const cols = WORLD.colliders;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.maxY <= stepY || c.minY >= head) continue;
        if (c.cyl) {
          const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
          const d2 = dx * dx + dz * dz, rr = r + c.r;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 0.0001;
            const push = rr - d;
            this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push;
            moved = true;
          }
        } else {
          const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
          let dx = this.pos.x - cx, dz = this.pos.z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 < 1e-8) { // المركز داخل الصندوق: ادفع لأقرب وجه
              const pen = [this.pos.x - c.minX, c.maxX - this.pos.x, this.pos.z - c.minZ, c.maxZ - this.pos.z];
              const m = Math.min(...pen), k = pen.indexOf(m);
              if (k === 0) this.pos.x = c.minX - r; else if (k === 1) this.pos.x = c.maxX + r;
              else if (k === 2) this.pos.z = c.minZ - r; else this.pos.z = c.maxZ + r;
            } else {
              const d = Math.sqrt(d2), push = r - d;
              this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push;
            }
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  },
  support(maxY) {
    const r = CFG.playerRadius * 0.8;
    let best = 0;
    const cols = WORLD.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY > maxY || c.maxY <= best) continue;
      if (c.tag === 'invisible') continue;
      if (c.cyl) {
        const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
        if (dx * dx + dz * dz < (c.r + r) * (c.r + r)) best = c.maxY;
      } else {
        const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
        const dx = this.pos.x - cx, dz = this.pos.z - cz;
        if (dx * dx + dz * dz < r * r) best = c.maxY;
      }
    }
    return best;
  },
  canStand(toHull = CFG.standHull) {
    const r = CFG.playerRadius, y0 = this.pos.y + this.hullH, y1 = this.pos.y + toHull;
    for (const c of WORLD.colliders) {
      if (c.minY >= y1 || c.maxY <= y0) continue;
      const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
      const dx = this.pos.x - cx, dz = this.pos.z - cz;
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  },
  update(dt, weaponSpeed) {
    if (!this.alive) { this.updateDeath(dt); return; }
    // النظر بالماوس
    const s = 0.0021 * Input.sens * (1 - 0.42 * Weapons.adsT);
    this.yaw -= Input.mx * s;
    this.pitch -= Input.my * s;
    this.pitch = clamp(this.pitch, -1.53, 1.53);
    // الانخفاض
    let want = Touch.enabled ? Touch.stance : 0;
    if (Input.has('ControlLeft') || Input.has('ControlRight') || Input.has('KeyC')) want = Math.max(want, 1);
    if (want < this.stance) {
      if (this.canStand(STANCES[want].hull)) this.stance = want;
      else if (Touch.enabled) Touch.setStance(this.stance);
    } else this.stance = want;
    this.crouching = this.stance >= 1;
    this.hullH = damp(this.hullH, STANCES[this.stance].hull, 11, dt);
    this.eyeH = damp(this.eyeH, STANCES[this.stance].eye, this.stance === 2 || this.eyeH < 0.9 ? 6.5 : 13, dt);
    // الحركة
    let f = 0, sd = 0;
    if (Input.has('KeyW')) f += 1; if (Input.has('KeyS')) f -= 1;
    if (Input.has('KeyD')) sd += 1; if (Input.has('KeyA')) sd -= 1;
    if (Touch.moveX || Touch.moveY) { f -= Touch.moveY; sd += Touch.moveX; }
    const sy = Math.sin(this.yaw), cyw = Math.cos(this.yaw);
    let wx = -sy * f + cyw * sd, wz = -cyw * f - sy * sd;
    const wl = Math.hypot(wx, wz);
    let maxSp = weaponSpeed * STANCES[this.stance].speed * (1 - 0.3 * Weapons.adsT);
    this.sprinting = Touch.enabled && Touch.sprint && this.stance === 0 && f > 0.5 && Weapons.adsT < 0.15 && !Input.fireHeld;
    if (this.sprinting) maxSp *= 1.25;
    if (wl > 0) { const mag = Math.min(1, wl); wx = (wx / wl) * maxSp * mag; wz = (wz / wl) * maxSp * mag; }
    if (this.onGround) {
      const k = Math.min(1, (wl > 0 ? 11 : 9) * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    } else if (wl > 0) {
      const k = Math.min(1, 1.6 * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    }
    // القفز
    if (Input.hit('Space')) {
      if (this.stance === 2 || (Touch.enabled && this.stance === 1)) Touch.setStance(0); // زر القفز يرفع اللاعب من الانبطاح/الانخفاض
      else if (this.onGround) { this.vel.y = CFG.jumpVel; this.onGround = false; SFX.jump(); }
    }
    this.vel.y -= CFG.gravity * dt;
    // الحركة الأفقية بخطوات صغيرة
    const dist = Math.hypot(this.vel.x, this.vel.z) * dt;
    const n = Math.max(1, Math.ceil(dist / 0.12));
    const prevX = this.pos.x, prevZ = this.pos.z;
    for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n;
      this.collideXZ();
    }
    // تصحيح السرعة عند الاصطدام
    if (dt > 0) {
      const ax = (this.pos.x - prevX) / dt, az = (this.pos.z - prevZ) / dt;
      if (Math.abs(ax) < Math.abs(this.vel.x)) this.vel.x = ax;
      if (Math.abs(az) < Math.abs(this.vel.z)) this.vel.z = az;
    }
    // الحركة العمودية
    const allow = this.pos.y + (this.onGround ? CFG.stepHeight : 0.22);
    const sup = this.support(allow);
    const ny = this.pos.y + this.vel.y * dt;
    if (this.vel.y <= 0 && ny <= sup) {
      if (!this.onGround && this.vel.y < -5) { SFX.land(); this.landDip = Math.min(0.12, -this.vel.y * 0.012); }
      this.pos.y = sup; this.vel.y = 0; this.onGround = true;
    } else {
      this.pos.y = ny;
      if (ny > sup + 0.02) this.onGround = false;
    }
    if (this.pos.y < -1) { this.pos.y = 0; this.vel.y = 0; }
    // أصوات الخطوات
    const sp = this.speedH;
    if (this.onGround && !this.crouching && sp > 2.2) {
      this.stepAcc += sp * dt;
      if (this.stepAcc > 2.05) { this.stepAcc = 0; SFX.step(); }
    }
    // الارتداد يتعافى
    this.recoilP = damp(this.recoilP, 0, Weapons.firing ? 1.5 : 6, dt);
    this.recoilY = damp(this.recoilY, 0, Weapons.firing ? 1.5 : 6, dt);
    this.punchP = damp(this.punchP, 0, 9, dt); this.punchY = damp(this.punchY, 0, 9, dt); this.punchR = damp(this.punchR, 0, 7, dt);
    this.landDip = damp(this.landDip, 0, 8, dt);
    this.shake = Math.max(0, this.shake - dt * 1.8);
  },
  updateDeath(dt) {
    this.deathT += dt;
    const t = Math.min(1, this.deathT / 1.1);
    this.punchR = lerp(this.punchR, 0.9, t * 0.1);
  },
  applyCamera(cam, dt) {
    // تنعيم الصعود على الدرجات فقط
    if (this.pos.y < this.viewY || Math.abs(this.viewY - this.pos.y) > 1.0 || !this.onGround) this.viewY = this.pos.y;
    else this.viewY = damp(this.viewY, this.pos.y, 16, dt);
    let eye = this.eye() - this.landDip;
    if (!this.alive) eye = lerp(eye, 0.25, Math.min(1, this.deathT / 1.1));
    const sh = this.shake;
    cam.position.set(this.pos.x + (sh ? rand(-1, 1) * sh * 0.03 : 0), this.viewY + eye + (sh ? rand(-1, 1) * sh * 0.025 : 0), this.pos.z);
    cam.rotation.order = 'YXZ';
    const q = performance.now() / 1000, k = Math.min(1.3, sh) * Math.min(1.3, sh), N = (f, o) => Math.sin(q * f + o) * 0.6 + Math.sin(q * f * 1.73 + o * 2.1) * 0.4;
    cam.rotation.set(this.pitch + (this.recoilP + this.punchP) * DEG + N(47, 1) * k * 0.028, this.yaw + (this.recoilY + this.punchY) * DEG + N(41, 4) * k * 0.022, this.punchR + N(37, 2) * k * 0.035);
  },
  damage(amount, from) {
    if (!this.alive || Game.state !== 'playing') return;
    this.health = Math.max(0, this.health - amount);
    this.punchP += rand(1.5, 3); this.punchY += rand(-2, 2); this.punchR += rand(-0.03, 0.03);
    this.shake = Math.min(1, this.shake + 0.35);
    SFX.hurt();
    HUD.damage(amount, from);
    if (this.health <= 0) { this.alive = false; this.deathT = 0; Game.onDeath(); }
  },
};

// ---- 08_hands ----
// ===================== يدا اللاعب بالقفاز: هيكل من 17 عظمة، وحركات التعبئة مأخوذة صورةً صورةً من مقطعي صاحب اللعبة =====================
class Clip {
  constructor(a, buf) {
    const n = this.n = a.n; this.fps = a.fps; this.dur = (n - 1) / a.fps; const F = (o, c) => new Float32Array(buf, o, n * c), S = (o, c) => new Int16Array(buf, o, n * c);
    this.p = { gun: F(a.gun, 3), mag: F(a.mag, 3), lh: F(a.lh, 3) }; this.q = { gun: S(a.gunq, 4), mag: S(a.magq, 4), lh: S(a.lhq, 4) };
    if (a.rh !== undefined) { this.p.rh = F(a.rh, 3); this.q.rh = S(a.rhq, 4); this.rb = S(a.rb, 68); }
    this.aux = F(a.aux, 1); this.lb = S(a.lb, 68);
    this.idleP = new V3().fromArray(a.idle.p); this.idleQ = new THREE.Quaternion().fromArray(a.idle.q);
    this.r0p = new V3().fromArray(a.r0); this.r0q = new THREE.Quaternion().fromArray(a.r0, 3).normalize(); this.rb0 = a.rb0;
  }
  // موضع ودوران عند الثانية t، مع عودة ناعمة إلى وضعية الحمل في آخر الحركة
  at(t) { const f = clamp(t * this.fps, 0, this.n - 1), i = Math.min(this.n - 2, Math.floor(f)); this.i = i; this.u = f - i; const tail = 0.16; this.w = t <= 0 ? 0 : smooth(clamp((t - (this.dur - tail)) / tail, 0, 1)); return this; }
  pose(k, P, Q) {
    const p = this.p[k], q = this.q[k], i = this.i, u = this.u, a = i * 3, b = i * 4;
    P.set(lerp(p[a], p[a + 3], u), lerp(p[a + 1], p[a + 4], u), lerp(p[a + 2], p[a + 5], u));
    Q.set(lerp(q[b], q[b + 4], u), lerp(q[b + 1], q[b + 5], u), lerp(q[b + 2], q[b + 6], u), lerp(q[b + 3], q[b + 7], u)).normalize();
    if (this.w > 0) { _cp.set(p[0], p[1], p[2]); _cq.set(q[0], q[1], q[2], q[3]).normalize(); P.lerp(_cp, this.w); Q.slerp(_cq, this.w); }
  }
  bones(arr, H) {
    const i = this.i * 68, u = this.u, w = this.w;
    for (let b = 0; b < 17; b++) {
      const k = i + b * 4, Q = H.bones[b].quaternion; Q.set(lerp(arr[k], arr[k + 68], u), lerp(arr[k + 1], arr[k + 69], u), lerp(arr[k + 2], arr[k + 70], u), lerp(arr[k + 3], arr[k + 71], u)).normalize();
      if (w > 0) { const j = b * 4; _cq.set(arr[j], arr[j + 1], arr[j + 2], arr[j + 3]).normalize(); Q.slerp(_cq, w); }
    }
  }
  get auxNow() { return lerp(lerp(this.aux[this.i], this.aux[this.i + 1], this.u), 0, this.w); }
}
const _cp = new V3(), _cq = new THREE.Quaternion();
const Hands = {
  init() {
    const M = ASSETS.vm, buf = ASSETS.vmBin; this.meta = M; this.clips = {};
    for (const k in M.anim) this.clips[k] = new Clip(M.anim[k], buf);
    this.poses = M.poses || {};
    const T = ASSETS.vmTex, mk = (n, o) => new THREE.MeshStandardMaterial(Object.assign({ map: T[n + '_c'], normalMap: T[n + '_n'], roughnessMap: T[n + '_o'], aoMap: T[n + '_o'], metalnessMap: T[n + '_o'], metalness: 1, roughness: 1, aoMapIntensity: 0.9 }, o));
    this.mats = { glove: mk('glove', { envMapIntensity: 1.25, normalScale: new THREE.Vector2(1.15, 1.15) }), arm: mk('arm', { metalness: 0, metalnessMap: null, envMapIntensity: 0.9 }) };
    this.geo = { L: {}, R: {} };
    for (const n in M.mesh) {
      const d = M.mesh[n], nv = d.nv, p16 = new Int16Array(buf, d.pos, nv * 3), n8 = new Int8Array(buf, d.nrm, nv * 4), idx = new Uint16Array(buf, d.idx, d.ni);
      for (const s of ['L', 'R']) {
        const m = s === 'R' ? -1 : 1, g = new THREE.BufferGeometry(), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), k = d.s / 32767;
        for (let i = 0; i < nv; i++) { P[i * 3] = p16[i * 3] * k * m; P[i * 3 + 1] = p16[i * 3 + 1] * k; P[i * 3 + 2] = p16[i * 3 + 2] * k; N[i * 3] = n8[i * 4] / 127 * m; N[i * 3 + 1] = n8[i * 4 + 1] / 127; N[i * 3 + 2] = n8[i * 4 + 2] / 127; }
        let I = idx; if (m < 0) { I = new Uint16Array(idx); for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } }
        g.setIndex(new THREE.BufferAttribute(I, 1)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, d.uv, nv * 2), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, d.ji, nv * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, d.jw, nv * 4), 4, true));
        this.geo[s][n] = g;
      }
    }
    this.L = this.make('L'); this.R = this.make('R');
  },
  make(side) {
    const B = this.meta.bones, m = side === 'R' ? -1 : 1, wrap = new THREE.Group(), bones = B.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }), inv = [];
    B.forEach((b, i) => { const v = b.v, o = b.p < 0 ? [0, 0, 0] : B[b.p].v; bones[i].position.set((v[0] - o[0]) * m, v[1] - o[1], v[2] - o[2]); (b.p < 0 ? wrap : bones[b.p]).add(bones[i]); inv.push(new THREE.Matrix4().makeTranslation(-v[0] * m, -v[1], -v[2])); });
    const sk = new THREE.Skeleton(bones, inv), H = { side, wrap, bones, sk };
    for (const n in this.geo[side]) { const me = new THREE.SkinnedMesh(this.geo[side][n], this.mats[n]); me.frustumCulled = false; wrap.add(me); me.bind(sk, new THREE.Matrix4()); }
    return H;
  },
  set(H, quats) { for (let b = 0; b < 17; b++) H.bones[b].quaternion.fromArray(quats[b]).normalize(); },
  mix(H, a, b, u) { for (let k = 0; k < 17; k++) H.bones[k].quaternion.fromArray(a[k]).normalize().slerp(_cq.fromArray(b[k]).normalize(), u); },
};

// ---- 08_weapons ----
// ===================== الأسلحة: وضعية الحمل والتعبئة كما في صورة صاحب اللعبة ومقطعيه، والإطلاق والارتداد، والقنبلة =====================
const VM_FOV = 46.8; // زاوية رؤية السلاح المقيسة من الصورة
const VM = {
  ak: { ads: [0, -0.0835, -0.235], port: [0.02, 0.05, -0.05], bolt: 0.085, flash: 0.5, refill: 1.08, kick: { z: 0.95, rx: 0.62, y: 0.16 }, k: [430, 27], snd: { cut: [[0, 0.52, 0.3], [0.6, 0.62, 1.0], [1.2, 0.52, 1.62]] } },
  deagle: { ads: [0, -0.0745, -0.40], port: [0.012, 0.062, -0.03], bolt: 0.05, flash: 0.46, refill: 0.8, kick: { z: 1.0, rx: 4.6, y: 0.5 }, k: [250, 21], snd: { cut: [[0, 0.55, 0.12], [0.78, 0.46, 0.5], [1.22, 0.27, 1.44]] } },
};
const GUN_KEYS = ['ak', 'deagle'];
const Weapons = {
  models: {}, order: [], cur: null, ammo: {}, reserve: {}, hasGrenade: true, state: 'idle', stateT: 0, stateDur: 0, nextFire: 0, time: 0, firing: false, fireSpread: 0, adsT: 0, ads: false,
  swayX: 0, swayY: 0, bobPhase: 0, airY: 0, shells: [], thrown: false, lastWheel: 0, grenades: [], shotsFired: 0, shotsHit: 0, emptyT: 0, heat: 0, slideT: 0,
  sz: { x: 0, v: 0 }, sr: { x: 0, v: 0 }, sy: { x: 0, v: 0 },
  init(renderer) {
    this.vmScene = new THREE.Scene(); this.vmCam = new THREE.PerspectiveCamera(VM_FOV, 1, 0.01, 10);
    this.vmHemi = new THREE.HemisphereLight(0xdfe9f5, 0x9a7f5a, 0.85); this.vmSun = new THREE.DirectionalLight(0xffe7c4, 3.1);
    this.vmFlash = new THREE.PointLight(0xffab52, 0, 1.6, 1.6); this.vmScene.add(this.vmHemi, this.vmSun, this.vmSun.target, this.vmFlash);
    this.vmScene.environment = WORLD.env || null; this.vmScene.environmentIntensity = 0.8;
    this.holder = new THREE.Group(); this.vmScene.add(this.holder); Hands.init();
    for (const k of GUN_KEYS) this.models[k] = this.build(k);
    this.models.he = this.buildNade();
    const sg = new THREE.CylinderGeometry(0.0048, 0.0052, 0.034, 10); sg.rotateX(Math.PI / 2); const brass = new THREE.MeshStandardMaterial({ color: 0xa8742a, metalness: 1, roughness: 0.42 });
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(sg, brass); m.visible = false; m.frustumCulled = false; this.vmScene.add(m); this.shells.push({ m, v: new V3(), w: new V3(), life: 0 }); }
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), FX.flashMaterial({ depthTest: false })); this.flash.visible = false; this.flash.frustumCulled = false; this.flash.renderOrder = 20; this.vmScene.add(this.flash);
    // خيط دخان خفيف من الفوهة بعد رشقة طويلة
    this.wisps = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TEX.wisp, transparent: true, depthWrite: false, opacity: 0, color: 0xbdb8b0 })); m.visible = false; m.frustumCulled = false; m.renderOrder = 19; this.vmScene.add(m); this.wisps.push({ m, t: 9, life: 1, v: new V3() }); }
  },
  build(key) {
    const cfg = VM[key], root = new THREE.Group(), gun = new THREE.Group(), inst = Assets.weaponInstance(key); root.add(gun); gun.add(inst.root); this.holder.add(root); root.visible = false;
    if (key === 'ak') inst.parts.bolt = this.splitBolt(inst.parts.body);
    return { key, w: WEAPONS[key], cfg, root, gun, inst, clip: Hands.clips[key], magHome: inst.parts.mag.position.clone() };
  },
  // ذراع التعمير جزء من شبكة الجسم: نفصل مثلثاتها لتتحرك وحدها
  splitBolt(body) {
    const g = new THREE.Group(); body.parent.add(g); const v = new V3();
    body.traverse((o) => {
      if (!o.isMesh || !o.geometry.index) return; const P = o.geometry.attributes.position, I = o.geometry.index.array, a = [], b = []; o.updateMatrix();
      const ins = (i) => { v.fromBufferAttribute(P, i).applyMatrix4(o.matrix); return v.x > 0.0149 && v.x < 0.0392 && v.y > 0.0424 && v.y < 0.0516 && v.z > -0.1466 && v.z < -0.1404; };
      for (let i = 0; i < I.length; i += 3) (ins(I[i]) && ins(I[i + 1]) && ins(I[i + 2]) ? b : a).push(I[i], I[i + 1], I[i + 2]);
      if (!b.length) return; const A = o.geometry.clone(), B = o.geometry.clone(), T = P.count > 65535 ? Uint32Array : Uint16Array; A.setIndex(new THREE.BufferAttribute(new T(a), 1)); B.setIndex(new THREE.BufferAttribute(new T(b), 1)); o.geometry = A;
      const m = new THREE.Mesh(B, o.material); m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.frustumCulled = false; g.add(m);
    }); return g;
  },
  buildNade() {
    const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun); this.holder.add(root); root.visible = false;
    const n = Assets.nade.clone(true); this.nadeVM = new THREE.Group(); this.nadeVM.add(n);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0014, 6, 20), new THREE.MeshStandardMaterial({ color: 0xc9c4b8, metalness: 1, roughness: 0.3 })); this.ring = ring;
    return { key: 'he', w: WEAPONS.he, cfg: {}, root, gun };
  },
  setup() {
    this.order = ['ak', 'deagle', 'he']; for (const k in this.models) this.models[k].root.visible = false;
    this.ammo = { he: 1 }; this.reserve = {}; for (const k of GUN_KEYS) { this.ammo[k] = WEAPONS[k].mag; this.reserve[k] = WEAPONS[k].mag * (WEAPONS[k].mags - 1); }
    this.hasGrenade = true; this.thrown = false; this.cur = null; this.state = 'idle'; this.fireSpread = 0; this.shotsFired = this.shotsHit = 0; this.emptyT = 0; this.heat = 0; this.slideT = 0;
    for (const s of [this.sz, this.sr, this.sy]) s.x = s.v = 0; for (const s of this.shells) { s.m.visible = false; s.life = 0; } this.flash.visible = false; this.clearGrenades(); this.equip('ak', true);
  },
  // ذخيرة وقنبلة جديدتان مع كل سؤال
  refill() { for (const k of GUN_KEYS) this.reserve[k] = WEAPONS[k].mag * 3; if (!this.hasGrenade && this.state !== 'throw') { this.hasGrenade = true; this.ammo.he = 1; this.thrown = false; } HUD.weapon(); },
  noAmmoMsg() { const o = GUN_KEYS.find((k) => k !== this.cur && (this.ammo[k] > 0 || this.reserve[k] > 0)); return o ? 'انتهت أمشاط هذا السلاح، بدّل إلى ' + WEAPONS[o].name : this.hasGrenade ? 'انتهت الذخيرة، بقيت القنبلة' : 'انتهت الذخيرة'; },
  get speed() { return WEAPONS[this.cur] ? WEAPONS[this.cur].speed : 5; },
  equip(key, instant) {
    if (key === 'he' && !this.hasGrenade) return false; if (key === this.cur && !instant) return false; if (this.state === 'throw') return false;
    if (this.state === 'reload') SFX.cancelReload(); SFX.stopGuns(); if (this.cur) this.models[this.cur].root.visible = false;
    if (this.cur && this.cur !== 'he') this.prev = this.cur;
    this.cur = key; const m = this.models[key]; m.root.visible = true;
    // اليدان تنتقلان إلى السلاح الجديد
    m.gun.add(Hands.R.wrap); m.gun.add(Hands.L.wrap); Hands.L.wrap.visible = Hands.R.wrap.visible = true;
    this.state = 'draw'; this.stateT = 0; this.stateDur = instant ? 0.45 : WEAPONS[key].draw; Touch.ads = false; if (Touch.onWeapon) Touch.onWeapon(key); this.nextFire = Math.max(this.nextFire, this.time + 0.05);
    if (!instant) SFX.equipSnd(key); HUD.weapon();
    if (key === 'he') HUD.hint(`صوّب على الطائرة ثم اضغط ${FIRE_WORD()} لرمي القنبلة`, 3); return true;
  },
  cycle(dir) { if (this.time - this.lastWheel < 0.12) return; this.lastWheel = this.time; const a = this.order.filter((k) => k !== 'he' || this.hasGrenade); let i = a.indexOf(this.cur); i = (i + dir + a.length) % a.length; this.equip(a[i]); },
  startReload() {
    const w = WEAPONS[this.cur]; if (!w || this.cur === 'he' || this.state === 'reload' || this.state === 'throw') return; if (this.ammo[this.cur] >= w.mag) return; if (!(this.reserve[this.cur] > 0)) { HUD.hint(this.noAmmoMsg(), 2.2); return; }
    this.state = 'reload'; this.stateT = 0; this.stateDur = this.models[this.cur].clip.dur; this.reloadEmpty = this.ammo[this.cur] === 0; this.filled = false; Touch.ads = false; SFX.reloadCuts(this.cur, VM[this.cur].snd.cut); HUD.hint('', 0);
  },
  spreadNow() {
    const w = WEAPONS[this.cur]; if (!w || this.cur === 'he') return 0; let s = w.spreadBase + this.fireSpread; const sp = Player.speedH; s += w.spreadMove * clamp((sp - 0.9) / Math.max(0.5, w.speed - 0.9), 0, 1);
    if (!Player.onGround) s += w.spreadAir; if (Player.stance === 2) s *= 0.55; else if (Player.crouching && Player.onGround) s *= 0.72; return s * (1 - 0.65 * this.adsT);
  },
  update(dt) {
    this.time += dt;
    if (Player.alive) {
      if (Input.hit('Digit1') || Input.hit('Numpad1')) this.equip('ak'); if (Input.hit('Digit2') || Input.hit('Numpad2')) this.equip('deagle');
      if (Input.hit('Digit4') || Input.hit('Numpad4')) { if (!this.hasGrenade) HUD.hint('استعملت قنبلة هذا السؤال، ولك واحدة جديدة مع السؤال التالي', 2); else this.equip('he'); }
      if (Input.wheel) this.cycle(Input.wheel > 0 ? 1 : -1); if (Input.hit('KeyR')) this.startReload();
    }
    const canAds = this.cur !== 'he' && this.state !== 'reload' && this.state !== 'throw' && this.state !== 'draw' && Player.alive && !Player.sprinting;
    this.ads = canAds && (Input.adsHeld || Touch.ads); this.adsT = damp(this.adsT, this.ads ? 1 : 0, 13, dt); if (this.adsT < 0.002) this.adsT = 0;
    this.stateT += dt; const w = WEAPONS[this.cur];
    if (this.state === 'draw' && this.stateT >= this.stateDur) this.state = 'idle';
    if (this.state === 'reload') {
      if (!this.filled && this.stateT >= VM[this.cur].refill) { this.filled = true; const take = Math.min(w.mag - this.ammo[this.cur], this.reserve[this.cur] || 0); this.ammo[this.cur] += take; this.reserve[this.cur] -= take; HUD.ammo(); } // تمتلئ لحظة دخول المخزن كما في المقطعين
      if (this.stateT >= this.stateDur) this.state = 'idle';
    }
    if (this.state === 'throw') this.updateThrow(); this.firing = false;
    // ضغطة الإطلاق أثناء إخراج السلاح أو القنبلة لا تضيع: تُنفَّذ لحظة اكتمال الإخراج
    if (Input.firePressed && this.state === 'draw') this.late = true; const late = this.late && this.state === 'idle'; if (this.state !== 'draw') this.late = false;
    if (Player.alive && Game.state === 'playing' && this.state === 'idle' && (Input.fireHeld || Input.firePressed || late)) this.tryFire(Input.firePressed || late);
    if (!(Input.fireHeld && Player.alive && Game.state === 'playing' && this.state === 'idle' && this.ammo[this.cur] > 0)) SFX.stopGuns();
    this.fireSpread = damp(this.fireSpread, 0, this.firing ? 0.5 : 6.5, dt); this.heat = Math.max(0, this.heat - dt * 0.22);
    this.animate(dt); this.updateShells(dt); this.updateGrenades(dt);
  },
  tryFire(pressed) {
    const key = this.cur, w = WEAPONS[key]; if (key === 'he') { if (pressed) this.startThrow(); return; } if (!w.auto && !pressed) return; if (this.time < this.nextFire) return;
    if (this.ammo[key] <= 0) { if (pressed || this.reserve[key] > 0) SFX.dry(w.kind); this.nextFire = this.time + 0.3; this.startReload(); return; }
    this.nextFire = this.time + w.interval; this.ammo[key]--; this.firing = true; this.shoot(w, pressed); HUD.ammo(); if (this.ammo[key] === 0) HUD.hint(this.reserve[key] > 0 ? `اضغط ${RELOAD_WORD()} لتعبئة السلاح` : this.noAmmoMsg(), 2.2);
  },
  shoot(w, pressed) {
    const cam = Game.camera, spread = this.spreadNow(), dir = cam.getWorldDirection(new V3()), right = new V3().setFromMatrixColumn(cam.matrixWorld, 0), up = new V3().setFromMatrixColumn(cam.matrixWorld, 1), r = Math.tan(Math.sqrt(Math.random()) * spread * DEG), a = Math.random() * Math.PI * 2;
    dir.addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const m = this.models[this.cur], c = m.cfg, res = Game.shootRay(cam.position.clone(), dir, w.dmg); this.shotsFired++; if (res.hitBot) this.shotsHit++;
    // موضع الفوهة في العالم مطابق لموضعها على الشاشة، فيخرج خط الرصاص من السلاح نفسه
    const mz = this.muzzleWorld(new V3()); FX.muzzle(mz); if (res.point && (this.shotsFired % 2 || w.kind === 'pistol')) FX.tracer(mz, res.point, { v: 330, len: 13, w: 0.011, op: 0.8 });
    this.fireSpread = Math.min(w.maxFireSpread, this.fireSpread + w.spreadFire); const st = (1 - 0.3 * this.adsT) * (Player.stance === 2 ? 0.7 : 1);
    Player.recoilP = Math.min(w.kickMax, Player.recoilP + w.kick * rand(0.75, 1.1) * st); Player.recoilY += rand(-1, 1) * w.kickYaw * st; Player.shake = Math.max(Player.shake, w.kind === 'pistol' ? 0.16 : 0.09); SFX.shot(w.sound, w.interval, pressed);
    const ak = 1 - 0.45 * this.adsT; this.sz.v += c.kick.z * ak; this.sr.v += c.kick.rx * rand(0.85, 1.15) * ak; this.sy.v += c.kick.y * rand(-1, 1) * ak; this.slideT = 1; this.heat = Math.min(1, this.heat + (w.kind === 'pistol' ? 0.12 : 0.055));
    const u = this.flash.material.uniforms; u.map.value = TEXTURE_FX.flash; u.k.value = randInt(0, 7); u.rot.value = rand(0, 6.28); const s = c.flash * rand(0.75, 1.2) * (1 - 0.35 * this.adsT); u.sz.value.set(s, s); this.flashT = 0.045; this.flash.visible = true; this.ejectShell(m); if (this.heat > 0.3 && Math.random() < 0.7) this.wisp();
  },
  muzzleVM(out) { const m = this.models[this.cur], z = m.inst.meta.muzzle; m.inst.root.updateWorldMatrix(true, false); return out.set(z[0], z[1], z[2] - 0.02).applyMatrix4(m.inst.root.matrixWorld); },
  muzzleWorld(out) { this.muzzleVM(out); const cam = Game.camera, k = Math.tan(cam.fov * DEG / 2) / Math.tan(VM_FOV * DEG / 2); out.x *= k; out.y *= k; return out.multiplyScalar(1.15).applyMatrix4(cam.matrixWorld); },
  wisp() { const w = this.wisps.find((x) => x.t >= x.life); if (!w) return; this.muzzleVM(w.m.position); w.t = 0; w.life = rand(0.7, 1.2); w.v.set(rand(-0.03, 0.03), rand(0.07, 0.14), rand(-0.1, 0)); w.m.rotation.z = rand(0, 6); w.m.visible = true; w.r = rand(-0.8, 0.8); },
  ejectShell(m) {
    const s = this.shells.find((x) => !x.m.visible) || this.shells[0], e = m.cfg.port; m.inst.root.updateWorldMatrix(true, false); s.m.position.set(e[0], e[1], e[2]).applyMatrix4(m.inst.root.matrixWorld); s.m.quaternion.setFromRotationMatrix(m.inst.root.matrixWorld);
    s.v.set(rand(0.9, 1.5), rand(0.9, 1.5), rand(0.05, 0.45)); s.w.set(rand(-24, 24), rand(-24, 24), rand(-24, 24)); s.life = 0.6; s.m.visible = true;
  },
  updateShells(dt) {
    for (const s of this.shells) { if (!s.m.visible) continue; s.life -= dt; if (s.life <= 0) { s.m.visible = false; continue; } s.v.y -= 6.5 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt; }
    for (const w of this.wisps) { if (w.t >= w.life) continue; w.t += dt; if (w.t >= w.life) { w.m.visible = false; continue; } const k = w.t / w.life; w.m.position.addScaledVector(w.v, dt); w.m.rotation.z += w.r * dt; w.m.scale.setScalar(0.03 + k * 0.16); w.m.material.opacity = 0.16 * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.1)) * (1 - k); }
  },
  spring(s, k, dt) { const n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-k[0] * s.x - k[1] * s.v) * h; s.x += s.v * h; } },
  animate(dt) {
    const m = this.models[this.cur]; if (!m) return; const cam = Game.camera, w = m.w, cfg = m.cfg; _q1.copy(cam.quaternion).invert();
    this.vmSun.position.copy(SUN_DIR).applyQuaternion(_q1).multiplyScalar(5); this.vmHemi.position.set(0, 1, 0).applyQuaternion(_q1); this.vmScene.environmentRotation && this.vmScene.environmentRotation.setFromQuaternion(_q1);
    const shade = WORLD.shadeAt ? WORLD.shadeAt(Player.pos) : 0; this.vmSun.intensity = damp(this.vmSun.intensity, 3.1 * (1 - 0.85 * shade), 8, dt);
    // تمايل السلاح مع النظر والمشي، والتنفس
    const pl = Game.state === 'playing', mx = pl ? Input.mx : 0, my = pl ? Input.my : 0; this.swayX = damp(this.swayX, clamp(-mx * 0.0004, -0.03, 0.03), 9, dt); this.swayY = damp(this.swayY, clamp(my * 0.0004, -0.03, 0.03), 9, dt);
    const sp = Player.onGround ? Player.speedH : 0, spf = clamp(sp / 5, 0, 1); this.bobPhase += dt * (3 + sp * 1.55); const bx = Math.sin(this.bobPhase) * 0.0075 * spf, by = -Math.abs(Math.cos(this.bobPhase)) * 0.009 * spf, idle = Math.sin(this.time * 1.7) * 0.0012; this.airY = damp(this.airY, clamp(-Player.vel.y * 0.004, -0.03, 0.03), 8, dt);
    if (cfg.k) { this.spring(this.sz, cfg.k, dt); this.spring(this.sr, cfg.k, dt); this.spring(this.sy, cfg.k, dt); }
    const a = smooth(this.adsT), na = 1 - 0.8 * a, st = this.state, P = m.gun.position, Q = m.gun.quaternion; let ox = 0, oy = 0, rx = 0, rz = 0;
    if (st === 'draw') { const k = 1 - easeOutCubic(clamp(this.stateT / this.stateDur, 0, 1)); oy -= k * 0.22; rx -= k * 0.75; rz += k * 0.22; ox += k * 0.03; } if (!Player.alive) oy -= Math.min(0.4, Player.deathT * 0.4); if (Player.stance === 2) oy -= (1 - a) * 0.012;
    if (this.cur === 'he') { this.animateNade(m, ox + this.swayX + bx, oy + this.swayY + by + idle + this.airY, rx, rz); return; }
    const C = m.clip.at(st === 'reload' ? this.stateT : 0), parts = m.inst.parts; C.pose('gun', _gp, _gq);
    // وضعية الحمل ← التصويب بالمنظار
    _ip.copy(C.idleP); _iq.copy(C.idleQ); if (a > 0) { _ip.lerp(_ap.fromArray(cfg.ads), a); _iq.slerp(_qI, a); }
    P.copy(_ip).applyQuaternion(_gq).add(_gp); Q.copy(_gq).multiply(_iq);
    // ارتداد حول المقبض، ثم التمايل
    _e1.set(rx + this.sr.x * (1 - 0.5 * a), this.swayX * 1.1 * na + this.sy.x * 0.5, rz + this.swayX * 0.6 * na + this.sy.x); _q2.setFromEuler(_e1); _pp.set(P.x, P.y - 0.05, P.z + 0.12); P.sub(_pp).applyQuaternion(_q2).add(_pp); Q.premultiply(_q2); P.x += ox + (this.swayX + bx) * na; P.y += oy + (this.swayY + by + idle) * na + this.airY * na; P.z += this.sz.x;
    // المخزن والأقسام واليدان
    C.pose('mag', _mp, _mq); parts.mag.position.copy(m.magHome).add(_mp); parts.mag.quaternion.copy(_mq);
    this.slideT = Math.max(0, this.slideT - dt / (w.kind === 'pistol' ? 0.11 : 0.075)); let back = cfg.bolt * Math.sin(Math.PI * Math.min(1, (1 - this.slideT) * 1.25 + 0.2)) * (this.slideT > 0 ? 1 : 0); back = Math.max(0, back);
    const ax = C.auxNow; if (st === 'reload') back = this.cur === 'deagle' && this.reloadEmpty && this.stateT < 1.5 ? cfg.bolt : ax; else if (this.cur === 'deagle' && this.ammo.deagle === 0 && st !== 'draw') back = cfg.bolt;
    if (parts.bolt) parts.bolt.position.z = back; if (parts.slide) parts.slide.position.z = back;
    C.pose('lh', Hands.L.wrap.position, Hands.L.wrap.quaternion); C.bones(C.lb, Hands.L);
    if (C.rb) { C.pose('rh', Hands.R.wrap.position, Hands.R.wrap.quaternion); C.bones(C.rb, Hands.R); } else { Hands.R.wrap.position.copy(C.r0p); Hands.R.wrap.quaternion.copy(C.r0q); Hands.set(Hands.R, C.rb0); }
    // السبابة تضغط الزناد لحظة الإطلاق
    if (this.slideT > 0.3) Hands.R.bones[5].quaternion.multiply(_q2.setFromAxisAngle(_xAxis, -0.16 * this.slideT));
    if (this.flashT > 0) { this.flashT -= dt; this.muzzleVM(this.flash.position); this.flash.material.uniforms.op.value = this.flashT > 0.022 ? 0.62 : 0.26; this.vmFlash.position.copy(this.flash.position); this.vmFlash.position.z += 0.05; this.vmFlash.intensity = this.flashT > 0 ? 0.9 : 0; if (this.flashT <= 0) this.flash.visible = false; } else this.vmFlash.intensity = 0;
  },
  // ===== القنبلة المساعدة: تُرمى إلى حيث يصوّب اللاعب، فإن بلغت الطائرة أو قريباً منها أسقطتها وحُسبت الإجابة صحيحة =====
  startThrow() { if (!this.hasGrenade || this.state !== 'idle') return; this.state = 'throw'; this.stateT = 0; this.stateDur = 1.0; this.thrown = false; this.pinned = false; SFX.pin(0.2); HUD.hint('', 0); },
  animateNade(m, ox, oy, rx, rz) {
    const N = Hands.poses, L = Hands.L, R = Hands.R, t = this.state === 'throw' ? this.stateT : -1, G = m.gun; G.position.set(0, 0, 0); G.quaternion.identity(); this.flash.visible = false; this.vmFlash.intensity = 0;
    const key = (K, tt, out) => { let i = 0; while (i < K.length - 2 && tt > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = smooth(clamp((tt - a[0]) / (b[0] - a[0]), 0, 1)); for (let j = 0; j < 6; j++) out[j] = lerp(a[j + 1], b[j + 1], u); return out; };
    const r = key(NADE.R, t, _k6); R.wrap.position.set(r[0] + ox, r[1] + oy, r[2]); basisQ(R.wrap.quaternion, r[3], r[4], r[5]); R.wrap.quaternion.premultiply(_q2.setFromEuler(_e1.set(rx, 0, rz)));
    const open = this.thrown ? clamp((t - 0.6) / 0.1, 0, 1) : 0; Hands.mix(R, N.nade, N.open, open);
    const l = key(NADE.L, t, _k6); L.wrap.visible = t >= 0 && t < 0.52; L.wrap.position.set(l[0] + ox, l[1] + oy, l[2]); basisQ(L.wrap.quaternion, l[3], l[4], l[5]); Hands.set(L, N.pinch);
    if (this.nadeVM.parent !== R.wrap) R.wrap.add(this.nadeVM); this.nadeVM.visible = !this.thrown && this.cur === 'he'; this.nadeVM.position.set(0.004, 0.088, -0.041); this.nadeVM.rotation.set(0, Math.PI / 2, 0);
    const pulled = t > 0.24; if (pulled) { if (this.ring.parent !== L.wrap) L.wrap.add(this.ring); this.ring.position.set(0.032, 0.125, -0.062); this.ring.rotation.set(1.2, 0.4, 0); } else { if (this.ring.parent !== this.nadeVM) this.nadeVM.add(this.ring); this.ring.position.set(0.016, 0.004, -0.058); this.ring.rotation.set(0.3, 1.2, 0); }
  },
  updateThrow() {
    if (!this.thrown && this.stateT > 0.62) { this.thrown = true; this.releaseGrenade(); }
    if (this.stateT >= this.stateDur) { this.state = 'idle'; this.hasGrenade = false; this.ammo.he = 0; this.nadeVM.visible = false; if (this.nadeVM.parent) this.nadeVM.parent.remove(this.nadeVM); HUD.weapon(); this.equip(this.prev || 'ak'); }
  },
  releaseGrenade() {
    SFX.throwWhoosh(); const cam = Game.camera, dir = cam.getWorldDirection(new V3()), right = new V3().setFromMatrixColumn(cam.matrixWorld, 0), start = cam.position.clone().addScaledVector(dir, 0.55).addScaledVector(right, 0.16);
    // الهدف: الطائرة التي تحت علامة التصويب أو قريباً منها، وتتبعها القنبلة في حركتها. وإلا طارت بقوسها الطبيعي
    const hit = Planes.nadeTarget(cam.position, dir), g = Assets.nade.clone(true); g.scale.setScalar(1.6); g.position.copy(start); Game.scene.add(g);
    const G = { g, p: start.clone(), t: 0, hit, spin: new V3(rand(7, 11), rand(-3, 3), rand(3, 7)), trail: 0 };
    if (hit) { const d = start.distanceTo(hit.point); G.T = clamp(d / 24, 0.55, 1.15); G.s = start.clone(); G.lift = 0.5 * 11 * G.T * G.T; } else { G.v = dir.clone().multiplyScalar(21).add(new V3(0, 3.2, 0)).addScaledVector(Player.vel, 0.5); G.fuse = 2.4; }
    this.grenades.push(G); Player.punchP -= 1.2;
  },
  updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const G = this.grenades[i]; G.t += dt; let boom = null;
      if (G.hit) { const k = Math.min(1, G.t / G.T), q = Planes.nadePoint(G.hit); G.p.lerpVectors(G.s, q, k); G.p.y += G.lift * 4 * k * (1 - k) * 0.5; if (k >= 1) boom = G.p; }
      else { G.v.y -= 15 * dt; const a = G.p.clone(); G.p.addScaledVector(G.v, dt); const d = G.p.clone().sub(a), l = d.length(), wh = worldRaycast(a, d.divideScalar(l || 1), l); if (wh) { G.p.copy(a).addScaledVector(d, Math.max(0, wh.t - 0.05)); const n = new V3(wh.nx, wh.ny, wh.nz), vn = G.v.dot(n); G.v.addScaledVector(n, -1.4 * vn).multiplyScalar(0.55); if (Math.abs(vn) > 2) SFX.nadeBounce(G.p); } G.fuse -= dt; if (G.fuse <= 0 || Planes.nadeClose(G.p)) boom = G.p; }
      G.g.position.copy(G.p); G.g.rotation.x += G.spin.x * dt; G.g.rotation.y += G.spin.y * dt; G.g.rotation.z += G.spin.z * dt; G.trail -= dt; if (G.trail <= 0) { G.trail = 0.028; FX.puffs.spawn({ x: G.p.x, y: G.p.y, z: G.p.z, vy: 0.2, s0: 0.12, s1: 0.5, life: 0.7, c: [0.5, 0.49, 0.47], a: 0.3 }); }
      if (boom) { Game.scene.remove(G.g); this.grenades.splice(i, 1); Game.grenadeBoom(G.p.clone(), G.hit); }
    }
  },
  clearGrenades() { for (const g of this.grenades) Game.scene.remove(g.g); this.grenades.length = 0; },
};
// مسار اليدين عند الرمي: [الزمن، موضع الرسغ س ص ع، ثم دوران ظهر اليد]
const NADE = {
  R: [[-1, 0.165, -0.215, -0.40, 0.25, 0.35, 0.18], [0, 0.165, -0.215, -0.40, 0.25, 0.35, 0.18], [0.2, 0.12, -0.185, -0.39, 0.3, 0.2, 0.1], [0.3, 0.13, -0.19, -0.39, 0.25, 0.25, 0.12], [0.52, 0.27, -0.06, -0.26, -0.45, 0.5, 0.1], [0.62, 0.17, 0.0, -0.46, 0.55, 0.2, 0.2], [0.72, 0.04, -0.12, -0.52, 1.25, -0.1, 0.35], [1.0, 0.03, -0.5, -0.4, 1.4, -0.2, 0.4]],
  L: [[-1, -0.3, -0.42, -0.36, 0.4, 0.2, -0.9], [0, -0.3, -0.42, -0.36, 0.4, 0.2, -0.9], [0.17, 0.0, -0.205, -0.385, 0.5, 0.35, -1.15], [0.24, 0.0, -0.205, -0.385, 0.5, 0.35, -1.15], [0.36, -0.13, -0.235, -0.36, 0.4, 0.3, -1.1], [0.52, -0.3, -0.46, -0.34, 0.4, 0.2, -0.9]],
};
// دوران اليد: x ميل الأصابع إلى الأمام، y التفاف حول الساعد، z ميل جانبي. الأصل: الأصابع إلى الأعلى وراحة اليد إلى الداخل
const basisQ = (Q, x, y, z) => { Q.setFromEuler(_e2.set(-x, 0, z, 'XYZ')); _q3.setFromEuler(_e2.set(0, Math.PI / 2 + y, 0)); Q.multiply(_q3); };
const _gp = new V3(), _gq = new THREE.Quaternion(), _mp = new V3(), _mq = new THREE.Quaternion(), _ip = new V3(), _iq = new THREE.Quaternion(), _ap = new V3(), _pp = new V3(), _qI = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _e1 = new THREE.Euler(), _e2 = new THREE.Euler(), _xAxis = new V3(1, 0, 0), _k6 = [0, 0, 0, 0, 0, 0];

// ---- 09_planes ----
// ===================== الطائرات (مجسمات تريبو) واللوحات المعلّقة بالسلاسل =====================
const JET_S = 15.5;            // مقياس الطائرة: عرض الجناحين ≈ 13.3 متراً
const BW = 6.1, BH = BW * 0.49; // عرض اللوحة وارتفاع إطارها
const HANG = -1.05, DROP = 1.75; // نقطة التعليق تحت الجناح، وطول السلسلة
const UNDER = 6.1; // ما ينزل تحت مركز الطائرة: السلاسل واللوحات
const TXW = 768, TXH = 352;
const _pa = new V3(), _pb = new V3(), _pc = new V3(), _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pi = new THREE.Matrix4();
const Planes = {
  list: [], falling: [], wrecks: [], chunks: [], spawnT: 0, nid: 0,
  init(scene) {
    this.scene = scene;
    const shade = (root, rough) => root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      const m = o.material; m.envMapIntensity = 1.5; if (rough) { m.roughness = rough; m.metalness = 0.35; }
      for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = MAX_ANISO;
    });
    this.jet = Assets.jet; shade(this.jet);
    // إضاءة ذاتية خفيفة من ألوان المجسم نفسه: بطن الطائرة يبقى واضحاً وهي فوق اللاعب
    const grade = 'diffuseColor.rgb = mix(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * vec3(1.06, 0.88, 0.62), diffuseColor.rgb, 0.42) * 0.86;';
    this.jet.traverse((o) => { if (o.isMesh) { const m = o.material; m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.05; m.envMapIntensity = 0.95; m.roughness = 0.62; m.metalness = 0.2; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + grade); }; m.customProgramCacheKey = () => 'jet'; } }); this.grade = grade;
    this.board = Assets.board; shade(this.board);
    this.board.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.08; } });
    this.textGeo = new THREE.PlaneGeometry(BW * 0.865, BW * 0.865 * TXH / TXW);
    // حلقة سلسلة واحدة تتكرر
    const link = new THREE.TorusGeometry(0.085, 0.028, 6, 12); link.scale(1, 1.55, 1); this.linkGeo = link;
    this.linkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, metalness: 0.85, roughness: 0.42, envMapIntensity: 1.6 });
    this.splitJet();
    // مواضع الإطلاق بإحداثيات الطائرة (مقدمة الجناحين)
    this.guns = [new V3(-3.8, -0.8, 2.9), new V3(3.8, -0.8, 2.9)];
  },
  // أجزاء الطائرة الأربعة (البدن، الجناحان، الذيل): تنفصل عند التحطم، والحواف متعرّجة كالمعدن الممزق
  splitJet() {
    this.partGeo = {}; const v = new V3(); let mesh; this.jet.updateMatrixWorld(true); this.jet.traverse((o) => { if (o.isMesh) mesh = o; });
    const g = mesh.geometry, P = g.attributes.position, I = g.index.array, L = { body: [], wl: [], wr: [], tail: [] }, X = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld).multiplyScalar(JET_S); X[i * 3] = v.x; X[i * 3 + 1] = v.y; X[i * 3 + 2] = v.z; }
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = (X[a] + X[b] + X[c]) / 3, z = (X[a + 2] + X[b + 2] + X[c + 2]) / 3, j = Math.sin(z * 4.1) * 0.16 + Math.sin(z * 9.7 + 1) * 0.09, k = Math.sin(x * 5.3) * 0.2 + Math.sin(x * 11 + 2) * 0.1;
      const n = z < -4.6 + k ? 'tail' : x > 2.05 + j ? 'wr' : x < -2.05 - j ? 'wl' : 'body'; L[n].push(I[i], I[i + 1], I[i + 2]);
    }
    for (const n in L) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new (P.count > 65535 ? Uint32Array : Uint16Array)(L[n]), 1)); this.partGeo[n] = q; }
    this.jetMesh = mesh; this.partAt = { wl: new V3(-4.2, -0.1, -2.2), wr: new V3(4.2, -0.1, -2.2), tail: new V3(0, 0.2, -6.9), body: new V3(0, -0.1, 0.6) };
  },
  // خامة طائرة تحترق: سواد يزحف على الدهان بنقش عشوائي، وحوافه جمر متوهّج
  burnMaterial() {
    const m = this.jetMesh.material.clone(); m.side = THREE.DoubleSide; const u = { value: 0 }, ash = { value: 0 }; m.userData.burn = u; m.userData.ash = ash;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uBurn = u; sh.uniforms.uAsh = ash; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + this.grade).replace('#include <common>', '#include <common>\nuniform float uBurn, uAsh; varying vec3 vOP;\nfloat bh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat bq = bn(vOP * 9.0) * 0.55 + bn(vOP * 24.0) * 0.3 + bn(vOP * 60.0) * 0.15; float bk = smoothstep(bq - 0.05, bq + 0.12, uBurn * 1.15); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.011, 0.010) * (0.6 + bq), bk); totalEmissiveRadiance *= 1.0 - bk; float be = smoothstep(0.055, 0.0, abs(uBurn * 1.15 - bq)) * step(0.02, uBurn) * (1.0 - smoothstep(0.92, 1.0, uBurn)); totalEmissiveRadiance += vec3(2.1, 0.42, 0.04) * be * be * (0.3 + bn(vOP * 90.0)); if (uAsh > 0.0) { float as = 0.16 + uAsh * 0.74; if (bq < as) discard; totalEmissiveRadiance += vec3(3.4, 0.8, 0.09) * smoothstep(0.075, 0.0, bq - as); }');
    }; m.customProgramCacheKey = () => 'jetburn2'; return m;
  },
  reset() {
    for (const p of this.list) this.disposePlane(p);
    for (const f of this.falling) this.disposeFall(f);
    for (const w of this.wrecks) this.disposeWreck(w); for (const c of this.chunks) this.scene.remove(c.o);
    this.list = []; this.falling = []; this.wrecks = []; this.chunks = []; this.spawnT = 0.9;
  },
  disposePlane(p) {
    this.scene.remove(p.group);
    for (const b of p.boards) { b.chain.dispose(); if (b.attached) { b.tex.dispose(); b.text.material.dispose(); } }
    if (p.engine) p.engine.stop(); if (p.fall) p.fall.stop();
  },
  disposeFall(f) { this.scene.remove(f.o); f.b.tex.dispose(); f.b.text.material.dispose(); },
  // لوحة الجواب: خلفية بيضاء بزوايا مشطوفة كالمجسم، وإطار بلون الخيار
  makeBoardTexture(opt, color) {
    const c = cnv(TXW, TXH), x = c.getContext('2d'), k = 46;
    const path = (m) => { x.beginPath(); x.moveTo(k + m * 0.4, m); x.lineTo(TXW - k - m * 0.4, m); x.lineTo(TXW - m, k + m * 0.4); x.lineTo(TXW - m, TXH - k - m * 0.4); x.lineTo(TXW - k - m * 0.4, TXH - m); x.lineTo(k + m * 0.4, TXH - m); x.lineTo(m, TXH - k - m * 0.4); x.lineTo(m, k + m * 0.4); x.closePath(); };
    path(0); x.fillStyle = color; x.fill(); path(18); x.fillStyle = '#fffdf6'; x.fill();
    const text = optText(opt), pic = opt.e || '';
    if (pic && !text) { x.font = `190px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pic, TXW / 2, TXH / 2 + 8); }
    else {
      const y0 = 26;
      const fit = fitText(x, text, TXW - 84, TXH - y0 - 30, 140, 20, 900);
      drawCenteredLines(x, fit, TXW / 2, (y0 + TXH - 30) / 2, '#16202c');
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
    return { c, x, tex };
  },
  heightAt(x, z) {
    let h = 0;
    for (const c of WORLD.colliders) {
      if (c.tag === 'invisible' || c.cyl || c.maxY < 2.5) continue;
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.maxY > h) h = c.maxY;
    }
    return h;
  },
  // أقل ارتفاع يجعل اللوحات كلها ظاهرة من موقع اللاعب (نفحص خطاً لكل طرف من الصف)
  clearAlt(hx, hz, n) {
    const e = Player.pos, eye = 1.6; let need = 0;
    const dx = hx - e.x, dz = hz - e.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L;
    const W = ((n || 3) * (BW + 0.35)) / 2 + 0.6;
    for (const off of [-W, -W * 0.66, -W * 0.33, 0, W * 0.33, W * 0.66, W]) for (let i = 1; i <= 22; i++) {
      const t = i / 21, x = e.x + (dx + rx * off) * t, z = e.z + (dz + rz * off) * t, h = this.heightAt(x, z);
      if (h > 0) need = Math.max(need, eye + (h + 0.6 - eye) / t);
    }
    return need;
  },
  chooseHover(diff, out, nearTheta) {
    const c = WORLD.playCenter; let best = null;
    const view = Math.atan2(-Math.sin(Player.yaw), Math.cos(Player.yaw)); // جهة نظر اللاعب
    for (let k = 0; k < 70; k++) {
      const th = nearTheta != null && k % 2 ? nearTheta + (Math.random() < 0.5 ? -1 : 1) * rand(22, 60) * DEG : view + rand(-1, 1) * (k % 3 ? 85 : 180) * DEG;
      const d = rand(diff.hoverDist[0], diff.hoverDist[1]) * (Touch.enabled ? 0.88 : 1);
      const base = rand(diff.hoverAlt[0], diff.hoverAlt[1]);
      const hx = Player.pos.x * 0.6 + c.x * 0.4 + Math.sin(th) * d, hz = Player.pos.z * 0.6 + c.z * 0.4 - Math.cos(th) * d;
      const alt = Math.max(base, this.clearAlt(hx, hz) + UNDER);
      const dev = Math.abs(Math.atan2(Math.sin(th - view), Math.cos(th - view)));
      const score = -(alt - base) * 1.7 - d * 0.5 - dev * 2.2 - (alt > 15 ? 30 : 0) + rand(0, 3);
      if (!best || score > best.score) best = { score, th, x: hx, z: hz, alt: Math.min(alt, 22) };
    }
    out.set(best.x, best.alt, best.z);
    return best.th;
  },
  spawn(q) {
    const diff = Game.diff, n = q.opts.length;
    const p = {
      id: ++this.nid, q, n, correct: q.a, answered: false, tried: [], state: 'enter', t: 0, age: 0, bank: 0, yaw: 0,
      pos: new V3(), prev: new V3(), vel: new V3(), acc: 0, plat: 0,
      fireT: diff.firstFire, burstLeft: 0, burstT: 0, chargeT: 0, gunIdx: 0,
      rocketT: diff.rocketEvery ? randRange(diff.rocketEvery) + 6 : Infinity, relocT: randRange(diff.relocate) + 3, events: [], jolt: new V3(), joltV: new V3(), smokeT: 0, hurt: 0,
    };
    p.H = new V3(); p.theta = this.chooseHover(diff, p.H); p.Hfrom = p.H.clone(); p.Hto = p.H.clone();
    const radial = new V3(Math.sin(p.theta), 0, -Math.cos(p.theta)), tangent = new V3(Math.cos(p.theta), 0, Math.sin(p.theta));
    p.S = p.H.clone().addScaledVector(radial, rand(70, 90)).addScaledVector(tangent, (Math.random() < 0.5 ? -1 : 1) * rand(25, 45)).add(new V3(0, rand(8, 18), 0));
    p.enterDur = rand(2.2, 2.7); p.pos.copy(p.S); p.prev.copy(p.S);
    const group = new THREE.Group(); p.group = group;
    p.body = new THREE.Group(); const jet = this.jet.clone(true); jet.scale.setScalar(JET_S); jet.position.set(0, -0.14 * JET_S, -0.1 * JET_S); p.body.add(jet); p.jet = jet; group.add(p.body);
    const gap = BW + 0.35;
    p.boards = q.opts.map((o, i) => {
      const col = OPT_COLORS[i % 3], bx = ((n - 1) / 2 - i) * gap; // الخيار الأول في أقصى اليمين
      const pivot = new THREE.Group(); pivot.position.set(bx, HANG, 0.4); group.add(pivot);
      const node = new THREE.Group(); node.position.y = -DROP - BH; pivot.add(node);
      const frame = this.board.clone(true); frame.scale.set(BW, BW, BW * 0.55); node.add(frame);
      const bt = this.makeBoardTexture(o, col);
      const text = new THREE.Mesh(this.textGeo, new THREE.MeshBasicMaterial({ map: bt.tex, transparent: true, toneMapped: false, fog: false }));
      text.position.set(0, BW * 0.25, BW * 0.055); text.renderOrder = 3; node.add(text);
      // سلسلتان من الحلقتين العلويتين إلى نقطة أقرب إلى جسم الطائرة
      const L = 9, chain = new THREE.InstancedMesh(this.linkGeo, this.linkMat, L * 2); chain.frustumCulled = false;
      for (let s = 0; s < 2; s++) {
        _pa.set((s ? 1 : -1) * BW * 0.27, -DROP + 0.12, 0.05);
        _pb.set(clamp((s ? 1 : -1) * 0.5 + (bx ? -Math.sign(bx) * 1.35 : 0), -3, 3), 0.25, -0.3);
        const dir = _pc.subVectors(_pb, _pa), len = dir.length(); dir.normalize(); _pq.setFromUnitVectors(new V3(0, 1, 0), dir);
        for (let k = 0; k < L; k++) {
          const u = (k + 0.5) / L, sc = len / L / 0.205;
          _pm.compose(new V3().lerpVectors(_pa, _pb, u), _pq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), k % 2 ? Math.PI / 2 : 0)), new V3(1, sc, 1));
          chain.setMatrixAt(s * L + k, _pm);
        }
      }
      pivot.add(chain);
      return Object.assign(bt, { i, col, pivot, node, text, chain, hp: diff.boardHP, attached: true, swing: 0, sv: 0, tilt: 0, tv: 0, shake: 0 });
    });
    group.position.copy(p.pos); this.scene.add(group);
    p.engine = SFX.engine(p.pos);
    p.k = Game.k; this.list.push(p); HUD.addQuestion(p);
    return p;
  },
  boardWorld(p, i) { p.group.updateMatrixWorld(true); return p.boards[i].text.getWorldPosition(new V3()); },
  centerWorld(p) { return p.group.getWorldPosition(new V3()); },
  current() { return this.list.find((p) => !p.answered && (p.state === 'enter' || p.state === 'hover')); },
  update(dt, real = dt) {
    const diff = Game.diff, cam = Game.camera;
    if (Game.state === 'playing' && !this.current()) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { const q = Game.nextQuestion(); if (q) this.spawn(q); this.spawnT = 1.5; }
    }
    const camRight = _pa.setFromMatrixColumn(cam.matrixWorld, 0).clone();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt; p.age += dt; p.prev.copy(p.pos); if (p.state === 'enter' || p.state === 'hover') p.prev.y -= p.lift || 0;
      for (let k = p.events.length - 1; k >= 0; k--) { const ev = p.events[k]; ev.t -= dt; if (ev.t <= 0) { p.events.splice(k, 1); ev.fn(); } }
      if (p.state === 'enter') {
        const k = Math.min(1, p.t / p.enterDur);
        p.pos.lerpVectors(p.S, this.hoverTarget(p, diff), easeOutCubic(k)); p.pos.y += Math.sin(k * Math.PI) * 3;
        if (k >= 1) { p.state = 'hover'; p.t = 0; }
        if (k > 0.55 && !p.answered && Game.state === 'playing' && Player.alive) this.updateFiring(p, dt, diff);
      } else if (p.state === 'hover') {
        p.relocT -= dt;
        if (p.relocT <= 0 && !p.answered) { p.relocT = randRange(diff.relocate) + 3; p.Hfrom.copy(p.H); p.theta = this.chooseHover(diff, p.Hto, p.theta); p.relocK = 0; }
        if (p.relocK != null && p.relocK < 1) { p.relocK = Math.min(1, p.relocK + dt / 3.6); p.H.lerpVectors(p.Hfrom, p.Hto, easeInOut(p.relocK)); }
        p.pos.copy(this.hoverTarget(p, diff));
        if (!p.answered && Game.state === 'playing' && Player.alive) this.updateFiring(p, dt, diff);
      } else if (p.state === 'leave') {
        const out = p.pos.clone().sub(cam.position).setY(0).normalize();
        p.vel.addScaledVector(out, 24 * dt).add(new V3(0, 9 * dt, 0)); p.pos.addScaledVector(p.vel, dt);
        if (p.t > 4.5) { this.disposePlane(p); this.list.splice(i, 1); continue; }
      } else if (p.state === 'dying') { if (this.stepDying(p, dt)) { this.disposePlane(p); this.list.splice(i, 1); continue; } }
      if (dt > 0 && p.state !== 'leave' && p.state !== 'dying') p.vel.subVectors(p.pos, p.prev).divideScalar(dt);
      // إن حجب مبنى أي لوحة عن اللاعب (لأنه تحرّك أو تحرّكت الطائرة) ترتفع حتى تظهر كلها
      if (p.state === 'enter' || p.state === 'hover') {
        p.liftT = (p.liftT || 0) - dt;
        if (p.liftT <= 0) { p.liftT = 0.2; p.liftW = clamp(this.clearAlt(p.pos.x, p.pos.z, p.n) + UNDER - p.pos.y, 0, 16); if (p.lift == null) p.lift = p.liftW;
          // مبنى عالٍ قريب من اللاعب: الأفضل أن تنتقل الطائرة إلى جهة مكشوفة بدل أن ترتفع بعيداً
          p.badT = p.liftW > 3.5 ? (p.badT || 0) + 0.2 : 0;
          if (p.badT > 0.6 && p.state === 'hover' && !(p.relocK < 1)) { p.badT = -2; p.Hfrom.copy(p.H); p.theta = this.chooseHover(diff, p.Hto); p.relocK = 0; p.relocT = randRange(diff.relocate) + 3; }
        }
        p.lift = damp(p.lift, p.liftW, p.liftW > p.lift ? 3.2 : 0.7, dt); p.pos.y += p.lift;
      }
      const lateral = p.vel.dot(camRight);
      if (dt > 0) { p.acc = damp(p.acc, clamp((lateral - p.plat) / dt, -14, 14), 5, dt); p.plat = lateral; }
      p.group.position.copy(p.pos); if (p.state === 'dying') continue; p.group.lookAt(cam.position);
      p.joltV.addScaledVector(p.jolt, -60 * dt).multiplyScalar(Math.exp(-5 * dt)); p.jolt.addScaledVector(p.joltV, dt);
      if (p.hurt > 0) this.trail(p.pos, p.vel, dt, p, 0.32 * p.hurt, false);
      // الطائرة تميل وتلتفّ مع حركتها، واللوحات تبقى مواجهة للاعب وتتأرجح
      p.bank = damp(p.bank, clamp(-lateral * 0.06, -0.5, 0.5) + Math.sin(p.age * 0.9) * 0.03, 3.5, dt);
      const yawT = p.state === 'leave' ? Math.PI * 0.85 : clamp(lateral * 0.07, -0.75, 0.75) + Math.sin(p.age * 0.55 + p.id) * 0.16;
      p.yaw = damp(p.yaw, yawT, p.state === 'leave' ? 1.6 : 2.4, dt);
      p.body.rotation.set(0.13 + Math.sin(p.age * 1.05 + p.id) * 0.03 + p.jolt.x, p.yaw + p.jolt.y, p.bank + p.jolt.z, 'YXZ');
      for (const b of p.boards) {
        b.sv += (-b.swing * 9 - b.sv * 1.6 - p.acc * 0.55 + Math.sin(p.age * 1.3 + b.i * 1.7) * 0.22) * dt; b.swing = clamp(b.swing + b.sv * dt, -0.3, 0.3);
        b.tv += (-b.tilt * 14 - b.tv * 2.2) * dt; b.tilt = clamp(b.tilt + b.tv * dt, -0.6, 0.6);
        b.pivot.rotation.set(b.tilt, 0, b.swing);
      }
      if (p.engine) p.engine.update(p.pos.x, p.pos.y, p.pos.z, p.vel.length());
    }
    this.updateChunks(dt); this.updateWrecks(real);
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i]; f.t += dt; f.vel.y -= 9.8 * dt; f.o.position.addScaledVector(f.vel, dt); const F = WORLD.floorAt && !f.flat ? f.f = this.under(f.o.position, f.vel) : f.f || 0;
      f.o.rotation.x += f.av.x * dt; f.o.rotation.y += f.av.y * dt; f.o.rotation.z += f.av.z * dt;
      if (f.o.position.y < F + 0.35 && f.vel.y < 0) { if (!f.hit) { f.hit = true; SFX.metal(f.o.position, 0.7); const q = f.o.position.clone().setY(F + 0.05); FX.sparks(q, 12, null, 5); for (let k = 0; k < 7; k++) FX.puffs.spawn({ x: q.x + rand(-2, 2), y: F + 0.2, z: q.z + rand(-1, 1), vx: rand(-2.5, 2.5), vy: rand(0.4, 1.4), vz: rand(-2.5, 2.5), s0: 0.6, s1: rand(2, 3.4), life: rand(0.9, 1.7), c: [0.38, 0.31, 0.22], a: 0.5, drag: 2 }); }
        f.o.position.y = F + 0.35; f.vel.set(f.vel.x * 0.35, Math.abs(f.vel.y) * 0.24, f.vel.z * 0.35); f.av.multiplyScalar(0.4); if (f.vel.y < 0.6) { f.vel.set(0, 0, 0); f.av.set(0, 0, 0); f.flat = 1; } }
      if (f.flat) { f.vel.y = 0; f.o.position.y = F + 0.35; f.o.quaternion.slerp(_flatQ, Math.min(1, dt * 7)); }
      if (f.hit || f.t > 5) f.lie = (f.lie || 0) + dt; const left = this.GONE - (f.lie || 0); if (left < 0.45) { if (!f.end) { f.end = f.o.scale.x; this.vanish(f.o.position, 0.7); } f.o.scale.setScalar(f.end * clamp(left / 0.45, 0.001, 1)); } if (left <= 0) { this.disposeFall(f); this.falling.splice(i, 1); }
    }
  },
  hoverTarget(p, diff) {
    const mv = diff.planeMove, radial = _pb.set(Math.sin(p.theta), 0, -Math.cos(p.theta)), tangent = _pc.set(Math.cos(p.theta), 0, Math.sin(p.theta));
    return _v4.copy(p.H).addScaledVector(tangent, Math.sin(p.age * 0.5 * mv + p.id) * 2.6 * mv).addScaledVector(radial, Math.sin(p.age * 0.31 + p.id * 2) * 1.0).add(_v3.set(0, Math.sin(p.age * 1.05 + p.id) * 0.45, 0));
  },
  gunW(p, k) { p.group.updateMatrixWorld(); return this.guns[k].clone().applyMatrix4(p.body.matrixWorld); },
  updateFiring(p, dt, diff) {
    if (p.burstLeft > 0) {
      p.burstT -= dt;
      while (p.burstT <= 0 && p.burstLeft > 0) {
        p.burstT += diff.burstGap; p.burstLeft--; const gi = p.gunIdx++ % 2, from = this.gunW(p, gi);
        // أول الرشقة أمام اللاعب ثم تقترب منه: يرى خط الغبار يزحف نحوه فيتحرك
        const walk = p.burstLeft / diff.burst; Projectiles.fireAtPlayer(from, diff.bulletSpeed, diff.bulletDmg, diff.spread * (0.7 + walk * 1.1), diff.lead, 'bullet', walk * diff.walk); FX.planeFlash(from, 3.4); SFX.planeGun(from, diff.burstGap); p.joltV.x += 0.10;
      }
      return;
    }
    p.fireT -= dt; if (p.fireT <= 0) { p.fireT = randRange(diff.fireInterval); p.burstLeft = diff.burst; p.burstT = 0; }
    p.rocketT -= dt;
    if (p.rocketT <= 0 && p.state === 'hover') { p.rocketT = randRange(diff.rocketEvery); const from = this.gunW(p, randInt(0, 1)); from.y -= 0.5; Projectiles.fireAtPlayer(from, 19, diff.rocketDmg, diff.spread * 1.1, diff.lead * 0.6, 'rocket'); SFX.rocket(from); FX.planeFlash(from, 2.4); }
  },
  leave(p) { if (p.state === 'leave' || p.state === 'dying') return; p.state = 'leave'; p.t = 0; p.vel.set(0, 2, 0); },
  // ===== إصابة اللوحات والطائرة =====
  raycast(o, d, maxT, wide = 0) {
    let best = null;
    const pad = wide || (Touch.enabled ? 0.28 : 0.1); // هامش بسيط حول اللوحة، أوسع قليلاً على شاشات اللمس
    for (const p of this.list) {
      if ((p.state !== 'enter' && p.state !== 'hover') || p.answered) continue;
      p.group.updateMatrixWorld(true);
      for (const b of p.boards) {
        if (!b.attached) continue;
        _pi.copy(b.text.matrixWorld).invert(); const lo = _pa.copy(o).applyMatrix4(_pi), ld = _pb.copy(d).transformDirection(_pi);
        if (ld.z > -1e-4) continue;
        const t = -lo.z / ld.z; if (t < 0 || t > maxT || (best && t > best.t)) continue;
        const x = lo.x + ld.x * t, y = lo.y + ld.y * t;
        if (Math.abs(x) > BW / 2 + pad || Math.abs(y) > BH / 2 + pad) continue;
        const w = BW * 0.865, h = w * TXH / TXW;
        best = { part: 'board', board: b.i, u: clamp(x / w + 0.5, 0.03, 0.97), v: clamp(0.5 - y / h, 0.05, 0.95), t, plane: p, point: o.clone().addScaledVector(d, t) };
      }
      // جسم الطائرة: صندوق للجسم وصندوق للجناحين
      _pi.copy(p.body.matrixWorld).invert(); const lo = _pa.copy(o).applyMatrix4(_pi), ld = _pb.copy(d).transformDirection(_pi);
      for (const [hx, y0, y1, z0, z1] of this.BOX) {
        let t0 = 0, t1 = maxT, ok = true;
        for (const [a, da, mn, mx] of [[lo.x, ld.x, -hx, hx], [lo.y, ld.y, y0, y1], [lo.z, ld.z, z0, z1]]) {
          if (Math.abs(da) < 1e-6) { if (a < mn || a > mx) ok = false; continue; }
          let u0 = (mn - a) / da, u1 = (mx - a) / da; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
        }
        if (ok && t0 <= t1 && (!best || t0 < best.t)) best = { part: 'body', t: t0, plane: p, point: o.clone().addScaledVector(d, t0) };
      }
    }
    return best;
  },
  onBullet(hit, dmg) {
    const p = hit.plane;
    if (hit.part === 'body') { FX.sparks(hit.point, 11, null, 7); FX.puffs.spawn({ x: hit.point.x, y: hit.point.y, z: hit.point.z, vy: 0.6, s0: 0.25, s1: 1.1, life: 0.7, c: [0.12, 0.115, 0.11], a: 0.5, h: 0.6, hd: 0.08 }); p.joltV.z += rand(-0.25, 0.25); SFX.hitBody(); HUD.hitMarker(''); return; }
    const b = p.boards[hit.board], x = b.x, hx = hit.u * TXW, hy = hit.v * TXH, R = 24;
    const g = x.createRadialGradient(hx, hy, 0, hx, hy, R);
    g.addColorStop(0, 'rgba(8,8,10,1)'); g.addColorStop(0.4, 'rgba(22,20,18,0.95)'); g.addColorStop(0.65, 'rgba(90,80,70,0.55)'); g.addColorStop(1, 'rgba(90,80,70,0)');
    x.fillStyle = g; x.beginPath(); x.arc(hx, hy, R, 0, 7); x.fill();
    x.strokeStyle = 'rgba(25,25,30,0.75)'; x.lineWidth = 2.4;
    for (let k = 0; k < 6; k++) { const a = rand(0, 7); let px = hx, py = hy; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += Math.cos(a + rand(-0.5, 0.5)) * rand(10, 22); py += Math.sin(a + rand(-0.5, 0.5)) * rand(10, 22); x.lineTo(px, py); } x.stroke(); }
    b.tex.needsUpdate = true; b.tv -= 1.5; b.sv += (0.5 - hit.u) * 1.6;
    FX.sparks(hit.point, 12, null, 6); for (let k = 0; k < 4; k++) FX.bit(hit.point, new V3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(0.05, 0.12), 0.9);
    FX.puffs.spawn({ x: hit.point.x, y: hit.point.y, z: hit.point.z, vy: 0.4, s0: 0.2, s1: 0.9, life: 0.5, c: [0.5, 0.49, 0.46], a: 0.45 });
    SFX.boardHit(); HUD.hitMarker('head');
    b.hp -= dmg; if (b.hp <= 0) this.answer(p, hit.board);
  },
  markBoard(p, i, good) {
    const b = p.boards[i], x = b.x, cx = TXW / 2, cy = TXH / 2;
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = good ? 'rgba(40,200,90,0.45)' : 'rgba(230,50,40,0.45)'; x.fillRect(0, 0, TXW, TXH);
    x.lineWidth = 26; x.strokeStyle = good ? '#1f9d4a' : '#d7261e'; x.lineCap = 'round'; x.beginPath();
    if (good) { x.moveTo(cx - 90, cy); x.lineTo(cx - 22, cy + 64); x.lineTo(cx + 105, cy - 72); } else { x.moveTo(cx - 75, cy - 75); x.lineTo(cx + 75, cy + 75); x.moveTo(cx + 75, cy - 75); x.lineTo(cx - 75, cy + 75); }
    x.stroke(); x.globalCompositeOperation = 'source-over'; b.tex.needsUpdate = true;
  },
  detachBoard(p, i, extra) {
    const b = p.boards[i]; if (!b.attached) return; b.attached = false;
    const o = b.node; this.scene.attach(o); // تسقط اللوحة وحدها وتبقى السلسلة معلّقة
    this.falling.push({ o, b, t: 0, vel: p.vel.clone().multiplyScalar(0.3).add(extra || new V3(rand(-1, 1), 1.2, rand(-1, 1))), av: new V3(rand(-2, 2), rand(-1.2, 1.2), rand(-2.2, 2.2)) });
  },
  answer(p, i) {
    if (p.answered || p.tried.includes(i)) return;
    const ok = i === p.correct, at = this.boardWorld(p, i); p.tried.push(i); this.markBoard(p, i, ok); HUD.markAnswer(p, i, ok);
    if (ok) { p.answered = true; HUD.resolveQuestion(p, true); p.events.push({ t: 0.18, fn: () => this.kill(p, at, false) }); Game.onCorrect(p); }
    else {
      const side = Math.sign(p.boards[i].pivot.position.x) || (Math.random() < 0.5 ? -1 : 1); p.joltV.z += side * 1.1; p.joltV.x += 0.5;
      p.events.push({ t: 0.3, fn: () => { this.detachBoard(p, i, null); FX.sparks(this.centerWorld(p), 8, null, 5); } });
      p.fireT = Math.max(p.fireT, 1.8); Game.onWrong(p, i); if (p.tried.length >= p.n - 1) this.lose(p); // لم يبق إلا الصحيح: يُكشف الجواب وتنصرف الطائرة
    }
  },
  // ===== إسقاط الطائرة: انفجار في الهواء، ثم سقوط باللهب والدخان، ثم ارتطام وانفجار =====
  toParts(p) {
    p.mat = this.burnMaterial(); const m = this.jetMesh; p.parts = {}; const hold = new THREE.Group(); hold.position.copy(p.jet.position); hold.scale.copy(p.jet.scale); p.body.add(hold); p.body.remove(p.jet); this.jet.updateMatrixWorld(true);
    for (const n in this.partGeo) { const q = new THREE.Mesh(this.partGeo[n], p.mat); q.matrixAutoUpdate = false; q.matrix.copy(m.matrixWorld); q.frustumCulled = false; hold.add(q); p.parts[n] = q; }
  },
  breakOff(p, n, vel, spin) {
    const q = p.parts[n]; if (!q) return null; delete p.parts[n]; p.group.updateMatrixWorld(true); const c = this.partAt[n].clone().applyMatrix4(p.body.matrixWorld), o = new THREE.Group(); o.position.copy(c); p.body.getWorldQuaternion(o.quaternion); this.scene.add(o); o.updateMatrixWorld(true); q.matrix.decompose(q.position, q.quaternion, q.scale); q.matrixAutoUpdate = true; o.attach(q); q.updateMatrix();
    const k = { o, n, vel, spin, t: 0, heat: 1, rest: false, mat: p.mat, tt: 0 }; this.chunks.push(k); return k;
  },
  kill(p, at, nade) {
    if (p.state === 'dying') return; const c = this.centerWorld(p), away = c.clone().sub(Player.pos).setY(0).normalize(), sideV = new V3(-away.z, 0, away.x), side = Math.random() < 0.5 ? -1 : 1;
    if (p.engine) { p.engine.stop(); p.engine = null; } this.toParts(p); p.state = 'dying'; p.t = 0; p.hurt = 0; p.mat.userData.burn.value = 0.12;
    const s = nade ? 1.25 : 0.95, e = nade ? at.clone().lerp(c, 0.35) : c.clone().lerp(at, 0.3); if (nade) FX.after(0.13, () => { const q = this.centerWorld(p); FX.airburst(q, 1.2); SFX.jetBoom(q); }); else { FX.airburst(e, s); SFX.jetBoom(e); }
    if (!nade) FX.after(0.16, () => { const q = c.clone().add(new V3(rand(-2, 2), 0.4, rand(-2, 2))); FX.airburst(q, 0.6); });
    // تتطاير اللوحات بعيداً عن مركز الانفجار
    p.boards.forEach((b, k) => { if (!b.attached) return; const d = this.boardWorld(p, k).sub(e).normalize(); this.detachBoard(p, k, d.multiplyScalar(nade ? 9 : 5).add(new V3(0, nade ? 4 : 2.5, 0)).addScaledVector(away, 2)); });
    p.vel.copy(away).multiplyScalar(nade ? rand(6.5, 8.5) : rand(5.5, 7.5)).addScaledVector(sideV, side * rand(2, 5)).add(new V3(0, nade ? 5.2 : 4.2, 0)); p.rollV = side * (nade ? rand(1.5, 2.2) : rand(0.7, 1.3)); p.pitchV = 0.12; p.rot0 = p.body.rotation.clone(); p.fall = SFX.falling(p.pos); if (WORLD.floorAt) this.aimFall(p, away, nade);
    // القنبلة تقتلع الجناح الأقرب إليها في الهواء
    if (nade) { const l = p.group.worldToLocal(at.clone()), w = l.x > 0 ? 'wr' : 'wl'; this.breakOff(p, w, p.vel.clone().multiplyScalar(0.6).addScaledVector(sideV, (w === 'wr' ? 1 : -1) * 4).add(new V3(0, 5, 0)), new V3(rand(-3, 3), rand(-4, 4), rand(4, 7) * side)); p.rollV *= 1.25; }
    Game.slow(nade ? 0.55 : 0.35, 0.32);
  },
  // ذيل اللهب والدخان
  trail(pos, vel, dt, o, k, fire = true) {
    o.smokeT = (o.smokeT || 0) - dt; if (o.smokeT > 0) return; o.smokeT = fire ? 0.028 : 0.06; const r = 0.7 * k;
    if (fire) FX.puffs.spawn({ x: pos.x + rand(-r, r), y: pos.y + rand(-r, r), z: pos.z + rand(-r, r), vx: vel.x * 0.3 + rand(-0.6, 0.6), vy: vel.y * 0.2 + rand(0.4, 1.6), vz: vel.z * 0.3 + rand(-0.6, 0.6), s0: rand(1.6, 2.4) * k, s1: rand(4.2, 6.4) * k, life: rand(1.7, 3.0), c: [0.045, 0.042, 0.04], a: 0.92, h: 1.25, hd: rand(0.22, 0.5), drag: 0.9, up: 0.5 });
    else FX.puffs.spawn({ x: pos.x + rand(-r, r), y: pos.y + 0.5 + rand(-r, r), z: pos.z + rand(-r, r), vx: rand(-0.4, 0.4), vy: rand(0.8, 1.8), vz: rand(-0.4, 0.4), s0: 1.4 * k, s1: 5.5 * k, life: rand(1.2, 2), c: [0.09, 0.087, 0.083], a: 0.55, drag: 0.6 });
    if (fire && Math.random() < 0.4) FX.sp.spawn(pos.x, pos.y, pos.z, vel.x * 0.5 + rand(-4, 4), vel.y * 0.5 + rand(-2, 4), vel.z * 0.5 + rand(-4, 4), rand(0.4, 0.9), 0.013);
  },
  stepDying(p, dt) {
    p.vel.y -= 9.8 * dt; p.pos.addScaledVector(p.vel, dt); p.bank += p.rollV * dt; p.pitchV += dt * 0.34; p.mat.userData.burn.value = Math.min(0.72, 0.12 + p.t * 0.34); p.group.position.copy(p.pos);
    const pitch = Math.min(0.95, p.rot0.x + p.t * p.pitchV); p.body.rotation.set(pitch, p.yaw + p.t * p.rollV * 0.35, p.bank, 'YXZ'); this.trail(p.pos, p.vel, dt, p, 1); if (p.fall) p.fall.update(p.pos, p.vel.length());
    p.popT = (p.popT == null ? 0.55 : p.popT) - dt; if (p.popT <= 0) { p.popT = rand(0.45, 0.8); const q = p.pos.clone().add(new V3(rand(-2.5, 2.5), rand(-0.5, 0.5), rand(-2.5, 2.5))); FX.shot('boomA', q, 2.8, { rot: rand(0, 6), tail: 0.3 }); FX.burst(q, 16, 11); }
    // يرتطم حين تلمس المقدمة الأرض
    if (WORLD.floorAt ? this.touch(p, pitch) : p.pos.y - 6.6 * Math.sin(pitch) < 0.5) { this.crash(p); return true; } return false;
  },
  crash(p) {
    p.group.updateMatrixWorld(true); const g = new V3(0, 0, 4).applyMatrix4(p.body.matrixWorld); if (WORLD.floorAt) this.crashSpot(p, g); else g.setY(0); const mark = FX.groundBlast(g.clone(), 1.1); SFX.jetBoom(g); if (p.fall) { p.fall.stop(); p.fall = null; } p.mat.userData.burn.value = 0.8; const h = p.vel.clone().setY(0);
    for (const n of ['wl', 'wr', 'tail']) this.breakOff(p, n, h.clone().multiplyScalar(rand(0.5, 1.1)).add(new V3(rand(-6, 6), rand(2.5, 5.5), rand(-6, 6))), new V3(rand(-2.5, 2.5), rand(-3, 3), rand(-2.5, 2.5)));
    const b = this.breakOff(p, 'body', h.clone().multiplyScalar(0.75).add(new V3(0, -3, 0)), new V3(-0.8, rand(-0.8, 0.8), rand(-1, 1))); b.main = true;
    this.wrecks.push({ p: g, f: g.y, t: 0, body: b, mat: p.mat, mark, fx: [], end: false }); Game.slow(0.45, 0.4);
  },
  updateChunks(dt) {
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i], F = WORLD.floorAt && !c.rest ? c.f = this.under(c.o.position, c.vel) : c.f || 0; c.t += dt;
      if (c.rest) { if (c.heat > 0 && (c.heat -= dt * 0.16) > 0.1 && !c.mat.userData.ash.value && Math.random() < dt * 7) FX.puffs.spawn({ x: c.o.position.x + rand(-1, 1), y: F + 0.4, z: c.o.position.z + rand(-1, 1), vy: rand(0.9, 1.8), s0: 0.7, s1: 3, life: 1.9, c: [0.06, 0.057, 0.054], a: 0.6 * c.heat, h: c.heat, hd: 0.3 }); continue; }
      if (c.lie) { c.o.quaternion.slerp(c.lie, 1 - Math.exp(-5.5 * dt)); if (c.o.position.y < F + 0.5 && Math.hypot(c.vel.x, c.vel.z) > 2 && Math.random() < 0.5) FX.sparks(c.o.position, 2, null, 5); if (c.t > 1 && c.o.position.y <= F + 0.46 && Math.abs(c.vel.y) < 1.4 && c.o.quaternion.angleTo(c.lie) < 0.03) { c.rest = true; c.o.position.y = F + 0.45; continue; } }
      c.vel.y -= 12 * dt; c.o.position.addScaledVector(c.vel, dt); c.o.rotation.x += c.spin.x * dt; c.o.rotation.y += c.spin.y * dt; c.o.rotation.z += c.spin.z * dt; if (!c.main && c.t < 2.4) this.trail(c.o.position, c.vel, dt * 0.55, c, 0.55);
      if (c.o.position.y < F + 0.45 && c.vel.y < 0) {
        const hard = -c.vel.y; c.o.position.y = F + 0.45; if (hard > 3) { SFX.metal(c.o.position, Math.min(1, hard / 12)); FX.sparks(c.o.position, 18, null, 8); for (let k = 0; k < 5; k++) FX.puffs.spawn({ x: c.o.position.x, y: F + 0.2, z: c.o.position.z, vx: rand(-3, 3), vy: rand(0.3, 1.5), vz: rand(-3, 3), s0: 0.8, s1: 3, life: 1.3, c: [0.36, 0.29, 0.2], a: 0.5, drag: 2 }); }
        c.vel.set(c.vel.x * 0.6, hard * 0.2, c.vel.z * 0.6); c.spin.multiplyScalar(0.3); if (!c.lie) { const e = new THREE.Euler().setFromQuaternion(c.o.quaternion, 'YXZ'); c.lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.n === 'body' ? rand(0.02, 0.1) : rand(-0.12, 0.12), e.y, c.n === 'body' ? rand(-0.3, 0.3) : Math.abs(e.z) > 1.57 ? Math.PI + rand(-0.15, 0.15) : rand(-0.15, 0.15), 'YXZ')); }
      }
    }
  },
  // بعد اكتمال السقوط بخمس ثوانٍ لا يبقى من الطائرة شيء: تخمد النار، ويتآكل الحطام رماداً متوهجاً، ويزول أثر الاحتراق
  GONE: 5,
  updateWrecks(dt) {
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i], p = w.body.o.position, left = this.GONE - (w.t += dt);
      if (!w.fx.length && w.t > 0.9) { w.fx.push(FX.shot('column', new V3(p.x, w.f - 0.2, p.z), 10.5, { op: 1 }), FX.shot('flames', new V3(p.x + 1.4, w.f - 0.12, p.z + 0.8), 6.4, { op: 1 }), FX.shot('flames', new V3(p.x - 1.6, w.f - 0.12, p.z - 0.5), 5, { flip: true })); w.snd = SFX.fire(p); }
      if (w.t > 0.9 && left > 0.7 && Math.random() < dt * 6) FX.sp.spawn(p.x + rand(-1.5, 1.5), w.f + 0.6, p.z + rand(-1, 1), rand(-1, 1), rand(3, 6), rand(-1, 1), rand(0.8, 1.6), 0.01, 1.5, 0.9);
      if (left < 1.1 && !w.end) { w.end = true; this.endWreck(w); }
      if (left < 0.9) { w.mat.userData.ash.value = clamp(1 - left / 0.9, 0.001, 1); if (w.mark) w.mark(clamp(left / 0.9, 0, 1)); if (!w.puff && left < 0.75) { w.puff = true; for (const c of this.chunks) if (c.mat === w.mat) this.vanish(c.o.position, c.main ? 1.5 : 0.9); } }
      if (left <= 0) { for (let k = this.chunks.length - 1; k >= 0; k--) if (this.chunks[k].mat === w.mat) { this.scene.remove(this.chunks[k].o); this.chunks.splice(k, 1); } this.disposeWreck(w); this.wrecks.splice(i, 1); }
    }
  },
  // نفثة دخان خفيفة وجمر متطاير يغطيان لحظة الاختفاء
  vanish(p, k) {
    for (let i = 0; i < 4; i++) FX.puffs.spawn({ x: p.x + rand(-1.2, 1.2) * k, y: p.y + rand(0, 0.7) * k, z: p.z + rand(-1.2, 1.2) * k, vx: rand(-0.5, 0.5), vy: rand(0.7, 1.5), vz: rand(-0.5, 0.5), s0: 0.9 * k, s1: 3 * k, life: rand(0.8, 1.2), c: [0.1, 0.095, 0.09], a: 0.42, drag: 0.8 });
    for (let i = 0; i < 9 * k; i++) FX.sp.spawn(p.x + rand(-1.4, 1.4) * k, p.y + rand(0, 0.6), p.z + rand(-1.4, 1.4) * k, rand(-0.8, 0.8), rand(1, 3.2), rand(-0.8, 0.8), rand(0.5, 1.1), 0.009, 1.2, 0.9);
  },
  endWreck(w) { w.fx.forEach((f) => f.stop()); if (w.snd) { w.snd.stop(); w.snd = null; } },
  disposeWreck(w) { w.fx.forEach((f) => f.kill()); if (w.snd) w.snd.stop(); },
  // ===== القنبلة المساعدة: إن أصابت الطائرة أو انفجرت قريباً منها دمّرتها فوراً، وحُسبت الإجابة صحيحة أياً كانت اللوحة =====
  BOX: [[1.5, -1.2, 1.7, -8, 6.1], [6.6, -1, 0.5, -5.1, 0.7]], // البدن والجناحان بإحداثيات الطائرة
  NEAR: 6, BLAST: 7, FUSE: 5, // بالأمتار من أقرب جزء: خط التصويب، ومدى الانفجار، وصاعق الاقتراب
  // كل طائرة ما زالت في الجو، ومنها التي ضاع سؤالها وهي تنصرف
  inAir(p) { return p.state !== 'dying' && (!p.answered || p.lost); },
  // المسافة بين نقطة وأقرب جزء من الطائرة: البدن أو الجناحان أو لوحة معلّقة
  gap(p, q, fresh = true) {
    if (fresh) p.group.updateMatrixWorld(true); let d = Infinity; const l = _pa;
    for (const b of p.boards) if (b.attached) { b.text.worldToLocal(l.copy(q)); d = Math.min(d, Math.hypot(Math.max(0, Math.abs(l.x) - BW / 2), Math.max(0, Math.abs(l.y) - BH / 2), l.z)); }
    p.body.worldToLocal(l.copy(q)); for (const [hx, y0, y1, z0, z1] of this.BOX) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(l.x) - hx), Math.max(0, y0 - l.y, l.y - y1), Math.max(0, z0 - l.z, l.z - z1)));
    return d;
  },
  // إلى أين تطير القنبلة: ما تحت علامة التصويب، فإن مرّ خط التصويب قريباً من الطائرة فإلى أقرب موضع منها عليه
  nadeTarget(o, d) {
    const h = this.raycast(o, d, 120, 1.1); if (h) { const p = h.plane, on = h.part === 'board' ? p.boards[h.board].node : p.group; return { p, on, board: h.part === 'board' ? h.board : -1, l: on.worldToLocal(h.point.clone()), point: h.point.clone() }; }
    const w = worldRaycast(o, d, 100), end = w ? w.t - 0.3 : 100, q = new V3(); let best = null;
    for (const p of this.list) { if (!this.inAir(p)) continue; p.group.updateMatrixWorld(true); for (let t = 2; t <= end; t += 0.35) { const g = this.gap(p, q.copy(o).addScaledVector(d, t), false); if (g <= this.NEAR && (!best || g < best.g - 0.01)) best = { g, p, t }; } }
    if (!best) return null; const point = o.clone().addScaledVector(d, best.t); return { p: best.p, on: best.p.group, board: -1, l: best.p.group.worldToLocal(point.clone()), point };
  },
  // الهدف يتحرك مع الطائرة حتى تصله القنبلة
  nadePoint(h) { if (!this.inAir(h.p) || !this.list.includes(h.p) || (h.board >= 0 && !h.p.boards[h.board].attached)) return h.point; h.p.group.updateMatrixWorld(true); return h.point = h.on.localToWorld(h.l.clone()); },
  // قنبلة طائرة بقوسها الطبيعي مرّت قريباً من طائرة: تنفجر عندها
  nadeClose(q) { return this.list.some((p) => this.inAir(p) && this.gap(p, q) < this.FUSE); },
  blast(at, hit) {
    let best = null; for (const p of this.list) { if (!this.inAir(p)) continue; const d = hit && hit.p === p ? -1 : this.gap(p, at); if (d > this.BLAST) continue; const s = d < 0 ? -1 : d + (p.lost ? 50 : 0); if (!best || s < best.s) best = { s, p }; }
    if (best) this.nadeKill(best.p, at);
  },
  nadeKill(p, at) {
    const i = p.correct; p.events.length = 0; if (!p.tried.includes(i)) p.tried.push(i); this.markBoard(p, i, true); HUD.markAnswer(p, i, true);
    p.answered = true; p.lost = false; HUD.resolveQuestion(p, true); this.kill(p, at, true); Game.onCorrect(p, true);
  },
  // ينتهي السؤال دون إجابة صحيحة: يظهر الجواب الصحيح ثم تنصرف الطائرة
  lose(p) {
    if (p.answered) return; p.answered = p.lost = true;
    p.events.push({ t: 0.5, fn: () => { this.markBoard(p, p.correct, true); HUD.markAnswer(p, p.correct, true); } });
    p.events.push({ t: 2.6, fn: () => { HUD.resolveQuestion(p, false); this.leave(p); } });
    Game.onLost(p); this.spawnT = 3.4;
  },
  aimInfo() {
    const cam = Game.camera, o = cam.position, d = cam.getWorldDirection(new V3()), hit = this.raycast(o, d, 400);
    if (!hit || hit.part !== 'board') return null;
    const w = worldRaycast(o, d, hit.t); if (w && w.t < hit.t) return null;
    return { text: optLabel(hit.plane.q.opts[hit.board]), color: hit.plane.boards[hit.board].col };
  },
};
const optText = (o) => String(o.t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const optLabel = (o) => [o.e, optText(o)].filter(Boolean).join(' ');
const _flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.3));

// ---- 09b_fall ----
// ===================== السقوط بين البيوت: للخرائط التي فيها مبانٍ (WORLD.floorAt تعطي ارتفاع السطح في الموضع) =====================
Object.assign(Planes, {
  // أقرب موضع مفتوح خارج الجدران
  openSpot(x, z) { if (!(WORLD.floorAt(x, z) > 0)) return { x, z }; for (let r = 0.6; r < 16; r += 0.6) for (let k = 0; k < 20; k++) { const a = k * 0.31416, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (!(WORLD.floorAt(u, v) > 0)) return { x: x + Math.cos(a) * (r + 1.1), z: z + Math.sin(a) * (r + 1.1) }; } return { x, z }; },
  // يختار للطائرة وجهة سقوط يراها اللاعب: ساحة أو شارع، فإن لم يجد فسطح بيت
  aimFall(p, away, nade) {
    const P = Player.pos, eye = new V3(P.x, P.y + 1.6, P.z), f = WORLD.floorAt, rx = p.rot0.x, roll = p.rollV, D = 0.05, to = new V3(); let best = null;
    for (let i = 0; i < 150; i++) {
      const a = rand(0, 6.2832), sp = rand(1.5, 10), vy = rand(3, nade ? 6.4 : 5.4), vx = Math.cos(a) * sp, vz = Math.sin(a) * sp; let x = p.pos.x, y = p.pos.y, z = p.pos.z, v = vy, t = 0, h = null;
      while (t < 6 && !h) {
        t += D; v -= 9.8 * D; x += vx * D; y += v * D; z += vz * D; const pt = Math.min(0.95, rx + t * (0.12 + 0.34 * t)), yw = p.yaw + t * roll * 0.35, c = Math.cos(pt) * 6.2, nx = x + Math.sin(yw) * c, nz = z + Math.cos(yw) * c, ny = y - 6.6 * Math.sin(pt), fn = f(nx, nz), fb = f(x, z);
        if (ny < fn + 0.5) h = { x: nx, z: nz, f: fn, side: fn > 0 && ny < fn - 1.2 }; else if (fb > 0 && y < fb + 0.8) h = { x, z, f: fb, side: y < fb - 1.2 };
      }
      if (!h) continue; const dx = h.x - P.x, dz = h.z - P.z, d = Math.hypot(dx, dz); let s = h.f > 0 ? 0 : 60; if (h.side) s -= 90; if (d < 10) s -= 220 - d * 12; s -= Math.abs(d - 17) * 1.6;
      for (let k = 0; k < 8; k++) if (!(f(h.x + Math.cos(k * 0.7854) * 3.4, h.z + Math.sin(k * 0.7854) * 3.4) > 0)) s += 4;
      to.set(dx, h.f - 0.1, dz); const L = to.length(); if (!worldRaycast(eye, to.normalize(), Math.max(0.5, L - 1))) s += 45; const dv = Math.atan2(-dx, -dz) - Player.yaw; s -= Math.abs(Math.atan2(Math.sin(dv), Math.cos(dv))) * 14; s += (vx * away.x + vz * away.z) * 1.2;
      if (!best || s > best.s) best = { s, vx, vy, vz, h };
    }
    if (best) { p.vel.set(best.vx, best.vy, best.vz); p.land = best.h; }
  },
  // هل لمست الطائرة أرضاً أو سطحاً أو جداراً؟
  touch(p, pitch) {
    const yw = p.body.rotation.y, c = Math.cos(pitch) * 6.2, nx = p.pos.x + Math.sin(yw) * c, nz = p.pos.z + Math.cos(yw) * c, ny = p.pos.y - 6.6 * Math.sin(pitch), fn = WORLD.floorAt(nx, nz), fb = WORLD.floorAt(p.pos.x, p.pos.z);
    return ny < fn + 0.5 || (fb > 0 && p.pos.y < fb + 0.8);
  },
  crashSpot(p, g) { const y = g.y, f = WORLD.floorAt(g.x, g.z); if (f > 0 && y < f - 1.6) { const o = this.openSpot(g.x, g.z); g.x = o.x; g.z = o.z; return g.setY(0); } return g.setY(f > 0 ? f : 0); },
  // أرض القطعة الساقطة: السطح إن كانت فوقه، وإلا أُخرجت من الجدار إلى الشارع
  under(q, v) { const f = WORLD.floorAt(q.x, q.z); if (!(f > 0)) return 0; if (q.y > f - 1.1) return f; const o = this.openSpot(q.x, q.z); q.x = o.x; q.z = o.z; v.x *= -0.3; v.z *= -0.3; return 0; },
});

// ---- 10_projectiles ----
// ===================== رصاص الطائرات وصواريخها =====================
const Projectiles = {
  list: [], pool: [],
  init(scene) {
    this.scene = scene; const T = THREE, r = new T.Group(), b = new T.MeshStandardMaterial({ color: 0xc9c6bd, roughness: 0.45, metalness: 0.4 }), tipM = new T.MeshStandardMaterial({ color: 0x9c2f1d, roughness: 0.5 }), dark = new T.MeshStandardMaterial({ color: 0x2c2b29, roughness: 0.7, metalness: 0.5 });
    const body = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 1.35, 14), b); body.rotation.x = Math.PI / 2; r.add(body); const tip = new T.Mesh(new T.SphereGeometry(0.1, 14, 8, 0, 6.3, 0, 1.6), tipM); tip.scale.set(1, 2.1, 1); tip.rotation.x = Math.PI / 2; tip.position.z = 0.67; r.add(tip); const nz = new T.Mesh(new T.CylinderGeometry(0.075, 0.1, 0.12, 14, 1, true), dark); nz.rotation.x = -Math.PI / 2; nz.position.z = -0.72; r.add(nz);
    for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.BoxGeometry(0.014, 0.24, 0.26), b); f.position.set(Math.sin(i * Math.PI / 2) * 0.19, Math.cos(i * Math.PI / 2) * 0.19, -0.54); f.rotation.z = -i * Math.PI / 2; r.add(f); } this.rocketProto = r;
    this.quad = new T.PlaneGeometry(1, 1); this.trailMat = FX.trMat; this.glow = () => new T.Mesh(this.quad, FX.flashMaterial());
  },
  clear() { for (const p of this.list) { p.mesh.visible = false; if (p.kind === 'rocket') { this.scene.remove(p.mesh); this.scene.remove(p.glow); } else this.pool.push(p.mesh); } this.list = []; },
  // short: كم متراً تقصر الرصاصة عن اللاعب (أول الرشقة تضرب الأرض أمامه ثم تقترب)
  fireAtPlayer(from, speed, dmg, spread, lead, kind, short = 0) {
    const target = Player.aimPoint(new V3()), dist = from.distanceTo(target), tof = dist / speed; target.x += Player.vel.x * tof * lead; target.z += Player.vel.z * tof * lead;
    if (short > 0) { const k = _v1.set(from.x - target.x, 0, from.z - target.z).normalize(); target.addScaledVector(k, short); target.y = 0; }
    const dir = target.clone().sub(from).normalize(), a = new V3(0, 1, 0).cross(dir).normalize(), b = dir.clone().cross(a).normalize(), r = Math.sqrt(Math.random()) * spread, ang = Math.random() * Math.PI * 2; target.addScaledVector(a, Math.cos(ang) * r).addScaledVector(b, Math.sin(ang) * r * 0.8);
    const vel = target.sub(from).normalize().multiplyScalar(speed), p = { kind, pos: from.clone(), vel, dmg, life: 0, whiz: false, trail: 0, o: from.clone() };
    if (kind === 'rocket') { p.mesh = this.rocketProto.clone(); p.mesh.position.copy(from); this.scene.add(p.mesh); p.glow = this.glow(); p.glow.frustumCulled = false; p.glow.renderOrder = 9; const u = p.glow.material.uniforms; u.map.value = TEXTURE_FX.flash; u.sz.value.set(1.7, 1.7); this.scene.add(p.glow); }
    else { p.mesh = this.pool.pop(); if (!p.mesh) { p.mesh = new THREE.Mesh(this.quad, this.trailMat()); p.mesh.frustumCulled = false; p.mesh.renderOrder = 7; const u = p.mesh.material.uniforms; u.col.value.setRGB(11, 3.1, 0.75); u.w.value = 0.034; this.scene.add(p.mesh); } p.mesh.visible = true; const u = p.mesh.material.uniforms; u.a.value.copy(from); u.b.value.copy(from); }
    this.list.push(p);
  },
  update(dt) {
    const head = _ph, feet = _pf, r = CFG.playerRadius + 0.1;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.life += dt; const prev = _pp1.copy(p.pos); if (p.kind === 'rocket') p.vel.multiplyScalar(1 + dt * 0.55); p.pos.addScaledVector(p.vel, dt);
      if (p.kind === 'rocket') {
        p.mesh.position.copy(p.pos); p.mesh.lookAt(_v1.copy(p.pos).add(p.vel)); p.mesh.rotateZ(p.life * 5); const d = _v2.copy(p.vel).normalize(), bx = p.pos.x - d.x * 0.85, by = p.pos.y - d.y * 0.85, bz = p.pos.z - d.z * 0.85; p.glow.position.set(bx, by, bz); const u = p.glow.material.uniforms; u.k.value = randInt(0, 7); u.rot.value = rand(0, 6.28); u.op.value = rand(0.6, 1.1);
        p.trail -= dt; while (p.trail <= 0) { p.trail += 0.014; const k = Math.random() * dt; FX.puffs.spawn({ x: bx - p.vel.x * k, y: by - p.vel.y * k, z: bz - p.vel.z * k, vx: rand(-0.35, 0.35), vy: rand(-0.1, 0.5), vz: rand(-0.35, 0.35), s0: 0.34, s1: 1.7, life: rand(0.9, 1.5), c: [0.5, 0.485, 0.46], a: 0.62, h: 1, hd: 0.09, drag: 1 }); }
      } else { const u = p.mesh.material.uniforms, L = Math.min(3.4, p.pos.distanceTo(p.o)); u.b.value.copy(p.pos); u.a.value.copy(p.pos).addScaledVector(p.vel, -L / p.vel.length()); }
      if (Player.alive && Game.state === 'playing') {
        feet.set(Player.pos.x, Player.pos.y + 0.15, Player.pos.z); head.set(Player.pos.x, Player.pos.y + Player.hull() - 0.05, Player.pos.z); const res = segSegDist2(prev, p.pos, feet, head);
        if (res.d2 < r * r) { const hp = prev.clone().lerp(p.pos, res.s); if (p.kind === 'rocket') this.explode(p, hp, true); else Player.damage(p.dmg, prev.clone()); this.remove(i); continue; }
        if (!p.whiz && res.d2 < 6 && p.kind === 'bullet') { p.whiz = true; SFX.whiz(p.pos); }
      }
      const seg = _v3.copy(p.pos).sub(prev), len = seg.length(), wh = worldRaycast(prev, seg.divideScalar(len || 1), len);
      if (wh) {
        const hp = prev.clone().addScaledVector(seg, wh.t), n = new V3(wh.nx, wh.ny, wh.nz);
        if (p.kind === 'rocket') this.explode(p, hp.addScaledVector(n, 0.2), false);
        else { FX.impact(hp, n, wh.ground ? 'ground' : 'wall', 2.7); FX.decal(hp, n); const d = hp.distanceTo(Game.camera.position); if (d < 14) SFX.dirt(hp); if (d < 4) Player.shake = Math.max(Player.shake, 0.18); }
        this.remove(i); continue;
      }
      if (p.life > 5 || p.pos.y < -2) this.remove(i);
    }
  },
  explode(p, at, direct) {
    const g = at.y < 1.2; FX.shot('boomA', at, 3.8, { ground: g, rot: g ? 0 : rand(-0.6, 0.6), tail: 0.6 }); if (g) FX.shot('dust', at.clone().setY(0), 5, { ground: true, op: 0.8, speed: 0.6, tint: [2.6, 2.1, 1.5] }); FX.burst(at, 34, 17, 0.25, 0.013); FX.flashLight(at.clone().setY(at.y + 0.8), 190, 0.5, 0xff9a45); FX.blastFeel(at, 0.5); SFX.rocketBoom(at);
    if (g) { FX.burn(at, 3.4); for (let i = 0; i < 12; i++) { const a = rand(0, 6.28), v = rand(3, 8); FX.puffs.spawn({ x: at.x, y: 0.3, z: at.z, vx: Math.cos(a) * v, vy: rand(0.3, 3), vz: Math.sin(a) * v, s0: 0.7, s1: rand(2, 3.4), life: rand(1, 1.9), c: [0.36, 0.29, 0.2], a: 0.6, drag: 2.6 }); } for (let i = 0; i < 10; i++) FX.bit(at, new V3(rand(-6, 6), rand(4, 10), rand(-6, 6)), rand(0.05, 0.14), rand(1, 1.8)); }
    const t = Player.aimPoint(new V3()), d = at.distanceTo(t), R = 3.6; if (direct) Player.damage(p.dmg, at); else if (d < R && Player.alive) { const dir = t.clone().sub(at), l = dir.length(); if (!worldRaycast(at, dir.divideScalar(l || 1), l)) Player.damage(Math.round(p.dmg * (1 - d / R) + 2), at); }
  },
  remove(i) { const p = this.list[i]; if (p.kind === 'rocket') { this.scene.remove(p.mesh); this.scene.remove(p.glow); p.glow.material.dispose(); } else { p.mesh.visible = false; this.pool.push(p.mesh); } this.list.splice(i, 1); },
};
SFX.dirt = function (p) { if (!this.ctx) return; const n = this.panner(p, 4, 1.2); this.nz({ dur: 0.09, type: 'lowpass', f: 1500, f2: 300, g: 0.5, dest: n }); this.nz({ at: 0.02, dur: 0.2, type: 'bandpass', f: 2600, q: 0.8, g: 0.08, dest: n }); };
const _ph = new V3(), _pf = new V3(), _pp1 = new V3();

// ---- hud ----
// ===================== واجهة اللعب =====================
const HUD = {
  arrows: new Map(), cards: new Map(), vign: 0, hintT: 0, hitT: 0, toastT: 0,
  init() {
    this.root = $('#hud');
    this.hpNum = $('#hpNum'); this.hpBar = $('#hpBar'); this.hpBox = $('#health');
    this.ammoNum = $('#ammoNum'); this.wName = $('#wName');
    this.slots = [$('#slot1'), $('#slot2'), $('#slot3')];
    this.prog = $('#progress'); this.feed = $('#feed');
    this.cross = $('#cross'); this.hitm = $('#hitmarker'); this.aim = $('#aimtip');
    this.toastEl = $('#toast'); this.hintEl = $('#hint'); this.vignEl = $('#vignette');
    this.dmgWrap = $('#dmgind'); this.arrowWrap = $('#arrows');
    this.mHp = $('#mHealth'); this.mHpNum = $('#mHpNum'); this.mHpBar = $('#mHpBar b');
    this.mSlots = [$('#mSlot0'), $('#mSlot1')];
    this.qWrap = $('#qcards');
  },
  show(on) { this.root.style.display = on ? 'block' : 'none'; document.body.classList.toggle('ingame', on); },
  reset() {
    this.dmgWrap.innerHTML = '';
    this.arrowWrap.innerHTML = ''; this.arrows.clear(); this.qWrap.innerHTML = ''; this.cards.clear();
    this.vign = 0; this.vignEl.style.opacity = 0;
    this.toastEl.className = ''; this.toastEl.textContent = '';
    this.hintEl.style.opacity = 0; this.aim.style.opacity = 0;
    this.health(); this.weapon(); this.progress();
  },
  health() {
    const h = Math.max(0, Math.round(Player.health));
    this.hpNum.textContent = h;
    this.hpBar.style.width = h + '%';
    this.hpBox.classList.toggle('low', h <= 30);
    this.hpBox.classList.toggle('mid', h > 30 && h <= 60);
    if (this.mHp) {
      this.mHpNum.textContent = h; this.mHpBar.style.width = h + '%';
      this.mHp.classList.toggle('low', h <= 30); this.mHp.classList.toggle('mid', h > 30 && h <= 60);
    }
  },
  weapon() {
    const k = Weapons.cur;
    if (!k) return;
    const w = WEAPONS[k];
    this.wName.textContent = w.name;
    this.slots.forEach((s, i) => {
      s.classList.toggle('on', Weapons.order[i] === k);
      s.classList.toggle('off', i === 2 && !Weapons.hasGrenade);
    });
    if (this.mSlots[0]) this.mSlots.forEach((s, i) => s.classList.toggle('on', Weapons.order[i] === k));
    if (Touch.enabled) Touch.onWeapon(k);
    this.ammo();
  },
  ammo() {
    const k = Weapons.cur;
    if (!k) return;
    const res = $('#ammoRes');
    if (k === 'he') { this.ammoNum.textContent = Weapons.hasGrenade ? '1' : '0'; this.ammoNum.classList.remove('low'); if (res) res.textContent = ''; return; }
    const a = Weapons.ammo[k], m = WEAPONS[k].mag;
    this.ammoNum.textContent = a;
    if (res) res.textContent = '/ ' + (Weapons.reserve[k] || 0);
    if (this.mSlots[0]) this.mSlots.forEach((s, i) => { const wk = Weapons.order[i]; s.querySelector('.am').innerHTML = Weapons.ammo[wk] + '<small>/' + (Weapons.reserve[wk] || 0) + '</small>'; s.classList.toggle('low', wk === k && a <= Math.max(2, Math.floor(m * 0.2))); });
    this.ammoNum.classList.toggle('low', a <= Math.max(2, Math.floor(m * 0.2)));
  },
  progress() {
    let html = '<div class="plabel">الأسئلة</div><div class="dots">';
    for (let i = 0; i < Game.required; i++) html += `<i class="${Game.res[i] === true ? 'on' : Game.res[i] === false ? 'no' : i === Game.k ? 'cur' : ''}"></i>`;
    html += '</div>'; if (Game.required > 12) html = `<div class="plabel">الأسئلة</div><div class="qnum"><b>${Math.max(1, Game.k + 1)}</b> من ${Game.required} <i>✓ ${Game.res.filter((x) => x === true).length}</i></div>`;
    this.prog.innerHTML = html;
  },
  // بطاقة السؤال وفيها الخيارات بألوان اللوحات نفسها وترتيبها
  addQuestion(p) {
    this.qWrap.innerHTML = ''; this.cards.clear();
    const c = el('div', 'qcard');
    c.innerHTML = `<div class="qbody"><div class="qtext">${p.q.pic ? `<span class="qpic">${escapeHtml(p.q.pic)}</span> ` : ''}${escapeHtml(p.q.q)}</div><div class="qans">${p.q.opts.map((o, i) => `<span class="qa" data-i="${i}" style="--o:${OPT_COLORS[i % 3]}">${escapeHtml(optLabel(o))}</span>`).join('')}</div></div>`;
    this.qWrap.appendChild(c); requestAnimationFrame(() => c.classList.add('in')); this.cards.set(p.id, c);
  },
  markAnswer(p, i, ok) { const c = this.cards.get(p.id); if (c) c.querySelector(`.qa[data-i="${i}"]`).classList.add(ok ? 'good' : 'out'); },
  resolveQuestion(p, ok) {
    const c = this.cards.get(p.id); if (!c) return; this.cards.delete(p.id); c.classList.add(ok ? 'ok' : 'bad');
    setTimeout(() => { c.classList.remove('in'); c.classList.add('gone'); setTimeout(() => c.remove(), 400); }, ok ? 1500 : 300);
  },
  addFeed(text, cls) {
    const e = el('div', 'fd ' + (cls || ''), escapeHtml(text));
    this.feed.appendChild(e);
    while (this.feed.children.length > 4) this.feed.firstChild.remove();
    setTimeout(() => { e.style.transition = 'opacity .5s'; e.style.opacity = 0; setTimeout(() => e.remove(), 520); }, 3600);
  },
  toast(text, type) {
    this.toastEl.className = '';
    void this.toastEl.offsetWidth;
    this.toastEl.textContent = text;
    this.toastEl.className = 'show ' + (type || '');
    this.toastT = 2.4;
  },
  hint(text, dur) {
    if (!text) { this.hintEl.style.opacity = 0; this.hintT = 0; return; }
    this.hintEl.textContent = text; this.hintEl.style.opacity = 1; this.hintT = dur || 2;
  },
  hitMarker(kind) {
    this.hitm.className = 'show' + (kind === 'head' ? ' board' : kind === 'kill' ? ' kill' : '');
    this.hitT = kind === 'kill' ? 0.3 : 0.14;
  },
  damage(amount, from) {
    this.health();
    this.vign = Math.min(0.85, this.vign + 0.2 + amount * 0.02); Post.hurt = Math.min(1, Post.hurt + 0.35);
    if (from) {
      const cam = Game.camera;
      _q1.copy(cam.quaternion).invert();
      const d = from.clone().sub(cam.position).applyQuaternion(_q1);
      const ang = Math.atan2(d.x, -d.z);
      const e = el('div', 'dmg');
      e.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`;
      this.dmgWrap.appendChild(e);
      setTimeout(() => e.remove(), 1200);
    }
  },
  update(dt) {
    // مؤشر التصويب الديناميكي (معادلة اللعبة الأولى)
    const w = WEAPONS[Weapons.cur];
    let spread = 0;
    if (w && Weapons.cur !== 'he') {
      spread = w.spreadBase + Weapons.fireSpread + w.spreadMove * clamp((Player.speedH - 0.9) / Math.max(0.5, w.speed - 0.9), 0, 1) + (Player.onGround ? 0 : w.spreadAir);
      if (Player.crouching) spread *= 0.72;
    }
    const px = Math.tan(spread * DEG) / Math.tan((CFG.fovY / 2) * DEG) * (window.innerHeight / 2);
    this.cross.style.setProperty('--gap', clamp(4 + px, 4, 70).toFixed(1) + 'px');
    this.cross.style.opacity = Weapons.state === 'reload' ? 0.35 : 1;
    this.cross.classList.toggle('ads', Weapons.adsT > 0.55);
    // علامة الإصابة
    if (this.hitT > 0) { this.hitT -= dt; if (this.hitT <= 0) this.hitm.className = ''; }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toastEl.classList.remove('show'); }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hintEl.style.opacity = 0; }
    this.vign = Math.max(0, this.vign - dt * 0.9);
    const lowHp = Player.health <= 30 && Player.alive ? 0.25 + Math.sin(performance.now() / 260) * 0.08 : 0;
    this.vignEl.style.opacity = Math.max(this.vign, lowHp).toFixed(3);
    // النص تحت المؤشر: اسم الخصم الذي يصيبه الإطلاق الآن
    const info = Game.state === 'playing' && Weapons.cur !== 'he' ? Planes.aimInfo() : null;
    this.cross.classList.toggle('on', !!info);
    if (info) {
      this.aim.textContent = info.text;
      this.aim.style.setProperty('--c', info.color);
      this.aim.style.opacity = 1;
      this.aim.classList.toggle('ads', Weapons.adsT > 0.5);
    } else this.aim.style.opacity = 0;
    // أسهم الخصوم خارج الشاشة
    const cam = Game.camera;
    const W = window.innerWidth, H = window.innerHeight;
    const live = new Set();
    for (const b of Planes.list) {
      if (b.answered || (b.state !== 'enter' && b.state !== 'hover')) continue;
      live.add(b);
      let a = this.arrows.get(b);
      const v = _hv.set(b.pos.x, b.pos.y - 1.5, b.pos.z).project(cam);
      let x = v.x, y = v.y;
      const behind = v.z > 1;
      if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > 0.96 || Math.abs(y) > 1.05;
      if (!off) { if (a) a.style.opacity = 0; continue; }
      if (!a) { a = el('div', 'parrow', '<b></b>'); a.style.setProperty('--c', '#ff5a4d'); this.arrowWrap.appendChild(a); this.arrows.set(b, a); }
      if (behind && Math.abs(x) < 0.01 && Math.abs(y) < 0.01) x = 1;
      const ang = Math.atan2(y, x);
      const m = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.82, 1e-3);
      const sx = (x / m) * 0.5 + 0.5, sy = 0.5 - (y / m) * 0.5;
      a.style.opacity = 1;
      a.style.left = (sx * W).toFixed(0) + 'px'; a.style.top = (sy * H).toFixed(0) + 'px';
      a.style.setProperty('--r', (-ang) + 'rad');
    }
    for (const [b, a] of this.arrows) if (!live.has(b)) { a.remove(); this.arrows.delete(b); }
  },
};
const _hv = new THREE.Vector3();

// ---- 11_touch ----
// ===================== التحكم باللمس بنمط ببجي موبايل =====================
const Touch = {
  enabled: false, moveX: 0, moveY: 0, stance: 0, ads: false, sprint: false, sprintLock: false,
  joyId: null, lookId: null, fireId: null,
  jcx: 0, jcy: 0, R: 60, lx: 0, ly: 0, fx: 0, fy: 0, armed: false, prevWeapon: null,
  init() {
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) this.enable();
    window.addEventListener('touchstart', () => { if (!this.enabled) this.enable(); }, { passive: true });
    const r = $('#touch');
    r.addEventListener('touchstart', (e) => this.onStart(e), { passive: false });
    r.addEventListener('touchmove', (e) => this.onMove(e), { passive: false });
    r.addEventListener('touchend', (e) => this.onEnd(e), { passive: false });
    r.addEventListener('touchcancel', (e) => this.onEnd(e), { passive: false });
    window.addEventListener('resize', () => this.layout());
    this.layout();
  },
  enable() {
    this.enabled = true;
    document.body.classList.add('touch');
    Input.fallback = true;
    this.layout();
  },
  // توزيع الأزرار حسب حجم الشاشة (الجوال والآيباد)
  layout() {
    const W = window.innerWidth, H = window.innerHeight;
    const s = clamp(Math.min(W, H) / 390, 0.9, 1.5);
    this.s = s;
    const put = (id, cx, cy, d, h) => {
      const e = $('#' + id); if (!e) return;
      e.style.width = d + 'px'; e.style.height = (h || d) + 'px';
      e.style.left = (cx - d / 2) + 'px'; e.style.top = (cy - (h || d) / 2) + 'px';
    };
    // اليمين
    put('tFire', W - 84 * s, H - 82 * s, 141 * s); // زر الإطلاق الكبير في الزاوية السفلى، والقفز فوقه
    put('tJump', W - 48 * s, H - 196 * s, 56 * s);
    put('tReload', W - 182 * s, H - 46 * s, 50 * s);
    // في الشاشات الضيقة والآيباد لا يتسع الصف للقنبلة بجانب خانات السلاح (كانت تختفي تحتها) فتصعد فوق زر التعبئة
    const tight = W < 800 * s; put('tNade', W - (tight ? 184 : 250) * s, H - (tight ? 112 : 46) * s, 50 * s);
    put('tCancel', W - 250 * s, H - 108 * s, 42 * s);
    // اليسار
    this.R = 60 * s;
    this.jx0 = 76 * s; this.jy0 = H - 74 * s; // في الزاوية السفلى
    put('tJoy', this.jx0, this.jy0, this.R * 2);
    put('tSprint', this.jx0, this.jy0 - this.R - 52 * s, 46 * s);
    put('tPause', 30 * s, 30 * s, 40 * s);
    // الأسفل: خانات الأسلحة والعداد
    const sl = $('#mSlots');
    if (sl) { sl.style.left = (W / 2) + 'px'; sl.style.bottom = (30 * s) + 'px'; sl.style.setProperty('--s', s); }
    const hp = $('#mHealth');
    if (hp) { hp.style.left = (W / 2) + 'px'; hp.style.bottom = (8 * s) + 'px'; hp.style.setProperty('--s', s); }
    if (this.joyId === null) this.resetJoy();
  },
  resetJoy() {
    this.jcx = this.jx0; this.jcy = this.jy0;
    const j = $('#tJoy');
    if (j) { j.style.left = (this.jx0 - this.R) + 'px'; j.style.top = (this.jy0 - this.R) + 'px'; }
    this.knob(0, 0);
  },
  knob(dx, dy) { const k = $('#tKnob'); if (k) k.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; },
  onStart(e) {
    e.preventDefault();
    if (Game.state !== 'playing') return;
    SFX.init(); SFX.resume();
    const W = window.innerWidth, H = window.innerHeight;
    for (const t of e.changedTouches) {
      const b = t.target && t.target.closest ? t.target.closest('.tb, .mslot') : null;
      if (b) { this.button(b, t); continue; }
      const x = t.clientX, y = t.clientY;
      if (x < W * 0.45 && y > H * 0.3 && this.joyId === null) {
        this.joyId = t.identifier;
        if (this.sprintLock) { this.sprintLock = false; $('#tSprint').classList.remove('on'); }
        const d = Math.hypot(x - this.jx0, y - this.jy0);
        if (d > this.R * 1.6) { // عصا عائمة إذا بدأ اللمس بعيداً عنها
          this.jcx = x; this.jcy = y;
          const j = $('#tJoy'); j.style.left = (x - this.R) + 'px'; j.style.top = (y - this.R) + 'px';
        } else { this.jcx = this.jx0; this.jcy = this.jy0; }
        $('#tJoy').classList.add('act');
        this.moveJoy(x, y);
      } else if (this.lookId === null) {
        this.lookId = t.identifier; this.lx = x; this.ly = y;
      }
    }
  },
  moveJoy(x, y) {
    const R = this.R;
    let dx = x - this.jcx, dy = y - this.jcy;
    const l = Math.hypot(dx, dy);
    // منطقة قفل الجري فوق العصا
    this.armed = dy < -R * 1.5 && Math.abs(dx) < R * 0.8;
    $('#tSprint').classList.toggle('arm', this.armed);
    $('#tSprint').classList.toggle('show', dy < -R * 0.7 || this.sprintLock);
    this.sprint = this.armed || (l > R * 1.15 && dy < -R * 0.9);
    if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
    this.moveX = dx / R; this.moveY = dy / R;
    if (Math.hypot(this.moveX, this.moveY) < 0.12) { this.moveX = 0; this.moveY = 0; }
    this.knob(dx, dy);
  },
  button(b, t) {
    const I = Input, id = b.id;
    if (id === 'tFire') {
      I.fireHeld = true; I.firePressed = true;
      this.fireId = t.identifier; this.fx = t.clientX; this.fy = t.clientY;
      b.classList.add('on');
    } else if (id === 'tJump') I.pressed.add('Space');
    else if (id === 'tReload') I.pressed.add('KeyR');
    else if (id === 'tNade') {
      if (!Weapons.hasGrenade) HUD.hint('لك قنبلة جديدة مع السؤال التالي', 1.6);
      else if (Weapons.cur !== 'he') { this.prevWeapon = Weapons.cur; I.pressed.add('Digit4'); }
    } else if (id === 'tCancel') {
      if (Weapons.cur === 'he' && Weapons.state !== 'throw') I.pressed.add(this.prevWeapon === Weapons.order[1] ? 'Digit2' : 'Digit1');
    } else if (id === 'mSlot0') I.pressed.add('Digit1');
    else if (id === 'mSlot1') I.pressed.add('Digit2');
    else if (id === 'tPause') Game.pause();
  },
  setStance(st) {
    this.stance = st;
    const c = $('#tCrouch'), p = $('#tProne');
    if (c) c.classList.toggle('on', st === 1);
    if (p) p.classList.toggle('on', st === 2);
  },
  onWeapon(key) {
    $('#tCancel').classList.toggle('show', key === 'he');
    $('#tNade').classList.toggle('on', key === 'he');
    $('#tNade').classList.toggle('off', !Weapons.hasGrenade && key !== 'he');
  },
  onMove(e) {
    e.preventDefault();
    const k = 2.6;
    for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) this.moveJoy(t.clientX, t.clientY);
      else if (t.identifier === this.lookId) {
        Input.mx += (t.clientX - this.lx) * k; Input.my += (t.clientY - this.ly) * k;
        this.lx = t.clientX; this.ly = t.clientY;
      } else if (t.identifier === this.fireId) {
        // السحب على زر الإطلاق الأيمن يحرك التصويب كما في ببجي
        Input.mx += (t.clientX - this.fx) * k; Input.my += (t.clientY - this.fy) * k;
        this.fx = t.clientX; this.fy = t.clientY;
      }
    }
  },
  onEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) {
        this.joyId = null;
        $('#tJoy').classList.remove('act');
        if (this.armed) {
          this.sprintLock = true; this.sprint = true; this.moveX = 0; this.moveY = -1;
          $('#tSprint').classList.add('on'); $('#tSprint').classList.remove('arm');
          this.resetJoy(); this.knob(0, -this.R);
        } else {
          this.moveX = 0; this.moveY = 0; this.sprint = false;
          $('#tSprint').classList.remove('show', 'arm');
          this.resetJoy();
        }
        this.armed = false;
      } else if (t.identifier === this.lookId) this.lookId = null;
      else if (t.identifier === this.fireId) { this.fireId = null; $('#tFire').classList.remove('on'); Input.fireHeld = false; }
    }
  },
  reset() {
    this.joyId = this.lookId = this.fireId = null;
    this.moveX = this.moveY = 0; this.sprint = false; this.sprintLock = false; this.armed = false;
    this.ads = false;
    if (Input) Input.fireHeld = false;
    $$('#touch .tb').forEach((b) => b.classList.remove('on', 'arm', 'show'));
    this.setStance(0);
    const j = $('#tJoy'); if (j) j.classList.remove('act');
    if (this.jx0 != null) this.resetJoy();
  },
  get portrait() { return this.enabled && window.innerHeight > window.innerWidth; },
};
const FIRE_WORD = () => (Touch.enabled ? 'زر الإطلاق' : 'الزر الأيسر');
const RELOAD_WORD = () => (Touch.enabled ? 'زر التعبئة' : 'R');

// ---- 11b_editor ----
// ===================== تحرير الأسئلة: كل سؤال في سطر (السؤال، الجواب الصحيح، إجابتان خاطئتان) مع إدراج قائمة من إكسل =====================
// تُحفظ في متصفح هذا الجهاز. الأسئلة التي يكتبها صاحب اللعبة تأتي كلها بترتيبها، وإن خلت القائمة رجعت الأسئلة الأصلية
const Questions = {
  // السطر: [سؤال، صحيح، خطأ، خطأ]
  load() { const a = this.mem || store.get('questions', null); return Array.isArray(a) ? a.filter((r) => Array.isArray(r) && this.ok(r)) : []; },
  ok(r) { return !!(r[0] && r[1] && (r[2] || r[3])); },
  demo() { return DEMO.rounds.map((r) => [r.q, r.opts[r.a].t, ...r.opts.filter((_, i) => i !== r.a).map((o) => o.t)]); },
  source() { const a = this.load(); return a.length ? { all: true, rounds: a.map((r) => ({ q: r[0], opts: r.slice(1, 4).filter(Boolean).map((t) => ({ t })), a: 0 })) } : DEMO; },
  save(rows) { this.mem = rows; store.set('questions', rows); },
};
const clean = (v) => String(v == null ? '' : v).replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, '').replace(/\s+/g, ' ').trim();

// ---------- قراءة ملفات إكسل دون مكتبات: الملف أرشيف مضغوط داخله جداول ----------
const Sheet = {
  async read(file) {
    const buf = await file.arrayBuffer(), u = new Uint8Array(buf);
    if (u[0] === 0x50 && u[1] === 0x4b) return this.xlsx(buf);
    if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('هذا ملف إكسل بصيغة قديمة أو محمي بكلمة مرور. افتحه في إكسل، واختر «حفظ باسم»، ثم النوع «مصنف Excel» (xlsx)، وأدرجه من جديد.');
    let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1256').decode(buf); }
    if (u[0] === 0xff && u[1] === 0xfe) t = new TextDecoder('utf-16le').decode(buf);
    if (/\u0000/.test(t)) throw new Error('لم أتعرف على نوع هذا الملف. اختر ملف إكسل ينتهي اسمه بـ xlsx.');
    return this.text(t);
  },
  text(t) { t = t.replace(/^\ufeff/, ''); const l = t.split('\n')[0], n = (c) => l.split(c).length; return this.split(t, ['\t', ';', ','].sort((a, b) => n(b) - n(a))[0]); },
  split(t, sep) {
    const rows = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"' && c === '') q = true;
      else if (ch === sep) { rows[rows.length - 1].push(c); c = ''; }
      else if (ch === '\n') { rows[rows.length - 1].push(c); c = ''; rows.push([]); }
      else if (ch !== '\r') c += ch;
    }
    rows[rows.length - 1].push(c); return rows;
  },
  async xlsx(buf) {
    const v = new DataView(buf), dec = new TextDecoder(), files = {}; let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('الملف تالف أو غير مكتمل.');
    for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n; i++) {
      const nl = v.getUint16(p + 28, true); files[dec.decode(new Uint8Array(buf, p + 46, nl)).replace(/\\/g, '/')] = { m: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    const get = async (name) => {
      const f = files[name]; if (!f) return null; const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = new Uint8Array(buf, s, f.size);
      if (f.m !== 0 && typeof DecompressionStream === 'undefined') throw new Error('متصفحك قديم ولا يقرأ ملفات إكسل. انسخ الخلايا من إكسل والصقها في أول خانة.');
      const t = f.m === 0 ? dec.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); return new DOMParser().parseFromString(t, 'application/xml');
    };
    const all = (n, t) => (n ? [...n.getElementsByTagNameNS('*', t)] : []), txt = (n) => all(n, 't').filter((x) => x.parentNode.localName !== 'rPh').map((x) => x.textContent).join('');
    const wb = await get('xl/workbook.xml'), rel = await get('xl/_rels/workbook.xml.rels'), shared = all(await get('xl/sharedStrings.xml'), 'si').map(txt); if (!wb) throw new Error('هذا ليس ملف إكسل.');
    for (const s of all(wb, 'sheet')) {
      if (/idden/.test(s.getAttribute('state') || '')) continue;
      const id = [...s.attributes].find((a) => a.localName === 'id' && a.name !== 'id'), r = all(rel, 'Relationship').find((x) => id && x.getAttribute('Id') === id.value); if (!r) continue;
      const T = r.getAttribute('Target'), rows = []; for (const c of all(await get(T[0] === '/' ? T.slice(1) : 'xl/' + T), 'c')) {
        const ref = /^([A-Z]+)(\d+)$/.exec(c.getAttribute('r') || ''); if (!ref) continue; const t = c.getAttribute('t'), val = all(c, 'v')[0], x = val ? val.textContent : '';
        let col = 0; for (const ch of ref[1]) col = col * 26 + ch.charCodeAt(0) - 64; const y = ref[2] - 1; if (col > 60) continue;
        (rows[y] = rows[y] || [])[col - 1] = t === 's' ? shared[+x] || '' : t === 'inlineStr' ? txt(c) : t === 'e' ? '' : t === 'b' ? (x === '1' ? 'صح' : 'خطأ') : !t || t === 'n' ? (x === '' ? '' : String(+(+x).toPrecision(12))) : x;
      }
      if (rows.some((r) => r && r.some((c) => clean(c)))) return rows;
    }
    return [];
  },
  // أعمدة الملف: تُعرف من عناوينها إن وُجدت، وإلا فالترتيب: السؤال ثم الصحيح ثم الخاطئة
  toQuestions(rows) {
    rows = Array.from(rows, (r) => Array.from(r || [], clean)).filter((r) => r.some(Boolean)); if (!rows.length) return [];
    const bare = (s) => (s || '').replace(/[\u064b-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا'), h = rows[0].map(bare), W = (s) => /غير|خاط|خطا|خطء|wrong|incorrect/i.test(s), short = (s) => s && s.length < 32 && !/[؟?:]/.test(s);
    const q = h.findIndex((s) => short(s) && /^(نص )?(ال)?(سؤال|اسئله|اسئلة)|question/i.test(s)), a = h.findIndex((s, i) => i !== q && short(s) && !W(s) && /صحيح|correct|answer|^(ال)?(جواب|اجابة|اجابه)$/i.test(s));
    let map; if (q >= 0 && a >= 0) { map = [q, a, ...h.map((s, i) => i).filter((i) => i !== q && i !== a && short(h[i]) && (W(h[i]) || /جواب|اجاب|خيار|بديل|option|answer/i.test(h[i])))]; if (map.length < 3) map = [q, a, ...h.map((s, i) => i).filter((i) => i > a && i !== q)]; rows = rows.slice(1); }
    else { const c0 = rows.every((r, i) => /^\d*$/.test(r[0] || '') || (i === 0 && short(r[0]) && r[0].length < 8)) && rows.some((r) => r[3]) ? 1 : rows.every((r) => !r[0]) ? 1 : 0; map = [0, 1, 2, 3].map((i) => i + c0); if (/^\D{1,7}$/.test(rows[0][0] || '') && c0 && !/[؟?:]/.test(rows[0][1] || '') && /سؤال|اسئل/.test(bare(rows[0][1]))) rows = rows.slice(1); }
    return rows.map((r) => { const w = map.slice(2).map((i) => r[i]).filter(Boolean); return [r[map[0]] || '', r[map[1]] || '', w[0] || '', w[1] || '']; }).filter((r) => r.some(Boolean));
  },
};

const Editor = {
  COLS: ['السؤال', 'الجواب الصحيح', 'إجابة غير صحيحة', 'إجابة غير صحيحة'],
  init() {
    this.el = $('#qedit'); this.list = $('#qeRows'); this.msgEl = $('#qeMsg'); const on = (s, f) => $(s).addEventListener('click', f);
    on('#editBtn', () => this.open()); on('#qeAdd', () => { const r = this.add(); this.changed(); r.scrollIntoView({ block: 'nearest' }); r.querySelector('input').focus(); });
    on('#qeSave', () => this.save()); on('#qeBack', () => this.back()); on('#qeClear', () => this.clear()); on('#qeXls', () => $('#qeFile').click());
    $('#qeFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await this.importFile(f); });
    this.list.addEventListener('input', (e) => { e.target.parentNode.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad')); this.changed(); });
    this.list.addEventListener('click', (e) => { const b = e.target.closest('.qdel'); if (!b) return; b.parentNode.remove(); if (!this.list.children.length) this.add(); this.number(); this.changed(); });
    this.list.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const I = [...this.list.querySelectorAll('input')], i = I.indexOf(e.target); if (I[i + 1]) I[i + 1].focus(); else $('#qeAdd').click(); });
    // لصق خلايا منسوخة من إكسل: تتوزع على الخانات ابتداءً من الخانة التي لُصقت فيها
    this.list.addEventListener('paste', (e) => {
      const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; if (!/[\t\n]/.test(t.trim())) return; e.preventDefault();
      const g = Sheet.split(t.replace(/\r?\n$/, ''), '\t'), row = e.target.closest('.qrow'), c0 = [...row.querySelectorAll('input')].indexOf(e.target), full = c0 === 0 && g.some((r) => r.length > 2), d = full ? Sheet.toQuestions(g) : g.map((r) => r.map(clean)); let r = row;
      for (const line of d) { if (!r) r = this.add(); const I = r.querySelectorAll('input'); line.forEach((v, i) => { if (I[c0 + i]) { I[c0 + i].value = v; I[c0 + i].classList.remove('bad'); } }); r = r.nextElementSibling; } this.changed(); this.msg('أُلصقت الخلايا. راجعها ثم اضغط «حفظ».', 'ok');
    });
    this.el.addEventListener('dragover', (e) => e.preventDefault()); this.el.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) this.importFile(f); });
  },
  count(n) { return n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? `${n} أسئلة` : `${n} سؤالاً`; },
  msg(t, k = '') { this.msgEl.textContent = t; this.msgEl.className = k; },
  changed() { this.dirty = true; this.sure = this.sureClear = false; $('#qeClear').textContent = 'مسح الكل'; this.msg(''); },
  number() { [...this.list.children].forEach((r, i) => { r.firstChild.textContent = i + 1; }); },
  add(v = []) {
    const r = document.createElement('div'); r.className = 'qrow'; const n = document.createElement('b'); n.textContent = this.list.children.length + 1; r.append(n);
    this.COLS.forEach((c, i) => { const x = document.createElement('input'); x.type = 'text'; x.dir = 'auto'; x.maxLength = i ? 60 : 200; x.placeholder = c; x.setAttribute('aria-label', c); x.autocomplete = 'off'; x.value = v[i] || ''; if (i) x.className = i === 1 ? 'good' : 'wrong'; r.append(x); });
    const d = document.createElement('button'); d.className = 'qdel'; d.textContent = '✕'; d.title = 'حذف السؤال'; d.setAttribute('aria-label', 'حذف السؤال'); r.append(d); this.list.append(r); return r;
  },
  rows() { return [...this.list.children].map((r) => ({ r, I: [...r.querySelectorAll('input')] })).map((x) => ({ ...x, v: x.I.map((i) => clean(i.value)) })); },
  fill(a) { this.list.textContent = ''; for (const r of a) this.add(r); if (!a.length) this.add(); },
  open() { const a = Questions.load(); this.isDemo = !a.length; this.fill(a.length ? a : Questions.demo()); this.changed(); this.dirty = false; this.el.classList.add('show'); this.list.scrollTop = 0; },
  close() { this.el.classList.remove('show'); if (document.activeElement) document.activeElement.blur(); },
  back() { if (this.dirty && !this.sure) { this.sure = true; this.msg('لم تحفظ التعديل. اضغط «حفظ»، أو اضغط «رجوع» مرة ثانية للخروج دون حفظ.', 'bad'); return; } this.close(); },
  clear() { if (!this.sureClear) { this.sureClear = true; $('#qeClear').textContent = 'تأكيد المسح؟'; return; } this.fill([]); this.isDemo = false; this.changed(); this.msg('مُسحت القائمة. إن حفظتها فارغة رجعت الأسئلة الأصلية.'); },
  save() {
    let bad = null; const keep = [];
    for (const { r, I, v } of this.rows()) {
      I.forEach((i) => i.classList.remove('bad')); if (!v.some(Boolean)) continue; const e = []; if (!v[0]) e.push(0); if (!v[1]) e.push(1); if (!v[2] && !v[3]) e.push(2, 3); let why = 'أكمل الخانات الحمراء';
      if (!e.length) for (const [x, y] of [[1, 2], [1, 3], [2, 3]]) if (v[x] && v[x] === v[y]) { e.push(x, y); why = 'إجابتان متطابقتان'; }
      if (e.length) { e.forEach((i) => I[i].classList.add('bad')); bad = bad || { r, i: I[e[0]], why }; } else keep.push(v);
    }
    if (bad) { bad.r.scrollIntoView({ block: 'center' }); bad.i.focus(); this.msg(`${bad.why} في السؤال ${bad.r.firstChild.textContent}، ثم اضغط «حفظ».`, 'bad'); return; }
    Questions.save(keep); Game.setQuestions(Questions.source()); this.dirty = false; this.close();
  },
  async importFile(f) {
    try {
      const all = Sheet.toQuestions(await Sheet.read(f)); if (!all.length) throw new Error('لم أجد أسئلة في الملف. رتّب الأعمدة هكذا: السؤال، ثم الجواب الصحيح، ثم الإجابات غير الصحيحة.');
      // القائمة الأصلية التي لم تُعدَّل تُستبدل، وما كتبه صاحب اللعبة يبقى ويُضاف بعده
      const mine = this.isDemo && !this.dirty ? [] : this.rows().map((x) => x.v).filter((v) => v.some(Boolean)); this.fill([...mine, ...all]); this.isDemo = false; this.changed(); this.list.children[mine.length].scrollIntoView({ block: 'nearest' });
      const miss = all.filter((r) => !Questions.ok(r)).length; this.msg(`أُدرج من الملف: ${this.count(all.length)}.` + (miss ? ` ينقص بعضها شيء (${miss})، فأكمل الخانات الفارغة ثم اضغط «حفظ».` : ' راجع القائمة ثم اضغط «حفظ».'), miss ? 'bad' : 'ok');
    } catch (e) { this.msg(/[\u0600-\u06ff]/.test(e.message) ? e.message : 'تعذّرت قراءة الملف. تأكد أنه ملف إكسل ينتهي اسمه بـ xlsx.', 'bad'); }
  },
};

// ---- main ----
// ===================== لعبة الدرس: أسئلة على طائرات، والإجابة بالإطلاق على اللوحة الصحيحة =====================
const inLesson = window.parent !== window;
const post = (m) => { if (inLesson) window.parent.postMessage(Object.assign({ qannas: 1 }, m), '*'); };
const Game = {
  state: 'loading', testMode: /[?&]test/.test(location.search), level: (() => { const q = /[?&]lvl=(\w+)/.exec(location.search), k = q ? q[1] : store.get('lvl', 'easy'); return LEVELS[k] ? k : 'easy'; })(), slowK: 1, slowT: 0, rounds: [], k: -1, first: 0, res: [], elapsed: 0, required: 0, endT: 0,
  quality: (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'medium' : 'high',
  get diff() { return LEVELS[this.level]; },
  inPlay() { return this.state === 'playing'; },
  // تجهيز الأسئلة: ثلاثة خيارات على الأكثر (الصحيح وخياران)، مخلوطة في كل مرة
  setQuestions(cfg) {
    const mix = cfg.all ? (a) => a : shuffle; // أسئلة صاحب اللعبة تأتي كلها بترتيبها
    this.rounds = mix((cfg.rounds || []).filter((r) => r && Array.isArray(r.opts) && r.opts.length > 1 && r.opts[r.a] !== undefined)).slice(0, cfg.all ? 500 : 5).map((r) => {
      const opt = (o) => (typeof o === 'string' ? { t: o } : { t: o.t || '', e: o.e || '' });
      const wrong = shuffle(r.opts.filter((_, i) => i !== r.a)).slice(0, 2), all = shuffle([r.opts[r.a], ...wrong]);
      return { q: optText({ t: r.q }).replace(/«\s*»\s*/g, ''), pic: r.pic || '', opts: all.map(opt), a: all.indexOf(r.opts[r.a]) };
    });
    this.required = this.rounds.length;
  },
  nextQuestion() {
    if (this.k + 1 >= this.rounds.length) return null;
    const q = this.rounds[++this.k];
    // ذخيرة جديدة كاملة وقنبلة مع كل سؤال، فلا يخسر الطالب بسبب نفادها
    Weapons.refill();
    HUD.ammo(); HUD.progress();
    post({ t: 'ask', q: q.q, opts: q.opts.map(optText) });
    return q;
  },
  // القنبلة المساعدة تحسب السؤال صحيحاً في كل حال، والرصاص من المرة الأولى فقط
  onCorrect(p, nade) {
    const clean = !!nade || p.tried.length === 1; if (clean && this.res[p.k] !== true) this.first++; this.res[p.k] = clean;
    HUD.progress(); SFX.correct(); post({ t: 'ok' });
    HUD.toast(clean ? pick(['إجابة صحيحة! أحسنت', 'ممتاز! إصابة موفّقة', 'رائع! أحسنت']) : 'صحيح! انتبه من المرة الأولى', 'ok');
    Planes.spawnT = 4.2; // إسقاط الطائرة لا يزيد نقاط الحياة
    if (p.k === this.k) { if (this.state === 'ending') this.endT = Math.max(this.endT, 4.6); else this.checkEnd(5.2); }
  },
  onWrong(p) {
    this.res[this.k] = false; HUD.progress(); SFX.wrong(); post({ t: 'bad' });
    if (p.tried.length < p.n - 1) HUD.toast('ليست هي، حاول مرة أخرى', 'bad');
    Player.damage(Math.min(this.diff.wrongPenalty, Player.health - 1), p.pos.clone());
  },
  onLost(p) {
    this.res[this.k] = false; HUD.progress();
    HUD.toast('الجواب الصحيح: ' + optLabel(p.q.opts[p.correct]), 'info'); this.checkEnd(4);
  },
  // إبطاء الزمن لحظةً عند الانفجارات الكبيرة ليرى اللاعب المشهد
  slow(k, dur) { this.slowK = k; this.slowT = dur; },
  grenadeBoom(p, hit) {
    if (p.y < 1.4) { FX.shot('boomA', p.clone().setY(0), 6, { ground: true, tail: 0.7 }); FX.shot('dust', p.clone().setY(0), 8, { ground: true, op: 0.85, speed: 0.6, tint: [2.6, 2.1, 1.5] }); FX.burst(p.clone().setY(0.4), 70, 22, 0.3); FX.burn(p, 4.6); FX.flashLight(p.clone().setY(1.4), 420, 0.7, 0xff9a45); FX.blastFeel(p.clone().setY(1), 0.95); for (let i = 0; i < 16; i++) { const a = rand(0, 6.28), v = rand(4, 11); FX.puffs.spawn({ x: p.x, y: 0.3, z: p.z, vx: Math.cos(a) * v, vy: rand(0.3, 4), vz: Math.sin(a) * v, s0: 0.8, s1: rand(2.6, 4.6), life: rand(1.2, 2.4), c: [0.36, 0.29, 0.2], a: 0.62, drag: 2.5 }); } for (let i = 0; i < 14; i++) FX.bit(p, new V3(rand(-8, 8), rand(5, 13), rand(-8, 8)), rand(0.06, 0.2), rand(1.2, 2.2), i < 4 ? 0.7 : 0); }
    else FX.airburst(p, 1.0);
    SFX.nadeBoom(p); Planes.blast(p, hit);
  },
  checkEnd(t) { if (this.k + 1 >= this.rounds.length && this.state === 'playing') { this.state = 'ending'; this.endT = t; } },
  // انتهى العداد: يضيع السؤال الحالي، ثم يعود العداد كاملاً ويكمل الطالب
  onDeath() {
    if (this.state !== 'playing') return;
    this.state = 'down'; this.endT = 1.7; SFX.lose();
  },
  revive() {
    Player.alive = true; Player.health = 100; Player.deathT = 0; HUD.health(); Projectiles.clear(); this.state = 'playing';
    HUD.toast('عدت إلى اللعب، تحرّك لتتفادى الرصاص', 'info');
    const p = Planes.current(); if (p) Planes.lose(p); else if (!Planes.list.some((q) => !q.answered)) this.checkEnd(3.5); // أسقطتها قنبلة رُميت قبل السقوط
  },
  finish() {
    this.state = 'done'; Input.unlock(); this.guard(false); this.exitFullscreen();
    const n = this.rounds.length, f = n ? this.first / n : 0;
    if (inLesson) { post({ t: 'done', frac: f, ok: this.first, n }); return; }
    $('#endTitle').textContent = f >= 0.5 ? 'أحسنت! 🎉' : 'حاول مرة أخرى';
    $('#endSub').textContent = `أصبت من المرة الأولى ${this.first} من ${n}`;
    $('#end').classList.add('show');
  },

  async init() {
    const canvas = document.createElement('canvas'); $('#game').appendChild(canvas);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
    catch (e) { throw new Error('هذا الجهاز لا يستطيع تشغيل الألعاب ثلاثية الأبعاد. اختر لعبة أخرى.'); }
    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
      'vec3 CustomToneMapping( vec3 color ) { return color; }',
      `vec3 CustomToneMapping( vec3 color ) {
        vec3 c = ACESFilmicToneMapping( color );
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = mix( vec3( l ), c, 0.96 );
        float w = smoothstep( 0.03, 0.6, l );
        c *= mix( vec3( 0.94, 0.985, 1.06 ), vec3( 1.025, 1.0, 0.965 ), w );
        c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.2 );
        return clamp( c, 0.0, 1.0 );
      }`);
    Post.init(renderer, this.quality); renderer.toneMapping = Post.on ? THREE.NoToneMapping : THREE.CustomToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
    MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.applyQuality();
    const bar = $('#loadBar i');
    Assets.init();
    const core = Assets.loadCore((p) => { bar.style.width = Math.round(p * 85) + '%'; }); core.catch(() => {});
    try { await Promise.all([900, 800, 700].map((w) => document.fonts.load(`${w} 40px Cairo`, 'سؤال'))); } catch (e) { /* */ }
    makeTextures();
    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CFG.fovY, 1, 0.05, 900);
    await core; await World.init(scene, renderer); FX.init(scene); FX.puffs.mat.uniforms.map.value = TEXTURE_FX.puff; Projectiles.init(scene);
    Weapons.init(renderer); Planes.init(scene);
    renderer.shadowMap.needsUpdate = true;
    HUD.init(); Input.init(canvas); Touch.init(); this.bindUI();
    window.addEventListener('resize', () => this.resize()); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onGpuLost(); });
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) { if (this.state === 'playing') this.lockKeys(true); } else { this.lockKeys(false); this.pause(); } });
    Player.reset(); Weapons.setup(); this.resize(); Player.applyCamera(this.camera, 0.016);
    // تجهيز المجسمات في بطاقة الرسوم قبل البدء فلا تتقطع الصورة عند ظهور أول طائرة
    this.setQuestions(DEMO); const warm = Planes.spawn(this.rounds[0]); warm.pos.set(0, 9, -14); warm.group.position.copy(warm.pos); this.warm(); await this.prebuild(); this.render(); FX.clear(); Planes.reset(); HUD.reset(); this.rounds = [];
    bar.style.width = '100%';
    this.state = 'wait';
    this.last = performance.now(); requestAnimationFrame((t) => this.loop(t));
    if (this.testMode) window.__game = {
      Game, Player, Weapons, Planes, Projectiles, Input, HUD, FX, WORLD, THREE, V3, Touch, SFX, World, Post, Hands, LEVELS, worldRaycast,
      simulate(sec, dt = 1 / 60) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { Game.updateGame(dt); Input.endFrame(); } },
      aimAt(p) { const d = p.clone().sub(Game.camera.position).normalize(); Player.yaw = Math.atan2(-d.x, -d.z); Player.pitch = Math.asin(d.y); Player.recoilP = Player.recoilY = Player.punchP = Player.punchY = 0; Player.applyCamera(Game.camera, 0.016); Game.camera.updateMatrixWorld(); },
    };
    window.addEventListener('message', (e) => {
      const m = e.data; if (!m || !m.qannas || e.source !== window.parent) return;
      if (m.t === 'init') { this.setQuestions(m); if (m.mute) SFX.setEnabled(false); this.ready(); }
      else if (m.t === 'pause') this.pause();
      else if (m.t === 'resume' && this.state === 'paused' && Touch.enabled) this.resume();
    });
    if (inLesson) post({ t: 'ready' }); else { this.setQuestions(Questions.source()); this.ready(); }
  },
  // بطاقة الرسوم تجهّز كل الخامات معاً في الخلفية، فيقصر الانتظار عند أول فتح
  async prebuild() {
    const r = this.renderer; if (!r.compileAsync) return;
    try { if (Post.on) { Post.size(); r.setRenderTarget(Post.rt); } const a = [r.compileAsync(this.scene, this.camera), r.compileAsync(Weapons.vmScene, Weapons.vmCam)]; r.setRenderTarget(null); await Promise.race([Promise.all(a), new Promise((f) => setTimeout(f, 30000))]); } catch (e) { r.setRenderTarget(null); }
  },
  // رسم كل مؤثر مرة واحدة خلف شاشة التحميل حتى لا تتقطع الصورة عند أول انفجار
  warm() { const p = new V3(0, 3, -12); for (const k in FLIP) FX.shot(k, p, 3); for (const s of FX.shots) if (s.live) s.step(0.4); FX.puffs.spawn({ x: 0, y: 3, z: -12, h: 1 }); FX.burst(p, 4, 3); FX.planeFlash(p, 1); FX.burn(p, 2); FX.tracer(new V3(0, 3, -10), new V3(0, 3, -20)); FX.update(0.016); const m = Planes.burnMaterial(), q = new THREE.Mesh(Planes.partGeo.tail, m); q.position.copy(p); this.scene.add(q); this.warmQ = q; Weapons.flash.visible = true; requestAnimationFrame(() => { this.scene.remove(q); }); },
  ready() { $('#loadBar').style.display = 'none'; $('#loadSub').style.display = 'none'; $('#startBtn').style.display = ''; $('#editBtn').style.display = inLesson ? 'none' : ''; $('#howto').style.display = ''; $('#lvls').style.display = ''; $('#maps').style.display = ''; const px = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1); if (this.quality === 'high' && px >= 1500 && (navigator.deviceMemory || 8) >= 8 && Date.now() - store.get('lite', 0) > 864e5 && !/#gpu/.test(location.hash) && !this.big) { this.big = true; Assets.loadBig(); } },
  applyQuality() {
    const q = this.quality, dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 1.5) : Math.min(dpr, 1.35));
    this.renderer.shadowMap.needsUpdate = true;
  },
  // جهاز بطيء: نخفف خطوةً خطوةً ما لا يغيّر اللعب (الظلال المتحركة، ثم نعومة الحواف، ثم الدقة، ثم التوهّج)
  degrade() {
    const r = this.renderer, pr = r.getPixelRatio(), k = this.low = (this.low || 0) + 1, sun = World.sun;
    if (k === 1 && sun.castShadow) { sun.castShadow = false; r.shadowMap.autoUpdate = false; return; }
    if (k <= 2 && Post.samples > 0) { Post.samples = 0; if (Post.rt) { Post.rt.dispose(); Post.mips.forEach((m) => m.dispose()); Post.rt = null; } return; }
    if (pr > 0.72) { r.setPixelRatio(Math.max(0.7, pr - 0.2)); return; }
    if (Post.levels > 2) { Post.levels = 2; if (Post.rt) { Post.rt.dispose(); Post.mips.forEach((m) => m.dispose()); Post.rt = null; } }
  },
  resize() {
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    this.renderer.setSize(w, h);
    for (const c of [this.camera, Weapons.vmCam]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    this.baseFov = w / h < 1.3 ? CFG.fovY + 10 : CFG.fovY; this.camera.fov = this.baseFov * (1 - 0.45 * (Weapons.adsT || 0)); this.camera.updateProjectionMatrix();
  },
  // ===== حماية الصفحة من الإغلاق =====
  // الانخفاض بزر Ctrl مع المشي بزر W هو نفسه اختصار المتصفح لإغلاق الصفحة، فكانت تُغلق في وسط اللعب.
  // في ملء الشاشة تُحجز لوحة المفاتيح للعبة فلا يعمل أي اختصار، وحيث لا يمكن الحجز (داخل الدرس مثلاً) يسأل المتصفح قبل الإغلاق
  guard(on) { window.onbeforeunload = on && !Touch.enabled ? (e) => { e.preventDefault(); e.returnValue = ''; return ''; } : null; },
  lockKeys(on) { try { const k = navigator.keyboard; if (k && k.lock) { if (on) k.lock().catch(() => {}); else k.unlock(); } } catch (e) { /* */ } },
  enterFullscreen() {
    if (inLesson || Touch.enabled || this.testMode) return; const de = document.documentElement, on = () => { if (this.state === 'playing') this.lockKeys(true); };
    try { if (document.fullscreenElement) { on(); return; } const p = de.requestFullscreen && de.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(on).catch(() => {}); } catch (e) { /* */ }
  },
  exitFullscreen() { this.lockKeys(false); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* */ } },
  // توقفت بطاقة الرسوم (ذاكرة ممتلئة أو تعريف أُعيد تشغيله): نعيد فتح اللعبة وحدنا بالصور الأخفّ بدل شاشة سوداء
  onGpuLost() {
    if (this.lost) return; this.lost = true; const n = +(/#gpu(\d)/.exec(location.hash) || [0, 0])[1]; store.set('lite', Date.now()); this.guard(false); Input.unlock();
    if (n < 2) { location.hash = 'gpu' + (n + 1); setTimeout(() => location.reload(), 400); return; } this.state = 'done'; post({ t: 'fail' }); $('#loading').classList.remove('hide'); $('#loading').innerHTML = '<div class="lerr">توقفت بطاقة الرسوم في هذا الجهاز. أغلق البرامج الأخرى ثم افتح اللعبة من جديد.</div>';
  },
  start() {
    SFX.init(); SFX.resume(); SFX.startAmbience(); SFX.duckInit(); this.slowT = 0;
    $('#loading').classList.add('hide'); $('#end').classList.remove('show'); $('#pause').classList.remove('show');
    this.k = -1; this.first = 0; this.res = []; this.elapsed = 0;
    Planes.reset(); Projectiles.clear(); FX.clear(); Touch.reset(); Player.reset(); Player.pitch = 0.3; Weapons.setup();
    HUD.reset(); HUD.show(true); this.state = 'playing'; this.last = performance.now();
    this.updateGame(0.016); this.updateGame(0.016); // وضعية السلاح قبل أول صورة
    window.focus(); if (!this.testMode) Input.lock(); this.guard(true); this.enterFullscreen();
    post({ t: 'start' });
  },
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; Input.down.clear(); Input.fireHeld = Input.adsHeld = false; Touch.reset(); SFX.stopGuns(); Input.unlock(); this.lockKeys(false);
    this.soundLabel(); $('#pause').classList.add('show'); $('#sensVal').textContent = Input.sens.toFixed(2); $('#sens').value = Input.sens;
  },
  resume() {
    if (this.state !== 'paused') return;
    $('#pause').classList.remove('show'); this.state = 'playing'; SFX.resume(); window.focus(); if (!this.testMode) Input.lock(); this.enterFullscreen(); this.last = performance.now();
  },
  soundLabel() { $('#pSndBtn').textContent = SFX.enabled ? '🔊 الصوت: يعمل' : '🔇 الصوت: مغلق'; },
  // من قائمة الإيقاف إلى شاشة البداية: اختيار الخريطة والمستوى
  home() {
    if (this.state !== 'paused' && this.state !== 'done') return;
    this.state = 'wait'; this.guard(false); this.exitFullscreen(); SFX.stopGuns(); Planes.reset(); Projectiles.clear(); FX.clear(); Weapons.setup(); HUD.reset(); HUD.show(false);
    $('#pause').classList.remove('show'); $('#end').classList.remove('show'); $('#loading').classList.remove('hide');
  },
  shootRay(o, d, dmg) {
    const ph = Planes.raycast(o, d, 400), wh = worldRaycast(o, d, ph ? ph.t : 400);
    if (wh) {
      const p = o.clone().addScaledVector(d, wh.t), n = new V3(wh.nx, wh.ny, wh.nz);
      FX.impact(p, n, wh.ground ? 'ground' : wh.col && wh.col.cyl ? 'metal' : 'wall'); FX.decal(p, n);
      return { point: p, hitBot: false };
    }
    if (ph) { Planes.onBullet(ph, dmg); return { point: ph.point, hitBot: ph.part === 'board' }; }
    return { point: o.clone().addScaledVector(d, 150), hitBot: false };
  },
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = (now - this.last) / 1000; const raw = clamp(dt, 0, 0.5); this.last = now; dt = Math.min(dt > 0 ? dt : 0.016, 0.05);
    // تخفيف الدقة تلقائياً على الأجهزة الضعيفة
    if (this.state === 'playing' && !this.testMode) {
      this.perfT = (this.perfT || 0) + dt; this.perfN = (this.perfN || 0) + 1;
      if (this.perfT > 3) { const fps = this.perfN / this.perfT, pr = this.renderer.getPixelRatio(); if (fps < 40) this.degrade(); this.perfT = this.perfN = 0; }
    }
    try {
      $('#rotate').classList.toggle('show', Touch.portrait);
      const canRun = (this.testMode || Input.locked || Input.fallback || this.state !== 'playing') && !Touch.portrait;
      this.unlockedT = canRun || Touch.portrait ? 0 : (this.unlockedT || 0) + raw;
      $('#clickToPlay').classList.toggle('show', this.unlockedT > 0.4);
      if (['playing', 'down', 'ending'].includes(this.state) && canRun && (!this.testMode || this.autoRun)) this.updateGame(dt);
      else if (this.state === 'done') { Planes.update(dt); FX.update(dt); } // بعد انتهاء اللعبة يكمل آخر حطام اختفاءه ويسكت صوت ناره
      if (this.state !== 'paused' && this.state !== 'wait' || !this.drawn) { this.render(); this.drawn = true; }
    } catch (e) { console.error(e); }
    Input.endFrame();
  },
  updateGame(dt) {
    if (this.state === 'playing') this.elapsed += dt;
    const real = dt; if (this.slowT > 0) { this.slowT -= dt; dt *= this.slowK; }
    Player.update(dt, Weapons.speed); Player.applyCamera(this.camera, dt);
    const fov = this.baseFov * (1 - 0.45 * Weapons.adsT);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    Weapons.update(dt); Planes.update(dt, real); Projectiles.update(dt); FX.update(dt); HUD.update(real); Post.update(real); World.update(dt); SFX.listener(this.camera);
    if (this.state === 'down') { this.endT -= dt; if (this.endT <= 0) this.revive(); }
    else if (this.state === 'ending') { this.endT -= dt; if (this.endT <= 0) this.finish(); }
  },
  render() {
    const r = this.renderer;
    Post.render(() => { r.render(this.scene, this.camera); if (Weapons.vmScene) { r.clearDepth(); r.render(Weapons.vmScene, Weapons.vmCam); } });
  },
  bindUI() {
    const click = (sel, fn) => $$(sel).forEach((e) => e.addEventListener('click', (ev) => { SFX.init(); SFX.resume(); fn(ev, e); }));
    click('#startBtn', () => this.start()); click('#againBtn', () => { this.setQuestions(Questions.source()); this.start(); }); Editor.init();
    click('#resumeBtn', () => this.resume()); click('#homeBtn', () => this.home()); click('#restartBtn', () => this.start());
    const mark = () => $$('.lv').forEach((e) => e.classList.toggle('on', e.dataset.l === this.level)); mark();
    click('.lv', (ev, e) => { this.level = e.dataset.l; store.set('lvl', this.level); mark(); SFX.uiSelect(); });
    $$('.mp').forEach((e) => e.classList.toggle('on', e.dataset.m === World.key)); click('.mp', (ev, e) => { SFX.uiSelect(); pickMap(e.dataset.m); });
    click('#pSndBtn', (ev, e) => { SFX.setEnabled(!SFX.enabled); this.soundLabel(); });
    $('#sens').addEventListener('input', (e) => { Input.sens = parseFloat(e.target.value); store.set('sens', Input.sens); $('#sensVal').textContent = Input.sens.toFixed(2); });
  },
};
window.addEventListener('DOMContentLoaded', () => {
  Game.init().catch((e) => { console.error(e); post({ t: 'fail' }); $('#loading').innerHTML = '<div class="lerr">' + escapeHtml(e.message || e) + '</div>'; });
});

})();