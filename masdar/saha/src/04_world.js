// ===================== بناء الساحة =====================
const MAT = {};
const SUN_DIR = new V3(-0.48, 0.74, 0.47).normalize(); // اتجاه الشمس (من المشهد نحو الشمس)
const FOG_COLOR = 0xdcdedb;

// إظلام أسفل الجدران والأجسام قرب الأرض (إظلال محيطي تقريبي)
function wallAO(mat, k = 0.4) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ float vt = 1.0 - abs(vWN.y); diffuseColor.rgb *= mix(1.0, mix(' + (1 - k).toFixed(2) + ', 1.0, smoothstep(0.0, 1.45, vWP.y)), vt); }');
  };
  mat.customProgramCacheKey = () => 'wallao' + k;
  return mat;
}
function makeMaterials() {
  const L = (o, ao = 0.4) => wallAO(new THREE.MeshLambertMaterial(o), ao);
  const n = (t, k = 1) => ({ normalMap: t, normalScale: new THREE.Vector2(k, k) });
  MAT.ground = new THREE.MeshLambertMaterial(Object.assign({ map: TEX.ground }, n(TEX.nGround, 0.9)));
  MAT.sandstone = L(Object.assign({ map: TEX.sandstone }, n(TEX.nSandstone, 1.1)));
  MAT.sandstoneDark = L(Object.assign({ map: TEX.sandstone, color: 0xd8ccb4 }, n(TEX.nSandstone, 1.1)));
  MAT.plaster = L(Object.assign({ map: TEX.plaster }, n(TEX.nPlaster, 0.8)));
  MAT.plasterWarm = L(Object.assign({ map: TEX.plaster, color: 0xf4e4c6 }, n(TEX.nPlaster, 0.8)));
  MAT.plasterWhite = L(Object.assign({ map: TEX.plaster, color: 0xfff8ec }, n(TEX.nPlaster, 0.8)));
  MAT.concrete = L(Object.assign({ map: TEX.concrete }, n(TEX.nConcrete, 0.9)));
  MAT.crate = L(Object.assign({ map: TEX.crate }, n(TEX.nCrate, 1.0)), 0.35);
  MAT.pallet = L({ map: TEX.pallet });
  MAT.sandbag = L(Object.assign({ map: TEX.sandbag }, n(TEX.nSandbag, 1.0)));
  MAT.door = L({ map: TEX.door, alphaTest: 0.5 });
  MAT.awning = new THREE.MeshLambertMaterial({ map: TEX.awning, side: THREE.DoubleSide });
  MAT.weeds = new THREE.MeshLambertMaterial({ map: TEX.weeds, alphaTest: 0.4, side: THREE.DoubleSide });
  MAT.bulb = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
  MAT.dish = wallAO(new THREE.MeshLambertMaterial({ color: 0xe7e4dc, side: THREE.DoubleSide }), 0.2);
  MAT.barrelBlue = wallAO(new THREE.MeshStandardMaterial({ map: TEX.barrelBlue, roughness: 0.55, metalness: 0.35 }), 0.35);
  MAT.barrelWhite = wallAO(new THREE.MeshStandardMaterial({ map: TEX.barrelWhite, roughness: 0.55, metalness: 0.35 }), 0.35);
  MAT.barrelRust = wallAO(new THREE.MeshStandardMaterial({ map: TEX.barrelRust, roughness: 0.7, metalness: 0.3 }), 0.35);
  MAT.barrelTop = L({ map: TEX.barrelTop });
  MAT.shopFront = L({ map: TEX.shopFront });
  MAT.shutter = L(Object.assign({ map: TEX.shutter }, n(TEX.nShutter, 0.9)));
  MAT.windows = L({ map: TEX.windows });
  MAT.balcony = L({ map: TEX.balcony, alphaTest: 0.5, side: THREE.DoubleSide });
  MAT.posters = L({ map: TEX.posters });
  MAT.graffiti = L({ map: TEX.graffiti, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  MAT.frond = L({ map: TEX.frond, alphaTest: 0.45, side: THREE.DoubleSide });
  MAT.trunk = L({ map: TEX.trunk });
  MAT.darkMetal = L({ color: 0x3a3835 });
  MAT.metal = wallAO(new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.5, metalness: 0.45 }), 0.2);
  MAT.woodDark = L({ map: TEX.pallet, color: 0x9a8670 });
  MAT.car = L({ color: 0x9b8f6e });
  MAT.carDark = L({ color: 0x2b2a28 });
}

// إسقاط إحداثيات الخامة حسب العالم (لتكرار متناسق بلا تمطيط)
function worldUV(geo, scale) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u, v;
    if (ny >= nx && ny >= nz) { u = x; v = z; }
    else if (nx >= nz) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u / scale; uv[i * 2 + 1] = v / scale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function remapUV(geo, r) { // r = [u0,v0,u1,v1]
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1]));
}

class Builder {
  constructor() { this.parts = new Map(); this.colliders = []; this.noShadow = new Set(); }
  push(key, geo) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push(g);
  }
  // صندوق: x,z مركز، y القاعدة
  box(key, x, y, z, w, h, d, o = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (o.uvRect) remapUV(geo, o.uvRect);
    _m1.makeRotationY(o.ry || 0).setPosition(x, y + h / 2, z);
    geo.applyMatrix4(_m1);
    if (!o.faceUV) worldUV(geo, o.uvs || 3);
    this.push(key, geo);
    if (o.col !== false) this.collide(x, y, z, w, h, d, o.ry || 0, o.tag);
    return geo;
  }
  collide(x, y, z, w, h, d, ry = 0, tag) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    const hw = (w * c + d * s) / 2, hd = (w * s + d * c) / 2;
    const b = { minX: x - hw, maxX: x + hw, minY: y, maxY: y + h, minZ: z - hd, maxZ: z + hd, tag };
    this.colliders.push(b);
    return b;
  }
  cyl(key, x, y, z, r0, r1, h, o = {}) {
    const geo = new THREE.CylinderGeometry(r1, r0, h, o.seg || 14, 1, !!o.open);
    if (o.rx || o.rz) { _m1.makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)); geo.applyMatrix4(_m1); }
    geo.translate(x, y + h / 2, z);
    if (o.worldUV) worldUV(geo, o.uvs || 3);
    this.push(key, geo);
    if (o.col) this.colliders.push({ cyl: true, x, z, r: Math.max(r0, r1), y0: y, y1: y + h, minX: x - r0, maxX: x + r0, minZ: z - r0, maxZ: z + r0, minY: y, maxY: y + h });
    return geo;
  }
  // لوح مسطح على وجه جدار: side = 'n','s','e','w'
  panel(key, side, cx, cy, cz, w, h, uvRect, off = 0.03) {
    const geo = new THREE.PlaneGeometry(w, h);
    if (uvRect) remapUV(geo, uvRect);
    const ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side];
    const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
    _m1.makeRotationY(ry).setPosition(cx + nx * off, cy, cz + nz * off);
    geo.applyMatrix4(_m1);
    this.push(key, geo);
  }
  finish(scene) {
    const meshes = [];
    for (const [key, list] of this.parts) {
      const merged = THREE.mergeGeometries(list, false);
      if (!merged) { console.warn('merge failed', key); continue; }
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, MAT[key]);
      mesh.castShadow = !this.noShadow.has(key);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
      meshes.push(mesh);
    }
    return meshes;
  }
}

