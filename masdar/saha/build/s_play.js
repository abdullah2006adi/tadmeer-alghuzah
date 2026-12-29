module.exports = { async run(p, shot) {
  await p.evaluate(async () => { await __game.Game.start(); });
  await p.evaluate(() => { __game.simulate(1.2); });
  await shot('/home/claude/arena/shots/play1.jpg');
  const info = await p.evaluate(() => { const g = __game; return JSON.stringify({ state: g.Game.state, cur: g.Weapons.cur, ammo: g.Weapons.ammo, pos: g.Player.pos.toArray().map(v => +v.toFixed(2)), bots: g.Bots.list.length }); });
  console.log(info);
  // wait for bots to spawn, then look at the first one
  for (let i = 0; i < 20; i++) { await p.evaluate(() => { __game.simulate(0.5); }); const n = await p.evaluate(() => __game.Bots.list.length); if (n >= 2) break; await new Promise(r => setTimeout(r, 300)); }
  const r = await p.evaluate(() => { const g = __game; const b = g.Bots.list[0]; if (!b) return 'no bots'; g.Player.health = 1e6; g.aimAt(b.ch.center.clone()); return JSON.stringify({ bots: g.Bots.list.map(x => [x.ch.key, x.wk, +x.pos.distanceTo(g.Player.pos).toFixed(1)]) }); });
  console.log(r);
  await shot('/home/claude/arena/shots/play2.jpg');
} };
