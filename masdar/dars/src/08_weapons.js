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
