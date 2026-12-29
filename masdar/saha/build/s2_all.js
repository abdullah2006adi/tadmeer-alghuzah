module.exports = { async run(p, shot) {
  const out = [];
  for (const cfg of [['gutrah', 'm4', 'elites', 'easy', 'arena'], ['swat', 'ak', 'deagle', 'hard', 'town'], ['doctor', 'm4', 'deagle', 'medium', 'arena']]) {
    await p.evaluate(async (c) => { const g = __game; if (g.Game.state !== 'menu') g.Game.toMenu(); g.Game.charKey = c[0]; g.Game.loadout = { primary: c[1], secondary: c[2] }; g.Game.diffKey = c[3]; g.Game.mapKey = c[4]; await g.Game.start(); }, cfg);
    for (let i = 0; i < 14; i++) { await p.evaluate(() => { __game.Player.health = 100; __game.simulate(0.4); }); await new Promise(r => setTimeout(r, 100)); }
    const r = await p.evaluate(() => { const g = __game, W = g.Weapons; const res = { map: g.Maps.cur, w: Object.keys(W.models), bots: g.Bots.list.length, hands: g.Hands.list.length };
      for (const k of Object.keys(W.models)) { g.Player.health = 100; W.equip(k); g.simulate(1.0); if (k !== 'he') { g.Input.fireHeld = true; g.simulate(0.4); g.Input.fireHeld = false; W.startReload(); g.simulate(4); res[k] = [W.ammo[k], W.reserve[k]]; } else { g.Input.firePressed = true; g.simulate(1 / 60); g.simulate(2.5); res.he = W.hasGrenade; } }
      res.state = g.Game.state; res.cur = W.cur; res.kills = g.Game.kills; return JSON.stringify(res); });
    out.push(cfg.join('/') + ' ' + r);
  }
  console.log('[t]\n' + out.join('\n'));
} };
