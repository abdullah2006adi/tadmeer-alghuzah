// ===================== الجنود الخصوم =====================
// طريقة قتالهم مأخوذة من طائرات اللعبة الأولى: يثبتون في مكانهم ثم ينتقلون كل فترة،
// ويطلقون دفعات قصيرة من رصاص مرئي يمكن تفاديه، وإصابتهم سهلة كإصابة اللوحات الواسعة.
const _b1 = new THREE.Vector3(), _b2 = new THREE.Vector3(), _b3 = new THREE.Vector3();
const Bots = {
  list: [], scene: null, respawnT: 0, spawned: 0, want: 0, pool: [], busy: false, bodies: [],
  init(scene) { this.scene = scene; },
  reset() {
    for (const b of this.list) b.ch.dispose();
    for (const b of this.bodies) b.ch.dispose();
    this.list = []; this.bodies = []; this.respawnT = 0.8; this.spawned = 0;
  },
  // الشخصيات المتاحة للخصوم: كل الشخصيات ما عدا شخصية اللاعب
  setup(playerKey, diff) {
    this.reset();
    this.diff = diff; this.want = diff.bots;
    this.pool = shuffle(CHAR_KEYS.filter((k) => k !== playerKey));
    this.poolI = 0;
    for (let i = 0; i < Math.min(this.pool.length, this.want + 1); i++) Assets.char(this.pool[i]);   // تحميل مسبق
  },
  alive() { return this.list.length; },
  // مكان ظهور خصم جديد: على بعد مناسب، ويُفضَّل خارج مجال النظر المباشر وبعيداً عن بقية الخصوم
  spawnPoint() {
    const p = Player.pos, D = this.diff;
    const fx = -Math.sin(Player.yaw), fz = -Math.cos(Player.yaw);
    let best = null, bestScore = -1e9;
    for (let i = 0; i < 14; i++) {
      const c = Nav.pick(p.x, p.z, D.dist[0], D.dist[1] + 8, 30); if (!c) break;
      const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz) || 1;
      let score = -Math.abs(d - (D.dist[0] + D.dist[1]) / 2) * 0.4 + rand(0, 4);
      if (d < 8) score -= 40;
      if ((dx * fx + dz * fz) / d > 0.8) score -= 6;
      for (const b of this.list) { const bd = Math.hypot(b.pos.x - c.x, b.pos.z - c.z); if (bd < 7) score -= (7 - bd) * 2; }
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return best || { x: WORLD.spawn.x, z: WORLD.spawn.z - 10 };
  },
  async spawn() {
    if (this.busy) return;
    this.busy = true;
    const key = this.pool[this.poolI % this.pool.length]; this.poolI++;
    try {
      const tpl = await Assets.char(key);
      Assets.char(this.pool[this.poolI % this.pool.length]);        // حمّل التالية مسبقاً
      if (Game.state !== 'playing') { this.busy = false; return; }
      const ch = new Character(key, tpl);
      const wk = Math.random() < 0.78 ? (Math.random() < 0.5 ? 'ak' : 'm4') : 'deagle';
      ch.setWeapon(wk);
      const sp = this.spawnPoint();
      const b = new Bot(ch, wk, sp.x, sp.z, this.diff);
      this.scene.add(ch.root);
      this.list.push(b); this.spawned++;
    } catch (e) { console.error(e); }
    this.busy = false;
  },
  update(dt) {
    if (Game.state === 'playing') {
      const remaining = Game.required - Game.kills - this.list.length;
      if (this.list.length < this.want && remaining > 0) {
        this.respawnT -= dt;
        if (this.respawnT <= 0) { this.respawnT = this.diff.spawnDelay * rand(0.8, 1.2); this.spawn(); }
      }
    }
    for (const b of this.list) b.update(dt);
    // فصل الجنود عن بعضهم وعن اللاعب
    for (let i = 0; i < this.list.length; i++) {
      const a = this.list[i];
      for (let j = i + 1; j < this.list.length; j++) {
        const c = this.list[j]; const dx = c.pos.x - a.pos.x, dz = c.pos.z - a.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.9 && d > 1e-4) { const p = (0.9 - d) / 2; a.pos.x -= (dx / d) * p; a.pos.z -= (dz / d) * p; c.pos.x += (dx / d) * p; c.pos.z += (dz / d) * p; }
      }
      const dx = a.pos.x - Player.pos.x, dz = a.pos.z - Player.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.85 && d > 1e-4) { a.pos.x += (dx / d) * (0.85 - d); a.pos.z += (dz / d) * (0.85 - d); }
    }
    // الأجساد الساقطة تبقى قليلاً ثم تختفي
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i]; b.t += dt;
      b.ch.update(dt, null);
      if (b.t > 7) { const k = clamp((b.t - 7) / 1.2, 0, 1); b.ch.root.position.y = b.y0 - k * 0.5; b.ch.blob.material.opacity = 0.9 * (1 - k); }
      if (b.t > 8.2) { b.ch.dispose(); this.bodies.splice(i, 1); }
    }
  },
  // تقاطع رصاصة اللاعب مع الجنود.
  // أولاً الإصابة المباشرة للجسم، ثم «هامش الإصابة»: رصاصة تمر قريباً من الخصم تُحسب إصابة
  // حتى يكون الخصم هدفاً واسعاً كما كانت لوحات اللعبة الأولى.
  raycast(o, d, maxT) {
    let best = null;
    for (const b of this.list) {
      const h = b.ch.raycast(o, d, best ? best.t : maxT);
      if (h) { h.bot = b; best = h; }
    }
    if (best) return best;
    const tan = Math.tan(CFG.aimAssist * DEG), dh2 = d.x * d.x + d.z * d.z;
    if (dh2 < 1e-6) return null;
    let bestS = 1e9;
    for (const b of this.list) {
      const ax = b.pos.x, az = b.pos.z;
      const t = ((ax - o.x) * d.x + (az - o.z) * d.z) / dh2;        // أقرب نقطة على خط الرصاصة من محور الجسم
      if (t < 0.6 || t > maxT) continue;
      const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t;
      const lat = Math.hypot(px - ax, pz - az);
      const y0 = b.pos.y + 0.2, y1 = b.pos.y + (b.crouch ? 1.3 : 1.78);
      const vy = py < y0 ? y0 - py : py > y1 ? py - y1 : 0;
      const allow = 0.3 + t * tan;
      if (lat > allow || vy > 0.2 + t * tan * 0.8) continue;
      const s = lat + vy;
      if (s < bestS) {
        bestS = s;
        // نقطة الإصابة على الجسم نفسه (ليظهر أثرها عليه)
        const hy = clamp(py, b.pos.y + 0.55, y1 - 0.2), bx = o.x - ax, bz = o.z - az, bl = Math.hypot(bx, bz) || 1;
        const point = new THREE.Vector3(ax + (bx / bl) * 0.2, hy, az + (bz / bl) * 0.2);
        best = { t: point.distanceTo(o), bot: b, point, group: 'chest', assisted: true };
      }
    }
    return best;
  },
  // الخصم الأقرب لمركز الشاشة (هدف القنبلة)
  grenadeTarget() {
    const cam = Game.camera, fwd = cam.getWorldDirection(new THREE.Vector3());
    let best = null, bestDot = -2;
    for (const b of this.list) {
      if (b.grenadeIncoming) continue;
      const d = _b1.set(b.pos.x, b.pos.y + 1, b.pos.z).sub(cam.position).normalize().dot(fwd);
      if (d > bestDot) { bestDot = d; best = b; }
    }
    return best;
  },
  // الخصم الذي يشير إليه مؤشر التصويب الآن (للنص تحت المؤشر)
  aimInfo() {
    const cam = Game.camera, o = cam.position, d = cam.getWorldDirection(_b3);
    const h = this.raycast(o, d, 300);
    if (!h) return null;
    const to = _b1.copy(h.point).sub(o), dist = to.length(); to.divideScalar(dist || 1);
    const w = worldRaycast(o, to, dist - 0.1);
    if (w) return null;
    return { text: CHARACTERS[h.bot.ch.key].name, color: '#ff6a5c', bot: h.bot };
  },
  kill(b, dirFrom) {
    const i = this.list.indexOf(b); if (i < 0) return;
    this.list.splice(i, 1);
    // اختيار حركة السقوط بحسب اتجاه الإصابة
    const fwd = _b1.set(Math.sin(b.yaw), 0, Math.cos(b.yaw));
    const from = _b2.copy(dirFrom).setY(0); if (from.lengthSq() < 1e-6) from.copy(fwd).negate(); from.normalize();
    const facing = fwd.dot(from);                                  // سالب = الرصاصة قادمة من الأمام
    const sideD = Math.abs(fwd.x * from.z - fwd.z * from.x);
    const kind = sideD > 0.8 ? 'side' : facing < 0 ? 'front' : 'back';
    b.ch.die(kind);
    this.bodies.push({ ch: b.ch, t: 0, y0: b.pos.y });
    this.respawnT = Math.max(this.respawnT, this.diff.spawnDelay * rand(0.8, 1.2));
  },
};

