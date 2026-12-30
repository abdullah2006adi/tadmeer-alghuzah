// ===================== المؤثرات: لقطات نار ودخان وانفجار مصوّرة في أنريل تُعرض طبقاتٍ داخل المشهد، مع شرار وشظايا وغبار =====================
const FLIP = {
  // ref: نصيب الجسم المصوّر من عرض اللقطة، mid وbot: رفعه حتى يتوسّط الموضع أو يقف على الأرض
  boomA: { gain: 2.5, fps: 24, order: 1, ref: 0.39, mid: 0.092, bot: 0.30 }, boomB: { gain: 2.4, fps: 24, cyl: 0.75, ref: 0.36, mid: 0.2, bot: 0.375 },
  column: { gain: 7, fps: 12, loop: true, cyl: 1, asp: 1.5, base: 0.02 }, flames: { gain: 3.4, fps: 12, loop: true, cyl: 0.8, asp: 216 / 512, base: 0.06 },
  dust: { gain: 1.35, fps: 20, cyl: 1, ref: 0.53, mid: 0.125, bot: 0.39 },
};
const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true, toneMapped: false, side: THREE.DoubleSide };
const FOGU = { fogC: { value: new THREE.Color(0.47, 0.49, 0.56) }, fogK: { value: 0.00045 } };
const OUT_FIX = () => (Post.on ? '' : 'gl_FragColor.rgb = pow(min(gl_FragColor.rgb / (1.0 + max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) * 0.35), vec3(1.0)), vec3(1.0 / 2.2));');
const TEXTURE_FX = {};

