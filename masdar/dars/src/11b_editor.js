// ===================== تحرير الأسئلة: كل سؤال في سطر (السؤال، الجواب الصحيح، إجابتان خاطئتان) مع إدراج قائمة من إكسل =====================
// تُحفظ في متصفح هذا الجهاز. الأسئلة التي يكتبها صاحب اللعبة تأتي كلها بترتيبها، وإن خلت القائمة رجعت الأسئلة الأصلية
const Questions = {
  // السطر: [سؤال، صحيح، خطأ، خطأ]
  load() { const a = this.mem || store.get('questions', null); return Array.isArray(a) ? a.filter((r) => Array.isArray(r) && this.ok(r)) : []; },
  ok(r) { return !!(r[0] && r[1] && (r[2] || r[3])); },
  demo() { return DEMO.rounds.map((r) => [r.q, r.opts[r.a].t, ...r.opts.filter((_, i) => i !== r.a).map((o) => o.t)]); },
  source() { const a = this.load(); return a.length ? { all: true, rounds: a.map((r) => ({ q: r[0], opts: r.slice(1, 4).filter(Boolean).map((t) => ({ t })), a: 0 })) } : DEMO; },
  save(rows) { this.mem = rows; store.set('questions', rows); },
};
const clean = (v) => String(v == null ? '' : v).replace(/[\u200e\u200f\u202a-\u202e\ufeff]/g, '').replace(/\s+/g, ' ').trim();