const WIN = (i) => [i / 4, 0, (i + 1) / 4, 1];
const POSTER = (i) => [i / 4, 0, (i + 1) / 4, 1];

// مبنى مع تفاصيل
function building(B, o) {
  const { x0, x1, z0, z1, h } = o;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const mat = o.mat || 'sandstone';
  B.box(mat, cx, 0, cz, w, h, d, { uvs: o.uvs || 3.2 });
  // حافة السطح
  if (o.parapet !== false) {
    const t = 0.25, ph = 0.55, pm = o.parapetMat || 'concrete';
    B.box(pm, cx, h, z0 + t / 2, w, ph, t, { col: false });
    B.box(pm, cx, h, z1 - t / 2, w, ph, t, { col: false });
    B.box(pm, x0 + t / 2, h, cz, t, ph, d - 2 * t, { col: false });
    B.box(pm, x1 - t / 2, h, cz, t, ph, d - 2 * t, { col: false });
  }
  // أفاريز الطوابق
  const fh = o.floorH || 3.4;
  for (let fy = fh; fy < h - 1; fy += fh) {
    B.box('concrete', cx, fy - 0.08, cz, w + 0.16, 0.18, d + 0.16, { col: false, uvs: 2 });
  }
  // النوافذ
  const sides = o.windows || {};
  for (const side of Object.keys(sides)) {
    const cfg = sides[side];
    const along = side === 'n' || side === 's';
    const len = along ? w : d;
    const n = cfg.n || Math.max(1, Math.floor(len / 3.2));
    const startFloor = cfg.fromFloor != null ? cfg.fromFloor : 1;
    for (let f = startFloor; f * fh + 1 < h; f++) {
      for (let i = 0; i < n; i++) {
        if (cfg.skip && cfg.skip(f, i)) continue;
        const t = (i + 0.5) / n;
        const px = along ? x0 + t * w : (side === 'e' ? x1 : x0);
        const pz = along ? (side === 's' ? z1 : z0) : z0 + t * d;
        const wy = f * fh + 1.45;
        const variant = cfg.variant != null ? (typeof cfg.variant === 'function' ? cfg.variant(f, i) : cfg.variant) : randInt(0, 3);
        B.panel('windows', side, px, wy, pz, 1.0, 1.55, WIN(variant), 0.035);
        // عتبة النافذة
        const sx = { s: 0, n: 0, e: 0.12, w: -0.12 }[side], sz = { s: 0.12, n: -0.12, e: 0, w: 0 }[side];
        B.box('concrete', px + sx, wy - 0.88, pz + sz, along ? 1.25 : 0.25, 0.1, along ? 0.25 : 1.25, { col: false, uvs: 2 });
        B.box('concrete', px + sx * 0.6, wy + 0.8, pz + sz * 0.6, along ? 1.32 : 0.16, 0.16, along ? 0.16 : 1.32, { col: false, uvs: 2 });
      }
    }
  }
}

function crate(B, x, y, z, s = 1.15, ry = 0) {
  B.box('crate', x, y, z, s, s, s, { faceUV: true, ry });
}
function pallet(B, x, z, w, d) {
  B.box('pallet', x, 0, z, w, 0.14, d, { uvs: 1.2 });
}
function barrel(B, x, z, kind, y = 0) {
  const key = { blue: 'barrelBlue', white: 'barrelWhite', rust: 'barrelRust' }[kind];
  B.cyl(key, x, y, z, 0.3, 0.3, 0.92, { col: true, seg: 18, open: true });
  const top = new THREE.CircleGeometry(0.3, 18);
  top.rotateX(-Math.PI / 2); top.translate(x, y + 0.92, z);
  B.push('barrelTop', top);
}
function sandbagPile(B, x0, x1, z, rows, depth = 0.95) {
  const bw = 0.64, bh = 0.27;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * bw * 0.5;
    for (let xx = x0 + off; xx + bw * 0.5 < x1; xx += bw) {
      for (let k = 0; k < 2; k++) {
        const g = new THREE.BoxGeometry(bw * 0.98, bh, depth * 0.48, 3, 2, 2);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { // تدوير الحواف لتبدو كأكياس
          const px = p.getX(i) / (bw * 0.5), py = p.getY(i) / (bh * 0.5), pz = p.getZ(i) / (depth * 0.24);
          const k2 = 1 - 0.18 * (px * px * 0.6 + pz * pz * 0.5);
          p.setY(i, p.getY(i) * k2);
          p.setX(i, p.getX(i) * (1 - 0.1 * py * py));
        }
        g.computeVertexNormals();
        g.rotateY(rand(-0.05, 0.05));
        g.translate(xx + bw / 2, r * bh * 0.92 + bh / 2, z - depth / 4 + k * depth / 2);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 0.5);
        B.push('sandbag', g);
      }
    }
  }
  B.collide((x0 + x1) / 2, 0, z, x1 - x0, rows * bh * 0.92, depth);
}
function palm(B, x, z, hgt = 8, lean = 0.1, leanDir = 0) {
  const segs = 6;
  let px = x, py = 0, pz = z;
  const dx = Math.cos(leanDir), dz = Math.sin(leanDir);
  for (let i = 0; i < segs; i++) {
    const segH = hgt / segs;
    const r0 = lerp(0.24, 0.15, i / segs), r1 = lerp(0.24, 0.15, (i + 1) / segs);
    const bend = lean * (i / segs) * (i / segs) * 2.2;
    const g = new THREE.CylinderGeometry(r1, r0, segH, 9, 1, true);
    g.rotateZ(-bend * dx); g.rotateX(bend * dz);
    g.translate(px, py + segH / 2, pz);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), uv.getY(k) * segH / 2.5);
    B.push('trunk', g);
    px += Math.sin(bend) * segH * dx; pz += Math.sin(bend) * segH * dz; py += Math.cos(bend) * segH;
  }
  if (Math.hypot(px - x, pz - z) < 2) B.colliders.push({ cyl: true, x, z, r: 0.26, y0: 0, y1: hgt, minX: x - 0.26, maxX: x + 0.26, minZ: z - 0.26, maxZ: z + 0.26, minY: 0, maxY: hgt });
  const n = 13;
  for (let i = 0; i < n; i++) {
    const len = rand(3.4, 4.6), wid = rand(1.0, 1.3);
    const g = new THREE.PlaneGeometry(wid, len, 1, 7);
    const p = g.attributes.position;
    const droop = rand(0.5, 1.15);
    for (let k = 0; k < p.count; k++) {
      const t = (p.getY(k) + len / 2) / len; // 0 عند القاعدة
      const yy = t * len;
      p.setXYZ(k, p.getX(k) * (0.5 + 0.5 * Math.sin(t * Math.PI * 0.95 + 0.15)), 0, yy);
      p.setY(k, Math.sin(t * 1.2) * 1.0 - droop * t * t * 2.4 + Math.abs(p.getX(k)) * -0.35);
    }
    g.computeVertexNormals();
    const yaw = (i / n) * Math.PI * 2 + rand(-0.2, 0.2);
    g.rotateY(yaw);
    g.translate(px, py - 0.1, pz);
    B.push('frond', g);
  }
}

