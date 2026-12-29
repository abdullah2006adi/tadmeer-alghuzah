module.exports = { async run(p, shot) {
  await new Promise(r => setTimeout(r, 2000));
  const r = await p.evaluate(() => {
    const g = __game, T = g.THREE; g.Game.selectMap('town');
    const out = { menuDist: +g.Game.menuDist.toFixed(2), spawn: g.WORLD.spawn, cells: g.Nav.cells.length / 2 };
    const ray = (x, y, z, dx, dy, dz, max) => { const o = new T.Vector3(x, y, z), d = new T.Vector3(dx, dy, dz).normalize(); const h = g.worldRaycast(o, d, max); return h ? +h.t.toFixed(2) : null; };
    out.back = {};
    for (const z of [4.2, 3, 2, 1, 0, -1, -2]) for (const x of [0, 1.5, -1.5]) {
      out.back[x + ',' + z] = [ray(x, 1.15, z, 0, 0, 1, 30), ray(x, 0.3, z, 0, 0, 1, 30), ray(x, 1.7, z, 0, 0, 1, 30), g.Nav.blocked(x, z, 0.5) ? 'blocked' : 'free'];
    }
    return out;
  });
  console.log('[t]', JSON.stringify(r));
} };
