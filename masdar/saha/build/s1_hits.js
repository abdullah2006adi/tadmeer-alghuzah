module.exports = { file: '/home/claude/out/arena_v1.html', async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'easy'; await g.Game.start(); });
  for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.4); return g.Bots.list.length; }); if (n >= 1) break; await new Promise(r => setTimeout(r, 150)); }
  const r = await p.evaluate(() => {
    const g = __game, W = g.Weapons, P = g.Player, I = g.Input, out = [];
    const b = g.Bots.list[0]; g.Bots.list.length = 1; g.Bots.want = 0; b.diff = Object.assign({}, b.diff, { dmgMul: 0 });
    const trial = (dist, errDeg, move, wkey) => {
      if (W.cur !== wkey) { W.equip(wkey, true); g.simulate(0.6); }
      let fired = 0, hit = 0;
      for (let rep = 0; rep < 12; rep++) {
        P.pos.set(0, 0, 0); P.vel.set(0, 0, 0); P.health = 100; b.health = 1e6; b.pos.set(0, 0, -dist); b.vel.set(0, 0, 0);
        W.ammo[wkey] = 30; W.reserve[wkey] = 90; W.firePenalty = 0; W.sprayIdx = 0; W.recT.p = W.recT.y = 0; W.state = 'idle';
        I.down.clear(); if (move) I.down.add(rep % 2 ? 'KeyA' : 'KeyD');
        g.simulate(0.35);
        const f0 = W.shotsFired, h0 = W.shotsHit; const ang = Math.random() * 6.283, e = errDeg * Math.PI / 180;
        I.fireHeld = true;
        for (let k = 0; k < 60; k++) {
          // the player holds the mouse still: the recoil is NOT compensated (aimAt would reset it), so re-apply the current recoil after aiming
          const rp = P.recoilP, ry = P.recoilY, tp = W.recT.p, ty = W.recT.y;
          const c = new g.V3(b.pos.x, 1.05, b.pos.z); g.aimAt(c); P.yaw += Math.cos(ang) * e; P.pitch += Math.sin(ang) * e * 0.6;
          P.recoilP = rp; P.recoilY = ry; W.recT.p = tp; W.recT.y = ty; b.pos.set(0, 0, -dist); b.vel.set(0, 0, 0); b.strafeT = 9; b.stopT = 9;
          g.simulate(1 / 60);
        }
        I.fireHeld = false; I.down.clear(); g.simulate(0.6);
        fired += W.shotsFired - f0; hit += W.shotsHit - h0;
      }
      return Math.round(100 * hit / Math.max(1, fired));
    };
    for (const wk of ['ak']) for (const move of [false, true]) for (const dist of [12, 20, 30]) {
      out.push(`${wk} ${move ? 'moving' : 'still'} ${dist}m: ` + [0, 1, 2].map((e) => `err${e}=${trial(dist, e, move, wk)}%`).join(' '));
    }
    return out.join('\n');
  });
  console.log('[t]\n' + r);
} };
