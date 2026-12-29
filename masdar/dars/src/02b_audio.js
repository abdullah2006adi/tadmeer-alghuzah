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
  // الانفجار: جزء مجسّم من موضعه، وجزء عميق يملأ المكان، والصدى بعدهما. تخفت بقية الأصوات لحظة ثم تعود
  // للانفجار مسار مستقل فوق بقية الأصوات، وعند وقوعه ينخفض كل ما عداه لحظةً ثم يعود
  SFXV: 0.62,
  boomPan(p, ref, roll) { const n = this.panner(p, ref, roll); n.disconnect(); n.connect(this.boomBus); return n; },
  hush(at, k, back) { const t = this.ctx.currentTime + at, g = this.sfxBus.gain; g.cancelScheduledValues(this.ctx.currentTime); g.setValueAtTime(this.SFXV, t); g.linearRampToValueAtTime(this.SFXV * k, t + 0.03); g.linearRampToValueAtTime(this.SFXV, t + back); },
  boomLayer(nm, p, g, near) {
    if (!this.ctx || !this.boomBus) return; const d = p.distanceTo(Game.camera.position), at = Math.min(0.09, d / 340); this.play(nm, { at, gain: 1.5 * g, rate: rand(0.94, 1.05), dest: this.boomPan(p, near, 0.6), rev: 0.6 }); this.play(nm, { at, gain: 0.8 * g, rate: rand(0.9, 0.98), dest: this.boomBus }); this.hush(at, 0.3, 1.6);
    const t = this.ctx.currentTime; if (this.duckG) { this.duckG.gain.cancelScheduledValues(t); this.duckG.gain.setValueAtTime(0.35, t + at + 0.05); this.duckG.gain.linearRampToValueAtTime(1, t + at + 1.5); }
  },
  airBoom(p, s = 1) { this.boomLayer('x_air', p, Math.min(1.25, s), 20); if (s > 1.1 && this.has('u_boom')) this.play('u_boom', { gain: 1.3, dest: this.boomPan(p, 24, 0.55) }); },
  crash(p) { this.boomLayer('x_ground', p, 1.2, 26); },
  pop(p) { if (this.ctx) this.play('x_air', { gain: 0.5, rate: rand(1.35, 1.7), dest: this.panner(p, 14, 0.8), dur: 0.9 }); },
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
  duckInit() { if (this.duckG || !this.ctx) return; this.boomBus = this.ctx.createGain();
    // تشبّع خفيف يملأ الانفجار فيُسمع هديره حتى من سماعة هاتف لا تُخرج الأصوات العميقة
    const sh = this.ctx.createWaveShaper(), c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.6; c[i] = Math.tanh(x * 1.25); } sh.curve = c; sh.oversample = '2x'; const pre = this.ctx.createGain(); pre.gain.value = 1 / 1.6; this.boomBus.connect(pre); pre.connect(sh); const post_ = this.ctx.createGain(); post_.gain.value = 1.25; sh.connect(post_); post_.connect(this.master);
    this.sfxBus.gain.value = this.SFXV; this.duckG = this.ctx.createGain(); this.amb && (this.amb.disconnect(), this.amb.connect(this.duckG)); this.duckG.connect(this.master); },
  under() { this.nz({ dur: 0.5, type: 'lowpass', f: 300, g: 0.2 }); },
});
