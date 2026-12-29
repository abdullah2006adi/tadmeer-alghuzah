// ===================== الأسلحة: المجسم في يد اللاعب، الإطلاق، الارتداد، الدقة، التعبئة، القنبلة =====================
// مولّد أرقام ثابت (نمط ارتداد ثابت لكل سلاح يمكن تعلّمه والتحكم به)
function kf(keys, t) {
  if (!keys) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i]; const u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * smooth(u); }
  }
  return keys[keys.length - 1][1];
}

// مواضع السلاح أمام الكاميرا (متر، -Z للأمام) وحركات التعبئة المتزامنة مع أصوات صاحب اللعبة
const VM = {
  ak: {
    hip: { p: [0.085, -0.125, -0.33], r: [0.03, 0.07, -0.02] }, ads: { p: [0, -0.0835, -0.27], r: [0, 0, 0] },
    kickZ: 0.028, kickRot: 0.03, eject: [0.03, 0.045, -0.02], flash: 0.16,
    hands: { r: { 0: 'R_ak', 2: 'R_ak_bolt' }, l: { 0: 'L_ak_guard', 1: 'L_ak_mag' } }, boltTravel: 0.07,
    reload: { dur: 1.72,
      gun: { x: [[0, 0], [0.14, -0.03], [1.48, -0.03], [1.72, 0]], y: [[0, 0], [0.14, 0.02], [0.7, 0.015], [0.76, 0.03], [0.86, 0.015], [1.3, 0.02], [1.37, 0.012], [1.45, 0.022], [1.72, 0]], z: [[0, 0], [0.14, 0.03], [1.27, 0.03], [1.36, 0.048], [1.44, 0.022], [1.5, 0.03], [1.72, 0]],
        rx: [[0, 0], [0.14, 0.2], [0.7, 0.17], [0.76, 0.23], [0.88, 0.18], [1.48, 0.16], [1.72, 0]], ry: [[0, 0], [0.14, 0.22], [1.48, 0.22], [1.72, 0]], rz: [[0, 0], [0.14, 0.42], [0.9, 0.42], [1.1, 0.22], [1.5, 0.22], [1.72, 0]] },
      mag: { y: [[0.05, 0], [0.16, -0.035], [0.34, -0.3], [0.5, -0.3], [0.68, -0.035], [0.75, 0]], z: [[0.05, 0], [0.16, -0.03], [0.34, -0.06], [0.5, -0.06], [0.68, -0.03], [0.75, 0]], rx: [[0.03, 0], [0.16, -0.38], [0.34, -0.5], [0.5, -0.5], [0.68, -0.38], [0.76, 0]] },
      lh: { mode: [[0, 0], [0.1, 1], [0.84, 1], [1.0, 0]] },                         // اليسرى: 0 = على الواقي، 1 = مع المخزن
      rh: { mode: [[0, 0], [0.96, 0], [1.2, 2], [1.47, 2], [1.7, 0]] },             // اليمنى: 2 = تسحب ذراع التعمير ثم تعود للمقبض
      bolt: [[1.27, 0], [1.37, 1], [1.43, 1], [1.46, 0]],
    },
  },
  m4: {
    hip: { p: [0.085, -0.135, -0.31], r: [0.03, 0.07, -0.02] }, ads: { p: [0, -0.1265, -0.25], r: [0, 0, 0] },
    kickZ: 0.022, kickRot: 0.024, eject: [0.03, 0.06, -0.03], flash: 0.14,
    hands: { r: 'R_m4', l: { 0: 'L_m4_guard', 1: 'L_m4_mag', 3: 'L_m4_release' } },
    reload: { dur: 1.83,
      gun: { x: [[0, 0], [0.12, -0.025], [1.62, -0.025], [1.83, 0]], y: [[0, 0], [0.12, 0.02], [0.72, 0.015], [0.78, 0.028], [0.9, 0.018], [0.96, 0.03], [1.06, 0.018], [1.83, 0]], z: [[0, 0], [0.12, 0.03], [1.57, 0.03], [1.62, 0.018], [1.7, 0.03], [1.83, 0]],
        rx: [[0, 0], [0.12, 0.2], [0.72, 0.17], [0.78, 0.22], [0.96, 0.2], [1.6, 0.14], [1.83, 0]], ry: [[0, 0], [0.12, 0.2], [1.6, 0.2], [1.83, 0]], rz: [[0, 0], [0.12, 0.4], [1.2, 0.4], [1.45, 0.52], [1.62, 0.52], [1.83, 0]] },
      mag: { y: [[0.03, 0], [0.3, -0.32], [0.5, -0.32], [0.75, 0]], z: [[0.03, 0], [0.3, 0.02], [0.5, 0.02], [0.75, 0]], rx: [[0.03, 0], [0.3, 0.12], [0.5, 0.12], [0.75, 0]] },
      lh: { mode: [[0, 0], [0.08, 1], [1.02, 1], [1.2, 3], [1.62, 3], [1.82, 0]] },      // 3 = زر تحرير الأقسام على الجانب الأيسر
      bolt: [[0, 0], [1.56, 0], [1.6, 0]],
    },
  },
  deagle: {
    hip: { p: [0.082, -0.105, -0.36], r: [0.01, 0.04, -0.02] }, ads: { p: [0, -0.0745, -0.36], r: [0, 0, 0] },
    kickZ: 0.03, kickRot: 0.2, eject: [0.02, 0.065, 0.0], flash: 0.13, slide: 0.045,
    hands: { r: 'R_deagle', l: { 1: 'L_deagle_mag' }, lIdle: 4 },
    reload: { dur: 1.49,   // المسدس يرتفع وفوهته للأعلى، واليد اليسرى تدفع المخزن الجديد من الأسفل
      gun: { x: [[0, 0], [0.14, -0.05], [1.25, -0.05], [1.49, 0]], y: [[0, 0], [0.14, 0.07], [1.04, 0.07], [1.1, 0.085], [1.2, 0.07], [1.29, 0.078], [1.49, 0]], z: [[0, 0], [0.14, 0.03], [1.28, 0.03], [1.31, 0.01], [1.49, 0]],
        rx: [[0, 0], [0.14, 0.72], [1.04, 0.72], [1.1, 0.8], [1.2, 0.7], [1.31, 0.4], [1.49, 0]], ry: [[0, 0], [0.14, 0.12], [1.25, 0.12], [1.49, 0]], rz: [[0, 0], [0.14, -0.22], [1.25, -0.22], [1.49, 0]] },
      mag: { y: [[0.02, 0], [0.3, -0.3], [0.72, -0.3], [1.06, 0]], z: [[0.02, 0], [0.3, 0.05], [0.72, 0.05], [1.06, 0]], rx: [[0, 0]] },
      lh: { mode: [[0, 4], [0.5, 4], [0.72, 1], [1.14, 1], [1.36, 4]] },                 // 4 = خارج الشاشة، 1 = تدفع المخزن الجديد
      slideRelease: 1.29,
    },
  },
  kimber: {
    hip: { p: [0, -0.1, -0.36], r: [0.0, 0.0, 0.0] }, ads: { p: [0, -0.063, -0.36], r: [0, 0, 0] },
    kickZ: 0.024, kickRot: 0.15, eject: [0.015, 0.07, -0.03], flash: 0.1, slide: 0.04, dualX: 0.105,
    hands: { r: 'R_kimber' },
    reload: { dur: 3.55,
      gun: { y: [[0, 0], [0.25, 0.03], [0.55, -0.02], [0.85, -0.3], [1.0, -0.3], [1.22, -0.01], [1.3, 0.012], [1.47, 0.0], [2.4, 0.01], [2.45, 0.022], [2.6, 0.01], [3.16, 0.012], [3.2, 0.03], [3.41, 0.012], [3.45, 0.03], [3.55, 0]], rx: [[0, 0], [0.25, 0.45], [0.8, 0.5], [1.22, 0.35], [3.1, 0.3], [3.55, 0]], rz: [[0, 0], [0.25, 0.25], [3.1, 0.25], [3.55, 0]] },
      mag: { y: [[0.04, 0], [0.4, -0.35], [1.0, -0.35], [1.23, 0]], rx: [[0, 0]] }, magDelayL: 0.1, slideRelease: 3.16, slideReleaseL: 3.41,
    },
  },
  grenade: { hip: { p: [0.105, -0.115, -0.33], r: [0, 0, 0] }, ads: { p: [0.105, -0.115, -0.33], r: [0, 0, 0] }, hands: { r: 'R_grenade' } },
};

