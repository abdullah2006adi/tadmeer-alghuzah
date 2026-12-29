// ===================== قذائف الطائرات =====================
const Projectiles = {
  list: [],
  init(scene) {
    this.scene = scene;
    const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, 0.5);
    this.tracerGeo = tg;
    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.tracerCore = new THREE.MeshBasicMaterial({ color: 0xfff2c8, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    // صاروخ
    const rocket = new THREE.Group();
    const bodyM = new THREE.MeshLambertMaterial({ color: 0xd8d6d0 });
    const tipM = new THREE.MeshLambertMaterial({ color: 0xb83a24 });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 10), bodyM); b.rotation.x = Math.PI / 2; rocket.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 10), tipM); tip.rotation.x = Math.PI / 2; tip.position.z = 0.8; rocket.add(tip);
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.24), bodyM); f.position.z = -0.55; f.rotation.z = (i * Math.PI) / 2; f.position.x = Math.sin((i * Math.PI) / 2) * 0.12; f.position.y = Math.cos((i * Math.PI) / 2) * 0.12; rocket.add(f); }
    this.rocketProto = rocket;
  },
  clear() { for (const p of this.list) this.scene.remove(p.mesh); this.list = []; },
  fireAtPlayer(from, speed, dmg, spread, lead, kind) {
    const target = Player.aimPoint(new V3());
    const dist = from.distanceTo(target);
    const tof = dist / speed;
    target.x += Player.vel.x * tof * lead;
    target.z += Player.vel.z * tof * lead;
    // انحراف عشوائي على قرص عمودي على اتجاه الإطلاق
    const dir = target.clone().sub(from).normalize();
    const a = new V3(0, 1, 0).cross(dir).normalize();
    const b = dir.clone().cross(a).normalize();
    const r = Math.sqrt(Math.random()) * spread, ang = Math.random() * Math.PI * 2;
    target.addScaledVector(a, Math.cos(ang) * r).addScaledVector(b, Math.sin(ang) * r * 0.8);
    const vel = target.sub(from).normalize().multiplyScalar(speed);
    let mesh;
    if (kind === 'rocket') {
      mesh = this.rocketProto.clone();
    } else {
      mesh = new THREE.Group();
      const glow = new THREE.Mesh(this.tracerGeo, this.tracerMat); glow.scale.set(0.12, 0.12, 2.6); mesh.add(glow);
      const core = new THREE.Mesh(this.tracerGeo, this.tracerCore); core.scale.set(0.045, 0.045, 2.2); mesh.add(core);
      mesh.children.forEach((c) => { c.renderOrder = 7; c.frustumCulled = false; });
    }
    mesh.position.copy(from);
    mesh.lookAt(from.clone().sub(vel));
    this.scene.add(mesh);
    this.list.push({ kind, pos: from.clone(), vel, dmg, life: 0, mesh, whiz: false, trail: 0 });
  },
  update(dt) {
    const head = new V3(), feet = new V3();
    const r = CFG.playerRadius + 0.1;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life += dt;
      const prev = p.pos.clone();
      if (p.kind === 'rocket') p.vel.multiplyScalar(1 + dt * 0.35);
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.lookAt(p.pos.clone().sub(p.vel));
      if (p.kind === 'rocket') {
        p.mesh.lookAt(p.pos.clone().add(p.vel));
        p.trail -= dt;
        if (p.trail <= 0) {
          p.trail = 0.02;
          const back = p.vel.clone().normalize().multiplyScalar(-0.8).add(p.pos);
          FX.add.spawn({ x: back.x, y: back.y, z: back.z, size: rand(0.6, 0.9), size1: 0.2, life: 0.18, r: 1, g: 0.75, b: 0.35, a: 1, cell: 2 });
          FX.alpha.spawn({ x: back.x, y: back.y, z: back.z, vx: rand(-0.3, 0.3), vy: rand(0, 0.5), vz: rand(-0.3, 0.3), size: 0.5, size1: 1.8, life: rand(1.0, 1.6), r: 0.75, g: 0.73, b: 0.7, a: 0.5, cell: 0, drag: 1 });
        }
      }
      // إصابة اللاعب
      if (Player.alive && Game.state === 'playing') {
        feet.set(Player.pos.x, Player.pos.y + 0.15, Player.pos.z);
        head.set(Player.pos.x, Player.pos.y + Player.hull() - 0.05, Player.pos.z);
        const res = segSegDist2(prev, p.pos, feet, head);
        if (res.d2 < r * r) {
          const hp = prev.clone().lerp(p.pos, res.s);
          if (p.kind === 'rocket') this.explode(p, hp, true);
          else { Player.damage(p.dmg, prev); FX.sparks(hp, 4, [1, 0.4, 0.3], 2); }
          this.remove(i); continue;
        }
        // صوت مرور الرصاصة
        if (!p.whiz && res.d2 < 6.5 && p.kind === 'bullet') { p.whiz = true; SFX.whiz(p.pos); }
      }
      // اصطدام بالبيئة
      const seg = p.pos.clone().sub(prev);
      const len = seg.length();
      const wh = worldRaycast(prev, seg.divideScalar(len || 1), len);
      if (wh) {
        const hp = prev.clone().addScaledVector(seg, wh.t);
        const n = new V3(wh.nx, wh.ny, wh.nz);
        if (p.kind === 'rocket') this.explode(p, hp.addScaledVector(n, 0.2), false);
        else {
          FX.impact(hp, n, wh.ground ? 'ground' : 'wall');
          if (Math.random() < 0.6) FX.decal(hp, n);
          if (hp.distanceTo(Game.camera.position) < 14) SFX.impact();
        }
        this.remove(i); continue;
      }
      if (p.life > 5 || p.pos.y < -2) { this.remove(i); continue; }
    }
  },
  explode(p, at, direct) {
    FX.explosion(at, 0.7);
    SFX.explosion(at, 0.8);
    const target = Player.aimPoint(new V3());
    const d = at.distanceTo(target);
    const R = 3.4;
    if (direct) Player.damage(p.dmg, at);
    else if (d < R && Player.alive) {
      const dir = target.clone().sub(at);
      const len = dir.length();
      const block = worldRaycast(at, dir.divideScalar(len || 1), len);
      if (!block) Player.damage(Math.round(p.dmg * (1 - d / R) + 2), at);
    }
    if (d < 10) Player.shake = Math.min(1, Player.shake + (1 - d / 10) * 0.8);
  },
  remove(i) { this.scene.remove(this.list[i].mesh); this.list.splice(i, 1); },
};