class FlipShot {
  constructor(scene) {
    this.m = new THREE.Mesh(FlipShot.geo, new THREE.ShaderMaterial(Object.assign({
      uniforms: { map: { value: null }, grid: { value: new THREE.Vector2(8, 8) }, r0: { value: new V3() }, r1: { value: new V3() }, f: { value: new THREE.Vector2() }, mx: { value: 0 }, size: { value: new THREE.Vector2(1, 1) }, rot: { value: 0 }, cyl: { value: 0 }, base: { value: 0 }, op: { value: 1 }, gain: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, flipX: { value: 1 }, wob: { value: 0 }, fogC: FOGU.fogC, fogK: FOGU.fogK },
      vertexShader: `uniform vec3 r0, r1; uniform vec2 size; uniform float rot, cyl, base, flipX, mx; varying vec2 a0, a1; varying float vD, vY;
        void main(){
          vec3 rr = mix(r0, r1, mx); vec2 p = rr.xy + (uv - 0.5) * rr.z; a0 = a1 = uv;
          vec2 q = (p + vec2(0.0, base)) * size; q.x *= flipX; float c = cos(rot), s = sin(rot); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          R = normalize(mix(R, vec3(R.x, 0.0, R.z), cyl)); U = normalize(mix(U, vec3(0.0, 1.0, 0.0), cyl));
          vec3 w = modelMatrix[3].xyz + R * q.x + U * q.y; vY = w.y; vec4 mv = viewMatrix * vec4(w, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec2 grid, f; uniform float mx, op, gain, fogK; uniform vec3 tint, fogC; uniform float wob; varying vec2 a0, a1; varying float vD, vY;
        vec4 cell(vec2 a, float k){ if (a.x < 0.0 || a.y < 0.0 || a.x > 1.0 || a.y > 1.0) return vec4(0.0); float c = mod(k, grid.x), r = floor(k / grid.x + 0.001); return texture2D(map, (vec2(c, grid.y - 1.0 - r) + a) / grid); }
        void main(){
          vec2 w = 0.011 * step(0.001, wob) * vec2(sin(a0.y * 23.0 + wob) + 0.6 * sin(a0.y * 51.0 + wob * 2.3), sin(a0.x * 19.0 + wob * 1.7) + 0.6 * sin(a0.x * 47.0 + wob * 3.1)); vec4 t = mix(cell(a0 + w, f.x), cell(a1 + w, f.y), mx); if (t.a + t.r < 0.004) discard;
          vec3 c = pow(t.rgb, vec3(2.2)) * gain; float l = max(c.r, max(c.g, c.b)); float fire = smoothstep(0.10, 0.75, l);
          // قلب أصفر مبيضّ ثم برتقالي ثم أحمر داكن عند الأطراف
          c = mix(c * tint, c * mix(vec3(1.35, 0.42, 0.10), vec3(1.55, 0.95, 0.52), smoothstep(0.45, 2.2, l)), fire);
          float g = smoothstep(-0.05, 0.5, vY), fg = 1.0 - exp(-vD * fogK); c = mix(c, fogC * t.a, fg * (1.0 - fire));
          gl_FragColor = vec4(c, t.a) * op * g * smoothstep(0.9, 5.0, vD); ${OUT_FIX()} }`,
    }, PREMUL)));
    this.m.frustumCulled = false; this.m.visible = false; scene.add(this.m); this.live = false;
  }
  play(kind, p, size, o = {}) {
    const K = FLIP[kind], T = TEXTURE_FX[kind], M = ASSETS.fx[kind]; if (!T) return this;
    const u = this.m.material.uniforms; this.kind = kind; this.K = K; this.M = M; this.live = true; this.t = -(o.delay || 0); this.speed = o.speed || 1; this.n = M.n; this.op = o.op != null ? o.op : 1; this.life = o.life || (K.loop ? Infinity : 0); this.fade = o.fade || 0.6; this.grow = o.grow || 0; this.follow = o.follow || null; this.tail = o.tail || 0; this.vy = o.vy || 0; this.sz = size / (K.ref || 1);
    u.map.value = T; u.grid.value.set(M.cols, M.rows); u.gain.value = K.gain * (o.gain || 1); u.rot.value = o.rot || 0; u.cyl.value = o.cyl != null ? o.cyl : K.cyl || 0; u.base.value = K.loop ? 0.5 - K.base : o.ground ? K.bot : K.mid; u.flipX.value = o.flip ? -1 : 1; u.wob.value = K.loop ? 0 : rand(1, 20); u.tint.value.setRGB(...(o.tint || [1, 1, 1]));
    this.f0 = K.loop ? rand(0, M.n) : 0; this.m.position.copy(p); this.m.renderOrder = 5 + (K.order || 0); this.step(0); return this;
  }
  stop() { if (this.live && (this.life === Infinity || this.life > this.t + this.fade)) this.life = this.t + this.fade; }
  kill() { this.live = false; this.m.visible = false; }
  step(dt) {
    this.t += dt; if (this.t < 0) { this.m.visible = false; return; }
    const u = this.m.material.uniforms, K = this.K, M = this.M; let f, op = this.op;
    if (K.loop) { f = (this.f0 + this.t * K.fps * this.speed) % M.n; op *= Math.min(1, this.t / 0.5) * clamp((this.life - this.t) / this.fade, 0, 1); if (this.t >= this.life) { this.kill(); return; } }
    else {
      // النار تمر بسرعتها الحقيقية، ثم يبطؤ الدخان فيبقى معلّقاً في الهواء
      const a = this.t * K.fps * this.speed, k = 14; f = a < k ? a : k + (a - k) / (1 + this.tail); if (f >= M.n - 1.01) { this.kill(); return; }
    }
    const i = Math.floor(f), j = (i + 1) % M.n; u.f.value.set(i, j); u.mx.value = f - i;
    const s = this.sz * (1 + this.grow * this.t); if (M.f) { u.r0.value.fromArray(M.f[i]); u.r1.value.fromArray(M.f[j]); u.size.value.set(s, s); } else { u.r0.value.set(0, 0, 1); u.r1.value.set(0, 0, 1); u.size.value.set(s, s * K.asp); }
    u.op.value = op; if (this.vy) this.m.position.y += this.vy * dt; if (this.follow) this.m.position.copy(this.follow()); this.m.visible = op > 0.004;
  }
}
FlipShot.geo = new THREE.PlaneGeometry(1, 1);

