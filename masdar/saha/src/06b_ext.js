// ===================== إضافات للأصوات والمؤثرات خاصة بالجنود =====================
// صوت طلقة جندي بعيد: نفس تسجيل صاحب اللعبة مع تموضع مكاني وذيل قصير
SFX.botShot = function (kind, pos, dist) {
  if (!this.ctx) return;
  const nm = 'u_s_' + kind;
  if (!this.has(nm)) { this.planeGun(pos); return; }
  const p = this.panner(pos, 9, 1.0);
  const src = this.play(nm, { dest: p, gain: 0.85, rate: rand(0.96, 1.04), rev: dist > 12 ? 0.18 : 0.08 });
  if (src) { const t = this.ctx.currentTime; src._g.gain.setValueAtTime(0.85, t + 0.45); src._g.gain.linearRampToValueAtTime(0.0001, t + 0.95); src.stop(t + 1.0); }
};
SFX.botStep = function (pos, dist) {
  if (!this.ctx || !this.has('u_steps')) return;
  this.stepJ = ((this.stepJ || 0) + 1 + Math.floor(Math.random() * 3)) % this.STEPS.length;
  this.play('u_steps', { off: this.STEPS[this.stepJ], dur: 0.3, gain: 0.8, dest: this.panner(pos, 4, 1.4) });
};
SFX.hitFlesh = function () { this.nz({ dur: 0.07, type: 'lowpass', f: 900, q: 0.8, g: 0.22 }); this.tone({ dur: 0.05, f: 2600, g: 0.035, type: 'triangle' }); };
SFX.headshot = function () { this.tone({ dur: 0.09, f: 2100, f2: 1500, g: 0.13, type: 'triangle' }); this.nz({ dur: 0.05, type: 'bandpass', f: 3600, q: 3, g: 0.2 }); };
SFX.killSnd = function () { this.tone({ dur: 0.1, f: 880, g: 0.1, type: 'triangle' }); this.tone({ at: 0.08, dur: 0.18, f: 1320, g: 0.1, type: 'triangle' }); };
FX.botMuzzle = function (p) {
  this.add.spawn({ x: p.x, y: p.y, z: p.z, size: 0.5, size1: 0.18, life: 0.06, r: 1, g: 0.85, b: 0.55, a: 1, cell: 1 });
  this.add.spawn({ x: p.x, y: p.y, z: p.z, size: 0.22, size1: 0.6, life: 0.09, r: 1, g: 0.6, b: 0.25, a: 0.6, cell: 2 });
};
// غبار خفيف عند إصابة جندي (بلا دماء)
FX.hitPuff = function (p, d) {
  for (let i = 0; i < 5; i++) this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: -d.x * rand(0.5, 2) + rand(-0.8, 0.8), vy: rand(0.2, 1.4), vz: -d.z * rand(0.5, 2) + rand(-0.8, 0.8), size: rand(0.08, 0.16), size1: rand(0.3, 0.5), life: rand(0.3, 0.55), r: 0.82, g: 0.8, b: 0.74, a: 0.7, drag: 3, cell: 0 });
  for (let i = 0; i < 4; i++) this.add.spawn({ x: p.x, y: p.y, z: p.z, vx: -d.x * rand(1, 4) + rand(-2, 2), vy: rand(0, 2.5), vz: -d.z * rand(1, 4) + rand(-2, 2), size: rand(0.03, 0.06), life: rand(0.12, 0.25), r: 1, g: 0.9, b: 0.7, a: 1, grav: 8, cell: 1 });
};
