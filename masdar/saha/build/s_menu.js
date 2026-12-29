module.exports = { async run(p, shot) {
  await new Promise(r => setTimeout(r, 2500));
  await shot('/home/claude/arena/shots/menu.jpg');
  console.log(await p.evaluate(() => JSON.stringify({ state: __game.Game.state, clips: Object.keys(__game.Anim.clips).length, weapons: Object.keys(__game.Assets.weapons), preview: !!__game.Game.preview })));
} };