// سحب دخان ونار متتابعة (ذيل الطائرة المحترقة، غبار الرصاص، أثر القنبلة): صورها من لقطة الانفجار نفسها
class Puffs {
  constructor(scene, max) {
    this.max = max; const b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage);
    this.aP = A(4); this.aC = A(4); this.aM = A(4); g.setAttribute('iP', this.aP); g.setAttribute('iC', this.aC); g.setAttribute('iM', this.aM); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial(Object.assign({ uniforms: { map: { value: null }, fogC: FOGU.fogC, fogK: FOGU.fogK },
      vertexShader: `attribute vec4 iP, iC, iM; varying vec2 vUv; varying vec4 vC; varying float vH, vD, vY; varying vec2 vS;
        void main(){ float c = cos(iM.x), s = sin(iM.x); vec2 q = position.xy * iP.w; q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vS = uv * 2.0 - 1.0;
          vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); mv.xy += q; vD = -mv.z; vY = iP.y + q.y; float k = iM.y; vUv = (vec2(mod(k, 4.0), 3.0 - floor(k / 4.0)) + uv) / 4.0; vC = iC; vH = iM.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 fogC; uniform float fogK; varying vec2 vUv; varying vec4 vC; varying float vH, vD, vY; varying vec2 vS;
        void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vC.a; if (a < 0.003) discard;
          vec3 k = pow(t.rgb / max(t.a, 0.02), vec3(2.2)); float l = clamp(dot(k, vec3(0.6)) * 14.0, 0.0, 1.6);
          vec3 c = vC.rgb * (0.35 + 0.75 * l);
          float e = 1.0 - exp(-vD * fogK); c = mix(c, fogC, e);
          // حرارة: أبيض مصفرّ في القلب ثم برتقالي ثم أحمر عند الأطراف
          float h = vH * smoothstep(0.15, 0.95, t.a) * (0.45 + l); vec3 fire = vec3(7.5, 2.3, 0.42) * h * h + vec3(2.6, 0.55, 0.05) * h;
          c = c * (1.0 - clamp(vH, 0.0, 0.85)) + fire; gl_FragColor = vec4(c * a, a * (1.0 - 0.45 * clamp(vH, 0.0, 1.0))) * smoothstep(-0.1, 0.35, vY) * smoothstep(0.5, 2.2, vD); ${OUT_FIX()} }` }, PREMUL));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh); this.list = []; this.pool = [];
  }
  spawn(o) {
    if (this.list.length >= this.max) this.pool.push(this.list.shift());
    const p = this.pool.pop() || {}; p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.t = 0; p.life = o.life || 1; p.s0 = o.s0 || 1; p.s1 = o.s1 || p.s0; p.c = o.c || [0.05, 0.048, 0.045]; p.a = o.a != null ? o.a : 1; p.h = o.h || 0; p.hd = o.hd || 0.3; p.drag = o.drag || 0; p.up = o.up || 0; p.rot = rand(0, 6.28); p.vr = o.vr != null ? o.vr : rand(-0.5, 0.5); p.k = randInt(0, 15); p.fi = o.fi || 0.04; this.list.push(p); return p;
  }
  update(dt) {
    const L = this.list; let n = 0; const c = Game.camera.position;
    for (const p of L) { p.t += dt; if (p.t >= p.life) { this.pool.push(p); continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.up * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; p.d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; L[n++] = p; }
    L.length = n; if (this.sortT = !this.sortT) this.ord = L.slice().sort((a, b) => b.d - a.d); else this.ord = (this.ord || []).filter((p) => p.t < p.life).concat(L.filter((p) => !this.ord.includes(p)));
    const P = this.aP.array, C = this.aC.array, M = this.aM.array; let i = 0;
    for (const p of this.ord) { if (i >= this.max) break; const u = p.t / p.life, j = i * 4; P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = lerp(p.s0, p.s1, 1 - (1 - u) * (1 - u)); C[j] = p.c[0]; C[j + 1] = p.c[1]; C[j + 2] = p.c[2]; C[j + 3] = p.a * Math.min(1, p.t / p.fi) * (1 - u) * (1 - u * 0.4) * 1.1; M[j] = p.rot; M[j + 1] = p.k; M[j + 2] = p.h * Math.max(0, 1 - p.t / p.hd); i++; }
    this.mesh.geometry.instanceCount = i; this.aP.needsUpdate = this.aC.needsUpdate = this.aM.needsUpdate = true;
  }
  clear() { this.pool.push(...this.list); this.list.length = 0; this.ord = []; this.mesh.geometry.instanceCount = 0; }
}

