// ===================== نظام الحركات (عيّنات مضغوطة تُمزج يدوياً) والشخصيات =====================
const Anim = {
  nb: 0, bones: [], idx: {}, clips: {}, fingers: {}, hipsRestY: 100, fps: 30,
  init(index, buf) {
    this.bones = index.bones; this.nb = index.bones.length; this.fps = index.fps;
    index.bones.forEach((n, i) => { this.idx[n] = i; });
    this.fingerBones = index.fingerBones; this.fingers = index.fingers;
    this.hipsRestY = index.hipsRest[1];
    for (const [name, c] of Object.entries(index.clips)) {
      this.clips[name] = {
        name, frames: c.frames, dur: c.dur, loop: c.loop, speed: c.speed * 0.01, dir: c.dir,
        q: new Int16Array(buf, c.q, c.frames * this.nb * 4), p: new Float32Array(buf, c.p, c.frames * 3),
        cycle: (c.frames - 1) / index.fps,
      };
    }
  },
  newPose() { return { q: new Float32Array(this.nb * 4), h: new Float32Array(3) }; },
  // عيّنة من مقطع عند زمن بالثواني (phase: 0..1 للمقاطع الدائرية)
  sample(clip, t, out) {
    const n = clip.frames - 1;
    let f = t * this.fps;
    if (clip.loop) { f = f % n; if (f < 0) f += n; } else f = f < 0 ? 0 : f > n ? n : f;
    const i0 = Math.floor(f), i1 = i0 >= n ? (clip.loop ? 0 : n) : i0 + 1, a = f - i0, b = 1 - a;
    const nb = this.nb, Q = clip.q, o0 = i0 * nb * 4, o1 = i1 * nb * 4, q = out.q;
    for (let k = 0, e = nb * 4; k < e; k += 4) {
      let x = Q[o0 + k] * b + Q[o1 + k] * a, y = Q[o0 + k + 1] * b + Q[o1 + k + 1] * a, z = Q[o0 + k + 2] * b + Q[o1 + k + 2] * a, w = Q[o0 + k + 3] * b + Q[o1 + k + 3] * a;
      const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
      q[k] = x * l; q[k + 1] = y * l; q[k + 2] = z * l; q[k + 3] = w * l;
    }
    const P = clip.p; out.h[0] = P[i0 * 3] * b + P[i1 * 3] * a; out.h[1] = P[i0 * 3 + 1] * b + P[i1 * 3 + 1] * a; out.h[2] = P[i0 * 3 + 2] * b + P[i1 * 3 + 2] * a;
    return out;
  },
  samplePhase(clip, phase, out) { return this.sample(clip, phase * clip.cycle, out); },
  // out = lerp(out, b, w)
  blend(out, b, w) {
    if (w <= 0) return out;
    const q = out.q, r = b.q, u = 1 - w;
    for (let k = 0, e = this.nb * 4; k < e; k += 4) {
      let s = w; if (q[k] * r[k] + q[k + 1] * r[k + 1] + q[k + 2] * r[k + 2] + q[k + 3] * r[k + 3] < 0) s = -w;
      const x = q[k] * u + r[k] * s, y = q[k + 1] * u + r[k + 1] * s, z = q[k + 2] * u + r[k + 2] * s, ww = q[k + 3] * u + r[k + 3] * s;
      const l = 1 / Math.sqrt(x * x + y * y + z * z + ww * ww);
      q[k] = x * l; q[k + 1] = y * l; q[k + 2] = z * l; q[k + 3] = ww * l;
    }
    out.h[0] = out.h[0] * u + b.h[0] * w; out.h[1] = out.h[1] * u + b.h[1] * w; out.h[2] = out.h[2] * u + b.h[2] * w;
    return out;
  },
  copy(out, a) { out.q.set(a.q); out.h.set(a.h); return out; },
};

