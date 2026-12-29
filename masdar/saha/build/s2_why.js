// لماذا تخطئ بعض الرصاصات حين يظهر اسم الخصم؟ نصنّف كل رصاصة أخطأت
module.exports = { async run(p, shot) {
  await p.evaluate(() => { const g = __game; try { localStorage.setItem('a_req', '30'); } catch (e) {} });
  for (const [diff, map] of [['hard', 'town'], ['hard', 'arena']]) {
    await p.evaluate(async (diff, map) => {
      const g = __game; if (g.Game.state !== 'menu') g.Game.toMenu(); g.Game.diffKey = diff; g.Game.mapKey = map; g.Game.charKey = 'desert'; g.Game.loadout = { primary: 'ak', secondary: 'deagle' };
      await g.Game.start(); g.Game.required = 30;
      window.__ai = { strafe: 1, st: 0 }; window.__log = { n: 0, hit: 0, outside: 0, wallDirect: 0, wallAssist: 0, other: 0, spreadMiss: [], distMiss: [] };
      if (!g.Game.__orig) g.Game.__orig = g.Game.shootRay;
      g.Game.shootRay = function (o, d, dmg) {
        const L = window.__log, W = g.Weapons; L.n++;
        const bh = g.Bots.raycast(o, d, 400); const sp = +W.spreadNow().toFixed(2);
        const r = g.Game.__orig.call(g.Game, o, d, dmg);
        if (r.hitBot) L.hit++;
        else { if (!bh) L.outside++; else if (bh.assisted) L.wallAssist++; else L.wallDirect++; L.spreadMiss.push(sp); L.distMiss.push(bh ? +bh.t.toFixed(1) : -1); }
        return r;
      };
    }, diff, map);
    let res = null;
    for (let it = 0; it < 1500; it++) {
      res = await p.evaluate(() => {
        const g = __game, P = g.Player, W = g.Weapons, I = g.Input, A = window.__ai;
        for (let f = 0; f < 15; f++) {
          if (g.Game.state !== 'playing') break;
          P.health = 100;
          for (const k of Object.keys(W.reserve)) if (W.reserve[k] !== undefined && k !== 'he') W.reserve[k] = 90;
          A.st -= 1 / 60; if (A.st <= 0) { A.st = 0.6 + Math.random() * 1.2; A.strafe = Math.random() < 0.5 ? -1 : 1; A.ex = (Math.random() - 0.5) * 0.05; A.ey = (Math.random() - 0.5) * 0.03; }
          I.down.clear(); I.down.add(A.strafe > 0 ? 'KeyD' : 'KeyA');
          const b = g.Bots.list.slice().sort((a, c) => a.pos.distanceTo(P.pos) - c.pos.distanceTo(P.pos))[0];
          I.fireHeld = false;
          if (b) {
            const cam = g.Game.camera.position; const dx = b.pos.x - cam.x, dy = b.pos.y + 1.05 - cam.y, dz = b.pos.z - cam.z;
            const wy = Math.atan2(-dx, -dz) + A.ex, wp = Math.atan2(dy, Math.hypot(dx, dz)) + A.ey;
            let d = wy - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const step = 2.6 / 60;
            P.yaw += Math.max(-step, Math.min(step, d)); P.pitch += Math.max(-step, Math.min(step, wp - P.pitch));
            if (g.Bots.aimInfo() && W.state === 'idle') I.fireHeld = true;
          }
          if (W.ammo[W.cur] === 0 && W.state === 'idle') W.startReload();
          g.simulate(1 / 60);
        }
        return { state: g.Game.state, kills: g.Game.kills, t: Math.round(g.Game.elapsed), log: window.__log };
      });
      if (res.state !== 'playing') break;
      await new Promise(r => setTimeout(r, 20));
    }
    const L = res.log; console.log('[t]', diff, map, 'kills', res.kills, 't', res.t, 'shots', L.n, 'hit', L.hit, Math.round(100 * L.hit / Math.max(1, L.n)) + '%', '| outside margin', L.outside, '| wall(direct)', L.wallDirect, '| wall(assist)', L.wallAssist);
    console.log('[t]   spread at misses', JSON.stringify(L.spreadMiss.slice(0, 40)), 'dist', JSON.stringify(L.distMiss.slice(0, 40)));
    await p.evaluate(() => { const g = __game; g.Game.shootRay = g.Game.__orig; });
  }
  await p.evaluate(() => { try { localStorage.removeItem('a_req'); } catch (e) {} });
} };
