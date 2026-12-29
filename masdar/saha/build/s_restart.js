module.exports = { async run(p, shot) {
  const out = [];
  for (const cfg of [['gutrah', 'm4', 'elites', 'easy'], ['swat', 'ak', 'deagle', 'hard'], ['doctor', 'm4', 'deagle', 'medium']]) {
    await p.evaluate(async (c) => { const g = __game; if (g.Game.state !== 'menu') g.Game.toMenu(); g.Game.charKey = c[0]; g.Game.loadout = { primary: c[1], secondary: c[2] }; g.Game.diffKey = c[3]; await g.Game.start(); }, cfg);
    for (let i = 0; i < 12; i++) { await p.evaluate(() => { __game.Player.health = 100; __game.simulate(0.4); }); await new Promise(r => setTimeout(r, 100)); }
    const r = await p.evaluate(() => { const g = __game, W = g.Weapons; const res = { w: Object.keys(W.models), bots: g.Bots.list.length, hands: g.Hands ? g.Hands.list.length : -1 };
      for (const k of Object.keys(W.models)) { W.equip(k); g.simulate(1.2); if (k !== 'he') { g.Input.fireHeld = true; g.simulate(0.3); g.Input.fireHeld = false; W.startReload(); g.simulate(4); } else { W.startThrow(); g.simulate(1.5); } }
      res.state = g.Game.state; res.cur = W.cur; return JSON.stringify(res); });
    out.push(cfg.join('/') + ' ' + r);
  }
  console.log('[t]\n' + out.join('\n'));
} };