const _vx = new THREE.Vector3(1, 0, 0);
const Weapons = {
  models: {}, order: [], cur: null, ammo: {}, reserve: {}, hasGrenade: true,
  state: 'idle', stateT: 0, stateDur: 0, nextFire: 0, time: 0, firing: false, fireSpread: 0, adsT: 0, ads: false,
  swayX: 0, swayY: 0, bobPhase: 0, kick: 0, airY: 0, dualSide: 0, sideKick: [0, 0],
  shells: [], thrown: false, lastWheel: 0, grenades: [], shotsFired: 0, shotsHit: 0, emptyT: 0,
  init(renderer) {
    this.vmScene = new THREE.Scene();
    this.vmCam = new THREE.PerspectiveCamera(CFG.vmFov, 1, 0.01, 10);
    this.vmHemi = new THREE.HemisphereLight(0xf3efe7, 0x8c7656, 1.15);
    this.vmSun = new THREE.DirectionalLight(0xfff0d8, 2.6);
    this.vmScene.add(this.vmHemi, this.vmSun, this.vmSun.target);
    // خريطة بيئة لانعكاسات المعدن (سماء الساحة + أرض رملية)
    const envScene = new THREE.Scene();
    const sky = WORLD.sky.clone(); sky.scale.setScalar(0.1); envScene.add(sky);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0xa48d68 }));
    g.rotation.x = -Math.PI / 2; g.position.y = -2; envScene.add(g);
    const pm = new THREE.PMREMGenerator(renderer);
    this.envMap = pm.fromScene(envScene, 0.04).texture;
    this.vmScene.environment = this.envMap; this.vmScene.environmentIntensity = 0.75;
    Assets.envMap = this.envMap;
    this.holder = new THREE.Group();
    this.vmScene.add(this.holder);
    // أغلفة الطلقات الفارغة
    const sg = new THREE.CylinderGeometry(0.0045, 0.0045, 0.022, 8); sg.rotateZ(Math.PI / 2);
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.3 });
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(sg, brass); m.visible = false; m.frustumCulled = false;
      this.vmScene.add(m); this.shells.push({ m, v: new V3(), w: new V3(), life: 0 });
    }
    // وميض الفوهة
    this.flashMat = new THREE.MeshBasicMaterial({ map: TEX.particles, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, color: 0xffd9a0 });
  },
  makeFlash(size) {
    const g = new THREE.PlaneGeometry(size, size);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5 + 0.5, uv.getY(i) * 0.5 + 0.5); // خلية الوميض في أطلس الجسيمات
    const grp = new THREE.Group();
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(g, this.flashMat); m.rotation.y = i * Math.PI / 2; m.renderOrder = 20; grp.add(m); }
    const front = new THREE.Mesh(g, this.flashMat); front.renderOrder = 20; grp.add(front); front.rotation.set(0, 0, 0);
    grp.children[0].rotation.set(0, Math.PI / 2, 0); grp.children[1].rotation.set(Math.PI / 2, 0, 0);
    grp.visible = false; grp.userData.t = 0;
    return grp;
  },
  buildVM(key) {
    const w = WEAPONS[key], cfg = VM[w.model];
    const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun);
    const m = { key, w, cfg, root, gun, guns: [], flashes: [] };
    const addGun = (side) => {
      const inst = Assets.weaponInstance(w.model);
      const pivot = new THREE.Group(); pivot.add(inst.root); gun.add(pivot);
      const flash = this.makeFlash(cfg.flash || 0.12);
      if (inst.meta.muzzle) flash.position.set(inst.meta.muzzle[0], inst.meta.muzzle[1], inst.meta.muzzle[2] - 0.03);
      inst.root.add(flash);
      const gdef = { inst, pivot, flash, side, slideT: 0, kick: 0, magHome: inst.parts.mag ? inst.parts.mag.position.clone() : null };
      // اليدان (إن وُجد مجسمهما)
      Hands.attach(gdef, w, cfg);
      m.guns.push(gdef); return gdef;
    };
    if (w.kind === 'dual') { addGun(1); addGun(-1); m.guns[0].pivot.position.x = cfg.dualX; m.guns[1].pivot.position.x = -cfg.dualX; m.guns[1].pivot.scale.x = -1; }
    else addGun(1);
    return m;
  },
  setup(loadout) {
    for (const k in this.models) this.holder.remove(this.models[k].root);
    for (const h of Hands.list) h.mesh.geometry.dispose();
    Hands.list = [];
    this.order = [loadout.primary, loadout.secondary, 'he'];
    this.models = {};
    for (const k of this.order) { const m = this.buildVM(k); m.root.visible = false; this.holder.add(m.root); this.models[k] = m; }
    this.ammo = { [loadout.primary]: WEAPONS[loadout.primary].mag, [loadout.secondary]: WEAPONS[loadout.secondary].mag, he: 1 };
    this.reserve = { [loadout.primary]: WEAPONS[loadout.primary].mag * (WEAPONS[loadout.primary].mags - 1), [loadout.secondary]: WEAPONS[loadout.secondary].mag * (WEAPONS[loadout.secondary].mags - 1) };
    this.hasGrenade = true; this.thrown = false;
    this.cur = null; this.state = 'idle'; this.fireSpread = 0; this.kick = 0; this.sideKick[0] = this.sideKick[1] = 0;
    this.shotsFired = 0; this.shotsHit = 0; this.emptyT = 0;
    for (const s of this.shells) { s.m.visible = false; s.life = 0; }
    this.clearGrenades();
    this.equip(loadout.primary, true);
  },
  noAmmoMsg() {
    const other = this.order.find((k) => k !== this.cur && k !== 'he' && (this.ammo[k] > 0 || this.reserve[k] > 0));
    return other ? 'انتهت أمشاط هذا السلاح — بدّل إلى ' + WEAPONS[other].name : (this.hasGrenade ? 'انتهت الذخيرة — بقيت القنبلة' : 'انتهت الذخيرة');
  },
  get speed() { return WEAPONS[this.cur] ? WEAPONS[this.cur].speed : 5; },
  equip(key, instant) {
    if (key === 'he' && !this.hasGrenade) return false;
    if (key === this.cur && !instant) return false;
    if (this.state === 'throw') return false;
    if (this.state === 'reload') SFX.cancelReload();
    SFX.stopGuns();
    if (this.cur && this.models[this.cur]) this.models[this.cur].root.visible = false;
    this.cur = key;
    const m = this.models[key];
    m.root.visible = true;
    for (const g of m.guns) { if (g.inst.parts.mag) { g.inst.parts.mag.position.copy(g.magHome); g.inst.parts.mag.rotation.set(0, 0, 0); g.inst.parts.mag.visible = true; } }
    this.state = 'draw'; this.stateT = 0; this.stateDur = instant ? 0.4 : WEAPONS[key].draw;
    Touch.ads = false;
    if (Touch.onWeapon) Touch.onWeapon(key);
    this.nextFire = Math.max(this.nextFire, this.time + 0.05);
    if (!instant) SFX.equipSnd(key);
    HUD.weapon();
    if (key === 'he') HUD.hint(`اضغط ${FIRE_WORD()} لرمي القنبلة — تصيب أقرب خصم أمامك تلقائياً`, 3);
    return true;
  },
  cycle(dir) {
    if (this.time - this.lastWheel < 0.12) return;
    this.lastWheel = this.time;
    const avail = this.order.filter((k) => k !== 'he' || this.hasGrenade);
    let i = avail.indexOf(this.cur);
    i = (i + dir + avail.length) % avail.length;
    this.equip(avail[i]);
  },
  startReload() {
    const w = WEAPONS[this.cur];
    if (!w || this.cur === 'he' || this.state === 'reload' || this.state === 'throw') return;
    if (this.ammo[this.cur] >= w.mag) return;
    if (!(this.reserve[this.cur] > 0)) { HUD.hint(this.noAmmoMsg(), 2.2); return; }
    this.state = 'reload'; this.stateT = 0; this.stateDur = w.reload; this.reloadEmpty = this.ammo[this.cur] === 0;
    Touch.ads = false;
    SFX.reloadSeq(this.cur, w.reload);
    HUD.hint('', 0);
  },
  // انتشار الرصاص الحالي بالدرجات: معادلة اللعبة الأولى كما هي
  spreadNow() {
    const w = WEAPONS[this.cur]; if (!w || this.cur === 'he') return 0;
    let spread = w.spreadBase + this.fireSpread;
    const sp = Player.speedH;
    spread += w.spreadMove * clamp((sp - 0.9) / Math.max(0.5, w.speed - 0.9), 0, 1);
    if (!Player.onGround) spread += w.spreadAir;
    if (Player.stance === 2) spread *= 0.55;
    else if (Player.crouching && Player.onGround) spread *= 0.72;
    spread *= 1 - 0.65 * this.adsT;
    return spread;
  },
  update(dt) {
    this.time += dt;
    if (Player.alive) {
      if (Input.hit('Digit1') || Input.hit('Numpad1')) this.equip(this.order[0]);
      if (Input.hit('Digit2') || Input.hit('Numpad2')) this.equip(this.order[1]);
      if (Input.hit('Digit4') || Input.hit('Numpad4')) { if (!this.hasGrenade) HUD.hint('استعملت قنبلتك الوحيدة', 1.6); else this.equip('he'); }
      if (Input.wheel) this.cycle(Input.wheel > 0 ? 1 : -1);
      if (Input.hit('KeyR')) this.startReload();
    }
    // التصويب بالمنظار (الزر الأيمن على الحاسوب، وزر المنظار على الجوال)
    const canAds = this.cur !== 'he' && this.state !== 'reload' && this.state !== 'throw' && this.state !== 'draw' && Player.alive && !Player.sprinting;
    this.ads = canAds && (Input.adsHeld || Touch.ads);
    this.adsT = damp(this.adsT, this.ads ? 1 : 0, 13, dt);
    if (this.adsT < 0.002) this.adsT = 0;
    this.stateT += dt;
    const w = WEAPONS[this.cur];
    if (this.state === 'draw' && this.stateT >= this.stateDur) this.state = 'idle';
    if (this.state === 'reload' && this.stateT >= this.stateDur) {
      const take = Math.min(w.mag - this.ammo[this.cur], this.reserve[this.cur] || 0);
      this.ammo[this.cur] += take; this.reserve[this.cur] -= take; this.state = 'idle'; HUD.ammo();
    }
    if (this.state === 'throw') this.updateThrow(dt);
    this.firing = false;
    if (Player.alive && Game.state === 'playing' && this.state === 'idle' && (Input.fireHeld || Input.firePressed)) this.tryFire();
    this.fireSpread = damp(this.fireSpread, 0, this.firing ? 0.5 : 6.5, dt);
    this.animate(dt);
    this.updateShells(dt);
    this.updateGrenades(dt);
    // نفاد كل الذخيرة والقنبلة = خسارة
    if (Game.state === 'playing' && this.state === 'idle' && !this.hasGrenade && !this.grenades.length && this.cur !== 'he'
      && this.order.every((k) => k === 'he' || (this.ammo[k] <= 0 && !(this.reserve[k] > 0)))) {
      this.emptyT = (this.emptyT || 0) + dt;
      if (this.emptyT > 1.2) { this.emptyT = 0; Game.onDeath('ammo'); }
    } else this.emptyT = 0;
  },
  tryFire() {
    const key = this.cur, w = WEAPONS[key];
    if (key === 'he') { if (Input.firePressed) this.startThrow(); return; }
    if (!w.auto && !Input.firePressed) return;
    if (this.time < this.nextFire) return;
    if (this.ammo[key] <= 0) { if (Input.firePressed || this.reserve[key] > 0) SFX.dry(w.kind); this.nextFire = this.time + 0.3; this.startReload(); return; }
    this.nextFire = this.time + w.interval;
    this.ammo[key]--;
    this.firing = true;
    this.shoot(w);
    HUD.ammo();
    if (this.ammo[key] === 0) HUD.hint(this.reserve[key] > 0 ? `اضغط ${RELOAD_WORD()} لتعبئة السلاح` : this.noAmmoMsg(), 2.2);
  },
  shoot(w) {
    const cam = Game.camera;
    const spread = this.spreadNow();
    const dir = cam.getWorldDirection(new V3());
    const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new V3().setFromMatrixColumn(cam.matrixWorld, 1);
    const r = Math.tan(Math.sqrt(Math.random()) * spread * DEG), a = Math.random() * Math.PI * 2;
    dir.addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize();
    const m = this.models[this.cur];
    const gi = w.kind === 'dual' ? this.dualSide : 0, g = m.guns[gi];
    const res = Game.shootRay(cam.position.clone(), dir, w.dmg);
    this.shotsFired++; if (res.hitBot) this.shotsHit++;
    // نقطة الفوهة في العالم (تقريبية) لخط الرصاصة والضوء
    const side = w.kind === 'dual' ? (gi === 0 ? 1 : -1) : 1;
    const muzzle = cam.position.clone().addScaledVector(right, (w.kind === 'dual' ? 0.17 : 0.11) * side).addScaledVector(up, -0.09).addScaledVector(cam.getWorldDirection(new V3()), 0.55);
    FX.muzzle(muzzle);
    if (res.point && Math.random() < 0.5) FX.tracer(muzzle, res.point, 0.014, 0.05);
    // الارتداد
    this.fireSpread = Math.min(w.maxFireSpread, this.fireSpread + w.spreadFire);
    const steady = (1 - 0.3 * this.adsT) * (Player.stance === 2 ? 0.7 : 1);
    Player.recoilP = Math.min(w.kickMax, Player.recoilP + w.kick * rand(0.75, 1.1) * steady);
    Player.recoilY += rand(-1, 1) * w.kickYaw * steady;
    SFX.shot(w.sound, w.interval);
    // حركة المجسم
    if (w.kind === 'dual') { this.sideKick[gi] = 1; this.dualSide = 1 - this.dualSide; }
    else this.kick = Math.min(1.6, this.kick + (w.kind === 'pistol' ? 1.6 : 1));
    g.flash.visible = true; g.flash.userData.t = 0.045; g.flash.rotation.z = rand(0, 6.28); g.flash.scale.setScalar(rand(0.8, 1.25));
    g.slideT = 1;
    this.ejectShell(g, side);
  },
  ejectShell(g, dirSign) {
    const e = g.inst.meta && this.models[this.cur].cfg.eject; if (!e) return;
    const s = this.shells.find((x) => !x.m.visible) || this.shells[0];
    g.inst.root.updateWorldMatrix(true, false);
    s.m.position.set(e[0], e[1], e[2]).applyMatrix4(g.inst.root.matrixWorld);
    s.v.set(rand(0.7, 1.2) * dirSign, rand(0.7, 1.1), rand(0.05, 0.3));
    s.w.set(rand(-20, 20), rand(-20, 20), rand(-20, 20));
    s.life = 0.55; s.m.visible = true;
  },
  updateShells(dt) {
    for (const s of this.shells) {
      if (!s.m.visible) continue;
      s.life -= dt;
      if (s.life <= 0) { s.m.visible = false; continue; }
      s.v.y -= 5.5 * dt;
      s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt;
    }
  },
  animate(dt) {
    const m = this.models[this.cur];
    if (!m) return;
    const cam = Game.camera, w = m.w, cfg = m.cfg;
    // إضاءة نموذج السلاح بحسب اتجاه النظر
    _q1.copy(cam.quaternion).invert();
    this.vmSun.position.copy(SUN_DIR).applyQuaternion(_q1).multiplyScalar(5);
    this.vmHemi.position.set(0, 1, 0).applyQuaternion(_q1);
    // تمايل السلاح واهتزازه وارتداده: قيم اللعبة الأولى
    const mx = Game.state === 'playing' ? Input.mx : 0, my = Game.state === 'playing' ? Input.my : 0;
    this.swayX = damp(this.swayX, clamp(-mx * 0.0005, -0.045, 0.045), 9, dt);
    this.swayY = damp(this.swayY, clamp(my * 0.0005, -0.045, 0.045), 9, dt);
    const sp = Player.onGround ? Player.speedH : 0;
    const spf = clamp(sp / 5, 0, 1);
    this.bobPhase += dt * (3 + sp * 1.55);
    const bobX = Math.sin(this.bobPhase) * 0.008 * spf;
    const bobY = -Math.abs(Math.cos(this.bobPhase)) * 0.011 * spf;
    const idle = Math.sin(this.time * 1.7) * 0.0016;
    this.airY = damp(this.airY, clamp(-Player.vel.y * 0.0045, -0.035, 0.035), 8, dt);
    this.kick = damp(this.kick, 0, 13, dt);
    this.sideKick[0] = damp(this.sideKick[0], 0, 16, dt);
    this.sideKick[1] = damp(this.sideKick[1], 0, 16, dt);
    let ox = 0, oy = 0, oz = 0, rx = 0, ry = 0, rz = 0;
    const st = this.state, tn = this.stateDur > 0 ? clamp(this.stateT / this.stateDur, 0, 1) : 1;
    if (st === 'draw') {
      const k = smooth(tn);
      oy -= (1 - k) * 0.24; rx -= (1 - k) * 0.8; rz += (1 - k) * 0.25;
    }
    const kind = w.kind, pist = kind === 'pistol';
    // حركة التعبئة للمجسمات الجديدة، موزونة على مدة التعبئة الأصلية
    const R = cfg.reload; let t = this.stateT;
    if (st === 'reload' && R) {
      t = this.stateT * ((R.dur || this.stateDur) / this.stateDur);
      const G = R.gun; ox += kf(G.x, t); oy += kf(G.y, t); oz += kf(G.z, t); rx += kf(G.rx, t); ry += kf(G.ry, t); rz += kf(G.rz, t);
    }
    if (!Player.alive) { oy -= Math.min(0.4, Player.deathT * 0.4); }
    const a = smooth(this.adsT), na = 1 - 0.75 * a;
    const hp = cfg.hip.p, ap = cfg.ads.p, hr = cfg.hip.r, ar = cfg.ads.r;
    const prone = Player.stance === 2 ? (1 - a) * 0.025 : 0;
    m.gun.position.set(
      lerp(hp[0], ap[0], a) + ox + (this.swayX + bobX) * na,
      lerp(hp[1], ap[1], a) + oy + (this.swayY + bobY + idle) * na + this.airY - prone,
      lerp(hp[2], ap[2], a) + oz + this.kick * (pist ? 0.05 : 0.032) * (1 - 0.4 * a));
    m.gun.rotation.set(
      lerp(hr[0], ar[0], a) + rx + this.kick * (pist ? 0.16 : 0.055) * (1 - 0.5 * a),
      lerp(hr[1], ar[1], a) + ry + this.swayX * 1.4 * na,
      lerp(hr[2], ar[2], a) + rz + this.swayX * 0.7 * na);
    // الأجزاء المتحركة لكل مجسم
    for (let gi = 0; gi < m.guns.length; gi++) {
      const g = m.guns[gi], parts = g.inst.parts, isL = g.side < 0;
      g.slideT = damp(g.slideT, 0, 26, dt);
      if (kind === 'dual') { g.pivot.position.z = this.sideKick[gi] * 0.04; g.pivot.rotation.x = this.sideKick[gi] * 0.14; g.pivot.position.x = g.side * lerp(cfg.dualX, cfg.dualX * 0.62, a); }
      let magY = 0, magZ = 0, magRX = 0, tt = t - (isL ? (R && R.magDelayL) || 0 : 0);
      if (st === 'reload' && R && R.mag) { magY = kf(R.mag.y, tt); magZ = kf(R.mag.z, tt); magRX = kf(R.mag.rx, tt); }
      if (parts.mag) { parts.mag.position.set(g.magHome.x, g.magHome.y + magY, g.magHome.z + magZ); parts.mag.rotation.x = magRX; }
      // أقسام المسدس: ترجع مع كل طلقة، وتبقى للخلف عند فراغ المخزن حتى تحريرها
      if (parts.slide) {
        let back = g.slideT;
        const empty = this.ammo[this.cur] === 0;
        if (st === 'reload') { const rel = isL ? R.slideReleaseL || R.slideRelease : R.slideRelease; back = this.reloadEmpty ? (t < rel ? 1 : Math.max(0, 1 - (t - rel) / 0.05)) : 0; }
        else if (empty && st !== 'draw') back = 1;
        parts.slide.position.z = back * (cfg.slide || 0.04);
      }
      if (parts.bolt) { let b = g.slideT * 0.6; if (st === 'reload' && R.bolt) b = kf(R.bolt, t); parts.bolt.position.z = b * 0.05; }
      if (g.flash.visible) { g.flash.userData.t -= dt; if (g.flash.userData.t <= 0) g.flash.visible = false; }
      Hands.update(g, m, st, t, dt);
    }
    if (kind === 'grenade') this.animateGrenade(m, dt);
  },
  // ===== القنبلة (كاللعبة الأولى): قنبلة واحدة تطير بقوس نحو أقرب خصم أمامك وتصيبه تلقائياً =====
  startThrow() {
    if (!this.hasGrenade || this.state !== 'idle') return;
    const target = Bots.grenadeTarget();
    if (!target) { HUD.hint('لا يوجد خصم الآن — احتفظ بقنبلتك', 2); return; }
    this.state = 'throw'; this.stateT = 0; this.stateDur = 0.95; this.thrown = false;
    this.throwTarget = target;
    target.grenadeIncoming = true;
    SFX.pin(); HUD.hint('', 0);
  },
  animateGrenade(m, dt) {
    const g = m.guns[0]; const t = this.state === 'throw' ? clamp(this.stateT / this.stateDur, 0, 1) : 0;
    const p = g.pivot; let ex = 0; p.position.set(0, 0, 0);
    // القنبلة قائمة: رأسها للأعلى وذراع الأمان تحت راحة اليد اليمنى
    if (!this.nadeQ) this.nadeQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, -1), new V3(1, 0, 0), new V3(0, -1, 0)));
    if (this.state === 'throw') {
      // توقيت اللعبة الأولى: نزع المسمار، سحب اليد للخلف، الرمي، ثم نزول اليد
      if (t < 0.22) { p.position.set(0, t * 0.1, 0); }
      else if (t < 0.48) { const k = smooth((t - 0.22) / 0.26); p.position.set(0.05 * k, 0.022 + 0.07 * k, 0.17 * k); ex = 0.4 * k; }
      else if (t < 0.62) { const k = smooth((t - 0.48) / 0.14); p.position.set(0.05 - 0.08 * k, 0.092 + 0.06 * k, 0.17 - 0.27 * k); ex = 0.4 - 0.6 * k; }
      else { const k = smooth((t - 0.62) / 0.38); p.position.set(-0.03 - 0.03 * k, 0.152 - 0.5 * k, -0.1 + 0.1 * k); ex = -0.2; }
    }
    p.quaternion.setFromAxisAngle(_vx, ex).multiply(this.nadeQ);
    const gone = this.state === 'throw' && this.thrown;
    for (const k in g.inst.parts) g.inst.parts[k].visible = !gone;      // بعد الرمي تبقى اليد وحدها لحظة ثم تنزل
  },
  updateThrow() {
    const t = clamp(this.stateT / this.stateDur, 0, 1);
    if (!this.thrown && t > 0.53) { this.thrown = true; this.releaseGrenade(); }
    if (this.stateT >= this.stateDur) {
      this.state = 'idle';
      this.hasGrenade = false; this.ammo.he = 0;
      HUD.weapon();
      this.equip(this.order[0]);
    }
  },
  releaseGrenade() {
    SFX.throwWhoosh();
    const cam = Game.camera;
    const dir = cam.getWorldDirection(new V3());
    const right = new V3().setFromMatrixColumn(cam.matrixWorld, 0);
    const start = cam.position.clone().addScaledVector(dir, 0.5).addScaledVector(right, 0.15);
    const inst = Assets.weaponInstance('grenade'); const g = new THREE.Group(); g.add(inst.root); g.scale.setScalar(2.2);
    g.position.copy(start);
    Game.scene.add(g);
    const bot = this.throwTarget;
    const dist = start.distanceTo(bot.pos);
    this.grenades.push({ g, start, bot, t: 0, dur: clamp(dist / 26, 0.85, 1.5), lift: dist * 0.14 + 1.6, trail: 0 });
  },
  updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const gr = this.grenades[i];
      gr.t += dt / gr.dur;
      const bot = gr.bot;
      const alive = bot && Bots.list.indexOf(bot) >= 0;
      const target = alive ? new V3(bot.pos.x, bot.pos.y + 0.9, bot.pos.z) : gr.lastTarget || gr.g.position.clone();
      gr.lastTarget = target.clone();
      const t = Math.min(1, gr.t);
      const mid = gr.start.clone().lerp(target, 0.5); mid.y += gr.lift;
      const p = new V3().copy(gr.start).multiplyScalar((1 - t) * (1 - t)).addScaledVector(mid, 2 * (1 - t) * t).addScaledVector(target, t * t);
      gr.g.position.copy(p);
      gr.g.rotation.x += dt * 9; gr.g.rotation.z += dt * 5;
      gr.trail -= dt;
      if (gr.trail <= 0) {
        gr.trail = 0.016;
        FX.add.spawn({ x: p.x, y: p.y, z: p.z, size: 0.5, size1: 0.1, life: 0.35, r: 1, g: 0.85, b: 0.4, a: 0.9, cell: 1 });
        FX.alpha.spawn({ x: p.x, y: p.y, z: p.z, vy: 0.4, size: 0.25, size1: 0.9, life: 0.8, r: 0.6, g: 0.6, b: 0.6, a: 0.35, cell: 0 });
      }
      if (gr.t >= 1) {
        Game.scene.remove(gr.g);
        FX.explosion(p, 0.8);
        SFX.grenadeBoom(p);
        Game.explode(p, alive ? bot : null);
        this.grenades.splice(i, 1);
      }
    }
  },
  clearGrenades() { for (const gr of this.grenades) Game.scene.remove(gr.g); this.grenades.length = 0; },
};