// اتجاهات الحركة الثمانية بالترتيب (زاوية 0 = أمام، 90 = يسار)
const DIR8 = ['F', 'FL', 'L', 'BL', 'B', 'BR', 'R', 'FR'];
const ANIMSET = {
  rifle: {
    idle: 'r_idle', aim: 'r_aim', cidle: 'r_caim', air: 'r_jL',
    walk: DIR8.map((d) => 'r_w' + d), run: DIR8.map((d) => 'r_r' + d), crouch: DIR8.map((d) => 'r_c' + d),
    deaths: { front: 'r_dF', back: 'r_dB', side: 'r_dR', headFront: 'r_dFH', headBack: 'r_dBH', crouch: 'r_dCH' },
    fingers: 'rifle',
  },
  pistol: {
    idle: 'p_idle', aim: 'p_idle', cidle: 'p_kidle', air: 'r_jL',
    walk: ['p_wF', 'p_wF', 'p_s1', 'p_wB', 'p_wB', 'p_wB', 'p_s2', 'p_wF'], run: ['p_rF', 'p_rF', 'p_s1', 'p_rB', 'p_rB', 'p_rB', 'p_s2', 'p_rF'], crouch: DIR8.map((d) => 'r_c' + d),
    deaths: { front: 'r_dF', back: 'r_dB', side: 'r_dR', headFront: 'r_dFH', headBack: 'r_dBH', crouch: 'r_dCH' },
    fingers: 'pistol',
  },
};

const _cq = new THREE.Quaternion(), _cq2 = new THREE.Quaternion(), _cv = new THREE.Vector3(), _cv2 = new THREE.Vector3(), _cm = new THREE.Matrix4();
const AXIS_X = new THREE.Vector3(1, 0, 0), AXIS_Y = new THREE.Vector3(0, 1, 0), AXIS_Z = new THREE.Vector3(0, 0, 1);
let BLOB_TEX = null;
function blobTexture() {
  if (BLOB_TEX) return BLOB_TEX;
  const c = cnv(64, 64), x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,0.62)'); g.addColorStop(0.55, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  BLOB_TEX = texFrom(c, { repeat: false });
  return BLOB_TEX;
}

