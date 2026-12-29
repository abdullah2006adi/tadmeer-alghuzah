// ===================== المعالجة النهائية للصورة: ألوان عالية المدى، توهّج، درجات لونية سينمائية =====================
const Post = {
  on: false, bloom: 0.5, exposure: 0.84, flash: 0, hurt: 0,
  init(renderer, q) {
    const gl = renderer.getContext(); this.r = renderer;
    this.on = !!(renderer.capabilities.isWebGL2 !== false && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')));
    this.samples = q === 'high' ? 4 : 2; this.levels = q === 'high' ? 5 : 4;
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.mesh = new THREE.Mesh(geo); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    const mat = (fs, u, extra) => new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }, extra));
    // تصغير متدرّج يُبقي ما زاد سطوعه على سطوع السماء، ثم تكبير بالجمع
    this.mDown = mat(`uniform sampler2D t; uniform vec2 px; uniform float first;
      vec3 g(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.05, 2.6, l) ; c /= (1.0 + l * 0.12); } return c; }
      void main(){ vec3 c = g(vec2(0.0)) * 4.0 + g(vec2(-1.0,-1.0)) + g(vec2(1.0,-1.0)) + g(vec2(-1.0,1.0)) + g(vec2(1.0,1.0)); gl_FragColor = vec4(c / 8.0, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.mUp = mat(`uniform sampler2D t; uniform vec2 px; uniform float k;
      vec3 g(float x, float y){ return texture2D(t, vUv + vec2(x, y) * px).rgb; }
      void main(){ vec3 c = g(-2.0,0.0) + g(2.0,0.0) + g(0.0,-2.0) + g(0.0,2.0) + 2.0 * (g(-1.0,1.0) + g(1.0,1.0) + g(-1.0,-1.0) + g(1.0,-1.0)); gl_FragColor = vec4(c / 12.0 * k, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mEnd = mat(`uniform sampler2D t, b; uniform float kb, ex, time, flash, hurt, asp; uniform vec2 shock; uniform float shockR, shockA;
      vec3 fit(vec3 v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
      vec3 aces(vec3 c){
        const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        return clamp(B * fit(A * c), 0.0, 1.0); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv, q = uv - 0.5;
        // موجة الانفجار: حلقة رقيقة تنكسر الصورة خلفها لحظة
        if (shockA > 0.001) { vec2 d = (uv - shock) * vec2(asp, 1.0); float l = length(d); float w = exp(-pow((l - shockR) / 0.035, 2.0)); uv -= d / max(l, 1e-3) * w * shockA / vec2(asp, 1.0); }
        vec3 c;
        float ca = 0.0008 + hurt * 0.006;
        c.r = texture2D(t, uv + q * ca).r; c.g = texture2D(t, uv).g; c.b = texture2D(t, uv - q * ca).b;
        c = min(c, vec3(60.0)) + texture2D(b, uv).rgb * kb;
        c += vec3(1.0, 0.82, 0.58) * flash;
        c = aces(c * ex / 0.6);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.06);
        // ظلال مائلة إلى الزرقة وأضواء دافئة، وتباين خفيف
        c *= mix(vec3(0.93, 0.985, 1.07), vec3(1.03, 1.0, 0.955), smoothstep(0.04, 0.6, l));
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
        float v = dot(q * vec2(1.05, 1.0), q * vec2(1.05, 1.0)); c *= 1.0 - smoothstep(0.10, 0.75, v) * 0.36;
        c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
        c += (h(gl_FragCoord.xy + time) - 0.5) * 0.022;
        gl_FragColor = vec4(c, 1.0);
      }`, { t: { value: null }, b: { value: null }, kb: { value: 0.5 }, ex: { value: 1 }, time: { value: 0 }, flash: { value: 0 }, hurt: { value: 0 }, asp: { value: 1 }, shock: { value: new THREE.Vector2(0.5, 0.5) }, shockR: { value: 0 }, shockA: { value: 0 } });
    this.shockT = 9;
  },
  size() {
    if (!this.on) return;
    const v = this.r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, v.x), h = Math.max(2, v.y);
    if (this.rt && this.rt.width === w && this.rt.height === h) return;
    if (this.rt) { this.rt.dispose(); this.mips.forEach((m) => m.dispose()); }
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, Object.assign({ samples: this.samples, depthBuffer: true }, o));
    this.mips = []; let a = w, b = h;
    for (let i = 0; i < this.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, Object.assign({ depthBuffer: false }, o))); }
  },
  pass(mat, target) { this.mesh.material = mat; this.r.setRenderTarget(target || null); this.r.render(this.scene, this.cam); },
  // موجة في موضع الانفجار على الشاشة
  shockAt(p, amount) {
    const v = _pv.copy(p).project(Game.camera); if (v.z > 1 || Math.abs(v.x) > 1.4 || Math.abs(v.y) > 1.4) return;
    this.mEnd.uniforms.shock.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5); this.shockT = 0; this.shockK = amount;
  },
  update(dt) { this.flash = Math.max(0, this.flash - dt * Math.max(0.35, this.flash * 11)); this.hurt = Math.max(0, this.hurt - dt * 2.2); this.shockT += dt; },
  render(draw) {
    const r = this.r;
    if (!this.on) { r.setRenderTarget(null); r.clear(); draw(); return; }
    this.size(); r.setRenderTarget(this.rt); r.clear(); draw();
    const M = this.mips; let src = this.rt;
    r.autoClear = false;
    for (let i = 0; i < M.length; i++) { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.first.value = i ? 0 : 1; this.pass(this.mDown, M[i]); src = M[i]; }
    for (let i = M.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.t.value = M[i].texture; u.px.value.set(0.75 / M[i].width, 0.75 / M[i].height); u.k.value = 0.9; this.pass(this.mUp, M[i - 1]); }
    const u = this.mEnd.uniforms, s = Math.min(1, this.shockT / 0.45);
    u.t.value = this.rt.texture; u.b.value = M[0].texture; u.kb.value = this.bloom; u.ex.value = this.exposure; u.time.value = (performance.now() % 1000) / 10; u.flash.value = this.flash; u.hurt.value = this.hurt; u.asp.value = this.rt.width / this.rt.height;
    u.shockR.value = s * 0.75; u.shockA.value = s < 1 ? (1 - s) * (1 - s) * 0.02 * (this.shockK || 0) : 0;
    this.pass(this.mEnd, null);
  },
};
const _pv = new V3();
