// ===================== إعدادات لعبة الدرس: طائرات تحمل ثلاث لوحات =====================
// المستويات الثلاثة: يختارها اللاعب من شاشة البداية. الطائرات ترمي في كل المستويات، ويزيد عدد الرصاص وسرعته ودقته مع المستوى
const LEVELS = {
  easy: { name: 'سهل', fireInterval: [2.6, 3.5], burst: 5, burstGap: 0.11, bulletSpeed: 34, bulletDmg: 2, spread: 1.9, lead: 0, walk: 5, rocketEvery: null, rocketDmg: 0, wrongPenalty: 6, boardHP: 2, hoverDist: [15, 17.5], hoverAlt: [8, 9.5], planeMove: 0.65, relocate: [11, 15], firstFire: 0.7 },
  medium: { name: 'متوسط', fireInterval: [1.9, 2.7], burst: 8, burstGap: 0.085, bulletSpeed: 42, bulletDmg: 4, spread: 1.6, lead: 0.35, walk: 6, rocketEvery: [10, 14], rocketDmg: 12, wrongPenalty: 10, boardHP: 3, hoverDist: [15.5, 18.5], hoverAlt: [8, 10.5], planeMove: 0.9, relocate: [8, 11], firstFire: 0.5 },
  hard: { name: 'صعب', fireInterval: [1.2, 1.9], burst: 12, burstGap: 0.068, bulletSpeed: 54, bulletDmg: 6, spread: 1.15, lead: 0.7, walk: 7, rocketEvery: [6, 9], rocketDmg: 18, wrongPenalty: 15, boardHP: 5, hoverDist: [16.5, 20], hoverAlt: [8.5, 12], planeMove: 1.25, relocate: [5, 8], firstFire: 0.3 },
};
// ترتيب الألوان الثابت في ألعاب الدروس من اليمين: أحمر ثم أزرق ثم أخضر
const OPT_COLORS = ['#ef4444', '#2563eb', '#16a34a'];
const DEMO = { lvl: 2, rounds: [
  { q: 'كم عدد أركان الإسلام؟', opts: [{ t: 'خمسة' }, { t: 'ستة' }, { t: 'أربعة' }], a: 0 },
  { q: 'الركن الثاني من أركان الإسلام:', opts: [{ t: 'الصلاة' }, { t: 'الزكاة' }, { t: 'الحج' }], a: 0 },
  { q: 'الصوم الواجب يكون في شهر:', opts: [{ t: 'رمضان' }, { t: 'شعبان' }, { t: 'رجب' }], a: 0 },
  { q: 'يجب الحج على المستطيع في العمر:', opts: [{ t: 'مرة واحدة' }, { t: 'كل عام' }, { t: 'مرتين' }], a: 0 },
  { q: 'كم عدد الصلوات المفروضة في اليوم والليلة؟', opts: [{ t: 'خمس' }, { t: 'ثلاث' }, { t: 'ست' }], a: 0 },
] };
