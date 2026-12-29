// ===================== واجهة اللعب =====================
const HUD = {
  arrows: new Map(), vign: 0, hintT: 0, hitT: 0, toastT: 0,
  init() {
    this.root = $('#hud');
    this.hpNum = $('#hpNum'); this.hpBar = $('#hpBar'); this.hpBox = $('#health');
    this.ammoNum = $('#ammoNum'); this.wName = $('#wName');
    this.slots = [$('#slot1'), $('#slot2'), $('#slot3')];
    this.prog = $('#progress'); this.feed = $('#feed');
    this.cross = $('#cross'); this.hitm = $('#hitmarker'); this.aim = $('#aimtip');
    this.toastEl = $('#toast'); this.hintEl = $('#hint'); this.vignEl = $('#vignette');
    this.dmgWrap = $('#dmgind'); this.arrowWrap = $('#arrows');
    this.mHp = $('#mHealth'); this.mHpNum = $('#mHpNum'); this.mHpBar = $('#mHpBar b');
    this.mSlots = [$('#mSlot0'), $('#mSlot1')];
    const q = $('#qcards'); if (q) q.style.display = 'none';
  },
  show(on) { this.root.style.display = on ? 'block' : 'none'; document.body.classList.toggle('ingame', on); },
  reset() {
    this.dmgWrap.innerHTML = ''; this.feed.innerHTML = '';
    this.arrowWrap.innerHTML = ''; this.arrows.clear();
    this.vign = 0; this.vignEl.style.opacity = 0;
    this.toastEl.className = ''; this.toastEl.textContent = '';
    this.hintEl.style.opacity = 0; this.aim.style.opacity = 0;
    this.health(); this.weapon(); this.progress();
  },
  health() {
    const h = Math.max(0, Math.round(Player.health));
    this.hpNum.textContent = h;
    this.hpBar.style.width = h + '%';
    this.hpBox.classList.toggle('low', h <= 30);
    this.hpBox.classList.toggle('mid', h > 30 && h <= 60);
    if (this.mHp) {
      this.mHpNum.textContent = h; this.mHpBar.style.width = h + '%';
      this.mHp.classList.toggle('low', h <= 30); this.mHp.classList.toggle('mid', h > 30 && h <= 60);
    }
  },
  weapon() {
    const k = Weapons.cur;
    if (!k) return;
    const w = WEAPONS[k];
    this.wName.textContent = w.name;
    this.slots.forEach((s, i) => {
      s.classList.toggle('on', Weapons.order[i] === k);
      s.classList.toggle('off', i === 2 && !Weapons.hasGrenade);
    });
    if (this.mSlots[0]) this.mSlots.forEach((s, i) => s.classList.toggle('on', Weapons.order[i] === k));
    if (Touch.enabled) Touch.onWeapon(k);
    this.ammo();
  },
  ammo() {
    const k = Weapons.cur;
    if (!k) return;
    const res = $('#ammoRes');
    if (k === 'he') { this.ammoNum.textContent = Weapons.hasGrenade ? '1' : '0'; this.ammoNum.classList.remove('low'); if (res) res.textContent = ''; return; }
    const a = Weapons.ammo[k], m = WEAPONS[k].mag;
    this.ammoNum.textContent = a;
    if (res) res.textContent = '/ ' + (Weapons.reserve[k] || 0);
    if (this.mSlots[0]) this.mSlots.forEach((s, i) => { const wk = Weapons.order[i]; s.querySelector('.am').innerHTML = Weapons.ammo[wk] + '<small>/' + (Weapons.reserve[wk] || 0) + '</small>'; s.classList.toggle('low', wk === k && a <= Math.max(2, Math.floor(m * 0.2))); });
    this.ammoNum.classList.toggle('low', a <= Math.max(2, Math.floor(m * 0.2)));
  },
  progress() {
    const n = Game.required, c = Game.kills;
    let html = '<div class="plabel">الخصوم الذين أسقطتهم</div><div class="dots">';
    for (let i = 0; i < n; i++) html += `<i class="${i < c ? 'on' : ''}"></i>`;
    html += '</div>';
    this.prog.innerHTML = html;
  },
  addFeed(text, cls) {
    const e = el('div', 'fd ' + (cls || ''), escapeHtml(text));
    this.feed.appendChild(e);
    while (this.feed.children.length > 4) this.feed.firstChild.remove();
    setTimeout(() => { e.style.transition = 'opacity .5s'; e.style.opacity = 0; setTimeout(() => e.remove(), 520); }, 3600);
  },
  toast(text, type) {
    this.toastEl.className = '';
    void this.toastEl.offsetWidth;
    this.toastEl.textContent = text;
    this.toastEl.className = 'show ' + (type || '');
    this.toastT = 2.4;
  },
  hint(text, dur) {
    if (!text) { this.hintEl.style.opacity = 0; this.hintT = 0; return; }
    this.hintEl.textContent = text; this.hintEl.style.opacity = 1; this.hintT = dur || 2;
  },
  hitMarker(kind) {
    this.hitm.className = 'show' + (kind === 'head' ? ' board' : kind === 'kill' ? ' kill' : '');
    this.hitT = kind === 'kill' ? 0.3 : 0.14;
  },
  damage(amount, from) {
    this.health();
    this.vign = Math.min(0.85, this.vign + 0.25 + amount * 0.02);
    if (from) {
      const cam = Game.camera;
      _q1.copy(cam.quaternion).invert();
      const d = from.clone().sub(cam.position).applyQuaternion(_q1);
      const ang = Math.atan2(d.x, -d.z);
      const e = el('div', 'dmg');
      e.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`;
      this.dmgWrap.appendChild(e);
      setTimeout(() => e.remove(), 1200);
    }
  },
  update(dt) {
    // مؤشر التصويب الديناميكي (معادلة اللعبة الأولى)
    const w = WEAPONS[Weapons.cur];
    let spread = 0;
    if (w && Weapons.cur !== 'he') {
      spread = w.spreadBase + Weapons.fireSpread + w.spreadMove * clamp((Player.speedH - 0.9) / Math.max(0.5, w.speed - 0.9), 0, 1) + (Player.onGround ? 0 : w.spreadAir);
      if (Player.crouching) spread *= 0.72;
    }
    const px = Math.tan(spread * DEG) / Math.tan((CFG.fovY / 2) * DEG) * (window.innerHeight / 2);
    this.cross.style.setProperty('--gap', clamp(4 + px, 4, 70).toFixed(1) + 'px');
    this.cross.style.opacity = Weapons.cur === 'he' || Weapons.state === 'reload' ? 0.35 : 1;
    this.cross.classList.toggle('ads', Weapons.adsT > 0.55);
    // علامة الإصابة
    if (this.hitT > 0) { this.hitT -= dt; if (this.hitT <= 0) this.hitm.className = ''; }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) this.toastEl.classList.remove('show'); }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) this.hintEl.style.opacity = 0; }
    this.vign = Math.max(0, this.vign - dt * 0.9);
    const lowHp = Player.health <= 30 && Player.alive ? 0.25 + Math.sin(performance.now() / 260) * 0.08 : 0;
    this.vignEl.style.opacity = Math.max(this.vign, lowHp).toFixed(3);
    // النص تحت المؤشر: اسم الخصم الذي يصيبه الإطلاق الآن
    const info = Game.state === 'playing' && Weapons.cur !== 'he' ? Bots.aimInfo() : null;
    this.cross.classList.toggle('on', !!info);
    if (info) {
      this.aim.textContent = info.text;
      this.aim.style.setProperty('--c', info.color);
      this.aim.style.opacity = 1;
      this.aim.classList.toggle('ads', Weapons.adsT > 0.5);
    } else this.aim.style.opacity = 0;
    // أسهم الخصوم خارج الشاشة
    const cam = Game.camera;
    const W = window.innerWidth, H = window.innerHeight;
    const live = new Set();
    for (const b of Bots.list) {
      live.add(b);
      let a = this.arrows.get(b);
      const v = _hv.set(b.pos.x, b.pos.y + 1.1, b.pos.z).project(cam);
      let x = v.x, y = v.y;
      const behind = v.z > 1;
      if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > 0.96 || Math.abs(y) > 0.92;
      if (!off) { if (a) a.style.opacity = 0; continue; }
      if (!a) { a = el('div', 'parrow', '<b></b>'); a.style.setProperty('--c', '#ff5a4d'); this.arrowWrap.appendChild(a); this.arrows.set(b, a); }
      if (behind && Math.abs(x) < 0.01 && Math.abs(y) < 0.01) x = 1;
      const ang = Math.atan2(y, x);
      const m = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.82, 1e-3);
      const sx = (x / m) * 0.5 + 0.5, sy = 0.5 - (y / m) * 0.5;
      a.style.opacity = 1;
      a.style.left = (sx * W).toFixed(0) + 'px'; a.style.top = (sy * H).toFixed(0) + 'px';
      a.style.setProperty('--r', (-ang) + 'rad');
    }
    for (const [b, a] of this.arrows) if (!live.has(b)) { a.remove(); this.arrows.delete(b); }
  },
};
const _hv = new THREE.Vector3();
