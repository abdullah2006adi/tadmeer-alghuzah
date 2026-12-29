module.exports = { async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'hard'; await g.Game.start(); g.Player.health = 1e6; });
  for (let i = 0; i < 12; i++) { await p.evaluate(() => { __game.Player.health = 1e6; __game.simulate(0.5); }); await new Promise(r => setTimeout(r, 200)); }
  const r = await p.evaluate(() => { const g = __game; try { const b = g.Bots.list[0]; const T = g.THREE; const dir = new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));
      g.Player.pos.copy(b.pos).addScaledVector(dir, 3.0); g.Player.pos.y = 0; g.Player.vel.set(0, 0, 0); g.simulate(0.05); g.aimAt(b.ch.center.clone()); return 'ok ' + Object.keys(g).join(','); } catch (e) { return String(e.stack).slice(0, 900); } });
  console.log('[t]', r);
} };
