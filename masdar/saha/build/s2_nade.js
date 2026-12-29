module.exports = { async run(p, shot) {
  const S = '/home/claude/arena/shots/'; const files = [];
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'medium'; g.Game.mapKey = 'arena'; await g.Game.start(); });
  for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.4); return g.Bots.list.length; }); if (n >= 3) break; await new Promise(r => setTimeout(r, 150)); }
  const r0 = await p.evaluate(() => { const g = __game, W = g.Weapons; g.Player.health = 100; const b = g.Bots.list[0]; g.aimAt(new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z)); g.Input.pressed.add('Digit4'); g.simulate(1 / 60); g.simulate(0.6); return JSON.stringify({ cur: W.cur, state: W.state, bots: g.Bots.list.length, kills: g.Game.kills }); });
  console.log('[t] equip', r0);
  await shot(S + 'n1.jpg', { wait: 150 }); files.push(S + 'n1.jpg');
  await p.evaluate(() => { const g = __game; g.Input.firePressed = true; g.Input.fireHeld = true; g.simulate(1 / 60); g.Input.fireHeld = false; g.simulate(0.45); });
  await shot(S + 'n2.jpg', { wait: 150 }); files.push(S + 'n2.jpg');
  await p.evaluate(() => { const g = __game; g.Player.health = 100; g.simulate(0.45); });
  await shot(S + 'n3.jpg', { wait: 150 }); files.push(S + 'n3.jpg');
  const r1 = await p.evaluate(() => { const g = __game, W = g.Weapons; g.Player.health = 100; g.simulate(1.2); return JSON.stringify({ cur: W.cur, state: W.state, hasGrenade: W.hasGrenade, bots: g.Bots.list.length, kills: g.Game.kills, grenades: W.grenades.length }); });
  console.log('[t] after', r1);
  await shot(S + 'n4.jpg', { wait: 150 }); files.push(S + 'n4.jpg');
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
