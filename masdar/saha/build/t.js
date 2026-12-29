// node t.js steps.js [width height]  — opens the built arena in headless Chrome (?test) and runs steps
const puppeteer = require('puppeteer-core'); const path = require('path'); const fs = require('fs');
(async () => {
  const steps = require(path.resolve(process.argv[2]));
  const W = +(process.argv[3] || 1280), H = +(process.argv[4] || 720);
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', protocolTimeout: 600000, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${H}`] });
  const p = await b.newPage(); await p.setViewport({ width: W, height: H, hasTouch: !!steps.touch, isMobile: !!steps.touch });
  const errs = [];
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || /error|warn/i.test(m.type())) { if (!/GL Driver|GPU stall|AudioContext|Failed to load resource/.test(t)) errs.push(m.type() + ': ' + t.slice(0, 400)); } else if (/^\[t\]/.test(t)) console.log(t); });
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 600)));
  await p.goto('file://' + (steps.file || '/home/claude/out/arena.html') + '?test', { waitUntil: 'load' });
  await p.waitForFunction('window.__game && window.__game.Game.state === "menu"', { timeout: 240000 }).catch((e) => errs.push('menu wait timeout'));
  const shot = async (name, opts = {}) => { await new Promise((r) => setTimeout(r, opts.wait || 250)); await p.screenshot({ path: name, type: 'jpeg', quality: opts.q || 82, clip: opts.clip }); };
  try { await steps.run(p, shot); } catch (e) { errs.push('steps: ' + String(e.stack || e).slice(0, 800)); }
  if (errs.length) console.log('ERRORS:\n' + [...new Set(errs)].slice(0, 12).join('\n'));
  await b.close();
})();