function car(B, x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  let p = at(0, 0);
  B.box('car', p[0], 0.35, p[1], 1.8, 0.75, 4.3, { ry, col: false });
  p = at(0, 0.5);
  B.box('car', p[0], 1.1, p[1], 1.65, 0.6, 2.0, { ry, col: false });
  B.box('carDark', p[0], 1.14, p[1], 1.68, 0.5, 1.6, { ry, col: false });
  [[-0.85, 1.4], [0.85, 1.4], [-0.85, -1.4], [0.85, -1.4]].forEach(([a, b]) => {
    const q = at(a, b);
    B.cyl('carDark', q[0], 0.0, q[1], 0.36, 0.36, 0.26, { rz: Math.PI / 2, seg: 12 });
  });
  B.collide(x, 0, z, 2.0, 1.7, 4.5, ry);
}

function powerPole(B, x, z, h = 8.5) {
  B.cyl('woodDark', x, 0, z, 0.14, 0.11, h, { seg: 8 });
  B.box('woodDark', x, h - 0.8, z, 1.8, 0.12, 0.12, { col: false });
  B.colliders.push({ cyl: true, x, z, r: 0.15, y0: 0, y1: h, minX: x - 0.15, maxX: x + 0.15, minZ: z - 0.15, maxZ: z + 0.15, minY: 0, maxY: h });
  return new V3(x, h - 0.75, z);
}
function antenna(B, x, y, z) {
  B.cyl('darkMetal', x, y, z, 0.03, 0.03, 2.2, { seg: 5 });
  for (let i = 0; i < 5; i++) B.box('darkMetal', x, y + 1.3 + i * 0.18, z, 1.2 - i * 0.18, 0.025, 0.025, { col: false });
}
function waterTank(B, x, y, z) {
  B.cyl('metal', x, y, z, 0.55, 0.55, 1.2, { seg: 14 });
  B.cyl('darkMetal', x, y + 1.2, z, 0.56, 0.2, 0.15, { seg: 14 });
}
function acUnit(B, side, x, y, z) {
  const along = side === 'n' || side === 's';
  const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
  B.box('metal', x + nx * 0.25, y, z + nz * 0.25, along ? 0.85 : 0.5, 0.55, along ? 0.5 : 0.85, { col: false, uvs: 1 });
}

// باب مقوس بإطار حجري بارز
function archDoor(B, side, cx, cz, w = 1.5, h = 2.6, frameMat = 'sandstone') {
  const ry = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side];
  const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
  const fw = 0.2, r = w / 2;
  const sh = new THREE.Shape();
  sh.moveTo(-r - fw, 0); sh.lineTo(r + fw, 0); sh.lineTo(r + fw, h - r); sh.absarc(0, h - r, r + fw, 0, Math.PI, false); sh.lineTo(-r - fw, 0);
  const hole = new THREE.Path();
  hole.moveTo(-r, 0); hole.lineTo(-r, h - r); hole.absarc(0, h - r, r, Math.PI, 0, true); hole.lineTo(r, 0); hole.lineTo(-r, 0);
  sh.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 10 });
  _m1.makeRotationY(ry).setPosition(cx, 0, cz);
  g.applyMatrix4(_m1);
  worldUV(g, 3);
  B.push(frameMat, g);
  B.panel('door', side, cx, h / 2, cz, w, h, [0, 0, 1, 1], 0.025);
  B.box('concrete', cx + nx * 0.22, 0, cz + nz * 0.22, side === 'e' || side === 'w' ? 0.44 : w + 0.6, 0.16, side === 'e' || side === 'w' ? w + 0.6 : 0.44, { uvs: 2 });
}
function wallLamp(B, side, x, y, z) {
  const nx = { s: 0, n: 0, e: 1, w: -1 }[side], nz = { s: 1, n: -1, e: 0, w: 0 }[side];
  const along = side === 'n' || side === 's';
  B.box('darkMetal', x + nx * 0.2, y, z + nz * 0.2, along ? 0.05 : 0.4, 0.05, along ? 0.4 : 0.05, { col: false, uvs: 1 });
  B.cyl('darkMetal', x + nx * 0.38, y - 0.2, z + nz * 0.38, 0.12, 0.05, 0.2, { seg: 10 });
  const b = new THREE.SphereGeometry(0.07, 10, 8); b.translate(x + nx * 0.38, y - 0.21, z + nz * 0.38); B.push('bulb', b);
}
function weeds(B, x, z, s = 1) {
  for (let k = 0; k < 2; k++) {
    const g = new THREE.PlaneGeometry(0.9 * s, 0.55 * s);
    g.translate(0, 0.275 * s, 0); g.rotateY(k * Math.PI / 2 + rand(-0.3, 0.3)); g.translate(x, 0, z);
    B.push('weeds', g);
  }
}
function dish(B, x, y, z, ry) {
  B.cyl('darkMetal', x, y, z, 0.03, 0.03, 0.6, { seg: 5 });
  const g = new THREE.SphereGeometry(0.42, 14, 6, 0, Math.PI * 2, 0, 0.75);
  g.scale(1, 0.45, 1); g.rotateX(-Math.PI / 2 + 0.35); g.rotateY(ry); g.translate(x, y + 0.75, z);
  B.push('dish', g);
}
function rubble(B, x, z, n = 6) {
  for (let i = 0; i < n; i++) {
    const s = rand(0.12, 0.38);
    B.box('concrete', x + rand(-0.7, 0.7), 0, z + rand(-0.5, 0.5), s * rand(0.8, 1.6), s * rand(0.4, 0.8), s * rand(0.8, 1.4), { ry: rand(0, 3), col: false, uvs: 1 });
  }
}

