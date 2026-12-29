// ===================== خريطة «ساحة المطار»: قاعدة جوية صحراوية. سماء مصوّرة، وأرض بثلاث خامات حقيقية، وضوء وظلال محسوبة مسبقاً =====================
const SUN_DIR = new V3(-0.479, 0.742, 0.469).normalize();
const SUN_COL = new THREE.Color(1, 0.93, 0.8), SUN_E = 6.0;
const WORLD = { colliders: [], bounds: null, spawn: { x: 0, z: 6, yaw: 0 }, playCenter: { x: 0, z: 0 } };
const Airbase = {
  name: 'ساحة المطار', T: {}, U: null,
  files: ['sky', 'props_c', 'props_n', 'lm_props', 'lm_ground', 'macro_c', 'macro_m', 'g_sand_c', 'g_sand_n', 'g_grav_c', 'g_grav_n', 'g_asph_c', 'g_asph_n'],
  opt(n) { const g = n.startsWith('g_'); return { mip: n !== 'sky', aniso: g || n.startsWith('macro') ? MAX_ANISO : n.startsWith('props') ? 4 : 1, repeat: g }; },
  async load(tick) {
    const R = await Promise.all([Assets.get('w/near.glb').then(tick), Assets.get('w/far.glb').then(tick), Assets.get('w/col.json', 'json').then(tick), ...this.files.map((n) => Assets.tex(`w/${n}_s.webp`, this.opt(n)).then((t) => { this.T[n] = t; tick(); }))]);
    this.glb = []; for (const b of R.slice(0, 2)) this.glb.push((await Assets.loader.parseAsync(b, '')).scene);
    for (const c of R[2]) WORLD.colliders.push(c[0] === 'c' ? { cyl: true, x: c[1], z: c[2], r: c[3], y0: c[4], y1: c[5], minX: c[1] - c[3], maxX: c[1] + c[3], minZ: c[2] - c[3], maxZ: c[2] + c[3], minY: c[4], maxY: c[5] } : { minX: c[0], maxX: c[1], minY: c[2], maxY: c[3], minZ: c[4], maxZ: c[5], tag: c[6] });
  },
  // النسخ الكاملة الدقة تحلّ محل الصغيرة بعد بدء اللعب
  async loadBig() { for (const n of this.files) try { const t = await Assets.tex(`w/${n}.webp`, this.opt(n)), o = this.T[n]; Game.renderer.initTexture(t); this.T[n] = t; this.U[n].value = t; o.dispose(); } catch (e) { return; } },
  // ضوء الشمس × ظلها المحسوب، وضوء السماء والارتداد من الخريطة الضوئية
  lit(sh, lm) {
    const L = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= wLM.a;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', 'vec4 wLM = ' + lm + '; wLM.rgb = pow(wLM.rgb, vec3(2.2)) * 0.8;\n' + L)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance = vec3(0.0); irradiance = wLM.rgb * 3.14159; radiance *= clamp(dot(wLM.rgb, vec3(1.1)), 0.05, 1.0);');
  },
  async init(scene, renderer) {
    this.scene = scene; const T = this.T, U = this.U = {}; for (const n of this.files) U[n] = { value: T[n] };
    // ---- السماء والتلال: كرة ترافق اللاعب
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { map: U.sky, sun: { value: SUN_DIR }, hor: { value: new THREE.Color(0.83, 0.656, 0.483) } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 sun, hor; varying vec3 vD; void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, (el + 2.0) / 92.0);
        vec3 c = pow(texture2D(map, vec2(uv.x, clamp(uv.y, 0.002, 0.999))).rgb, vec3(2.2)) * 1.6; c = mix(hor, c, smoothstep(-2.0, -1.2, el)); float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.9, 0.72) * (pow(s, 2200.0) * 26.0 + pow(s, 90.0) * 0.55 + pow(s, 9.0) * 0.08); gl_FragColor = vec4(c, 1.0); ${Post.on ? '' : 'gl_FragColor.rgb = pow(clamp(c / (0.35 + c * 0.75), 0.0, 1.0), vec3(1.0 / 2.2));'} }` }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); WORLD.sky = sky;
    // انعكاسات البيئة من السماء نفسها ومن رمل مضاء
    const es = new THREE.Scene(), s2 = sky.clone(); s2.material = sky.material.clone(); s2.material.uniforms.map = U.sky; s2.material.fragmentShader = s2.material.fragmentShader.replace('pow(s, 2200.0) * 26.0', '0.0'); es.add(s2); const gd = new THREE.Mesh(new THREE.CircleGeometry(300, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.80, 0.61, 0.41), toneMapped: false })); gd.rotation.x = -Math.PI / 2; gd.position.y = -1.6; es.add(gd);
    const pm = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; WORLD.env = pm.fromScene(es, 0.02, 0.1, 900).texture; renderer.toneMapping = tm; scene.environment = WORLD.env; scene.environmentIntensity = 1.0;
    // ---- الضوء
    const sun = this.sun = new THREE.DirectionalLight(SUN_COL, SUN_E); sun.position.copy(SUN_DIR).multiplyScalar(60); scene.add(sun, sun.target);
    // ---- الأرض
    const gm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    gm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uMac: U.macro_c, uMsk: U.macro_m, uLM: U.lm_ground, sC: U.g_sand_c, sN: U.g_sand_n, gC: U.g_grav_c, gN: U.g_grav_n, aC: U.g_asph_c, aN: U.g_asph_n, fogC: FOGU.fogC, fogK: FOGU.fogK });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uMac, uMsk, uLM, sC, sN, gC, gN, aC, aN; uniform vec3 fogC; uniform float fogK;')
        .replace('#include <map_fragment>', `vec2 P = vWP.xz; vec2 mu = vec2(P.x / 200.0 + 0.5, 0.5 - (P.y + 16.0) / 200.0); vec4 msk = texture2D(uMsk, mu); vec3 mac = pow(texture2D(uMac, mu).rgb, vec3(2.2));
          vec2 em = abs(mu - 0.5); float ed = smoothstep(0.455, 0.498, max(em.x, em.y)); mac = mix(mac, vec3(0.552, 0.425, 0.288), ed); msk = mix(msk, vec4(0.0), ed); if (max(em.x, em.y) > 0.5) { mac = vec3(0.552, 0.425, 0.288); msk = vec4(0.0); }
          { float w = texture2D(sN, P * 0.0041).b * 0.6 + texture2D(sC, P.yx * 0.0013 + 0.37).g; mac *= mix(1.0, 0.72 + 0.42 * w, ed + step(0.5, max(em.x, em.y)) * (1.0 - ed)); msk.g = max(msk.g, smoothstep(0.55, 0.9, w) * 0.7 * ed); }
          vec2 q1 = P * 0.42, q2 = mat2(0.8, -0.6, 0.6, 0.8) * P * 0.097; vec4 snA = texture2D(sN, q1), grA = texture2D(gN, P * 0.31), asA = texture2D(aN, P * 0.27);
          vec3 dS = pow(texture2D(sC, q1).rgb, vec3(2.2)) * (0.55 + 0.9 * pow(texture2D(sC, q2).g, 2.2)), dG = pow(texture2D(gC, P * 0.31).rgb, vec3(2.2)), dA = pow(texture2D(aC, P * 0.27).rgb, vec3(2.2));
          float gk = smoothstep(0.32, 0.62, msk.g * 0.75 + (grA.b - 0.5) * 0.9), ak = smoothstep(0.30, 0.70, msk.r + (snA.b - 0.4) * 0.35);
          vec3 det = mix(mix(dS, dG, gk), dA, ak) * 2.0; diffuseColor.rgb = mac * det;
          vec2 nxy = mix(mix((snA.xy * 2.0 - 1.0) * 1.1, (grA.xy * 2.0 - 1.0) * 1.25, gk), (asA.xy * 2.0 - 1.0) * 0.9, ak);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.97, 0.80, ak);')
        .replace('#include <normal_fragment_maps>', 'vec3 nW = normalize(vec3(nxy.x, 1.0, nxy.y)); normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, 1.0 - exp(-length(vViewPosition) * fogK));');
      this.lit(sh, 'texture2D(uLM, vec2((vWP.x + 44.0) / 88.0, (28.0 - vWP.z) / 88.0)); { vec2 le = smoothstep(vec2(0.0), vec2(0.03), 0.5 - abs(vec2((vWP.x + 44.0) / 88.0, (28.0 - vWP.z) / 88.0) - 0.5)); wLM = mix(vec4(0.70, 0.735, 0.86, 1.0), wLM, le.x * le.y); }');
    };
    const gg = new THREE.CircleGeometry(420, 72); gg.rotateX(-Math.PI / 2); const ground = this.ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.renderOrder = -2; scene.add(ground);
    // ---- المباني والسواتر
    const pmat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    pmat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uC: U.props_c, uN: U.props_n, uLM: U.lm_props, fogC: FOGU.fogC, fogK: FOGU.fogK });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; varying vec2 vA, vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = vec2(uv.x, 1.0 - uv.y); vL = vec2(uv1.x, 1.0 - uv1.y);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vA, vL; uniform sampler2D uC, uN, uLM; uniform vec3 fogC; uniform float fogK;')
        .replace('#include <map_fragment>', 'diffuseColor.rgb = pow(texture2D(uC, vA).rgb, vec3(2.2)); vec3 pn = texture2D(uN, vA).rgb;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(pn.b, 0.08, 1.0);')
        .replace('#include <normal_fragment_maps>', `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vA), s1 = dFdy(vA); vec3 a = cross(q1, normal), b = cross(normal, q0); vec3 Tg = a * s0.x + b * s1.x, Bg = a * s0.y + b * s1.y; float d = max(dot(Tg, Tg), dot(Bg, Bg)); float k = d == 0.0 ? 0.0 : inversesqrt(d); vec2 m = (pn.xy * 2.0 - 1.0); normal = normalize(Tg * m.x * k + Bg * m.y * k + normal * sqrt(max(0.05, 1.0 - dot(m, m)))); }`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, 1.0 - exp(-length(vViewPosition) * fogK));');
      this.lit(sh, 'texture2D(uLM, vL)');
    };
    this.props = []; for (const g of this.glb) { g.traverse((o) => { if (o.isMesh) { o.material = pmat; o.receiveShadow = true; o.castShadow = false; o.matrixAutoUpdate = true; this.props.push(o); } }); scene.add(g); }
    this.scatter(scene);
    if (Game.quality === 'high') { // ظلال الطائرات على الأرض
      sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 10; c.far = 140; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; renderer.shadowMap.autoUpdate = true;
    }
  },
  // أحجار وشجيرات يابسة متناثرة خارج الأرض المرصوفة
  scatter(scene) {
    let seed = 71; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + (b - a) * R();
    const free = (x, z) => { if (Math.abs(x) < 24 && z > -16 && z < 22.5) return false; if (z < -23 && z > -55) return false; if (z < -58 && z > -76 && x > -62 && x < 42) return false; for (const c of WORLD.colliders) if (c.tag !== 'invisible' && x > c.minX - 0.8 && x < c.maxX + 0.8 && z > c.minZ - 0.8 && z < c.maxZ + 0.8) return false; return true; };
    // حجر: كرة مشوّهة بضجيج، ثلاثة أشكال
    const lit = { color: 0xffffff, roughness: 0.95 }, D = new THREE.Object3D();
    for (let k = 0; k < 3; k++) {
      const g = new THREE.IcosahedronGeometry(1, 2), P = g.attributes.position, h = [rr(0, 9), rr(0, 9), rr(0, 9)], C = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { const v = _v1.fromBufferAttribute(P, i), n = 1 + 0.24 * Math.sin(v.x * 3.1 + h[0]) * Math.sin(v.y * 2.7 + h[1]) + 0.16 * Math.sin(v.z * 5.3 + h[2] + v.x * 2) + 0.07 * Math.sin(v.y * 11 + v.z * 9); v.multiplyScalar(n); v.y *= 0.62; if (v.y < -0.12) v.y = -0.12; P.setXYZ(i, v.x, v.y, v.z); const s = 0.78 + 0.3 * Math.sin(v.y * 14 + v.x * 3) * 0.3 + v.y * 0.32; C[i * 3] = 0.43 * s; C[i * 3 + 1] = 0.335 * s; C[i * 3 + 2] = 0.235 * s; }
      g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); const N = Game.quality === 'high' ? 90 : 45, m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, flatShading: true }, lit)), N); let c = 0, t = 0;
      while (c < N && t++ < 3000) { const a = rr(0, 6.283), d = 16 + 66 * Math.sqrt(R()), x = Math.cos(a) * d, z = -8 + Math.sin(a) * d; if (!free(x, z)) continue; const s = Math.pow(R(), 3.2) * 0.62 + 0.07; D.position.set(x, 0, z); D.rotation.set(rr(-0.2, 0.2), rr(0, 6.28), rr(-0.2, 0.2)); D.scale.set(s, s * rr(0.7, 1.1), s * rr(0.7, 1.2)); D.updateMatrix(); m.setMatrixAt(c++, D.matrix); }
      m.count = c; m.frustumCulled = false; scene.add(m);
    }
    // شجيرة صحراوية: أغصان يابسة مرسومة على ألواح متقاطعة
    const S = 512, c = cnv(S, S), x = c.getContext('2d'); x.lineCap = 'round';
    const br = (X, Y, a, L, w, dep) => { if (dep > 6 || L < 5) return; const X1 = X + Math.cos(a) * L, Y1 = Y + Math.sin(a) * L, l = rr(0, 1); x.strokeStyle = dep < 3 ? `rgb(${96 + l * 24},${76 + l * 20},${50 + l * 14})` : `rgb(${128 + l * 40},${116 + l * 34},${66 + l * 24})`; x.lineWidth = w; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo((X + X1) / 2 + rr(-6, 6), (Y + Y1) / 2 + rr(-6, 6), X1, Y1); x.stroke(); const n = dep < 2 ? 3 : R() < 0.75 ? 2 : 3; for (let i = 0; i < n; i++) br(X1, Y1, a + rr(-0.62, 0.62), L * rr(0.66, 0.9), w * 0.68, dep + 1); if (dep > 3) for (let i = 0; i < 3; i++) { x.fillStyle = `rgb(${120 + rr(0, 45)},${116 + rr(0, 36)},${64 + rr(0, 22)})`; x.beginPath(); x.ellipse(X1 + rr(-7, 7), Y1 + rr(-7, 7), rr(2, 5.5), rr(1.2, 2.4), rr(0, 3), 0, 7); x.fill(); } };
    for (let i = 0; i < 11; i++) br(S / 2 + rr(-26, 26), S - 6, -Math.PI / 2 + rr(-1.02, 1.02), rr(56, 96), rr(3.5, 6), 0);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const pg = [0, 1, 2].map((i) => { const g = new THREE.PlaneGeometry(1.5, 1.15); g.translate(0, 0.53, 0); g.rotateY(i * Math.PI / 3); const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0); return g; }), bg = THREE.mergeGeometries(pg), N = Game.quality === 'high' ? 170 : 80, bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 1 }), N); let n = 0, t = 0;
    while (n < N && t++ < 4000) { const a = rr(0, 6.283), d = 20 + 78 * Math.sqrt(R()), X = Math.cos(a) * d, Z = -8 + Math.sin(a) * d; if (!free(X, Z)) continue; const s = rr(0.45, 1.15); D.position.set(X, -0.03, Z); D.rotation.set(0, rr(0, 6.28), 0); D.scale.set(s, s * rr(0.7, 1.05), s); D.updateMatrix(); bm.setMatrixAt(n++, D.matrix); } bm.count = n; bm.frustumCulled = false; scene.add(bm);
  },
  update(dt) {
    if (this.sun.castShadow) { const p = Planes.list.length ? Planes.list[Planes.list.length - 1].pos : null, t = this.sun.target.position; if (p) t.set(p.x + 6, 0, p.z - 6); else t.set(0, 0, -12); this.sun.position.copy(t).addScaledVector(SUN_DIR, 70); }
    // غبار خفيف يسوقه الهواء على سطح الأرض
    this.dT = (this.dT || 0) - dt; if (this.dT <= 0 && FX.puffs) { this.dT = rand(0.5, 1.1); const a = rand(0, 6.28), d = rand(12, 30); FX.puffs.spawn({ x: Player.pos.x + Math.cos(a) * d - 6, y: rand(0.2, 0.5), z: Player.pos.z + Math.sin(a) * d, vx: rand(1.6, 3.2), vy: 0.05, vz: rand(-0.4, 0.4), s0: rand(1.4, 2.4), s1: rand(4, 6.5), life: rand(3, 5), c: [0.52, 0.42, 0.3], a: 0.085, fi: 1.4 }); }
  },
};
function worldRaycast(o, d, maxT) {
  let best = null;
  const cols = WORLD.colliders;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (c.tag === 'invisible') continue;
    const r = c.cyl ? rayCylinder(o.x, o.y, o.z, d.x, d.y, d.z, c, maxT) : rayAABB(o.x, o.y, o.z, d.x, d.y, d.z, c, maxT);
    if (r && (!best || r.t < best.t)) { best = r; maxT = r.t; }
  }
  // الأرض
  if (d.y < -1e-6) {
    const t = -o.y / d.y;
    if (t > 0 && t < maxT && (!best || t < best.t)) best = { t, nx: 0, ny: 1, nz: 0, ground: true };
  }
  return best;
}

