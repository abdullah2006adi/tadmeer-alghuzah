// ===================== الإعدادات العامة =====================
// الحركة والتصويب والإصابة: قيم اللعبة الأولى كما هي. المأخوذ من نسخة الساحة: شكل الأسلحة والشخصيات والساحة والشاشة الرئيسية.
const CFG = {
  fovY: 74,              // زاوية الرؤية العمودية للمشهد
  vmFov: 60,             // زاوية رؤية السلاح (مجسمات الأسلحة الجديدة مضبوطة عليها)
  gravity: 20,
  jumpVel: 7.1,
  stepHeight: 0.5,
  playerRadius: 0.32,
  standHull: 1.78,
  crouchHull: 1.22,
  standEye: 1.62,
  crouchEye: 1.02,
  crouchSpeedMul: 0.36,
  maxHealth: 100,
  aimAssist: 2.2,        // هامش الإصابة حول الخصم بالدرجات: يجعل الخصم هدفاً واسعاً كلوحات اللعبة الأولى
};

// المستويات: إطلاق الخصوم كإطلاق طائرات اللعبة الأولى (رصاص مرئي يمكن تفاديه، وضرر خفيف)
const DIFFS = {
  easy: {
    key: 'easy', name: 'سهل', bots: 2, hp: 2,
    fireInterval: [3.0, 3.9], burst: 2, burstGap: 0.16, bulletSpeed: 24, bulletDmg: 3,
    spread: 1.7, lead: 0.0, spawnDelay: 2.6, move: 0.75, relocate: [9, 13], dist: [13, 22],
  },
  medium: {
    key: 'medium', name: 'متوسط', bots: 3, hp: 3,
    fireInterval: [3.0, 4.0], burst: 2, burstGap: 0.13, bulletSpeed: 30, bulletDmg: 4,
    spread: 1.15, lead: 0.45, spawnDelay: 2.0, move: 1.0, relocate: [7, 11], dist: [13, 24],
  },
  hard: {
    key: 'hard', name: 'صعب', bots: 4, hp: 3,
    fireInterval: [2.9, 3.7], burst: 3, burstGap: 0.11, bulletSpeed: 36, bulletDmg: 4,
    spread: 0.95, lead: 0.75, spawnDelay: 1.6, move: 1.25, relocate: [5.5, 9], dist: [14, 26],
  },
};

// الأسلحة: أرقام اللعبة الأولى كما هي (model = المجسم الجديد المستعمل للشكل فقط)
const WEAPONS = {
  ak: {
    kind: 'rifle', name: 'كلاشنكوف', model: 'ak', auto: true, interval: 0.1, mag: 30, mags: 4, reload: 1.7, draw: 0.62,
    dmg: 1, spreadBase: 0.22, spreadMove: 2.8, spreadAir: 5.5, spreadFire: 0.42, maxFireSpread: 3.4,
    kick: 0.95, kickYaw: 0.5, kickMax: 8, speed: 4.55, sound: 'ak',
  },
  m4: {
    kind: 'rifle', name: 'رشاش M4', model: 'm4', auto: true, interval: 0.1, mag: 30, mags: 4, reload: 1.8, draw: 0.62,
    dmg: 1, spreadBase: 0.18, spreadMove: 2.4, spreadAir: 5.5, spreadFire: 0.36, maxFireSpread: 3.0,
    kick: 0.8, kickYaw: 0.38, kickMax: 7, speed: 4.7, sound: 'm4',
  },
  deagle: {
    kind: 'pistol', name: 'المسدس الأبيض', model: 'deagle', auto: true, interval: 0.15, mag: 10, mags: 4, reload: 1.45, draw: 0.5,
    dmg: 2, spreadBase: 0.28, spreadMove: 2.6, spreadAir: 5, spreadFire: 1.4, maxFireSpread: 3.0,
    kick: 2.6, kickYaw: 0.7, kickMax: 7, speed: 5.0, sound: 'deagle',
  },
  elites: {
    kind: 'dual', name: 'المسدسان', model: 'kimber', auto: true, interval: 0.12, mag: 10, mags: 4, reload: 3.5, draw: 0.55,
    dmg: 1, spreadBase: 0.32, spreadMove: 2.2, spreadAir: 4.5, spreadFire: 0.5, maxFireSpread: 2.6,
    kick: 0.95, kickYaw: 0.45, kickMax: 6, speed: 5.0, sound: 'elites',
  },
  he: {
    kind: 'grenade', name: 'القنبلة', model: 'grenade', auto: false, interval: 1, mag: 1, reload: 0, draw: 0.45,
    speed: 5.2, radius: 4.5,
  },
};

// الخرائط: الساحة المستوية للتجربة، وخريطة اللعبة الأولى محفوظة كما هي
const MAPS = {
  arena: { key: 'arena', name: 'الساحة المستوية', sub: 'ساحة التجربة الحالية' },
  town: { key: 'town', name: 'الحي القديم', sub: 'خريطة اللعبة الأولى' },
};

const CHARACTERS = {
  gutrah:   { name: 'صاحب الغترة' },
  robe:     { name: 'صاحب الثوب' },
  desert:   { name: 'جندي الصحراء' },
  plaid:    { name: 'المقاتل الجوّال' },
  muscle:   { name: 'المقاتل القوي' },
  redcap:   { name: 'صاحب القبعة الحمراء' },
  terror:   { name: 'الملثّم' },
  business: { name: 'رجل الأعمال' },
  asian:    { name: 'الرجل الآسيوي' },
  doctor:   { name: 'الطبيب' },
  forest:   { name: 'جندي الغابة' },
  police:   { name: 'الشرطي' },
  swat:     { name: 'القوات الخاصة' },
};
const CHAR_KEYS = Object.keys(CHARACTERS);

// مستويات الخصوم
