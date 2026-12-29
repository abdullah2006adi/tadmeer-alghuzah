module.exports = { async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'medium'; await g.Game.start(); });
  for (let i = 0; i < 30; i++) { await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.5); }); const n = await p.evaluate(() => __game.Bots.list.length); if (n >= 2) break; await new Promise(r => setTimeout(r, 150)); }
  const r2 = await p.evaluate(() => { const g = __game; g.Player.health = 30; g.Player.armor = 0; let t = 0; while (g.Player.alive && t < 40) { g.simulate(1 / 60); t += 1 / 60; } return JSON.stringify({ t: +t.toFixed(2), alive: g.Player.alive, state: g.Game.state }); });
  console.log('[t] death', r2);
  const files = [];
  for (const dt of [0.15, 0.35, 0.5, 0.7, 0.9, 1.2]) { await p.evaluate((dt) => { __game.simulate(dt); }, dt); const f = `/home/claude/arena/shots/d${files.length}.jpg`; await shot(f, { wait: 150 }); files.push(f); }
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