// شرار متطاير: خطوط مضيئة تمتد مع سرعتها وتسقط وترتد عن الأرض وتبرد من الأبيض إلى الأحمر
class Sparks {
  constructor(scene, max) {
    this.max = max; const b = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    const A = (n) => new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage); this.aP = A(4); this.aV = A(4); g.setAttribute('iP', this.aP); g.setAttribute('iV', this.aV); g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iP, iV; varying vec2 vUv; varying float vT; void main(){ vUv = uv * 2.0 - 1.0; vT = iV.w; vec4 a = viewMatrix * vec4(iP.xyz, 1.0), v = viewMatrix * vec4(iV.xyz, 0.0); vec2 d = v.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.0, 1.0); float px = max(iP.w, -a.z * 0.0011); vec2 q = d * position.y * (px * 2.0 + min(l * 0.028, 1.6)) + vec2(-d.y, d.x) * position.x * px * 2.0; a.xy += q; gl_Position = projectionMatrix * a; }`,
      fragmentShader: `varying vec2 vUv; varying float vT; void main(){ float a = exp(-vUv.x * vUv.x * 4.0) * (1.0 - vUv.y * vUv.y); float k = vT; vec3 c = mix(vec3(2.4, 0.35, 0.03), vec3(13.0, 7.2, 2.6), k * k); gl_FragColor = vec4(c * a * smoothstep(0.0, 0.18, k), 1.0); ${OUT_FIX()} }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; scene.add(this.mesh); this.list = []; this.pool = [];
  }
  spawn(x, y, z, vx, vy, vz, life, size, grav = 9.8, drag = 0.7) { if (this.list.length >= this.max) return; const p = this.pool.pop() || {}; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.t = 0; p.life = life; p.s = size; p.g = grav; p.k = drag; this.list.push(p); }
  update(dt) {
    const L = this.list, P = this.aP.array, V = this.aV.array; let n = 0;
    for (const p of L) { p.t += dt; if (p.t >= p.life) { this.pool.push(p); continue; } const k = Math.exp(-p.k * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03 && p.vy < 0) { p.y = 0.03; p.vy *= -0.38; p.vx *= 0.6; p.vz *= 0.6; } const j = n * 4; P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; P[j + 3] = p.s; V[j] = p.vx; V[j + 1] = p.vy; V[j + 2] = p.vz; V[j + 3] = 1 - p.t / p.life; L[n++] = p; }
    L.length = n; this.mesh.geometry.instanceCount = n; this.aP.needsUpdate = this.aV.needsUpdate = true;
  }
  clear() { this.pool.push(...this.list); this.list.length = 0; this.mesh.geometry.instanceCount = 0; }
}

