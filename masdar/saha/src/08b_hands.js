// ===================== يدا اللاعب: قبضات مضبوطة على كل سلاح (أصابع تلتف حول المقبض والواقي والمخزن) =====================
// كل «قبضة» = شكل اليد (مواضع الرؤوس) + موضع الرسغ بالنسبة للسلاح. الانتقال بين قبضتين يمزج الشكل والموضع معاً.
const Hands = {
  mat: null, tint: { arm: [0.86, 0.68, 0.58], hand: [0.86, 0.68, 0.58] }, sleeve: 0, list: [], sides: null, grasps: null,
  init() {
    if (this.grasps || !ASSETS.handsBin || !ASSETS.handsMeta) return;
    const buf = b64ToBuffer(ASSETS.handsBin), M = ASSETS.handsMeta;
    this.sides = {}; this.grasps = {};
    for (const s in M.sides) {
      const d = M.sides[s], n = d.nv;
      const uv16 = new Uint16Array(buf, d.uv, n * 2), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) uv[i] = uv16[i] / 65535;
      const h8 = new Uint8Array(buf, d.hand, n), hand = new Float32Array(n); for (let i = 0; i < n; i++) hand[i] = h8[i] / 255;
      const sleeve = new Float32Array(n); for (let i = 0; i < n; i++) sleeve[i] = 1 - smooth(clamp((hand[i] - 0.2) / 0.07, 0, 1));
      this.sides[s] = { nv: n, index: new THREE.BufferAttribute(new Uint16Array(buf, d.idx, d.ni), 1), uv: new THREE.BufferAttribute(uv, 2), hand, sleeve };
    }
    for (const k in M.grasps) {
      const g = M.grasps[k], n = this.sides[g.side].nv;
      const p16 = new Int16Array(buf, g.pos, n * 3), n8 = new Int8Array(buf, g.nrm, n * 3);
      const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
      for (let i = 0; i < n * 3; i++) { pos[i] = p16[i] * M.scale; nrm[i] = n8[i] / 127; }
      this.grasps[k] = { name: k, side: g.side, part: g.part, pos, nrm, p: new THREE.Vector3().fromArray(g.p), q: new THREE.Quaternion().fromArray(g.q), elbow: g.elbow };
    }
  },
  material() {
    if (this.mat) return this.mat;
    const src = Assets.hands && Assets.hands.R_rifle ? Assets.hands.R_rifle.material : null;
    this.mat = new THREE.MeshStandardMaterial({ map: src ? src.map : null, normalMap: src ? src.normalMap || null : null, roughness: 0.62, metalness: 0, vertexColors: true });
    if (this.mat.normalMap) this.mat.normalScale.set(0.7, 0.7);
    return this.mat;
  },
  // يد جديدة (R أو L): شبكة بمواضع قابلة للتحديث داخل مجموعة تمثل الرسغ
  make(side) {
    const S = this.sides[side], g = new THREE.BufferGeometry();
    g.setIndex(S.index); g.setAttribute('uv', S.uv);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(S.nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(S.nv * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(S.nv * 3), 3));
    const mesh = new THREE.Mesh(g, this.material()); mesh.frustumCulled = false;
    const wrap = new THREE.Group(); wrap.add(mesh);
    const h = { side, wrap, mesh, a: null, b: null, u: -1 };
    this.list.push(h); this.paint(h);
    return h;
  },
  paint(h) {
    const c = h.mesh.geometry.attributes.color, S = this.sides[h.side], hv = S.hand, a = this.tint.arm, b = this.tint.hand, sl = this.sleeve > 0;
    for (let i = 0; i < c.count; i++) {
      // مع الكم: حد واضح عند طرف الكم مع ظل خفيف تحته. بلا كم: تدرّج ناعم
      const k = sl ? 1 - S.sleeve[i] : smooth(clamp((hv[i] - 0.25) / 0.5, 0, 1));
      const sh = sl ? 1 - 0.28 * Math.exp(-Math.pow((hv[i] - 0.3) / 0.05, 2)) : 1;
      c.setXYZ(i, (a[0] + (b[0] - a[0]) * k) * sh, (a[1] + (b[1] - a[1]) * k) * sh, (a[2] + (b[2] - a[2]) * k) * sh);
    }
    c.needsUpdate = true;
  },
  // لون اليد والساعد من ألوان الشخصية المختارة (قفاز، كمّ، بشرة)
  setCharacter(key) {
    const cm = (ASSETS.charMeta || {})[key];
    const lin = (v) => v.map((x) => Math.pow(x, 2.2) / 0.6);
    if (cm) this.tint = { arm: lin(cm.forearm), hand: lin(cm.hand) }; else this.tint = { arm: [0.86, 0.68, 0.58], hand: [0.86, 0.68, 0.58] };
    // شخصية بكمّ طويل إذا اختلف لون الساعد عن لون اليد اختلافاً واضحاً
    const d = cm ? Math.hypot(cm.forearm[0] - cm.hand[0], cm.forearm[1] - cm.hand[1], cm.forearm[2] - cm.hand[2]) : 0;
    this.sleeve = d > 0.1 ? 0.0055 : 0;
    this.list = this.list.filter((h) => h.wrap.parent);
    for (const h of this.list) { this.paint(h); const A = h.a, B = h.b, u = h.u; h.a = null; if (A) this.shape(h, A, B, u); }
  },
  // شكل اليد: مزج بين قبضتين
  shape(h, A, B, u) {
    if (!B || u <= 0.0005) { B = A; u = 0; } else if (u >= 0.9995) { A = B; u = 0; }
    if (h.a === A && h.b === B && Math.abs(h.u - u) < 0.002) return;
    h.a = A; h.b = B; h.u = u;
    const P = h.mesh.geometry.attributes.position, N = h.mesh.geometry.attributes.normal, p = P.array, n = N.array;
    if (u === 0) { p.set(A.pos); n.set(A.nrm); }
    else { const pa = A.pos, pb = B.pos, na = A.nrm, nb = B.nrm, v = 1 - u; for (let i = 0; i < p.length; i++) { p[i] = pa[i] * v + pb[i] * u; n[i] = na[i] * v + nb[i] * u; } }
    // الكُمّ: ننفخ الساعد قليلاً فيظهر حدّ الكم عند الرسغ
    if (this.sleeve > 0) { const sw = this.sides[h.side].sleeve, t = this.sleeve; for (let i = 0, j = 0; i < sw.length; i++, j += 3) { const k = sw[i] * t; if (k > 0) { p[j] += n[j] * k; p[j + 1] += n[j + 1] * k; p[j + 2] += n[j + 2] * k; } } }
    P.needsUpdate = true; N.needsUpdate = true;
  },
  // موضع الرسغ لقبضة ما، مع متابعة الجزء المتحرك (المخزن) إن كانت القبضة عليه
  target(g, G, outP, outQ) {
    outP.copy(G.p); outQ.copy(G.q);
    const part = G.part !== 'body' ? g.inst.parts[G.part] : null;
    if (part) { // القبضة محسوبة والجزء في مكانه الأصلي: نطبّق عليها حركة الجزء الحالية
      const home = G.part === 'mag' && g.magHome ? g.magHome : _hz;
      outP.sub(home).applyQuaternion(part.quaternion).add(part.position); outQ.premultiply(part.quaternion);
    }
  },
  attach(g, w, cfg) {
    if (!this.grasps) return;
    const H = cfg.hands || {};
    const build = (side, def) => {
      if (!def) return null;
      if (typeof def === 'string') def = { 0: def };
      const modes = {}; let any = false;
      for (const k in def) if (this.grasps[def[k]]) { modes[k] = this.grasps[def[k]]; any = true; }
      if (!any) return null;
      const h = this.make(side); h.modes = modes; g.inst.root.add(h.wrap); return h;
    };
    g.rh = build('R', H.r); if (g.rh) { g.rh.idle = 0; g.rh.sign = 1; }
    g.lh = build('L', H.l); if (g.lh) { g.lh.idle = H.lIdle || 0; g.lh.sign = -1; }
    if (g.rh) this.place(g, g.rh, null, m_dummy, 'idle', 0);
    if (g.lh) this.place(g, g.lh, null, m_dummy, 'idle', 0);
  },
  // وضع اليد لرقم «الحالة»: 0 موضعها الأساسي، 1 مع المخزن، 2 ذراع التعمير، 3 زر تحرير الأقسام، 4 بعيدة تحت الشاشة
  modeTarget(g, h, id, cfg, t, outP, outQ) {
    const M = h.modes, R = cfg.reload;
    let G = M[id];
    if (id === 4 || !G) { // خارج الشاشة: شكل قبضة المخزن (أو الأساسية) منخفضاً إلى جهة اليد
      G = M[1] || M[0] || M[Object.keys(M)[0]]; this.target(g, G, outP, outQ); outP.x += h.sign * 0.1; outP.y -= 0.34; outP.z += 0.06; return G;
    }
    this.target(g, G, outP, outQ);
    if (id === 2 && R && R.bolt) outP.z += kf(R.bolt, t) * (cfg.boltTravel || 0.05);
    return G;
  },
  place(g, h, keys, cfg, st, t) {
    let a = h.idle, b = h.idle, u = 0;
    if (st === 'reload' && keys) {
      a = b = keys[0][1];
      for (let k = 1; k < keys.length; k++) { if (t <= keys[k][0]) { a = keys[k - 1][1]; b = keys[k][1]; u = smooth(clamp((t - keys[k - 1][0]) / Math.max(1e-6, keys[k][0] - keys[k - 1][0]), 0, 1)); break; } a = b = keys[k][1]; u = 0; }
    }
    if (a === b) u = 0;
    const GA = this.modeTarget(g, h, a, cfg, t, _hp1, _hq1);
    if (u > 0) {
      const GB = this.modeTarget(g, h, b, cfg, t, _hp2, _hq2);
      h.wrap.position.lerpVectors(_hp1, _hp2, u); h.wrap.quaternion.slerpQuaternions(_hq1, _hq2, u);
      // قوس جانبي أثناء الانتقال حتى لا تخترق اليد السلاح
      const arc = Math.sin(u * Math.PI); h.wrap.position.x += h.sign * arc * 0.045; h.wrap.position.y -= arc * 0.015;
      this.shape(h, GA, GB, u);
    } else { h.wrap.position.copy(_hp1); h.wrap.quaternion.copy(_hq1); this.shape(h, GA, null, 0); }
    h.wrap.visible = !(a === 4 && b === 4);
  },
  update(g, m, st, t, dt) {
    const R = m.cfg.reload;
    if (g.rh) this.place(g, g.rh, R && R.rh ? R.rh.mode : null, m.cfg, st, t);
    if (g.lh) this.place(g, g.lh, R && R.lh ? R.lh.mode : null, m.cfg, st, t);
  },
};
const m_dummy = {};
const _hp1 = new THREE.Vector3(), _hp2 = new THREE.Vector3(), _hq1 = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _hz = new THREE.Vector3();
