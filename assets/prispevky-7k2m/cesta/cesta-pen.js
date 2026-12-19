/* cesta-pen.js · "Ceruzkou": the pencil look of the Cesta zákazníka board (Štúdio obsahu, Tabule).
 *
 * window.CPEN = {
 *   part(key, p, o)  → { els, h }      one page part in a box exactly 600 units wide from (0,0); key = any WPARTS key,
 *                                       p = field values, o = { layout, dark, bg }
 *   mail(m, info)    → { els, h, w }   e-mail card (600 wide) for WMAIL field values; info = { n, kedy, ukazka, namet }
 *   bubbles(list)    → { els, w, h }   "Odkiaľ prídu" channel bubbles under each other
 *   note(lines)      → { els, w, h }   pencil note card
 *   svg(els, o)      → Promise<{ svg, w, h }>  convert + exportToSvg + Virgil inlined (an SVG in <img> cannot load fonts)
 *   font()           → Promise<data URL of Virgil.woff2>;  ready() → Promise (Virgil loaded in the page; optional)
 *   keys, layouts(key), v
 * }
 *
 * Every element is an ExcalidrawElementSkeleton for ExcalidrawLib.convertToExcalidrawElements (text, rectangle, ellipse,
 * line, arrow), ids unique per call, seeds stable per part and layout (the sketch does not jitter when a text changes).
 * The look lives in the element properties only: roughness 1.7, strokeWidth 1.5, hachure / cross-hatch fills, Virgil
 * (fontFamily 1), ink #3f2e24, gold hachure buttons, beige hachure for dark parts, videos and notes. Glyphs that Virgil
 * does not have (→ ✓ ▶) are drawn as lines; emoji are left out. Text is measured with Virgil's own advance widths (a table,
 * the font has no kerning), so a part drawn before the font loads is measured right too. Text wraps inside its column; body texts stop after 3 lines with "…", headings take one line when a smaller size allows it.
 * No page globals are needed except ExcalidrawLib (only for svg()). WPARTS, when present, fills missing fields.
 */