const FX = {
  init(scene) {
    this.scene = scene; const lo = Game.quality !== 'high';
    this.shots = []; for (let i = 0; i < 16; i++) this.shots.push(new FlipShot(scene));
    this.puffs = new Puffs(scene, lo ? 190 : 420); this.sp = new Sparks(scene, lo ? 260 : 520);
    // شظايا معدنية
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.3, 0.6, 0.06, -0.15, 0.15, 0.02, 0.55, -0.1, 0.16, 0.05], 3)); sg.setIndex([0, 2, 3, 2, 1, 3, 1, 0, 3, 0, 1, 2]); sg.toNonIndexed(); sg.computeVertexNormals();
    this.bitN = lo ? 60 : 110; this.bits = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0x35332f, roughness: 0.6, metalness: 0.6 }), this.bitN); this.bits.frustumCulled = false; this.bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.bitL = []; this.bitI = 0; scene.add(this.bits);
    for (let i = 0; i < this.bitN; i++) { this.bitL.push({ t: 9, life: 0, p: new V3(), v: new V3(), r: new THREE.Euler(), w: new V3(), s: 0, trail: 0 }); this.bits.setMatrixAt(i, _m1.makeScale(0, 0, 0)); }
    // ثقوب الرصاص وآثار الاحتراق على الأرض
    this.decalMax = 90; const dm = new THREE.MeshStandardMaterial({ map: TEX.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.13), dm, this.decalMax); this.decals.count = 0; this.decals.frustumCulled = false; this.decals.renderOrder = 2; scene.add(this.decals); this.decalIdx = 0;
    this.burns = []; const bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: TEX.burn, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 - i, color: 0xffffff })); m.visible = false; m.renderOrder = 1; scene.add(m); this.burns.push(m); } this.burnI = 0;
    // خطوط الرصاص: شعاع قصير يقطع المسافة فعلاً
    this.tracers = []; const tg = new THREE.PlaneGeometry(1, 1);
    this.trMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { a: { value: new V3() }, b: { value: new V3() }, w: { value: 0.02 }, col: { value: new THREE.Color(8, 4.4, 1.5) }, op: { value: 1 } },
      vertexShader: 'uniform vec3 a, b; uniform float w; varying vec2 vUv; void main(){ vUv = uv; vec4 A = viewMatrix * vec4(a, 1.0), B = viewMatrix * vec4(b, 1.0); vec4 p = mix(A, B, uv.y); vec2 d = normalize((B.xy / max(0.1, -B.z)) - (A.xy / max(0.1, -A.z)) + vec2(1e-6)); float k = max(w, -p.z * 0.0013); p.xy += vec2(-d.y, d.x) * (uv.x - 0.5) * k * 2.0; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform vec3 col; uniform float op; varying vec2 vUv; void main(){ float x = abs(vUv.x - 0.5) * 2.0; float a = exp(-x * x * 5.0) * pow(vUv.y, 1.6) * smoothstep(1.0, 0.94, vUv.y); gl_FragColor = vec4(col * a * op, 1.0); ${OUT_FIX()} }` });
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(tg, this.trMat()); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; scene.add(m); this.tracers.push({ m, on: false, o: new V3(), d: new V3(), h: 0, L: 0 }); }
    this.lights = []; for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffa040, 0, 60, 1.5); scene.add(l); this.lights.push({ l, life: 1, max: 1, peak: 0 }); }
    this.gunLight = new THREE.PointLight(0xffb060, 0, 26, 1.8); scene.add(this.gunLight); this.gunT = 0;
    this.muzzleLight = new THREE.PointLight(0xffc070, 0, 10, 2); scene.add(this.muzzleLight); this.muzzleT = 0;
    // وميض فوهات الطائرة
    this.flares = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(tg, this.flashMaterial()); m.visible = false; m.frustumCulled = false; m.renderOrder = 9; scene.add(m); this.flares.push({ m, t: 0 }); }
    this.pend = [];
  },
  // مادة وميض الفوهة (ثمانية أشكال مصوّرة، يُختار أحدها لكل طلقة)
  flashMaterial(o) {
    return new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, uniforms: { map: { value: TEXTURE_FX.flash || null }, k: { value: 0 }, op: { value: 1 }, rot: { value: 0 }, sz: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'uniform float k, rot; uniform vec2 sz; varying vec2 vUv; void main(){ vUv = (vec2(mod(k, 4.0), 1.0 - floor(k / 4.0)) + uv) / vec2(4.0, 2.0); float c = cos(rot), s = sin(rot); vec2 q = position.xy * sz; q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform sampler2D map; uniform float op; varying vec2 vUv; void main(){ vec3 c = texture2D(map, vUv).rgb; gl_FragColor = vec4(c * c * 6.0 * op, 1.0); ${OUT_FIX()} }` }, o));
  },
  shot(kind, p, size, o) { let s = this.shots.find((x) => !x.live); if (!s) { s = this.shots.filter((x) => !x.K.loop).sort((a, b) => b.t - a.t)[0] || this.shots[0]; s.kill(); } return s.play(kind, p, size, o); },
  after(t, fn) { this.pend.push({ t, fn }); },
  clear() {
    for (const s of this.shots) s.kill(); this.puffs.clear(); this.sp.clear(); this.decals.count = 0; this.decalIdx = 0; this.pend = [];
    for (const t of this.tracers) { t.on = false; t.m.visible = false; } for (const l of this.lights) { l.l.intensity = 0; l.life = l.max; } for (const b of this.burns) b.visible = false; for (const f of this.flares) f.m.visible = false;
    this.bitL.forEach((b, i) => { b.t = 9; b.life = 0; this.bits.setMatrixAt(i, _m1.makeScale(0, 0, 0)); }); this.bits.instanceMatrix.needsUpdate = true;
  },
  update(dt) {
    for (let i = this.pend.length - 1; i >= 0; i--) { const e = this.pend[i]; e.t -= dt; if (e.t <= 0) { this.pend.splice(i, 1); e.fn(); } }
    for (const s of this.shots) if (s.live) s.step(dt);
    this.updateBits(dt); this.puffs.update(dt); this.sp.update(dt);
    for (const t of this.tracers) { if (!t.on) continue; t.h += t.v * dt; const a = Math.max(0, t.h - t.len), b = Math.min(t.L, t.h); if (a >= t.L) { t.on = false; t.m.visible = false; continue; } const u = t.m.material.uniforms; u.a.value.copy(t.o).addScaledVector(t.d, a); u.b.value.copy(t.o).addScaledVector(t.d, b); }
    for (const l of this.lights) { if (l.life >= l.max) { l.l.intensity = 0; continue; } l.life += dt; const k = Math.max(0, 1 - l.life / l.max); l.l.intensity = l.peak * k * k * rand(0.85, 1.1); }
    if (this.muzzleT > 0) { this.muzzleT -= dt; this.muzzleLight.intensity = this.muzzleT > 0 ? 9 * (this.muzzleT / 0.05) : 0; }
    if (this.gunT > 0) { this.gunT -= dt; this.gunLight.intensity = this.gunT > 0 ? 60 * (this.gunT / 0.06) : 0; }
    for (const f of this.flares) if (f.t > 0) { f.t -= dt; f.m.material.uniforms.op.value = clamp(f.t / 0.03, 0, 1) * 2.4; if (f.t <= 0) f.m.visible = false; }
  },
  flashLight(pos, peak, dur, color) { const l = this.lights.reduce((a, b) => (a.life / a.max > b.life / b.max ? a : b)); l.l.position.copy(pos); l.l.color.set(color || 0xffa040); l.peak = peak; l.life = 0; l.max = dur; },
  muzzle(pos) { this.muzzleLight.position.copy(pos); this.muzzleT = 0.05; },
  planeFlash(pos, size = 3.2) { const f = this.flares.reduce((a, b) => (a.t < b.t ? a : b)), u = f.m.material.uniforms; f.m.position.copy(pos); f.t = 0.055; f.m.visible = true; u.map.value = TEXTURE_FX.flash; u.k.value = randInt(0, 7); u.rot.value = rand(0, 6.28); const s = size * rand(0.8, 1.25); u.sz.value.set(s, s); this.gunLight.position.copy(pos); this.gunT = 0.06; },
  decal(p, n) {
    const i = this.decalIdx++ % this.decalMax; this.decals.count = Math.min(this.decalMax, this.decalIdx); _v1.set(n.x, n.y, n.z); _q1.setFromUnitVectors(_zAxis, _v1).multiply(new THREE.Quaternion().setFromAxisAngle(_zAxis, rand(0, 6.28)));
    _m1.compose(new V3(p.x + n.x * 0.006, p.y + n.y * 0.006, p.z + n.z * 0.006), _q1, new V3(1, 1, 1).multiplyScalar(rand(0.8, 1.3))); this.decals.setMatrixAt(i, _m1); this.decals.instanceMatrix.needsUpdate = true;
  },
  tracer(from, to, o = {}) {
    const t = this.tracers.find((x) => !x.on) || this.tracers[0]; t.o.copy(from); t.d.subVectors(to, from); t.L = t.d.length(); if (t.L < 0.5) return; t.d.divideScalar(t.L); t.h = 0; t.v = o.v || 280; t.len = o.len || 11; t.on = true; t.m.visible = true; const u = t.m.material.uniforms; u.w.value = o.w || 0.014; u.op.value = o.op || 1; u.a.value.copy(from); u.b.value.copy(from);
  },
  // ارتطام الرصاصة: نفثة غبار وحبيبات، وشرار على المعدن
  impact(p, n, kind, big = 1) {
    const c = kind === 'ground' ? [0.42, 0.34, 0.23] : kind === 'metal' ? [0.2, 0.19, 0.18] : [0.44, 0.39, 0.31], k = kind === 'metal' ? 1 : 3;
    for (let i = 0; i < k; i++) { const v = rand(1.2, 3.4) * big * (i + 1) * 0.6; this.puffs.spawn({ x: p.x + n.x * 0.06, y: p.y + n.y * 0.06, z: p.z + n.z * 0.06, vx: n.x * v + rand(-0.5, 0.5), vy: n.y * v + rand(0, 0.7), vz: n.z * v + rand(-0.5, 0.5), s0: rand(0.1, 0.2) * big, s1: rand(0.6, 1.15) * big, life: rand(0.5, 1.0), c, a: 0.62, drag: 3.6 }); }
    const m = kind === 'metal' ? 9 : 3; for (let i = 0; i < m; i++) this.sp.spawn(p.x, p.y, p.z, n.x * rand(2, 7) + rand(-3, 3), n.y * rand(2, 7) + rand(-1, 3), n.z * rand(2, 7) + rand(-3, 3), rand(0.12, 0.4), 0.007);
    if (kind !== 'metal') for (let i = 0; i < 2; i++) this.bit(p, new V3(n.x * rand(1, 4) + rand(-1.5, 1.5), n.y * rand(1, 4) + rand(0.5, 2.5), n.z * rand(1, 4) + rand(-1.5, 1.5)), rand(0.02, 0.045) * big, rand(0.6, 1.0));
  },
  sparks(p, count = 8, color, speed = 5) { for (let i = 0; i < count; i++) { const v = dirRand(_v1).multiplyScalar(speed * rand(0.3, 1.2)); this.sp.spawn(p.x, p.y, p.z, v.x, v.y + speed * 0.2, v.z, rand(0.18, 0.5), 0.008); } },
  bit(p, v, s, life, trail) { const b = this.bitL[this.bitI = (this.bitI + 1) % this.bitN]; b.p.copy(p); b.v.copy(v); b.s = s; b.t = 0; b.life = life; b.r.set(rand(0, 6), rand(0, 6), rand(0, 6)); b.w.set(rand(-14, 14), rand(-14, 14), rand(-14, 14)); b.trail = trail || 0; b.tt = 0; },
  updateBits(dt) {
    let ch = false; for (let i = 0; i < this.bitN; i++) {
      const b = this.bitL[i]; if (b.t >= b.life) continue; ch = true; b.t += dt; if (b.t >= b.life) { this.bits.setMatrixAt(i, _m1.makeScale(0, 0, 0)); continue; }
      b.v.y -= 12 * dt; b.v.multiplyScalar(Math.exp(-0.25 * dt)); b.p.addScaledVector(b.v, dt); if (b.p.y < 0.04 && b.v.y < 0) { b.p.y = 0.04; b.v.y *= -0.3; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.55); if (b.v.y < 0.5) b.v.y = 0; }
      b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt; const s = b.s * Math.min(1, (b.life - b.t) / 0.4); this.bits.setMatrixAt(i, _m1.compose(b.p, _q1.setFromEuler(b.r), _v1.set(s, s, s)));
      if (b.trail > 0 && b.t < 1.3) { b.tt -= dt; if (b.tt <= 0) { b.tt = 0.035; this.puffs.spawn({ x: b.p.x, y: b.p.y, z: b.p.z, vy: 0.3, s0: 0.35 * b.trail, s1: 1.3 * b.trail, life: rand(0.7, 1.2), c: [0.09, 0.085, 0.08], a: 0.5 * (1 - b.t / 1.3), h: 0.8 * (1 - b.t / 0.6), hd: 0.14, drag: 1 }); if (Math.random() < 0.5) this.sp.spawn(b.p.x, b.p.y, b.p.z, rand(-1, 1), rand(-1, 1), rand(-1, 1), 0.3, 0.01); } }
    } if (ch) this.bits.instanceMatrix.needsUpdate = true;
  },
  burst(p, n, speed, up = 0.25, size = 0.013, life = 1) { for (let i = 0; i < n; i++) { const v = dirRand(_v1); if (p.y < 1 && v.y < 0) v.y = -v.y; v.multiplyScalar(speed * (0.25 + Math.random() ** 1.6)); this.sp.spawn(p.x, p.y, p.z, v.x, v.y + speed * up, v.z, rand(0.35, 1.25) * life, size * rand(0.7, 1.5), 9.8, 1.1); } },
  // انفجار في الهواء (القنبلة، وانفجار الطائرة وهي تطير)
  airburst(p, s = 1, o = {}) {
    this.shot('boomA', p, 7.2 * s, { rot: rand(-0.5, 0.5), flip: Math.random() < 0.5, tail: 0.7, vy: 0.35 });
    if (s > 0.8) this.shot('boomA', _v2.copy(p).add(_v1.set(rand(-1, 1) * s, rand(-0.5, 0.9) * s, rand(-1, 1) * s)), 5 * s, { rot: rand(0, 6), delay: 0.07, tail: 0.5, vy: 0.5 });
    this.burst(p, Math.round(70 * Math.min(1.4, s)), 26 * Math.sqrt(s), 0.12, 0.016);
    for (let i = 0; i < 9 * Math.min(1.5, s); i++) this.bit(p, dirRand(new V3()).multiplyScalar(rand(8, 20) * Math.sqrt(s)).add(_v1.set(0, 4, 0)), rand(0.08, 0.26) * s, rand(1.4, 2.6), i < 6 ? rand(0.7, 1.2) * s : 0);
    this.flashLight(p, 520 * s, 0.75, 0xff9a45); this.blastFeel(p, s);
  },
  // ارتجاج الصورة ووميضها وموجتها بحسب القرب
  blastFeel(p, s) {
    const d = p.distanceTo(Game.camera.position), k = clamp(1 - (d - 4) / (42 * Math.sqrt(s)), 0, 1); Player.shake = Math.min(1.6, Player.shake + k * 1.15 * s); Player.punchP += k * 1.6 * s; Player.punchR += rand(-1, 1) * 0.03 * k * s;
    const v = _pv.copy(p).project(Game.camera), seen = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; Post.flash = Math.max(Post.flash, k * (seen ? 0.13 : 0.05) * Math.min(1.3, s)); Post.shockAt(p, clamp(1.6 - d / 40, 0.2, 1.3) * Math.min(1.2, s));
  },
  // انفجار الارتطام بالأرض: كرة نار صاعدة، حلقة غبار، تربة وشظايا، أثر احتراق
  groundBlast(p, s = 1) {
    // كرة النار أقرب إلى اللاعب قليلاً من الحطام فتبتلعه، ثم ينجلي الدخان عنه
    const by = WORLD.floorAt ? Math.max(0, p.y) : 0, g = _v3.set(p.x, by, p.z).clone(), cam = Game.camera.position, n = new V3(cam.x - g.x, 0, cam.z - g.z).normalize(), f = g.clone().addScaledVector(n, 4.2 * s);
    this.shot('boomB', f, 10.5 * s, { ground: true, tail: 0.9, flip: Math.random() < 0.5 });
    this.shot('boomA', _v1.copy(f).add(_v2.set(rand(-1, 1), 0, rand(-1, 1))), 8.5 * s, { ground: true, speed: 0.9, tail: 0.6 });
    this.shot('boomA', _v1.copy(f).add(_v2.set(rand(-1.5, 1.5) * s, 7.2 * s, 0)), 6.4 * s, { delay: 0.42, rot: rand(0, 6), tail: 0.8, vy: 2.4 });
    for (const [dx, dz, k, d] of [[-3.4, 1.4, 1, 0.02], [3.6, 1.2, 1.1, 0.05], [0.4, 2.8, 1.25, 0.08]]) this.shot('dust', _v1.set(f.x + n.z * dx * s + n.x * dz * s, by, f.z - n.x * dx * s + n.z * dz * s), 10 * s * k, { ground: true, delay: d, flip: dx > 0, op: 0.85, speed: 0.55, tint: [2.6, 2.1, 1.5] });
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), v = rand(7, 17) * s; this.puffs.spawn({ x: g.x + Math.cos(a) * s, y: by + rand(0.2, 0.7) * s, z: g.z + Math.sin(a) * s, vx: Math.cos(a) * v, vy: rand(0.2, 1.6), vz: Math.sin(a) * v, s0: rand(1, 1.8) * s, s1: rand(4.2, 7) * s, life: rand(1.6, 3.2), c: [0.36, 0.29, 0.2], a: 0.55, drag: 2.3 }); }
    this.burst(g.clone().setY(by + 0.6), 130, 30 * Math.sqrt(s), 0.3, 0.02, 1.3);
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.283), v = rand(4, 16) * Math.sqrt(s); this.bit(g.clone().setY(by + 0.8), new V3(Math.cos(a) * v, rand(6, 19) * Math.sqrt(s), Math.sin(a) * v), rand(0.1, 0.5) * s, rand(2, 4.2), i < 8 ? rand(0.9, 1.6) * s : 0); }
    const mark = by < 0.6 ? this.burn(g, 11 * s) : null; this.flashLight(g.clone().setY(by + 3 * s), 900 * s, 1.1, 0xff8a38); this.blastFeel(g.setY(by + 2), 1.35 * s); return mark;
  },
  burn(p, size) { const b = this.burns[this.burnI++ % this.burns.length]; b.position.set(p.x, (WORLD.floorAt && p.y < 0.6 ? Math.max(0, p.y) : 0) + 0.02 + (this.burnI % 4) * 0.004, p.z); b.scale.set(size, 1, size); b.rotation.y = rand(0, 6); b.visible = true; b.material.opacity = 1; const id = b.userData.id = this.burnI; return (k) => { if (b.userData.id === id) { b.material.opacity = k; b.visible = k > 0; } }; },
};
const _zAxis = new V3(0, 0, 1);
const dirRand = (v) => { let l; do { v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); l = v.lengthSq(); } while (l > 1 || l < 0.01); return v.divideScalar(Math.sqrt(l)); };
