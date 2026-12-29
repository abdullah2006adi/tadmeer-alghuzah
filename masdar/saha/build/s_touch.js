module.exports = { touch: true, async run(p, shot) {
  await new Promise(r => setTimeout(r, 2000));
  await shot('/home/claude/arena/shots/m1.jpg');
  await p.evaluate(async () => { const g = __game; await g.Game.start(); });
  for (let i = 0; i < 16; i++) { await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.5); }); await new Promise(r => setTimeout(r, 100)); }
  await shot('/home/claude/arena/shots/m2.jpg');
  const info = await p.evaluate(() => JSON.stringify({ touch: !!__game.Touch.enabled || !!__game.Touch.active, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, q: __game.Game.quality }));
  console.log('[t]', info);
  const r2 = await p.evaluate(() => { const g = __game; g.Player.health = 10; g.Player.armor = 0; let t = 0; while (g.Player.alive && t < 60) { g.simulate(1 / 30); t += 1 / 30; } g.simulate(5); return g.Game.state; });
  console.log('[t] state', r2);
  await shot('/home/claude/arena/shots/m3.jpg', { wait: 500 });
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify([1, 2, 3].map(i => `/home/claude/arena/shots/m${i}.jpg`)));
} };
