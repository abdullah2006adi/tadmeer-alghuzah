module.exports = { touch: true, async run(p, shot) {
  const S = '/home/claude/arena/shots/';
  await new Promise(r => setTimeout(r, 2000));
  await p.evaluate(() => { const g = __game; g.Game.mapKey = 'arena'; g.Game.applyMap(); g.Game.menuTab = 'maps'; g.Game.refreshMenu(); });
  await shot(S + 't1.jpg', { wait: 500 });
  await p.evaluate(async () => { const g = __game; g.Game.menuTab = 'chars'; g.Game.diffKey = 'medium'; await g.Game.start(); });
  for (let i = 0; i < 30; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.4); return g.Bots.list.length; }); if (n >= 2) break; await new Promise(r => setTimeout(r, 120)); }
  await p.evaluate(() => { const g = __game; const b = g.Bots.list[0]; g.Player.health = 100; g.aimAt(new g.V3(b.pos.x + 1.5, b.pos.y + 1.1, b.pos.z)); g.simulate(1 / 60); });
  await shot(S + 't2.jpg', { wait: 200 });
  const info = await p.evaluate(() => { const g = __game; const T = g.Touch; const r = { enabled: T.enabled, stance0: g.Player.stance }; T.setStance && T.setStance(2); g.simulate(0.8); r.stanceProne = g.Player.stance; r.eye = +g.Player.eyeH.toFixed(2); T.setStance && T.setStance(0); g.simulate(0.6); r.back = g.Player.stance; return JSON.stringify(r); });
  console.log('[t]', info);
  const r2 = await p.evaluate(() => { const g = __game; g.Player.health = 4; let t = 0; while (g.Player.alive && t < 90) { g.simulate(1 / 30); t += 1 / 30; } g.simulate(0.9); return JSON.stringify({ t: +t.toFixed(1), state: g.Game.state }); });
  console.log('[t] death', r2);
  await shot(S + 't3.jpg', { wait: 200 });
  await p.evaluate(() => { __game.simulate(2); });
  await shot(S + 't4.jpg', { wait: 500 });
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify([1, 2, 3, 4].map(i => S + `t${i}.jpg`)));
} };