(function (root) {
  'use strict';
  const VER = '1.1';
  const W = 600, LH = 1.25, X0 = 48, MW = W - 2 * X0, TOP = 40, BOT = 40;
  const INK = '#3f2e24', BR = '#8a7058', MUTE = '#8a7968', TX2 = '#5a4a3d', SQC = '#cdbca4', DIV = '#cbb9a4',
    GOLD = '#c9992f', GOLDS = '#8a6a1f', BEIGE = '#dfd0b6', CHIP = '#c9b48f', IVORY = '#fffcf7', SANDF = '#f0e4d1', WHITE = '#ffffff';
  const RG = 1.7, SW = 1.5;
  const TICK = '', PLAY = '';
  const AW = 1.45, TW = 1.0, PW = 0.8;   // widths (em) of the drawn glyphs: arrow, tick, play

  // ---------- text: clean, measure, wrap ----------
  const EMO = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}‍️⃣]/gu;
  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/\r\n?/g, '\n')
      .replace(/\*\*/g, '').replace(/\[\[|\]\]/g, '')
      .replace(/[⁠​‌­﻿]/g, '')
      .replace(/[✅✓✔☑]️?/g, TICK)
      .replace(/[▶►⏵]️?/g, PLAY)
      .replace(/[→↗➜➔⇒⟶]️?/g, '→')
      .replace(/≈/g, '~')
      .replace(/©/g, '').replace(/®/g, '').replace(/™/g, '')
      .replace(EMO, '')
      .replace(//g, '©').replace(//g, '®').replace(//g, '™')
      .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
  }
  const txt = v => (v == null ? '' : typeof v === 'string' ? v : typeof v === 'number' ? String(v)
    : typeof v === 'object' ? String(v.t != null ? v.t : v.label != null ? v.label : v.title != null ? v.title : '') : String(v));
  const on = v => v === true || v === 'true' || v === 1 || v === '1' || v === 'on';
  const arr = v => (Array.isArray(v) ? v : []);
  const btxt = b => clean(typeof b === 'string' ? b : b && (b.label != null ? b.label : b.t)).replace(/\s*→\s*$/, '').replace(/^→\s*/, '').trim();
  const vidOf = v => { if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = { title: v }; } } return v && typeof v === 'object' ? v : {}; };
  const hasPhoto = ph => (typeof ph === 'string' ? !!ph.trim() : !!(ph && (ph.src || ph.url)));
  const r2 = n => Math.round(n * 100) / 100;

  // Virgil advance widths at 100 px ×10, measured in Chrome with the board's own Virgil.woff2 (test/pen/pen-font-probe.mjs).
  // A line is the plain sum (Virgil has no kerning; checked on every default text, 9 to 44 px, within 0.02 %), so measuring
  // never waits for the font. Characters outside the table (emoji) go to the canvas, as Excalidraw measures them.
  const ADV = new Map();
  [[32, '500,296,328,797,803,939,719,266,415,338,516,625,257,411,274,500,688,271,712,681,640,618,640,538,765,609,242,258,605,617,485,466,805,656,727,644,780,674,574,789,551,545,634,613,599,766,644,726,661,705,678,608,804,714,517,746,598,516,797,491,500,500,544,826,437,667,508,502,569,547,486,501,494,219,328,487,263,633,467,554,493,546,430,543,565,568,523,609,562,469,572,573,168,496,841'],
   [160, '500,154,453,781,500,516,266,500,606,649,444,661,564,0,620,763,412,587,421,422,262,495,453,312,419,313,391,641,718,730,818,561,652,781,656,656,656,656,1107,808,529,477,645,645,571,645,539,539,987,781,726,706,726,726,726,446,726,624,604,603,603,516,428,628,604,561,667,667,667,667,1011,502,678,616,668,630,222,314,219,219,489,578,510,554,554,554,554,837,505,540,539,513,513,469,535,469,656,667,656,667,656,667,808,502,808,502,808,502,808,502,987,736,987,569,645,547,645,547,645,547,645,547,645,547,789,501,789,501,789,501,789,501,551,494,551,494,539,219,539,219,539,337,539,219,539,219,872,503,594,328,672,509,500,599,263,599,263,599,401,599,438,706,408,615,467,615,467,615,467,573,722,500,726,554,726,554,726,554,1238,999,660,430,660,430,660,430,608,543,608,543,608,543,608,543,914,531,914,686,914,531,603,513,603,513,603,513,603,513,603,513,603,513,819,609,516,519,516,893,572,893,572,893,572,333'],
   [8208, '411,411,333,688,911,1000,430,333,494,406,833,222,487,513,313,333,500,500,322,354,274,548,677,323'],
   [8240, '1316,1378,333,523,674,333,523,674,333,413,287']].forEach(([a, s]) => s.split(',').forEach((v, i) => ADV.set(String.fromCodePoint(a + i), +v)));
  [[8364, 726], [8482, 1028], [8722, 692]].forEach(([c, v]) => ADV.set(String.fromCodePoint(c), v));
  let C2 = null; const MC = new Map();
  function raw(s, fs) {
    if (!s) return 0;
    const k = fs + '\u0001' + s; let v = MC.get(k);
    if (v !== undefined) return v;
    let w = 0, miss = '';
    for (const ch of s) { const a = ADV.get(ch); if (a === undefined) miss += ch; else w += a; }
    v = w * fs / 1000;
    if (miss) {
      if (!C2) C2 = root.document.createElement('canvas').getContext('2d');
      C2.font = fs + 'px Virgil, Segoe UI Emoji'; v += C2.measureText(miss).width;
    }
    if (MC.size > 30000) MC.clear();
    MC.set(k, v); return v;
  }
  function mw(s, fs) {   // width of one line, drawn glyphs included
    let extra = 0;
    const t = String(s).replace(/ /g, ' ').replace(/[→]/g, c => { extra += c === '→' ? AW : c === TICK ? TW : PW; return ''; });
    return raw(t, fs) + extra * fs;
  }
  function wrap1(s, fs, w) {   // one paragraph → lines; NBSP keeps words together
    const out = []; let cur = '';
    s.split(' ').filter(Boolean).forEach(wd => {
      if (mw(wd, fs) > w) {   // a word longer than the column: break it by characters
        if (cur) { out.push(cur); cur = ''; }
        let piece = '';
        for (const ch of wd) { if (piece && mw(piece + ch, fs) > w) { out.push(piece); piece = ch; } else piece += ch; }
        cur = piece; return;
      }
      const t = cur ? cur + ' ' + wd : wd;
      if (!cur || mw(t, fs) <= w) cur = t; else { out.push(cur); cur = wd; }
    });
    if (cur) out.push(cur);
    return out;
  }
  function ell(l, fs, w) {
    let t = l.replace(/[\s,;:.!?…–-]+$/, '');
    while (t && mw(t + '…', fs) > w) t = t.slice(0, -1);
    return t.replace(/[\s,;:–-]+$/, '') + '…';
  }
  function glue(s) {   // Slovak typesetting: a number stays whole ("600 000 €"), a one-letter word stays with the next one
    let t = s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (?=[€%])/g, '$1\u00a0');
    for (let i = 0; i < 2; i++) t = t.replace(/(^|[ \u00a0])([aikosuvzAIKOSUVZ]) /g, '$1$2\u00a0');   // twice: "a v Žiline"
    return t;
  }
  function lines0(c, fs, w, max) {   // c is clean text; hard line breaks are kept
    const P = c.split('\n').map(x => glue(x.trim())).filter(Boolean);
    let L = [];
    for (const q of P) { L = L.concat(wrap1(q, fs, w)); if (max && L.length > max) break; }
    if (max && L.length > max) { L = L.slice(0, max); L[max - 1] = ell(L[max - 1], fs, w); }
    return L.map(l => l.replace(/ /g, ' '));
  }
  const lines = (s, fs, w, max) => lines0(clean(s), fs, w, max);
  const one = (s, fs, w) => lines(s, fs, w, 1)[0] || '';
  function fit(s, fs, w, maxL, min) {   // headings: one line if a smaller size allows it, else the fewest lines
    const c = clean(s); if (!c) return { L: [], fs };
    const hard = c.split('\n').filter(x => x.trim()).length;
    for (let n = Math.max(1, hard); n <= maxL; n++)
      for (let f = fs; f >= min; f--) { const r = lines0(c, f, w, 0); if (r.length <= n) return { L: r, fs: f }; }
    return { L: lines0(c, min, w, maxL), fs: min };
  }
  function shrink(t, fs, w, min) { let f = fs; while (f > min && mw(t, f) > w) f--; return f; }

  // ---------- the pencil kit: elements with the look built in ----------
  const SH = {
    line: { s: BR, bg: 'transparent', f: 'solid' },          // outlined card, part edge
    ink: { s: INK, bg: 'transparent', f: 'solid' },          // strong outline: phone, envelope, ghost button
    beige: { s: BR, bg: BEIGE, f: 'hachure' },               // bubbles, notes, P.S.
    beigeInk: { s: INK, bg: BEIGE, f: 'hachure' },           // video, dark parts and panels
    chip: { s: BR, bg: CHIP, f: 'hachure' },                 // small fills: thumbnails, chat bubbles
    gold: { s: GOLDS, bg: GOLD, f: 'hachure' },              // buttons, play dots, step numbers
    field: { s: BR, bg: IVORY, f: 'solid' },                 // input fields and cards that sit on a dark part
    xink: { s: INK, bg: INK, f: 'cross-hatch' },             // the play triangle
  };
  let UID = 0;
  const RUNID = Math.random().toString(36).slice(2, 6);
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function Kit(key) {
    const els = [], h0 = hash(String(key)), call = (++UID).toString(36);
    let n = 0, m = 0;
    const seed = () => ((h0 + Math.imul(++n, 2654435761)) >>> 0) % 2147483646 + 1;
    const id = () => 'cp' + RUNID + call + '-' + (++m).toString(36);
    const shape = (type, x, y, w, h, sh, o) => {
      o = o || {}; const S = typeof sh === 'string' ? SH[sh] || SH.line : sh || SH.line;
      return { type, id: id(), x: r2(x), y: r2(y), width: r2(Math.max(1, w)), height: r2(Math.max(1, h)), angle: 0,
        strokeColor: o.s || S.s, backgroundColor: o.bg || S.bg, fillStyle: o.f || S.f, strokeWidth: o.sw || SW,
        strokeStyle: o.ss || 'solid', roughness: o.rg == null ? RG : o.rg, opacity: 100, roundness: null, seed: seed(), locked: false };
    };
    const K = {
      els,
      mk: shape,
      r(x, y, w, h, sh, o) { const e = shape('rectangle', x, y, w, h, sh, o); els.push(e); return e; },
      e(x, y, w, h, sh, o) { const e = shape('ellipse', x, y, w, h, sh, o); els.push(e); return e; },
      dot(cx, cy, r, sh, o) { return K.e(cx - r, cy - r, 2 * r, 2 * r, sh, o); },
      l(pts, c, sw, o) {   // line through absolute points; o.bg + o.f fill a closed line, o.ss 'dashed'
        o = o || {}; if (!pts || pts.length < 2) return null;
        const x = pts[0][0], y = pts[0][1], P = pts.map(q => [r2(q[0] - x), r2(q[1] - y)]);
        const xs = P.map(q => q[0]), ys = P.map(q => q[1]);
        const e = { type: 'line', id: id(), x: r2(x), y: r2(y), width: r2(Math.max(...xs) - Math.min(...xs)), height: r2(Math.max(...ys) - Math.min(...ys)),
          angle: 0, points: P, strokeColor: c || INK, backgroundColor: o.bg || 'transparent', fillStyle: o.f || 'solid', strokeWidth: sw || SW,
          strokeStyle: o.ss || 'solid', roughness: o.rg == null ? RG : o.rg, opacity: 100, roundness: null, seed: seed(), locked: false };
        els.push(e); return e;
      },
      a(pts, c, sw) {   // arrow with a head at the end
        const x = pts[0][0], y = pts[0][1], P = pts.map(q => [r2(q[0] - x), r2(q[1] - y)]);
        const xs = P.map(q => q[0]), ys = P.map(q => q[1]);
        const e = { type: 'arrow', id: id(), x: r2(x), y: r2(y), width: r2(Math.max(...xs) - Math.min(...xs)), height: r2(Math.max(...ys) - Math.min(...ys)),
          angle: 0, points: P, strokeColor: c || INK, backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: sw || SW,
          strokeStyle: 'solid', roughness: 1.2, opacity: 100, roundness: null, seed: seed(), locked: false, startArrowhead: null, endArrowhead: 'arrow' };
        els.push(e); return e;
      },
      t0(s, x, y, fs, c) {   // plain text element, one line, left aligned
        els.push({ type: 'text', id: id(), x: r2(x), y: r2(y), text: s, fontSize: fs, fontFamily: 1, strokeColor: c || INK,
          backgroundColor: 'transparent', textAlign: 'left', verticalAlign: 'top', opacity: 100, roughness: 1, seed: seed(), locked: false });
      },
      t(s, x, y, fs, c) {   // one line; arrows, ticks and play signs are drawn
        s = String(s).replace(/ /g, ' ');
        if (!/[→]/.test(s)) { const lead = s.length - s.trimStart().length; if (s.trim()) K.t0(s.trim(), x + (lead ? raw(' '.repeat(lead), fs) : 0), y, fs, c); return; }
        let xx = x;
        s.split(/([→])/).forEach(seg => {
          if (seg === '→') { K.a([[xx + fs * .18, y + fs * .66], [xx + fs * (AW - .18), y + fs * .66]], c || INK, fs >= 20 ? 1.6 : 1.3); xx += AW * fs; }
          else if (seg === TICK) { tick(K, xx + fs * .1, y + fs * .64, fs * .72, c || INK); xx += TW * fs; }
          else if (seg === PLAY) { const s2 = fs * .55; K.l([[xx + fs * .1, y + fs * .36], [xx + fs * .1, y + fs * .36 + s2], [xx + fs * .1 + s2 * .85, y + fs * .36 + s2 / 2], [xx + fs * .1, y + fs * .36]], c || INK, 1.3, { bg: c || INK, f: 'cross-hatch' }); xx += PW * fs; }
          else if (seg) { const lead = seg.length - seg.trimStart().length; if (seg.trim()) K.t0(seg.trim(), xx + (lead ? raw(' '.repeat(lead), fs) : 0), y, fs, c); xx += raw(seg, fs); }
        });
      },
    };
    return K;
  }
  function tick(K, x, cy, s, c) { K.l([[x, cy], [x + s * .36, cy + s * .34], [x + s, cy - s * .5]], c || INK, 1.8); }
  function arc(K, cx, by, rx, ry, c) { const pts = []; for (let j = 0; j <= 12; j++) { const a = Math.PI + Math.PI * j / 12; pts.push([cx + Math.cos(a) * rx, by + Math.sin(a) * ry]); } K.l(pts, c || INK, 2); }
  function sqDraw(K, x, y, w, n, o) {   // wireframe text: wobbly pencil lines
    o = o || {}; const g = o.g || 14, ws = [1, .93, .97, .9, .95];
    for (let i = 0; i < n; i++) { const lw = (n > 1 && i === n - 1 ? (o.last || .6) : ws[i % ws.length]) * w, xx = o.a === 'm' ? x + (w - lw) / 2 : x; K.l([[xx, y + i * g], [xx + lw, y + i * g]], o.c || SQC, o.sw || 2); }
  }

  // ---------- layout blocks: { h, w, d(x, y[, H]) } ----------
  function V(...items) {   // vertical stack; numbers are gaps that only count between two blocks
    const seq = []; let pend = 0, any = false;
    items.flat(3).forEach(it => {
      if (typeof it === 'number') { pend = Math.max(pend, it); return; }
      if (!it) return;
      if (any) seq.push(pend);
      seq.push(it); any = true; pend = 0;
    });
    if (!any) return null;
    let h = 0, w = 0; seq.forEach(it => { if (typeof it === 'number') h += it; else { h += it.h; w = Math.max(w, it.w || 0); } });
    return { h, w, d(x, y) { let yy = y; seq.forEach(it => { if (typeof it === 'number') yy += it; else { it.d(x, yy); yy += it.h; } }); } };
  }
  function HZ(cols, gap, va) {   // columns [[block, width], ...]; va 't' top, else middle
    const C = cols.filter(c => c && c[0]); if (!C.length) return null;
    const h = Math.max(...C.map(c => c[0].h)), w = C.reduce((s, c) => s + c[1], 0) + gap * (C.length - 1);
    return { h, w, d(x, y) { let xx = x; C.forEach(([b, cw]) => { b.d(xx, y + (va === 't' ? 0 : (h - b.h) / 2)); xx += cw + gap; }); } };
  }
  function al(b, w, a) {   // a fixed-width block aligned in a column of width w
    if (!b) return null;
    return { h: b.h, w, d(x, y) { b.d(a === 'm' ? x + (w - b.w) / 2 : a === 'r' ? x + w - b.w : x, y); } };
  }
  function rowB(blocks, w, a, gap) {   // blocks side by side, or under each other when they do not fit
    const B = blocks.filter(Boolean); if (!B.length) return null; gap = gap == null ? 12 : gap;
    const tot = B.reduce((s, b) => s + b.w, 0) + gap * (B.length - 1);
    if (tot <= w + .5) { const h = Math.max(...B.map(b => b.h)); return { h, w, d(x, y) { let xx = a === 'm' ? x + (w - tot) / 2 : a === 'r' ? x + w - tot : x; B.forEach(b => { b.d(xx, y + (h - b.h) / 2); xx += b.w + gap; }); } }; }
    const h = B.reduce((s, b) => s + b.h, 0) + 10 * (B.length - 1);
    return { h, w, d(x, y) { let yy = y; B.forEach(b => { b.d(a === 'm' ? x + (w - b.w) / 2 : a === 'r' ? x + w - b.w : x, yy); yy += b.h + 10; }); } };
  }
  function grid(items, w, cols, gap, mk) {   // cards in rows; a short last row is centred; cards of a row get one height
    if (!items.length) return null;
    cols = Math.max(1, Math.min(cols, items.length)); const cw = (w - gap * (cols - 1)) / cols;
    const C = items.map((it, i) => mk(it, cw, i)), rows = [];
    for (let i = 0; i < C.length; i += cols) rows.push(C.slice(i, i + cols));
    const rh = rows.map(r => Math.max(...r.map(c => c.h)));
    const h = rh.reduce((s, v) => s + v, 0) + gap * (rows.length - 1);
    return { h, w, d(x, y) { let yy = y; rows.forEach((r, ri) => { const off = (cols - r.length) * (cw + gap) / 2; r.forEach((c, ci) => c.d(x + off + ci * (cw + gap), yy, rh[ri])); yy += rh[ri] + gap; }); } };
  }
  function box(K, inner, w, o) {   // frame around a block built for width w − 2·pad
    o = o || {}; const px = o.pad == null ? 16 : o.pad, py = o.py == null ? px : o.py, h = (inner ? inner.h : 0) + 2 * py;
    return { h, w, d(x, y) { K.r(x, y, w, h, o.sh || 'line'); if (inner) inner.d(x + px, y + py); } };
  }
  function card(K, top, bottom, w, o) {   // card: content at the top, optional content pinned to the bottom (equal heights in a row)
    o = o || {}; const pad = o.pad == null ? 14 : o.pad, h = (top ? top.h : 0) + (bottom ? bottom.h + (top ? 14 : 0) : 0) + 2 * pad;
    return { h, w, d(x, y, H) { H = Math.max(h, H || 0); K.r(x, y, w, H, o.sh || 'field'); if (top) top.d(x + pad, y + pad); if (bottom) bottom.d(x + pad, y + H - pad - bottom.h); } };
  }
  const gapB = h => ({ h, w: 0, d() {} });

  // text block: o = { fs, c, a: 'l'|'m'|'r', max (default 3, 0 = all) | min + lines (heading fit), hl (gold words), ul (underline) }
  function T(K, s, w, o) {
    o = o || {}; let L, fs;
    if (o.min) ({ L, fs } = fit(s, o.fs || 27, w, o.lines || 2, o.min));
    else { fs = o.fs || 16; L = lines(s, fs, w, o.max === 0 ? 0 : (o.max || 3)); }
    if (!L.length) return null;
    const lh = fs * (o.lh || LH), h = (L.length - 1) * lh + fs * LH, c = o.c || INK;
    const hl = o.hl ? clean(o.hl).replace(/ /g, ' ') : '';
    return { h, w, fs, L, d(x, y) {
      const full = L.join(' '), hs = hl ? full.indexOf(hl) : -1, he = hs + hl.length;
      let off = 0;
      L.forEach((l, i) => {
        const lw = mw(l, fs), xx = o.a === 'm' ? x + (w - lw) / 2 : o.a === 'r' ? x + w - lw : x, yy = y + i * lh;
        const a = Math.max(hs, off), b = Math.min(he, off + l.length);
        if (hs >= 0 && a < b) {   // highlighted words: gold text with a gold pencil underline
          const p0 = l.slice(0, a - off), p1 = l.slice(a - off, b - off), x1 = xx + mw(p0, fs), w1 = mw(p1.trimEnd(), fs);
          if (p0) K.t(p0, xx, yy, fs, c);
          K.t(p1, x1, yy, fs, GOLDS);
          K.l([[x1 + (p1.length - p1.trimStart().length ? raw(' ', fs) : 0), yy + fs * 1.12], [x1 + w1, yy + fs * 1.1]], GOLD, Math.max(2, fs / 9));
          if (b - off < l.length) K.t(l.slice(b - off), x1 + mw(p1, fs), yy, fs, c);
        } else K.t(l, xx, yy, fs, c);
        if (o.ul) K.l([[xx, yy + fs * 1.12], [xx + lw, yy + fs * 1.12]], c, 1);
        off += l.length + 1;
      });
    } };
  }
  function T1(K, s, fs, c, maxw) {   // one line with its own width (for rows)
    const t = one(s, fs, maxw || MW); if (!t) return null; const w = mw(t, fs);
    return { h: fs * LH, w, d(x, y) { K.t(t, x, y, fs, c || INK); } };
  }
  function btnB(K, label, o) {   // gold pencil button (ghost = ink outline); o = { fs, h, min, w, maxw, ghost, empty }
    o = o || {}; const t = btxt(label); if (!t && !o.empty) return null;
    const fs = o.fs || 17, h = o.h || 44;
    let bw = o.w || Math.max(o.min == null ? 150 : o.min, (t ? mw(t, fs) : 120) + 52);
    if (o.maxw && bw > o.maxw) bw = o.maxw;
    const f2 = t ? shrink(t, fs, bw - 24, Math.min(12, fs)) : fs, s = t ? one(t, f2, bw - 24) : '';
    return { h, w: bw, d(x, y) { K.r(x, y, bw, h, o.ghost ? 'ink' : 'gold'); if (s) K.t(s, x + (bw - mw(s, f2)) / 2, y + (h - f2 * LH) / 2, f2, INK); } };
  }
  function tagsB(K, items, w, o) {   // small pills in rows; a leading tick is drawn; {t, sel} items get a gold fill
    o = o || {}; const fs = o.fs || 13, h = o.h || 26, gap = o.gap || 8, vg = o.vg || 8, px = o.px || 12;
    const S = items.map(it => (typeof it === 'object' && it ? { t: clean(it.t), sel: !!it.sel } : { t: clean(it), sel: false })).filter(x => x.t && x.t !== TICK);
    if (!S.length) return null;
    const sz = S.map(x => {
      const tk = x.t[0] === TICK, rest = tk ? x.t.slice(1).trim() : x.t, room = w - 2 * px - (tk ? fs * 1.1 : 0);
      const s = one(rest, fs, room); return { s, tk, sel: x.sel, w: Math.min(w, mw(s, fs) + 2 * px + (tk ? fs * 1.1 : 0)) };
    });
    const rows = []; let row = [], rw = 0;
    sz.forEach(t => { if (row.length && rw + gap + t.w > w) { rows.push([row, rw]); row = []; rw = 0; } rw += (row.length ? gap : 0) + t.w; row.push(t); });
    if (row.length) rows.push([row, rw]);
    const H = rows.length * h + (rows.length - 1) * vg;
    return { h: H, w, d(x, y) {
      rows.forEach(([R, rw], i) => {
        let xx = o.a === 'm' ? x + (w - rw) / 2 : o.a === 'r' ? x + w - rw : x; const yy = y + i * (h + vg);
        R.forEach(t => {
          K.r(xx, yy, t.w, h, t.sel ? 'gold' : o.sh || 'line');
          let tx = xx + px; if (t.tk) { tick(K, tx, yy + h / 2, fs * .72, o.tc || INK); tx += fs * 1.1; }
          if (t.s) K.t(t.s, tx, yy + (h - fs * LH) / 2, fs, o.c || INK);
          xx += t.w + gap;
        });
      });
    } };
  }
  function tagB(K, s, o) { const b = tagsB(K, [s], MW, Object.assign({}, o)); if (!b) return null; const t = clean(s), fs = (o && o.fs) || 13, px = (o && o.px) || 12; b.w = Math.min(MW, mw(t[0] === TICK ? t.slice(1).trim() : t, fs) + 2 * px + (t[0] === TICK ? fs * 1.1 : 0)); return b; }
  function videoB(K, w, h, v, o) {   // beige hachure frame, gold play dot, title bottom left, length bottom right
    o = o || {}; v = vidOf(v);
    const len = clean(o.len != null ? o.len : v.len || ''), title = clean(o.title != null ? o.title : v.title || '');
    return { h, w, d(x, y) {
      K.r(x, y, w, h, 'beigeInk');
      const cx = x + w / 2, cy = y + h / 2, r = Math.max(14, Math.min(30, h * .14));
      K.dot(cx, cy, r, 'gold');
      K.l([[cx - r * .3, cy - r * .45], [cx - r * .3, cy + r * .45], [cx + r * .48, cy], [cx - r * .3, cy - r * .45]], INK, 2, { bg: INK, f: 'cross-hatch' });
      const fs = h >= 190 ? 16 : h >= 120 ? 13 : 11, by = y + h - fs * LH - (h >= 190 ? 12 : 7);
      let lw = 0; if (len) { lw = mw(len, fs); K.t(len, x + w - 12 - lw, by, fs, INK); }
      if (title && w >= 180) { const s = one(title, fs, w - 24 - (lw ? lw + 16 : 0)); if (s) K.t(s, x + 12, by, fs, INK); }
    } };
  }
  function photoB(K, w, h, shape) {   // his photo slot: a pencil bust in a frame (circle for "kruh")
    return { h, w, d(x, y) {
      if (shape === 'kruh') {
        const d = Math.min(w, h), R = d / 2, cx = x + w / 2, cy = y + h / 2;
        K.e(cx - R, cy - R, d, d, 'line');
        const r = R * .29; K.dot(cx, cy - R * .2, r, 'ink');
        arc(K, cx, cy + R * .7, R * .6, R * .36); return;
      }
      K.r(x, y, w, h, 'line');
      const cx = x + w / 2, r = Math.min(w, h) * .15;
      K.dot(cx, y + h * .38, r, 'ink');
      arc(K, cx, y + h - Math.max(8, h * .055), Math.min(r * 2.1, w * .42), r * 1.5);
    } };
  }
  function fieldB(K, w, ph, o) {
    o = o || {}; const h = o.h || 40, fs = o.fs || 15, s = one(ph, fs, w - 24);
    return { h, w, d(x, y) { K.r(x, y, w, h, 'field'); if (s) K.t(s, x + 12, y + (h - fs * LH) / 2, fs, MUTE); } };
  }
  const sqB = (K, w, n, o) => ({ h: n ? (n - 1) * ((o && o.g) || 14) + 4 : 0, w, d(x, y) { sqDraw(K, x, y + 2, w, n, o); } });
  const divB = (K, w, c) => ({ h: 2, w, d(x, y) { K.l([[x, y + 1], [x + w, y + 1]], c || DIV, 1); } });
  const dotB = (K, r) => ({ h: 2 * r, w: 2 * r, d(x, y) { K.dot(x + r, y + r, r, 'gold'); } });
  function numDot(K, cx, cy, r, s, sh) { K.dot(cx, cy, r, sh || 'gold'); const t = clean(s); if (t) { const fs = Math.round(r * (t.length > 1 ? .9 : 1.05)); K.t(t, cx - mw(t, fs) / 2, cy - fs * LH / 2, fs, INK); } }
  function avatar(K, cx, cy, r) { K.dot(cx, cy, r, 'line'); K.dot(cx, cy - r * .24, r * .32, 'ink'); K.l([[cx - r * .58, cy + r * .62], [cx, cy + r * .18], [cx + r * .58, cy + r * .62]], INK, 1.5); }
  function envelope(K, x, y, w, h) { K.r(x, y, w, h, 'ink'); K.l([[x, y], [x + w / 2, y + h * .58], [x + w, y]], INK, 1.8); }
  function logoB(K) {   // JS mentor: the round mark and the word
    return { h: 26, w: 92, d(x, y) { K.dot(x + 13, y + 13, 12, 'ink'); K.t('JS', x + 13 - mw('JS', 10) / 2, y + 13 - 10 * LH / 2, 10, INK); K.t('mentor', x + 31, y + 13 - 15 * LH / 2, 15, INK); } };
  }
  function topbar(K, w, nav, btn) {   // the page header: logo, menu, small button
    const b = btn ? btnB(K, btn, { fs: 13, h: 28, min: 0, ghost: true, maxw: w * .42 }) : null;
    const N = arr(nav).map(x => clean(txt(x))).filter(Boolean);
    return { h: 30, w, d(x, y) {
      logoB(K).d(x, y + 2);
      let right = x + w; if (b) { b.d(right - b.w, y + 1); right -= b.w + 18; }
      if (N.length) {
        let fs = 12, tot = N.reduce((s, t) => s + mw(t, fs), 0) + 16 * (N.length - 1);
        const room = right - (x + 112);
        if (tot > room) { fs = 10; tot = N.reduce((s, t) => s + mw(t, fs), 0) + 12 * (N.length - 1); }
        if (tot <= room) { let xx = right - tot; N.forEach(t => { K.t(t, xx, y + 15 - fs * LH / 2, fs, INK); xx += mw(t, fs) + (fs === 12 ? 16 : 12); }); }
      }
    } };
  }
  function head(K, p, w, a, o) {   // kicker, heading, lede
    o = o || {};
    return V(p.kick ? T(K, p.kick, w, { fs: o.kfs || 14, c: MUTE, max: 1, a }) : null, 8,
      T(K, p.h, w, { fs: o.fs || 27, min: o.min || 21, lines: o.lines || 2, a, hl: p.hl }), 10,
      p.lede ? T(K, p.lede, w, { fs: o.lfs || 15, c: o.lc || MUTE, max: o.lmax || 3, a }) : null);
  }
  function numList(K, items, w) {   // numbered steps with gold dots
    const S = items.map(clean).filter(Boolean); if (!S.length) return null;
    const R = S.map((s, i) => { const t = T(K, s, w - 30, { fs: 14, max: 2 }); return { h: Math.max(22, t.h), w, d(x, y) { numDot(K, x + 11, y + 11, 11, String(i + 1)); t.d(x + 30, y + Math.max(0, (22 - t.fs * LH) / 2)); } }; });
    return V(R.map(r => [r, 8]));
  }
  function tickList(K, items, w, fs) {
    const S = items.map(clean).filter(Boolean); if (!S.length) return null;
    return V(S.map(s => { const t = T(K, s, w - fs * 1.4, { fs, max: 2 }); return [{ h: t.h, w, d(x, y) { tick(K, x + 1, y + fs * .64, fs * .72, GOLDS); t.d(x + fs * 1.4, y); } }, 6]; }));
  }
  function statsRow(K, st, w, fs) {   // numbers with captions, thin dividers between them
    const S = arr(st).map(s => ({ b: clean(s.b != null ? s.b : s.cislo), s: clean(s.s != null ? s.s : s.popis) })).filter(s => s.b || s.s);
    if (!S.length) return null;
    // one size for the whole row (as on the page); a long number gets a wider column instead of a smaller font
    const n = S.length, f0 = fs || 26, capMin = Math.min(w / n, 96);
    const widths = f => S.map(s => Math.max(s.b ? mw(s.b, f) + 28 : 0, capMin)), sum = a => a.reduce((t, v) => t + v, 0);
    let f = f0; while (f > 12 && sum(widths(f)) > w) f--;
    let cws = widths(f); const tot = sum(cws); cws = tot > w ? cws.map(c => c * w / tot) : cws.map(c => c + (w - tot) / n);
    const C = S.map((s, i) => { const cap = T(K, s.s, cws[i] - 12, { fs: 12, c: MUTE, max: 2, a: 'm' }); return { cap, b: s.b ? one(s.b, f, cws[i] - 10) : '', h: (s.b ? f * LH + 4 : 0) + (cap ? cap.h : 0) }; });
    const h = Math.max(...C.map(c => c.h));
    return { h, w, d(x, y) { let cx = x; C.forEach((c, i) => { const cw = cws[i]; if (i) K.l([[cx, y + 4], [cx, y + h - 4]], DIV, 1); if (c.b) K.t(c.b, cx + (cw - mw(c.b, f)) / 2, y, f, INK); if (c.cap) c.cap.d(cx + 6, y + (c.b ? f * LH + 4 : 0)); cx += cw; }); } };
  }
  function msgCard(K, w, i) {   // a client's chat screenshot: a white bubble with pencil lines
    const n = [5, 4, 6, 3, 5, 4][i % 6], h = 26 + (n - 1) * 12 + 24;
    return { h, w, d(x, y) { K.r(x, y, w, h, 'field'); sqDraw(K, x + 12, y + 16, w - 24, n, { g: 12, sw: 1.6 }); K.l([[x + w - 34, y + h - 12], [x + w - 14, y + h - 12]], SQC, 1.6); } };
  }
  function msgsB(K, M, w, cols) {
    const n = arr(M).length; if (!n) return null;
    return grid(arr(M).map((x, i) => i), w, cols || Math.min(4, n), 10, (i, cw) => msgCard(K, cw, i));
  }
  function refCard(K, r, cw) {   // testimonial: quote, then the person (photo, name, role) at the bottom
    const pad = 14, iw = cw - 2 * pad, ph = hasPhoto(r.foto), wide = cw > 300;
    const q = T(K, r.text, iw, { fs: wide ? 14 : 13, c: TX2, max: wide ? 3 : 5 });
    const nm = T(K, r.meno, iw - (ph ? 38 : 0), { fs: 13, max: wide ? 1 : 2 }), kt = T(K, r.kto, iw - (ph ? 38 : 0), { fs: 10, c: MUTE, max: 2 });
    const whoH = Math.max(ph ? 30 : 0, (nm ? nm.h : 0) + (kt ? kt.h + 2 : 0));
    const who = whoH ? { h: whoH, w: iw, d(x, y) { let xx = x; if (ph) { avatar(K, x + 15, y + whoH / 2, 15); xx += 38; } const th = (nm ? nm.h : 0) + (kt ? kt.h + 2 : 0); let yy = y + (whoH - th) / 2; if (nm) { nm.d(xx, yy); yy += nm.h + 2; } if (kt) kt.d(xx, yy); } } : null;
    const mark = !ph ? { h: 16, w: iw, d(x, y) { K.t('“', x, y - 4, 32, GOLDS); } } : null;
    return card(K, V(mark, 4, q), who, cw);
  }

  // ---------- page parts ----------
  const LAYOUTS = {
    'dk-uvod': ['stred', 'vpravo', 'vlavo', 'siroke', 'tlacidla-hore', 'bez-videa'],
    'dk-text': ['stred', 'vlavo', 'vpravo', 'uzky'], 'dk-text-btn': ['stred', 'vlavo', 'vpravo', 'uzky'],
    'dk-foto': ['vlavo', 'vpravo', 'velka-vlavo', 'velka-vpravo', 'nad', 'pod', 'mala', 'bez'],
    'dk-foto-vpravo': ['vpravo', 'vlavo', 'velka-vlavo', 'velka-vpravo', 'nad', 'pod', 'mala', 'bez'],
    'dk-video': ['nad', 'pod', 'vpravo', 'vlavo', 'siroke'],
    'dk-karty': ['vedla', 'pod-sebou', 'nadpis-vlavo', 'po-dve', 'bez-ikoniek', 'pod-sebou-bez-ikoniek'],
    'dk-spravy': ['dva-stlpce', 'vedla', 'pod-sebou', 'nadpis-vlavo'], 'dk-refs': ['tri', 'po-dve', 'pod-sebou'],
    'dk-cisla': ['riadok', 'po-dve'], 'dk-tri-cisla': ['vedla', 'pod-sebou'],
    'dk-ano-nie': ['stred', 'vlavo', 'vpravo', 'uzky'], 'dk-veta': ['stred', 'vlavo', 'vpravo', 'uzky'],
    'dk-form': ['vpravo', 'vlavo', 'pod', 'bez-fotky', 'len-formular'],
    'lead-hero': ['center', 'bez'], 'lead-cisla': [], 'lead-prekoho': ['vlavo', 'vpravo'], 'lead-foto-veta': ['vlavo', 'vpravo'],
    'lead-graf': [], 'lead-program': ['vlavo', 'vpravo'], 'lead-kniha': ['vpravo', 'vlavo'], 'lead-referencie': [], 'lead-spravy': [],
    'lead-otazky': [], 'lead-zaver': ['vpravo', 'vlavo', 'bez'], 'lead-pata': [],
    'kurz-hero': ['mince', 'bez'], 'kurz-kapitoly': [], 'kurz-okno': [], 'kurz-cislo': ['pas', 'bez', 'len-pas'],
    'kurz-plan': ['vlavo', 'vpravo', 'bez'], 'kurz-skore': [], 'kurz-pata': [],
  };
  const DARK = new Set(['dk-uvod', 'dk-text-btn', 'dk-video', 'dk-spravy', 'dk-refs', 'dk-cisla', 'dk-tri-cisla', 'dk-ano-nie',
    'lead-hero', 'lead-cisla', 'lead-program', 'lead-referencie', 'lead-spravy', 'lead-zaver', 'lead-pata', 'kurz-pata']);
  const AL = { vlavo: 'l', vpravo: 'r' };
  const DR = {};

  DR['dk-uvod'] = (K, p, lay) => {
    const side = lay === 'vpravo' || lay === 'vlavo', col = side ? 232 : MW, a = side ? 'l' : 'm';
    const top = on(p.hlavicka) ? topbar(K, MW, [], p.hore) : null;
    const pills = tagsB(K, arr(p.stitky).map(txt), col, { a, fs: 12, h: 24 });
    const h1 = T(K, p.nadpis, col, { fs: side ? 27 : 32, min: side ? 20 : 24, lines: side ? 3 : 2, a });
    const q = T(K, p.otazka, col, { fs: side ? 16 : 18, max: 2, a });
    const bt = rowB([btnB(K, p.ano, { maxw: col, fs: side ? 15 : 17, h: side ? 38 : 44, min: 0 }), btnB(K, p.nie, { ghost: true, maxw: col, fs: side ? 15 : 17, h: side ? 38 : 44, min: 0 })], col, a, 10);
    const vw = lay === 'siroke' ? MW : side ? MW - col - 20 : 420, vh = Math.round(vw * 9 / 16);
    const vid = lay === 'bez-videa' ? null : videoB(K, vw, vh, p.video);
    let body;
    if (side) { const tc = V(pills, 14, h1, 14, q, 14, bt); body = lay === 'vpravo' ? HZ([[tc, col], [vid, vw]], 20, 'm') : HZ([[vid, vw], [tc, col]], 20, 'm'); }
    else if (lay === 'tlacidla-hore') body = V(pills, 16, h1, 16, q, 14, bt, 22, al(vid, MW, 'm'));
    else body = V(pills, 16, h1, 20, al(vid, MW, 'm'), 20, q, 14, bt);
    return withTop(V(top, 30, body), top);
  };
  function withTop(b, top) { if (b && top) b.pt = 20; return b; }   // the page header sits close to the top edge
  const textPart = withBtn => (K, p, lay) => {
    const a = AL[lay] || 'm', w = lay === 'uzky' ? 380 : MW;
    const b = V(T(K, p.nadpis, w, { fs: 27, min: 21, lines: 2, a }), 12, T(K, p.text, w, { fs: 16, c: TX2, a }), 20,
      withBtn ? rowB([btnB(K, p.tlacidlo, { maxw: w })], w, a) : null);
    return lay === 'uzky' ? al(b, MW, 'm') : b;
  };
  DR['dk-text'] = textPart(false);
  DR['dk-text-btn'] = textPart(true);
  const fotoPart = (K, p, lay) => {
    const shape = p.tvar === 'kruh' ? 'kruh' : 'vyrez';
    if (lay === 'nad' || lay === 'pod' || lay === 'bez') {
      const w = 440, tx = V(T(K, p.nadpis, w, { fs: 26, min: 20, lines: 2, a: 'm' }), 12, T(K, p.text, w, { fs: 15, c: TX2, a: 'm' }), 18, rowB([btnB(K, p.tlacidlo, { maxw: w })], w, 'm'));
      const ph = lay === 'bez' ? null : al(photoB(K, 168, shape === 'kruh' ? 168 : 210, shape), w, 'm');
      return al(lay === 'pod' ? V(tx, 22, ph) : V(ph, 22, tx), MW, 'm');
    }
    const big = /^velka/.test(lay), small = lay === 'mala', pw = big ? 250 : small ? 116 : 196, phh = shape === 'kruh' ? pw : Math.round(pw * 1.25), tw = MW - pw - 28;
    const tx = V(T(K, p.nadpis, tw, { fs: 24, min: 19, lines: 3 }), 12, T(K, p.text, tw, { fs: 15, c: TX2 }), 18, rowB([btnB(K, p.tlacidlo, { maxw: tw })], tw, 'l'));
    const ph = photoB(K, pw, phh, shape), right = lay === 'vpravo' || lay === 'velka-vpravo';
    if (!tx) return al(ph, MW, right ? 'r' : 'l');
    return right ? HZ([[tx, tw], [ph, pw]], 28, small ? 't' : 'm') : HZ([[ph, pw], [tx, tw]], 28, small ? 't' : 'm');
  };
  DR['dk-foto'] = fotoPart;
  DR['dk-foto-vpravo'] = fotoPart;
  DR['dk-video'] = (K, p, lay) => {
    if (lay === 'vpravo' || lay === 'vlavo') {
      const tw = 206, vw = MW - tw - 24, vb = videoB(K, vw, Math.round(vw * 9 / 16), p.video);
      const tx = V(T(K, p.nadpis, tw, { fs: 24, min: 19, lines: 3 }), 10, T(K, p.text, tw, { fs: 14, c: TX2 }));
      if (!tx) return al(vb, MW, 'm');
      return lay === 'vpravo' ? HZ([[tx, tw], [vb, vw]], 24, 'm') : HZ([[vb, vw], [tx, tw]], 24, 'm');
    }
    const vw = lay === 'siroke' ? MW : 440, vb = al(videoB(K, vw, Math.round(vw * 9 / 16), p.video), MW, 'm');
    const hd = V(T(K, p.nadpis, MW, { fs: 27, min: 21, lines: 2, a: 'm' }), 10, T(K, p.text, MW, { fs: 15, c: TX2, a: 'm' }));
    return lay === 'pod' ? V(vb, 20, hd) : V(hd, 20, vb);
  };
  function kartaCard(K, c, cw, ic) {
    const pad = 14, iw = cw - 2 * pad, wide = cw >= 300;
    const top = V(ic ? dotB(K, 13) : null, 10,
      T(K, c.otazka, iw, { fs: wide ? 17 : 15, max: 3 }), 6,
      wide ? T(K, c.text, iw, { fs: 13, c: TX2, max: 2 }) : sqB(K, iw * .9, 2, { g: 11 }));
    const bottom = V(divB(K, iw), 10, wide ? T(K, c.stitok, iw, { fs: 11, c: MUTE, max: 1 }) : null, 4,
      T(K, c.vysledok, iw, { fs: wide ? 16 : 15, max: 3 }), 6,
      wide ? T(K, c.popis, iw, { fs: 13, c: TX2, max: 2 }) : sqB(K, iw * .9, 2, { g: 11 }));
    return card(K, top, bottom, cw);
  }
  DR['dk-karty'] = (K, p, lay) => {
    const ic = !/bez-ikoniek/.test(lay), stack = /pod-sebou/.test(lay), side = lay === 'nadpis-vlavo', C = arr(p.karty);
    const hw = side ? 168 : MW, a = side ? 'l' : 'm';
    const hd = V(T(K, p.nadpis, hw, { fs: side ? 24 : 27, min: side ? 18 : 21, lines: side ? 3 : 2, a }), 10, T(K, p.text, hw, { fs: 14, c: MUTE, a }));
    const gw = side ? MW - hw - 20 : MW, cols = side || stack ? 1 : lay === 'po-dve' ? 2 : 3;
    const g = grid(C, gw, cols, 14, (c, cw) => kartaCard(K, c, cw, ic));
    return side ? HZ([[hd, hw], [g, gw]], 20, 't') : V(hd, 22, g);
  };
  DR['dk-spravy'] = (K, p, lay) => {
    const M = arr(p.spravy), side = lay === 'nadpis-vlavo', hw = side ? 168 : MW, a = side ? 'l' : 'm';
    const hd = T(K, p.nadpis, hw, { fs: side ? 23 : 26, min: side ? 18 : 20, lines: side ? 4 : 2, a });
    const gw = side ? MW - hw - 20 : lay === 'pod-sebou' ? 300 : MW, cols = lay === 'vedla' ? Math.min(M.length, 4) : lay === 'pod-sebou' ? 1 : 2;
    const g = msgsB(K, M, gw, cols);
    const note = T(K, p.pozn, MW, { fs: 12, c: MUTE, max: 1, a: 'm' });
    return V(side ? HZ([[hd, hw], [g, gw]], 20, 't') : V(hd, 20, al(g, MW, 'm')), 14, note);
  };
  DR['dk-refs'] = (K, p, lay) => {
    const R = arr(p.refs), cols = lay === 'pod-sebou' ? 1 : lay === 'po-dve' ? 2 : 3;
    return V(T(K, p.nadpis, MW, { fs: 25, min: 20, lines: 2, a: 'm' }), 20, grid(R, MW, cols, 12, (r, cw) => refCard(K, r, cw)));
  };
  DR['dk-cisla'] = (K, p, lay) => {
    const C = arr(p.cisla); if (lay !== 'po-dve') return statsRow(K, C, MW, 28);
    const rows = []; for (let i = 0; i < C.length; i += 2) rows.push(statsRow(K, C.slice(i, i + 2), C.length - i === 1 ? MW / 2 : MW, 28));
    return V(rows.map((r, i) => [i ? divB(K, MW) : null, 14, al(r, MW, 'm'), 14]));
  };
  DR['dk-tri-cisla'] = (K, p, lay) => {
    const C = arr(p.cisla).map(c => ({ n: clean(c.cislo), u: clean(c.jednotka), t: c.text })).filter(c => c.n || c.u || clean(c.t));
    const hd = T(K, p.nadpis, MW, { fs: 26, min: 20, lines: 2, a: 'm' });
    const big = (c, w, a) => { const f = shrink(c.n + (c.u ? '  ' + c.u : ''), 46, w - 10, 22), fu = Math.max(13, Math.round(f * .38)), nw = mw(c.n, f), uw = c.u ? mw(c.u, fu) + 6 : 0;
      return { h: f * LH, w, d(x, y) { const x0 = a === 'm' ? x + (w - nw - uw) / 2 : x; K.t(c.n, x0, y, f, GOLDS); if (c.u) K.t(c.u, x0 + nw + 6, y + f * LH - fu * LH - f * .14, fu, INK); } }; };
    if (lay === 'pod-sebou') {
      return V(hd, 18, V(C.map((c, i) => { const lw = 190, t = T(K, c.t, MW - lw - 16, { fs: 14, c: TX2 }); return [i ? divB(K, MW) : null, 12, HZ([[big(c, lw, 'l'), lw], [t || gapB(1), MW - lw - 16]], 16, 'm'), 12]; })));
    }
    const n = Math.max(1, C.length), cw = MW / n;
    const cells = C.map(c => V(big(c, cw - 12, 'm'), 6, T(K, c.t, cw - 16, { fs: 13, c: TX2, a: 'm' })));
    const h = Math.max(0, ...cells.map(c => (c ? c.h : 0)));
    const row = { h, w: MW, d(x, y) { cells.forEach((c, i) => { if (i) K.l([[x + cw * i, y + 6], [x + cw * i, y + h - 6]], DIV, 1); if (c) c.d(x + cw * i + 6, y); }); } };
    return V(hd, 20, row);
  };
  DR['dk-ano-nie'] = (K, p, lay) => {
    const a = AL[lay] || 'm', w = lay === 'uzky' ? 380 : MW;
    const b = V(T(K, p.nadpis, w, { fs: 26, min: 20, lines: 2, a }), 10, T(K, p.text, w, { fs: 15, c: TX2, a }), 20,
      rowB([btnB(K, p.ano, { maxw: w, min: 0 }), btnB(K, p.nie, { ghost: true, maxw: w, min: 0 })], w, a, 12));
    return lay === 'uzky' ? al(b, MW, 'm') : b;
  };
  DR['dk-veta'] = (K, p, lay) => {
    const a = AL[lay] || 'm', w = lay === 'uzky' ? 400 : MW;
    const b = V(T(K, p.veta, w, { fs: 28, min: 20, lines: 4, a }), 12, T(K, p.text, w, { fs: 15, c: TX2, a }));
    return lay === 'uzky' ? al(b, MW, 'm') : b;
  };
  function chipsOf(s) { return String(s || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => (x[0] === '*' ? { t: x.slice(1).trim(), sel: true } : { t: x, sel: false })); }
  function consentB(K, s, link, w) {
    const t = T(K, [clean(s), clean(link)].filter(Boolean).join(' '), w - 22, { fs: 10, c: MUTE, max: 2 }); if (!t) return null;
    return { h: Math.max(14, t.h), w, d(x, y) { K.r(x, y + 1, 12, 12, 'line'); t.d(x + 22, y); } };
  }
  function formBox(K, p, w) {   // the request form on the thank-you page
    const pad = 16, iw = w - 2 * pad;
    const Q = arr(p.otazky).map(q => V(T(K, q.q, iw, { fs: 13, max: 2 }), 2, q.pozn ? T(K, q.pozn, iw, { fs: 10, c: MUTE, max: 1 }) : null, 6, tagsB(K, chipsOf(q.moznosti), iw, { fs: 10, h: 20, px: 8, gap: 6, vg: 6 })));
    const F = arr(p.polia).map(f => fieldB(K, iw, txt(f), { h: 30, fs: 12 }));
    const inner = V(T(K, p.fnadpis, iw, { fs: 19, min: 15, lines: 2 }), 2, T(K, p.fpod, iw, { fs: 11, c: MUTE, max: 1 }), 14,
      Q.map(q => [q, 12]), F.map(f => [f, 8]), 6, consentB(K, p.suhlas, p.odkaz, iw), 12,
      btnB(K, p.tlacidlo, { w: iw, fs: 15, h: 38 }), 8, T(K, p.pod, iw, { fs: 10, c: MUTE, max: 2, a: 'm' }));
    return box(K, inner, w, { pad, sh: 'field' });
  }
  DR['dk-form'] = (K, p, lay) => {
    const only = lay === 'len-formular', stack = lay === 'pod', noPh = lay === 'bez-fotky' || stack || only;
    const fw = only ? 400 : stack ? 420 : 282, form = formBox(K, p, fw);
    if (only) return al(form, MW, 'm');
    const tw = stack ? MW : MW - fw - 24, a = stack ? 'm' : 'l', sw = stack ? 340 : tw;
    const tx = V(T(K, p.nadpis, tw, { fs: 25, min: 19, lines: 3, a }), 14, al(numList(K, arr(p.kroky).map(txt), sw), tw, a), 12,
      T(K, p.text, tw, { fs: 13, c: TX2, a }), 12, tagsB(K, arr(p.stitky).map(txt), tw, { a, fs: 11, h: 22, px: 9 }), 16,
      noPh ? null : al(photoB(K, 150, p.tvar === 'kruh' ? 150 : 188, p.tvar === 'kruh' ? 'kruh' : 'vyrez'), tw, a));
    if (stack) return V(tx, 22, al(form, MW, 'm'));
    return lay === 'vlavo' ? HZ([[form, fw], [tx, tw]], 24, 't') : HZ([[tx, tw], [form, fw]], 24, 't');
  };
  DR['lead-hero'] = (K, p, lay) => {
    const fw2 = (MW - 12) / 2, top = on(p.head) ? topbar(K, MW, p.nav, p.headBtn) : null;
    const form = on(p.form) ? V(HZ([[fieldB(K, fw2, p.f1), fw2], [fieldB(K, fw2, p.f2), fw2]], 12, 't'), 10, btnB(K, p.btn, { w: MW })) : null;
    return withTop(V(top, 26,
      tagsB(K, arr(p.pills).map(txt), MW, { a: 'm', fs: 12, h: 24 }), 14,
      T(K, p.h, MW, { fs: 31, min: 26, lines: 3, a: 'm', hl: p.hl }), 10,
      T(K, p.lede, MW, { fs: 15, c: MUTE, max: 2, a: 'm' }), 18,
      lay === 'bez' ? null : al(videoB(K, 420, 236, p.vid), MW, 'm'), 18,
      form, 12, tagsB(K, arr(p.chips).map(txt), MW, { a: 'm', fs: 11, h: 22, px: 9, gap: 6 }), 10,
      T(K, p.priv, MW, { fs: 10, c: MUTE, max: 2, a: 'm' }), 20,
      on(p.stats) ? V(divB(K, MW), 16, statsRow(K, p.st, MW, 24)) : null), top);
  };
  DR['lead-cisla'] = (K, p) => statsRow(K, p.st, MW, 28);
  function grafB(K, w, gh, gs) {   // "Ako to môže vyzerať v praxi": majetok grows, then pays the renta
    const pad = 16, iw = w - 2 * pad, ch = 150;
    const title = T(K, gh, iw - 120, { fs: 18, min: 15, lines: 2 }), sub = T1(K, gs, 11, MUTE, 120);
    const chart = { h: ch, w: iw, d(x, y) {
      const x0 = x + 6, x1 = x + iw - 34, yb = y + ch - 10, px = x0 + (x1 - x0) * .56, top = y + 18, pts = [];
      for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([x0 + (px - x0) * t, yb - (Math.exp(3 * t) - 1) / (Math.exp(3) - 1) * (yb - top)]); }
      K.l(pts.concat([[px, yb], [x0, yb], pts[0]]), BR, 1.2, { bg: BEIGE, f: 'hachure' });
      K.l(pts, INK, 2);
      const bh = (yb - top) / 3; ['beige', 'chip', 'gold'].forEach((sh, i) => K.r(px, top + i * bh, x1 - px, bh, sh));
      K.l([[x0 - 4, yb], [x1 + 30, yb]], BR, 1.5);
      K.r(x1 + 6, top - 4, 22, yb - top + 4, 'ink');
      [0, 1, 2].forEach(i => K.dot(x1 + 17, top + bh * (i + .5), 7, 'gold'));
      K.dot(x0, yb, 3.5, 'ink'); K.dot(px, top, 4, 'gold');
    } };
    const hdr = { h: Math.max(title ? title.h : 0, sub ? sub.h : 0), w: iw, d(x, y) { if (title) title.d(x, y); if (sub) sub.d(x + iw - sub.w, y + 4); } };
    return box(K, V(hdr.h ? hdr : null, 14, chart), w, { pad, sh: 'field' });
  }
  function fotoVeta(K, p, lay, w) {
    const pw = 170, tw = w - pw - 24, pb = photoB(K, pw, 212, 'vyrez');
    const tx = V(T(K, p.q, tw, { fs: 23, min: 18, lines: 4 }), 16, rowB([btnB(K, p.btn, { maxw: tw })], tw, 'l'));
    if (!tx) return al(pb, w, lay === 'vpravo' ? 'r' : 'l');
    return lay === 'vpravo' ? HZ([[tx, tw], [pb, pw]], 24, 'm') : HZ([[pb, pw], [tx, tw]], 24, 'm');
  }
  DR['lead-prekoho'] = (K, p, lay) => {
    const C = arr(p.cards);
    const g = grid(C, MW, 3, 14, (c, cw) => { const iw = cw - 28;
      return card(K, V(dotB(K, 13), 10, T(K, c.small, iw, { fs: 11, c: MUTE, max: 1 }), 4, T(K, c.h, iw, { fs: 19, min: 15, lines: 2 }), 6, T(K, c.p, iw, { fs: 12, c: TX2 })),
        V(divB(K, iw), 8, T(K, c.path, iw, { fs: 12, c: TX2, max: 2 })), cw); });
    return V(head(K, { kick: p.kick, h: p.h }, MW, 'm', { fs: 26, min: 21, lines: 3 }), 22, g, 18,
      on(p.graf) ? grafB(K, MW, p.gh, p.gs) : null, 22, on(p.end) ? fotoVeta(K, p, lay, MW) : null);
  };
  DR['lead-foto-veta'] = (K, p, lay) => fotoVeta(K, p, lay, MW);
  DR['lead-graf'] = (K, p) => grafB(K, MW, p.gh, p.gs);
  function progList(K, p, w) {   // the program card: title, chapters with length, button
    const pad = 14, iw = w - 2 * pad, R = arr(p.rows), rh = 24;
    const rows = R.length ? { h: R.length * rh, w: iw, d(x, y) {
      R.forEach((r, i) => {
        const yy = y + i * rh; if (i) K.l([[x, yy], [x + iw, yy]], DIV, 1);
        K.r(x, yy + 4, 26, 16, 'chip');
        const num = clean(r.num), len = clean(r.len), fy = yy + (rh - 11 * LH) / 2;
        if (num) K.t(one(num, 11, 22), x + 34, fy, 11, MUTE);
        const lw = len ? mw(len, 11) : 0; if (len) K.t(len, x + iw - lw, fy, 11, MUTE);
        const t = one(r.t, 12, iw - 60 - (lw ? lw + 8 : 0)); if (t) K.t(t, x + 60, yy + (rh - 12 * LH) / 2, 12, INK);
      });
    } } : null;
    const inner = V(T(K, p.lh, iw, { fs: 16, min: 13, lines: 2 }), 4, T(K, p.ls, iw, { fs: 11, c: MUTE, max: 1 }), 10, rows, 12, btnB(K, p.btn, { w: iw, fs: 14, h: 34 }));
    return box(K, inner, w, { pad, sh: 'field' });
  }
  DR['lead-program'] = (K, p, lay) => {
    const lw = 212, rw = MW - lw - 22;
    const vid = on(p.vidOn) ? V(videoB(K, lw, Math.round(lw * 9 / 16), p.vid, { title: '' }), 8, T(K, p.nowK, lw, { fs: 11, c: MUTE, max: 1 }), 2,
      T(K, p.nowT, lw, { fs: 15, max: 1 }), 2, T(K, p.nowS, lw, { fs: 11, c: MUTE, max: 1 })) : null;
    const left = V(T(K, p.kick, lw, { fs: 12, c: MUTE, max: 1 }), 8, T(K, p.h, lw, { fs: 23, min: 18, lines: 4 }), 10, T(K, p.p, lw, { fs: 12, c: TX2 }), 12,
      tickList(K, arr(p.ticks).map(txt), lw, 12), 16, vid);
    const right = progList(K, p, rw);
    return lay === 'vpravo' ? HZ([[right, rw], [left, lw]], 22, 't') : HZ([[left, lw], [right, rw]], 22, 't');
  };
  DR['lead-kniha'] = (K, p, lay) => {
    const pw = 150, tw = MW - pw - 24;
    const tiles = grid(arr(p.tiles), tw, 2, 10, (t, cw) => card(K, V(dotB(K, 9), 6, T(K, t.b, cw - 24, { fs: 22, max: 1 }), 2, T(K, t.s, cw - 24, { fs: 11, c: MUTE, max: 1 })), null, cw, { pad: 12 }));
    const tx = V(T(K, p.h1, tw, { fs: 21, min: 17, lines: 2 }), 4, T(K, p.h2, tw, { fs: 18, c: TX2 }), 14, T(K, p.lead, tw, { fs: 12, c: MUTE, max: 1 }), 8, tiles);
    const ph = photoB(K, pw, Math.round(pw * 1.25), 'vyrez');
    if (!tx) return al(ph, MW, lay === 'vlavo' ? 'l' : 'r');
    return lay === 'vlavo' ? HZ([[ph, pw], [tx, tw]], 24, 'm') : HZ([[tx, tw], [ph, pw]], 24, 'm');
  };
  DR['lead-referencie'] = (K, p) => {
    const R = arr(p.refs).map(r => ({ text: r.t, meno: r.name, kto: r.role, foto: r.photo }));
    return V(T(K, p.h, MW, { fs: 25, min: 20, lines: 2, a: 'm' }), 18, grid(R, MW, 3, 12, (r, cw) => refCard(K, r, cw)), 22,
      on(p.msgs) ? V(T(K, p.mh, MW, { fs: 14, c: MUTE, max: 1, a: 'm' }), 10, msgsB(K, p.m, MW), 10, T(K, p.mn, MW, { fs: 11, c: MUTE, max: 1, a: 'm' })) : null);
  };
  DR['lead-spravy'] = (K, p) => V(T(K, p.mh, MW, { fs: 23, min: 19, lines: 2, a: 'm' }), 16, msgsB(K, p.m, MW), 12, T(K, p.mn, MW, { fs: 11, c: MUTE, max: 1, a: 'm' }));
  DR['lead-otazky'] = (K, p) => {
    const F = arr(p.faqs);
    const g = grid(F, MW, 3, 12, (f, cw) => { const iw = cw - 28;
      const vrow = { h: 26, w: iw, d(x, y) { K.r(x, y + 3, 30, 20, 'chip'); const a = one(f.s, 9, iw - 38), b = one([clean(f.b), clean(f.d)].filter(Boolean).join(' · '), 10, iw - 38); if (a) K.t(a, x + 38, y, 9, MUTE); if (b) K.t(b, x + 38, y + 12, 10, INK); } };
      return card(K, V(dotB(K, 12), 10, T(K, f.h, iw, { fs: 15, max: 3 }), 6, T(K, f.p, iw, { fs: 12, c: TX2 })), V(divB(K, iw), 8, (clean(f.s) || clean(f.b)) ? vrow : null), cw); });
    const end = on(p.endOn) ? V(T(K, p.q, 430, { fs: 19, min: 16, lines: 3, a: 'm' }), 14, rowB([btnB(K, p.btn, { maxw: 430 })], 430, 'm')) : null;
    return V(head(K, { kick: p.kick, h: p.h, lede: p.p }, MW, 'm', { fs: 28, min: 21, lfs: 13, lmax: 2 }), 20, g, 24, al(end, MW, 'm'));
  };
  DR['lead-zaver'] = (K, p, lay) => {
    const ph = lay !== 'bez', pw = 160, tw = ph ? MW - pw - 24 : MW, a = ph ? 'l' : 'm', fw2 = (tw - 10) / 2;
    const form = on(p.form) ? V(HZ([[fieldB(K, fw2, p.f1, { h: 36, fs: 13 }), fw2], [fieldB(K, fw2, p.f2, { h: 36, fs: 13 }), fw2]], 10, 't'), 8, btnB(K, p.btn, { w: tw, fs: 15, h: 38 })) : null;
    const tx = V(al(tagB(K, p.pill, { fs: 12, h: 24 }), tw, a), 12, T(K, p.h, tw, { fs: 24, min: 19, lines: 3, a }), 8, T(K, p.lede, tw, { fs: 13, c: MUTE, max: 2, a }), 14,
      form, 10, tagsB(K, arr(p.chips).map(txt), tw, { a, fs: 10, h: 20, px: 8, gap: 6, vg: 6 }), 8, T(K, p.priv, tw, { fs: 10, c: MUTE, max: 2, a }));
    if (!ph) return tx;
    const pb = photoB(K, pw, 200, 'vyrez');
    if (!tx) return al(pb, MW, lay === 'vlavo' ? 'l' : 'r');
    return lay === 'vlavo' ? HZ([[pb, pw], [tx, tw]], 24, 'm') : HZ([[tx, tw], [pb, pw]], 24, 'm');
  };
  DR['lead-pata'] = (K, p) => V(logoB(K), 12, T(K, p.link, MW, { fs: 14, max: 1, ul: 1 }), 10, T(K, p.firm, MW, { fs: 11, c: MUTE }), 12, T(K, p.legal, MW, { fs: 10, c: MUTE }));
  function coinsB(K, w, h) {   // nine coin stacks, one for each chapter
    return { h, w, d(x, y) {
      const n = 9, g = 6, cw = (w - g * (n - 1)) / n, yb = y + h - 16;
      for (let i = 0; i < n; i++) {
        const sh = 10 + (h - 40) * Math.pow((i + 1) / n, 1.6), xx = x + i * (cw + g);
        K.r(xx, yb - sh, cw, sh, 'beige'); K.e(xx, yb - sh - cw * .18, cw, cw * .36, 'gold');
        K.dot(xx + cw / 2, yb + 9, 5, i ? 'line' : 'ink');
      }
    } };
  }
  DR['kurz-hero'] = (K, p, lay) => {
    const coins = lay !== 'bez', tw = coins ? 272 : MW;
    const ver = clean(p.ver) ? { h: 26, w: mw(clean(p.ver), 14) + 16, d(x, y) { const s = clean(p.ver); K.r(x, y, mw(s, 14) + 16, 26, 'ink'); K.t(s, x + 8, y + 13 - 14 * LH / 2, 14, INK); } } : null;
    const lede = T(K, p.lede, tw - (ver ? ver.w + 10 : 0), { fs: 13, c: TX2 });
    const left = V(rowB([tagB(K, p.tag, { sh: 'gold', fs: 12, h: 24 }), T1(K, p.tagS, 12, MUTE, tw)], tw, 'l', 10), 14,
      T(K, p.h, tw, { fs: 34, min: 24, lines: 3, hl: p.hl }), 12,
      ver && lede ? HZ([[ver, ver.w], [lede, tw - ver.w - 10]], 10, 't') : ver || lede, 18,
      rowB([btnB(K, p.b1, { fs: 15, h: 38, min: 110, maxw: tw }), btnB(K, p.b2, { fs: 15, h: 38, min: 110, ghost: true, maxw: tw })], tw, 'l', 10));
    const rw = coins ? MW - tw - 22 : MW;
    const prog = V(T(K, p.pl, rw, { fs: 11, c: MUTE, max: 1 }), 2, T(K, p.pt, rw, { fs: 16, max: 1 }), 2, T(K, p.ps, rw, { fs: 11, c: MUTE, max: 1 }), 4, T(K, p.pn, rw, { fs: 10, c: MUTE, max: 2 }));
    const top = on(p.head) ? topbar(K, MW, p.nav, p.headBtn) : null;
    if (!coins) return withTop(V(top, 28, left, 20, prog), top);
    return withTop(V(top, 28, HZ([[left, tw], [V(coinsB(K, rw, 128), 12, prog), rw]], 22, 'm')), top);
  };
  DR['kurz-kapitoly'] = (K, p) => {
    const R = arr(p.rows), rh = 54, cur = on(p.cur);
    const meta = T1(K, p.meta, 12, MUTE, 150);
    const h1 = T(K, p.h, MW - (meta ? meta.w + 16 : 0), { fs: 26, min: 20, lines: 2, hl: p.hl });
    const hdr = { h: Math.max(h1 ? h1.h : 0, meta ? meta.h : 0), w: MW, d(x, y) { if (h1) h1.d(x, y); if (meta) meta.d(x + MW - meta.w, y + 8); } };
    const list = R.length ? { h: R.length * rh, w: MW, d(x, y) {
      K.l([[x + 10, y + rh / 2], [x + 10, y + (R.length - .5) * rh]], BR, 1.2, { ss: 'dashed' });
      R.forEach((r, i) => {
        const yy = y + i * rh; if (i) K.l([[x + 30, yy], [x + MW, yy]], DIV, 1);
        numDot(K, x + 10, yy + rh / 2, 9, clean(r.node), cur && i === 0 ? 'gold' : 'field');
        K.r(x + 30, yy + 8, 66, rh - 16, 'chip');
        const len = clean(r.len), lw = len ? mw(len, 12) : 0; if (len) K.t(len, x + MW - lw, yy + (rh - 12 * LH) / 2, 12, MUTE);
        const tw = MW - 108 - (lw ? lw + 14 : 0);
        const t = one(r.t, 14, tw), d = one(r.d, 11, tw), s = one(r.s, 9, tw);
        if (t) K.t(t, x + 108, yy + 7, 14, INK); if (d) K.t(d, x + 108, yy + 26, 11, TX2); if (s) K.t(s, x + 108, yy + 40, 9, MUTE);
      });
    } } : null;
    return V(hdr.h ? hdr : null, 16, list);
  };
  DR['kurz-okno'] = (K, p) => {
    const pad = 16, iw = MW - 2 * pad;
    const vid = videoB(K, iw, Math.round(iw * 9 / 16), {}, { title: p.playT, len: '' });
    const meta = [clean(p.label), clean(p.len)].filter(Boolean).join(' · ');
    const tickT = one(p.tick, 11, 120), nx = btnB(K, p.next, { ghost: true, fs: 12, h: 28, min: 0, maxw: 170 });
    const rightW = (tickT ? mw(tickT, 11) + 22 : 0) + (nx ? nx.w + 12 : 0);
    const tl = V(T(K, meta, iw - rightW - 10, { fs: 11, c: MUTE, max: 1 }), 2, T(K, p.title, iw - rightW - 10, { fs: 19, min: 15, lines: 2 }));
    const titleRow = { h: Math.max(tl ? tl.h : 0, 30), w: iw, d(x, y) {
      if (tl) tl.d(x, y); let xx = x + iw;
      if (nx) { xx -= nx.w; nx.d(xx, y + 4); xx -= 12; }
      if (tickT) { xx -= mw(tickT, 11) + 22; K.dot(xx + 7, y + 18, 7, 'line'); K.t(tickT, xx + 20, y + 18 - 11 * LH / 2, 11, INK); }
    } };
    const shT = one(p.sumH, 12, iw - 20);
    const sumH = shT ? { h: 15, w: iw, d(x, y) { K.t(shT, x, y, 12, INK); const cx = x + mw(shT, 12) + 10, cy = y + 8; K.l([[cx - 4, cy - 2], [cx, cy + 2], [cx + 4, cy - 2]], INK, 1.3); } } : null;
    const sum = on(p.open) ? tickList(K, arr(p.sum).map(txt), iw, 12) : null;
    const ctaL = V(T(K, p.ctaB, iw * .55, { fs: 15, max: 1 }), 2, T(K, p.ctaP, iw * .55, { fs: 11, c: MUTE, max: 2 }));
    const cb = btnB(K, p.ctaBtn, { fs: 14, h: 36, min: 0, maxw: iw * .42 });
    const cta = on(p.cta) && (ctaL || cb) ? V(divB(K, iw), 12, HZ([[ctaL || gapB(1), iw - (cb ? cb.w + 12 : 0)], [cb, cb ? cb.w : 0]], 12, 'm')) : null;
    const inner = V(vid, 12, titleRow, 10, sumH, 6, sum, 12, cta);
    const modal = box(K, inner, MW, { pad, sh: 'field' });
    return { h: modal.h, w: MW, d(x, y) { modal.d(x, y); K.dot(x + MW - 4, y + 4, 11, 'field'); K.l([[x + MW - 8, y], [x + MW, y + 8]], INK, 1.5); K.l([[x + MW, y], [x + MW - 8, y + 8]], INK, 1.5); } };
  };
  // Renta číslo: the same model as the live page (need = renta × 300, 8 % a year, monthly deposits)
  const MAJ = [0, 1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 40000, 50000, 75000, 100000, 120000, 150000, 200000, 250000, 300000, 400000, 500000, 750000, 1000000];
  const NB = ' ';
  const eur = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NB) + NB + '€';
  const roky = n => n + NB + (n === 1 ? 'rok' : n < 5 ? 'roky' : 'rokov');
  function rentaCalc(renta, years, now) {   // lead-kurz rentaCalc
    const need = renta * 300, i = Math.pow(1.08, 1 / 12) - 1, n = years * 12, treba = need - now * Math.pow(1.08, years);
    const exact = treba > 0 ? (treba * i) / (Math.pow(1 + i, n) - 1) : 0;
    return { need, years, now, treba, exact, monthly: Math.round(exact / 10) * 10, i, n };
  }
  function renta(p) {   // lead-kurz rentaCard: clamps, the MAJ steps, the 5 years later variant
    const r = Math.min(5000, Math.max(500, Math.round((+p.renta || 2000) / 100) * 100)), vek = Math.min(64, Math.max(18, +p.vek || 35));
    const od = Math.min(70, Math.max(+p.od || 60, vek + 1)); let maj = +p.maj; if (!(maj >= 0)) maj = 5000;
    let mi = 0; MAJ.forEach((x, i) => { if (Math.abs(x - maj) < Math.abs(MAJ[mi] - maj)) mi = i; }); maj = MAJ[mi];
    const years = Math.max(1, od - vek), R = rentaCalc(r, years, maj), later = R.treba > 0 && R.years >= 8 ? rentaCalc(r, Math.max(1, years - 5), maj) : null;
    return Object.assign(R, { renta: r, vek, od, maj, later, wait: !!later && on(p.wait) });
  }
  function stepper(K, w, v) {   // − value + in an outlined pill
    const f = shrink(clean(String(v)), 12, w - 44, 9), s = one(String(v), f, w - 44);
    return { h: 26, w, d(x, y) {
      K.r(x, y, w, 26, 'field', { rg: 1.2 });
      K.dot(x + 11, y + 13, 7, 'chip', { rg: 1 }); K.l([[x + 8, y + 13], [x + 14, y + 13]], INK, 1.3);
      K.dot(x + w - 11, y + 13, 7, 'chip', { rg: 1 }); K.l([[x + w - 14, y + 13], [x + w - 8, y + 13]], INK, 1.3); K.l([[x + w - 11, y + 10], [x + w - 11, y + 16]], INK, 1.3);
      if (s) K.t(s, x + (w - mw(s, f)) / 2, y + 13 - f * LH / 2, f, INK);
    } };
  }
  function calcB(K, p) {   // the Renta číslo card of the course page, drawn from the same numbers
    const R = renta(p), pad = 16, iw = MW - 2 * pad, gap = 16, lw = Math.round((iw - gap) * .54), rw = iw - gap - lw;
    // left: the question with the amount, the slider, three steppers
    const val = eur(R.renta), vfs = shrink(val, 22, lw * .45, 16), vw = mw(val, vfs);
    const q = T(K, 'Akú rentu chceš mesačne?', lw - vw - 12, { fs: 13, max: 2 });
    const qh = Math.max(q ? q.h : 0, vfs * LH);
    const SW3 = [.25, .29, .46].map(f => (lw - 12) * f);
    const SL = [['Tvoj vek', R.vek, ''], ['Rentu chceš vo veku', R.od, 'o' + NB + roky(R.years)], ['Dnes máš investované', eur(R.maj), '']]
      .map((s, k) => ({ l: T(K, s[0], SW3[k], { fs: 9, c: MUTE, max: 2 }), st: stepper(K, SW3[k], s[1]), sm: T(K, s[2], SW3[k], { fs: 8, c: MUTE, max: 1 }) }));
    const lblH = Math.max(...SL.map(s => (s.l ? s.l.h : 0))), smH = Math.max(0, ...SL.map(s => (s.sm ? s.sm.h + 3 : 0)));
    const leftH = qh + 14 + 4 + 9 * LH + 10 + 12 + lblH + 4 + 26 + smH;
    const leftB = { h: leftH, w: lw, d(x, y) {
      if (q) q.d(x, y + (qh - q.h) / 2); K.t(val, x + lw - vw, y + (qh - vfs * LH) / 2, vfs, INK);
      let yy = y + qh + 14; const f = (R.renta - 500) / 4500;
      K.l([[x, yy], [x + lw, yy]], SQC, 3); K.l([[x, yy], [x + lw * f, yy]], INK, 3); K.dot(x + lw * f, yy, 7, 'gold');
      yy += 8; K.t('500' + NB + '€', x, yy, 9, MUTE); const s5 = '5' + NB + '000' + NB + '€'; K.t(s5, x + lw - mw(s5, 9), yy, 9, MUTE);
      yy += 9 * LH + 10; K.l([[x, yy], [x + lw, yy]], DIV, 1, { ss: 'dashed' }); yy += 12;
      let xx = x; SL.forEach((s, k) => { if (s.l) s.l.d(xx, yy + lblH - s.l.h); s.st.d(xx, yy + lblH + 4); if (s.sm) s.sm.d(xx, yy + lblH + 4 + 26 + 3); xx += SW3[k] + 6; });
    } };
    // right: the renta number, 25 yearly rentas
    const one12 = R.renta * 12, have = Math.min(25, R.maj / one12);
    const cap = R.maj >= R.need ? 'Všetkých 25 ročných rent už máš.'
      : have >= 1 ? '25 ročných rent po ' + eur(one12) + '. Dnes máš ' + (have >= 10 ? Math.floor(have) : String(Math.floor(have * 10) / 10).replace('.', ',')) + ' z nich.'
      : R.maj > 0 ? '25 ročných rent po ' + eur(one12) + '. Dnes máš kúsok prvej.' : '25 ročných rent po ' + eur(one12) + '. Dnes začínaš od nuly.';
    const capT = T(K, cap, rw, { fs: 9, c: MUTE, max: 2 }), nv = eur(R.need), nfs = shrink(nv, 28, rw - 24, 14);
    const mes = eur(R.renta) + NB + 'mesačne', mesW = mw(mes, 10);
    const rightB = { h: 11 * LH + 4 + 60 + 8 + 18 + 8 + 16 + (capT ? 6 + capT.h : 0), w: rw, d(x, y) {
      K.t('Tvoje renta číslo', x, y, 11, INK); let yy = y + 11 * LH + 4;
      K.r(x, yy, rw, 60, 'gold'); K.t(nv, x + 12, yy + (60 - nfs * LH) / 2, nfs, INK); yy += 68;
      K.t(mes, x, yy + 9 - 10 * LH / 2, 10, INK); let xx = x + mesW + 8;
      ['×' + NB + '12', '×' + NB + '25'].forEach(c => { const w2 = mw(c, 9) + 12; if (xx + w2 <= x + rw) { K.r(xx, yy + 1, w2, 16, 'line', { rg: 1 }); K.t(c, xx + 6, yy + 9 - 9 * LH / 2, 9, INK); } xx += w2 + 5; });
      yy += 26; const n = 25, g = 2, pw = (rw - g * (n - 1)) / n;
      for (let k = 0; k < n; k++) { const fr = Math.max(0, Math.min(1, have - k)); K.r(x + k * (pw + g), yy, pw, 16, 'line', { rg: .6, sw: 1 }); if (fr > .02) K.r(x + k * (pw + g), yy, Math.max(1.5, pw * fr), 16, 'gold', { rg: .6, sw: 1 }); }
      yy += 22; if (capT) capT.d(x, yy);
    } };
    // the chart: how to get there (hidden when today's money already covers the number)
    let chart = null;
    if (!(R.treba <= 0 && R.now >= R.need)) {
      const cpad = 14, cw = iw - 2 * cpad, i = R.i, M = R.exact; let N = R.n, endL = 'V' + NB + R.od + NB + 'rokoch';
      if (R.treba <= 0) { const yrs = Math.max(1, Math.ceil(Math.log(R.need / R.now) / Math.log(1.08))); N = (Math.log(R.need / R.now) / Math.log(1 + i)) || 1; endL = 'O' + NB + roky(yrs); }
      const vAt = m => { const g = Math.pow(1 + i, m); return R.now * g + M * (g - 1) / i; };
      const end = vAt(N), depEnd = R.now + M * N, max = Math.max(end, R.need);
      const depR = Math.round(depEnd / 1000) * 1000, gainR = Math.max(0, Math.round(end / 1000) * 1000 - depR), sum = depR + gainR;
      const tq = T(K, 'Ako sa k' + NB + 'nemu dostaneš', cw * .55, { fs: 14, max: 1 });
      const togS = R.later ? one('Čo ak začnem o' + NB + '5' + NB + 'rokov neskôr?', 9, cw * .42 - 34) : '', togW = togS ? mw(togS, 9) + 36 : 0;
      const waitT = R.wait && R.later.treba > 0 ? T(K, 'Najdrahšie je čakať. Keby si začal o' + NB + '5' + NB + 'rokov neskôr, vychádza to na okolo ' + eur(R.later.monthly) + ' mesačne. To je o' + NB + eur(Math.max(0, R.later.monthly - R.monthly)) + ' mesačne viac.', cw, { fs: 11, c: TX2, max: 3 }) : null;
      const PH = 108, headH = Math.max(tq ? tq.h : 0, togS ? 22 : 0);
      const inner = { h: headH + 10 + PH + 4 + 9 * LH + 10 + 9 * LH + 2 + 14 * LH + 8 + 4 + (waitT ? 10 + waitT.h : 0), w: cw, d(x, y) {
        if (tq) tq.d(x, y + (headH - tq.h) / 2);
        if (togS) { const tx = x + cw - togW, ty = y + (headH - 22) / 2; K.r(tx, ty, togW, 22, 'line', { rg: 1 }); K.r(tx + 7, ty + 6, 18, 10, R.wait ? 'gold' : 'line', { rg: .8, sw: 1 }); K.dot(tx + (R.wait ? 20 : 12), ty + 11, 4, 'ink', { rg: .8 }); K.t(togS, tx + 30, ty + 11 - 9 * LH / 2, 9, INK); }
        const top = y + headH + 10, x0 = x + 2, x1 = x + cw - 2, yb = top + PH, yt = top + 22;
        const X = m => x0 + (x1 - x0) * (m / N), Y = v => yb - (yb - yt) * (v / max), pts = [];
        for (let s = 0; s <= 24; s++) { const m = N * s / 24; pts.push([X(m), Y(vAt(m))]); }
        K.l(pts.concat([[x1, yb], [x0, yb], pts[0]]), BR, 1, { bg: BEIGE, f: 'hachure', rg: 1.2 });
        K.l([[X(0), Y(R.now)], [X(N), Y(depEnd)]], BR, 1.3);
        K.l([[x0, Y(R.need)], [x1, Y(R.need)]], GOLDS, 1.2, { ss: 'dashed' });
        const tl = 'Cieľ' + NB + eur(R.need), tlw = mw(tl, 9) + 12, ty = Math.max(top, Y(R.need) - 20); K.r(x0, ty, tlw, 16, 'ink', { rg: 1 }); K.t(tl, x0 + 6, ty + 8 - 9 * LH / 2, 9, INK);
        if (R.wait && R.later.treba > 0) { const w5 = 60, M2 = R.later.exact, lp = [[X(0), Y(R.now)], [X(w5), Y(R.now)]]; for (let j = 1; j <= 16; j++) { const mm = w5 + (N - w5) * j / 16, g2 = Math.pow(1 + i, mm - w5); lp.push([X(mm), Y(R.now * g2 + M2 * (g2 - 1) / i)]); } K.l(lp, MUTE, 1.3, { ss: 'dashed' }); }
        K.l(pts, INK, 2); K.l([[x0, yb], [x1, yb]], BR, 1.2); K.dot(X(N), Y(end), 5, 'gold');
        let yy = yb + 4; K.t('Dnes', x, yy, 9, MUTE); K.t(endL, x + cw - mw(endL, 9), yy, 9, MUTE); yy += 9 * LH + 10;
        const dl = 'Čisté vklady', gl = 'Výnosy'; K.dot(x + 4, yy + 5.5, 3.5, 'chip', { rg: .8, sw: 1 }); K.t(dl, x + 12, yy, 9, MUTE);
        K.dot(x + cw - mw(gl, 9) - 8, yy + 5.5, 3.5, 'gold', { rg: .8, sw: 1 }); K.t(gl, x + cw - mw(gl, 9), yy, 9, MUTE); yy += 9 * LH + 2;
        const a1 = 'cca' + NB + eur(depR), a2 = 'cca' + NB + eur(gainR); K.t(a1, x, yy, 14, INK); K.t(a2, x + cw - mw(a2, 14), yy, 14, INK); yy += 14 * LH + 8;
        const fx = x + cw * (sum ? depR / sum : 0); K.l([[x, yy + 2], [fx, yy + 2]], BR, 4, { rg: .6 }); if (fx < x + cw - 1) K.l([[fx, yy + 2], [x + cw, yy + 2]], GOLD, 4, { rg: .6 }); yy += 4;
        if (waitT) waitT.d(x, yy + 10);
      } };
      chart = box(K, inner, iw, { pad: cpad, sh: 'line' });
    }
    // the sentence with the button
    const sent = R.treba <= 0 ? 'Pri tom, čo už máš, sa tam môžeš dostať aj bez ďalších vkladov. Teraz ide hlavne o správne nastavenie.'
      : 'Do ' + R.od + NB + 'rokov by si mal odkladať okolo ' + eur(R.monthly) + ' mesačne. Máš na to zhruba ' + roky(R.years) + '.';
    const sb = btnB(K, p.sumBtn, { fs: 12, h: 32, min: 0, maxw: 180 }), st = T(K, sent, iw - 28 - (sb ? sb.w + 14 : 0), { fs: 13, max: 3 });
    const bh = Math.max(st ? st.h : 0, 32) + 24;
    const band = { h: bh, w: iw, d(x, y) { K.r(x, y, iw, bh, 'beigeInk'); if (st) st.d(x + 14, y + (bh - st.h) / 2); if (sb) sb.d(x + iw - 14 - sb.w, y + (bh - 32) / 2); } };
    return V(box(K, V(HZ([[leftB, lw], [rightB, rw]], gap, 't'), 16, chart, 14, band), MW, { pad, sh: 'field' }), 8, T(K, p.note, MW, { fs: 9, c: MUTE, max: 2 }));
  }
  function bandB(K, p) {   // the brown band on top of the course page part (full width, dark)
    const lw = 288, rw = MW - lw - 20;
    const steps = V(arr(p.steps).map((s, i) => { const t = T(K, s.t, rw - 30, { fs: 13, max: 1 }), d = T(K, s.s, rw - 30, { fs: 10, c: MUTE, max: 2 });
      return [{ h: Math.max(22, (t ? t.h : 0) + (d ? d.h + 2 : 0)), w: rw, d(x, y) { numDot(K, x + 10, y + 10, 10, String(i + 1), 'line'); if (t) t.d(x + 28, y); if (d) d.d(x + 28, y + (t ? t.h + 2 : 0)); } }, 10]; }));
    const btns = rowB([btnB(K, p.btn, { fs: 14, h: 34, min: 0, maxw: lw }), T1(K, p.btnS, 11, MUTE, 100)], lw, 'l', 10);
    const left = V(al(tagB(K, p.kick, { sh: 'gold', fs: 11, h: 22, px: 10 }), lw, 'l'), 12, T(K, p.h, lw, { fs: 23, min: 18, lines: 3, hl: p.hl }), 10, T(K, p.p, lw, { fs: 12, c: TX2 }), 14, btns);
    const inner = HZ([[left, lw], [steps, rw]], 20, 'm');
    const h = (inner ? inner.h : 0) + 64;
    return { h, w: MW, band: true, d(x, y) { K.r(1, y + 1, W - 2, h - 2, 'beigeInk'); if (inner) inner.d(x, y + 32); } };
  }
  DR['kurz-cislo'] = (K, p, lay) => {
    const band = lay !== 'bez' ? bandB(K, p) : null, calc = lay !== 'len-pas' ? calcB(K, p) : null;
    const b = V(band, 24, calc);
    if (band) b.pt = 0;
    if (band && !calc) b.pb = 0;
    return b;
  };
  // the request form of the course page: the same questions and options as on the page
  const CH1 = ['do 100 €', '100 až 300 €', '300 až 1 000 €', 'viac ako 1 000 €'].map(s => s.replace(/ (?=\d{3}\b|€)/g, NB));
  const CH2 = ['zatiaľ nič', 'do 10 000 €', '10 000 až 50 000 €', 'viac ako 50 000 €'].map(s => s.replace(/ (?=\d{3}\b|€)/g, NB));
  const CH3 = ['Chcem začať investovať', 'Skontrolovať portfólio', 'Vytvoriť finančnú rezervu', 'Kúpiť investičný byt', 'Budovať rentu', 'Chcem čerpať rentu', 'Investovať pre dieťa', 'Iné'];
  function planForm(K, p, w) {
    const pad = 14, iw = w - 2 * pad;
    const fsT = T1(K, p.fs, 10, GOLDS, 110), ttl = T(K, p.ft, iw - (fsT ? fsT.w + 10 : 0), { fs: 16, min: 13, lines: 2 });
    const hdr = ttl || fsT ? { h: Math.max(ttl ? ttl.h : 0, 14), w: iw, d(x, y) { if (ttl) ttl.d(x, y); if (fsT) fsT.d(x + (ttl ? Math.min(iw - fsT.w, mw(ttl.L[ttl.L.length - 1], ttl.fs) + 10) : 0), y + (ttl ? ttl.h - ttl.fs * LH + (ttl.fs - 10) * .8 : 0)); } } : null;
    const lbl = (l, ph) => V(T(K, l, iw, { fs: 10, max: 1 }), 3, fieldB(K, iw, ph, { h: 26, fs: 11 }));
    const q = (l, sub, items) => V(T(K, l, iw, { fs: 10, max: 1 }), 1, sub ? T(K, sub, iw, { fs: 8, c: MUTE, max: 1 }) : null, 5, tagsB(K, items, iw, { fs: 9, h: 20, gap: 5, vg: 5, px: 7 }));
    const inner = V(hdr, 8, divB(K, iw), 10, lbl('Meno a priezvisko', 'Tvoje meno'), 8, lbl('E-mail', 'tvoj@email.sk'), 8, lbl('Telefón', '+421'), 10, divB(K, iw), 10,
      q('Koľko vieš investovať mesačne?', '', CH1), 9, q('Koľko chceš investovať jednorazovo?', '', CH2), 9, q('Čo riešiš?', 'Môžeš vybrať viac možností', CH3), 12,
      consentB(K, 'Súhlasím so spracovaním údajov za účelom kontaktovania a zaslania materiálov k mojej požiadavke.', 'Ochrana osobných údajov', iw), 12,
      btnB(K, p.btn, { w: iw, fs: 14, h: 36 }), 8, T(K, p.foot, iw, { fs: 10, c: MUTE, max: 1, a: 'm' }));
    return box(K, inner, w, { pad, sh: 'field' });
  }
  DR['kurz-plan'] = (K, p, lay) => {
    const S = on(p.stepsOn) ? arr(p.steps) : [], n = S.length, cw = n ? MW / n : MW;
    const cells = S.map((s, i) => V({ h: 34, w: cw, d(x, y) { numDot(K, x + cw / 2, y + 17, 16, String(i + 1)); } }, 10, T(K, s.t, cw - 16, { fs: 16, max: 1, a: 'm' }), 4, T(K, s.p, cw - 16, { fs: 11, c: TX2, a: 'm' })));
    const steps = n ? { h: Math.max(...cells.map(c => (c ? c.h : 0))), w: MW, d(x, y) {
      for (let i = 1; i < n; i++) K.l([[x + cw * (i - .5) + 22, y + 17], [x + cw * (i + .5) - 22, y + 17]], BR, 1.5, { ss: 'dashed' });
      cells.forEach((c, i) => { if (c) c.d(x + cw * i + 8, y); });
    } } : null;
    // his own toggle "Odkaz na WhatsApp": drawn only when it is on, exactly like the web look
    const alt = on(p.alt) ? T(K, [clean(p.altT), clean(p.altL)].filter(Boolean).join(' '), MW, { fs: 11, c: MUTE, max: 1, a: 'm' }) : null;
    const PP = 16, IW = MW - 2 * PP, ph = lay !== 'bez', fw = ph ? 290 : 372, pw = IW - fw - 18;
    const form = planForm(K, p, fw);
    const person = ph ? V(photoB(K, pw, Math.round(pw * 1.25), 'vyrez'), 8, T(K, p.name, pw, { fs: 14, max: 1 }), 2, T(K, p.role, pw, { fs: 10, c: MUTE, max: 2 })) : null;
    const fb = ph ? (lay === 'vpravo' ? HZ([[form, fw], [person, pw]], 18, 't') : HZ([[person, pw], [form, fw]], 18, 't')) : al(form, IW, 'm');
    const panel = fb ? box(K, fb, MW, { pad: PP, sh: 'beigeInk' }) : null;
    return V(head(K, { h: p.h, hl: p.hl, lede: p.p }, MW, 'm', { fs: 27, min: 21, lfs: 13, lmax: 2 }), 22, steps, 20,
      T(K, p.after1, MW, { fs: 15, max: 1, a: 'm' }), 2, T(K, p.after2, MW, { fs: 15, max: 1, a: 'm' }), 6, alt, 22, panel);
  };
  DR['kurz-skore'] = (K, p) => {
    const lw = 248, rw = MW - lw - 20, pad = 14, iw = rw - 2 * pad;
    const left = V(rowB([tagB(K, p.tag, { sh: 'gold', fs: 11, h: 22, px: 10 }), T1(K, p.tagS, 11, MUTE, lw)], lw, 'l', 8), 12,
      T(K, p.h, lw, { fs: 25, min: 19, lines: 3, hl: p.hl }), 10, T(K, p.p, lw, { fs: 12, c: TX2 }), 14,
      rowB([btnB(K, p.btn, { fs: 14, h: 34, min: 120, maxw: lw })], lw, 'l'), 8, T(K, p.note, lw, { fs: 10, c: MUTE, max: 2 }));
    const penta = { h: 64, w: iw, d(x, y) { const cx = x + iw / 2, cy = y + 34, r = 30, pts = []; for (let k = 0; k <= 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } K.l(pts, INK, 1.8); K.t('?', cx - mw('?', 22) / 2, cy - 22 * LH / 2, 22, INK); } };
    const rows = V(arr(p.rows).map(r => {
      const dt = one(r.dt, 9, iw * .4), room = iw - (dt ? mw(dt, 9) + 10 : 0), f = shrink(clean(r.dd), 11, room, 9), dd = one(r.dd, f, room);
      return [{ h: 18, w: iw, d(x, y) { if (dt) K.t(dt, x, y + 2, 9, MUTE); if (dd) K.t(dd, x + iw - mw(dd, f), y + (11 - f) * .6, f, INK); } }, 2]; }));
    const P = arr(p.phases), pn = P.length;
    const phases = pn ? { h: 40, w: iw, d(x, y) { const cw = iw / pn; for (let k = 1; k < pn; k++) K.l([[x + cw * (k - .5) + 10, y + 9], [x + cw * (k + .5) - 10, y + 9]], BR, 1.2); P.forEach((ph, k) => { numDot(K, x + cw * (k + .5), y + 9, 9, String(k + 1), 'line'); const b = one(ph.b, 10, cw - 2); if (b) K.t(b, x + cw * (k + .5) - mw(b, 10) / 2, y + 23, 10, INK); }); } } : null;
    const right = box(K, V(T(K, p.tt, iw, { fs: 11, c: MUTE, max: 1 }), 4, penta, 8, rows, 10, phases, 8, T(K, p.again, iw, { fs: 9, c: MUTE, max: 2 })), rw, { pad, sh: 'beigeInk' });
    return HZ([[left, lw], [right, rw]], 20, 'm');
  };
  DR['kurz-pata'] = (K, p) => {
    const cw = (MW - 24) / 3;
    const cols = HZ([[T(K, p.addr, cw, { fs: 10, c: MUTE }), cw], [T(K, p.contact, cw, { fs: 10, c: MUTE }), cw],
      [V(T(K, p.cap, cw, { fs: 9, c: MUTE, max: 1 }), 2, T(K, p.link, cw, { fs: 11, max: 2, ul: 1 })), cw]], 12, 't');
    return V(logoB(K), 10, T(K, p.about, MW, { fs: 11, c: TX2 }), 12, cols, 12, divB(K, MW), 10,
      T(K, p.l1, MW, { fs: 9, c: MUTE }), 6, T(K, p.l2, MW, { fs: 9, c: MUTE }), 8, T(K, p.copy, MW, { fs: 10, c: MUTE, max: 1 }));
  };
  DR._unknown = (K, p, lay, key) => {   // a part this module does not know yet: its name and pencil lines
    const P = root.WPARTS && root.WPARTS.parts && root.WPARTS.parts[key];
    return V(T(K, P && P.n ? P.n : key, MW, { fs: 24, min: 18, lines: 2, a: 'm' }), 14, al(sqB(K, 360, 3, { a: 'm' }), MW, 'm'));
  };

  function fill(key, p) {   // WPARTS defaults for missing fields (the core normally passes complete values)
    p = p && typeof p === 'object' ? p : {};
    const WP = root.WPARTS, P = WP && WP.parts && WP.parts[key];
    if (P && Array.isArray(P.fields) && typeof WP.defaults === 'function' && P.fields.some(f => !(f.id in p))) { try { return Object.assign(WP.defaults(key), p); } catch (e) {} }
    return p;
  }
  function tone(key, o) {
    const b = String(o.bg || '');
    if (/^bg[1-5]$/.test(b)) return b === 'bg4' || b === 'bg5' ? 'dark' : b === 'bg3' ? 'sand' : b === 'bg2' ? 'white' : 'light';
    let dark = o.dark;
    if (dark == null) { const P = root.WPARTS && root.WPARTS.parts && root.WPARTS.parts[key]; dark = P ? !!P.dark : DARK.has(key); }
    return dark ? 'dark' : 'light';
  }
  function layoutOf(key, l) {
    const P = root.WPARTS && root.WPARTS.parts && root.WPARTS.parts[key];
    const L = P && Array.isArray(P.layouts) && P.layouts.length ? P.layouts.map(x => x.id) : LAYOUTS[key] || [];
    return L.includes(l) ? l : L[0] || '';
  }
  function bgEls(K, H, tn) {   // opaque paper, then the part's edge (dark: beige hachure with an ink edge, as on the map)
    const fillC = tn === 'sand' ? SANDF : tn === 'white' ? WHITE : IVORY;
    const base = K.mk('rectangle', 0, 0, W, H, { s: 'transparent', bg: fillC, f: 'solid' }, { rg: 0, sw: 1 });
    const edge = K.mk('rectangle', 1, 1, W - 2, H - 2, tn === 'dark' ? 'beigeInk' : 'line');
    K.els.unshift(base, edge);
  }

  function part(key, p, o) {
    o = o || {}; key = String(key || '');
    const lay = layoutOf(key, o.layout), tn = tone(key, o);
    const K = Kit(key + '|' + lay + '|' + tn);
    let body = null;
    try { body = (DR[key] || DR._unknown)(K, fill(key, p), lay, key); }
    catch (e) { K.els.length = 0; body = DR._unknown(K, {}, lay, key); if (root.console) console.warn('CPEN.part', key, e); }
    const pt = body && body.pt != null ? body.pt : TOP, pb = body && body.pb != null ? body.pb : BOT;
    const H = Math.max(100, Math.ceil(pt + (body ? body.h : 0) + pb));
    if (body) body.d(X0, pt);
    bgEls(K, H, tn);
    return { els: K.els, h: H };
  }

  // ---------- e-mail card ----------
  function bloky(text) {   // the same rules as WMAIL.bloky: "# " key line, "• "/"- " bullet, anything else a paragraph
    const out = [];
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(raw0 => {
      const l = raw0.trim(); let x; if (!l) return;
      if ((x = /^#{1,3}\s+(.+)$/.exec(l))) out.push({ k: 'h', t: x[1] });
      else if ((x = /^[-–—•]\s+(.+)$/.exec(l))) out.push({ k: 'li', t: x[1] });
      else out.push({ k: 'p', t: l });
    });
    return out;
  }
  function mail(m, info) {   // the mock's 520-wide card (kit.js mailDraw) scaled to 600: every size × 600/520
    m = m || {}; info = info || {};
    const K = Kit('mail|' + (info.n == null ? '' : info.n) + '|' + (m.pred || m.nazov || ''));
    const X = 30, iw = W - 2 * X, namet = !!info.namet, uk = info.ukazka == null ? !!m.ukazka : !!info.ukazka;
    const FB = 20, FT = 28, FP = 17, FS = 17;   // body, subject, preheader, P.S.
    let y = 25;
    // sender line: envelope, "E-mail n", gold Ukážka tag on the right (examples are marked, as in the web look)
    envelope(K, X, y + 2, 39, 26);
    const ukB = uk ? tagB(K, 'Ukážka', { sh: 'gold', fs: 14, h: 28, px: 11 }) : null;
    // "kedy" stays in the column's pill above the card (as in the mock); info.kedyIn = true prints it here too
    const lab = one(['E-mail' + (info.n != null && info.n !== '' ? ' ' + info.n : ''), info.kedyIn ? clean(info.kedy) : ''].filter(Boolean).join(' · '), FB, iw - 53 - (ukB ? ukB.w + 12 : 0));
    K.t(lab, X + 53, y + 15 - FB * LH / 2, FB, MUTE);
    if (ukB) ukB.d(X + iw - ukB.w, y + 1);
    y += 44;
    if (namet) {   // only the topic is known: title, pencil lines, an empty button, P.S. line
      const topic = clean(m.tema || m.t || String(m.plan || '').replace(/^\s*\d+\s*·\s*/, '') || m.pred || m.nazov || 'Nový e-mail');
      const t = T(K, topic, iw, { fs: FT, min: 22, lines: 2 }); t.d(X, y); y += t.h + 18;
      K.l([[X, y], [X + iw, y]], DIV, 1); y += 21;
      sqDraw(K, X, y + 7, iw, 3, { g: 20 }); y += 7 + 40 + 21;
      btnB(K, '', { empty: true, w: 220, h: 48 }).d(X + (iw - 220) / 2, y); y += 48 + 21;
      K.t('P.S.', X, y, FS, MUTE); sqDraw(K, X + 46, y + 12, iw * .55, 1); y += 24;
    } else {
      const pred = clean(m.pred), pre = clean(m.pre);
      const t = T(K, pred || clean(m.nazov) || 'Bez predmetu', iw, { fs: FT, min: 22, lines: 2, c: pred ? INK : MUTE }); t.d(X, y); y += t.h;
      if (pre) { K.t(one(pre, FP, iw), X, y + 5, FP, MUTE); y += 30; }
      y += 9; K.l([[X, y], [X + iw, y]], DIV, 1); y += 14;
      const img = where => { if (!m.obr || (m.obrKde || 'hore') !== where) return; const w2 = Math.min(iw, 415), h2 = Math.round(w2 * 9 / 16), x2 = X + (iw - w2) / 2; K.r(x2, y, w2, h2, 'beige'); K.l([[x2 + w2 * .3, y + h2 * .72], [x2 + w2 * .45, y + h2 * .45], [x2 + w2 * .58, y + h2 * .62], [x2 + w2 * .68, y + h2 * .5], [x2 + w2 * .8, y + h2 * .72]], INK, 1.8); K.dot(x2 + w2 * .7, y + h2 * .28, 10, 'gold'); const a = one(m.obrAlt, 13, w2 - 24); if (a) K.t(a, x2 + 12, y + h2 - 24, 13, INK); y += h2 + 18; };
      img('hore');
      const osl = clean(m.osl).replace(/\{meno\}|\*\|NAME\|\*/gi, '').replace(/[\s,]+$/, '').trim() || 'Ahoj';
      K.t(one(osl + ' {meno},', FB, iw), X, y, FB, INK); y += 35;
      const B = bloky(m.text); let used = 0; const MAXL = 16;
      for (const b of B) {
        if (used >= MAXL) break;
        const ind = b.k === 'li' ? 21 : 0, room = MAXL - used;
        let L = lines(b.t, FB, iw - ind, 0); const cut = L.length > room;
        if (cut) { L = L.slice(0, room); L[room - 1] = ell(L[room - 1], FB, iw - ind); }
        L.forEach((l, i) => {
          const yy = y + i * FB * LH;
          if (b.k === 'li' && !i) K.dot(X + 7, yy + FB * .62, 3, 'ink');
          K.t(l, X + ind, yy, FB, INK);
          if (b.k === 'h') K.l([[X + ind, yy + FB * 1.14], [X + ind + mw(l, FB), yy + FB * 1.12]], GOLD, 2.4);
        });
        y += L.length * FB * LH + 7; used += L.length;
        if (cut) break;
      }
      img('nad');
      const cta = m.cta && typeof m.cta === 'object' ? (Array.isArray(m.cta) ? m.cta[0] : m.cta) : { t: m.cta };
      const bt = btnB(K, cta && (cta.t || cta.label), { fs: FB, h: 48, min: 220, maxw: iw });
      if (bt) { y += 18 - 7; bt.d(X + (iw - bt.w) / 2, y); y += bt.h + 12; }
      const pod = T(K, m.pod, iw, { fs: 15, c: MUTE, max: 2, a: 'm' }); if (pod) { pod.d(X, y); y += pod.h + 9; }
      img('dole');
      const ps = clean(m.ps).replace(/^p\.\s?s\.?\s*/i, '');
      if (ps) { y += 9; const pt = T(K, 'P.S. ' + ps, iw - 36, { fs: FS, max: 4 }); const ph = pt.h + 25; K.r(X, y, iw, ph, 'beige'); pt.d(X + 18, y + 12.5); y += ph; }
    }
    const H = Math.ceil(y + 24);
    const base = K.mk('rectangle', 0, 0, W, H, { s: 'transparent', bg: IVORY, f: 'solid' }, { rg: 0, sw: 1 }), edge = K.mk('rectangle', 1, 1, W - 2, H - 2, 'line');
    K.els.unshift(base, edge);
    return { els: K.els, h: H, w: W };
  }

  // ---------- map pieces ----------
  function bubbles(list) {
    const L = arr(list).map(x => clean(typeof x === 'string' ? x : x && (x.t || x.n || x.name || x.label))).filter(Boolean);
    const K = Kit('bub|' + L.join('|')), bw = 260, bh = 92, gap = 34, m = 6;
    L.forEach((t, i) => {
      const y = m + i * (bh + gap); K.e(m, y, bw, bh, 'beige');
      const fs = shrink(t, 28, bw - 64, 14), s = one(t, fs, bw - 64);
      K.t(s, m + (bw - mw(s, fs)) / 2, y + (bh - fs * LH) / 2, fs, INK);
    });
    const w = bw + 2 * m, h = L.length ? L.length * (bh + gap) - gap + 2 * m : 0;
    if (h) K.els.unshift(K.mk('rectangle', 0, 0, w, h, { s: 'transparent', bg: 'transparent', f: 'solid' }, { rg: 0, sw: 1 }));   // exact bounds, room for the wobble
    return { els: K.els, w, h };
  }
  function note(src) {
    const s = Array.isArray(src) ? src.map(txt).join('\n') : txt(src);
    const K = Kit('note|' + s), fs = 20, L = lines(s, fs, 430, 10);
    const tw = Math.max(0, ...L.map(l => mw(l, fs))), w = Math.ceil(Math.max(160, tw + 48)), h = Math.ceil(Math.max(1, L.length) * fs * LH + 40);
    K.els.push(K.mk('rectangle', 0, 0, w, h, { s: 'transparent', bg: 'transparent', f: 'solid' }, { rg: 0, sw: 1 }));
    K.r(4, 4, w - 8, h - 8, 'beige');
    L.forEach((l, i) => K.t(l, 24, 20 + i * fs * LH, fs, INK));
    return { els: K.els, w, h };
  }

  // ---------- SVG with Virgil inside (an SVG used as an image cannot load fonts from outside) ----------
  let FONTP = null;
  function font() {
    if (FONTP) return FONTP;
    const seen = root.performance && root.performance.getEntriesByType ? root.performance.getEntriesByType('resource').map(e => e.name).filter(u => /\/Virgil[^/]*\.woff2(\?|$)/i.test(u)) : [];
    const base = String(root.EXCALIDRAW_ASSET_PATH || 'https://unpkg.com/@excalidraw/excalidraw@0.17.6/dist/').replace(/\/?$/, '/');
    const urls = seen.concat([base + 'excalidraw-assets/Virgil.woff2', 'https://unpkg.com/@excalidraw/excalidraw@0.17.6/dist/excalidraw-assets/Virgil.woff2']);
    FONTP = (async () => {
      for (const u of urls) {
        try {
          const r = await fetch(u); if (!r.ok) continue;
          const b = await r.blob();
          return await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).replace(/^data:[^;,]*/, 'data:font/woff2')); fr.onerror = no; fr.readAsDataURL(b); });
        } catch (e) { /* next */ }
      }
      throw new Error('Virgil.woff2 not reachable');
    })();
    FONTP.catch(() => { FONTP = null; });
    return FONTP;
  }
  async function svg(els, o) {
    o = o || {};
    const L = root.ExcalidrawLib, E = L.convertToExcalidrawElements(els, { regenerateIds: false });
    const node = await L.exportToSvg({ elements: E, files: null, exportPadding: 0,
      appState: { exportBackground: false, exportScale: 1, exportWithDarkMode: false, viewBackgroundColor: '#ffffff' } });
    const f = o.font === false ? null : await font().catch(() => null);
    const s = node.outerHTML.replace(/<style class="style-fonts">[\s\S]*?<\/style>/,
      f ? '<style class="style-fonts">@font-face{font-family:"Virgil";src:url(' + f + ') format("woff2");}</style>' : '');
    const vb = String(node.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    return { svg: s, w: vb[2], h: vb[3], x: vb[0], y: vb[1] };
  }
  function ready() {
    const d = root.document;
    return d && d.fonts && d.fonts.load ? d.fonts.load('20px Virgil').then(() => { MC.clear(); return true; }, () => false) : Promise.resolve(false);
  }
  try { if (root.document && root.document.fonts && !root.document.fonts.check('20px Virgil')) ready(); } catch (e) { /* only the rare canvas fallback needs it */ }

  root.CPEN = { v: VER, W, part, mail, bubbles, note, svg, font, ready, keys: Object.keys(LAYOUTS), layouts: k => (LAYOUTS[k] || []).slice(), _clean: clean, _mw: mw };
})(typeof window !== 'undefined' ? window : globalThis);