// ---------- قراءة ملفات إكسل دون مكتبات: الملف أرشيف مضغوط داخله جداول ----------
const Sheet = {
  async read(file) {
    const buf = await file.arrayBuffer(), u = new Uint8Array(buf);
    if (u[0] === 0x50 && u[1] === 0x4b) return this.xlsx(buf);
    if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('هذا ملف إكسل بصيغة قديمة أو محمي بكلمة مرور. افتحه في إكسل، واختر «حفظ باسم»، ثم النوع «مصنف Excel» (xlsx)، وأدرجه من جديد.');
    let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1256').decode(buf); }
    if (u[0] === 0xff && u[1] === 0xfe) t = new TextDecoder('utf-16le').decode(buf);
    if (/\u0000/.test(t)) throw new Error('لم أتعرف على نوع هذا الملف. اختر ملف إكسل ينتهي اسمه بـ xlsx.');
    return this.text(t);
  },
  text(t) { t = t.replace(/^\ufeff/, ''); const l = t.split('\n')[0], n = (c) => l.split(c).length; return this.split(t, ['\t', ';', ','].sort((a, b) => n(b) - n(a))[0]); },
  split(t, sep) {
    const rows = [[]]; let c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"' && c === '') q = true;
      else if (ch === sep) { rows[rows.length - 1].push(c); c = ''; }
      else if (ch === '\n') { rows[rows.length - 1].push(c); c = ''; rows.push([]); }
      else if (ch !== '\r') c += ch;
    }
    rows[rows.length - 1].push(c); return rows;
  },
  async xlsx(buf) {
    const v = new DataView(buf), dec = new TextDecoder(), files = {}; let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('الملف تالف أو غير مكتمل.');
    for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n; i++) {
      const nl = v.getUint16(p + 28, true); files[dec.decode(new Uint8Array(buf, p + 46, nl)).replace(/\\/g, '/')] = { m: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) };
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    const get = async (name) => {
      const f = files[name]; if (!f) return null; const s = f.at + 30 + v.getUint16(f.at + 26, true) + v.getUint16(f.at + 28, true), raw = new Uint8Array(buf, s, f.size);
      if (f.m !== 0 && typeof DecompressionStream === 'undefined') throw new Error('متصفحك قديم ولا يقرأ ملفات إكسل. انسخ الخلايا من إكسل والصقها في أول خانة.');
      const t = f.m === 0 ? dec.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); return new DOMParser().parseFromString(t, 'application/xml');
    };
    const all = (n, t) => (n ? [...n.getElementsByTagNameNS('*', t)] : []), txt = (n) => all(n, 't').filter((x) => x.parentNode.localName !== 'rPh').map((x) => x.textContent).join('');
    const wb = await get('xl/workbook.xml'), rel = await get('xl/_rels/workbook.xml.rels'), shared = all(await get('xl/sharedStrings.xml'), 'si').map(txt); if (!wb) throw new Error('هذا ليس ملف إكسل.');
    for (const s of all(wb, 'sheet')) {
      if (/idden/.test(s.getAttribute('state') || '')) continue;
      const id = [...s.attributes].find((a) => a.localName === 'id' && a.name !== 'id'), r = all(rel, 'Relationship').find((x) => id && x.getAttribute('Id') === id.value); if (!r) continue;
      const T = r.getAttribute('Target'), rows = []; for (const c of all(await get(T[0] === '/' ? T.slice(1) : 'xl/' + T), 'c')) {
        const ref = /^([A-Z]+)(\d+)$/.exec(c.getAttribute('r') || ''); if (!ref) continue; const t = c.getAttribute('t'), val = all(c, 'v')[0], x = val ? val.textContent : '';
        let col = 0; for (const ch of ref[1]) col = col * 26 + ch.charCodeAt(0) - 64; const y = ref[2] - 1; if (col > 60) continue;
        (rows[y] = rows[y] || [])[col - 1] = t === 's' ? shared[+x] || '' : t === 'inlineStr' ? txt(c) : t === 'e' ? '' : t === 'b' ? (x === '1' ? 'صح' : 'خطأ') : !t || t === 'n' ? (x === '' ? '' : String(+(+x).toPrecision(12))) : x;
      }
      if (rows.some((r) => r && r.some((c) => clean(c)))) return rows;
    }
    return [];
  },
  // أعمدة الملف: تُعرف من عناوينها إن وُجدت، وإلا فالترتيب: السؤال ثم الصحيح ثم الخاطئة
  toQuestions(rows) {
    rows = Array.from(rows, (r) => Array.from(r || [], clean)).filter((r) => r.some(Boolean)); if (!rows.length) return [];
    const bare = (s) => (s || '').replace(/[\u064b-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا'), h = rows[0].map(bare), W = (s) => /غير|خاط|خطا|خطء|wrong|incorrect/i.test(s), short = (s) => s && s.length < 32 && !/[؟?:]/.test(s);
    const q = h.findIndex((s) => short(s) && /^(نص )?(ال)?(سؤال|اسئله|اسئلة)|question/i.test(s)), a = h.findIndex((s, i) => i !== q && short(s) && !W(s) && /صحيح|correct|answer|^(ال)?(جواب|اجابة|اجابه)$/i.test(s));
    let map; if (q >= 0 && a >= 0) { map = [q, a, ...h.map((s, i) => i).filter((i) => i !== q && i !== a && short(h[i]) && (W(h[i]) || /جواب|اجاب|خيار|بديل|option|answer/i.test(h[i])))]; if (map.length < 3) map = [q, a, ...h.map((s, i) => i).filter((i) => i > a && i !== q)]; rows = rows.slice(1); }
    else { const c0 = rows.every((r, i) => /^\d*$/.test(r[0] || '') || (i === 0 && short(r[0]) && r[0].length < 8)) && rows.some((r) => r[3]) ? 1 : rows.every((r) => !r[0]) ? 1 : 0; map = [0, 1, 2, 3].map((i) => i + c0); if (/^\D{1,7}$/.test(rows[0][0] || '') && c0 && !/[؟?:]/.test(rows[0][1] || '') && /سؤال|اسئل/.test(bare(rows[0][1]))) rows = rows.slice(1); }
    return rows.map((r) => { const w = map.slice(2).map((i) => r[i]).filter(Boolean); return [r[map[0]] || '', r[map[1]] || '', w[0] || '', w[1] || '']; }).filter((r) => r.some(Boolean));
  },
};

const Editor = {
  COLS: ['السؤال', 'الجواب الصحيح', 'إجابة غير صحيحة', 'إجابة غير صحيحة'],
  init() {
    this.el = $('#qedit'); this.list = $('#qeRows'); this.msgEl = $('#qeMsg'); const on = (s, f) => $(s).addEventListener('click', f);
    on('#editBtn', () => this.open()); on('#qeAdd', () => { const r = this.add(); this.changed(); r.scrollIntoView({ block: 'nearest' }); r.querySelector('input').focus(); });
    on('#qeSave', () => this.save()); on('#qeBack', () => this.back()); on('#qeClear', () => this.clear()); on('#qeXls', () => $('#qeFile').click());
    $('#qeFile').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) await this.importFile(f); });
    this.list.addEventListener('input', (e) => { e.target.parentNode.querySelectorAll('.bad').forEach((x) => x.classList.remove('bad')); this.changed(); });
    this.list.addEventListener('click', (e) => { const b = e.target.closest('.qdel'); if (!b) return; b.parentNode.remove(); if (!this.list.children.length) this.add(); this.number(); this.changed(); });
    this.list.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const I = [...this.list.querySelectorAll('input')], i = I.indexOf(e.target); if (I[i + 1]) I[i + 1].focus(); else $('#qeAdd').click(); });
    // لصق خلايا منسوخة من إكسل: تتوزع على الخانات ابتداءً من الخانة التي لُصقت فيها
    this.list.addEventListener('paste', (e) => {
      const t = (e.clipboardData && e.clipboardData.getData('text/plain')) || ''; if (!/[\t\n]/.test(t.trim())) return; e.preventDefault();
      const g = Sheet.split(t.replace(/\r?\n$/, ''), '\t'), row = e.target.closest('.qrow'), c0 = [...row.querySelectorAll('input')].indexOf(e.target), full = c0 === 0 && g.some((r) => r.length > 2), d = full ? Sheet.toQuestions(g) : g.map((r) => r.map(clean)); let r = row;
      for (const line of d) { if (!r) r = this.add(); const I = r.querySelectorAll('input'); line.forEach((v, i) => { if (I[c0 + i]) { I[c0 + i].value = v; I[c0 + i].classList.remove('bad'); } }); r = r.nextElementSibling; } this.changed(); this.msg('أُلصقت الخلايا. راجعها ثم اضغط «حفظ».', 'ok');
    });
    this.el.addEventListener('dragover', (e) => e.preventDefault()); this.el.addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) this.importFile(f); });
  },
  count(n) { return n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? `${n} أسئلة` : `${n} سؤالاً`; },
  msg(t, k = '') { this.msgEl.textContent = t; this.msgEl.className = k; },
  changed() { this.dirty = true; this.sure = this.sureClear = false; $('#qeClear').textContent = 'مسح الكل'; this.msg(''); },
  number() { [...this.list.children].forEach((r, i) => { r.firstChild.textContent = i + 1; }); },
  add(v = []) {
    const r = document.createElement('div'); r.className = 'qrow'; const n = document.createElement('b'); n.textContent = this.list.children.length + 1; r.append(n);
    this.COLS.forEach((c, i) => { const x = document.createElement('input'); x.type = 'text'; x.dir = 'auto'; x.maxLength = i ? 60 : 200; x.placeholder = c; x.setAttribute('aria-label', c); x.autocomplete = 'off'; x.value = v[i] || ''; if (i) x.className = i === 1 ? 'good' : 'wrong'; r.append(x); });
    const d = document.createElement('button'); d.className = 'qdel'; d.textContent = '✕'; d.title = 'حذف السؤال'; d.setAttribute('aria-label', 'حذف السؤال'); r.append(d); this.list.append(r); return r;
  },
  rows() { return [...this.list.children].map((r) => ({ r, I: [...r.querySelectorAll('input')] })).map((x) => ({ ...x, v: x.I.map((i) => clean(i.value)) })); },
  fill(a) { this.list.textContent = ''; for (const r of a) this.add(r); if (!a.length) this.add(); },
  open() { const a = Questions.load(); this.isDemo = !a.length; this.fill(a.length ? a : Questions.demo()); this.changed(); this.dirty = false; this.el.classList.add('show'); this.list.scrollTop = 0; },
  close() { this.el.classList.remove('show'); if (document.activeElement) document.activeElement.blur(); },
  back() { if (this.dirty && !this.sure) { this.sure = true; this.msg('لم تحفظ التعديل. اضغط «حفظ»، أو اضغط «رجوع» مرة ثانية للخروج دون حفظ.', 'bad'); return; } this.close(); },
  clear() { if (!this.sureClear) { this.sureClear = true; $('#qeClear').textContent = 'تأكيد المسح؟'; return; } this.fill([]); this.isDemo = false; this.changed(); this.msg('مُسحت القائمة. إن حفظتها فارغة رجعت الأسئلة الأصلية.'); },
  save() {
    let bad = null; const keep = [];
    for (const { r, I, v } of this.rows()) {
      I.forEach((i) => i.classList.remove('bad')); if (!v.some(Boolean)) continue; const e = []; if (!v[0]) e.push(0); if (!v[1]) e.push(1); if (!v[2] && !v[3]) e.push(2, 3); let why = 'أكمل الخانات الحمراء';
      if (!e.length) for (const [x, y] of [[1, 2], [1, 3], [2, 3]]) if (v[x] && v[x] === v[y]) { e.push(x, y); why = 'إجابتان متطابقتان'; }
      if (e.length) { e.forEach((i) => I[i].classList.add('bad')); bad = bad || { r, i: I[e[0]], why }; } else keep.push(v);
    }
    if (bad) { bad.r.scrollIntoView({ block: 'center' }); bad.i.focus(); this.msg(`${bad.why} في السؤال ${bad.r.firstChild.textContent}، ثم اضغط «حفظ».`, 'bad'); return; }
    Questions.save(keep); Game.setQuestions(Questions.source()); this.dirty = false; this.close();
  },
  async importFile(f) {
    try {
      const all = Sheet.toQuestions(await Sheet.read(f)); if (!all.length) throw new Error('لم أجد أسئلة في الملف. رتّب الأعمدة هكذا: السؤال، ثم الجواب الصحيح، ثم الإجابات غير الصحيحة.');
      // القائمة الأصلية التي لم تُعدَّل تُستبدل، وما كتبه صاحب اللعبة يبقى ويُضاف بعده
      const mine = this.isDemo && !this.dirty ? [] : this.rows().map((x) => x.v).filter((v) => v.some(Boolean)); this.fill([...mine, ...all]); this.isDemo = false; this.changed(); this.list.children[mine.length].scrollIntoView({ block: 'nearest' });
      const miss = all.filter((r) => !Questions.ok(r)).length; this.msg(`أُدرج من الملف: ${this.count(all.length)}.` + (miss ? ` ينقص بعضها شيء (${miss})، فأكمل الخانات الفارغة ثم اضغط «حفظ».` : ' راجع القائمة ثم اضغط «حفظ».'), miss ? 'bad' : 'ok');
    } catch (e) { this.msg(/[\u0600-\u06ff]/.test(e.message) ? e.message : 'تعذّرت قراءة الملف. تأكد أنه ملف إكسل ينتهي اسمه بـ xlsx.', 'bad'); }
  },
};
