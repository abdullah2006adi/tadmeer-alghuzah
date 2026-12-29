// لقطة من اللعبة الأولى (للمقارنة فقط — لا تعديل عليها)
module.exports = { file: '/home/claude/out/game.html', async run(p, shot) {
  const S = '/home/claude/arena/shots/';
  await new Promise(r => setTimeout(r, 1500));
  await shot(S + 'old_menu.jpg', { wait: 800 });
  await p.evaluate(async () => { const g = __game; await g.Game.start(); });
  for (let i = 0; i < 30; i++) { await p.evaluate(() => { __game.simulate(0.5); }); await new Promise(r => setTimeout(r, 100)); }
  const info = await p.evaluate(() => { const g = __game; const P = g.Planes || null; return { state: g.Game.state, keys: Object.keys(g), planes: P ? P.list.length : -1 }; });
  console.log('[t]', JSON.stringify(info));
  await p.evaluate(() => { const g = __game; const P = g.Planes; if (P && P.list[0]) { const pl = P.list[0]; const c = P.boardWorld(pl, 0); g.aimAt(c); g.simulate(1 / 60); g.aimAt(c); } });
  await shot(S + 'old_play.jpg', { wait: 300 });
} };