class Character {
  constructor(key, tpl) {
    this.key = key;
    this.root = new THREE.Group();
    this.model = THREE.cloneSkinned(tpl.scene);
    this.model.scale.setScalar(0.01);
    this.root.add(this.model);
    this.meshes = [];
    this.model.traverse((o) => { if (o.isSkinnedMesh) { o.frustumCulled = false; this.meshes.push(o); } });
    const byName = {};
    this.model.traverse((o) => { if (o.isBone) byName[o.name] = o; });
    this.byName = byName;
    this.bones = Anim.bones.map((n) => byName[n] || null);
    this.restQ = this.bones.map((b) => (b ? b.quaternion.clone() : null));
    this.hips = byName.mixamorigHips;
    this.hipsRest = this.hips.position.clone();
    this.hipScale = this.hipsRest.y / Anim.hipsRestY;
    this.hand = byName.mixamorigRightHand; this.handL = byName.mixamorigLeftHand;
    this.head = byName.mixamorigHead;
    this.spine = [byName.mixamorigSpine, byName.mixamorigSpine1, byName.mixamorigSpine2].filter(Boolean);
    this.pose = Anim.newPose(); this.tmp = Anim.newPose(); this.tmp2 = Anim.newPose(); this.fromPose = Anim.newPose();
    // ظل دائري خفيف تحت الشخصية
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity: 0.9 }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.02; this.blob.renderOrder = 1;
    this.root.add(this.blob);
    this.wpnHolder = new THREE.Group(); this.wpnHolder.scale.setScalar(100);
    if (this.hand) this.hand.add(this.wpnHolder);
    this.set = ANIMSET.rifle; this.setName = '';
    this.phase = Math.random(); this.dirAng = 0; this.moveW = 0; this.runW = 0; this.crouchW = 0; this.airW = 0; this.aimW = 1;
    this.pitch = 0; this.flinch = 0; this.flinchSide = 0; this.kick = 0;
    this.dead = false; this.deathClip = null; this.deathT = 0; this.blendT = 1;
    this.shapes = null;
    this.setAnimSet('rifle');
  }
  setAnimSet(name) {
    if (this.setName === name) return;
    this.setName = name; this.set = ANIMSET[name];
    const f = Anim.fingers[this.set.fingers];
    if (f) for (const n of Anim.fingerBones) { const b = this.byName[n]; if (b && f[n]) b.quaternion.fromArray(f[n]); }
    this.alignWeapon();
  }
  // وضع السلاح في اليد اليمنى بحيث تتجه الفوهة للأمام في وضعية التصويب
  alignWeapon() {
    if (!this.hand) return;
    const keepPos = this.root.position.clone(), keepRot = this.root.rotation.y;
    this.root.position.set(0, 0, 0); this.root.rotation.y = 0;
    Anim.sample(Anim.clips[this.set.aim], 0, this.tmp); this.applyPose(this.tmp);
    this.root.updateMatrixWorld(true);
    const hw = this.hand.matrixWorld;
    const hp = new THREE.Vector3().setFromMatrixPosition(hw);
    // اتجاه الكف: من الرسغ نحو قاعدة الأصابع
    const fin = this.byName.mixamorigRightHandMiddle1 || this.byName.mixamorigRightHandIndex1;
    const palm = fin ? new THREE.Vector3().setFromMatrixPosition(fin.matrixWorld).sub(hp) : new THREE.Vector3(0, 0, 0.09);
    const off = this.setName === 'pistol' ? { f: 0.035, u: 0.035, pl: 0.6 } : { f: 0.03, u: 0.03, pl: 0.62 };
    const pos = hp.clone().addScaledVector(palm, off.pl); pos.y += off.u; pos.z += off.f;
    const target = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromAxisAngle(AXIS_Y, Math.PI), new THREE.Vector3(1, 1, 1));
    const local = new THREE.Matrix4().copy(hw).invert().multiply(target);
    local.decompose(this.wpnHolder.position, this.wpnHolder.quaternion, this.wpnHolder.scale);
    this.root.position.copy(keepPos); this.root.rotation.y = keepRot;
  }
  setWeapon(weaponKey) {
    while (this.wpnHolder.children.length) this.wpnHolder.remove(this.wpnHolder.children[0]);
    this.weaponKey = weaponKey;
    if (!weaponKey) return;
    const w = WEAPONS[weaponKey];
    this.setAnimSet(w.kind === 'rifle' ? 'rifle' : 'pistol');
    const inst = Assets.weaponInstance(w.model);
    this.wpn = inst; this.wpnHolder.add(inst.root);
  }
  applyPose(p) {
    const q = p.q, B = this.bones;
    for (let i = 0, n = B.length; i < n; i++) { const b = B[i]; if (b) b.quaternion.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]); }
    const s = this.hipScale;
    this.hips.position.set(p.h[0] * s, p.h[1] * s, p.h[2] * s);
  }
  // مزج اتجاهين متجاورين من مجموعة الثمانية
  sampleDir(list, phase, out) {
    let a = this.dirAng / (Math.PI / 4); a = ((a % 8) + 8) % 8;
    const i0 = Math.floor(a) % 8, i1 = (i0 + 1) % 8, w = a - Math.floor(a);
    const c0 = Anim.clips[list[i0]], c1 = Anim.clips[list[i1]];
    Anim.samplePhase(c0, phase, out);
    if (w > 0.02 && c1 !== c0) { Anim.samplePhase(c1, phase, this.tmp2); Anim.blend(out, this.tmp2, w); }
    return out;
  }
  // inp: { vx, vz (سرعة محلية م/ث: z للأمام، x لليسار), crouch, air, pitch, relaxed }
  update(dt, inp) {
    const S = this.set, C = Anim.clips;
    if (this.dead) {
      this.deathT += dt;
      Anim.sample(this.deathClip, this.deathT, this.pose);
      if (this.blendT < 1) { this.blendT = Math.min(1, this.blendT + dt / 0.14); Anim.copy(this.tmp, this.fromPose); Anim.blend(this.tmp, this.pose, smooth(this.blendT)); Anim.copy(this.pose, this.tmp); }
      this.applyPose(this.pose);
      this.blob.position.set(this.hips.position.x * 0.01, 0.02, this.hips.position.z * 0.01);
      return;
    }
    const speed = Math.hypot(inp.vx, inp.vz);
    const Vw = C[S.walk[0]].speed, Vr = C[S.run[0]].speed, Vc = C[S.crouch[0]].speed;
    // الاتجاه (تنعيم الزاوية)
    if (speed > 0.25) {
      const target = Math.atan2(inp.vx, inp.vz);
      let d = target - this.dirAng; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.dirAng += d * Math.min(1, dt * 12);
    }
    this.crouchW = damp(this.crouchW, inp.crouch ? 1 : 0, 9, dt);
    this.airW = damp(this.airW, inp.air ? 1 : 0, inp.air ? 14 : 10, dt);
    this.aimW = damp(this.aimW, inp.relaxed ? 0 : 1, 6, dt);
    const moveT = clamp(speed / Vw, 0, 1), runT = clamp((speed - Vw) / (Vr - Vw), 0, 1);
    this.moveW = damp(this.moveW, moveT, 12, dt); this.runW = damp(this.runW, runT, 10, dt);
    // سرعة تشغيل الدورة بحسب السرعة الفعلية (حتى لا تنزلق الأقدام)
    const cyc = lerp(C[S.walk[0]].cycle, C[S.run[0]].cycle, this.runW), nat = lerp(Vw, Vr, this.runW);
    const cycC = C[S.crouch[0]].cycle;
    const rateS = speed > 0.1 ? clamp(speed / nat, 0.55, 1.45) / cyc : 0.6 / cyc;
    const rateC = speed > 0.1 ? clamp(speed / Vc, 0.45, 1.3) / cycC : 0.6 / cycC;
    this.phase = (this.phase + dt * lerp(rateS, rateC, this.crouchW)) % 1;
    this.idleT = (this.idleT || 0) + dt;
    const P = this.pose;
    // الوقوف
    if (this.crouchW < 0.995) {
      Anim.sample(C[S.aim], this.idleT, P);
      if (this.aimW < 0.99 && S.idle !== S.aim) { Anim.sample(C[S.idle], this.idleT, this.tmp); Anim.blend(P, this.tmp, 1 - this.aimW); }
      if (this.moveW > 0.01) {
        this.sampleDir(S.walk, this.phase, this.tmp);
        if (this.runW > 0.01) { const keep = Anim.copy(this.fromPose, this.tmp); this.sampleDir(S.run, this.phase, this.tmp); Anim.blend(keep, this.tmp, this.runW); Anim.copy(this.tmp, keep); }
        Anim.blend(P, this.tmp, this.moveW);
      }
    }
    // الانخفاض
    if (this.crouchW > 0.005) {
      const T = this.fromPose;
      Anim.sample(C[S.cidle], this.idleT, T);
      const mc = clamp(speed / (Vc * 0.6), 0, 1);
      if (mc > 0.01) { this.sampleDir(S.crouch, this.phase, this.tmp); Anim.blend(T, this.tmp, mc); }
      if (this.crouchW >= 0.995) Anim.copy(P, T); else Anim.blend(P, T, this.crouchW);
    }
    if (this.airW > 0.01) { Anim.sample(C[S.air], this.idleT, this.tmp); Anim.blend(P, this.tmp, this.airW * 0.85); }
    this.applyPose(P);
    // إمالة الجذع مع زاوية التصويب + اهتزاز الإصابة + ارتداد الإطلاق
    this.pitch = damp(this.pitch, inp.pitch || 0, 14, dt);
    this.flinch = damp(this.flinch, 0, 9, dt); this.kick = damp(this.kick, 0, 18, dt);
    const ang = -this.pitch / this.spine.length + (this.flinch * 0.16 - this.kick * 0.012) / this.spine.length;
    if (Math.abs(ang) > 1e-4 || Math.abs(this.flinch) > 1e-3) {
      _cq.setFromAxisAngle(AXIS_X, ang);
      _cq2.setFromAxisAngle(AXIS_Z, this.flinch * this.flinchSide * 0.1);
      for (const b of this.spine) { b.quaternion.premultiply(_cq); if (Math.abs(this.flinch) > 1e-3) b.quaternion.premultiply(_cq2); }
    }
    this.blob.position.set(this.hips.position.x * 0.01, 0.02, this.hips.position.z * 0.01);
  }
  die(kind) {
    if (this.dead) return;
    Anim.copy(this.fromPose, this.pose);
    this.dead = true; this.deathT = 0; this.blendT = 0;
    this.deathClip = Anim.clips[this.set.deaths[kind] || this.set.deaths.front];
  }
  revive() { this.dead = false; this.deathClip = null; this.blendT = 1; this.flinch = 0; }
  // أحجام الإصابة (كبسولات وكرة للرأس) في إحداثيات العالم
  updateShapes() {
    const g = (n) => { const b = this.byName['mixamorig' + n]; return b ? new THREE.Vector3().setFromMatrixPosition(b.matrixWorld) : null; };
    this.root.updateMatrixWorld(true);
    const head = g('Head'), neck = g('Neck'), sp2 = g('Spine2'), sp = g('Spine'), hips = g('Hips');
    const up = new THREE.Vector3(0, 1, 0);
    if (this.head) up.setFromMatrixColumn(this.head.matrixWorld, 1).normalize();
    const S = [];
    S.push({ a: head.clone().addScaledVector(up, 0.095), b: null, r: 0.118, g: 'head' });
    S.push({ a: neck, b: sp2 ? sp2.clone().lerp(sp, 0.35) : sp, r: 0.185, g: 'chest' });
    S.push({ a: sp, b: hips.clone().addScaledVector(up, -0.04), r: 0.175, g: 'stomach' });
    for (const s of ['Left', 'Right']) {
      const arm = g(s + 'Arm'), fore = g(s + 'ForeArm'), hand = g(s + 'Hand'), ul = g(s + 'UpLeg'), leg = g(s + 'Leg'), foot = g(s + 'Foot');
      if (arm && fore) S.push({ a: arm, b: fore, r: 0.07, g: 'arm' });
      if (fore && hand) S.push({ a: fore, b: hand, r: 0.06, g: 'arm' });
      if (ul && leg) S.push({ a: ul, b: leg, r: 0.105, g: 'leg' });
      if (leg && foot) S.push({ a: leg, b: foot, r: 0.085, g: 'leg' });
    }
    this.shapes = S; this.center = sp.clone();
    return S;
  }
  // تقاطع شعاع مع أحجام الإصابة: يرجع { t, group, point } أو null
  raycast(o, d, maxT) {
    if (!this.shapes) return null;
    // فحص سريع بكرة محيطة
    _cv.copy(this.center).sub(o); const tc = _cv.dot(d);
    if (tc < -1.3 || tc > maxT + 1.3) return null;
    if (_cv.lengthSq() - tc * tc > 1.5 * 1.5) return null;
    let best = null;
    for (const s of this.shapes) {
      let t;
      if (!s.b) t = raySphere(o, d, s.a, s.r); else t = rayCapsule(o, d, s.a, s.b, s.r);
      if (t !== null && t > 0 && t < maxT && (!best || t < best.t)) best = { t, group: s.g };
    }
    if (best) best.point = o.clone().addScaledVector(d, best.t);
    return best;
  }
  dispose() {
    if (this.root.parent) this.root.parent.remove(this.root);
    this.blob.geometry.dispose(); this.blob.material.dispose();
  }
}

function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - cc; if (disc < 0) return null;
  const t = -b - Math.sqrt(disc); return t > 0 ? t : null;
}
// أقرب مسافة بين الشعاع والقطعة ثم تقدير نقطة الدخول
function rayCapsule(o, d, a, b, r) {
  const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z;
  const oax = o.x - a.x, oay = o.y - a.y, oaz = o.z - a.z;
  const baba = bax * bax + bay * bay + baz * baz, bard = bax * d.x + bay * d.y + baz * d.z, baoa = bax * oax + bay * oay + baz * oaz;
  const rdoa = d.x * oax + d.y * oay + d.z * oaz, oaoa = oax * oax + oay * oay + oaz * oaz;
  const A = baba - bard * bard, B = baba * rdoa - baoa * bard, Cc = baba * oaoa - baoa * baoa - r * r * baba;
  const h = B * B - A * Cc;
  if (h >= 0 && A > 1e-9) {
    const t = (-B - Math.sqrt(h)) / A; const y = baoa + t * bard;
    if (y > 0 && y < baba) return t > 0 ? t : null;
    // الطرفان الكرويان
    const c = y <= 0 ? a : b; return raySphere(o, d, c, r);
  }
  return null;
}
