// ===================== الإدخال واللاعب =====================
const Input = {
  down: new Set(), pressed: new Set(),
  mx: 0, my: 0, fireHeld: false, firePressed: false, wheel: 0, locked: false, fallback: false, lockErrors: 0,
  sens: store.get('sens', 1.0),
  gameKeys: new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ControlLeft', 'ControlRight', 'KeyC', 'Space', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Tab', 'AltLeft', 'AltRight']),
  init(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (!Game.inPlay()) {
        if (e.code === 'Escape' && Game.state === 'paused') { /* اترك للقوائم */ }
        return;
      }
      if (this.gameKeys.has(e.code) || e.ctrlKey || e.altKey) e.preventDefault();
      if (e.code === 'Escape') { e.preventDefault(); Game.pause(); return; }
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    }, { capture: true });
    window.addEventListener('keyup', (e) => {
      if (Game.inPlay() && (this.gameKeys.has(e.code) || e.ctrlKey)) e.preventDefault();
      this.down.delete(e.code);
    }, { capture: true });
    window.addEventListener('blur', () => { this.down.clear(); this.fireHeld = false; this.adsHeld = false; if (Game.state === 'playing' && !Game.testMode) Game.pause(); });
    document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; if (Game.state !== 'menu' || e.target.tagName === 'CANVAS') e.preventDefault(); });
    window.addEventListener('mousedown', (e) => {
      if (!Game.inPlay()) return;
      if (!this.locked && !this.fallback && !Game.testMode) { this.lock(); return; }
      if (e.button === 0) { this.fireHeld = true; this.firePressed = true; e.preventDefault(); }
      if (e.button === 2) { this.adsHeld = true; e.preventDefault(); }
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.fireHeld = false; if (e.button === 2) this.adsHeld = false; });
    window.addEventListener('mousemove', (e) => {
      if ((!this.locked && !this.fallback) || !Game.inPlay()) return;
      const mx = e.movementX || 0, my = e.movementY || 0;
      if (Math.abs(mx) > 600 || Math.abs(my) > 600) return; // قفزات شاذة من بعض المتصفحات
      this.mx += mx; this.my += my;
    });
    window.addEventListener('wheel', (e) => {
      if (Game.inPlay()) {
        e.preventDefault();
        if (e.deltaY !== 0) this.wheel += Math.sign(e.deltaY);
      } else if (e.ctrlKey) e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
      if (this.locked) this.lockErrors = 0;
      if (!this.locked && Game.state === 'playing' && !Game.testMode && !this.fallback) Game.pause();
    });
    document.addEventListener('pointerlockerror', () => {
      this.locked = false;
      this.lockErrors++;
      if (this.lockErrors >= 3) this.fallback = true; // المتصفح يرفض حجز المؤشر: نكمل بدونه
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state === 'playing' && !Game.testMode) Game.pause(); });
  },
  lock() {
    if (typeof Touch !== 'undefined' && Touch.enabled) return;
    try {
      const p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* */ }
  },
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); },
  endFrame() { this.pressed.clear(); this.mx = 0; this.my = 0; this.firePressed = false; this.wheel = 0; },
  has(code) { return this.down.has(code); },
  hit(code) { return this.pressed.has(code); },
};

