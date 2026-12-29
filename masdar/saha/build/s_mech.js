module.exports = { async run(p, shot) {
  await p.evaluate(async () => { const g = __game; g.Game.diffKey = 'easy'; await g.Game.start(); });
  const r = await p.evaluate(() => {
    const g = __game, P = g.Player, W = g.Weapons, I = g.Input, out = {};
    const freeze = () => { g.Bots.list.forEach(b => { b.diff.dmgMul = 0; }); P.health = 1e6; };
    const speed = () => Math.hypot(P.vel.x, P.vel.z);
    const run = (keys, t) => { I.down.clear(); keys.forEach(k => { I.down.add(k); }); let tt = 0; while (tt < t) { freeze(); g.simulate(1 / 60); tt += 1 / 60; } };
    P.pos.set(0, 0, 0); P.yaw = 0; freeze();
    run(['KeyW'], 1.5); out.runAK = +speed().toFixed(2);
    run(['KeyW', 'ShiftLeft'], 1.0); out.walkAK = +speed().toFixed(2);
    run(['KeyW', 'ControlLeft'], 1.0); out.crouchAK = +speed().toFixed(2); if (out.crouchAK > 3) { run(['KeyW', 'KeyC'], 1.0); out.crouchAK_C = +speed().toFixed(2); }
    run([], 0.6); out.stop = +speed().toFixed(2);
    // jump apex
    let maxY = 0; I.down.add('Space'); I.pressed.add('Space'); for (let i = 0; i < 90; i++) { freeze(); g.simulate(1 / 60); I.down.delete('Space'); maxY = Math.max(maxY, P.pos.y); } out.jumpApex = +maxY.toFixed(2);
    // accuracy numbers
    out.inaccStand = +W.inaccuracy().toFixed(5);
    run(['KeyW'], 0.8); out.inaccRun = +W.inaccuracy().toFixed(5); run([], 0.7);
    // spray: camera pitch rise over 10 shots
    P.pitch = 0; const p0 = P.pitch; I.fireHeld = true; let shots = 0, t = 0; const a0 = W.ammo[W.cur]; const pit = [];
    while (W.ammo[W.cur] > a0 - 10 && t < 3) { freeze(); const before = W.ammo[W.cur]; g.simulate(1 / 120); t += 1 / 120; if (W.ammo[W.cur] < before) pit.push([+(W.recT.p).toFixed(2), +(W.recT.y).toFixed(2)]); }
    I.fireHeld = false; out.sprayTime10 = +t.toFixed(2); out.pitchDeg = pit; out.keys = Object.keys(P).filter(k => /punch|recoil|kick/i.test(k));
    run([], 0.25); out.rec025 = +P.recoilP.toFixed(2); run([], 0.75); out.rec1 = +P.recoilP.toFixed(2);
    out.speedProp = W.speed; out.wcur = W.cur; out.reserve = W.reserve[W.cur]; out.mags = g.WEAPONS ? g.WEAPONS.ak.mags : null;
    return JSON.stringify(out);
  });
  console.log('[t]', r);
} };
