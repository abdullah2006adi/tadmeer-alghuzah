// مقارنة منظر الخريطة القديمة بين اللعبة الأولى والنسخة الجديدة من الموضع نفسه
const OLD = !!process.env.OLD;
module.exports = { file: OLD ? '/home/claude/out/game.html' : '/home/claude/out/arena.html', async run(p, shot) {
  const S = '/home/claude/arena/shots/', tag = OLD ? 'cmp_old' : 'cmp_new';
  await new Promise(r => setTimeout(r, 2000));
  await p.evaluate(async (OLD) => { const g = __game; if (!OLD) { g.Game.mapKey = 'town'; g.Game.diffKey = 'easy'; } await g.Game.start(); }, OLD);
  await new Promise(r => setTimeout(r, 1500));
  const views = [[2.2, 8.2, 0.24, 0.12], [2.2, 8.2, 2.2, 0.05], [-3, 0, -1.3, 0.1]];
  for (let i = 0; i < views.length; i++) {
    const v = views[i];
    await p.evaluate((v, OLD) => { const g = __game, P = g.Player; if (!OLD) { g.Bots.list.slice().forEach(b => { b.ch.root.visible = false; }); } P.pos.set(v[0], 0, v[1]); P.vel.set(0, 0, 0); P.yaw = v[2]; P.pitch = v[3]; P.recoilP = P.recoilY = 0; if (P.punchP !== undefined) P.punchP = P.punchY = 0; P.health = 100; g.simulate(1 / 60); P.pos.set(v[0], P.pos.y, v[1]); P.yaw = v[2]; P.pitch = v[3]; P.applyCamera(g.Game.camera, 0.016); g.Game.camera.updateMatrixWorld(); }, v, OLD);
    await shot(S + tag + i + '.jpg', { wait: 400 });
  }
  const info = await p.evaluate(() => { const g = __game; const W = g.WORLD; return { fog: g.Game.scene.fog ? [g.Game.scene.fog.near, g.Game.scene.fog.far, '#' + g.Game.scene.fog.color.getHexString()] : null, sun: W.sun ? [W.sun.intensity, '#' + W.sun.color.getHexString(), W.sun.castShadow] : null, hemi: W.hemi ? W.hemi.intensity : null, exposure: g.Game.renderer.toneMappingExposure, pr: g.Game.renderer.getPixelRatio(), shadows: g.Game.renderer.shadowMap.enabled, q: g.Game.quality, lights: (() => { let n = 0; g.Game.scene.traverseVisible(o => { if (o.isLight) n++; }); return n; })(), fov: g.Game.camera.fov }; });
  console.log('[t]', OLD ? 'first game' : 'new build', JSON.stringify(info));
} };
