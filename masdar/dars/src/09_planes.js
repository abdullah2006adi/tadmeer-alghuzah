// ===================== الطائرات (مجسمات تريبو) واللوحات المعلّقة بالسلاسل =====================
const JET_S = 15.5;            // مقياس الطائرة: عرض الجناحين ≈ 13.3 متراً
const BW = 6.1, BH = BW * 0.49; // عرض اللوحة وارتفاع إطارها
const HANG = -1.05, DROP = 1.75; // نقطة التعليق تحت الجناح، وطول السلسلة
const UNDER = 6.1; // ما ينزل تحت مركز الطائرة: السلاسل واللوحات
const TXW = 768, TXH = 352;
const _pa = new V3(), _pb = new V3(), _pc = new V3(), _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pi = new THREE.Matrix4();
const Planes = {
  list: [], falling: [], wrecks: [], chunks: [], spawnT: 0, nid: 0,
  init(scene) {
    this.scene = scene;
    const shade = (root, rough) => root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      const m = o.material; m.envMapIntensity = 1.5; if (rough) { m.roughness = rough; m.metalness = 0.35; }
      for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = MAX_ANISO;
    });
    this.jet = Assets.jet; shade(this.jet);
    // إضاءة ذاتية خفيفة من ألوان المجسم نفسه: بطن الطائرة يبقى واضحاً وهي فوق اللاعب
    const grade = 'diffuseColor.rgb = mix(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * vec3(1.06, 0.88, 0.62), diffuseColor.rgb, 0.42) * 0.86;';
    this.jet.traverse((o) => { if (o.isMesh) { const m = o.material; m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.05; m.envMapIntensity = 0.95; m.roughness = 0.62; m.metalness = 0.2; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + grade); }; m.customProgramCacheKey = () => 'jet'; } }); this.grade = grade;
    this.board = Assets.board; shade(this.board);
    this.board.traverse((o) => { if (o.isMesh) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0.08; } });
    this.textGeo = new THREE.PlaneGeometry(BW * 0.865, BW * 0.865 * TXH / TXW);
    // حلقة سلسلة واحدة تتكرر
    const link = new THREE.TorusGeometry(0.085, 0.028, 6, 12); link.scale(1, 1.55, 1); this.linkGeo = link;
    this.linkMat = new THREE.MeshStandardMaterial({ color: 0x8a5a3c, metalness: 0.85, roughness: 0.42, envMapIntensity: 1.6 });
    this.splitJet();
    // مواضع الإطلاق بإحداثيات الطائرة (مقدمة الجناحين)
    this.guns = [new V3(-3.8, -0.8, 2.9), new V3(3.8, -0.8, 2.9)];
  },
  // أجزاء الطائرة الأربعة (البدن، الجناحان، الذيل): تنفصل عند التحطم، والحواف متعرّجة كالمعدن الممزق
  splitJet() {
    this.partGeo = {}; const v = new V3(); let mesh; this.jet.updateMatrixWorld(true); this.jet.traverse((o) => { if (o.isMesh) mesh = o; });
    const g = mesh.geometry, P = g.attributes.position, I = g.index.array, L = { body: [], wl: [], wr: [], tail: [] }, X = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld).multiplyScalar(JET_S); X[i * 3] = v.x; X[i * 3 + 1] = v.y; X[i * 3 + 2] = v.z; }
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = (X[a] + X[b] + X[c]) / 3, z = (X[a + 2] + X[b + 2] + X[c + 2]) / 3, j = Math.sin(z * 4.1) * 0.16 + Math.sin(z * 9.7 + 1) * 0.09, k = Math.sin(x * 5.3) * 0.2 + Math.sin(x * 11 + 2) * 0.1;
      const n = z < -4.6 + k ? 'tail' : x > 2.05 + j ? 'wr' : x < -2.05 - j ? 'wl' : 'body'; L[n].push(I[i], I[i + 1], I[i + 2]);
    }
    for (const n in L) { const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new (P.count > 65535 ? Uint32Array : Uint16Array)(L[n]), 1)); this.partGeo[n] = q; }
    this.jetMesh = mesh; this.partAt = { wl: new V3(-4.2, -0.1, -2.2), wr: new V3(4.2, -0.1, -2.2), tail: new V3(0, 0.2, -6.9), body: new V3(0, -0.1, 0.6) };
  },
  // خامة طائرة تحترق: سواد يزحف على الدهان بنقش عشوائي، وحوافه جمر متوهّج
  burnMaterial() {
    const m = this.jetMesh.material.clone(); m.side = THREE.DoubleSide; const u = { value: 0 }, ash = { value: 0 }; m.userData.burn = u; m.userData.ash = ash;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uBurn = u; sh.uniforms.uAsh = ash; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + this.grade).replace('#include <common>', '#include <common>\nuniform float uBurn, uAsh; varying vec3 vOP;\nfloat bh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }\nfloat bn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat bq = bn(vOP * 9.0) * 0.55 + bn(vOP * 24.0) * 0.3 + bn(vOP * 60.0) * 0.15; float bk = smoothstep(bq - 0.05, bq + 0.12, uBurn * 1.15); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.011, 0.010) * (0.6 + bq), bk); totalEmissiveRadiance *= 1.0 - bk; float be = smoothstep(0.055, 0.0, abs(uBurn * 1.15 - bq)) * step(0.02, uBurn) * (1.0 - smoothstep(0.92, 1.0, uBurn)); totalEmissiveRadiance += vec3(2.1, 0.42, 0.04) * be * be * (0.3 + bn(vOP * 90.0)); if (uAsh > 0.0) { float as = 0.16 + uAsh * 0.74; if (bq < as) discard; totalEmissiveRadiance += vec3(3.4, 0.8, 0.09) * smoothstep(0.075, 0.0, bq - as); }');
    }; m.customProgramCacheKey = () => 'jetburn2'; return m;
  },
  reset() {
    for (const p of this.list) this.disposePlane(p);
    for (const f of this.falling) this.disposeFall(f);
    for (const w of this.wrecks) this.disposeWreck(w); for (const c of this.chunks) this.scene.remove(c.o);
    this.list = []; this.falling = []; this.wrecks = []; this.chunks = []; this.spawnT = 0.9;
  },
  disposePlane(p) {
    this.scene.remove(p.group);
    for (const b of p.boards) { b.chain.dispose(); if (b.attached) { b.tex.dispose(); b.text.material.dispose(); } }
    if (p.engine) p.engine.stop(); if (p.fall) p.fall.stop();
  },
  disposeFall(f) { this.scene.remove(f.o); f.b.tex.dispose(); f.b.text.material.dispose(); },
  // لوحة الجواب: خلفية بيضاء بزوايا مشطوفة كالمجسم، وإطار بلون الخيار
  makeBoardTexture(opt, color) {
    const c = cnv(TXW, TXH), x = c.getContext('2d'), k = 46;
    const path = (m) => { x.beginPath(); x.moveTo(k + m * 0.4, m); x.lineTo(TXW - k - m * 0.4, m); x.lineTo(TXW - m, k + m * 0.4); x.lineTo(TXW - m, TXH - k - m * 0.4); x.lineTo(TXW - k - m * 0.4, TXH - m); x.lineTo(k + m * 0.4, TXH - m); x.lineTo(m, TXH - k - m * 0.4); x.lineTo(m, k + m * 0.4); x.closePath(); };
    path(0); x.fillStyle = color; x.fill(); path(18); x.fillStyle = '#fffdf6'; x.fill();
    const text = optText(opt), pic = opt.e || '';
    if (pic && !text) { x.font = `190px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(pic, TXW / 2, TXH / 2 + 8); }
    else {
      const y0 = 26;
      const fit = fitText(x, text, TXW - 84, TXH - y0 - 30, 140, 20, 900);
      drawCenteredLines(x, fit, TXW / 2, (y0 + TXH - 30) / 2, '#16202c');
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO;
    return { c, x, tex };
  },
  heightAt(x, z) {
    let h = 0;
    for (const c of WORLD.colliders) {
      if (c.tag === 'invisible' || c.cyl || c.maxY < 2.5) continue;
      if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.maxY > h) h = c.maxY;
    }
    return h;
  },
  // أقل ارتفاع يجعل اللوحات كلها ظاهرة من موقع اللاعب (نفحص خطاً لكل طرف من الصف)
  clearAlt(hx, hz, n) {
    const e = Player.pos, eye = 1.6; let need = 0;
    const dx = hx - e.x, dz = hz - e.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L;
    const W = ((n || 3) * (BW + 0.35)) / 2 + 0.6;
    for (const off of [-W, -W * 0.66, -W * 0.33, 0, W * 0.33, W * 0.66, W]) for (let i = 1; i <= 22; i++) {
      const t = i / 21, x = e.x + (dx + rx * off) * t, z = e.z + (dz + rz * off) * t, h = this.heightAt(x, z);
      if (h > 0) need = Math.max(need, eye + (h + 0.6 - eye) / t);
    }
    return need;
  },
  chooseHover(diff, out, nearTheta) {
    const c = WORLD.playCenter; let best = null;
    const view = Math.atan2(-Math.sin(Player.yaw), Math.cos(Player.yaw)); // جهة نظر اللاعب
    for (let k = 0; k < 70; k++) {
      const th = nearTheta != null && k % 2 ? nearTheta + (Math.random() < 0.5 ? -1 : 1) * rand(22, 60) * DEG : view + rand(-1, 1) * (k % 3 ? 85 : 180) * DEG;
      const d = rand(diff.hoverDist[0], diff.hoverDist[1]) * (Touch.enabled ? 0.88 : 1);
      const base = rand(diff.hoverAlt[0], diff.hoverAlt[1]);
      const hx = Player.pos.x * 0.6 + c.x * 0.4 + Math.sin(th) * d, hz = Player.pos.z * 0.6 + c.z * 0.4 - Math.cos(th) * d;
      const alt = Math.max(base, this.clearAlt(hx, hz) + UNDER);
      const dev = Math.abs(Math.atan2(Math.sin(th - view), Math.cos(th - view)));
      const score = -(alt - base) * 1.7 - d * 0.5 - dev * 2.2 - (alt > 15 ? 30 : 0) + rand(0, 3);
      if (!best || score > best.score) best = { score, th, x: hx, z: hz, alt: Math.min(alt, 22) };
    }
    out.set(best.x, best.alt, best.z);
    return best.th;
  },
  spawn(q) {
    const diff = Game.diff, n = q.opts.length;
    const p = {
      id: ++this.nid, q, n, correct: q.a, answered: false, tried: [], state: 'enter', t: 0, age: 0, bank: 0, yaw: 0,
      pos: new V3(), prev: new V3(), vel: new V3(), acc: 0, plat: 0,
      fireT: diff.firstFire, burstLeft: 0, burstT: 0, chargeT: 0, gunIdx: 0,
      rocketT: diff.rocketEvery ? randRange(diff.rocketEvery) + 6 : Infinity, relocT: randRange(diff.relocate) + 3, events: [], jolt: new V3(), joltV: new V3(), smokeT: 0, hurt: 0,
    };
    p.H = new V3(); p.theta = this.chooseHover(diff, p.H); p.Hfrom = p.H.clone(); p.Hto = p.H.clone();
    const radial = new V3(Math.sin(p.theta), 0, -Math.cos(p.theta)), tangent = new V3(Math.cos(p.theta), 0, Math.sin(p.theta));
    p.S = p.H.clone().addScaledVector(radial, rand(70, 90)).addScaledVector(tangent, (Math.random() < 0.5 ? -1 : 1) * rand(25, 45)).add(new V3(0, rand(8, 18), 0));
    p.enterDur = rand(2.2, 2.7); p.pos.copy(p.S); p.prev.copy(p.S);
    const group = new THREE.Group(); p.group = group;
    p.body = new THREE.Group(); const jet = this.jet.clone(true); jet.scale.setScalar(JET_S); jet.position.set(0, -0.14 * JET_S, -0.1 * JET_S); p.body.add(jet); p.jet = jet; group.add(p.body);
    const gap = BW + 0.35;
    p.boards = q.opts.map((o, i) => {
      const col = OPT_COLORS[i % 3], bx = ((n - 1) / 2 - i) * gap; // الخيار الأول في أقصى اليمين
      const pivot = new THREE.Group(); pivot.position.set(bx, HANG, 0.4); group.add(pivot);
      const node = new THREE.Group(); node.position.y = -DROP - BH; pivot.add(node);
      const frame = this.board.clone(true); frame.scale.set(BW, BW, BW * 0.55); node.add(frame);
      const bt = this.makeBoardTexture(o, col);
      const text = new THREE.Mesh(this.textGeo, new THREE.MeshBasicMaterial({ map: bt.tex, transparent: true, toneMapped: false, fog: false }));
      text.position.set(0, BW * 0.25, BW * 0.055); text.renderOrder = 3; node.add(text);
      // سلسلتان من الحلقتين العلويتين إلى نقطة أقرب إلى جسم الطائرة
      const L = 9, chain = new THREE.InstancedMesh(this.linkGeo, this.linkMat, L * 2); chain.frustumCulled = false;
      for (let s = 0; s < 2; s++) {
        _pa.set((s ? 1 : -1) * BW * 0.27, -DROP + 0.12, 0.05);
        _pb.set(clamp((s ? 1 : -1) * 0.5 + (bx ? -Math.sign(bx) * 1.35 : 0), -3, 3), 0.25, -0.3);
        const dir = _pc.subVectors(_pb, _pa), len = dir.length(); dir.normalize(); _pq.setFromUnitVectors(new V3(0, 1, 0), dir);
        for (let k = 0; k < L; k++) {
          const u = (k + 0.5) / L, sc = len / L / 0.205;
          _pm.compose(new V3().lerpVectors(_pa, _pb, u), _pq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), k % 2 ? Math.PI / 2 : 0)), new V3(1, sc, 1));
          chain.setMatrixAt(s * L + k, _pm);
        }
      }
      pivot.add(chain);
      return Object.assign(bt, { i, col, pivot, node, text, chain, hp: diff.boardHP, attached: true, swing: 0, sv: 0, tilt: 0, tv: 0, shake: 0 });
    });
    group.position.copy(p.pos); this.scene.add(group);
    p.engine = SFX.engine(p.pos);
    p.k = Game.k; this.list.push(p); HUD.addQuestion(p);
    return p;
  },
  boardWorld(p, i) { p.group.updateMatrixWorld(true); return p.boards[i].text.getWorldPosition(new V3()); },
  centerWorld(p) { return p.group.getWorldPosition(new V3()); },
  current() { return this.list.find((p) => !p.answered && (p.state === 'enter' || p.state === 'hover')); },
  update(dt, real = dt) {
    const diff = Game.diff, cam = Game.camera;
    if (Game.state === 'playing' && !this.current()) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { const q = Game.nextQuestion(); if (q) this.spawn(q); this.spawnT = 1.5; }
    }
    const camRight = _pa.setFromMatrixColumn(cam.matrixWorld, 0).clone();
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt; p.age += dt; p.prev.copy(p.pos); if (p.state === 'enter' || p.state === 'hover') p.prev.y -= p.lift || 0;
      for (let k = p.events.length - 1; k >= 0; k--) { const ev = p.events[k]; ev.t -= dt; if (ev.t <= 0) { p.events.splice(k, 1); ev.fn(); } }
      if (p.state === 'enter') {
        const k = Math.min(1, p.t / p.enterDur);
        p.pos.lerpVectors(p.S, this.hoverTarget(p, diff), easeOutCubic(k)); p.pos.y += Math.sin(k * Math.PI) * 3;
        if (k >= 1) { p.state = 'hover'; p.t = 0; }
        if (k > 0.55 && !p.answered && Game.state === 'playing' && Player.alive) this.updateFiring(p, dt, diff);
      } else if (p.state === 'hover') {
        p.relocT -= dt;
        if (p.relocT <= 0 && !p.answered) { p.relocT = randRange(diff.relocate) + 3; p.Hfrom.copy(p.H); p.theta = this.chooseHover(diff, p.Hto, p.theta); p.relocK = 0; }
        if (p.relocK != null && p.relocK < 1) { p.relocK = Math.min(1, p.relocK + dt / 3.6); p.H.lerpVectors(p.Hfrom, p.Hto, easeInOut(p.relocK)); }
        p.pos.copy(this.hoverTarget(p, diff));
        if (!p.answered && Game.state === 'playing' && Player.alive) this.updateFiring(p, dt, diff);
      } else if (p.state === 'leave') {
        const out = p.pos.clone().sub(cam.position).setY(0).normalize();
        p.vel.addScaledVector(out, 24 * dt).add(new V3(0, 9 * dt, 0)); p.pos.addScaledVector(p.vel, dt);
        if (p.t > 4.5) { this.disposePlane(p); this.list.splice(i, 1); continue; }
      } else if (p.state === 'dying') { if (this.stepDying(p, dt)) { this.disposePlane(p); this.list.splice(i, 1); continue; } }
      if (dt > 0 && p.state !== 'leave' && p.state !== 'dying') p.vel.subVectors(p.pos, p.prev).divideScalar(dt);
      // إن حجب مبنى أي لوحة عن اللاعب (لأنه تحرّك أو تحرّكت الطائرة) ترتفع حتى تظهر كلها
      if (p.state === 'enter' || p.state === 'hover') {
        p.liftT = (p.liftT || 0) - dt;
        if (p.liftT <= 0) { p.liftT = 0.2; p.liftW = clamp(this.clearAlt(p.pos.x, p.pos.z, p.n) + UNDER - p.pos.y, 0, 16); if (p.lift == null) p.lift = p.liftW;
          // مبنى عالٍ قريب من اللاعب: الأفضل أن تنتقل الطائرة إلى جهة مكشوفة بدل أن ترتفع بعيداً
          p.badT = p.liftW > 3.5 ? (p.badT || 0) + 0.2 : 0;
          if (p.badT > 0.6 && p.state === 'hover' && !(p.relocK < 1)) { p.badT = -2; p.Hfrom.copy(p.H); p.theta = this.chooseHover(diff, p.Hto); p.relocK = 0; p.relocT = randRange(diff.relocate) + 3; }
        }
        p.lift = damp(p.lift, p.liftW, p.liftW > p.lift ? 3.2 : 0.7, dt); p.pos.y += p.lift;
      }
      const lateral = p.vel.dot(camRight);
      if (dt > 0) { p.acc = damp(p.acc, clamp((lateral - p.plat) / dt, -14, 14), 5, dt); p.plat = lateral; }
      p.group.position.copy(p.pos); if (p.state === 'dying') continue; p.group.lookAt(cam.position);
      p.joltV.addScaledVector(p.jolt, -60 * dt).multiplyScalar(Math.exp(-5 * dt)); p.jolt.addScaledVector(p.joltV, dt);
      if (p.hurt > 0) this.trail(p.pos, p.vel, dt, p, 0.32 * p.hurt, false);
      // الطائرة تميل وتلتفّ مع حركتها، واللوحات تبقى مواجهة للاعب وتتأرجح
      p.bank = damp(p.bank, clamp(-lateral * 0.06, -0.5, 0.5) + Math.sin(p.age * 0.9) * 0.03, 3.5, dt);
      const yawT = p.state === 'leave' ? Math.PI * 0.85 : clamp(lateral * 0.07, -0.75, 0.75) + Math.sin(p.age * 0.55 + p.id) * 0.16;
      p.yaw = damp(p.yaw, yawT, p.state === 'leave' ? 1.6 : 2.4, dt);
      p.body.rotation.set(0.13 + Math.sin(p.age * 1.05 + p.id) * 0.03 + p.jolt.x, p.yaw + p.jolt.y, p.bank + p.jolt.z, 'YXZ');
      for (const b of p.boards) {
        b.sv += (-b.swing * 9 - b.sv * 1.6 - p.acc * 0.55 + Math.sin(p.age * 1.3 + b.i * 1.7) * 0.22) * dt; b.swing = clamp(b.swing + b.sv * dt, -0.3, 0.3);
        b.tv += (-b.tilt * 14 - b.tv * 2.2) * dt; b.tilt = clamp(b.tilt + b.tv * dt, -0.6, 0.6);
        b.pivot.rotation.set(b.tilt, 0, b.swing);
      }
      if (p.engine) p.engine.update(p.pos.x, p.pos.y, p.pos.z, p.vel.length());
    }
    this.updateChunks(dt); this.updateWrecks(real);
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i]; f.t += dt; f.vel.y -= 9.8 * dt; f.o.position.addScaledVector(f.vel, dt); const F = WORLD.floorAt && !f.flat ? f.f = this.under(f.o.position, f.vel) : f.f || 0;
      f.o.rotation.x += f.av.x * dt; f.o.rotation.y += f.av.y * dt; f.o.rotation.z += f.av.z * dt;
      if (f.o.position.y < F + 0.35 && f.vel.y < 0) { if (!f.hit) { f.hit = true; SFX.metal(f.o.position, 0.7); const q = f.o.position.clone().setY(F + 0.05); FX.sparks(q, 12, null, 5); for (let k = 0; k < 7; k++) FX.puffs.spawn({ x: q.x + rand(-2, 2), y: F + 0.2, z: q.z + rand(-1, 1), vx: rand(-2.5, 2.5), vy: rand(0.4, 1.4), vz: rand(-2.5, 2.5), s0: 0.6, s1: rand(2, 3.4), life: rand(0.9, 1.7), c: [0.38, 0.31, 0.22], a: 0.5, drag: 2 }); }
        f.o.position.y = F + 0.35; f.vel.set(f.vel.x * 0.35, Math.abs(f.vel.y) * 0.24, f.vel.z * 0.35); f.av.multiplyScalar(0.4); if (f.vel.y < 0.6) { f.vel.set(0, 0, 0); f.av.set(0, 0, 0); f.flat = 1; } }
      if (f.flat) { f.vel.y = 0; f.o.position.y = F + 0.35; f.o.quaternion.slerp(_flatQ, Math.min(1, dt * 7)); }
      if (f.hit || f.t > 5) f.lie = (f.lie || 0) + dt; const left = this.GONE - (f.lie || 0); if (left < 0.45) { if (!f.end) { f.end = f.o.scale.x; this.vanish(f.o.position, 0.7); } f.o.scale.setScalar(f.end * clamp(left / 0.45, 0.001, 1)); } if (left <= 0) { this.disposeFall(f); this.falling.splice(i, 1); }
    }
  },
  hoverTarget(p, diff) {
    const mv = diff.planeMove, radial = _pb.set(Math.sin(p.theta), 0, -Math.cos(p.theta)), tangent = _pc.set(Math.cos(p.theta), 0, Math.sin(p.theta));
    return _v4.copy(p.H).addScaledVector(tangent, Math.sin(p.age * 0.5 * mv + p.id) * 2.6 * mv).addScaledVector(radial, Math.sin(p.age * 0.31 + p.id * 2) * 1.0).add(_v3.set(0, Math.sin(p.age * 1.05 + p.id) * 0.45, 0));
  },
  gunW(p, k) { p.group.updateMatrixWorld(); return this.guns[k].clone().applyMatrix4(p.body.matrixWorld); },
  updateFiring(p, dt, diff) {
    if (p.burstLeft > 0) {
      p.burstT -= dt;
      while (p.burstT <= 0 && p.burstLeft > 0) {
        p.burstT += diff.burstGap; p.burstLeft--; const gi = p.gunIdx++ % 2, from = this.gunW(p, gi);
        // أول الرشقة أمام اللاعب ثم تقترب منه: يرى خط الغبار يزحف نحوه فيتحرك
        const walk = p.burstLeft / diff.burst; Projectiles.fireAtPlayer(from, diff.bulletSpeed, diff.bulletDmg, diff.spread * (0.7 + walk * 1.1), diff.lead, 'bullet', walk * diff.walk); FX.planeFlash(from, 3.4); SFX.planeGun(from, diff.burstGap); p.joltV.x += 0.10;
      }
      return;
    }
    p.fireT -= dt; if (p.fireT <= 0) { p.fireT = randRange(diff.fireInterval); p.burstLeft = diff.burst; p.burstT = 0; }
    p.rocketT -= dt;
    if (p.rocketT <= 0 && p.state === 'hover') { p.rocketT = randRange(diff.rocketEvery); const from = this.gunW(p, randInt(0, 1)); from.y -= 0.5; Projectiles.fireAtPlayer(from, 19, diff.rocketDmg, diff.spread * 1.1, diff.lead * 0.6, 'rocket'); SFX.rocket(from); FX.planeFlash(from, 2.4); }
  },
  leave(p) { if (p.state === 'leave' || p.state === 'dying') return; p.state = 'leave'; p.t = 0; p.vel.set(0, 2, 0); },
  // ===== إصابة اللوحات والطائرة =====
  raycast(o, d, maxT, wide = 0) {
    let best = null;
    const pad = wide || (Touch.enabled ? 0.28 : 0.1); // هامش بسيط حول اللوحة، أوسع قليلاً على شاشات اللمس
    for (const p of this.list) {
      if ((p.state !== 'enter' && p.state !== 'hover') || p.answered) continue;
      p.group.updateMatrixWorld(true);
      for (const b of p.boards) {
        if (!b.attached) continue;
        _pi.copy(b.text.matrixWorld).invert(); const lo = _pa.copy(o).applyMatrix4(_pi), ld = _pb.copy(d).transformDirection(_pi);
        if (ld.z > -1e-4) continue;
        const t = -lo.z / ld.z; if (t < 0 || t > maxT || (best && t > best.t)) continue;
        const x = lo.x + ld.x * t, y = lo.y + ld.y * t;
        if (Math.abs(x) > BW / 2 + pad || Math.abs(y) > BH / 2 + pad) continue;
        const w = BW * 0.865, h = w * TXH / TXW;
        best = { part: 'board', board: b.i, u: clamp(x / w + 0.5, 0.03, 0.97), v: clamp(0.5 - y / h, 0.05, 0.95), t, plane: p, point: o.clone().addScaledVector(d, t) };
      }
      // جسم الطائرة: صندوق للجسم وصندوق للجناحين
      _pi.copy(p.body.matrixWorld).invert(); const lo = _pa.copy(o).applyMatrix4(_pi), ld = _pb.copy(d).transformDirection(_pi);
      for (const [hx, y0, y1, z0, z1] of this.BOX) {
        let t0 = 0, t1 = maxT, ok = true;
        for (const [a, da, mn, mx] of [[lo.x, ld.x, -hx, hx], [lo.y, ld.y, y0, y1], [lo.z, ld.z, z0, z1]]) {
          if (Math.abs(da) < 1e-6) { if (a < mn || a > mx) ok = false; continue; }
          let u0 = (mn - a) / da, u1 = (mx - a) / da; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
        }
        if (ok && t0 <= t1 && (!best || t0 < best.t)) best = { part: 'body', t: t0, plane: p, point: o.clone().addScaledVector(d, t0) };
      }
    }
    return best;
  },
  onBullet(hit, dmg) {
    const p = hit.plane;
    if (hit.part === 'body') { FX.sparks(hit.point, 11, null, 7); FX.puffs.spawn({ x: hit.point.x, y: hit.point.y, z: hit.point.z, vy: 0.6, s0: 0.25, s1: 1.1, life: 0.7, c: [0.12, 0.115, 0.11], a: 0.5, h: 0.6, hd: 0.08 }); p.joltV.z += rand(-0.25, 0.25); SFX.hitBody(); HUD.hitMarker(''); return; }
    const b = p.boards[hit.board], x = b.x, hx = hit.u * TXW, hy = hit.v * TXH, R = 24;
    const g = x.createRadialGradient(hx, hy, 0, hx, hy, R);
    g.addColorStop(0, 'rgba(8,8,10,1)'); g.addColorStop(0.4, 'rgba(22,20,18,0.95)'); g.addColorStop(0.65, 'rgba(90,80,70,0.55)'); g.addColorStop(1, 'rgba(90,80,70,0)');
    x.fillStyle = g; x.beginPath(); x.arc(hx, hy, R, 0, 7); x.fill();
    x.strokeStyle = 'rgba(25,25,30,0.75)'; x.lineWidth = 2.4;
    for (let k = 0; k < 6; k++) { const a = rand(0, 7); let px = hx, py = hy; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 4; j++) { px += Math.cos(a + rand(-0.5, 0.5)) * rand(10, 22); py += Math.sin(a + rand(-0.5, 0.5)) * rand(10, 22); x.lineTo(px, py); } x.stroke(); }
    b.tex.needsUpdate = true; b.tv -= 1.5; b.sv += (0.5 - hit.u) * 1.6;
    FX.sparks(hit.point, 12, null, 6); for (let k = 0; k < 4; k++) FX.bit(hit.point, new V3(rand(-3, 3), rand(-1, 3), rand(-3, 3)), rand(0.05, 0.12), 0.9);
    FX.puffs.spawn({ x: hit.point.x, y: hit.point.y, z: hit.point.z, vy: 0.4, s0: 0.2, s1: 0.9, life: 0.5, c: [0.5, 0.49, 0.46], a: 0.45 });
    SFX.boardHit(); HUD.hitMarker('head');
    b.hp -= dmg; if (b.hp <= 0) this.answer(p, hit.board);
  },
  markBoard(p, i, good) {
    const b = p.boards[i], x = b.x, cx = TXW / 2, cy = TXH / 2;
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = good ? 'rgba(40,200,90,0.45)' : 'rgba(230,50,40,0.45)'; x.fillRect(0, 0, TXW, TXH);
    x.lineWidth = 26; x.strokeStyle = good ? '#1f9d4a' : '#d7261e'; x.lineCap = 'round'; x.beginPath();
    if (good) { x.moveTo(cx - 90, cy); x.lineTo(cx - 22, cy + 64); x.lineTo(cx + 105, cy - 72); } else { x.moveTo(cx - 75, cy - 75); x.lineTo(cx + 75, cy + 75); x.moveTo(cx + 75, cy - 75); x.lineTo(cx - 75, cy + 75); }
    x.stroke(); x.globalCompositeOperation = 'source-over'; b.tex.needsUpdate = true;
  },
  detachBoard(p, i, extra) {
    const b = p.boards[i]; if (!b.attached) return; b.attached = false;
    const o = b.node; this.scene.attach(o); // تسقط اللوحة وحدها وتبقى السلسلة معلّقة
    this.falling.push({ o, b, t: 0, vel: p.vel.clone().multiplyScalar(0.3).add(extra || new V3(rand(-1, 1), 1.2, rand(-1, 1))), av: new V3(rand(-2, 2), rand(-1.2, 1.2), rand(-2.2, 2.2)) });
  },
  answer(p, i) {
    if (p.answered || p.tried.includes(i)) return;
    const ok = i === p.correct, at = this.boardWorld(p, i); p.tried.push(i); this.markBoard(p, i, ok); HUD.markAnswer(p, i, ok);
    if (ok) { p.answered = true; HUD.resolveQuestion(p, true); p.events.push({ t: 0.18, fn: () => this.kill(p, at, false) }); Game.onCorrect(p); }
    else {
      const side = Math.sign(p.boards[i].pivot.position.x) || (Math.random() < 0.5 ? -1 : 1); p.joltV.z += side * 1.1; p.joltV.x += 0.5;
      p.events.push({ t: 0.3, fn: () => { this.detachBoard(p, i, null); FX.sparks(this.centerWorld(p), 8, null, 5); } });
      p.fireT = Math.max(p.fireT, 1.8); Game.onWrong(p, i); if (p.tried.length >= p.n - 1) this.lose(p); // لم يبق إلا الصحيح: يُكشف الجواب وتنصرف الطائرة
    }
  },
  // ===== إسقاط الطائرة: انفجار في الهواء، ثم سقوط باللهب والدخان، ثم ارتطام وانفجار =====
  toParts(p) {
    p.mat = this.burnMaterial(); const m = this.jetMesh; p.parts = {}; const hold = new THREE.Group(); hold.position.copy(p.jet.position); hold.scale.copy(p.jet.scale); p.body.add(hold); p.body.remove(p.jet); this.jet.updateMatrixWorld(true);
    for (const n in this.partGeo) { const q = new THREE.Mesh(this.partGeo[n], p.mat); q.matrixAutoUpdate = false; q.matrix.copy(m.matrixWorld); q.frustumCulled = false; hold.add(q); p.parts[n] = q; }
  },
  breakOff(p, n, vel, spin) {
    const q = p.parts[n]; if (!q) return null; delete p.parts[n]; p.group.updateMatrixWorld(true); const c = this.partAt[n].clone().applyMatrix4(p.body.matrixWorld), o = new THREE.Group(); o.position.copy(c); p.body.getWorldQuaternion(o.quaternion); this.scene.add(o); o.updateMatrixWorld(true); q.matrix.decompose(q.position, q.quaternion, q.scale); q.matrixAutoUpdate = true; o.attach(q); q.updateMatrix();
    const k = { o, n, vel, spin, t: 0, heat: 1, rest: false, mat: p.mat, tt: 0 }; this.chunks.push(k); return k;
  },
  kill(p, at, nade) {
    if (p.state === 'dying') return; const c = this.centerWorld(p), away = c.clone().sub(Player.pos).setY(0).normalize(), sideV = new V3(-away.z, 0, away.x), side = Math.random() < 0.5 ? -1 : 1;
    if (p.engine) { p.engine.stop(); p.engine = null; } this.toParts(p); p.state = 'dying'; p.t = 0; p.hurt = 0; p.mat.userData.burn.value = 0.12;
    const s = nade ? 1.25 : 0.95, e = nade ? at.clone().lerp(c, 0.35) : c.clone().lerp(at, 0.3); if (nade) FX.after(0.13, () => { const q = this.centerWorld(p); FX.airburst(q, 1.2); SFX.jetBoom(q); }); else { FX.airburst(e, s); SFX.jetBoom(e); }
    if (!nade) FX.after(0.16, () => { const q = c.clone().add(new V3(rand(-2, 2), 0.4, rand(-2, 2))); FX.airburst(q, 0.6); });
    // تتطاير اللوحات بعيداً عن مركز الانفجار
    p.boards.forEach((b, k) => { if (!b.attached) return; const d = this.boardWorld(p, k).sub(e).normalize(); this.detachBoard(p, k, d.multiplyScalar(nade ? 9 : 5).add(new V3(0, nade ? 4 : 2.5, 0)).addScaledVector(away, 2)); });
    p.vel.copy(away).multiplyScalar(nade ? rand(6.5, 8.5) : rand(5.5, 7.5)).addScaledVector(sideV, side * rand(2, 5)).add(new V3(0, nade ? 5.2 : 4.2, 0)); p.rollV = side * (nade ? rand(1.5, 2.2) : rand(0.7, 1.3)); p.pitchV = 0.12; p.rot0 = p.body.rotation.clone(); p.fall = SFX.falling(p.pos); if (WORLD.floorAt) this.aimFall(p, away, nade);
    // القنبلة تقتلع الجناح الأقرب إليها في الهواء
    if (nade) { const l = p.group.worldToLocal(at.clone()), w = l.x > 0 ? 'wr' : 'wl'; this.breakOff(p, w, p.vel.clone().multiplyScalar(0.6).addScaledVector(sideV, (w === 'wr' ? 1 : -1) * 4).add(new V3(0, 5, 0)), new V3(rand(-3, 3), rand(-4, 4), rand(4, 7) * side)); p.rollV *= 1.25; }
    Game.slow(nade ? 0.55 : 0.35, 0.32);
  },
  // ذيل اللهب والدخان
  trail(pos, vel, dt, o, k, fire = true) {
    o.smokeT = (o.smokeT || 0) - dt; if (o.smokeT > 0) return; o.smokeT = fire ? 0.028 : 0.06; const r = 0.7 * k;
    if (fire) FX.puffs.spawn({ x: pos.x + rand(-r, r), y: pos.y + rand(-r, r), z: pos.z + rand(-r, r), vx: vel.x * 0.3 + rand(-0.6, 0.6), vy: vel.y * 0.2 + rand(0.4, 1.6), vz: vel.z * 0.3 + rand(-0.6, 0.6), s0: rand(1.6, 2.4) * k, s1: rand(4.2, 6.4) * k, life: rand(1.7, 3.0), c: [0.045, 0.042, 0.04], a: 0.92, h: 1.25, hd: rand(0.22, 0.5), drag: 0.9, up: 0.5 });
    else FX.puffs.spawn({ x: pos.x + rand(-r, r), y: pos.y + 0.5 + rand(-r, r), z: pos.z + rand(-r, r), vx: rand(-0.4, 0.4), vy: rand(0.8, 1.8), vz: rand(-0.4, 0.4), s0: 1.4 * k, s1: 5.5 * k, life: rand(1.2, 2), c: [0.09, 0.087, 0.083], a: 0.55, drag: 0.6 });
    if (fire && Math.random() < 0.4) FX.sp.spawn(pos.x, pos.y, pos.z, vel.x * 0.5 + rand(-4, 4), vel.y * 0.5 + rand(-2, 4), vel.z * 0.5 + rand(-4, 4), rand(0.4, 0.9), 0.013);
  },
  stepDying(p, dt) {
    p.vel.y -= 9.8 * dt; p.pos.addScaledVector(p.vel, dt); p.bank += p.rollV * dt; p.pitchV += dt * 0.34; p.mat.userData.burn.value = Math.min(0.72, 0.12 + p.t * 0.34); p.group.position.copy(p.pos);
    const pitch = Math.min(0.95, p.rot0.x + p.t * p.pitchV); p.body.rotation.set(pitch, p.yaw + p.t * p.rollV * 0.35, p.bank, 'YXZ'); this.trail(p.pos, p.vel, dt, p, 1); if (p.fall) p.fall.update(p.pos, p.vel.length());
    p.popT = (p.popT == null ? 0.55 : p.popT) - dt; if (p.popT <= 0) { p.popT = rand(0.45, 0.8); const q = p.pos.clone().add(new V3(rand(-2.5, 2.5), rand(-0.5, 0.5), rand(-2.5, 2.5))); FX.shot('boomA', q, 2.8, { rot: rand(0, 6), tail: 0.3 }); FX.burst(q, 16, 11); }
    // يرتطم حين تلمس المقدمة الأرض
    if (WORLD.floorAt ? this.touch(p, pitch) : p.pos.y - 6.6 * Math.sin(pitch) < 0.5) { this.crash(p); return true; } return false;
  },
  crash(p) {
    p.group.updateMatrixWorld(true); const g = new V3(0, 0, 4).applyMatrix4(p.body.matrixWorld); if (WORLD.floorAt) this.crashSpot(p, g); else g.setY(0); const mark = FX.groundBlast(g.clone(), 1.1); SFX.jetBoom(g); if (p.fall) { p.fall.stop(); p.fall = null; } p.mat.userData.burn.value = 0.8; const h = p.vel.clone().setY(0);
    for (const n of ['wl', 'wr', 'tail']) this.breakOff(p, n, h.clone().multiplyScalar(rand(0.5, 1.1)).add(new V3(rand(-6, 6), rand(2.5, 5.5), rand(-6, 6))), new V3(rand(-2.5, 2.5), rand(-3, 3), rand(-2.5, 2.5)));
    const b = this.breakOff(p, 'body', h.clone().multiplyScalar(0.75).add(new V3(0, -3, 0)), new V3(-0.8, rand(-0.8, 0.8), rand(-1, 1))); b.main = true;
    this.wrecks.push({ p: g, f: g.y, t: 0, body: b, mat: p.mat, mark, fx: [], end: false }); Game.slow(0.45, 0.4);
  },
  updateChunks(dt) {
    for (let i = this.chunks.length - 1; i >= 0; i--) {
      const c = this.chunks[i], F = WORLD.floorAt && !c.rest ? c.f = this.under(c.o.position, c.vel) : c.f || 0; c.t += dt;
      if (c.rest) { if (c.heat > 0 && (c.heat -= dt * 0.16) > 0.1 && !c.mat.userData.ash.value && Math.random() < dt * 7) FX.puffs.spawn({ x: c.o.position.x + rand(-1, 1), y: F + 0.4, z: c.o.position.z + rand(-1, 1), vy: rand(0.9, 1.8), s0: 0.7, s1: 3, life: 1.9, c: [0.06, 0.057, 0.054], a: 0.6 * c.heat, h: c.heat, hd: 0.3 }); continue; }
      if (c.lie) { c.o.quaternion.slerp(c.lie, 1 - Math.exp(-5.5 * dt)); if (c.o.position.y < F + 0.5 && Math.hypot(c.vel.x, c.vel.z) > 2 && Math.random() < 0.5) FX.sparks(c.o.position, 2, null, 5); if (c.t > 1 && c.o.position.y <= F + 0.46 && Math.abs(c.vel.y) < 1.4 && c.o.quaternion.angleTo(c.lie) < 0.03) { c.rest = true; c.o.position.y = F + 0.45; continue; } }
      c.vel.y -= 12 * dt; c.o.position.addScaledVector(c.vel, dt); c.o.rotation.x += c.spin.x * dt; c.o.rotation.y += c.spin.y * dt; c.o.rotation.z += c.spin.z * dt; if (!c.main && c.t < 2.4) this.trail(c.o.position, c.vel, dt * 0.55, c, 0.55);
      if (c.o.position.y < F + 0.45 && c.vel.y < 0) {
        const hard = -c.vel.y; c.o.position.y = F + 0.45; if (hard > 3) { SFX.metal(c.o.position, Math.min(1, hard / 12)); FX.sparks(c.o.position, 18, null, 8); for (let k = 0; k < 5; k++) FX.puffs.spawn({ x: c.o.position.x, y: F + 0.2, z: c.o.position.z, vx: rand(-3, 3), vy: rand(0.3, 1.5), vz: rand(-3, 3), s0: 0.8, s1: 3, life: 1.3, c: [0.36, 0.29, 0.2], a: 0.5, drag: 2 }); }
        c.vel.set(c.vel.x * 0.6, hard * 0.2, c.vel.z * 0.6); c.spin.multiplyScalar(0.3); if (!c.lie) { const e = new THREE.Euler().setFromQuaternion(c.o.quaternion, 'YXZ'); c.lie = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.n === 'body' ? rand(0.02, 0.1) : rand(-0.12, 0.12), e.y, c.n === 'body' ? rand(-0.3, 0.3) : Math.abs(e.z) > 1.57 ? Math.PI + rand(-0.15, 0.15) : rand(-0.15, 0.15), 'YXZ')); }
      }
    }
  },
  // بعد اكتمال السقوط بخمس ثوانٍ لا يبقى من الطائرة شيء: تخمد النار، ويتآكل الحطام رماداً متوهجاً، ويزول أثر الاحتراق
  GONE: 5,
  updateWrecks(dt) {
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i], p = w.body.o.position, left = this.GONE - (w.t += dt);
      if (!w.fx.length && w.t > 0.9) { w.fx.push(FX.shot('column', new V3(p.x, w.f - 0.2, p.z), 10.5, { op: 1 }), FX.shot('flames', new V3(p.x + 1.4, w.f - 0.12, p.z + 0.8), 6.4, { op: 1 }), FX.shot('flames', new V3(p.x - 1.6, w.f - 0.12, p.z - 0.5), 5, { flip: true })); w.snd = SFX.fire(p); }
      if (w.t > 0.9 && left > 0.7 && Math.random() < dt * 6) FX.sp.spawn(p.x + rand(-1.5, 1.5), w.f + 0.6, p.z + rand(-1, 1), rand(-1, 1), rand(3, 6), rand(-1, 1), rand(0.8, 1.6), 0.01, 1.5, 0.9);
      if (left < 1.1 && !w.end) { w.end = true; this.endWreck(w); }
      if (left < 0.9) { w.mat.userData.ash.value = clamp(1 - left / 0.9, 0.001, 1); if (w.mark) w.mark(clamp(left / 0.9, 0, 1)); if (!w.puff && left < 0.75) { w.puff = true; for (const c of this.chunks) if (c.mat === w.mat) this.vanish(c.o.position, c.main ? 1.5 : 0.9); } }
      if (left <= 0) { for (let k = this.chunks.length - 1; k >= 0; k--) if (this.chunks[k].mat === w.mat) { this.scene.remove(this.chunks[k].o); this.chunks.splice(k, 1); } this.disposeWreck(w); this.wrecks.splice(i, 1); }
    }
  },
  // نفثة دخان خفيفة وجمر متطاير يغطيان لحظة الاختفاء
  vanish(p, k) {
    for (let i = 0; i < 4; i++) FX.puffs.spawn({ x: p.x + rand(-1.2, 1.2) * k, y: p.y + rand(0, 0.7) * k, z: p.z + rand(-1.2, 1.2) * k, vx: rand(-0.5, 0.5), vy: rand(0.7, 1.5), vz: rand(-0.5, 0.5), s0: 0.9 * k, s1: 3 * k, life: rand(0.8, 1.2), c: [0.1, 0.095, 0.09], a: 0.42, drag: 0.8 });
    for (let i = 0; i < 9 * k; i++) FX.sp.spawn(p.x + rand(-1.4, 1.4) * k, p.y + rand(0, 0.6), p.z + rand(-1.4, 1.4) * k, rand(-0.8, 0.8), rand(1, 3.2), rand(-0.8, 0.8), rand(0.5, 1.1), 0.009, 1.2, 0.9);
  },
  endWreck(w) { w.fx.forEach((f) => f.stop()); if (w.snd) { w.snd.stop(); w.snd = null; } },
  disposeWreck(w) { w.fx.forEach((f) => f.kill()); if (w.snd) w.snd.stop(); },
  // ===== القنبلة المساعدة: إن أصابت الطائرة أو انفجرت قريباً منها دمّرتها فوراً، وحُسبت الإجابة صحيحة أياً كانت اللوحة =====
  BOX: [[1.5, -1.2, 1.7, -8, 6.1], [6.6, -1, 0.5, -5.1, 0.7]], // البدن والجناحان بإحداثيات الطائرة
  NEAR: 6, BLAST: 7, FUSE: 5, // بالأمتار من أقرب جزء: خط التصويب، ومدى الانفجار، وصاعق الاقتراب
  // كل طائرة ما زالت في الجو، ومنها التي ضاع سؤالها وهي تنصرف
  inAir(p) { return p.state !== 'dying' && (!p.answered || p.lost); },
  // المسافة بين نقطة وأقرب جزء من الطائرة: البدن أو الجناحان أو لوحة معلّقة
  gap(p, q, fresh = true) {
    if (fresh) p.group.updateMatrixWorld(true); let d = Infinity; const l = _pa;
    for (const b of p.boards) if (b.attached) { b.text.worldToLocal(l.copy(q)); d = Math.min(d, Math.hypot(Math.max(0, Math.abs(l.x) - BW / 2), Math.max(0, Math.abs(l.y) - BH / 2), l.z)); }
    p.body.worldToLocal(l.copy(q)); for (const [hx, y0, y1, z0, z1] of this.BOX) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(l.x) - hx), Math.max(0, y0 - l.y, l.y - y1), Math.max(0, z0 - l.z, l.z - z1)));
    return d;
  },
  // إلى أين تطير القنبلة: ما تحت علامة التصويب، فإن مرّ خط التصويب قريباً من الطائرة فإلى أقرب موضع منها عليه
  nadeTarget(o, d) {
    const h = this.raycast(o, d, 120, 1.1); if (h) { const p = h.plane, on = h.part === 'board' ? p.boards[h.board].node : p.group; return { p, on, board: h.part === 'board' ? h.board : -1, l: on.worldToLocal(h.point.clone()), point: h.point.clone() }; }
    const w = worldRaycast(o, d, 100), end = w ? w.t - 0.3 : 100, q = new V3(); let best = null;
    for (const p of this.list) { if (!this.inAir(p)) continue; p.group.updateMatrixWorld(true); for (let t = 2; t <= end; t += 0.35) { const g = this.gap(p, q.copy(o).addScaledVector(d, t), false); if (g <= this.NEAR && (!best || g < best.g - 0.01)) best = { g, p, t }; } }
    if (!best) return null; const point = o.clone().addScaledVector(d, best.t); return { p: best.p, on: best.p.group, board: -1, l: best.p.group.worldToLocal(point.clone()), point };
  },
  // الهدف يتحرك مع الطائرة حتى تصله القنبلة
  nadePoint(h) { if (!this.inAir(h.p) || !this.list.includes(h.p) || (h.board >= 0 && !h.p.boards[h.board].attached)) return h.point; h.p.group.updateMatrixWorld(true); return h.point = h.on.localToWorld(h.l.clone()); },
  // قنبلة طائرة بقوسها الطبيعي مرّت قريباً من طائرة: تنفجر عندها
  nadeClose(q) { return this.list.some((p) => this.inAir(p) && this.gap(p, q) < this.FUSE); },
  blast(at, hit) {
    let best = null; for (const p of this.list) { if (!this.inAir(p)) continue; const d = hit && hit.p === p ? -1 : this.gap(p, at); if (d > this.BLAST) continue; const s = d < 0 ? -1 : d + (p.lost ? 50 : 0); if (!best || s < best.s) best = { s, p }; }
    if (best) this.nadeKill(best.p, at);
  },
  nadeKill(p, at) {
    const i = p.correct; p.events.length = 0; if (!p.tried.includes(i)) p.tried.push(i); this.markBoard(p, i, true); HUD.markAnswer(p, i, true);
    p.answered = true; p.lost = false; HUD.resolveQuestion(p, true); this.kill(p, at, true); Game.onCorrect(p, true);
  },
  // ينتهي السؤال دون إجابة صحيحة: يظهر الجواب الصحيح ثم تنصرف الطائرة
  lose(p) {
    if (p.answered) return; p.answered = p.lost = true;
    p.events.push({ t: 0.5, fn: () => { this.markBoard(p, p.correct, true); HUD.markAnswer(p, p.correct, true); } });
    p.events.push({ t: 2.6, fn: () => { HUD.resolveQuestion(p, false); this.leave(p); } });
    Game.onLost(p); this.spawnT = 3.4;
  },
  aimInfo() {
    const cam = Game.camera, o = cam.position, d = cam.getWorldDirection(new V3()), hit = this.raycast(o, d, 400);
    if (!hit || hit.part !== 'board') return null;
    const w = worldRaycast(o, d, hit.t); if (w && w.t < hit.t) return null;
    return { text: optLabel(hit.plane.q.opts[hit.board]), color: hit.plane.boards[hit.board].col };
  },
};
const optText = (o) => String(o.t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const optLabel = (o) => [o.e, optText(o)].filter(Boolean).join(' ');
const _flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.3));
