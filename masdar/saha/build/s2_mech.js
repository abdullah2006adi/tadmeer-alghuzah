module.exports = { async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'easy'; g.Game.mapKey = 'arena'; await g.Game.start(); });
  const r = await p.evaluate(() => {
    const g = __game, P = g.Player, W = g.Weapons, I = g.Input, out = {};
    g.Bots.want = 0;
    const speed = () => Math.hypot(P.vel.x, P.vel.z);
    const run = (keys, t) => { I.down.clear(); keys.forEach(k => I.down.add(k)); let tt = 0; while (tt < t) { P.health = 100; g.simulate(1 / 60); tt += 1 / 60; } };
    P.pos.set(0, 0, 0); P.yaw = 0;
    run(['KeyW'], 1.2); out.runAK = +speed().toFixed(2);
    run(['KeyW', 'ControlLeft'], 1.0); out.crouchAK = +speed().toFixed(2); out.eyeCrouch = +P.eyeH.toFixed(2);
    run([], 0.6); out.stop = +speed().toFixed(2); out.eyeStand = +P.eyeH.toFixed(2);
    let maxY = 0; I.down.add('Space'); I.pressed.add('Space'); for (let i = 0; i < 90; i++) { g.simulate(1 / 60); I.down.delete('Space'); maxY = Math.max(maxY, P.pos.y); } out.jumpApex = +maxY.toFixed(2);
    out.spreadStand = +W.spreadNow().toFixed(2); run(['KeyD'], 0.6); out.spreadMove = +W.spreadNow().toFixed(2); run([], 0.6);
    I.fireHeld = true; const a0 = W.ammo.ak; let t = 0; const rec = []; while (W.ammo.ak > a0 - 10 && t < 3) { const b = W.ammo.ak; g.simulate(1 / 60); t += 1 / 60; if (W.ammo.ak < b) rec.push(+P.recoilP.toFixed(1)); } I.fireHeld = false;
    out.tenShots = +t.toFixed(2); out.recoilDeg = rec; out.fireSpread = +W.fireSpread.toFixed(2); run([], 0.5); out.recoilAfterHalfSec = +P.recoilP.toFixed(2);
    // reload & weapon switching times
    W.startReload(); let rt = 0; while (W.state === 'reload' && rt < 5) { g.simulate(1 / 60); rt += 1 / 60; } out.reloadAK = +rt.toFixed(2); out.ammo = [W.ammo.ak, W.reserve.ak];
    I.pressed.add('Digit2'); g.simulate(1 / 60); out.cur = W.cur; let dt2 = 0; while (W.state === 'draw' && dt2 < 3) { g.simulate(1 / 60); dt2 += 1 / 60; } out.drawDeagle = +dt2.toFixed(2);
    I.adsHeld = true; g.simulate(0.5); out.adsT = +W.adsT.toFixed(2); out.fovAds = +g.Game.camera.fov.toFixed(1); out.spreadAds = +W.spreadNow().toFixed(2); I.adsHeld = false; g.simulate(0.5);
    out.sens = I.sens; out.vmFov = W.vmCam.fov;
    return JSON.stringify(out);
  });
  console.log('[t]', r);
} };
