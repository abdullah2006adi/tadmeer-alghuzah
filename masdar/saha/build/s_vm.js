// viewmodel lab: env VMSET='{"ak":{"hip":{"p":[..],"r":[..]}}}' VMSHOTS='ak,m4,deagle,elites' VMSTATE='idle|ads|reload:0.5'
const fs = require('fs');
module.exports = { async run(p, shot) {
  const set = JSON.parse(process.env.VMSET || '{}'); const cams = (process.env.VMCAM || 'fp').split(','); const list = (process.env.VMSHOTS || 'ak,m4,deagle,elites').split(','); const states = (process.env.VMSTATE || 'idle').split(',');
  await p.evaluate((z) => { window.__zoom = z; }, +(process.env.VMZOOM || 1));
  await p.evaluate(async (set) => {
    const g = __game; for (const [k, v] of Object.entries(set)) { if (!g.VM[k]) continue; for (const [kk, vv] of Object.entries(v)) { if (typeof vv === 'object' && !Array.isArray(vv) && g.VM[k][kk]) Object.assign(g.VM[k][kk], vv); else g.VM[k][kk] = vv; } }
    if (set.vmFov) { g.CFG.vmFov = set.vmFov; g.Weapons.vmCam.fov = set.vmFov; g.Weapons.vmCam.updateProjectionMatrix(); }
    if (set.char) { g.Game.charKey = set.char; } g.Game.loadout = { primary: 'ak', secondary: 'deagle' }; await g.Game.start(); g.Bots.want = 0; g.Player.yaw = 0.6; g.Player.pitch = -0.05;
  }, set);
  const files = [];
  for (const wk of list) for (const st of states) {
    await p.evaluate(async (wk, st) => {
      const g = __game, W = g.Weapons;
      const lo = { primary: (wk === 'ak' || wk === 'm4') ? wk : 'ak', secondary: (wk === 'deagle' || wk === 'elites') ? wk : 'deagle' };
      if (W.order[0] !== lo.primary || W.order[1] !== lo.secondary) { g.Game.loadout = lo; W.setup(lo); }
      W.equip(wk === 'he' ? 'he' : wk, true); g.simulate(0.8);
      g.Input.adsHeld = false;
      const [name, arg] = st.split(':');
      if (name === 'ads') { g.Input.adsHeld = true; g.simulate(0.6); }
      else if (name === 'reload') { W.ammo[wk] = W.reloadZero ? 0 : 3; W.startReload(); g.simulate(parseFloat(arg)); }
      else if (name === 'empty') { W.ammo[wk] = 0; g.simulate(0.1); }
      else if (name === 'throw') { W.startThrow(); g.simulate(parseFloat(arg)); }
      else if (name === 'fire') { g.Input.fireHeld = true; g.simulate(parseFloat(arg || '0.02')); g.Input.fireHeld = false; }
      else if (name === 'run') { g.Input.down.add('KeyW'); g.simulate(parseFloat(arg || '0.6')); g.Input.down.delete('KeyW'); }
    }, wk, st);
    for (const cam of cams) {
      await p.evaluate((cam) => {
        const g = __game, W = g.Weapons, m = W.models[W.cur], root = m.guns[0].inst.root; const C = W.vmCam; const T = g.THREE;
        document.querySelector('#hud').style.visibility = cam === 'fp' ? 'visible' : 'hidden'; document.querySelector('#toast').style.display = 'none';
        root.updateWorldMatrix(true, false);
        const L = { right: [0.55, 0.02, -0.12], left: [-0.55, 0.02, -0.12], top: [0.0, 0.6, -0.119], bottom: [0, -0.6, -0.119], front: [0.05, 0.05, -0.9], back: [0.0, 0.08, 0.55] }[cam];
        if (!L) { C.position.set(0, 0, 0); C.rotation.set(0, 0, 0); C.fov = g.CFG.vmFov; }
        else { const dist = +(window.__zoom || 1);  const c = new T.Vector3(0, -0.02, -0.12).applyMatrix4(root.matrixWorld); const pos = new T.Vector3(L[0] * dist, L[1] * dist + (L[1] ? 0 : -0.02), L[2] === -0.12 || L[2] === -0.119 ? L[2] : L[2] * dist).applyMatrix4(root.matrixWorld); C.position.copy(pos); C.up.set(0, 1, 0).transformDirection(root.matrixWorld); C.lookAt(c); C.fov = 38; }
        C.updateProjectionMatrix();
      }, cam);
      const f = `/home/claude/arena/shots/vm_${wk}_${st.replace(/[:.]/g, '_')}_${cam}.jpg`; await shot(f, { wait: 200 }); files.push(f);
    }
    await p.evaluate(() => { const C = __game.Weapons.vmCam; C.position.set(0, 0, 0); C.rotation.set(0, 0, 0); C.up.set(0, 1, 0); C.fov = __game.CFG.vmFov; C.updateProjectionMatrix(); });
    await p.evaluate(() => { const g = __game; g.Input.adsHeld = false; g.Weapons.state = 'idle'; g.SFX.cancelReload && g.SFX.cancelReload(); });
  }
  fs.writeFileSync('/tmp/vm_files.json', JSON.stringify(files));
} };
