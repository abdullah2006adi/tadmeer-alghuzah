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
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5;
    comp.attack.value = 0.003; comp.release.value = 0.2;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled ? 0.85 : 0;
    this.master.connect(comp); comp.connect(ctx.destination);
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