// الأسوار الحجرية بالأقواس
function archGate(B) {
  const shape = new THREE.Shape();
  const W = 40, H = 10.5;
  shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, H); shape.lineTo(-W / 2, H); shape.lineTo(-W / 2, 0);
  const archHole = (cx, w, h) => {
    const p = new THREE.Path();
    p.moveTo(cx - w / 2, 0); p.lineTo(cx - w / 2, h - w / 2);
    p.absarc(cx, h - w / 2, w / 2, Math.PI, 0, true);
    p.lineTo(cx + w / 2, 0); p.lineTo(cx - w / 2, 0);
    shape.holes.push(p);
  };
  archHole(0, 6.4, 8.2); archHole(-9, 3.4, 5.6); archHole(9, 3.4, 5.6);
  archHole(-15.5, 2.4, 4.2); archHole(15.5, 2.4, 4.2);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: false, curveSegments: 14 });
  geo.translate(2.5, 0, -66);
  worldUV(geo, 3.2);
  B.push('sandstone', geo);
  // شرفات علوية
  for (let i = -19; i <= 19; i += 1.6) B.box('sandstone', 2.5 + i, H, -64.7, 0.8, 0.7, 2.6, { col: false });
  // القبة
  const drum = new THREE.CylinderGeometry(6.2, 6.2, 3.2, 28, 1, false);
  drum.translate(2.5, H + 1.6, -74); worldUV(drum, 3); B.push('plasterWarm', drum);
  const dome = new THREE.SphereGeometry(6.4, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, 1.15, 1); dome.translate(2.5, H + 3.2, -74); worldUV(dome, 3); B.push('plasterWarm', dome);
  B.cyl('darkMetal', 2.5, H + 3.2 + 7.3, -74, 0.08, 0.04, 2.2, { seg: 6 });
}

const WORLD = { colliders: [], bounds: null };

