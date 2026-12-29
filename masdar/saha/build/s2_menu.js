module.exports = { async run(p, shot) {
  const S = '/home/claude/arena/shots/'; const tag = process.env.TAG || 'm';
  await new Promise(r => setTimeout(r, 2500));
  await p.evaluate(() => { const g = __game; g.Game.charKey = 'desert'; g.Game.menuTab = 'maps'; g.Game.refreshMenu(); g.Game.selectMap('town'); });
  await new Promise(r => setTimeout(r, 2500));
  await shot(S + tag + '_town.jpg', { wait: 1500 });
  await p.evaluate(() => { const g = __game; g.Game.selectMap('arena'); g.Game.menuTab = 'chars'; g.Game.refreshMenu(); });
  await new Promise(r => setTimeout(r, 1500));
  await shot(S + tag + '_arena.jpg', { wait: 1200 });
} };
