// ===================== المؤثرات: جسيمات، ثقوب، خطوط الرصاص، انفجارات =====================
class Particles {
  constructor(scene, max, additive) {
    this.max = max;
    this.additive = additive;
    const base = new THREE.PlaneGeometry(1, 1);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = base.index;
    geo.setAttribute('position', base.attributes.position);
    geo.setAttribute('uv', base.attributes.uv);
    this.aOff = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.aMisc = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iOffset', this.aOff);
    geo.setAttribute('iColor', this.aCol);
    geo.setAttribute('iMisc', this.aMisc);
    geo.instanceCount = 0;
    const fc = new THREE.Color(FOG_COLOR);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: TEX.particles }, fogColor: { value: fc }, fogNear: { value: 38 }, fogFar: { value: 210 } },
      vertexShader: `attribute vec3 iOffset; attribute vec4 iColor; attribute vec3 iMisc;
        varying vec2 vUv; varying vec4 vColor; varying float vFog; uniform float fogNear; uniform float fogFar;
        void main(){
          vec4 mv = modelViewMatrix * vec4(iOffset, 1.0);
          float c = cos(iMisc.y), s = sin(iMisc.y);
          vec2 p = position.xy * iMisc.x;
          mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
          gl_Position = projectionMatrix * mv;
          float cell = iMisc.z;
          vUv = uv * 0.5 + vec2(mod(cell, 2.0) * 0.5, (1.0 - floor(cell / 2.0)) * 0.5);
          vColor = iColor;
          vFog = smoothstep(fogNear, fogFar, -mv.z);
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 fogColor; varying vec2 vUv; varying vec4 vColor; varying float vFog;
        void main(){
          vec4 t = texture2D(map, vUv);
          vec4 c = t * vColor;
          ${additive ? 'c.rgb *= (1.0 - vFog); if (c.a < 0.003) discard;' : 'c.rgb = mix(c.rgb, fogColor, vFog); if (c.a < 0.004) discard;'}
          gl_FragColor = c;
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 6 : 5;
    scene.add(this.mesh);
    this.list = [];
    this.pool = [];
  }
  spawn(o) {
    if (this.list.length >= this.max) return null;
    const p = this.pool.pop() || {};
    p.x = o.x; p.y = o.y; p.z = o.z;
    p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
    p.life = 0; p.max = o.life || 1;
    p.s0 = o.size || 1; p.s1 = o.size1 != null ? o.size1 : p.s0;
    p.r = o.r != null ? o.r : 1; p.g = o.g != null ? o.g : 1; p.b = o.b != null ? o.b : 1;
    p.r1 = o.r1 != null ? o.r1 : p.r; p.g1 = o.g1 != null ? o.g1 : p.g; p.b1 = o.b1 != null ? o.b1 : p.b;
    p.a = o.a != null ? o.a : 1;
    p.rot = o.rot != null ? o.rot : rand(0, 6.28); p.vr = o.vr || 0;
    p.grav = o.grav || 0; p.drag = o.drag || 0; p.cell = o.cell || 0;
    p.fadeIn = o.fadeIn || 0;
    p.floor = o.floor != null ? o.floor : -999;
    this.list.push(p);
    return p;
  }
  update(dt) {
    const L = this.list;
    let n = 0;
    const off = this.aOff.array, col = this.aCol.array, misc = this.aMisc.array;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      p.life += dt;
      if (p.life >= p.max) { this.pool.push(p); continue; }
      const k = Math.exp(-p.drag * dt);
      p.vx *= k; p.vy = p.vy * k - p.grav * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.floor) { p.y = p.floor; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; }
      p.rot += p.vr * dt;
      const t = p.life / p.max;
      let a = p.a * (1 - t);
      if (p.fadeIn > 0 && p.life < p.fadeIn) a *= p.life / p.fadeIn;
      off[n * 3] = p.x; off[n * 3 + 1] = p.y; off[n * 3 + 2] = p.z;
      col[n * 4] = lerp(p.r, p.r1, t); col[n * 4 + 1] = lerp(p.g, p.g1, t); col[n * 4 + 2] = lerp(p.b, p.b1, t); col[n * 4 + 3] = a;
      misc[n * 3] = lerp(p.s0, p.s1, Math.sqrt(t)); misc[n * 3 + 1] = p.rot; misc[n * 3 + 2] = p.cell;
      L[n] = p; n++;
    }
    L.length = n;
    this.mesh.geometry.instanceCount = n;
    this.aOff.needsUpdate = true; this.aCol.needsUpdate = true; this.aMisc.needsUpdate = true;
  }
  clear() { for (const p of this.list) this.pool.push(p); this.list.length = 0; this.mesh.geometry.instanceCount = 0; }
}

const FX = {
  init(scene) {
    this.scene = scene;
    this.alpha = new Particles(scene, 900, false);
    this.add = new Particles(scene, 900, true);
    // ثقوب الرصاص
    this.decalMax = 90;
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshLambertMaterial({ map: TEX.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), this.decalMax);
    this.decals.count = 0; this.decals.frustumCulled = false; this.decals.receiveShadow = true;
    this.decals.renderOrder = 2;
    scene.add(this.decals);
    this.decalIdx = 0;
    // خطوط الرصاص
    this.tracers = [];
    const tg = new THREE.BoxGeometry(1, 1, 1); tg.translate(0, 0, -0.5);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 7;
      scene.add(m); this.tracers.push({ m, life: 0 });
    }
    // أضواء الانفجارات
    this.lights = [];
    for (let i = 0; i < 2; i++) {
      const l = new THREE.PointLight(0xffa040, 0, 30, 1.6);
      scene.add(l); this.lights.push({ l, life: 0, max: 1, peak: 0 });
    }
    this.muzzleLight = new THREE.PointLight(0xffc070, 0, 9, 2);
    scene.add(this.muzzleLight);
    this.muzzleT = 0;
  },
  clear() {
    this.alpha.clear(); this.add.clear();
    this.decals.count = 0; this.decalIdx = 0;
    for (const t of this.tracers) { t.m.visible = false; t.life = 0; }
    for (const l of this.lights) { l.l.intensity = 0; l.life = l.max; }
  },
  update(dt) {
    this.alpha.update(dt); this.add.update(dt);
    for (const t of this.tracers) {
      if (!t.m.visible) continue;
      t.life -= dt;
      if (t.life <= 0) t.m.visible = false;
      else t.m.material.opacity = 0.85 * (t.life / t.max);
    }
    for (const l of this.lights) {
      if (l.life >= l.max) { l.l.intensity = 0; continue; }
      l.life += dt;
      l.l.intensity = l.peak * Math.max(0, 1 - l.life / l.max);
    }
    if (this.muzzleT > 0) { this.muzzleT -= dt; this.muzzleLight.intensity = this.muzzleT > 0 ? 6 * (this.muzzleT / 0.05) : 0; }
  },
  flashLight(pos, peak, dur, color) {
    const l = this.lights.reduce((a, b) => (a.life / a.max > b.life / b.max ? a : b));
    l.l.position.copy(pos); l.l.color.set(color || 0xffa040);
    l.peak = peak; l.life = 0; l.max = dur;
  },
  muzzle(pos) { this.muzzleLight.position.copy(pos); this.muzzleT = 0.05; this.muzzleLight.intensity = 6; },
  decal(p, n) {
    const i = this.decalIdx % this.decalMax;
    this.decalIdx++;
    this.decals.count = Math.min(this.decalMax, this.decalIdx);
    _v1.set(n.x, n.y, n.z);
    _q1.setFromUnitVectors(new V3(0, 0, 1), _v1);
    const q2 = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), rand(0, 6.28));
    _q1.multiply(q2);
    _m1.compose(new V3(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006), _q1, new V3(1, 1, 1).multiplyScalar(rand(0.8, 1.25)));
    this.decals.setMatrixAt(i, _m1);
    this.decals.instanceMatrix.needsUpdate = true;
  },
  tracer(from, to, width = 0.012, life = 0.06, color = 0xffd28a) {
    const t = this.tracers.find((x) => !x.m.visible) || this.tracers[0];
    const len = from.distanceTo(to);
    t.m.position.copy(from);
    t.m.lookAt(to);
    t.m.scale.set(width, width, len);
    t.m.material.color.set(color);
    t.m.visible = true; t.life = life; t.max = life;
  },
  // غبار ارتطام الرصاصة
  impact(p, n, kind) {
    const sand = kind === 'ground' ? [0.62, 0.53, 0.38] : kind === 'metal' ? [0.5, 0.48, 0.45] : [0.66, 0.6, 0.48];
    for (let i = 0; i < 4; i++) {
      this.alpha.spawn({
        x: p.x + n.x * 0.05, y: p.y + n.y * 0.05, z: p.z + n.z * 0.05,
        vx: n.x * rand(0.6, 2) + rand(-0.5, 0.5), vy: n.y * rand(0.6, 2) + rand(0.1, 0.9), vz: n.z * rand(0.6, 2) + rand(-0.5, 0.5),
        size: rand(0.12, 0.25), size1: rand(0.5, 0.9), life: rand(0.5, 0.9), r: sand[0], g: sand[1], b: sand[2], a: 0.75, drag: 2.5, cell: 0, grav: -0.2,
      });
    }
    for (let i = 0; i < 4; i++) {
      this.alpha.spawn({
        x: p.x, y: p.y, z: p.z,
        vx: n.x * rand(1, 3) + rand(-1.5, 1.5), vy: n.y * rand(1, 3) + rand(0.5, 2.5), vz: n.z * rand(1, 3) + rand(-1.5, 1.5),
        size: rand(0.025, 0.05), life: rand(0.5, 0.9), r: sand[0] * 0.6, g: sand[1] * 0.6, b: sand[2] * 0.6, a: 1, grav: 12, cell: 3, vr: rand(-10, 10), floor: 0.01,
      });
    }
    if (kind === 'metal' || Math.random() < 0.3) {
      for (let i = 0; i < 4; i++) this.add.spawn({ x: p.x, y: p.y, z: p.z, vx: n.x * rand(2, 5) + rand(-2, 2), vy: n.y * rand(2, 5) + rand(0, 3), vz: n.z * rand(2, 5) + rand(-2, 2), size: rand(0.03, 0.06), life: rand(0.15, 0.3), r: 1, g: 0.8, b: 0.5, a: 1, grav: 9, cell: 1 });
    }
  },
  sparks(p, count = 8, color = [1, 0.85, 0.5], speed = 5) {
    for (let i = 0; i < count; i++) {
      this.add.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-1, 1) * speed, vy: rand(-0.4, 1) * speed, vz: rand(-1, 1) * speed, size: rand(0.06, 0.14), life: rand(0.18, 0.4), r: color[0], g: color[1], b: color[2], a: 1, grav: 8, cell: 1 });
    }
    this.add.spawn({ x: p.x, y: p.y, z: p.z, size: 0.9, size1: 0.3, life: 0.09, r: color[0], g: color[1], b: color[2], a: 1, cell: 1 });
  },
  explosion(pos, scale = 1, withLight = true) {
    const s = scale;
    this.add.spawn({ x: pos.x, y: pos.y, z: pos.z, size: 7 * s, size1: 10 * s, life: 0.16, r: 1, g: 0.9, b: 0.7, a: 1, cell: 1 });
    for (let i = 0; i < 14; i++) {
      this.add.spawn({
        x: pos.x + rand(-0.4, 0.4) * s, y: pos.y + rand(-0.4, 0.4) * s, z: pos.z + rand(-0.4, 0.4) * s,
        vx: rand(-1, 1) * 7 * s, vy: rand(-0.5, 1) * 7 * s, vz: rand(-1, 1) * 7 * s,
        size: rand(1.8, 3.4) * s, size1: rand(3.2, 5.4) * s, life: rand(0.45, 0.85), r: 1, g: 0.78, b: 0.4, r1: 0.9, g1: 0.25, b1: 0.05, a: 1, drag: 3.2, cell: 2, vr: rand(-2, 2),
      });
    }
    for (let i = 0; i < 16; i++) {
      this.alpha.spawn({
        x: pos.x + rand(-0.8, 0.8) * s, y: pos.y + rand(-0.5, 0.8) * s, z: pos.z + rand(-0.8, 0.8) * s,
        vx: rand(-1, 1) * 3 * s, vy: rand(0.5, 2.5) * s, vz: rand(-1, 1) * 3 * s,
        size: rand(2, 3.4) * s, size1: rand(5, 8) * s, life: rand(2.2, 3.6), r: 0.18, g: 0.16, b: 0.14, r1: 0.45, g1: 0.42, b1: 0.38, a: 0.8, drag: 1.5, cell: 0, vr: rand(-0.6, 0.6), fadeIn: 0.15,
      });
    }
    for (let i = 0; i < 18; i++) {
      this.alpha.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-1, 1) * 13 * s, vy: rand(-0.2, 1) * 13 * s, vz: rand(-1, 1) * 13 * s, size: rand(0.18, 0.45) * s, life: rand(1.2, 2.2), r: 0.12, g: 0.1, b: 0.08, a: 1, grav: 14, drag: 0.4, cell: 3, vr: rand(-8, 8), floor: 0.05 });
    }
    for (let i = 0; i < 26; i++) {
      this.add.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: rand(-1, 1) * 18 * s, vy: rand(-0.3, 1) * 18 * s, vz: rand(-1, 1) * 18 * s, size: rand(0.12, 0.28) * s, life: rand(0.4, 0.9), r: 1, g: 0.75, b: 0.35, a: 1, grav: 10, drag: 1, cell: 1 });
    }
    if (withLight) this.flashLight(pos, 40 * s, 0.6, 0xffa040);
  },
  smokePuff(p, s = 1, dark = 0.3) {
    this.alpha.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.3, 0.3), vy: rand(0.3, 0.9), vz: rand(-0.3, 0.3), size: 0.7 * s, size1: 2.4 * s, life: rand(1.2, 2), r: dark, g: dark * 0.95, b: dark * 0.9, a: 0.55, drag: 1, cell: 0, vr: rand(-0.5, 0.5) });
  },
};
