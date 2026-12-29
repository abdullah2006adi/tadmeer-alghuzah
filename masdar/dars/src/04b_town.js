// ===================== خريطة «الحي القديم»: بُنيت في أنريل بخامات حقيقية وصُوّرت جداراً جداراً، وهنا تُلبس الصور مجسماً خفيفاً =====================
const Town = {
  name: 'الحي القديم', T: {}, U: null, K: 1.7, REF: [1.5, 1.7, 2],
  files: ['sky', 'city', 'sheet0', 'sheet1', 'sheet2', 'ground', 'groundf', 'gw', 'bills'],
  opt(n) { return { aniso: n === 'sky' || n === 'bills' ? 1 : MAX_ANISO, mip: n !== 'sky' }; },
  async load(tick) {
    const R = await Promise.all([Assets.get('t/town.glb').then(tick), Assets.get('t/town.json', 'json').then(tick), Assets.get('t/det_s.webp', 'blob').then((b) => this.grain(b, 512)).then(tick), ...this.files.map((n) => Assets.tex(`t/${n}_s.webp`, this.opt(n)).then((t) => { this.T[n] = t; tick(); }))]);
    this.glb = (await Assets.loader.parseAsync(R[0], '')).scene; this.J = R[1]; this.T.det = R[2]; Object.assign(WORLD.spawn, this.J.spawn); Object.assign(WORLD.playCenter, this.J.center);
    for (const c of this.J.col) WORLD.colliders.push(c[0] === 'c' ? { cyl: true, x: c[1], z: c[2], r: c[3], y0: c[4], y1: c[5], minX: c[1] - c[3], maxX: c[1] + c[3], minZ: c[2] - c[3], maxZ: c[2] + c[3], minY: c[4], maxY: c[5] } : { minX: c[0], maxX: c[1], minY: c[2], maxY: c[3], minZ: c[4], maxZ: c[5], tag: c[6] });
    WORLD.shadeAt = (p) => this.shade(p); WORLD.floorAt = (x, z) => Planes.heightAt(x, z); // ارتفاع سطح البيت في الموضع، أو صفر في الشارع
  },
  // حبيبات الخامات الحقيقية (تسع خامات) في طبقات، تزيد حدة الصور عند الاقتراب
  async grain(blob, n) {
    const im = await createImageBitmap(blob, { colorSpaceConversion: 'none' }), c = cnv(n * 3, n * 3), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, n * 3, n * 3);
    const out = new Uint8Array(n * n * 9); for (let i = 0; i < 9; i++) { const d = x.getImageData((i % 3) * n, ((i / 3) | 0) * n, n, n).data; for (let k = 0, o = i * n * n; k < n * n; k++) out[o + k] = d[k * 4]; }
    const t = new THREE.DataArrayTexture(out, n, n, 9); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  },
  async loadBig() {
    for (const n of this.files) try { const t = await Assets.tex(`t/${n}.webp`, this.opt(n)), o = this.T[n]; Game.renderer.initTexture(t); this.T[n] = t; this.U[n].value = t; o.dispose(); } catch (e) { return; }
    try { const t = await this.grain(await Assets.get('t/det.webp', 'blob'), 1024), o = this.T.det; Game.renderer.initTexture(t); this.T.det = t; this.U.det.value = t; o.dispose(); } catch (e) { /* */ }
  },
  // الصورة فيها ضوء الشمس والسماء كما صُوّرت، ولا نضيف إلا وميض الانفجارات وظل الطائرات
  photo(sh, map) {
    Object.assign(sh.uniforms, { uDet: this.U.det, uT: this.U.time, fogC: FOGU.fogC, fogK: FOGU.fogK });
    let L = THREE.ShaderChunk.lights_fragment_begin; const a = L.indexOf('getDirectionalLightInfo( directionalLight, directLight );'), b = L.indexOf('RE_Direct(', a);
    L = L.slice(0, a) + 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color = vec3(1.0);' + L.slice(a + 'getDirectionalLightInfo( directionalLight, directLight );'.length, b) + 'dynS = min(dynS, directLight.color.r); directLight.color = vec3(0.0); ' + L.slice(b);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uDet; uniform vec3 fogC; uniform float fogK, uT; varying vec3 vWP; float dynS = 1.0;')
      .replace('#include <map_fragment>', map + `\n diffuseColor.rgb = lit * 0.40;`).replace('#include <lights_fragment_begin>', L)
      .replace('#include <opaque_fragment>', `outgoingLight = reflectedLight.directDiffuse + lit * (1.0 - (1.0 - dynS) * sunV * 0.70);\n#include <opaque_fragment>\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, 1.0 - exp(-length(vViewPosition) * fogK));`);
  },
  async init(scene, renderer) {
    this.scene = scene; const T = this.T, U = this.U = { time: { value: 0 }, det: { value: T.det }, eye: { value: new V3() } }; for (const n of this.files) U[n] = { value: T[n] };
    FOGU.fogC.value.setRGB(0.80, 0.76, 0.70); FOGU.fogK.value = 0.0011; const K = this.K.toFixed(2);
    // ---- السماء: صورة حقيقية، شمسها في موضع شمس اللعبة نفسه
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { map: U.sky, sun: { value: SUN_DIR } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec3 vD; void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y, -1.0, 1.0)) * 57.29578; vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, clamp((el + 2.0) / 92.0, 0.002, 0.998));
        // تنعيم زرقة السماء الصافية (تزول مربعات ضغط الصورة)
        float h = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853, q = 0.35 + 0.65 * fract(h * 7.31); vec2 o = vec2(cos(h), sin(h)) * q; vec3 e0 = texture2D(map, uv).rgb, e1 = (texture2D(map, uv + o * vec2(0.0045, 0.016)).rgb + texture2D(map, uv - o * vec2(0.0045, 0.016)).rgb + texture2D(map, uv + vec2(o.y, -o.x) * vec2(0.0030, 0.0105)).rgb + texture2D(map, uv - vec2(o.y, -o.x) * vec2(0.0030, 0.0105)).rgb) * 0.25; vec3 df = abs(e1 - e0); e0 = mix(e1, e0, smoothstep(0.010, 0.022, max(df.r, max(df.g, df.b))));
        vec3 c = pow(e0, vec3(2.2)) * 2.6; float s = max(dot(d, sun), 0.0); c += vec3(1.0, 0.92, 0.76) * (pow(s, 2600.0) * 22.0 + pow(s, 110.0) * 0.35); gl_FragColor = vec4(c, 1.0); ${Post.on ? '' : 'gl_FragColor.rgb = pow(clamp(c / (0.35 + c * 0.75), 0.0, 1.0), vec3(1.0 / 2.2));'} }` }));
    sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky); WORLD.sky = sky;
    const es = new THREE.Scene(), s2 = sky.clone(); s2.material = sky.material.clone(); s2.material.uniforms.map = U.sky; s2.material.fragmentShader = s2.material.fragmentShader.replace('pow(s, 2600.0) * 22.0', '0.0'); es.add(s2);
    const gd = new THREE.Mesh(new THREE.CircleGeometry(300, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.70, 0.55, 0.38), toneMapped: false })); gd.rotation.x = -Math.PI / 2; gd.position.y = -1.6; es.add(gd);
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 11, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.46, 0.36, 0.25), side: THREE.BackSide, toneMapped: false })); rg.position.y = 3; es.add(rg);
    const pm = new THREE.PMREMGenerator(renderer), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; WORLD.env = pm.fromScene(es, 0.02, 0.1, 900).texture; renderer.toneMapping = tm; scene.environment = WORLD.env; scene.environmentIntensity = 1.0;
    // ---- بقية المدينة: صورة دائرية من أنريل على أسطوانة بعيدة
    const R = 74, y0 = this.REF[1] + R * Math.tan(this.J.city[0] * DEG), y1 = this.REF[1] + R * Math.tan(this.J.city[1] * DEG), cg = new THREE.CylinderGeometry(R, R, y1 - y0, 96, 1, true); cg.translate(this.REF[0], (y0 + y1) / 2, this.REF[2]);
    const city = new THREE.Mesh(cg, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: U.city, ref: { value: new V3(...this.REF) }, el: { value: new THREE.Vector2(...this.J.city) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D map; uniform vec3 ref; uniform vec2 el; varying vec3 vP; void main(){ vec3 d = vP - ref; float u = atan(d.z, d.x) / 6.2831853 + 0.5, e = atan(d.y, length(d.xz)) * 57.29578, u2 = fract(u + 0.5) - 0.5; vec2 q = vec2(u, (e - el.x) / (el.y - el.x)); vec4 c = textureGrad(map, q, vec2(abs(dFdx(u)) < abs(dFdx(u2)) ? dFdx(u) : dFdx(u2), dFdx(q.y)), vec2(abs(dFdy(u)) < abs(dFdy(u2)) ? dFdy(u) : dFdy(u2), dFdy(q.y))); c.rgb = pow(c.rgb, vec3(2.2)) * ${K}; gl_FragColor = vec4(c.rgb * c.a, c.a); }` }));
    city.renderOrder = -9; city.frustumCulled = false; scene.add(city);
    // ---- الضوء: للطائرات والحطام، وظلها على الأرض والجدران
    const sun = this.sun = new THREE.DirectionalLight(SUN_COL, SUN_E); sun.position.copy(SUN_DIR).multiplyScalar(60); scene.add(sun, sun.target);
    // ---- الأرض
    const [N0, N1, M0, M1] = this.J.near, [X0, X1, Z0, Z1] = this.J.ground, gm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
    gm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uG: U.ground, uF: U.groundf, uW: U.gw }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;'); sh.fragmentShader = 'uniform sampler2D uG, uF, uW;\n' + sh.fragmentShader;
      this.photo(sh, `vec2 gu = (vWP.xz - vec2(${X0.toFixed(1)}, ${Z0.toFixed(1)})) / vec2(${(X1 - X0).toFixed(1)}, ${(Z1 - Z0).toFixed(1)}); gu.y = 1.0 - gu.y; vec2 nu = (vWP.xz - vec2(${N0.toFixed(1)}, ${M0.toFixed(1)})) / vec2(${(N1 - N0).toFixed(1)}, ${(M1 - M0).toFixed(1)}), ne = min(nu, 1.0 - nu); nu.y = 1.0 - nu.y; vec4 ph = mix(texture2D(uF, gu), texture2D(uG, nu), smoothstep(0.0, 0.04, min(ne.x, ne.y))); vec3 w = texture2D(uW, gu).rgb; vec3 lit = pow(ph.rgb, vec3(2.2)) * ${K}; float sunV = ph.a; { vec2 p = vWP.xz; float d = mix(mix(texture(uDet, vec3(p * 0.48, 6.0)).r, texture(uDet, vec3(p * 0.40, 7.0)).r, w.g), texture(uDet, vec3(p * 0.25, 8.0)).r, w.r); lit *= mix(1.0, d * 2.0, 0.9); }`);
    };
    const gg = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0); gg.rotateX(-Math.PI / 2); gg.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); const ground = this.ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.renderOrder = -2; scene.add(ground);
    // ---- المباني والأغراض
    this.props = []; const mats = [0, 1, 2].map((i) => {
      const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { uS: U['sheet' + i] });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv1; attribute vec4 color; uniform float uT; varying vec2 vA, vDu; varying float vL; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = uv; vDu = uv1 * 64.0; vL = floor(color.r * 255.0 + 0.5); vWP = (modelMatrix * vec4(position, 1.0)).xyz; if (vL > 11.5) { float k = clamp(1.0 - vDu.y / 0.9, 0.0, 1.0); transformed += (vec3(0.05, 0.0, 0.035) * sin(uT * 1.7 + vWP.x * 2.3 + vWP.z * 1.9 + vDu.y * 2.0) + vec3(0.02, 0.0, 0.03) * sin(uT * 3.9 + vWP.z * 5.0)) * k / length(modelMatrix[0].xyz); }');
        sh.uniforms.uT = U.time; sh.fragmentShader = 'uniform sampler2D uS; varying vec2 vA, vDu; varying float vL;\nconst vec2 DS[9] = vec2[9](vec2(0.0), vec2(0.0, 0.33333), vec2(1.0, 0.5), vec2(2.0, 0.45454), vec2(3.0, 0.52632), vec2(4.0, 0.25), vec2(3.0, 0.58824), vec2(3.0, 0.6), vec2(5.0, 0.65));\n' + sh.fragmentShader;
        this.photo(sh, `vec4 ph = texture2D(uS, vA); vec3 lit = pow(ph.rgb, vec3(2.2)) * ${K}; float sunV = ph.a; { int l = int(vL + 0.5); vec2 g = l > 0 && l < 9 ? DS[l] : vec2(0.0); float d = texture(uDet, vec3(vec2(vDu.x, 1.0 - vDu.y) * max(g.y, 0.3), g.x)).r; if (g.y > 0.0) lit *= mix(1.0, d * 2.0, 0.85); }`);
      };
      return m;
    });
    this.glb.traverse((o) => { if (o.isMesh) this.props.push(o); }); this.props.forEach((o) => { o.material = mats[+(/s([0-2])$/.exec(o.name) || /s([0-2])$/.exec(o.parent.name))[1]]; o.receiveShadow = true; o.castShadow = false; o.frustumCulled = false; }); scene.add(this.glb);
    // ---- النخيل والأعشاب: صورة كل نبتة في مكانها، تستدير نحو اللاعب وتتمايل قليلاً
    const bl = this.J.bills, n = bl.length, P = new Float32Array(n * 12), Q = new Float32Array(n * 12), V = new Float32Array(n * 8), I = [];
    bl.forEach((b, i) => { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([a, h], k) => { const o = i * 4 + k; P.set([b.x, b.y || 0, b.z], o * 3); Q.set([(b.cx || 0) + a * b.w / 2, b.y0 + h * b.h, b.sway], o * 3); V.set([a < 0 ? b.u[0] : b.u[2], h ? b.u[3] : b.u[1]], o * 2); }); I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(P, 3)); bg.setAttribute('q', new THREE.BufferAttribute(Q, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(V, 2)); bg.setIndex(I);
    const bm = this.bills = new THREE.Mesh(bg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: U.bills, eye: U.eye, uT: U.time },
      vertexShader: 'attribute vec3 q; uniform vec3 eye; uniform float uT; varying vec2 vU; void main(){ vU = uv; vec2 d = normalize(eye.xz - position.xz); vec3 r = vec3(d.y, 0.0, -d.x); float s = q.z * (sin(uT * 1.1 + position.x) + 0.5 * sin(uT * 2.7 + position.z)); vec3 p = position + r * (q.x + s * q.y * q.y * 0.01) + vec3(0.0, q.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform sampler2D map; varying vec2 vU; void main(){ vec4 c = texture2D(map, vU); if (c.a < 0.01) discard; gl_FragColor = vec4(pow(c.rgb, vec3(2.2)) * ${K} * c.a, c.a); }` })); bm.frustumCulled = false; bm.renderOrder = -8; scene.add(bm);
    if (Game.quality === 'high') { sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -34; c.right = c.top = 34; c.near = 10; c.far = 140; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3; renderer.shadowMap.autoUpdate = true; }
  },
  // هل اللاعب في ظل مبنى؟ لتخفت شمس السلاح واليدين معه
  shade(p) { const now = performance.now(); if (!(now - (this.shT || 0) < 160)) { this.shT = now; const h = worldRaycast(_v1.set(p.x, p.y + 1.5, p.z).clone(), SUN_DIR, 60); this.shV = h && !h.ground ? 1 : 0; } return this.shV || 0; },
  update(dt) {
    this.U.time.value += dt; this.U.eye.value.copy(Game.camera.position);
    if (this.sun.castShadow) { const p = Planes.list.length ? Planes.list[Planes.list.length - 1].pos : null, t = this.sun.target.position; if (p) t.set(p.x + 6, 0, p.z - 6); else t.set(0, 0, -12); this.sun.position.copy(t).addScaledVector(SUN_DIR, 70); }
    this.dT = (this.dT || 0) - dt; if (this.dT <= 0 && FX.puffs) { this.dT = rand(0.9, 1.8); FX.puffs.spawn({ x: Player.pos.x + rand(-14, 8), y: rand(0.15, 0.4), z: Player.pos.z + rand(-16, 6), vx: rand(1.0, 2.2), vy: 0.05, vz: rand(-0.3, 0.3), s0: rand(1.0, 1.8), s1: rand(3, 4.6), life: rand(3, 5), c: [0.62, 0.51, 0.37], a: 0.07, fi: 1.4 }); }
  },
};
