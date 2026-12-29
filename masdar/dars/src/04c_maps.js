// ===================== الخريطتان: يختار اللاعب واحدة من شاشة البداية فتُحمّل وحدها =====================
const GMAPS = { town: Town, base: Airbase };
const World = (() => { const q = /[?&]map=(\w+)/.exec(location.search), k = q && GMAPS[q[1]] ? q[1] : store.get('map', 'town'), key = GMAPS[k] ? k : 'town'; GMAPS[key].key = key; document.documentElement.dataset.map = key; return GMAPS[key]; })();
function pickMap(k) {
  if (!GMAPS[k] || k === World.key) return; store.set('map', k); const u = new URL(location.href); u.searchParams.set('map', k); u.searchParams.set('lvl', Game.level); location.replace(u.href);
}