function buildTown(scene) {
  const B = new Builder();
  B.noShadow.add('ground');
  B.noShadow.add('graffiti');
  B.noShadow.add('bulb');

  // الأرض
  const ground = new THREE.PlaneGeometry(700, 700, 1, 1);
  ground.rotateX(-Math.PI / 2);
  worldUV(ground, 14);
  B.push('ground', ground);

  // ---------- المبنى الركني (يسار الأمام) ----------
  building(B, {
    x0: -17, x1: -4, z0: -17, z1: -5, h: 7.4, mat: 'sandstone', floorH: 3.6,
    windows: {
      s: { n: 3, variant: (f, i) => [0, 2, 0][i], skip: (f, i) => i === 1 },
      e: { n: 3, variant: (f, i) => (f === 0 ? 2 : i === 1 ? 1 : 0), fromFloor: 0, skip: (f, i) => f === 0 && i === 2 },
    },
  });
  B.box('plaster', -13.5, 7.4, -14, 7, 3.0, 6, { uvs: 3 }); // طابق علوي خلفي
  B.panel('windows', 's', -13.5, 9.0, -11, 1.0, 1.5, WIN(3), 0.03);
  B.panel('shutter', 's', -14.2, 1.35, -5, 3.0, 2.7, [0, 0, 1, 1]);
  B.panel('shopFront', 's', -8.7, 1.45, -5, 5.2, 2.75, [0, 0, 1, 1]);
  { // مظلة قماشية فوق المحل
    const g = new THREE.PlaneGeometry(5.6, 1.5, 1, 4);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const v = (pa.getY(i) + 0.75) / 1.5; pa.setZ(i, -Math.sin(v * Math.PI) * 0.06); }
    g.computeVertexNormals();
    g.rotateX(-Math.PI / 2 + 0.42); g.translate(-8.7, 3.0, -4.34);
    B.push('awning', g);
    B.box('darkMetal', -11.4, 2.55, -3.72, 0.04, 0.04, 1.3, { col: false });
    B.box('darkMetal', -6.0, 2.55, -3.72, 0.04, 0.04, 1.3, { col: false });
  }
  B.panel('posters', 'e', -4, 1.3, -14.6, 0.75, 1.05, POSTER(0));
  B.cyl('darkMetal', -4.12, 0, -5.4, 0.05, 0.05, 7.6, { seg: 6 }); // ماسورة
  acUnit(B, 'e', -4, 5.6, -12.6);
  antenna(B, -9, 7.95, -8); antenna(B, -15, 10.4, -15);
  waterTank(B, -6.5, 7.4, -15.5);
  // رصيف مرتفع أمام المبنى
  B.box('concrete', -10.1, 0, -3.8, 13.8, 0.42, 2.4, { uvs: 2.5 });
  B.box('concrete', -3.1, 0, -4.4, 0.6, 0.42, 1.2, { uvs: 2.5 });

  // ---------- يسار الزقاق ----------
  building(B, {
    x0: -38, x1: -17, z0: -17, z1: -5, h: 6.6, mat: 'plaster', floorH: 3.3,
    windows: { s: { n: 5, fromFloor: 1 } },
  });
  B.panel('shutter', 's', -20, 1.3, -5, 2.6, 2.6, [0, 0, 1, 1]);
  B.panel('shutter', 's', -26, 1.3, -5, 2.6, 2.6, [0, 0, 1, 1]);
  B.panel('posters', 's', -22.8, 1.4, -5, 0.75, 1.05, POSTER(1));
  B.panel('posters', 's', -23.7, 1.5, -5, 0.75, 1.05, POSTER(3));

  // ---------- جنوب الزقاق وغرب الساحة ----------
  building(B, {
    x0: -38, x1: -9, z0: 3, z1: 24, h: 6.2, mat: 'sandstone', floorH: 3.1,
    windows: { n: { n: 6, fromFloor: 1 }, e: { n: 4, fromFloor: 1 } },
  });
  B.panel('graffiti', 'n', -14.5, 1.6, 3, 5.0, 2.5, [0, 0, 1, 1], 0.04);
  B.panel('posters', 'n', -11.2, 1.45, 3, 0.75, 1.05, POSTER(2));
  B.panel('posters', 'n', -12.1, 1.35, 3, 0.75, 1.05, POSTER(0));
  B.panel('shutter', 'e', -9, 1.3, 9.5, 2.4, 2.6, [0, 0, 1, 1]);
  B.panel('windows', 'e', -9, 1.4, 5.3, 1.0, 1.55, WIN(2), 0.035);

  // ---------- جنوب الساحة ----------
  building(B, {
    x0: -9, x1: 6, z0: 13, z1: 26, h: 6.6, mat: 'sandstoneDark', floorH: 3.3,
    windows: { n: { n: 4, fromFloor: 1 } },
  });
  B.panel('shutter', 'n', -5.5, 1.3, 13, 2.8, 2.6, [0, 0, 1, 1]);
  B.panel('shopFront', 'n', 1.5, 1.45, 13, 5.0, 2.75, [0, 0, 1, 1]);
  building(B, {
    x0: 6, x1: 26, z0: 13, z1: 26, h: 8.4, mat: 'plaster', floorH: 3.4,
    windows: { n: { n: 5, fromFloor: 1 } },
  });
  B.panel('shutter', 'n', 9.5, 1.3, 13, 2.8, 2.6, [0, 0, 1, 1]);
  B.panel('windows', 'n', 13.4, 1.4, 13, 1.0, 1.55, WIN(2), 0.035);
  antenna(B, 12, 8.95, 18); waterTank(B, 18, 8.4, 20);

  // ---------- شرق الساحة ----------
  building(B, {
    x0: 13, x1: 28, z0: -6, z1: 13, h: 9.0, mat: 'plasterWarm', floorH: 3.2,
    windows: { w: { n: 5, fromFloor: 1, skip: (f, i) => f === 1 && i === 2 } },
  });
  B.panel('shutter', 'w', 13, 1.3, 1.5, 3.0, 2.6, [0, 0, 1, 1]);
  B.panel('shutter', 'w', 13, 1.3, 7.5, 3.0, 2.6, [0, 0, 1, 1]);
  acUnit(B, 'w', 13, 4.6, 4.5); acUnit(B, 'w', 13, 7.6, -2.5);
  antenna(B, 20, 9.55, 2);

  // ---------- مبنى الشرفات (يمين الشارع) ----------
  building(B, {
    x0: 9, x1: 24, z0: -28, z1: -6, h: 10.4, mat: 'plaster', floorH: 3.4,
    windows: { w: { n: 6, fromFloor: 1, variant: (f, i) => (i % 2 ? 0 : 3) }, s: { n: 2, fromFloor: 1 } },
  });
  B.panel('shutter', 'w', 9, 1.3, -9.5, 3.0, 2.6, [0, 0, 1, 1]);
  B.panel('shutter', 'w', 9, 1.3, -14.5, 3.0, 2.6, [0, 0, 1, 1]);
  B.panel('shopFront', 'w', 9, 1.45, -21, 5.0, 2.75, [0, 0, 1, 1]);
  for (const fy of [3.4, 6.8]) { // شرفات
    for (const zc of [-11.5, -19.5]) {
      B.box('concrete', 8.4, fy - 0.05, zc, 1.2, 0.16, 4.2, { col: false, uvs: 2 });
      B.panel('balcony', 'w', 7.8, fy + 0.6, zc, 4.2, 1.05, [0, 0, 1, 1], 0.0);
      B.panel('balcony', 's', 8.4, fy + 0.6, zc + 2.1, 1.2, 1.05, [0, 0, 0.3, 1], 0.0);
      B.panel('balcony', 'n', 8.4, fy + 0.6, zc - 2.1, 1.2, 1.05, [0, 0, 0.3, 1], 0.0);
    }
  }
  antenna(B, 14, 10.95, -12); antenna(B, 18, 10.95, -20); waterTank(B, 20, 10.4, -9);
  // رصيف مرتفع بجانب الشارع
  B.box('concrete', 6.6, 0, -8.35, 4.8, 0.42, 8.3, { uvs: 2.5 });

  // ---------- الشارع الشمالي (خارج منطقة اللعب) ----------
  building(B, { x0: -15, x1: -4, z0: -38, z1: -17, h: 9.2, mat: 'plasterWhite', floorH: 3.0, windows: { e: { n: 5, fromFloor: 0 } } });
  building(B, { x0: -15, x1: -5, z0: -60, z1: -38, h: 7.0, mat: 'sandstone', floorH: 3.4, windows: { e: { n: 5, fromFloor: 0 } } });
  building(B, { x0: 9, x1: 22, z0: -58, z1: -28, h: 8.2, mat: 'sandstoneDark', floorH: 3.2, windows: { w: { n: 7, fromFloor: 0 } } });
  antenna(B, -9, 9.75, -25); antenna(B, 15, 8.75, -40);
  archGate(B);
  // حاجز إسمنتي ينهي منطقة الحركة شمالاً
  for (let xx = -3.4; xx <= 8.4; xx += 1.7) {
    const y0 = xx > 4.2 ? 0.42 : 0;
    B.box('concrete', xx, y0, -12.9, 1.6, 0.85, 0.6, { uvs: 2 });
  }

  // ---------- الغطاء: صناديق وبراميل وأكياس ----------
  pallet(B, 7.2, 4.4, 2.5, 2.5);
  crate(B, 6.62, 0.14, 3.82); crate(B, 7.78, 0.14, 3.82); crate(B, 6.62, 0.14, 4.98); crate(B, 7.78, 0.14, 4.98);
  crate(B, 7.7, 1.29, 3.9, 1.15, 0.12);
  pallet(B, -5.0, 8.6, 2.5, 1.35);
  crate(B, -5.58, 0.14, 8.6); crate(B, -4.42, 0.14, 8.6); crate(B, -5.5, 1.29, 8.65, 1.15, -0.08);
  pallet(B, 1.0, -8.6, 2.5, 1.35);
  crate(B, 0.42, 0.14, -8.6); crate(B, 1.58, 0.14, -8.6);
  pallet(B, -14.2, -3.6, 2.5, 1.35);
  crate(B, -14.78, 0.14, -3.6); crate(B, -13.62, 0.14, -3.6);
  crate(B, 11.4, 0, 9.9); crate(B, 11.4, 1.15, 9.9, 1.15, 0.2);
  crate(B, -1.0, 0, 1.2, 1.1, 0.35);
  barrel(B, 4.75, -3.45, 'blue'); barrel(B, 5.45, -3.1, 'white');
  barrel(B, -1.6, 11.4, 'rust'); barrel(B, -0.95, 11.85, 'rust');
  barrel(B, 12.2, 7.4, 'white'); barrel(B, -11.3, 2.35, 'rust'); barrel(B, -12.6, -3.9, 'white');
  barrel(B, 0.1, 1.85, 'blue');
  sandbagPile(B, 9.5, 12.6, -5.45, 3);
  // صناديق داكنة
  B.box('woodDark', 8.1, 0.42, -5.2, 1.3, 1.1, 1.0, { uvs: 1.2 });
  // ركام
  B.box('concrete', -6.6, 0, -1.4, 1.3, 0.22, 0.7, { ry: 0.4, uvs: 1.5 });
  B.box('concrete', -7.4, 0, -0.8, 0.9, 0.16, 0.6, { ry: -0.3, uvs: 1.5 });
  B.box('concrete', 3.1, 0, 10.6, 1.1, 0.18, 0.6, { ry: 0.9, uvs: 1.5 });

  // نهاية الزقاق
  car(B, -22.5, -0.6, 0.15);
  palm(B, -27, -1, 8.8, 0.15, 0.4); palm(B, -33, 1.5, 9.5, 0.1, 2.0);
  // نخيل في الشارع وقرب القوس
  palm(B, -2.6, -38, 8.6, 0.14, 2.6); palm(B, 7.6, -34, 9.2, 0.12, 0.3);
  palm(B, -1.2, -55, 9.6, 0.1, 1.2); palm(B, 6.4, -52, 10.2, 0.14, -0.3);
  palm(B, 31, 2, 10.5, 0.1, 0.5); palm(B, 33, -12, 11, 0.12, 2.5); palm(B, 30, 18, 9.5, 0.1, 1);
  palm(B, -12, 30, 10, 0.12, 2); palm(B, 4, 31, 9.5, 0.1, 0.6);
  // أعمدة كهرباء
  const poleA = powerPole(B, -19.5, 2.4), poleB = powerPole(B, 2.5, 12.4, 8.0);
  WORLD.wires = [[poleA, new V3(-9, 6.1, 3)], [poleB, new V3(13, 7.4, 10)], [poleB, new V3(-4, 6.4, 13)], [poleA, new V3(-17, 6.4, -5)],
    [new V3(-4, 6.8, -9), new V3(9, 7.2, -11)], [new V3(-4, 7.0, -13.5), new V3(9, 8.4, -19)], [new V3(-9, 5.8, 8), new V3(13, 7.0, 0.5)], [new V3(-4.2, 6.9, -6), new V3(13, 8.2, -5.8)]];

  // ---------- تفاصيل إضافية للواقعية ----------
  archDoor(B, 'e', -9, 7.2, 1.5, 2.7);
  archDoor(B, 'n', -2.4, 13, 1.4, 2.6, 'sandstoneDark');
  archDoor(B, 'n', -20.5, 3, 1.4, 2.6);
  archDoor(B, 's', -29.5, -5, 1.4, 2.5, 'plaster');
  archDoor(B, 'w', 13, -3.4, 1.5, 2.7, 'plasterWarm');
  archDoor(B, 'n', 11.9, 13, 1.3, 2.6, 'plaster');
  wallLamp(B, 's', -12.2, 3.4, -5); wallLamp(B, 'e', -4, 3.3, -10.5); wallLamp(B, 'w', 13, 3.5, 4.5);
  wallLamp(B, 'n', 4.5, 3.3, 13); wallLamp(B, 'w', 9, 3.4, -17); wallLamp(B, 'n', -12.5, 3.2, 3);
  [[-8.6, 4], [-8.6, 11.5], [-3.6, 12.6], [5.5, 12.6], [12.6, 11.6], [12.6, -1.5], [12.6, 6.5], [-3.7, -7.0], [-16.5, 2.6], [-12.8, -2.3],
   [3.5, -12.3], [4.0, -4.0], [-3.6, -11.8], [10.4, 12.6], [-6.8, 12.5], [0.8, 12.6]].forEach(([x, z]) => weeds(B, x, z, rand(0.8, 1.25)));
  dish(B, -8, 7.4, -14, 2.4); dish(B, 18, 9.0, 8, -1.2); dish(B, 15, 10.4, -24, 0.6); dish(B, -20, 6.6, -12, 2.8);
  rubble(B, -6.9, -1.0, 7); rubble(B, 12.0, 12.2, 5); rubble(B, -17.4, 2.4, 6); rubble(B, 3.3, -12.0, 5);
  // ألواح خشبية مسندة للجدار
  B.box('pallet', -8.75, 0, 9.2, 0.14, 1.25, 1.2, { ry: 0.0, uvs: 1.2 });
  B.box('pallet', 12.78, 0, 2.9, 0.14, 1.2, 1.2, { uvs: 1.2 });
  // أنابيب تصريف ووحدات تكييف إضافية
  B.cyl('darkMetal', 12.9, 0, -5.6, 0.05, 0.05, 9, { seg: 6 });
  B.cyl('darkMetal', -8.9, 0, 3.4, 0.05, 0.05, 6.2, { seg: 6 });
  acUnit(B, 's', -15.2, 4.6, -5); acUnit(B, 'n', 9.6, 4.4, 13); acUnit(B, 'e', -9, 4.2, 9.8); acUnit(B, 'w', 9, 7.7, -14);

  // ---------- مدينة بعيدة ----------
  const inPlay = (x, z) => (x > -40 && x < 30 && z > -62 && z < 28) || (x > -6 && x < 12 && z < -60 && z > -80);
  for (let i = 0; i < 110; i++) {
    const ang = rand(0, Math.PI * 2), dist = rand(48, 150);
    const x = 2 + Math.cos(ang) * dist, z = -5 + Math.sin(ang) * dist;
    if (inPlay(x, z)) continue;
    const w = rand(8, 20), d = rand(8, 20), h = dist > 100 ? rand(8, 26) : rand(6, 16);
    const mat = pick(['plaster', 'plasterWarm', 'plasterWhite', 'sandstone', 'sandstoneDark']);
    B.box(mat, x, 0, z, w, h, d, { col: false, uvs: 4 });
    if (Math.random() < 0.4) antenna(B, x + rand(-2, 2), h, z + rand(-2, 2));
  }

  // ---------- جدران خفية تحدد منطقة الحركة ----------
  B.collide(-18.3, 0, -1, 0.6, 30, 8, 0, 'invisible');    // نهاية الزقاق
  B.collide(2.5, 0, -12.9, 13, 30, 0.6, 0, 'invisible');   // نهاية الشارع

  const meshes = B.finish(scene);
  WORLD.colliders = B.colliders;
  WORLD.meshes = meshes;
  buildGroundAO(scene);

  // لافتات (نصوص من تصميمنا)
  const addSign = (text, bg, fg, x, y, z, ry, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: signTexture(text, bg, fg, 512, Math.round(512 * h / w)) }));
    m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true;
    scene.add(m);
  };
  addSign('مكتبة المعرفة', '#f1eee4', '#1d3d7a', -8.7, 4.6, -4.96, 0, 2.6, 0.95);
  addSign('سوق السلام', '#b3261e', '#fff4e0', 12.96, 4.0, 4.5, -Math.PI / 2, 2.4, 0.7);
  addSign('مخبز الحي', '#2d6a4f', '#fff', 8.96, 3.0, -21, -Math.PI / 2, 2.6, 0.7);
  addSign('بقالة النور', '#f2e8cf', '#7a1f1f', 1.5, 3.2, 12.96, Math.PI, 2.6, 0.8);

  // أسلاك الكهرباء
  const wireMat = new THREE.LineBasicMaterial({ color: 0x2a2622 });
  for (const [a, b] of WORLD.wires) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.6; pts.push(p);
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  // السماء
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      sunDir: { value: SUN_DIR },
      top: { value: new THREE.Color(0x6aa2d8) },
      mid: { value: new THREE.Color(0xb8d1e6) },
      horizon: { value: new THREE.Color(FOG_COLOR) },
      clouds: { value: TEX.clouds },
      uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform sampler2D clouds; uniform float uTime; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        col = mix(col, top, smoothstep(0.18, 0.75, h));
        if (h < 0.0) col = horizon;
        if (h > 0.0) {
          vec2 cuv = d.xz / (h + 0.1) * 0.16 + vec2(uTime * 0.0025, uTime * 0.001);
          float n1 = texture2D(clouds, cuv).r;
          float n2 = texture2D(clouds, cuv * 2.3 + 0.37).r;
          float n = n1 * 0.72 + n2 * 0.28;
          float cov = smoothstep(0.5, 0.78, n) * smoothstep(0.015, 0.2, h);
          vec3 cc = mix(vec3(1.0, 0.99, 0.96), vec3(0.74, 0.77, 0.83), smoothstep(0.62, 0.92, n) * 0.7);
          col = mix(col, cc, cov * 0.9);
        }
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.96, 0.85) * (pow(s, 1200.0) * 8.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);
  WORLD.sky = sky;

  scene.fog = new THREE.Fog(FOG_COLOR, 38, 210);

  // الإضاءة
  const hemi = new THREE.HemisphereLight(0xc6daf0, 0xa88b62, 1.02);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe9c6, 4.3);
  sun.position.copy(SUN_DIR).multiplyScalar(80).add(new V3(0, 0, 0));
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48; sc.near = 10; sc.far = 200;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  WORLD.sun = sun; WORLD.hemi = hemi;

  // حدود تقريبية لمنطقة اللعب (للطائرات والتحقق)
  WORLD.playCenter = new V3(1.5, 0, 2);
  WORLD.spawn = { x: 2.2, z: 8.2, yaw: 0.24 };
  return WORLD;
}

