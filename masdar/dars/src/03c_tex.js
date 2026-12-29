// ===================== صور صغيرة تُرسم عند التحميل: أثر الاحتراق، خيط الدخان، ثقب الرصاصة =====================
const TEX = {};
let MAX_ANISO = 1;
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function makeTextures() {
  const T = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAX_ANISO; return t; }, S = 512;
  { // سواد انفجار: قلب محروق وأشعة رماد متفاوتة
    const c = cnv(S, S), x = c.getContext('2d'); x.translate(S / 2, S / 2);
    let g = x.createRadialGradient(0, 0, 10, 0, 0, S * 0.36); g.addColorStop(0, 'rgba(10,8,7,.96)'); g.addColorStop(0.45, 'rgba(16,13,11,.86)'); g.addColorStop(0.75, 'rgba(26,21,17,.45)'); g.addColorStop(1, 'rgba(30,24,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, S * 0.36, 0, 7); x.fill();
    for (let i = 0; i < 150; i++) { const a = rand(0, 6.283), L = S * rand(0.22, 0.49), w = rand(0.01, 0.055); g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); g.addColorStop(0, 'rgba(14,11,9,.5)'); g.addColorStop(0.6, `rgba(18,14,12,${rand(0.12, 0.4)})`); g.addColorStop(1, 'rgba(20,16,13,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); x.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); x.fill(); }
    for (let i = 0; i < 260; i++) { const a = rand(0, 6.283), r = S * 0.48 * Math.sqrt(Math.random()), k = rand(1, 5); x.fillStyle = `rgba(12,10,8,${rand(0.1, 0.55) * (1 - r / (S * 0.5))})`; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, k, 0, 7); x.fill(); }
    TEX.burn = T(c);
  }
  { const c = cnv(128, 128), x = c.getContext('2d'); for (let i = 0; i < 40; i++) { const a = rand(0, 6.28), r = rand(0, 34), k = rand(8, 24), g = x.createRadialGradient(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 0, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, k); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } TEX.wisp = T(c); }
  { const c = cnv(128, 128), x = c.getContext('2d'); x.translate(64, 64); let g = x.createRadialGradient(0, 0, 0, 0, 0, 58); g.addColorStop(0, 'rgba(6,5,4,1)'); g.addColorStop(0.2, 'rgba(16,13,10,.98)'); g.addColorStop(0.34, 'rgba(120,108,90,.7)'); g.addColorStop(0.62, 'rgba(140,126,104,.28)'); g.addColorStop(1, 'rgba(140,126,104,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = rand(40, 60); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); x.strokeStyle = 'rgba(20,16,12,.6)'; for (let i = 0; i < 7; i++) { const a = rand(0, 6.28); x.lineWidth = rand(0.8, 2); x.beginPath(); x.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); x.lineTo(Math.cos(a + 0.2) * 28, Math.sin(a + 0.2) * 28); x.lineTo(Math.cos(a) * rand(34, 54), Math.sin(a) * rand(34, 54)); x.stroke(); } TEX.hole = T(c); }
}
