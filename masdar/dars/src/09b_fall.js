// ===================== السقوط بين البيوت: للخرائط التي فيها مبانٍ (WORLD.floorAt تعطي ارتفاع السطح في الموضع) =====================
Object.assign(Planes, {
  // أقرب موضع مفتوح خارج الجدران
  openSpot(x, z) { if (!(WORLD.floorAt(x, z) > 0)) return { x, z }; for (let r = 0.6; r < 16; r += 0.6) for (let k = 0; k < 20; k++) { const a = k * 0.31416, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (!(WORLD.floorAt(u, v) > 0)) return { x: x + Math.cos(a) * (r + 1.1), z: z + Math.sin(a) * (r + 1.1) }; } return { x, z }; },
  // يختار للطائرة وجهة سقوط يراها اللاعب: ساحة أو شارع، فإن لم يجد فسطح بيت
  aimFall(p, away, nade) {
    const P = Player.pos, eye = new V3(P.x, P.y + 1.6, P.z), f = WORLD.floorAt, rx = p.rot0.x, roll = p.rollV, D = 0.05, to = new V3(); let best = null;
    for (let i = 0; i < 150; i++) {
      const a = rand(0, 6.2832), sp = rand(1.5, 10), vy = rand(3, nade ? 6.4 : 5.4), vx = Math.cos(a) * sp, vz = Math.sin(a) * sp; let x = p.pos.x, y = p.pos.y, z = p.pos.z, v = vy, t = 0, h = null;
      while (t < 6 && !h) {
        t += D; v -= 9.8 * D; x += vx * D; y += v * D; z += vz * D; const pt = Math.min(0.95, rx + t * (0.12 + 0.34 * t)), yw = p.yaw + t * roll * 0.35, c = Math.cos(pt) * 6.2, nx = x + Math.sin(yw) * c, nz = z + Math.cos(yw) * c, ny = y - 6.6 * Math.sin(pt), fn = f(nx, nz), fb = f(x, z);
        if (ny < fn + 0.5) h = { x: nx, z: nz, f: fn, side: fn > 0 && ny < fn - 1.2 }; else if (fb > 0 && y < fb + 0.8) h = { x, z, f: fb, side: y < fb - 1.2 };
      }
      if (!h) continue; const dx = h.x - P.x, dz = h.z - P.z, d = Math.hypot(dx, dz); let s = h.f > 0 ? 0 : 60; if (h.side) s -= 90; if (d < 10) s -= 220 - d * 12; s -= Math.abs(d - 17) * 1.6;
      for (let k = 0; k < 8; k++) if (!(f(h.x + Math.cos(k * 0.7854) * 3.4, h.z + Math.sin(k * 0.7854) * 3.4) > 0)) s += 4;
      to.set(dx, h.f - 0.1, dz); const L = to.length(); if (!worldRaycast(eye, to.normalize(), Math.max(0.5, L - 1))) s += 45; const dv = Math.atan2(-dx, -dz) - Player.yaw; s -= Math.abs(Math.atan2(Math.sin(dv), Math.cos(dv))) * 14; s += (vx * away.x + vz * away.z) * 1.2;
      if (!best || s > best.s) best = { s, vx, vy, vz, h };
    }
    if (best) { p.vel.set(best.vx, best.vy, best.vz); p.land = best.h; }
  },
  // هل لمست الطائرة أرضاً أو سطحاً أو جداراً؟
  touch(p, pitch) {
    const yw = p.body.rotation.y, c = Math.cos(pitch) * 6.2, nx = p.pos.x + Math.sin(yw) * c, nz = p.pos.z + Math.cos(yw) * c, ny = p.pos.y - 6.6 * Math.sin(pitch), fn = WORLD.floorAt(nx, nz), fb = WORLD.floorAt(p.pos.x, p.pos.z);
    return ny < fn + 0.5 || (fb > 0 && p.pos.y < fb + 0.8);
  },
  crashSpot(p, g) { const y = g.y, f = WORLD.floorAt(g.x, g.z); if (f > 0 && y < f - 1.6) { const o = this.openSpot(g.x, g.z); g.x = o.x; g.z = o.z; return g.setY(0); } return g.setY(f > 0 ? f : 0); },
  // أرض القطعة الساقطة: السطح إن كانت فوقه، وإلا أُخرجت من الجدار إلى الشارع
  under(q, v) { const f = WORLD.floorAt(q.x, q.z); if (!(f > 0)) return 0; if (q.y > f - 1.1) return f; const o = this.openSpot(q.x, q.z); q.x = o.x; q.z = o.z; v.x *= -0.3; v.z *= -0.3; return 0; },
});