// ===== استعلامات التصادم =====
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

// ===== ظلال محيطية مخبوزة على الأرض (عند أسفل الجدران والصناديق) =====
function buildGroundAO(scene) {
  const N = 320, size = 128, cx = 1.5, cz = -12, x0 = cx - size / 2, z0 = cz - size / 2, cell = size / N;
  const hf = new Float32Array(N * N);
  for (const c of WORLD.colliders) {
    if (c.tag === 'invisible') continue;
    const i0 = Math.max(0, Math.floor((c.minX - x0) / cell)), i1 = Math.min(N - 1, Math.floor((c.maxX - x0) / cell));
    const j0 = Math.max(0, Math.floor((c.minZ - z0) / cell)), j1 = Math.min(N - 1, Math.floor((c.maxZ - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (c.cyl) { const px = x0 + (i + 0.5) * cell - c.x, pz = z0 + (j + 0.5) * cell - c.z; if (px * px + pz * pz > c.r * c.r) continue; }
      if (c.maxY > hf[j * N + i]) hf[j * N + i] = c.maxY;
    }
  }
  const dirs = 10, steps = [0.3, 0.6, 1.0, 1.5, 2.2, 3.1, 4.3, 6.0];
  const cs = [], sn = [];
  for (let d = 0; d < dirs; d++) { const a = (d / dirs) * Math.PI * 2; cs.push(Math.cos(a)); sn.push(Math.sin(a)); }
  let ao = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (hf[j * N + i] > 0.05) { ao[j * N + i] = 0.5; continue; }
    let occ = 0;
    for (let d = 0; d < dirs; d++) {
      let m = 0;
      for (const st of steps) {
        const ii = Math.round(i + (cs[d] * st) / cell), jj = Math.round(j + (sn[d] * st) / cell);
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        const h = hf[jj * N + ii];
        if (h > 0) { const sv = h / Math.sqrt(h * h + st * st); if (sv > m) m = sv; }
      }
      occ += m;
    }
    ao[j * N + i] = occ / dirs;
  }
  for (let pass = 0; pass < 2; pass++) {
    const T = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let sum = 0, cnt = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
        sum += ao[jj * N + ii]; cnt++;
      }
      T[j * N + i] = sum / cnt;
    }
    ao = T;
  }
  const c = cnv(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data;
  for (let i = 0; i < N * N; i++) { const v = Math.min(255, Math.pow(Math.min(1, ao[i] * 1.35), 0.85) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  x.putImageData(img, 0, 0);
  const tex = texFrom(c, { repeat: false, srgb: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: 0x1e150b, alphaMap: tex, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.012, cz); m.renderOrder = 1;
  scene.add(m);
  WORLD.aoOverlay = m;
}

// ===================== الساحة المستوية (من نسخة التجربة) =====================
const ARENA = { half: 46, wallH: 4.2 };

function buildArena(scene) {
  const B = new Builder();
  B.noShadow.add('ground');
  const H = ARENA.half, WH = ARENA.wallH, T = 0.8;
  // الأرض
  const ground = new THREE.PlaneGeometry(700, 700, 1, 1);
  ground.rotateX(-Math.PI / 2);
  worldUV(ground, 14);
  B.push('ground', ground);
  // السور
  B.box('concrete', 0, 0, -H - T / 2, H * 2 + T * 2, WH, T, { uvs: 3 });
  B.box('concrete', 0, 0, H + T / 2, H * 2 + T * 2, WH, T, { uvs: 3 });
  B.box('concrete', -H - T / 2, 0, 0, T, WH, H * 2, { uvs: 3 });
  B.box('concrete', H + T / 2, 0, 0, T, WH, H * 2, { uvs: 3 });
  // أعمدة ركنية وإفريز علوي بسيط
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box('sandstone', sx * (H + T / 2), 0, sz * (H + T / 2), 1.6, WH + 0.6, 1.6, { uvs: 3, col: false });
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const p = i * (H / 4);
    B.box('sandstone', p, 0, -H - T / 2, 1.0, WH + 0.25, T + 0.25, { uvs: 3, col: false });
    B.box('sandstone', p, 0, H + T / 2, 1.0, WH + 0.25, T + 0.25, { uvs: 3, col: false });
    B.box('sandstone', -H - T / 2, 0, p, T + 0.25, WH + 0.25, 1.0, { uvs: 3, col: false });
    B.box('sandstone', H + T / 2, 0, p, T + 0.25, WH + 0.25, 1.0, { uvs: 3, col: false });
  }
  WORLD.colliders = B.colliders;
  WORLD.bounds = { minX: -H, maxX: H, minZ: -H, maxZ: H };
  B.finish(scene);

  // خطوط أرضية خفيفة كل عشرة أمتار (تساعد على الإحساس بالمسافة والسرعة)
  {
    const c = cnv(512, 512), x = c.getContext('2d');
    x.clearRect(0, 0, 512, 512);
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 5; x.strokeRect(2.5, 2.5, 507, 507);
    x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.moveTo(0, 256); x.lineTo(512, 256); x.stroke();
    const t = texFrom(c, { repeat: [H * 2 / 10, H * 2 / 10] });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(H * 2 / 10, H * 2 / 10);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1; scene.add(m);
  }

  // السماء
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      sunDir: { value: SUN_DIR },
      top: { value: new THREE.Color(0x6aa2d8) },
      mid: { value: new THREE.Color(0xb8d1e6) },
      horizon: { value: new THREE.Color(FOG_COLOR) },
      clouds: { value: TEX.clouds },
      uTime: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 sunDir; uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform sampler2D clouds; uniform float uTime; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.2, h));
        col = mix(col, top, smoothstep(0.18, 0.75, h));
        if (h < 0.0) col = horizon;
        if (h > 0.0) {
          vec2 cuv = d.xz / (h + 0.1) * 0.16 + vec2(uTime * 0.0025, uTime * 0.001);
          float n1 = texture2D(clouds, cuv).r;
          float n2 = texture2D(clouds, cuv * 2.3 + 0.37).r;
          float n = n1 * 0.72 + n2 * 0.28;
          float cov = smoothstep(0.5, 0.78, n) * smoothstep(0.015, 0.2, h);
          vec3 cc = mix(vec3(1.0, 0.99, 0.96), vec3(0.74, 0.77, 0.83), smoothstep(0.62, 0.92, n) * 0.7);
          col = mix(col, cc, cov * 0.9);
        }
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += vec3(1.0, 0.96, 0.85) * (pow(s, 1200.0) * 8.0 + pow(s, 60.0) * 0.35 + pow(s, 6.0) * 0.12);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10;
  scene.add(sky);
  WORLD.sky = sky;

  scene.fog = new THREE.Fog(FOG_COLOR, 38, 210);

  // الإضاءة
  const hemi = new THREE.HemisphereLight(0xc6daf0, 0xa88b62, 1.02);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe9c6, 4.3);
  sun.position.copy(SUN_DIR).multiplyScalar(80).add(new V3(0, 0, 0));
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48; sc.near = 10; sc.far = 200;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun); scene.add(sun.target);
  WORLD.sun = sun; WORLD.hemi = hemi;


  WORLD.playCenter = new V3(0, 0, 0);
  WORLD.spawn = { x: 0, z: 30, yaw: 0 };
  return WORLD;
}

