// يفتح الملف كما يفتحه المستخدم (بلا وضع الاختبار) ويتأكد أنه يبدأ ويعمل بلا أخطاء
const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', protocolTimeout: 600000, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); await p.setViewport({ width: 960, height: 540 });
  const errs = [];
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/GL Driver|GPU stall|AudioContext|Failed to load resource/.test(t)) errs.push('console: ' + t.slice(0, 300)); });
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 400)));
  await p.goto('file://' + process.argv[2], { waitUntil: 'load' });
  await p.waitForFunction('document.querySelector("#loading") === null || document.querySelector("#loading").classList.contains("hide")', { timeout: 240000 });
  await new Promise(r => setTimeout(r, 2500));
  const menu = await p.evaluate(() => ({ menuShown: document.querySelector('#menu').classList.contains('show'), chars: document.querySelectorAll('#charList button').length, maps: document.querySelectorAll('#mapList button').length, tabs: [...document.querySelectorAll('.tabbtn')].map(x => x.textContent.trim()), hook: typeof window.__game }));
  console.log('[n] menu', JSON.stringify(menu));
  // تبويب الخرائط ثم اختيار الحي القديم بالنقر الحقيقي
  await p.click('.tabbtn[data-tab="maps"]'); await new Promise(r => setTimeout(r, 400));
  const mb = await p.$$('#mapList button'); await mb[1].click(); await new Promise(r => setTimeout(r, 3000));
  const sel = await p.evaluate(() => [...document.querySelectorAll('#mapList button')].map(x => x.textContent.trim().slice(0, 30) + (x.classList.contains('on') || x.classList.contains('sel') || x.classList.contains('active') ? ' [selected]' : '')));
  console.log('[n] maps', JSON.stringify(sel));
  await p.screenshot({ path: '/home/claude/arena/shots/normal_menu.jpg', type: 'jpeg', quality: 80 });
  await p.click('#startBtn'); await new Promise(r => setTimeout(r, 3500));
  const st1 = await p.evaluate(() => ({ menuShown: document.querySelector('#menu').classList.contains('show'), locked: !!document.pointerLockElement, clickToPlay: document.querySelector('#clickToPlay').classList.contains('show'), hudAmmo: (document.querySelector('#ammo') || {}).textContent }));
  console.log('[n] after start', JSON.stringify(st1));
  // انقر على اللعبة (قد يطلب المتصفح حجز المؤشر) ثم أطلق
  await p.mouse.click(480, 270); await new Promise(r => setTimeout(r, 800));
  await p.mouse.down(); await new Promise(r => setTimeout(r, 900)); await p.mouse.up(); await new Promise(r => setTimeout(r, 500));
  const st2 = await p.evaluate(() => ({ locked: !!document.pointerLockElement, clickToPlay: document.querySelector('#clickToPlay').classList.contains('show'), hudText: document.querySelector('#hud') ? document.querySelector('#hud').innerText.replace(/\s+/g, ' ').slice(0, 120) : null }));
  console.log('[n] after click+fire', JSON.stringify(st2));
  await p.screenshot({ path: '/home/claude/arena/shots/normal_play.jpg', type: 'jpeg', quality: 80 });
  console.log(errs.length ? 'ERRORS:\n' + [...new Set(errs)].join('\n') : 'no errors');
  await b.close();
})();
