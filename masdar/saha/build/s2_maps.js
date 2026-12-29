module.exports = { async run(p, shot) {
  const S = '/home/claude/arena/shots/'; const files = [];
  await new Promise(r => setTimeout(r, 1500));
  await p.evaluate(() => { const g = __game; g.Game.mapKey = 'arena'; g.Game.applyMap(); g.Game.menuTab = 'maps'; g.Game.refreshMenu(); });
  await shot(S + 'mp1.jpg', { wait: 600 }); files.push(S + 'mp1.jpg');
  const t0 = Date.now();
  await p.evaluate(() => { const g = __game; g.Game.selectMap('town'); });
  console.log('[t] town build ms', Date.now() - t0);
  await shot(S + 'mp2.jpg', { wait: 900 }); files.push(S + 'mp2.jpg');
  const info = await p.evaluate(() => { const g = __game; return JSON.stringify({ cur: g.Maps.cur, nav: g.Nav.cells.length / 2, cols: g.WORLD.colliders.length, spawn: g.WORLD.spawn, navBox: (() => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const N = g.Nav.cells; for (let i = 0; i < N.length; i += 2) { a = Math.min(a, N[i]); b = Math.max(b, N[i]); c = Math.min(c, N[i + 1]); d = Math.max(d, N[i + 1]); } return [a, b, c, d].map(x => +x.toFixed(1)); })() }); });
  console.log('[t] town', info);
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'hard'; await g.Game.start(); });
  for (let i = 0; i < 50; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.4); return g.Bots.list.length; }); if (n >= 4) break; await new Promise(r => setTimeout(r, 150)); }
  const b = await p.evaluate(() => { const g = __game; return JSON.stringify(g.Bots.list.map(b => ({ k: b.ch.key, x: +b.pos.x.toFixed(1), y: +b.pos.y.toFixed(2), z: +b.pos.z.toFixed(1), d: +b.pos.distanceTo(g.Player.pos).toFixed(1), blocked: g.Nav.blocked(b.pos.x, b.pos.z, 0.3) }))); });
  console.log('[t] bots', b);
  await shot(S + 'mp3.jpg', { wait: 300 }); files.push(S + 'mp3.jpg');
  // look at the nearest bot
  await p.evaluate(() => { const g = __game; const b = g.Bots.list.slice().sort((a, c) => a.pos.distanceTo(g.Player.pos) - c.pos.distanceTo(g.Player.pos))[0]; g.Player.health = 100; g.aimAt(new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z)); g.simulate(1 / 60); g.aimAt(new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z)); });
  await shot(S + 'mp4.jpg', { wait: 300 }); files.push(S + 'mp4.jpg');
  // run for 25 s: do bots stay in valid places?
  const r = await p.evaluate(() => { const g = __game; let bad = 0, n = 0, hp0 = g.Player.health = 100; for (let i = 0; i < 250; i++) { g.simulate(0.1); for (const b of g.Bots.list) { n++; if (g.Nav.blocked(b.pos.x, b.pos.z, 0.2)) bad++; } if (!g.Player.alive) break; } return JSON.stringify({ samples: n, inWall: bad, hp: Math.round(g.Player.health), state: g.Game.state }); });
  console.log('[t] 25s', r);
  await shot(S + 'mp5.jpg', { wait: 300 }); files.push(S + 'mp5.jpg');
  await p.evaluate(() => { const g = __game; g.Game.toMenu(); g.Game.menuTab = 'chars'; g.Game.refreshMenu(); });
  await shot(S + 'mp6.jpg', { wait: 900 }); files.push(S + 'mp6.jpg');
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
