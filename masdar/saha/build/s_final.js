module.exports = { async run(p, shot) {
  const S = '/home/claude/arena/shots/'; const files = [];
  await new Promise(r => setTimeout(r, 2500)); await shot(S + 'f_menu.jpg'); files.push(S + 'f_menu.jpg');
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'medium'; await g.Game.start(); });
  for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => { const g = __game; g.Player.health = 100; g.Bots.list.forEach(b => { b.diff = Object.assign({}, b.diff, { dmgMul: 0 }); }); g.simulate(0.4); return g.Bots.list.length; }); if (n >= 3) break; await new Promise(r => setTimeout(r, 150)); }
  const place = async (dist, off) => p.evaluate((dist, off) => { const g = __game, T = g.THREE; const b = g.Bots.list[0]; const dir = new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw)); g.Player.pos.copy(b.pos).addScaledVector(dir, dist); g.Player.pos.y = 0; g.Player.vel.set(0, 0, 0); g.Player.health = 100; g.Player.armor = 100; g.simulate(1 / 60); g.aimAt(b.ch.center.clone().add(new T.Vector3(off, 0.15, 0))); g.simulate(1 / 60); g.aimAt(b.ch.center.clone().add(new T.Vector3(off, 0.15, 0))); }, dist, off);
  await place(9, 0.9); await shot(S + 'f_play.jpg', { wait: 200 }); files.push(S + 'f_play.jpg');
  // firing
  await place(11, 0.0); await p.evaluate(() => { const g = __game; g.Input.fireHeld = true; g.simulate(0.035); }); await shot(S + 'f_fire.jpg', { wait: 60 }); files.push(S + 'f_fire.jpg'); await p.evaluate(() => { const g = __game; g.Input.fireHeld = false; g.simulate(0.4); });
  // aim down sights at a second bot
  await p.evaluate(() => { const g = __game, T = g.THREE; const b = g.Bots.list[1] || g.Bots.list[0]; const dir = new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw)); g.Player.pos.copy(b.pos).addScaledVector(dir, 16); g.Player.pos.y = 0; g.Input.adsHeld = true; for (let i = 0; i < 30; i++) { g.aimAt(b.ch.center.clone()); g.simulate(1 / 60); } g.aimAt(b.ch.center.clone()); });
  await shot(S + 'f_ads.jpg', { wait: 200 }); files.push(S + 'f_ads.jpg');
  await p.evaluate(() => { const g = __game; g.Input.adsHeld = false; g.simulate(0.4); g.Weapons.equip('elites' in g.Weapons.models ? 'elites' : 'deagle'); g.simulate(1.2); });
  await place(8, -0.8); await shot(S + 'f_pistol.jpg', { wait: 200 }); files.push(S + 'f_pistol.jpg');
  await p.evaluate(() => { const g = __game; g.Weapons.equip('ak'); g.simulate(1.0); g.Weapons.startReload(); g.simulate(1.3); });
  await shot(S + 'f_reload.jpg', { wait: 200 }); files.push(S + 'f_reload.jpg');
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
