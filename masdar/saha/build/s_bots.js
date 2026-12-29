module.exports = { async run(p, shot) {
  const diff = process.env.BDIFF || 'hard'; const dist = +(process.env.BDIST || 2.6); const angs = (process.env.BANG || '0,90,180').split(',').map(Number); const nb = +(process.env.BN || 2);
  await p.evaluate(async (diff) => { const g = __game; g.Game.diffKey = diff; await g.Game.start(); g.Player.health = 1e6; }, diff);
  for (let i = 0; i < 30; i++) { await p.evaluate(() => { const g = __game; g.Player.health = 1e6; g.Bots.list.forEach(b => { b.diff.dmgMul = 0; }); g.simulate(0.5); }); const n = await p.evaluate(() => __game.Bots.list.length); if (n >= nb) break; await new Promise(r => setTimeout(r, 200)); }
  const info = await p.evaluate(() => { const g = __game; return JSON.stringify(g.Bots.list.map(b => ({ k: b.ch.key, w: b.wk, hp: b.health, d: +b.pos.distanceTo(g.Player.pos).toFixed(1), st: b.state }))); });
  console.log('[t] bots', info);
  await p.evaluate(() => { document.querySelector('#hud').style.visibility = 'hidden'; const v = document.querySelector('#vignette, #dmg'); });
  const files = [];
  for (let i = 0; i < nb; i++) for (const a of angs) {
    const ok = await p.evaluate((i, a, dist) => {
      const g = __game, b = g.Bots.list[i]; if (!b) return false;
      const T = g.THREE; const yaw = b.yaw + a * Math.PI / 180; const dir = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      // keep the bot looking where it was looking: freeze it by moving the player only for the picture
      const saved = g.Player.pos.clone();
      g.Player.pos.copy(b.pos).addScaledVector(dir, dist); g.Player.pos.y = 0; g.Player.vel.set(0, 0, 0);
      g.Player.applyCamera(g.Game.camera, 0.016); g.aimAt(b.ch.center.clone().add(new T.Vector3(0, 0.1, 0)));
      g.Weapons.models[g.Weapons.cur].root.visible = false; window.__saved = saved; return true;
    }, i, a, dist);
    if (!ok) break;
    const f = `/home/claude/arena/shots/bot${i}_${a}.jpg`; await shot(f, { wait: 250 }); files.push(f);
    await p.evaluate(() => { const g = __game; g.Player.pos.copy(window.__saved); g.Weapons.models[g.Weapons.cur].root.visible = true; });
  }
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
