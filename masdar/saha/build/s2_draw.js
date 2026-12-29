// هل يظهر السلاح فور بدء اللعب (بالزمن الحقيقي)؟
module.exports = { async run(p, shot) {
  const S = '/home/claude/arena/shots/';
  await new Promise(r => setTimeout(r, 2000));
  await p.evaluate(() => { const g = __game; g.Game.autoRun = true; g.Input.fallback = true; g.Game.mapKey = 'town'; g.Game.diffKey = 'easy'; });
  await p.click('#startBtn');
  const t0 = Date.now(); const files = [];
  for (const ms of [250, 700, 1300, 2200]) {
    const wait = ms - (Date.now() - t0); if (wait > 0) await new Promise(r => setTimeout(r, wait));
    const st = await p.evaluate(() => { const W = __game.Weapons; return { state: W.state, t: +W.stateT.toFixed(2), dur: W.stateDur, cur: W.cur, el: +__game.Game.elapsed.toFixed(2) }; });
    console.log('[t] at', Date.now() - t0, 'ms', JSON.stringify(st));
    await p.screenshot({ path: S + 'draw' + ms + '.jpg', type: 'jpeg', quality: 80 }); files.push(S + 'draw' + ms + '.jpg');
  }
  require('fs').writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
