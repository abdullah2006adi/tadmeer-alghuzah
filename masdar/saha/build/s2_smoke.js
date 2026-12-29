module.exports = { async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'medium'; g.Game.mapKey = 'arena'; await g.Game.start(); });
  for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.4); return g.Bots.list.length; }); if (n >= 3) break; await new Promise(r => setTimeout(r, 150)); }
  const info = await p.evaluate(() => { const g = __game; return JSON.stringify({ nav: g.Nav.cells.length / 2, bots: g.Bots.list.map(b => ({ k: b.ch.key, w: b.wk, hp: b.hp, d: +b.pos.distanceTo(g.Player.pos).toFixed(1) })) }); });
  console.log('[t] bots', info);
  const r1 = await p.evaluate(() => {
    const g = __game, W = g.Weapons; const b = g.Bots.list.slice().sort((a, c) => a.pos.distanceTo(g.Player.pos) - c.pos.distanceTo(g.Player.pos))[0];
    const hp0 = b.hp, d0 = b.pos.distanceTo(g.Player.pos); g.Player.health = 100;
    let frames = 0; g.Input.fireHeld = true;
    while (g.Bots.list.indexOf(b) >= 0 && frames < 200) { g.aimAt(new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z)); g.simulate(1 / 60); frames++; }
    g.Input.fireHeld = false;
    return JSON.stringify({ bot: b.ch.key, d0: +d0.toFixed(1), hp0, frames, fired: W.shotsFired, hit: W.shotsHit, kills: g.Game.kills, ammo: W.ammo[W.cur] });
  });
  console.log('[t] spray', r1);
  await shot('/home/claude/arena/shots/v2a.jpg', { wait: 150 });
  const r2 = await p.evaluate(() => { const g = __game; g.Player.health = 100; let t = 0; const hp = []; let maxProj = 0; while (g.Player.alive && t < 20) { g.simulate(0.5); t += 0.5; hp.push(Math.round(g.Player.health)); maxProj = Math.max(maxProj, g.Projectiles.list.length); } return JSON.stringify({ t, hp: hp.filter((x, i) => i % 4 === 3), maxProj, state: g.Game.state, bots: g.Bots.list.length }); });
  console.log('[t] standing 20s', r2);
  await shot('/home/claude/arena/shots/v2b.jpg', { wait: 150 });
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(['/home/claude/arena/shots/v2a.jpg', '/home/claude/arena/shots/v2b.jpg']));
} };
