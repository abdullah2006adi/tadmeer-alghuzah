// ===================== لعبة الدرس: أسئلة على طائرات، والإجابة بالإطلاق على اللوحة الصحيحة =====================
const inLesson = window.parent !== window;
const post = (m) => { if (inLesson) window.parent.postMessage(Object.assign({ qannas: 1 }, m), '*'); };
const Game = {
  state: 'loading', testMode: /[?&]test/.test(location.search), level: (() => { const q = /[?&]lvl=(\w+)/.exec(location.search), k = q ? q[1] : store.get('lvl', 'easy'); return LEVELS[k] ? k : 'easy'; })(), slowK: 1, slowT: 0, rounds: [], k: -1, first: 0, res: [], elapsed: 0, required: 0, endT: 0,
  quality: (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 'medium' : 'high',
  get diff() { return LEVELS[this.level]; },
  inPlay() { return this.state === 'playing'; },
  // تجهيز الأسئلة: ثلاثة خيارات على الأكثر (الصحيح وخياران)، مخلوطة في كل مرة
  setQuestions(cfg) {
    const mix = cfg.all ? (a) => a : shuffle; // أسئلة صاحب اللعبة تأتي كلها بترتيبها
    this.rounds = mix((cfg.rounds || []).filter((r) => r && Array.isArray(r.opts) && r.opts.length > 1 && r.opts[r.a] !== undefined)).slice(0, cfg.all ? 500 : 5).map((r) => {
      const opt = (o) => (typeof o === 'string' ? { t: o } : { t: o.t || '', e: o.e || '' });
      const wrong = shuffle(r.opts.filter((_, i) => i !== r.a)).slice(0, 2), all = shuffle([r.opts[r.a], ...wrong]);
      return { q: optText({ t: r.q }).replace(/«\s*»\s*/g, ''), pic: r.pic || '', opts: all.map(opt), a: all.indexOf(r.opts[r.a]) };
    });
    this.required = this.rounds.length;
  },
  nextQuestion() {
    if (this.k + 1 >= this.rounds.length) return null;
    const q = this.rounds[++this.k];
    // ذخيرة جديدة كاملة وقنبلة مع كل سؤال، فلا يخسر الطالب بسبب نفادها
    Weapons.refill();
    HUD.ammo(); HUD.progress();
    post({ t: 'ask', q: q.q, opts: q.opts.map(optText) });
    return q;
  },
  // القنبلة المساعدة تحسب السؤال صحيحاً في كل حال، والرصاص من المرة الأولى فقط
  onCorrect(p, nade) {
    const clean = !!nade || p.tried.length === 1; if (clean && this.res[p.k] !== true) this.first++; this.res[p.k] = clean;
    HUD.progress(); SFX.correct(); post({ t: 'ok' });
    HUD.toast(clean ? pick(['إجابة صحيحة! أحسنت', 'ممتاز! إصابة موفّقة', 'رائع! أحسنت']) : 'صحيح! انتبه من المرة الأولى', 'ok');
    Planes.spawnT = 4.2; // إسقاط الطائرة لا يزيد نقاط الحياة
    if (p.k === this.k) { if (this.state === 'ending') this.endT = Math.max(this.endT, 4.6); else this.checkEnd(5.2); }
  },
  onWrong(p) {
    this.res[this.k] = false; HUD.progress(); SFX.wrong(); post({ t: 'bad' });
    if (p.tried.length < p.n - 1) HUD.toast('ليست هي، حاول مرة أخرى', 'bad');
    Player.damage(Math.min(this.diff.wrongPenalty, Player.health - 1), p.pos.clone());
  },
  onLost(p) {
    this.res[this.k] = false; HUD.progress();
    HUD.toast('الجواب الصحيح: ' + optLabel(p.q.opts[p.correct]), 'info'); this.checkEnd(4);
  },
  // إبطاء الزمن لحظةً عند الانفجارات الكبيرة ليرى اللاعب المشهد
  slow(k, dur) { this.slowK = k; this.slowT = dur; },
  grenadeBoom(p, hit) {
    if (p.y < 1.4) { FX.shot('boomA', p.clone().setY(0), 6, { ground: true, tail: 0.7 }); FX.shot('dust', p.clone().setY(0), 8, { ground: true, op: 0.85, speed: 0.6, tint: [2.6, 2.1, 1.5] }); FX.burst(p.clone().setY(0.4), 70, 22, 0.3); FX.burn(p, 4.6); FX.flashLight(p.clone().setY(1.4), 420, 0.7, 0xff9a45); FX.blastFeel(p.clone().setY(1), 0.95); for (let i = 0; i < 16; i++) { const a = rand(0, 6.28), v = rand(4, 11); FX.puffs.spawn({ x: p.x, y: 0.3, z: p.z, vx: Math.cos(a) * v, vy: rand(0.3, 4), vz: Math.sin(a) * v, s0: 0.8, s1: rand(2.6, 4.6), life: rand(1.2, 2.4), c: [0.36, 0.29, 0.2], a: 0.62, drag: 2.5 }); } for (let i = 0; i < 14; i++) FX.bit(p, new V3(rand(-8, 8), rand(5, 13), rand(-8, 8)), rand(0.06, 0.2), rand(1.2, 2.2), i < 4 ? 0.7 : 0); }
    else FX.airburst(p, 1.0);
    SFX.nadeBoom(p); Planes.blast(p, hit);
  },
  checkEnd(t) { if (this.k + 1 >= this.rounds.length && this.state === 'playing') { this.state = 'ending'; this.endT = t; } },
  // انتهى العداد: يضيع السؤال الحالي، ثم يعود العداد كاملاً ويكمل الطالب
  onDeath() {
    if (this.state !== 'playing') return;
    this.state = 'down'; this.endT = 1.7; SFX.lose();
  },
  revive() {
    Player.alive = true; Player.health = 100; Player.deathT = 0; HUD.health(); Projectiles.clear(); this.state = 'playing';
    HUD.toast('عدت إلى اللعب، تحرّك لتتفادى الرصاص', 'info');
    const p = Planes.current(); if (p) Planes.lose(p); else if (!Planes.list.some((q) => !q.answered)) this.checkEnd(3.5); // أسقطتها قنبلة رُميت قبل السقوط
  },
  finish() {
    this.state = 'done'; Input.unlock(); this.guard(false); this.exitFullscreen();
    const n = this.rounds.length, f = n ? this.first / n : 0;
    if (inLesson) { post({ t: 'done', frac: f, ok: this.first, n }); return; }
    $('#endTitle').textContent = f >= 0.5 ? 'أحسنت! 🎉' : 'حاول مرة أخرى';
    $('#endSub').textContent = `أصبت من المرة الأولى ${this.first} من ${n}`;
    $('#end').classList.add('show');
  },

  async init() {
    const canvas = document.createElement('canvas'); $('#game').appendChild(canvas);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
    catch (e) { throw new Error('هذا الجهاز لا يستطيع تشغيل الألعاب ثلاثية الأبعاد. اختر لعبة أخرى.'); }
    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    /*__TONE__*/
    Post.init(renderer, this.quality); renderer.toneMapping = Post.on ? THREE.NoToneMapping : THREE.CustomToneMapping; renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
    MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    this.applyQuality();
    const bar = $('#loadBar i');
    Assets.init();
    const core = Assets.loadCore((p) => { bar.style.width = Math.round(p * 85) + '%'; }); core.catch(() => {});
    try { await Promise.all([900, 800, 700].map((w) => document.fonts.load(`${w} 40px Cairo`, 'سؤال'))); } catch (e) { /* */ }
    makeTextures();
    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(CFG.fovY, 1, 0.05, 900);
    await core; await World.init(scene, renderer); FX.init(scene); FX.puffs.mat.uniforms.map.value = TEXTURE_FX.puff; Projectiles.init(scene);
    Weapons.init(renderer); Planes.init(scene);
    renderer.shadowMap.needsUpdate = true;
    HUD.init(); Input.init(canvas); Touch.init(); this.bindUI();
    window.addEventListener('resize', () => this.resize()); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onGpuLost(); });
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) { if (this.state === 'playing') this.lockKeys(true); } else { this.lockKeys(false); this.pause(); } });
    Player.reset(); Weapons.setup(); this.resize(); Player.applyCamera(this.camera, 0.016);
    // تجهيز المجسمات في بطاقة الرسوم قبل البدء فلا تتقطع الصورة عند ظهور أول طائرة
    this.setQuestions(DEMO); const warm = Planes.spawn(this.rounds[0]); warm.pos.set(0, 9, -14); warm.group.position.copy(warm.pos); this.warm(); await this.prebuild(); this.render(); FX.clear(); Planes.reset(); HUD.reset(); this.rounds = [];
    bar.style.width = '100%';
    this.state = 'wait';
    this.last = performance.now(); requestAnimationFrame((t) => this.loop(t));
    if (this.testMode) window.__game = {
      Game, Player, Weapons, Planes, Projectiles, Input, HUD, FX, WORLD, THREE, V3, Touch, SFX, World, Post, Hands, LEVELS, worldRaycast,
      simulate(sec, dt = 1 / 60) { const n = Math.round(sec / dt); for (let i = 0; i < n; i++) { Game.updateGame(dt); Input.endFrame(); } },
      aimAt(p) { const d = p.clone().sub(Game.camera.position).normalize(); Player.yaw = Math.atan2(-d.x, -d.z); Player.pitch = Math.asin(d.y); Player.recoilP = Player.recoilY = Player.punchP = Player.punchY = 0; Player.applyCamera(Game.camera, 0.016); Game.camera.updateMatrixWorld(); },
    };
    window.addEventListener('message', (e) => {
      const m = e.data; if (!m || !m.qannas || e.source !== window.parent) return;
      if (m.t === 'init') { this.setQuestions(m); if (m.mute) SFX.setEnabled(false); this.ready(); }
      else if (m.t === 'pause') this.pause();
      else if (m.t === 'resume' && this.state === 'paused' && Touch.enabled) this.resume();
    });
    if (inLesson) post({ t: 'ready' }); else { this.setQuestions(Questions.source()); this.ready(); }
  },
  // بطاقة الرسوم تجهّز كل الخامات معاً في الخلفية، فيقصر الانتظار عند أول فتح
  async prebuild() {
    const r = this.renderer; if (!r.compileAsync) return;
    try { if (Post.on) { Post.size(); r.setRenderTarget(Post.rt); } const a = [r.compileAsync(this.scene, this.camera), r.compileAsync(Weapons.vmScene, Weapons.vmCam)]; r.setRenderTarget(null); await Promise.race([Promise.all(a), new Promise((f) => setTimeout(f, 30000))]); } catch (e) { r.setRenderTarget(null); }
  },
  // رسم كل مؤثر مرة واحدة خلف شاشة التحميل حتى لا تتقطع الصورة عند أول انفجار
  warm() { const p = new V3(0, 3, -12); for (const k in FLIP) FX.shot(k, p, 3); for (const s of FX.shots) if (s.live) s.step(0.4); FX.puffs.spawn({ x: 0, y: 3, z: -12, h: 1 }); FX.burst(p, 4, 3); FX.planeFlash(p, 1); FX.burn(p, 2); FX.tracer(new V3(0, 3, -10), new V3(0, 3, -20)); FX.update(0.016); const m = Planes.burnMaterial(), q = new THREE.Mesh(Planes.partGeo.tail, m); q.position.copy(p); this.scene.add(q); this.warmQ = q; Weapons.flash.visible = true; requestAnimationFrame(() => { this.scene.remove(q); }); },
  ready() { $('#loadBar').style.display = 'none'; $('#loadSub').style.display = 'none'; $('#startBtn').style.display = ''; $('#editBtn').style.display = inLesson ? 'none' : ''; $('#howto').style.display = ''; $('#lvls').style.display = ''; $('#maps').style.display = ''; const px = Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1); if (this.quality === 'high' && px >= 1500 && (navigator.deviceMemory || 8) >= 8 && Date.now() - store.get('lite', 0) > 864e5 && !/#gpu/.test(location.hash) && !this.big) { this.big = true; Assets.loadBig(); } },
  applyQuality() {
    const q = this.quality, dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(q === 'high' ? Math.min(dpr, 1.5) : Math.min(dpr, 1.35));
    this.renderer.shadowMap.needsUpdate = true;
  },
  // جهاز بطيء: نخفف خطوةً خطوةً ما لا يغيّر اللعب (الظلال المتحركة، ثم نعومة الحواف، ثم الدقة، ثم التوهّج)
  degrade() {
    const r = this.renderer, pr = r.getPixelRatio(), k = this.low = (this.low || 0) + 1, sun = World.sun;
    if (k === 1 && sun.castShadow) { sun.castShadow = false; r.shadowMap.autoUpdate = false; return; }
    if (k <= 2 && Post.samples > 0) { Post.samples = 0; if (Post.rt) { Post.rt.dispose(); Post.mips.forEach((m) => m.dispose()); Post.rt = null; } return; }
    if (pr > 0.72) { r.setPixelRatio(Math.max(0.7, pr - 0.2)); return; }
    if (Post.levels > 2) { Post.levels = 2; if (Post.rt) { Post.rt.dispose(); Post.mips.forEach((m) => m.dispose()); Post.rt = null; } }
  },
  resize() {
    const w = window.innerWidth || 1, h = window.innerHeight || 1;
    this.renderer.setSize(w, h);
    for (const c of [this.camera, Weapons.vmCam]) { c.aspect = w / h; c.updateProjectionMatrix(); }
    this.baseFov = w / h < 1.3 ? CFG.fovY + 10 : CFG.fovY; this.camera.fov = this.baseFov * (1 - 0.45 * (Weapons.adsT || 0)); this.camera.updateProjectionMatrix();
  },
  // ===== حماية الصفحة من الإغلاق =====
  // الانخفاض بزر Ctrl مع المشي بزر W هو نفسه اختصار المتصفح لإغلاق الصفحة، فكانت تُغلق في وسط اللعب.
  // في ملء الشاشة تُحجز لوحة المفاتيح للعبة فلا يعمل أي اختصار، وحيث لا يمكن الحجز (داخل الدرس مثلاً) يسأل المتصفح قبل الإغلاق
  guard(on) { window.onbeforeunload = on && !Touch.enabled ? (e) => { e.preventDefault(); e.returnValue = ''; return ''; } : null; },
  lockKeys(on) { try { const k = navigator.keyboard; if (k && k.lock) { if (on) k.lock().catch(() => {}); else k.unlock(); } } catch (e) { /* */ } },
  enterFullscreen() {
    if (inLesson || Touch.enabled || this.testMode) return; const de = document.documentElement, on = () => { if (this.state === 'playing') this.lockKeys(true); };
    try { if (document.fullscreenElement) { on(); return; } const p = de.requestFullscreen && de.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(on).catch(() => {}); } catch (e) { /* */ }
  },
  exitFullscreen() { this.lockKeys(false); try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* */ } },
  // توقفت بطاقة الرسوم (ذاكرة ممتلئة أو تعريف أُعيد تشغيله): نعيد فتح اللعبة وحدنا بالصور الأخفّ بدل شاشة سوداء
  onGpuLost() {
    if (this.lost) return; this.lost = true; const n = +(/#gpu(\d)/.exec(location.hash) || [0, 0])[1]; store.set('lite', Date.now()); this.guard(false); Input.unlock();
    if (n < 2) { location.hash = 'gpu' + (n + 1); setTimeout(() => location.reload(), 400); return; } this.state = 'done'; post({ t: 'fail' }); $('#loading').classList.remove('hide'); $('#loading').innerHTML = '<div class="lerr">توقفت بطاقة الرسوم في هذا الجهاز. أغلق البرامج الأخرى ثم افتح اللعبة من جديد.</div>';
  },
  start() {
    SFX.init(); SFX.resume(); SFX.startAmbience(); SFX.duckInit(); this.slowT = 0;
    $('#loading').classList.add('hide'); $('#end').classList.remove('show'); $('#pause').classList.remove('show');
    this.k = -1; this.first = 0; this.res = []; this.elapsed = 0;
    Planes.reset(); Projectiles.clear(); FX.clear(); Touch.reset(); Player.reset(); Player.pitch = 0.3; Weapons.setup();
    HUD.reset(); HUD.show(true); this.state = 'playing'; this.last = performance.now();
    this.updateGame(0.016); this.updateGame(0.016); // وضعية السلاح قبل أول صورة
    window.focus(); if (!this.testMode) Input.lock(); this.guard(true); this.enterFullscreen();
    post({ t: 'start' });
  },
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; Input.down.clear(); Input.fireHeld = Input.adsHeld = false; Touch.reset(); SFX.stopGuns(); Input.unlock(); this.lockKeys(false);
    this.soundLabel(); $('#pause').classList.add('show'); $('#sensVal').textContent = Input.sens.toFixed(2); $('#sens').value = Input.sens;
  },
  resume() {
    if (this.state !== 'paused') return;
    $('#pause').classList.remove('show'); this.state = 'playing'; SFX.resume(); window.focus(); if (!this.testMode) Input.lock(); this.enterFullscreen(); this.last = performance.now();
  },
  soundLabel() { $('#pSndBtn').textContent = SFX.enabled ? '🔊 الصوت: يعمل' : '🔇 الصوت: مغلق'; },
  // من قائمة الإيقاف إلى شاشة البداية: اختيار الخريطة والمستوى
  home() {
    if (this.state !== 'paused' && this.state !== 'done') return;
    this.state = 'wait'; this.guard(false); this.exitFullscreen(); SFX.stopGuns(); Planes.reset(); Projectiles.clear(); FX.clear(); Weapons.setup(); HUD.reset(); HUD.show(false);
    $('#pause').classList.remove('show'); $('#end').classList.remove('show'); $('#loading').classList.remove('hide');
  },
  shootRay(o, d, dmg) {
    const ph = Planes.raycast(o, d, 400), wh = worldRaycast(o, d, ph ? ph.t : 400);
    if (wh) {
      const p = o.clone().addScaledVector(d, wh.t), n = new V3(wh.nx, wh.ny, wh.nz);
      FX.impact(p, n, wh.ground ? 'ground' : wh.col && wh.col.cyl ? 'metal' : 'wall'); FX.decal(p, n);
      return { point: p, hitBot: false };
    }
    if (ph) { Planes.onBullet(ph, dmg); return { point: ph.point, hitBot: ph.part === 'board' }; }
    return { point: o.clone().addScaledVector(d, 150), hitBot: false };
  },
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    let dt = (now - this.last) / 1000; const raw = clamp(dt, 0, 0.5); this.last = now; dt = Math.min(dt > 0 ? dt : 0.016, 0.05);
    // تخفيف الدقة تلقائياً على الأجهزة الضعيفة
    if (this.state === 'playing' && !this.testMode) {
      this.perfT = (this.perfT || 0) + dt; this.perfN = (this.perfN || 0) + 1;
      if (this.perfT > 3) { const fps = this.perfN / this.perfT, pr = this.renderer.getPixelRatio(); if (fps < 40) this.degrade(); this.perfT = this.perfN = 0; }
    }
    try {
      $('#rotate').classList.toggle('show', Touch.portrait);
      const canRun = (this.testMode || Input.locked || Input.fallback || this.state !== 'playing') && !Touch.portrait;
      this.unlockedT = canRun || Touch.portrait ? 0 : (this.unlockedT || 0) + raw;
      $('#clickToPlay').classList.toggle('show', this.unlockedT > 0.4);
      if (['playing', 'down', 'ending'].includes(this.state) && canRun && (!this.testMode || this.autoRun)) this.updateGame(dt);
      else if (this.state === 'done') { Planes.update(dt); FX.update(dt); } // بعد انتهاء اللعبة يكمل آخر حطام اختفاءه ويسكت صوت ناره
      if (this.state !== 'paused' && this.state !== 'wait' || !this.drawn) { this.render(); this.drawn = true; }
    } catch (e) { console.error(e); }
    Input.endFrame();
  },
  updateGame(dt) {
    if (this.state === 'playing') this.elapsed += dt;
    const real = dt; if (this.slowT > 0) { this.slowT -= dt; dt *= this.slowK; }
    Player.update(dt, Weapons.speed); Player.applyCamera(this.camera, dt);
    const fov = this.baseFov * (1 - 0.45 * Weapons.adsT);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.camera.updateMatrixWorld();
    Weapons.update(dt); Planes.update(dt, real); Projectiles.update(dt); FX.update(dt); HUD.update(real); Post.update(real); World.update(dt); SFX.listener(this.camera);
    if (this.state === 'down') { this.endT -= dt; if (this.endT <= 0) this.revive(); }
    else if (this.state === 'ending') { this.endT -= dt; if (this.endT <= 0) this.finish(); }
  },
  render() {
    const r = this.renderer;
    Post.render(() => { r.render(this.scene, this.camera); if (Weapons.vmScene) { r.clearDepth(); r.render(Weapons.vmScene, Weapons.vmCam); } });
  },
  bindUI() {
    const click = (sel, fn) => $$(sel).forEach((e) => e.addEventListener('click', (ev) => { SFX.init(); SFX.resume(); fn(ev, e); }));
    click('#startBtn', () => this.start()); click('#againBtn', () => { this.setQuestions(Questions.source()); this.start(); }); Editor.init();
    click('#resumeBtn', () => this.resume()); click('#homeBtn', () => this.home()); click('#restartBtn', () => this.start());
    const mark = () => $$('.lv').forEach((e) => e.classList.toggle('on', e.dataset.l === this.level)); mark();
    click('.lv', (ev, e) => { this.level = e.dataset.l; store.set('lvl', this.level); mark(); SFX.uiSelect(); });
    $$('.mp').forEach((e) => e.classList.toggle('on', e.dataset.m === World.key)); click('.mp', (ev, e) => { SFX.uiSelect(); pickMap(e.dataset.m); });
    click('#pSndBtn', (ev, e) => { SFX.setEnabled(!SFX.enabled); this.soundLabel(); });
    $('#sens').addEventListener('input', (e) => { Input.sens = parseFloat(e.target.value); store.set('sens', Input.sens); $('#sensVal').textContent = Input.sens.toFixed(2); });
  },
};
window.addEventListener('DOMContentLoaded', () => {
  Game.init().catch((e) => { console.error(e); post({ t: 'fail' }); $('#loading').innerHTML = '<div class="lerr">' + escapeHtml(e.message || e) + '</div>'; });
});
