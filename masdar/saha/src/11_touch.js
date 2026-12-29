// ===================== التحكم باللمس بنمط ببجي موبايل =====================
const Touch = {
  enabled: false, moveX: 0, moveY: 0, stance: 0, ads: false, sprint: false, sprintLock: false,
  joyId: null, lookId: null, fireId: null, fireLId: null,
  jcx: 0, jcy: 0, R: 60, lx: 0, ly: 0, fx: 0, fy: 0, armed: false, prevWeapon: null,
  init() {
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) this.enable();
    window.addEventListener('touchstart', () => { if (!this.enabled) this.enable(); }, { passive: true });
    const r = $('#touch');
    r.addEventListener('touchstart', (e) => this.onStart(e), { passive: false });
    r.addEventListener('touchmove', (e) => this.onMove(e), { passive: false });
    r.addEventListener('touchend', (e) => this.onEnd(e), { passive: false });
    r.addEventListener('touchcancel', (e) => this.onEnd(e), { passive: false });
    window.addEventListener('resize', () => this.layout());
    this.layout();
  },
  enable() {
    this.enabled = true;
    document.body.classList.add('touch');
    Input.fallback = true;
    this.layout();
  },
  // توزيع الأزرار حسب حجم الشاشة (الجوال والآيباد)
  layout() {
    const W = window.innerWidth, H = window.innerHeight;
    const s = clamp(Math.min(W, H) / 390, 0.9, 1.5);
    this.s = s;
    const put = (id, cx, cy, d, h) => {
      const e = $('#' + id); if (!e) return;
      e.style.width = d + 'px'; e.style.height = (h || d) + 'px';
      e.style.left = (cx - d / 2) + 'px'; e.style.top = (cy - (h || d) / 2) + 'px';
    };
    // اليمين
    put('tFire', W - 128 * s, H - 158 * s, 94 * s);
    put('tScope', W - 46 * s, H - 246 * s, 58 * s);
    put('tJump', W - 42 * s, H - 152 * s, 56 * s);
    put('tCrouch', W - 112 * s, H - 46 * s, 54 * s);
    put('tProne', W - 42 * s, H - 46 * s, 54 * s);
    put('tReload', W - 182 * s, H - 46 * s, 50 * s);
    put('tNade', W - 250 * s, H - 46 * s, 50 * s);
    put('tCancel', W - 250 * s, H - 108 * s, 42 * s);
    // اليسار
    this.R = 60 * s;
    this.jx0 = 132 * s; this.jy0 = H - 122 * s;
    put('tJoy', this.jx0, this.jy0, this.R * 2);
    put('tSprint', this.jx0, this.jy0 - this.R - 52 * s, 46 * s);
    put('tFireL', 150 * s, H - 262 * s, 66 * s);
    put('tPause', 30 * s, 30 * s, 40 * s);
    // الأسفل: خانات الأسلحة والعداد
    const sl = $('#mSlots');
    if (sl) { sl.style.left = (W / 2) + 'px'; sl.style.bottom = (30 * s) + 'px'; sl.style.setProperty('--s', s); }
    const hp = $('#mHealth');
    if (hp) { hp.style.left = (W / 2) + 'px'; hp.style.bottom = (8 * s) + 'px'; hp.style.setProperty('--s', s); }
    if (this.joyId === null) this.resetJoy();
  },
  resetJoy() {
    this.jcx = this.jx0; this.jcy = this.jy0;
    const j = $('#tJoy');
    if (j) { j.style.left = (this.jx0 - this.R) + 'px'; j.style.top = (this.jy0 - this.R) + 'px'; }
    this.knob(0, 0);
  },
  knob(dx, dy) { const k = $('#tKnob'); if (k) k.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; },
  onStart(e) {
    e.preventDefault();
    if (Game.state !== 'playing') return;
    SFX.init(); SFX.resume();
    const W = window.innerWidth, H = window.innerHeight;
    for (const t of e.changedTouches) {
      const b = t.target && t.target.closest ? t.target.closest('.tb, .mslot') : null;
      if (b) { this.button(b, t); continue; }
      const x = t.clientX, y = t.clientY;
      if (x < W * 0.45 && y > H * 0.3 && this.joyId === null) {
        this.joyId = t.identifier;
        if (this.sprintLock) { this.sprintLock = false; $('#tSprint').classList.remove('on'); }
        const d = Math.hypot(x - this.jx0, y - this.jy0);
        if (d > this.R * 1.6) { // عصا عائمة إذا بدأ اللمس بعيداً عنها
          this.jcx = x; this.jcy = y;
          const j = $('#tJoy'); j.style.left = (x - this.R) + 'px'; j.style.top = (y - this.R) + 'px';
        } else { this.jcx = this.jx0; this.jcy = this.jy0; }
        $('#tJoy').classList.add('act');
        this.moveJoy(x, y);
      } else if (this.lookId === null) {
        this.lookId = t.identifier; this.lx = x; this.ly = y;
      }
    }
  },
  moveJoy(x, y) {
    const R = this.R;
    let dx = x - this.jcx, dy = y - this.jcy;
    const l = Math.hypot(dx, dy);
    // منطقة قفل الجري فوق العصا
    this.armed = dy < -R * 1.5 && Math.abs(dx) < R * 0.8;
    $('#tSprint').classList.toggle('arm', this.armed);
    $('#tSprint').classList.toggle('show', dy < -R * 0.7 || this.sprintLock);
    this.sprint = this.armed || (l > R * 1.15 && dy < -R * 0.9);
    if (l > R) { dx = (dx / l) * R; dy = (dy / l) * R; }
    this.moveX = dx / R; this.moveY = dy / R;
    if (Math.hypot(this.moveX, this.moveY) < 0.12) { this.moveX = 0; this.moveY = 0; }
    this.knob(dx, dy);
  },
  button(b, t) {
    const I = Input, id = b.id;
    if (id === 'tFire') {
      I.fireHeld = true; I.firePressed = true;
      this.fireId = t.identifier; this.fx = t.clientX; this.fy = t.clientY;
      b.classList.add('on');
    } else if (id === 'tFireL') {
      I.fireHeld = true; I.firePressed = true;
      this.fireLId = t.identifier; b.classList.add('on');
    } else if (id === 'tScope') { this.ads = !this.ads; }
    else if (id === 'tJump') I.pressed.add('Space');
    else if (id === 'tCrouch') this.setStance(this.stance === 1 ? 0 : 1);
    else if (id === 'tProne') this.setStance(this.stance === 2 ? 0 : 2);
    else if (id === 'tReload') I.pressed.add('KeyR');
    else if (id === 'tNade') {
      if (!Weapons.hasGrenade) HUD.hint('استعملت قنبلتك الوحيدة', 1.6);
      else if (Weapons.cur !== 'he') { this.prevWeapon = Weapons.cur; I.pressed.add('Digit4'); }
    } else if (id === 'tCancel') {
      if (Weapons.cur === 'he' && Weapons.state !== 'throw') I.pressed.add(this.prevWeapon === Weapons.order[1] ? 'Digit2' : 'Digit1');
    } else if (id === 'mSlot0') I.pressed.add('Digit1');
    else if (id === 'mSlot1') I.pressed.add('Digit2');
    else if (id === 'tPause') Game.pause();
  },
  setStance(st) {
    this.stance = st;
    const c = $('#tCrouch'), p = $('#tProne');
    if (c) c.classList.toggle('on', st === 1);
    if (p) p.classList.toggle('on', st === 2);
  },
  onWeapon(key) {
    $('#tCancel').classList.toggle('show', key === 'he');
    $('#tNade').classList.toggle('on', key === 'he');
    $('#tNade').classList.toggle('off', !Weapons.hasGrenade && key !== 'he');
  },
  onMove(e) {
    e.preventDefault();
    const k = 2.6;
    for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) this.moveJoy(t.clientX, t.clientY);
      else if (t.identifier === this.lookId) {
        Input.mx += (t.clientX - this.lx) * k; Input.my += (t.clientY - this.ly) * k;
        this.lx = t.clientX; this.ly = t.clientY;
      } else if (t.identifier === this.fireId) {
        // السحب على زر الإطلاق الأيمن يحرك التصويب كما في ببجي
        Input.mx += (t.clientX - this.fx) * k; Input.my += (t.clientY - this.fy) * k;
        this.fx = t.clientX; this.fy = t.clientY;
      }
    }
  },
  onEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === this.joyId) {
        this.joyId = null;
        $('#tJoy').classList.remove('act');
        if (this.armed) {
          this.sprintLock = true; this.sprint = true; this.moveX = 0; this.moveY = -1;
          $('#tSprint').classList.add('on'); $('#tSprint').classList.remove('arm');
          this.resetJoy(); this.knob(0, -this.R);
        } else {
          this.moveX = 0; this.moveY = 0; this.sprint = false;
          $('#tSprint').classList.remove('show', 'arm');
          this.resetJoy();
        }
        this.armed = false;
      } else if (t.identifier === this.lookId) this.lookId = null;
      else if (t.identifier === this.fireId) { this.fireId = null; $('#tFire').classList.remove('on'); if (this.fireLId === null) Input.fireHeld = false; }
      else if (t.identifier === this.fireLId) { this.fireLId = null; $('#tFireL').classList.remove('on'); if (this.fireId === null) Input.fireHeld = false; }
    }
  },
  reset() {
    this.joyId = this.lookId = this.fireId = this.fireLId = null;
    this.moveX = this.moveY = 0; this.sprint = false; this.sprintLock = false; this.armed = false;
    this.ads = false;
    if (Input) Input.fireHeld = false;
    $$('#touch .tb').forEach((b) => b.classList.remove('on', 'arm', 'show'));
    this.setStance(0);
    const j = $('#tJoy'); if (j) j.classList.remove('act');
    if (this.jx0 != null) this.resetJoy();
  },
  get portrait() { return this.enabled && window.innerHeight > window.innerWidth; },
};
const FIRE_WORD = () => (Touch.enabled ? 'زر الإطلاق' : 'الزر الأيسر');
const RELOAD_WORD = () => (Touch.enabled ? 'زر التعبئة' : 'R');
