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
