// ===================== تحميل المجسمات والحركات المضمّنة =====================
function b64ToBuffer(b64) {
  const bin = atob(b64), n = bin.length, u = new Uint8Array(n);
  for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
const Assets = {
  chars: {}, charPromises: {}, weapons: {}, hands: null, loader: null, envMap: null,
  init() {
    this.loader = new THREE.GLTFLoader();
    this.loader.setMeshoptDecoder(THREE.MeshoptDecoder);
  },
  parse(b64) { return this.loader.parseAsync(b64ToBuffer(b64), ''); },
  // الأسلحة والأيدي والحركات تُحمَّل عند البدء، والشخصيات عند الحاجة
  async loadCore(onProgress) {
    Anim.init(ASSETS.anims.index, b64ToBuffer(ASSETS.anims.bin));
    const keys = Object.keys(ASSETS.weapons);
    let done = 0;
    for (const k of keys) {
      const g = await this.parse(ASSETS.weapons[k]);
      this.weapons[k] = this.prepWeapon(k, g.scene, ASSETS.weaponMeta[k]);
      if (onProgress) onProgress(++done / (keys.length + 1));
    }
    if (ASSETS.hands) { const g = await this.parse(ASSETS.hands); this.hands = this.prepHands(g.scene); }
    Hands.init();
    if (onProgress) onProgress(1);
  },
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
  prepHands(scene) {
    const out = {};
    scene.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; out[o.name] = o; } });
    return out;
  },
  char(key) {
    if (this.chars[key]) return Promise.resolve(this.chars[key]);
    if (!this.charPromises[key]) {
      this.charPromises[key] = this.parse(ASSETS.chars[key]).then((g) => {
        const scene = g.scene;
        scene.traverse((o) => {
          if (o.isSkinnedMesh) {
            const old = o.material;
            const m = new THREE.MeshLambertMaterial({ map: old.map });
            if (m.map) { m.map.anisotropy = Math.min(4, MAX_ANISO); }
            o.material = m; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = false;
            if (old.dispose) old.dispose();
          }
        });
        this.chars[key] = { scene };
        return this.chars[key];
      });
    }
    return this.charPromises[key];
  },
};