const STANCES = [
  { hull: 1.78, eye: 1.62, speed: 1 },     // وقوف
  { hull: 1.22, eye: 1.02, speed: 0.36 },  // انخفاض
  { hull: 0.62, eye: 0.42, speed: 0.2 },   // انبطاح
];
const Player = {
  pos: new V3(), vel: new V3(), yaw: 0, pitch: 0,
  onGround: true, crouching: false, stance: 0, hullH: 1.78, eyeH: 1.62, sprinting: false, viewY: 0,
  health: 100, alive: true, stepAcc: 0, landDip: 0,
  recoilP: 0, recoilY: 0, punchP: 0, punchY: 0, punchR: 0, shake: 0,
  deathT: 0,
  reset() {
    const s = WORLD.spawn;
    this.pos.set(s.x, 0, s.z); this.vel.set(0, 0, 0);
    this.yaw = s.yaw; this.pitch = 0.02;
    this.onGround = true; this.crouching = false; this.stance = 0; this.hullH = STANCES[0].hull; this.eyeH = STANCES[0].eye; this.sprinting = false; this.viewY = 0;
    this.health = CFG.maxHealth; this.alive = true; this.stepAcc = 0; this.landDip = 0;
    this.recoilP = this.recoilY = this.punchP = this.punchY = this.punchR = this.shake = 0;
    this.deathT = 0;
  },
  get speedH() { return Math.hypot(this.vel.x, this.vel.z); },
  hull() { return this.hullH; },
  eye() { return this.eyeH; },
  // مركز الجسم الذي تستهدفه الطائرات
  aimPoint(out) { return out.set(this.pos.x, this.pos.y + this.hull() * 0.62, this.pos.z); },
  collideXZ() {
    const r = CFG.playerRadius;
    const feet = this.pos.y, head = this.pos.y + this.hull();
    const stepY = feet + (this.onGround ? CFG.stepHeight : 0.22);
    const cols = WORLD.colliders;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.maxY <= stepY || c.minY >= head) continue;
        if (c.cyl) {
          const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
          const d2 = dx * dx + dz * dz, rr = r + c.r;
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 0.0001;
            const push = rr - d;
            this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push;
            moved = true;
          }
        } else {
          const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
          let dx = this.pos.x - cx, dz = this.pos.z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 < 1e-8) { // المركز داخل الصندوق: ادفع لأقرب وجه
              const pen = [this.pos.x - c.minX, c.maxX - this.pos.x, this.pos.z - c.minZ, c.maxZ - this.pos.z];
              const m = Math.min(...pen), k = pen.indexOf(m);
              if (k === 0) this.pos.x = c.minX - r; else if (k === 1) this.pos.x = c.maxX + r;
              else if (k === 2) this.pos.z = c.minZ - r; else this.pos.z = c.maxZ + r;
            } else {
              const d = Math.sqrt(d2), push = r - d;
              this.pos.x += (dx / d) * push; this.pos.z += (dz / d) * push;
            }
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
  },
  support(maxY) {
    const r = CFG.playerRadius * 0.8;
    let best = 0;
    const cols = WORLD.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY > maxY || c.maxY <= best) continue;
      if (c.tag === 'invisible') continue;
      if (c.cyl) {
        const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
        if (dx * dx + dz * dz < (c.r + r) * (c.r + r)) best = c.maxY;
      } else {
        const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
        const dx = this.pos.x - cx, dz = this.pos.z - cz;
        if (dx * dx + dz * dz < r * r) best = c.maxY;
      }
    }
    return best;
  },
  canStand(toHull = CFG.standHull) {
    const r = CFG.playerRadius, y0 = this.pos.y + this.hullH, y1 = this.pos.y + toHull;
    for (const c of WORLD.colliders) {
      if (c.minY >= y1 || c.maxY <= y0) continue;
      const cx = clamp(this.pos.x, c.minX, c.maxX), cz = clamp(this.pos.z, c.minZ, c.maxZ);
      const dx = this.pos.x - cx, dz = this.pos.z - cz;
      if (dx * dx + dz * dz < r * r) return false;
    }
    return true;
  },
  update(dt, weaponSpeed) {
    if (!this.alive) { this.updateDeath(dt); return; }
    // النظر بالماوس
    const s = 0.0021 * Input.sens * (1 - 0.42 * Weapons.adsT);
    this.yaw -= Input.mx * s;
    this.pitch -= Input.my * s;
    this.pitch = clamp(this.pitch, -1.53, 1.53);
    // الانخفاض
    let want = Touch.enabled ? Touch.stance : 0;
    if (Input.has('ControlLeft') || Input.has('ControlRight') || Input.has('KeyC')) want = Math.max(want, 1);
    if (want < this.stance) {
      if (this.canStand(STANCES[want].hull)) this.stance = want;
      else if (Touch.enabled) Touch.setStance(this.stance);
    } else this.stance = want;
    this.crouching = this.stance >= 1;
    this.hullH = damp(this.hullH, STANCES[this.stance].hull, 11, dt);
    this.eyeH = damp(this.eyeH, STANCES[this.stance].eye, this.stance === 2 || this.eyeH < 0.9 ? 6.5 : 13, dt);
    // الحركة
    let f = 0, sd = 0;
    if (Input.has('KeyW')) f += 1; if (Input.has('KeyS')) f -= 1;
    if (Input.has('KeyD')) sd += 1; if (Input.has('KeyA')) sd -= 1;
    if (Touch.moveX || Touch.moveY) { f -= Touch.moveY; sd += Touch.moveX; }
    const sy = Math.sin(this.yaw), cyw = Math.cos(this.yaw);
    let wx = -sy * f + cyw * sd, wz = -cyw * f - sy * sd;
    const wl = Math.hypot(wx, wz);
    let maxSp = weaponSpeed * STANCES[this.stance].speed * (1 - 0.3 * Weapons.adsT);
    this.sprinting = Touch.enabled && Touch.sprint && this.stance === 0 && f > 0.5 && Weapons.adsT < 0.15 && !Input.fireHeld;
    if (this.sprinting) maxSp *= 1.25;
    if (wl > 0) { const mag = Math.min(1, wl); wx = (wx / wl) * maxSp * mag; wz = (wz / wl) * maxSp * mag; }
    if (this.onGround) {
      const k = Math.min(1, (wl > 0 ? 11 : 9) * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    } else if (wl > 0) {
      const k = Math.min(1, 1.6 * dt);
      this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    }
    // القفز
    if (Input.hit('Space')) {
      if (this.stance === 2 || (Touch.enabled && this.stance === 1)) Touch.setStance(0); // زر القفز يرفع اللاعب من الانبطاح/الانخفاض
      else if (this.onGround) { this.vel.y = CFG.jumpVel; this.onGround = false; SFX.jump(); }
    }
    this.vel.y -= CFG.gravity * dt;
    // الحركة الأفقية بخطوات صغيرة
    const dist = Math.hypot(this.vel.x, this.vel.z) * dt;
    const n = Math.max(1, Math.ceil(dist / 0.12));
    const prevX = this.pos.x, prevZ = this.pos.z;
    for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n;
      this.collideXZ();
    }
    // تصحيح السرعة عند الاصطدام
    if (dt > 0) {
      const ax = (this.pos.x - prevX) / dt, az = (this.pos.z - prevZ) / dt;
      if (Math.abs(ax) < Math.abs(this.vel.x)) this.vel.x = ax;
      if (Math.abs(az) < Math.abs(this.vel.z)) this.vel.z = az;
    }
    // الحركة العمودية
    const allow = this.pos.y + (this.onGround ? CFG.stepHeight : 0.22);
    const sup = this.support(allow);
    const ny = this.pos.y + this.vel.y * dt;
    if (this.vel.y <= 0 && ny <= sup) {
      if (!this.onGround && this.vel.y < -5) { SFX.land(); this.landDip = Math.min(0.12, -this.vel.y * 0.012); }
      this.pos.y = sup; this.vel.y = 0; this.onGround = true;
    } else {
      this.pos.y = ny;
      if (ny > sup + 0.02) this.onGround = false;
    }
    if (this.pos.y < -1) { this.pos.y = 0; this.vel.y = 0; }
    // أصوات الخطوات
    const sp = this.speedH;
    if (this.onGround && !this.crouching && sp > 2.2) {
      this.stepAcc += sp * dt;
      if (this.stepAcc > 2.05) { this.stepAcc = 0; SFX.step(); }
    }
    // الارتداد يتعافى
    this.recoilP = damp(this.recoilP, 0, Weapons.firing ? 1.5 : 6, dt);
    this.recoilY = damp(this.recoilY, 0, Weapons.firing ? 1.5 : 6, dt);
    this.punchP = damp(this.punchP, 0, 9, dt); this.punchY = damp(this.punchY, 0, 9, dt); this.punchR = damp(this.punchR, 0, 7, dt);
    this.landDip = damp(this.landDip, 0, 8, dt);
    this.shake = Math.max(0, this.shake - dt * 1.8);
  },
  updateDeath(dt) {
    this.deathT += dt;
    const t = Math.min(1, this.deathT / 1.1);
    this.punchR = lerp(this.punchR, 0.9, t * 0.1);
  },
  applyCamera(cam, dt) {
    // تنعيم الصعود على الدرجات فقط
    if (this.pos.y < this.viewY || Math.abs(this.viewY - this.pos.y) > 1.0 || !this.onGround) this.viewY = this.pos.y;
    else this.viewY = damp(this.viewY, this.pos.y, 16, dt);
    let eye = this.eye() - this.landDip;
    if (!this.alive) eye = lerp(eye, 0.25, Math.min(1, this.deathT / 1.1));
    const sh = this.shake;
    cam.position.set(this.pos.x + (sh ? rand(-1, 1) * sh * 0.06 : 0), this.viewY + eye + (sh ? rand(-1, 1) * sh * 0.05 : 0), this.pos.z);
    cam.rotation.order = 'YXZ';
    cam.rotation.set(this.pitch + (this.recoilP + this.punchP) * DEG, this.yaw + (this.recoilY + this.punchY) * DEG, this.punchR);
  },
  damage(amount, from) {
    if (!this.alive || Game.state !== 'playing') return;
    this.health = Math.max(0, this.health - amount);
    this.punchP += rand(1.5, 3); this.punchY += rand(-2, 2); this.punchR += rand(-0.03, 0.03);
    this.shake = Math.min(1, this.shake + 0.35);
    SFX.hurt();
    HUD.damage(amount, from);
    if (this.health <= 0) { this.alive = false; this.deathT = 0; Game.onDeath(); }
  },
};