// ===== استعلامات التصادم =====

// ===================== إدارة الخرائط: تُبنى كل خريطة مرة واحدة ثم يُبدَّل بينها =====================
const Maps = {
  cur: null, built: {}, scene: null,
  init(scene) { this.scene = scene; },
  use(key) {
    if (!MAPS[key]) key = 'arena';
    if (this.cur === key) return false;
    if (this.cur && this.built[this.cur]) this.built[this.cur].root.visible = false;
    let rec = this.built[key];
    for (const k of Object.keys(WORLD)) delete WORLD[k];
    if (!rec) {
      WORLD.colliders = []; WORLD.bounds = null;
      const root = new THREE.Group(); root.name = 'map-' + key;
      (key === 'town' ? buildTown : buildArena)(root);            // البنّاء يضيف عناصره إلى المجموعة ويضع الضباب عليها
      this.scene.add(root);
      WORLD.menuSpot = key === 'town' ? { x: 0, z: 3.2 } : { x: 0, z: 24 };
      rec = { root, fog: root.fog, data: Object.assign({}, WORLD), nav: null };
      this.built[key] = rec;
    } else Object.assign(WORLD, rec.data);
    rec.root.visible = true; this.scene.fog = rec.fog; this.cur = key;
    if (!rec.nav) rec.nav = Nav.build();
    Nav.cells = rec.nav;
    return true;
  },
};

