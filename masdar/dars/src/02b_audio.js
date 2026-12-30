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
