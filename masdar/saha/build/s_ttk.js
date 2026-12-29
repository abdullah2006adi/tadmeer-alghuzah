module.exports = { async run(p, shot) {
  for (const diff of ['easy', 'medium', 'hard']) {
    await p.evaluate(async (diff) => { const g = __game; if (g.Game.state !== 'menu') g.Game.toMenu(); g.Game.diffKey = diff; await g.Game.start(); }, diff);
    const res = [];
    for (let trial = 0; trial < 3; trial++) {
      for (let i = 0; i < 60; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.Player.armor = 100; g.simulate(0.3); return g.Bots.list.length; }); if (n >= 1) break; await new Promise(r => setTimeout(r, 120)); }
      const r = await p.evaluate(() => {
        const g = __game; g.Player.health = 100; g.Player.armor = 100; g.Player.pos.set(0, 0, 0); g.Player.vel.set(0, 0, 0);
        const b = g.Bots.list[0]; if (!b) return null; b.pos.set(0, 0, -18);
        let t = 0, hits = 0, last = 200;
        while (g.Player.health > 0 && t < 120 && g.Game.state === 'playing') { for (let i = 1; i < g.Bots.list.length; i++) g.Bots.list[i].pos.set(40, 0, 40 + i * 2); if (b.pos.distanceTo(g.Player.pos) > 30) b.pos.set(0, 0, -18); g.Player.pos.set(0, 0, 0); g.simulate(1 / 30); t += 1 / 30; const hp = g.Player.health + g.Player.armor; if (hp < last) { hits++; last = hp; } }
        return [+t.toFixed(1), hits, b.wk, g.Game.state];
      });
      res.push(r);
      await p.evaluate(async (diff) => { const g = __game; g.simulate(4); g.Game.toMenu(); g.Game.diffKey = diff; await g.Game.start(); }, diff);
    }
    console.log('[t]', diff, JSON.stringify(res));
  }
} };