// ===================== أماكن الوقوف المتاحة للجنود (شبكة تُملأ من نقطة بداية اللاعب) =====================
const Nav = {
  cell: 0.75, cells: [],
  // هل يصطدم جسم واقف في (x,z) بشيء من الخريطة؟
  blocked(x, z, r = 0.36) {
    const cols = WORLD.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY <= 0.5 || c.minY >= 1.7) continue;
      if (c.cyl) { const dx = x - c.x, dz = z - c.z, rr = r + c.r; if (dx * dx + dz * dz < rr * rr) return true; }
      else { const cx = clamp(x, c.minX, c.maxX), cz = clamp(z, c.minZ, c.maxZ), dx = x - cx, dz = z - cz; if (dx * dx + dz * dz < r * r) return true; }
    }
    return false;
  },
  // ارتفاع الأرض تحت النقطة (العتبات والأرصفة المنخفضة)
  ground(x, z) {
    let best = 0; const cols = WORLD.colliders, r = 0.25;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.maxY > 0.5 || c.maxY <= best || c.tag === 'invisible') continue;
      if (c.cyl) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + r) * (c.r + r)) best = c.maxY; }
      else { const cx = clamp(x, c.minX, c.maxX), cz = clamp(z, c.minZ, c.maxZ), dx = x - cx, dz = z - cz; if (dx * dx + dz * dz < r * r) best = c.maxY; }
    }
    return best;
  },
  build() {
    const s = WORLD.spawn, c = this.cell, R = Math.ceil(64 / c), W = 2 * R + 1;
    const seen = new Uint8Array(W * W), out = [], q = [0, 0];
    seen[R * W + R] = 1;
    while (q.length) {
      const j = q.pop(), i = q.pop(); out.push(s.x + i * c, s.z + j * c);
      for (let k = 0; k < 4; k++) {
        const a = i + (k === 0 ? 1 : k === 1 ? -1 : 0), b = j + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (a < -R || a > R || b < -R || b > R) continue;
        const id = (a + R) * W + (b + R); if (seen[id]) continue; seen[id] = 1;
        if (!this.blocked(s.x + a * c, s.z + b * c, 0.5)) q.push(a, b);
      }
    }
    return new Float32Array(out);
  },
  // نقطة عشوائية للوقوف على بعد مناسب من اللاعب
  pick(px, pz, dmin, dmax, tries = 60) {
    const n = this.cells.length / 2; if (!n) return null;
    let best = null, bd = 1e9;
    for (let t = 0; t < tries; t++) {
      const i = (Math.random() * n) | 0, x = this.cells[i * 2], z = this.cells[i * 2 + 1], d = Math.hypot(x - px, z - pz);
      if (d >= dmin && d <= dmax) return { x, z, d };
      const off = d < dmin ? dmin - d : d - dmax; if (off < bd) { bd = off; best = { x, z, d }; }
    }
    return best;
  },
  // دفع دائرة خارج عناصر الخريطة (حتى لا يخترق الجندي الجدران)
  push(pos, r = 0.34) {
    const cols = WORLD.colliders;
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (c.maxY <= pos.y + 0.5 || c.minY >= pos.y + 1.7) continue;
        if (c.cyl) {
          const dx = pos.x - c.x, dz = pos.z - c.z, d2 = dx * dx + dz * dz, rr = r + c.r;
          if (d2 < rr * rr) { const d = Math.sqrt(d2) || 1e-4; pos.x += (dx / d) * (rr - d); pos.z += (dz / d) * (rr - d); }
        } else {
          const cx = clamp(pos.x, c.minX, c.maxX), cz = clamp(pos.z, c.minZ, c.maxZ), dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 < 1e-8) {
              const pen = [pos.x - c.minX, c.maxX - pos.x, pos.z - c.minZ, c.maxZ - pos.z], m = Math.min(pen[0], pen[1], pen[2], pen[3]), k = pen.indexOf(m);
              if (k === 0) pos.x = c.minX - r; else if (k === 1) pos.x = c.maxX + r; else if (k === 2) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
            } else { const d = Math.sqrt(d2); pos.x += (dx / d) * (r - d); pos.z += (dz / d) * (r - d); }
          }
        }
      }
    }
  },
};
