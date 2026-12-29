module.exports = { async run(p, shot) {
  for (const [diff, map] of [['easy', 'arena'], ['medium', 'arena'], ['hard', 'arena'], ['medium', 'town']]) {
    await p.evaluate(async (diff, map) => { const g = __game; if (g.Game.state !== 'menu') g.Game.toMenu(); g.Game.diffKey = diff; g.Game.mapKey = map; g.Game.charKey = 'desert'; g.Game.loadout = { primary: 'ak', secondary: 'deagle' }; await g.Game.start(); window.__ai = { strafe: 1, st: 0, turn: 0 }; }, diff, map);
    let res = null;
    for (let it = 0; it < 900; it++) {
      res = await p.evaluate(() => {
        const g = __game, P = g.Player, W = g.Weapons, I = g.Input, A = window.__ai;
        for (let f = 0; f < 15; f++) {
          if (g.Game.state !== 'playing') break;
          // casual player: keeps strafing, turns toward the nearest enemy with a sloppy aim, holds fire when roughly on target
          A.st -= 1 / 60; if (A.st <= 0) { A.st = 0.6 + Math.random() * 1.2; A.strafe = Math.random() < 0.5 ? -1 : 1; A.ex = (Math.random() - 0.5) * 0.05; A.ey = (Math.random() - 0.5) * 0.03; }
          I.down.clear(); I.down.add(A.strafe > 0 ? 'KeyD' : 'KeyA');
          const b = g.Bots.list.slice().sort((a, c) => a.pos.distanceTo(P.pos) - c.pos.distanceTo(P.pos))[0];
          I.fireHeld = false;
          if (b) {
            const cam = g.Game.camera.position; const dx = b.pos.x - cam.x, dy = b.pos.y + 1.05 - cam.y, dz = b.pos.z - cam.z;
            const wy = Math.atan2(-dx, -dz) + A.ex, wp = Math.atan2(dy, Math.hypot(dx, dz)) + A.ey;
            let d = wy - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); const step = 2.6 / 60;       // 150 deg/s turn limit
            P.yaw += Math.max(-step, Math.min(step, d)); P.pitch += Math.max(-step, Math.min(step, wp - P.pitch));
            if (Math.abs(d) < 0.07 && W.state === 'idle') I.fireHeld = true;
          }
          if (W.ammo[W.cur] === 0 && W.state === 'idle') { if (W.reserve[W.cur] > 0) W.startReload(); else if (W.cur !== 'deagle') W.equip('deagle'); }
          g.simulate(1 / 60);
        }
        return { state: g.Game.state, kills: g.Game.kills, hp: Math.round(P.health), t: Math.round(g.Game.elapsed), fired: W.shotsFired, hit: W.shotsHit, bots: g.Bots.list.length };
      });
      if (res.state !== 'playing' && res.state !== 'won-wait' && res.state !== 'dying') break;
      await new Promise(r => setTimeout(r, 25));
    }
    console.log('[t]', diff, map, JSON.stringify(res), 'acc', Math.round(100 * res.hit / Math.max(1, res.fired)) + '%');
  }
} };