class Bot {
  constructor(ch, weaponKey, x, z, diff) {
    this.ch = ch; this.wk = weaponKey; this.w = WEAPONS[weaponKey]; this.diff = diff;
    this.pos = new THREE.Vector3(x, Nav.ground(x, z), z); this.vel = new THREE.Vector3();
    this.yaw = Math.atan2(Player.pos.x - x, Player.pos.z - z);
    this.hp = diff.hp;
    this.t = 0; this.spawnT = 0; this.state = 'hold';
    this.dest = null; this.relocT = rand(1.5, 3.5); this.stuckT = 0; this.noSightT = 0;
    this.fireT = rand(1.4, 2.4); this.burstLeft = 0; this.burstT = 0;
    this.aimYaw = this.yaw; this.aimPitch = 0;
    this.crouch = false; this.flinchT = 0; this.stepAcc = 0;
    ch.root.position.copy(this.pos); ch.root.rotation.y = this.yaw;
    ch.update(0.016, { vx: 0, vz: 0, crouch: false, air: false, pitch: 0 });
    ch.root.updateMatrixWorld(true); ch.updateShapes();
  }
  eye(out) { return out.set(this.pos.x, this.pos.y + 1.5, this.pos.z); }
  // مكان جديد يقف فيه: ضمن المسافة المفضلة عن اللاعب
  newDest() {
    const D = this.diff, p = Player.pos;
    this.dest = Nav.pick(p.x, p.z, D.dist[0], D.dist[1], 40);
    this.stuckT = 0;
  }
  update(dt) {
    const D = this.diff, ch = this.ch;
    this.t += dt; this.spawnT += dt;
    const alivePlayer = Player.alive && Game.state === 'playing';
    const px = Player.pos.x, pz = Player.pos.z;
    const dx = px - this.pos.x, dz = pz - this.pos.z, dist = Math.hypot(dx, dz) || 1e-3;
    // ----- الحركة: ثبات ثم انتقال كل فترة (كتنقّل الطائرات) -----
    this.relocT -= dt;
    if (alivePlayer && !this.dest && (this.relocT <= 0 || dist < 6 || dist > D.dist[1] + 14 || this.noSightT > 2.5)) {
      this.newDest(); this.relocT = rand(D.relocate[0], D.relocate[1]); this.noSightT = 0;
    }
    let wx = 0, wz = 0;
    if (this.dest) {
      const ex = this.dest.x - this.pos.x, ez = this.dest.z - this.pos.z, el = Math.hypot(ex, ez);
      if (el < 0.6) this.dest = null; else { wx = ex / el; wz = ez / el; }
    }
    const maxSp = 3.3 * D.move * (this.flinchT > 0 ? 0.5 : 1);
    const k = Math.min(1, 7 * dt);
    this.vel.x += (wx * maxSp - this.vel.x) * k; this.vel.z += (wz * maxSp - this.vel.z) * k;
    const bx = this.pos.x, bz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    Nav.push(this.pos);
    this.pos.y = damp(this.pos.y, Nav.ground(this.pos.x, this.pos.z), 12, dt);
    if (this.dest) {                                             // عالق عند حاجز: اختر مكاناً آخر
      const moved = Math.hypot(this.pos.x - bx, this.pos.z - bz);
      if (moved < maxSp * dt * 0.3) { this.stuckT += dt; if (this.stuckT > 0.7) this.newDest(); } else this.stuckT = 0;
    }
    this.flinchT -= dt;
    // ----- التصويب نحو اللاعب -----
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const eye = this.eye(_b1);
    const tgt = Player.aimPoint(_b2);
    const tdx = tgt.x - eye.x, tdy = tgt.y - eye.y, tdz = tgt.z - eye.z, th = Math.hypot(tdx, tdz);
    const wantYaw = Math.atan2(tdx, tdz), wantPitch = Math.atan2(tdy, th);
    let dy = wantYaw - this.aimYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const turn = alivePlayer ? 7 : 2;
    this.aimYaw += dy * Math.min(1, turn * dt);
    this.aimPitch += (wantPitch - this.aimPitch) * Math.min(1, turn * dt);
    this.yaw = this.aimYaw;
    // ----- الإطلاق: دفعات متباعدة من رصاص مرئي (أرقام طائرات اللعبة الأولى) -----
    if (alivePlayer && this.spawnT > 1.0) {
      const dir3 = _b3.set(tdx, tdy, tdz); const d3 = dir3.length(); dir3.divideScalar(d3 || 1);
      const sight = !worldRaycast(eye, dir3, d3 - 0.3);
      this.noSightT = sight ? 0 : this.noSightT + dt;
      if (this.burstLeft > 0) {
        this.burstT -= dt;
        if (this.burstT <= 0) { this.burstT = D.burstGap; this.burstLeft--; if (sight) this.fire(dist); }
      } else {
        this.fireT -= dt;
        if (this.fireT <= 0 && sight && Math.abs(dy) < 0.2) { this.fireT = rand(D.fireInterval[0], D.fireInterval[1]); this.burstLeft = D.burst; this.burstT = 0; }
      }
    }
    // ----- الحركة المرئية -----
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    // السرعة في إحداثيات الجندي: z للأمام، x لليسار
    const vz = this.vel.x * sy + this.vel.z * cy, vx = this.vel.x * cy - this.vel.z * sy;
    ch.root.position.copy(this.pos); ch.root.rotation.y = this.yaw;
    ch.update(dt, { vx, vz, crouch: this.crouch, air: false, pitch: this.aimPitch });
    ch.root.updateMatrixWorld(true);
    ch.updateShapes();
    // خطوات مسموعة قرب اللاعب
    if (speed > 2.4 && dist < 22) { this.stepAcc += speed * dt; if (this.stepAcc > 2.3) { this.stepAcc = 0; SFX.botStep(this.pos, dist); } }
  }
  fire(dist) {
    const D = this.diff;
    // الفوهة في العالم
    const muzzle = new THREE.Vector3();
    if (this.ch.wpn && this.ch.wpn.meta.muzzle) { muzzle.fromArray(this.ch.wpn.meta.muzzle); this.ch.wpn.root.localToWorld(muzzle); } else this.eye(muzzle);
    this.ch.kick = 1;
    Projectiles.fireAtPlayer(muzzle, D.bulletSpeed, D.bulletDmg, D.spread, D.lead, 'bullet');
    FX.botMuzzle(muzzle);
    SFX.botShot(this.w.sound, this.pos, dist);
  }
  // إصابة الجندي: بوحدات اللعبة الأولى (الرشاش 1، المسدس الأبيض 2) مقابل نقاط تحمّل الخصم
  hurt(dmg, dir) {
    this.hp -= dmg;
    this.ch.flinch = 1; this.ch.flinchSide = Math.random() < 0.5 ? -1 : 1; this.flinchT = 0.35;
    if (this.hp <= 0) { Bots.kill(this, dir); return true; }
    return false;
  }
}
