module.exports = { async run(p, shot) {
  const S = '/home/claude/arena/shots/'; const files = [];
  await new Promise(r => setTimeout(r, 2500));
  await p.evaluate(() => { const g = __game; g.Game.charKey = 'desert'; g.Game.loadout = { primary: 'ak', secondary: 'deagle' }; g.Game.diffKey = 'medium'; g.Game.mapKey = 'arena'; g.Game.applyMap(); g.Game.menuTab = 'chars'; g.Game.refreshMenu(); g.Game.showPreview('desert'); });
  await shot(S + 'g1.jpg', { wait: 1200 }); files.push(S + 'g1.jpg');
  await p.evaluate(() => { const g = __game; g.Game.menuTab = 'maps'; g.Game.refreshMenu(); g.Game.selectMap('town'); });
  await new Promise(r => setTimeout(r, 2500));
  await shot(S + 'g2.jpg', { wait: 1500 }); files.push(S + 'g2.jpg');
  // play on the arena
  await p.evaluate(async () => { const g = __game; g.Game.mapKey = 'arena'; g.Game.menuTab = 'chars'; await g.Game.start(); });
  for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.Bots.list.forEach(b => { b.fireT = 5; }); g.simulate(0.4); return g.Bots.list.length; }); if (n >= 3) break; await new Promise(r => setTimeout(r, 150)); }
  await p.evaluate(() => { const g = __game, T = g.THREE; const b = g.Bots.list[0]; const dir = new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw)); g.Player.pos.copy(b.pos).addScaledVector(dir, 11); g.Player.pos.y = 0; g.Player.vel.set(0, 0, 0); g.Player.health = 100; g.Bots.list.forEach(x => { x.fireT = 5; x.dest = null; x.relocT = 20; }); g.simulate(1 / 60); const c = new g.V3(b.pos.x + 0.7, b.pos.y + 1.15, b.pos.z); g.aimAt(c); g.simulate(1 / 60); g.aimAt(c); g.simulate(1 / 60); g.aimAt(c); });
  await shot(S + 'g3.jpg', { wait: 250 }); files.push(S + 'g3.jpg');
  await p.evaluate(() => { const g = __game; const b = g.Bots.list[0]; b.hp = 9; g.Input.fireHeld = true; g.simulate(0.045); });
  await shot(S + 'g4.jpg', { wait: 60 }); files.push(S + 'g4.jpg');
  await p.evaluate(() => { const g = __game; g.Input.fireHeld = false; g.simulate(0.3); });
  // enemies firing visible bullets at the player
  await p.evaluate(() => { const g = __game; g.Player.health = 100; g.Bots.list.forEach(x => { x.fireT = 0.05; }); const b = g.Bots.list[1] || g.Bots.list[0]; const c = new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z); for (let i = 0; i < 26; i++) { g.aimAt(c); g.simulate(1 / 60); } });
  await shot(S + 'g5.jpg', { wait: 100 }); files.push(S + 'g5.jpg');
  // town gameplay
  await p.evaluate(async () => { const g = __game; g.Game.toMenu(); g.Game.mapKey = 'town'; await g.Game.start(); });
  for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.Bots.list.forEach(b => { b.fireT = 5; }); g.simulate(0.4); return g.Bots.list.length; }); if (n >= 3) break; await new Promise(r => setTimeout(r, 150)); }
  await p.evaluate(() => { const g = __game; const b = g.Bots.list.slice().sort((a, c) => a.pos.distanceTo(g.Player.pos) - c.pos.distanceTo(g.Player.pos))[0]; const c = new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z); g.Player.health = 100; g.aimAt(c); g.simulate(1 / 60); g.aimAt(c); });
  await shot(S + 'g6.jpg', { wait: 250 }); files.push(S + 'g6.jpg');
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
