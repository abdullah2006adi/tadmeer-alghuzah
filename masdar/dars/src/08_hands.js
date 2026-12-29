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
