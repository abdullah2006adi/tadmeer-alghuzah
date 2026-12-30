// ===================== تحميل المجسمات (ملفات منفصلة يحفظها المتصفح) =====================
const ASSETS = { sounds: null, vm: null, vmBin: null, vmTex: {}, fx: null, weaponMeta: /*__WMETA__*/ };
const Assets = {
  weapons: {}, hands: null, loader: null, envMap: null,
  init() { this.loader = new THREE.GLTFLoader(); this.loader.setMeshoptDecoder(THREE.MeshoptDecoder); },
  async get(name, type) {
    for (let k = 0; ; k++) {
      try { const r = await fetch('assets/' + name + '?v=/*__VER__*/'); if (!r.ok) throw new Error(r.status); return await r[type || 'arrayBuffer'](); }
      catch (e) { if (k >= 2) throw new Error('تعذّر تنزيل ملفات اللعبة، تأكد من الاتصال ثم أعد المحاولة'); await new Promise((s) => setTimeout(s, 700 * (k + 1))); }
    }
  },
  // صورة بلا أي معالجة من المتصفح (لقطات أنريل فيها ضوء فوق الشفافية، فلا يصح أن تُضرب به)
  async tex(name, o = {}) {
    const b = await this.get(name, 'blob'); let t;
    // تُحفظ الصورة في بطاقة الرسوم وحدها: نسختها في ذاكرة المتصفح تُحذف فور رفعها (كانت تشغل مئات الميغابايت بلا فائدة)
    try { const im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }); t = new THREE.Texture(im); t.flipY = false; t.onUpdate = () => { t.onUpdate = null; im.close(); }; }
    catch (e) { t = await new THREE.TextureLoader().loadAsync(URL.createObjectURL(b)); }
    t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.anisotropy = o.aniso || 1; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
  },
  FXN: ['boomA', 'boomB', 'column', 'flames', 'dust', 'puff', 'flash'],
  async loadCore(onProgress) {
    let done = 0; const list = ['ak.glb', 'deagle.glb', 'jet.glb', 'board.glb', 'grenade.glb', 'vm.bin'], tx = ['glove_c', 'glove_n', 'glove_o', 'arm_c', 'arm_n', 'arm_o'];
    const tick = (x) => { onProgress(++done / (list.length + tx.length + this.FXN.length + 3 + World.files.length + 3)); return x; };
    const R = await Promise.all([...list.map((n) => this.get(n).then(tick)), this.get('vm.json', 'json').then(tick), this.get('sounds.json', 'json').then(tick), this.get('fx/fx.json', 'json').then(tick),
      ...tx.map((n) => this.tex('tex_' + n + '.webp', { srgb: n.endsWith('_c'), aniso: 4 }).then((t) => { ASSETS.vmTex[n] = t; tick(); })), ...this.FXN.map((n) => this.tex('fx/' + n + '_s.webp', { mip: n !== 'puff' }).then((t) => { TEXTURE_FX[n] = t; tick(); })), World.load(tick)]);
    const [ak, de, jet, board, nade, vb, vm, snd, fx] = R; ASSETS.vmBin = vb; ASSETS.vm = vm; ASSETS.sounds = snd; ASSETS.fx = fx;
    const P = (b) => this.loader.parseAsync(b, '').then((g) => g.scene), S = []; for (const b of [ak, de, jet, board, nade]) S.push(await P(b));
    this.weapons.ak = this.prepWeapon('ak', S[0], ASSETS.weaponMeta.ak); this.weapons.deagle = this.prepWeapon('deagle', S[1], ASSETS.weaponMeta.deagle); this.jet = S[2]; this.board = S[3]; this.nade = S[4]; this.nade.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
  },
  // الحاسوب: تُستبدل اللقطات بنسخها الكاملة الدقة بعد بدء اللعب دون أن ينتظر اللاعب
  async loadBig() { await World.loadBig(); for (const n of this.FXN) try { const t = await this.tex('fx/' + n + '.webp', { mip: n !== 'puff' }), old = TEXTURE_FX[n]; Game.renderer.initTexture(t); TEXTURE_FX[n] = t; if (n === 'puff') FX.puffs.mat.uniforms.map.value = t; setTimeout(() => old.dispose(), 9000); } catch (e) { return; } },
  // كل جزء متحرك (المخزن، الأقسام) يوضع داخل مجموعة محايدة لتحريكه بسهولة
  prepWeapon(key, scene, meta) {
    const root = new THREE.Group(); root.name = key;
    const parts = {};
    const src = scene.getObjectByName(key) || scene;
    const nodes = [];
    src.traverse((o) => { if (o.isMesh) nodes.push(o); });
    for (const m of nodes) {
      // اسم المجموعة: اسم العقدة التي تحمل الشبكة (body, mag, slide, bolt, lever)
      let n = m; while (n && !(meta.groups[n.name])) n = n.parent;
      const gname = n ? n.name : 'body';
      if (!parts[gname]) { parts[gname] = new THREE.Group(); parts[gname].name = gname; root.add(parts[gname]); }
      m.updateWorldMatrix(true, false);
      const holder = parts[gname];
      const mm = m.clone(false); mm.matrix.copy(m.matrixWorld); mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
      mm.name = gname + '_m'; mm.frustumCulled = false; mm.castShadow = false; mm.receiveShadow = false;
      if (mm.material) { mm.material.envMapIntensity = 1.0; mm.material.side = THREE.FrontSide; }
      holder.add(mm);
    }
    return { root, meta, parts: Object.keys(parts) };
  },
  weaponInstance(key) {
    const tpl = this.weapons[key];
    const root = tpl.root.clone(true);
    const parts = {}; for (const p of tpl.parts) parts[p] = root.getObjectByName(p);
    return { root, parts, meta: tpl.meta };
  },
};
