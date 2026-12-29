// ===================== اللعبة: الحالات والقوائم والحلقة الرئيسية =====================
const _mv = new THREE.Vector3();
const Game = {
  state: 'loading', testMode: /[?&]test/.test(location.search),
  diffKey: store.get('a_diff', 'medium'), charKey: store.get('a_char', 'desert'),
  loadout: store.get('a_loadout', { primary: 'ak', secondary: 'deagle' }),
  mapKey: store.get('a_map', 'arena'), menuTab: 'chars',
  kills: 0, elapsed: 0, required: 10, endT: 0, preview: null, previewKey: null,
  quality: store.get('quality2', window.matchMedia && matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'), fullscreenOpt: store.get('fs', true),
  get diff() { return DIFFS[this.diffKey]; },
  inPlay() { return this.state === 'playing'; },
  requiredFor() { return clamp(store.get('a_req', 10) | 0, 1, 30); },

  async init() {
    if (!CHARACTERS[this.charKey]) this.charKey = 'desert';
    if (!WEAPONS[this.loadout.primary] || !WEAPONS[this.loadout.secondary]) this.loadout = { primary: 'ak', secondary: 'deagle' };
    if (!MAPS[this.mapKey]) this.mapKey = 'arena';
    const canvas = document.createElement('canvas');
    $('#game').appendChild(canvas);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
      $('#loading').innerHTML = '<div class="lerr">تعذّر تشغيل الرسوم ثلاثية الأبعاد على هذا الجهاز/المتصفح. جرّب متصفح Chrome أو Edge حديثاً.</div>';
      return;
    }
    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
      'vec3 CustomToneMapping( vec3 color ) { return color; }',
      `vec3 CustomToneMapping( vec3 color ) {
        vec3 c = ACESFilmicToneMapping( color );
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = mix( vec3( l ), c, 0.96 );
        float w = smoothstep( 0.03, 0.6, l );
        c *= mix( vec3( 0.94, 0.985, 1.06 ), vec3( 1.025, 1.0, 0.965 ), w );
        c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.2 );
        return clamp( c, 0.0, 1.0 );
      }`);
    renderer.toneMapping = THREE.CustomToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.applyQuality();
    try { await Promise.all([document.fonts.load(`900 40px Cairo`), document.fonts.load(`700 40px Cairo`), document.fonts.load(`800 40px Cairo`)]); } catch (e) { /* */ }

    makeTextures();
    makeMaterials();
    const scene = new THREE.Scene();
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(CFG.fovY, 1, 0.05, 900);
    this.menuCam = new THREE.PerspectiveCamera(32, 1, 0.1, 900);
    Maps.init(scene);
    Maps.use(this.mapKey);
    FX.init(scene);
    Bots.init(scene);
    Projectiles.init(scene);
    Assets.init();
    const bar = $('#loadBar i');
    await Assets.loadCore((p) => { if (bar) bar.style.width = Math.round(p * 80) + '%'; });
    Weapons.init(renderer);
    scene.environment = Weapons.envMap; scene.environmentIntensity = 0.55;
    renderer.shadowMap.needsUpdate = true;
    await Assets.char(this.charKey);
    if (bar) bar.style.width = '100%';

    HUD.init();
    Input.init(canvas);
    Touch.init();
    this.buildCharList();
    this.buildMapList();
    this.bindUI();
    window.addEventListener('resize', () => this.resize());
    this.toMenu();
    this.resize();
    $('#loading').classList.add('hide');
    setTimeout(() => { const l = $('#loading'); if (l) l.remove(); }, 600);
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
    if (this.testMode) {
      window.__game = {
        Game, Player, Weapons, Bots, Input, HUD, FX, WORLD, THREE, V3, Touch, SFX, Assets, Anim, Character, WEAPONS, VM, CFG, Hands, Maps, Nav, Projectiles, DIFFS, worldRaycast,
        simulate(sec, dt = 1 / 60) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { if (['playing', 'dying', 'won-wait'].includes(Game.state)) Game.updateGame(dt); Input.endFrame(); } },
        aimAt(p) { const d = p.clone().sub(Game.camera.position).normalize(); Player.yaw = Math.atan2(-d.x, -d.z); Player.pitch = Math.asin(d.y); Player.recoilP = Player.recoilY = Player.punchP = Player.punchY = 0; Player.applyCamera(Game.camera, 0.016); Game.camera.updateMatrixWorld(); },
      };
    }
  },
  applyQuality() {
    const q = this.quality;
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 1.5) : q === 'medium' ? Math.min(dpr, 1.25) : Math.min(dpr, 1) * 0.9);
    const sh = q !== 'low';
    this.renderer.shadowMap.enabled = sh;
    if (WORLD.sun) WORLD.sun.castShadow = sh;
    this.renderer.shadowMap.needsUpdate = true;
    if (this.scene) this.scene.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined && o.isMesh) o.material.needsUpdate = true; });
  },
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h);
    for (const c of [this.camera, this.menuCam, Weapons.vmCam]) { if (!c) continue; c.aspect = w / h; c.updateProjectionMatrix(); }
    this.baseFov = w / h < 1.3 ? CFG.fovY + 10 : CFG.fovY;
    this.camera.fov = this.baseFov * (1 - 0.45 * (Weapons.adsT || 0)); this.camera.updateProjectionMatrix();
    // إزاحة مشهد القائمة حتى تظهر الشخصية في وسط المساحة الخالية (يسار قائمة الشخصيات)
    const box = $('#charBox'); const bw = box ? box.offsetWidth + 20 : 0;
    const ph = ($('#panel') ? $('#panel').offsetHeight : 180) + 20;
    this.menuCam.setViewOffset(w, h, bw / 2, ph * 0.5 - h * 0.075, w, h);
    this.menuDist = clamp(1.8 / (2 * Math.tan(16 * DEG) * Math.max(0.3, (h - ph - h * 0.2) / h)) * 1.06, 4.2, 9);
  },

  // ===== القائمة =====
  buildCharList() {
    const list = $('#charList'); list.innerHTML = '';
    for (const k of CHAR_KEYS) {
      const b = el('button', 'cbtn', escapeHtml(CHARACTERS[k].name)); b.dataset.char = k;
      b.addEventListener('click', () => { SFX.init(); SFX.resume(); this.selectChar(k); });
      list.appendChild(b);
    }
  },
  buildMapList() {
    const list = $('#mapList'); list.innerHTML = '';
    for (const k of Object.keys(MAPS)) {
      const b = el('button', 'mbtn', `<b>${escapeHtml(MAPS[k].name)}</b><span>${escapeHtml(MAPS[k].sub)}</span>`); b.dataset.map = k;
      b.addEventListener('click', () => { SFX.init(); SFX.resume(); this.selectMap(k); });
      list.appendChild(b);
    }
  },
  // تبديل الخريطة: تظهر فوراً خلف الشخصية في القائمة
  selectMap(k) {
    if (this.mapKey === k) return;
    SFX.uiSelect();
    this.mapKey = k; store.set('a_map', k);
    this.applyMap();
    this.refreshMenu(); this.showPreview(this.charKey);
  },
  applyMap() {
    if (!Maps.use(this.mapKey)) return;
    this.applyQuality();
    this.renderer.shadowMap.needsUpdate = true;
  },
  toMenu() {
    this.state = 'menu';
    window.onbeforeunload = null;
    Input.unlock();
    this.exitFullscreen();
    HUD.show(false);
    $('#clickToPlay').classList.remove('show');
    $$('.overlay').forEach((o) => o.classList.remove('show'));
    $('#menu').classList.add('show');
    Bots.reset(); Projectiles.clear(); FX.clear(); Weapons.clearGrenades();
    this.showPreview(this.charKey);
    this.refreshMenu();
  },
  refreshMenu() {
    $$('.cbtn').forEach((s) => s.classList.toggle('sel', s.dataset.char === this.charKey));
    $$('.diffbtn').forEach((b) => b.classList.toggle('sel', b.dataset.diff === this.diffKey));
    $$('.lobtn').forEach((b) => b.classList.toggle('sel', this.loadout[b.dataset.slot] === b.dataset.w));
    $$('.mbtn').forEach((b) => b.classList.toggle('sel', b.dataset.map === this.mapKey));
    $$('.tabbtn').forEach((b) => b.classList.toggle('sel', b.dataset.tab === this.menuTab));
    $('#charList').style.display = this.menuTab === 'chars' ? '' : 'none';
    $('#mapList').style.display = this.menuTab === 'maps' ? '' : 'none';
    $('#reqNum').textContent = this.requiredFor();
    $('#charName b').textContent = CHARACTERS[this.charKey].name;
    $('#sndBtn').textContent = SFX.enabled ? '🔊 الصوت' : '🔇 الصوت';
    $('#qualBtn').textContent = 'الرسوم: ' + { high: 'عالية', medium: 'متوسطة', low: 'خفيفة' }[this.quality];
    $('#fsBtn').textContent = this.fullscreenOpt ? 'ملء الشاشة: نعم' : 'ملء الشاشة: لا';
    const d = this.diff;
    $('#diffDesc').textContent = {
      easy: 'خصمان، إطلاقهم بطيء وإصاباتهم خفيفة',
      medium: 'ثلاثة خصوم، إطلاقهم أسرع ويتحمّلون أكثر',
      hard: 'أربعة خصوم، إطلاقهم كثيف ودقيق',
    }[d.key];
  },
  selectChar(k) {
    if (this.charKey !== k) SFX.uiSelect();
    this.charKey = k; store.set('a_char', k); this.refreshMenu(); this.showPreview(k);
  },
  async showPreview(k) {
    this.previewWant = k;
    const tpl = await Assets.char(k);
    if (this.previewWant !== k || this.state !== 'menu') return;
    if (this.preview) { this.preview.dispose(); this.preview = null; }
    const ch = new Character(k, tpl);
    ch.setWeapon(this.loadout.primary);
    const ms = WORLD.menuSpot || { x: 0, z: 24 };
    ch.root.position.set(ms.x, 0, ms.z); ch.root.rotation.y = 0.35;
    this.scene.add(ch.root);
    this.preview = ch; this.previewKey = k; this.previewT = 0;
  },
  updateMenu(dt) {
    const t = performance.now() / 1000;
    const cam = this.menuCam;
    const ms = WORLD.menuSpot || { x: 0, z: 24 };
    const md = this.menuDist || 5.6;
    cam.position.set(ms.x + Math.sin(t * 0.13) * 0.12, 1.15 + Math.sin(t * 0.21) * 0.02, ms.z + md);
    cam.lookAt(ms.x, 0.92, ms.z);
    if (this.preview) {
      this.previewT += dt;
      this.preview.root.rotation.y = 0.35 + Math.sin(t * 0.35) * 0.3;
      this.preview.update(dt, { vx: 0, vz: 0, crouch: false, air: false, pitch: 0, relaxed: true });
    }
    FX.update(dt);
  },

  // ===== بدء اللعب =====
  async start() {
    SFX.init(); SFX.resume(); SFX.uiSelect(); SFX.startAmbience();
    this.required = this.requiredFor();
    this.kills = 0; this.elapsed = 0; this.endT = 0;
    $$('.overlay').forEach((o) => o.classList.remove('show'));
    $('#menu').classList.remove('show');
    if (this.preview) { this.preview.dispose(); this.preview = null; }
    this.applyMap();
    this.renderer.shadowMap.needsUpdate = true;
    Bots.reset(); Projectiles.clear(); FX.clear(); Weapons.clearGrenades();
    Touch.reset();
    Player.reset();
    Weapons.setup(this.loadout);
    Hands.setCharacter(this.charKey);
    Bots.setup(this.charKey, this.diff);
    HUD.reset(); HUD.show(true);
    this.state = 'playing';
    window.onbeforeunload = (e) => { if (Game.state === 'playing' || Game.state === 'paused') { e.preventDefault(); e.returnValue = ''; return ''; } };
    HUD.toast('استعد! الخصوم قادمون', 'info');
    this.enterFullscreen();
    if (!this.testMode) Input.lock();
  },
  enterFullscreen() {
    if (!this.fullscreenOpt || this.testMode) return;
    const de = document.documentElement;
    const after = () => {
      if (navigator.keyboard && navigator.keyboard.lock && !Touch.enabled) navigator.keyboard.lock().catch(() => {});
      if (Touch.enabled && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    };
    try {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      const req = de.requestFullscreen || de.webkitRequestFullscreen;
      if (!fsEl && req) {
        const p = req.call(de, { navigationUI: 'hide' });
        if (p && p.then) p.then(after).catch(() => {}); else after();
      } else after();
    } catch (e) { /* */ }
  },
  exitFullscreen() {
    try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { /* */ }
    try {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (e) { /* */ }
  },
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    Input.down.clear(); Input.fireHeld = false; Input.adsHeld = false; Touch.reset();
    SFX.stopGuns();
    Input.unlock();
    $('#pause').classList.add('show');
    $('#sensVal').textContent = Input.sens.toFixed(2);
    $('#sens').value = Input.sens;
  },
  resume() {
    if (this.state !== 'paused') return;
    $('#pause').classList.remove('show');
    this.state = 'playing';
    SFX.resume();
    this.enterFullscreen();
    if (!this.testMode) Input.lock();
    this.last = performance.now();
  },

  // ===== الإطلاق =====
  // رصاصة اللاعب (بوحدات ضرر اللعبة الأولى): ترجع { point, hitBot }
  shootRay(o, d, dmg) {
    const bh = Bots.raycast(o, d, 400);
    const wh = worldRaycast(o, d, bh ? (bh.assisted ? 400 : bh.t) : 400);
    // الخصم يُصاب إن لم يكن بينه وبين اللاعب حاجز
    let botOK = false;
    if (bh) {
      if (!bh.assisted) botOK = !wh;
      else { const to = bh.point.clone().sub(o), dist = to.length(); botOK = !worldRaycast(o, to.divideScalar(dist || 1), dist - 0.15); }
    }
    if (botOK) {
      const bot = bh.bot, killed = bot.hurt(dmg, d);
      FX.hitPuff(bh.point, d);
      FX.sparks(bh.point, 5, [1, 0.85, 0.6], 3);
      SFX.hitFlesh();
      HUD.hitMarker(killed ? 'kill' : 'head');
      if (killed) this.onKill(bot, false);
      return { point: bh.point, hitBot: true };
    }
    if (wh) {
      const p = o.clone().addScaledVector(d, wh.t);
      const n = new V3(wh.nx, wh.ny, wh.nz);
      FX.impact(p, n, wh.ground ? 'ground' : wh.col && wh.col.cyl ? 'metal' : 'wall');
      FX.decal(p, n);
      return { point: p, hitBot: false };
    }
    return { point: o.clone().addScaledVector(d, 150), hitBot: false };
  },
  // انفجار القنبلة: تُسقط الخصم المستهدف وكل خصم قريب من الانفجار
  explode(p, target) {
    const R = WEAPONS.he.radius;
    for (const b of Bots.list.slice()) {
      const c = _mv.set(b.pos.x, b.pos.y + 0.9, b.pos.z);
      if (b !== target && c.distanceTo(p) > R) continue;
      const dir = c.clone().sub(p); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
      if (b.hurt(99, dir)) this.onKill(b, true);
    }
    const cd = this.camera.position.distanceTo(p);
    Player.shake = Math.min(1, Player.shake + clamp(1.2 - cd / 18, 0, 1));
  },
  onKill(bot, byGrenade) {
    this.kills++;
    HUD.progress();
    SFX.correct();
    const nm = CHARACTERS[bot.ch.key].name;
    HUD.toast(byGrenade ? `أصابت القنبلة ${nm}!` : `أسقطت ${nm}! أحسنت`, 'ok');
    if (this.kills >= this.required && this.state === 'playing') {
      this.state = 'won-wait'; this.endT = 2.2;
      window.onbeforeunload = null;
    }
  },
  onDeath(reason) {
    if (this.state !== 'playing') return;
    this.endReason = reason || 'hp';
    this.state = 'dying'; this.endT = 1.8;
    window.onbeforeunload = null;
    SFX.lose();
  },
  finish(won) {
    this.state = won ? 'won' : 'lost';
    Input.unlock();
    if (won) SFX.win();
    const t = Math.round(this.elapsed);
    const mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
    const noAmmo = !won && this.endReason === 'ammo';
    const acc = Weapons.shotsFired ? Math.round(100 * Weapons.shotsHit / Weapons.shotsFired) : 0;
    $('#endTitle').textContent = won ? 'فزت! أحسنت 🎉' : (noAmmo ? 'نفدت الذخيرة… خسرت' : 'انتهى العداد… خسرت');
    $('#endSub').textContent = won ? `أسقطت ${this.required} من الخصوم` : (noAmmo ? 'لكل سلاح أربعة أمشاط فقط، فصوّب على الخصم ولا تُكثر الإطلاق' : 'حاول مرة أخرى، وتحرّك جانبياً لتتفادى الرصاص');
    $('#end').classList.toggle('won', won); $('#end').classList.toggle('lost', !won);
    $('#endStats').innerHTML = [
      ['الخصوم الذين أسقطتهم', `${this.kills} / ${this.required}`],
      ['دقة التصويب', acc + '%'],
      ['العداد المتبقي', Math.max(0, Math.round(Player.health))],
      ['الوقت', `${mm}:${ss}`],
      ['المستوى', this.diff.name],
      ['الشخصية', CHARACTERS[this.charKey].name],
    ].map(([a, b]) => `<div class="st"><span>${a}</span><b>${b}</b></div>`).join('');
    $('#end').classList.add('show');
  },

  // ===== الحلقة =====
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.05);
    if (this.state === 'playing' && !this.testMode) {
      this.perfT = (this.perfT || 0) + dt; this.perfN = (this.perfN || 0) + 1;
      if (this.perfT > 3) {
        const fps = this.perfN / this.perfT;
        const pr = this.renderer.getPixelRatio();
        if (fps < 42 && pr > 0.76) this.renderer.setPixelRatio(Math.max(0.75, pr - 0.25));
        this.perfT = 0; this.perfN = 0;
      }
    }
    try {
      $('#rotate').classList.toggle('show', Touch.portrait);
      if (this.state === 'menu') {
        this.updateMenu(dt);
        this.render(this.menuCam, false);
      } else {
        const portrait = Touch.portrait;
        const canRun = (this.testMode || Input.locked || Input.fallback || this.state !== 'playing') && !portrait;
        this.unlockedT = canRun || portrait ? 0 : (this.unlockedT || 0) + dt;
        $('#clickToPlay').classList.toggle('show', this.unlockedT > 0.4);
        if ((this.state === 'playing' || this.state === 'dying' || this.state === 'won-wait') && canRun) { if (!this.testMode || this.autoRun) this.updateGame(dt); }
        else if (this.state === 'won' || this.state === 'lost') { Bots.update(dt); FX.update(dt); Projectiles.update(dt); }
        this.render(this.camera, true);
      }
    } catch (e) { console.error(e); }
    Input.endFrame();
  },
  updateGame(dt) {
    this.elapsed += this.state === 'playing' ? dt : 0;
    Player.update(dt, Weapons.speed);
    Player.applyCamera(this.camera, dt);
    const fov = this.baseFov * (1 - 0.45 * Weapons.adsT);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    Weapons.update(dt);
    Bots.update(dt);
    Projectiles.update(dt);
    FX.update(dt);
    HUD.update(dt);
    SFX.listener(this.camera);
    if (this.state === 'dying' || this.state === 'won-wait') {
      this.endT -= dt;
      if (this.endT <= 0) this.finish(this.state === 'won-wait');
    }
  },
  render(cam, withVM) {
    const r = this.renderer;
    if (WORLD.sky) WORLD.sky.material.uniforms.uTime.value = performance.now() / 1000;
    r.clear();
    r.render(this.scene, cam);
    if (withVM && Weapons.vmScene) {
      r.clearDepth();
      r.render(Weapons.vmScene, Weapons.vmCam);
    }
  },

  // ===== ربط عناصر الواجهة =====
  bindUI() {
    const click = (sel, fn) => $$(sel).forEach((e) => e.addEventListener('click', (ev) => { SFX.init(); SFX.resume(); fn(ev, e); }));
    click('.diffbtn', (ev, e) => { this.diffKey = e.dataset.diff; store.set('a_diff', this.diffKey); SFX.ui(); this.refreshMenu(); });
    click('.lobtn', (ev, e) => { this.loadout[e.dataset.slot] = e.dataset.w; store.set('a_loadout', this.loadout); SFX.ui(); this.refreshMenu(); if (this.preview && e.dataset.slot === 'primary') this.preview.setWeapon(this.loadout.primary); });
    click('#reqMinus', () => { store.set('a_req', Math.max(1, this.requiredFor() - 1)); SFX.ui(); this.refreshMenu(); });
    click('#reqPlus', () => { store.set('a_req', Math.min(30, this.requiredFor() + 1)); SFX.ui(); this.refreshMenu(); });
    click('.tabbtn', (ev, e) => { this.menuTab = e.dataset.tab; SFX.ui(); this.refreshMenu(); });
    click('#startBtn', () => this.start());
    click('#sndBtn', () => { SFX.setEnabled(!SFX.enabled); this.refreshMenu(); SFX.ui(); });
    click('#qualBtn', () => { this.quality = { high: 'low', low: 'medium', medium: 'high' }[this.quality] || 'high'; store.set('quality2', this.quality); this.applyQuality(); this.refreshMenu(); });
    click('#fsBtn', () => { this.fullscreenOpt = !this.fullscreenOpt; store.set('fs', this.fullscreenOpt); this.refreshMenu(); });
    click('#helpBtn', () => $('#help').classList.add('show'));
    click('.closeov', (ev, e) => e.closest('.overlay').classList.remove('show'));
    click('#resumeBtn', () => this.resume());
    click('#restartBtn', () => this.start());
    click('#menuBtn', () => this.toMenu());
    click('#againBtn', () => this.start());
    click('#endMenuBtn', () => this.toMenu());
    click('#pSndBtn', (ev, e) => { SFX.setEnabled(!SFX.enabled); e.textContent = SFX.enabled ? '🔊 الصوت' : '🔇 الصوت'; });
    $('#sens').addEventListener('input', (e) => { Input.sens = parseFloat(e.target.value); store.set('sens', Input.sens); $('#sensVal').textContent = Input.sens.toFixed(2); });
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && Game.state === 'menu') $$('.overlay.show').forEach((o) => o.classList.remove('show'));
    });
  },
};

window.addEventListener('DOMContentLoaded', () => {
  Game.init().catch((e) => {
    console.error(e);
    const l = $('#loading');
    if (l) l.innerHTML = '<div class="lerr">حدث خطأ أثناء التحميل: ' + escapeHtml(e.message || e) + '</div>';
  });
});
