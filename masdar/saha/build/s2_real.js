// اختبار بالأحداث الحقيقية (نقر الفأرة والمفاتيح) وبالزمن الحقيقي وبمعدل إطارات منخفض
module.exports = { async run(p, shot) {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  await sleep(2500);
  await p.evaluate(() => { const g = __game; g.Game.autoRun = true; g.Input.fallback = true; g.Game.diffKey = 'medium'; g.Game.mapKey = 'arena'; g.Game.charKey = 'desert'; g.Game.loadout = { primary: 'ak', secondary: 'deagle' }; g.Game.refreshMenu(); });
  await p.click('#startBtn');
  for (let i = 0; i < 80; i++) { const s = await p.evaluate(() => ({ st: __game.Game.state, n: __game.Bots.list.length })); if (s.st === 'playing' && s.n >= 2) break; await sleep(300); }
  // ضع اللاعب أمام خصم ثابت على بعد 14 متراً
  const setup = () => p.evaluate(() => { const g = __game, T = g.THREE; const b = g.Bots.list[0]; if (!b) return null; g.Bots.list.forEach(x => { x.fireT = 30; x.dest = null; x.relocT = 60; }); const dir = new T.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw)); g.Player.pos.copy(b.pos).addScaledVector(dir, 14); g.Player.pos.y = 0; g.Player.vel.set(0, 0, 0); g.Player.health = 100; g.aimAt(new g.V3(b.pos.x, b.pos.y + 1.1, b.pos.z)); return { k: b.ch.key, hp: b.hp }; });
  await p.mouse.move(240, 135); await sleep(300);
  console.log('[t] target', JSON.stringify(await setup()));
  await sleep(400);
  const before = await p.evaluate(() => ({ f: __game.Weapons.shotsFired, h: __game.Weapons.shotsHit, k: __game.Game.kills, fr: __game.Game.frame || 0, t: performance.now() }));
  await p.mouse.down(); await sleep(700); await p.mouse.up(); await sleep(300);
  const after = await p.evaluate(() => ({ f: __game.Weapons.shotsFired, h: __game.Weapons.shotsHit, k: __game.Game.kills, ammo: __game.Weapons.ammo.ak, held: __game.Input.fireHeld }));
  console.log('[t] real left-mouse hold 0.7s  fired', after.f - before.f, 'hit', after.h - before.h, 'kills', after.k - before.k, 'ammo', after.ammo);
  // المشي بالمفتاح W
  const p0 = await p.evaluate(() => { const P = __game.Player; __game.Bots.list.forEach(x => { x.fireT = 30; }); return [P.pos.x, P.pos.z]; });
  await p.keyboard.down('KeyW'); await sleep(1000); await p.keyboard.up('KeyW'); await sleep(200);
  const p1 = await p.evaluate(() => { const P = __game.Player; return [P.pos.x, P.pos.z]; });
  console.log('[t] real W 1s moved', Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(2), 'm');
  // تدوير الفأرة
  const y0 = await p.evaluate(() => __game.Player.yaw);
  for (let i = 1; i <= 10; i++) { await p.mouse.move(240 + i * 12, 135); await sleep(30); }
  await sleep(200);
  const y1 = await p.evaluate(() => __game.Player.yaw);
  console.log('[t] real mouse move 120px  yaw change deg', ((y1 - y0) * 180 / Math.PI).toFixed(1));
  // تبديل السلاح وإعادة التعبئة والقنبلة
  await p.keyboard.press('Digit2'); await sleep(900);
  const w2 = await p.evaluate(() => __game.Weapons.cur);
  await setup(); await sleep(300);
  await p.mouse.down(); await sleep(60); await p.mouse.up(); await sleep(250);
  const d1 = await p.evaluate(() => ({ ammo: __game.Weapons.ammo.deagle, h: __game.Weapons.shotsHit }));
  await p.keyboard.press('KeyR'); await sleep(250);
  const r1 = await p.evaluate(() => __game.Weapons.state);
  await sleep(1900);
  const r2 = await p.evaluate(() => ({ st: __game.Weapons.state, ammo: __game.Weapons.ammo.deagle }));
  console.log('[t] key 2 ->', w2, '| one click: ammo', d1.ammo, 'hits total', d1.h, '| key R ->', r1, '->', JSON.stringify(r2));
  await p.keyboard.press('Digit4'); await sleep(900);
  const w4 = await p.evaluate(() => __game.Weapons.cur);
  await setup(); await sleep(300);
  const k0 = await p.evaluate(() => __game.Game.kills);
  await p.mouse.down(); await sleep(80); await p.mouse.up(); await sleep(3200);
  const g1 = await p.evaluate(() => ({ cur: __game.Weapons.cur, kills: __game.Game.kills, he: __game.Weapons.hasGrenade, st: __game.Game.state }));
  console.log('[t] key 4 ->', w4, '| click to throw ->', JSON.stringify(g1), 'kills before', k0);
  // القفز والانحناء
  await p.keyboard.down('ControlLeft'); await sleep(600); const st = await p.evaluate(() => __game.Player.stance); await p.keyboard.up('ControlLeft'); await sleep(500);
  await p.keyboard.press('Space'); await sleep(250); const air = await p.evaluate(() => ({ y: +__game.Player.pos.y.toFixed(2), g: __game.Player.onGround }));
  const fps = await p.evaluate(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 2000) res(Math.round(n / 2)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  console.log('[t] Ctrl stance', st, '| Space ->', JSON.stringify(air), '| frames per second during the test', fps);
} };
