module.exports = { async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'medium'; await g.Game.start(); });
  for (let i = 0; i < 30; i++) { await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.5); }); const n = await p.evaluate(() => __game.Bots.list.length); if (n >= 2) break; await new Promise(r => setTimeout(r, 150)); }
  // spray at the nearest bot while tracking its chest
  const r1 = await p.evaluate(() => {
    const g = __game, W = g.Weapons; const log = []; let b = g.Bots.list.slice().sort((a, c) => a.pos.distanceTo(g.Player.pos) - c.pos.distanceTo(g.Player.pos))[0];
    const hp0 = b.health, d0 = b.pos.distanceTo(g.Player.pos); g.Player.health = 1e5;
    let frames = 0; g.Input.fireHeld = true;
    while (b.health > 0 && frames < 150) { g.aimAt(b.ch.center.clone()); g.simulate(1 / 60); frames++; if (frames === 8) window.__mid = true; }
    g.Input.fireHeld = false;
    return JSON.stringify({ bot: b.ch.key, d0: +d0.toFixed(1), hp0, hp: b.health, frames, fired: W.shotsFired, hit: W.shotsHit, kills: g.Game.kills, ammo: W.ammo[W.cur], state: b.state });
  });
  console.log('[t] spray', r1);
  await shot('/home/claude/arena/shots/c1.jpg', { wait: 150 });
  await p.evaluate(() => { const g = __game; g.Player.health = 1e5; g.simulate(0.5); });
  await shot('/home/claude/arena/shots/c2.jpg', { wait: 150 });
  await p.evaluate(() => { const g = __game; g.Player.health = 1e5; g.simulate(1.2); });
  await shot('/home/claude/arena/shots/c3.jpg', { wait: 150 });
  // now take damage until dead
  const r2 = await p.evaluate(() => { const g = __game; g.Player.health = 60; g.Player.armor = 0; let t = 0; const hp = []; while (g.Player.alive && t < 40) { g.simulate(0.25); t += 0.25; hp.push(Math.round(g.Player.health)); } return JSON.stringify({ t, alive: g.Player.alive, state: g.Game.state, hp: hp.slice(-12) }); });
  console.log('[t] death', r2);
  await p.evaluate(() => { __game.simulate(0.9); });
  await shot('/home/claude/arena/shots/c4.jpg', { wait: 200 });
  await p.evaluate(() => { __game.simulate(3.5); });
  await shot('/home/claude/arena/shots/c5.jpg', { wait: 400 });
  const st = await p.evaluate(() => JSON.stringify({ state: __game.Game.state, kills: __game.Game.kills }));
  console.log('[t] end', st);
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify([1, 2, 3, 4, 5].map(i => `/home/claude/arena/shots/c${i}.jpg`)));
} };
