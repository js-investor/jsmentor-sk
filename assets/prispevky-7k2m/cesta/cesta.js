/* cesta.js · Cesta zákazníka v Tabuli Štúdia obsahu (/prispevky-7k2m), jadro.
   Každá časť stránky a každý e-mail je jeden obrázok na tabuli: SVG s reálnym HTML a CSS časti (zmrazené pre šírku 1200 px),
   písma a obrázky vložené ako data URL. Vzhľad „Ceruzkou“ je ten istý typ prvku, súbor kreslí cesta-pen.js (window.CPEN).
   Súbory cp-* sa neukladajú (Štúdio ich v xSlim zahodí) a pri otvorení tabule sa znova nakreslia (window.xPartFill).
   Strážca (watch) po každej zmene: poradie a stĺpec stránky, veľkosť karty, kópie, pečiatky stavu, dni medzi e-mailmi.
   Nikdy nezapisuje do histórie; jedna akcia používateľa alebo API = jeden krok späť. Rozhranie: window.xCesta (API.md). */
(function () {
  'use strict';
  if (window.xCesta) return;
  const me = document.currentScript, V = (me && (/[?&]v=([^&#]+)/.exec(me.src) || [])[1]) || '1';
  const BASE = '/assets/prispevky-7k2m/cesta/', QV = '?v=' + encodeURIComponent(V), SITE = 'https://www.jsmentor.sk/';
  const VH = 900, K = 0.5, WD = 1200, COLW = WD * K, MAILPX = 640, MAILW = MAILPX * K, BAR = 46, PILL = 40, PGAP = 12, MGAP = 30, EMPTY = 280, GAP = 190;
  const INK = '#3f2e24', IVORY = '#fffcf7', GOLDF = '#d9b15c', MUTE = '#8a7968', GREEN = '#2a6647', LIGHT = '#f6ecdf';
  const STAV = { napad: ['Nápad', MUTE, 1], pisem: ['Píšem', INK, 0], claude: ['U Clauda', '#8a6a1f', 0], web: ['Na webe', GREEN, 0] };
  const MODES = ['mapa', 'web', 'mail'], MODEN = { mapa: 'Mapa', web: 'Web', mail: 'E-maily' };
  const LEAD = ['lead-hero', 'lead-prekoho', 'lead-program', 'lead-kniha', 'lead-referencie', 'lead-otazky', 'lead-zaver', 'lead-pata'];
  const KURZ = ['kurz-hero', 'kurz-kapitoly', 'kurz-cislo', 'kurz-plan', 'kurz-skore', 'kurz-pata'];
  const dakOrder = () => (((window.WPARTS || {}).pages || {}).dakujem || { parts: [] }).parts.map(x => x.k);
  const TPL = { lead: ['Lead stránka', () => LEAD], dakujem: ['Ďakovná', dakOrder], kurz: ['Stránka kurzu', () => KURZ], plan: ['Renta plán', () => ['kurz-plan', 'dk-spravy', 'kurz-pata']], kratka: ['Krátka stránka', () => ['lead-hero', 'lead-spravy']], prazdna: ['Prázdna stránka', () => []] };
  const PAGE = {   // nastavenia stránok z ich živých hlavičiek (title, description, og:image, robots)
    lead: { adresa: 'jsmentor.sk/renta2.0', viditelnost: 'skryta', titulok: 'Bezplatný kurz: doživotná renta 2 000 € | JS Mentor', popis: 'Dvojhodinový praktický kurz zadarmo. Zisti, ako si vybudovať doživotnú rentu 2 000 € mesačne vďaka pasívnemu investovaniu do ETF a dividendových akcií. Ivan Jašík, finančný poradca pod dohľadom NBS.', obrazok: '/assets/images/renta2/titulka-nekonecna-renta.jpg' },
    dak: { adresa: 'jsmentor.sk/renta/dakujem', viditelnost: 'skryta', titulok: 'Ďakujem, kurz je na ceste | JS Mentor', popis: 'Odkaz na kurz som ti práve poslal na e-mail. Ďalší krok je úvodný hovor: 30 minút, zadarmo, online.', obrazok: '/assets/images/jsmentor-biznis-portret-ivan-interier-svetlo.jpg' },
    kurz: { adresa: 'jsmentor.sk/renta2.0-kurz', viditelnost: 'skryta', titulok: 'Kurz: Ako si vybudovať doživotnú rentu 2.0 | JS Mentor', popis: 'Deväť kapitol a bonus, spolu 2 hodiny. Pozeraj po častiach a pokračuj tam, kde si skončil.', obrazok: '/assets/images/renta/kurz-2/kurz-og.60bb26c9.jpg' },
    mail: { nastroj: 'Ecomail', stitok: 'renta-kurz' }
  };
  // e-maily 4 až 9 z plánu série (PDF z 12. 11.): len téma, otázka čitateľa a hlavný krok; texty ešte nie sú
  const NAMETY = [['Dôkaz cez skutočný príbeh', 'Pomohlo to už niekomu v podobnej situácii?', 'Požiadať o Renta plán'], ['Odstránenie prekážok', 'Má konzultácia zmysel aj pre mňa?', 'Požiadať o Renta plán'],
    ['Osobná otázka (voliteľné)', 'Môžem sa najskôr opýtať na svoju situáciu?', 'Odpovedať na e-mail'], ['Ako pokračovať po videu Renta', 'Čo môžem robiť ďalej, keď ešte nechcem osobnú konzultáciu?', 'Pozrieť si ukážku z komunity'],
    ['Ako obsah komunity pomáha v praxi', 'Čo mi komunita prinesie oproti informáciám, ktoré nájdem zadarmo?', 'Vyskúšať ukážkovú analýzu alebo nástroj'], ['Pozvanie do komunity a jednoduchý začiatok', 'Čo presne získam, koľko to stojí a kde začnem?', 'Vstúpiť do komunity']];

  /* ---------- drobnosti ---------- */
  const api = () => (typeof xApi !== 'undefined' ? xApi : null), board = () => (typeof xBoard !== 'undefined' ? xBoard : null), Lib = () => window.ExcalidrawLib;
  const say = (t, u) => { try { toast(t, u); } catch (e) {} };
  const hush = t => { try { const o = document.getElementById('toast'), x = document.getElementById('toastT'); if (o && x && x.textContent === t) o.classList.remove('on'); } catch (e) {} };   // hotovo: správa „…“ zmizne hneď
  const nid = p => p + Math.random().toString(36).slice(2, 10);
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const has = v => v !== null && v !== undefined && v !== '' && isFinite(+v);
  const kartaDoc = (m, n) => {   // karta e-mailu na tabuli; bez zadaného dňa nepíše „hneď po prihlásení“, ale „deň doplníš“ (ako štítok nad ňou)
    const h = WMAIL.karta(m, { cislo: n, ukazka: !!m.ukazka, pata: false, w: MAILPX });
    return has(m && m.den) ? h : h.replace(/(<div class="wmk-tg">[\s\S]*?<span>(?:E-mail \d+ · )?)hneď po prihlásení(<\/span>)/, '$1deň doplníš$2');
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const xesc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const hesc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const b64 = s => { const u = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < u.length; i += 0x8000) o += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(o); };
  const hash = s => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
  const frames = n => new Promise(ok => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : ok()); f(); });
  const blobUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  const EV = {}; const onEv = (ev, cb) => { (EV[ev] = EV[ev] || []).push(cb); return () => { EV[ev] = (EV[ev] || []).filter(f => f !== cb); }; };
  const emit = (ev, d) => { let r; (EV[ev] || []).slice().forEach(f => { try { const x = f(d); if (x !== undefined) r = x; } catch (e) { console.error('xCesta ' + ev, e); } }); return r; };
  const T = { build: 0, fill: 0, open: 0 };   // časy v ms (testy a CORE.md)

  /* ---------- adresy z polí „Na inú adresu…“, „Po odoslaní“ a „Iná adresa…“: jedno pravidlo pre panel, kontroly a všetky exporty (Kolo 4) ---------- */
  const NOTLD = /^(?:html?|php|aspx?|jsp|pdf|jpe?g|png|gif|webp|avif|svg|txt|js|css|json|xml|mp[34]|mov|zip|docx?|xlsx?)$/i;   // „subor.pdf“ nie je doména
  function adresa(v) {   // → { k: druh, v: čo sa uloží a ukáže v poli, abs: čo ide von (Claude, Ecomail), ok: false = nevyzerá ako adresa }
    const t = String(v == null ? '' : v).trim(), R = (k, s, a, ok) => ({ k, v: s, abs: a == null ? s : a, ok: ok !== false }), W0 = SITE.slice(0, -1);
    if (!t) return R('prazdna', '');
    if (/^step:/.test(t)) return R('krok', t);
    if (t[0] === '#') return R('kotva', t, t, t.length > 1 && !/\s/.test(t));
    if (/^(?:https?:\/\/|mailto:|tel:)/i.test(t)) return R('adresa', t, t, !/\s/.test(t) && (/^(?:mailto|tel):\S/i.test(t) || /^https?:\/\/[^\/?#]+\.[^\/?#]+/i.test(t)));
    if (/\s/.test(t)) return R('zla', t, t, false);
    const j = /^(?:www\.)?jsmentor\.sk(?=$|[\/?#])/i.exec(t);
    if (j) { const r = t.slice(j[0].length); return R('web', W0 + (r[0] === '/' ? r : '/' + r)); }
    if (/^\/\/[^\/]/.test(t)) return adresa('https:' + t);
    if (t[0] === '/') return R('web', t, W0 + t);   // cesta na webe: v poli ostane, von ide plná adresa
    const host = /^([\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+(\p{L}{2,24})(?::\d{1,5})?$/u.exec(t.split(/[\/?#]/)[0]);
    if (host && !NOTLD.test(host[2])) return R('adresa', 'https://' + t);
    return R('zla', t, t, false);
  }
  function linkP(key, p, abs) {   // tlačidlá časti (aj v zoznamoch): adresa podľa adresa(); abs = plná adresa (export, náhľad)
    const P = (window.WPARTS && WPARTS.parts[key]) || null; if (!P || !p || typeof p !== 'object') return p; let q = p;
    const fix = b => { if (!b || typeof b !== 'object' || typeof b.to !== 'string' || !b.to) return b; const a = adresa(b.to), n = abs ? a.abs : a.v; return n === b.to ? b : Object.assign({}, b, { to: n }); };
    (P.fields || []).forEach(f => {
      if (f.t === 'button') { const b = fix(p[f.id]); if (b !== p[f.id]) { if (q === p) q = Object.assign({}, p); q[f.id] = b; } return; }
      if (f.t !== 'list' || !Array.isArray(p[f.id])) return; const B = (f.items || []).filter(s => s.t === 'button').map(s => s.id); if (!B.length) return; let ch = false;
      const L = p[f.id].map(r => { if (!r || typeof r !== 'object') return r; let o = r; B.forEach(id => { const b = fix(r[id]); if (b !== r[id]) { if (o === r) o = Object.assign({}, r); o[id] = b; ch = true; } }); return o; });
      if (ch) { if (q === p) q = Object.assign({}, p); q[f.id] = L; } });
    return q;
  }

  /* ---------- načítanie súrodencov ---------- */
  const load = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = BASE + f + QV; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(f)); }; document.head.appendChild(s); });
  let KAT = { fotky: [], videa: [], recenzie: [] }, uiP = null;
  const ready = (async () => {
    const W = window.WPARTS, L = [];
    if (!W || !W.parts || !W.parts['dk-uvod']) L.push(load('parts-dakujem.js'));
    if (!W || !W.parts || !W.parts['lead-hero']) L.push(load('parts-lead-kurz.js'));
    if (!window.WMAIL) L.push(load('mail.js'));
    const pen = window.CPEN ? null : load('cesta-pen.js').catch(() => null);
    const kat = fetch(BASE + 'katalog.json' + QV).then(r => (r.ok ? r.json() : null)).catch(() => null);
    await Promise.all(L); await pen; KAT = (await kat) || KAT; await taintP; return true;
  })();
  ready.catch(e => console.error('xCesta: knižnice sa nenačítali', e));

  /* ---------- diely: polia, predvolené hodnoty, formuláre ---------- */
  const PART = k => (window.WPARTS && WPARTS.parts[k]) || null;
  const defs = k => { try { return WPARTS.defaults(k); } catch (e) { return {}; } };
  const full = (k, p) => Object.assign(defs(k), clone(p) || {});
  const diff = (k, p) => { const d = defs(k), o = {}; for (const f in p || {}) if (JSON.stringify(p[f]) !== JSON.stringify(d[f])) o[f] = clone(p[f]); return o; };
  const normO = (k, o) => { const P = PART(k) || { layouts: [] }; return Object.assign({ layout: ((P.layouts || [])[0] || {}).id || '', dark: !!P.dark, bg: '' }, o || {}); };
  const FORMK = new Map();
  const hasForm = k => { if (!FORMK.has(k)) { let h = ''; try { h = PART(k).html(defs(k), normO(k)); } catch (e) {} FORMK.set(k, /<input/.test(h) && /type="email"|tvoj@|@email|<input[^>]*placeholder="[^"]*e-?mail/i.test(h)); } return FORMK.get(k); };   // formulár = časť s poľom na e-mail
  const defForm = (k, next) => (!hasForm(k) ? null : (PART(k) || {}).src === 'lead' ? { akcia: 'ecomail', stitok: 'renta-kurz', dalej: next || '' } : { akcia: 'formspree', formspree: 'xykqednp', komu: 'Ivanovi na e-mail' });
  const libSig = new Map(); const sigOf = k => { if (!libSig.has(k)) { const P = PART(k); libSig.set(k, P ? (WPARTS.css[P.src] || '').length + '.' + String(P.html).length : 'x'); } return libSig.get(k); };
  const penV = () => (window.CPEN ? String(window.CPEN.v || 1) : 'fb');

  /* ---------- kreslenie: SVG s reálnym HTML, CSS a vloženými súbormi ---------- */
  const urlMem = new Map(), FMIME = { otf: 'font/otf', ttf: 'font/ttf', woff: 'font/woff', woff2: 'font/woff2' };
  const XASSET = 'https://unpkg.com/@excalidraw/excalidraw@0.17.6/dist/';   // balík Excalidraw, z ktorého Štúdio už berie tabuľu (písmo Virgil pre Ceruzkou)
  const readable = u => {   // obrázok sa číta len z vlastného webu (a z Vimea); cudzia adresa by v konzole nechala chybu CORS, karta ukáže pokojné miesto
    try { const q = new URL(u, location.href); if (q.protocol === 'blob:' || q.origin === location.origin) return q.href;
      if (/^(www\.)?jsmentor\.sk$/i.test(q.hostname)) return (/(^|\.)jsmentor\.sk$/i.test(location.hostname) ? location.origin : 'https://www.jsmentor.sk') + q.pathname + q.search;
      if (/(^|\.)vimeocdn\.com$/i.test(q.hostname)) return q.href;
      if (q.href.startsWith(XASSET)) return q.href; } catch (e) {}
    return null;
  };
  const toData = u => {
    const v = readable(u); if (!v) return Promise.reject(new Error('cudzí obrázok ' + u));
    if (!urlMem.has(u)) urlMem.set(u, fetch(v, { credentials: 'same-origin' }).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.blob(); }).then(blobUrl)
      .then(d => { const ext = (u.split('?')[0].split('.').pop() || '').toLowerCase(); return FMIME[ext] ? d.replace(/^data:[^;,]*/, 'data:' + FMIME[ext]) : d; }));
    return urlMem.get(u);
  };
  let runN = 0; const runQ = [];
  const limit = fn => new Promise((ok, no) => { runQ.push([fn, ok, no]); pump(); });
  function pump() { while (runN < 3 && runQ.length) { const [fn, ok, no] = runQ.shift(); runN++; Promise.resolve().then(fn).then(ok, no).finally(() => { runN--; pump(); }); } }
  function frameLoad(doc, w, hpx) {   // skrytý rámik v tom istom pôvode, presne v šírke rozloženia (media queries a vw sedia)
    return new Promise((ok, no) => {
      const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-40000px;top:0;border:0;opacity:0;pointer-events:none;width:' + w + 'px;height:' + (hpx || VH) + 'px';
      const t = setTimeout(() => { f.remove(); no(new Error('frame timeout')); }, 25000);
      f.onload = async () => {
        try {
          const d = f.contentDocument; if (d.body) d.body.getBoundingClientRect();
          await Promise.all([...d.images].map(i => (i.complete ? 0 : new Promise(r => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); setTimeout(r, 12000); }))));
          await Promise.all([...d.images].map(i => (i.decode ? i.decode().catch(() => 0) : 0)));
          if (d.fonts) { await d.fonts.ready; await Promise.all([...d.fonts].filter(x => x.status === 'loading').map(x => x.loaded.catch(() => 0))); }
          await frames(2); if (d.fonts) await d.fonts.ready; clearTimeout(t); ok(f);
        } catch (e) { clearTimeout(t); f.remove(); no(e); }
      };
      f.srcdoc = doc; document.body.appendChild(f);
    });
  }
  const freezeIn = (win, css, w) => {   // @media podľa šírky w: platné sa rozbalia, ostatné preč; vw a vh na px (mimo url())
    const mm = q => { try { return win.matchMedia(q).matches; } catch (e) { return false; } }, sh = new CSSStyleSheet(); sh.replaceSync(css.replace(/@import[^;]+;/g, ''));
    const walk = rules => [...rules].map(r => (r instanceof CSSMediaRule ? (mm(r.media.mediaText) ? walk(r.cssRules) : '') : r.cssText)).join('\n'), hh = win.innerHeight || VH;
    return walk(sh.cssRules).replace(/url\([^)]*\)|(-?\d*\.?\d+)(vw|[sdl]?vh)\b/g, (x, n, u) => (n === undefined ? x : +(n * (u === 'vw' ? w : hh) / 100).toFixed(3) + 'px'));
  };
  const adapt = (css, tail) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[{}]\s*|,\s*)(:root|html|body)(?=[\s{.,:#\[>+~])/g, '$1.x-body') + (tail || '');
  const cssMem = new Map();
  function cssFrozen(src, w) {
    const k = src + '|' + w; if (!cssMem.has(k)) cssMem.set(k, frameLoad('<!doctype html><html><head></head><body></body></html>', w, 400).then(f => { try { return adapt(freezeIn(f.contentWindow, WPARTS.css[src] || '', w)); } finally { f.remove(); } }));
    return cssMem.get(k);
  }
  const faceKey = (fam, wt, st) => { wt = String(wt || '').trim().replace(/\s+/g, ' '); return (String(fam).replace(/["']/g, '').trim() + ' ' + ({ normal: '400', bold: '700' }[wt] || wt || '400') + ' ' + (st || 'normal')).toLowerCase(); };
  function dropFaces(css, used) {   // len rezy písma, ktoré časť naozaj použila (ušetrí stovky kB na časť)
    if (!used || !used.size) return css;
    return css.replace(/@font-face\s*\{[^}]*\}/g, r => { const fam = (/font-family:\s*["']?([^;"']+)/.exec(r) || [])[1], wt = ((/font-weight:\s*([^;}]+)/.exec(r) || [])[1] || '').trim().replace(/\s+/g, ' '), st = (/font-style:\s*(\w+)/.exec(r) || [])[1];
      return !fam || used.has(faceKey(fam, wt, st)) ? r : ''; });
  }
  async function inlineUrls(css, base) {   // url() na súbory webu a písma → data URL; čo sa nedá načítať, ostane (obrázok vtedy chýba)
    const re = /url\(\s*(['"]?)((?:https?:)?\/[^'")\s]*)\1\s*\)/g, urls = [...new Set([...css.matchAll(re)].map(m => m[2]))], map = {};
    await Promise.all(urls.map(async u => { try { map[u] = await toData(new URL(u, base).href); } catch (e) {} }));
    return css.replace(re, (m, q, u) => (map[u] ? 'url("' + map[u] + '")' : m));
  }
  async function inlineImgs(liveImgs, copies) {
    await Promise.all(copies.map(async (im, i) => {
      const li = liveImgs[i], u = (li && (li.currentSrc || li.src)) || im.getAttribute('src') || ''; im.removeAttribute('srcset'); im.removeAttribute('sizes'); im.removeAttribute('loading');
      if (!u || /^data:/.test(u)) return;
      try { im.setAttribute('src', await toData(u)); } catch (e) {   // obrázok, ktorý sa nedá prečítať: ostane jeho miesto
        const r = li ? li.getBoundingClientRect() : { width: 200, height: 120 }, ph = im.ownerDocument.createElement('div');
        ph.setAttribute('style', 'width:' + Math.round(r.width) + 'px;height:' + Math.round(r.height) + 'px;background:#e9e1d4;border-radius:8px;display:inline-block'); im.replaceWith(ph); }
    }));
  }
  async function inlineSvgImgs(root) {   // obrázky vnútri grafu (<image href>, napr. ikonky fáz): obrázok na tabuli nesmie odkazovať von, inak sa nenakreslia
    const XL = 'http://www.w3.org/1999/xlink';
    await Promise.all([...root.querySelectorAll('image')].map(async im => {
      const u = im.getAttribute('href') || im.getAttributeNS(XL, 'href') || ''; if (!u || /^data:/.test(u)) return;
      try { im.setAttribute('href', await toData(u)); if (im.hasAttributeNS(XL, 'href')) im.removeAttributeNS(XL, 'href'); } catch (e) { im.remove(); }
    }));
  }
  const svgDoc = (w, h, css, inner) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><foreignObject x="0" y="0" width="' + w + '" height="' + h + '">'
    + '<div xmlns="http://www.w3.org/1999/xhtml" class="x-html" style="width:' + w + 'px;height:' + h + 'px;overflow:hidden"><style>' + xesc(css) + '</style>' + inner + '</div></foreignObject></svg>';
  const svgUrl = s => 'data:image/svg+xml;base64,' + b64(s);
  /* vlastné nahraté fotky (cesta-ui.js): v poli je 'ceu:<x>', súbor 'ceu-<x>' je malý obrázok na tabuli (pás Tvoje fotky vedľa stĺpca stránky) */
  const UPF = new Map();
  const upData = x => { const id = 'ceu-' + x; if (UPF.has(id)) return UPF.get(id); const A = api(), f = A && A.getFiles()[id]; return f && f.dataURL ? f.dataURL : ''; };
  const resolveUp = v => (typeof v === 'string' ? (/^ceu:/.test(v) ? upData(v.slice(4)) : v) : Array.isArray(v) ? v.map(resolveUp) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveUp(x)])) : v);
  const nbNum = x => x.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').replace(/(\d) (?=(?:€|%|EUR|eur)(?![A-Za-z]))/g, '$1\u00a0');   // 3 500 000 €, 5 %, 2 000 EUR v jednom riadku
  function fixHl(p, key) {   // čísla ako 2 000 € alebo 5 % sa nerozdelia na dva riadky (každé textové pole) a zlaté slová sa nájdu aj s inými medzerami (pevná z predvoľby, obyčajná z klávesnice)
    if (!p || typeof p !== 'object') return p;
    const P = key ? PART(key) : null, isT = f => f.t === 'text' || f.t === 'area'; let q = p; const put = (k, v) => { if (q === p) q = Object.assign({}, p); q[k] = v; };
    ((P && P.fields) || []).forEach(f => { if (f.id === 'h' || f.id === 'hl') return;
      if (isT(f) && typeof p[f.id] === 'string') { const v = nbNum(p[f.id]); if (v !== p[f.id]) put(f.id, v); }
      else if (f.t === 'list' && Array.isArray(p[f.id])) { const T = (f.items || []).filter(isT).map(x => x.id); if (!T.length) return; let ch = false;
        const L = p[f.id].map(r => { if (!r || typeof r !== 'object') return r; let o = r; T.forEach(id => { if (typeof r[id] === 'string') { const v = nbNum(r[id]); if (v !== r[id]) { if (o === r) o = Object.assign({}, r); o[id] = v; ch = true; } } }); return o; });
        if (ch) put(f.id, L); } });
    if (typeof q.h !== 'string') return q;
    const nb = nbNum; let h = nb(q.h), hl = typeof q.hl === 'string' ? nb(q.hl) : q.hl;
    if (typeof hl === 'string' && hl.trim() && h.indexOf(hl) < 0) {
      const sp = '[\\s\\u00a0\\u202f\\u2060]+', bits = hl.replace(/\u2060/g, '').trim().split(/[\s\u00a0\u202f]+/).filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      const m = bits.length ? new RegExp(bits.join(sp)).exec(h) || new RegExp(bits.join(sp), 'i').exec(h) : null; if (m) hl = m[0];
    }
    return h === q.h && hl === q.hl ? q : Object.assign({}, q, { h, hl });
  }
  async function webSvg(key, p, o, w) {   // časť stránky ako na webe: { dataURL, w, h (px) }
    const P = PART(key); if (!P) throw new Error('part ' + key);
    const doc = WPARTS.doc(key, fixHl(resolveUp(p), key), o).replace(/\sloading=(["'])lazy\1/gi, ''), f = await frameLoad(doc, w);
    try {
      const d = f.contentDocument, b = d.body, bt = b.getBoundingClientRect().top, kids = [...b.children].filter(e => !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName) && !/^(fixed|absolute)$/.test(f.contentWindow.getComputedStyle(e).position)).map(e => e.getBoundingClientRect()).filter(r => r.height > 0);
      const h = Math.max(20, kids.length ? Math.floor(Math.max(...kids.map(r => r.bottom)) - bt + 0.02) : Math.ceil(Math.max(b.scrollHeight, b.getBoundingClientRect().height)));   // dolu zaokrúhlené: posledný riadok obrázka je celý z pozadia časti, medzi dvoma tmavými časťami nebude svetlá čiara
      const used = new Set([...(d.fonts || [])].filter(x => x.status === 'loaded').map(x => faceKey(x.family, x.weight, x.style)));
      const wrap = d.createElement('div'); wrap.className = ('x-body ' + (b.className || '')).trim(); [...b.childNodes].forEach(n => wrap.appendChild(n.cloneNode(true)));
      wrap.querySelectorAll('source, script, noscript').forEach(n => n.remove());
      await inlineImgs([...b.querySelectorAll('img')].filter(i => !i.closest('noscript, script')), [...wrap.querySelectorAll('img')]);
      await inlineSvgImgs(wrap);
      for (const el of wrap.querySelectorAll('[style*="url("]')) el.setAttribute('style', await inlineUrls(el.getAttribute('style'), SITE));
      const css = await inlineUrls(dropFaces(await cssFrozen(P.src, w), used), SITE);
      return { dataURL: svgUrl(svgDoc(w, h, css, new XMLSerializer().serializeToString(wrap))), w, h };
    } finally { f.remove(); }
  }
  async function cardSvg(doc, fw) {   // karta e-mailu (alebo námetu) z HTML dokumentu: zmeria .wmk, CSS zmrazí v tom istom rámiku
    const f = await frameLoad(doc.replace(/\sloading=(["'])lazy\1/gi, ''), fw, 1600);
    try {
      const d = f.contentDocument, card = d.querySelector('.wmk') || d.body.firstElementChild, r = card.getBoundingClientRect(), W = Math.ceil(r.width), H = Math.ceil(r.height);
      const css = adapt(freezeIn(f.contentWindow, [...d.querySelectorAll('style')].map(s => s.textContent).join('\n'), fw), '.x-body{background:transparent!important;margin:0!important;padding:0!important}');
      const wrap = d.createElement('div'); wrap.className = ('x-body ' + (d.body.className || '')).trim(); wrap.appendChild(card.cloneNode(true));
      const tw = d.createTreeWalker(wrap, NodeFilter.SHOW_COMMENT), dead = []; while (tw.nextNode()) dead.push(tw.currentNode); dead.forEach(n => n.remove());
      await inlineImgs([...card.querySelectorAll('img')], [...wrap.querySelectorAll('img')]);
      await inlineSvgImgs(wrap);
      return { dataURL: svgUrl(svgDoc(W, H, await inlineUrls(css, SITE), new XMLSerializer().serializeToString(wrap))), w: W, h: H };
    } finally { f.remove(); }
  }
  const NCSS = '.wmk-b{margin:0;padding:0;background:transparent}.wmk{box-sizing:border-box;width:640px;background:#fffdf9;border:1.5px dashed #c9bba9;border-radius:18px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Arial,sans-serif;color:#2c241e;-webkit-font-smoothing:antialiased}'
    + '.wmk-h{display:flex;gap:14px;align-items:flex-start;padding:18px 22px 16px;border-bottom:1px solid rgba(63,46,36,.12)}.wmk-av{flex:none;width:46px;height:46px;border-radius:50%;background:#3f2e24;color:#f6ecdf;font-weight:600;font-size:16px;line-height:46px;text-align:center}'
    + '.wmk-m{flex:1;min-width:0}.wmk-r{display:flex;align-items:center;justify-content:space-between;gap:12px}.wmk-od{font-weight:600;font-size:16px}.wmk-tg{display:flex;gap:6px}.wmk-tg span{font-weight:600;font-size:12.5px;line-height:1;color:#5a4a3d;background:#f1e9dc;border-radius:8px;padding:6px 9px 5px;white-space:nowrap}'
    + '.wmk-tg .nm{background:#fffdf9;box-shadow:inset 0 0 0 1px #b5a08a}.wmk-pred{margin-top:5px;font-weight:700;font-size:21px;line-height:1.25}.wmk-pre{margin-top:3px;font-size:16px;line-height:1.35;color:#8a7968}'
    + '.nm-b{padding:18px 22px 22px}.nm-l{margin:0 0 4px;font-weight:600;font-size:13px;color:#8a7968}.nm-t{margin:0 0 14px;font-size:17px;line-height:1.45}.nm-t:last-child{margin:0}';
  const namDoc = (m, n) => '<!doctype html><html lang="sk"><head><meta charset="utf-8"><style>' + NCSS + '</style></head><body class="wmk-b"><div class="wmk"><div class="wmk-h"><div class="wmk-av">IJ</div><div class="wmk-m"><div class="wmk-r"><div class="wmk-od">Ivan Jašík</div><div class="wmk-tg"><span class="nm">Námet</span><span>E-mail ' + n + (has(m.den) ? ' · deň ' + (+m.den) : '') + '</span></div></div>'
    + '<div class="wmk-pred">' + hesc(m.nazov || m.pred || 'Nový e-mail') + '</div><div class="wmk-pre">Text ešte nie je napísaný</div></div></div><div class="nm-b">'
    + (m.otazka ? '<p class="nm-l">Otázka čitateľa</p><p class="nm-t">' + hesc(m.otazka) + '</p>' : '') + (m.krok ? '<p class="nm-l">Hlavný krok</p><p class="nm-t">' + hesc(m.krok) + '</p>' : '') + '</div></div></body></html>';
  let penFonts = null;
  function penFontCss() {   // písma tabule pre obrázok Ceruzkou: Virgil, Helvetica (u nás Matter) a Cascadia (u nás Calvino)
    if (!penFonts) { const xb = (window.EXCALIDRAW_ASSET_PATH || XASSET) + 'excalidraw-assets/Virgil.woff2';
      penFonts = Promise.all([[xb, 'Virgil', 'woff2'], ['/assets/fonts/matter/Matter-Medium.ttf', 'Helvetica', 'truetype'], ['/assets/fonts/calvino/Calvino-Bold.otf', 'Cascadia', 'opentype']]
        .map(([u, fam, fmt]) => toData(new URL(u, location.origin).href).then(d => '@font-face{font-family:"' + fam + '";src:url("' + d + '") format("' + fmt + '")}')
          .catch(e => { console.warn('xCesta: písmo ' + fam + ' sa do obrázka Ceruzkou nevložilo', u, e && e.message); return ''; }))).then(a => a.join('')); }
    return penFonts;
  }
  async function penSvg(sk, w, h) {   // kostra prvkov (box w × h od 0,0) → SVG Ceruzkou
    const L = Lib(), els = L.convertToExcalidrawElements([{ type: 'rectangle', x: 0, y: 0, width: w, height: h, strokeColor: 'transparent', backgroundColor: 'transparent', roughness: 0 }].concat(sk), { regenerateIds: true });
    const svg = await L.exportToSvg({ elements: els, files: null, appState: { exportBackground: false, viewBackgroundColor: 'transparent', exportWithDarkMode: false }, exportPadding: 0 });
    svg.querySelectorAll('style.style-fonts, style').forEach(s => { if (/@font-face/.test(s.textContent)) s.remove(); });
    let s = new XMLSerializer().serializeToString(svg); const fc = await penFontCss();
    s = s.replace(/(<svg[^>]*>)/, '$1<defs><style>' + xesc(fc) + '</style></defs>');
    return { dataURL: svgUrl(s), w, h };
  }
  const plain = v => String(v == null ? '' : typeof v === 'object' ? (v.label || v.t || v.title || '') : v).replace(/\*\*|\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();
  function penFallback(title, lines, w) {   // keď cesta-pen.js chýba: jednoduchá skica s názvom a prvými textami
    const sk = [], fs = w > 400 ? 30 : 24, ls = w > 400 ? 21 : 17; let y = 26;
    sk.push({ type: 'text', x: 26, y, text: title, fontSize: fs, fontFamily: 1, strokeColor: INK }); y += fs * 1.5 + 10;
    lines.filter(Boolean).slice(0, 5).forEach(t => { const tt = t.length > 46 ? t.slice(0, 45) + '…' : t; sk.push({ type: 'text', x: 26, y, text: tt, fontSize: ls, fontFamily: 1, strokeColor: MUTE }); y += ls * 1.6; });
    const h = Math.max(160, y + 24); sk.unshift({ type: 'rectangle', x: 2, y: 2, width: w - 4, height: h - 4, strokeColor: INK, backgroundColor: IVORY, fillStyle: 'solid', strokeWidth: 2, roughness: 1, roundness: { type: 3 } });
    return { els: sk, h };
  }
  const failSvg = (w, h, t) => ({ dataURL: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><rect x="2" y="2" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="14" fill="#fffcf7" stroke="#b5a08a" stroke-width="2" stroke-dasharray="8 8"/><text x="' + w / 2 + '" y="' + h / 2 + '" text-anchor="middle" font-family="Arial,sans-serif" font-size="' + Math.round(w / 26) + '" fill="#8a7968">' + hesc(t) + '</text></svg>'), w, h });

  /* ---------- položky: popis → súbor cp-<hash> (pamäť na celé sedenie) ---------- */
  const RM = new Map(), RD = new Map();
  const descPart = cd => ({ kind: 'part', key: cd.key, p: full(cd.key, cd.p), o: normO(cd.key, cd.o), look: cd.look === 'pen' ? 'pen' : 'web', w: cd.w === 390 ? 390 : WD });
  const descMail = (cd, n, kedy) => { const pen = cd.look === 'pen'; return { kind: 'mail', m: clone(cd.m) || {}, n: n || 1, look: pen ? 'pen' : 'web', kedy: pen ? kedy || '' : '' }; };
  const fidOf = d => 'cp-' + hash(JSON.stringify([V, d.kind === 'part' ? sigOf(d.key) : (window.WMAIL || {}).v, d.look === 'pen' ? penV() : '', d]));
  async function draw(d) {
    if (d.kind === 'part') {
      if (d.look === 'pen') { const P = PART(d.key) || {}; let r = null; try { if (window.CPEN && CPEN.part) r = CPEN.part(d.key, d.p, d.o); } catch (e) { console.error('CPEN.part', e); }
        if (!r || !r.els) r = penFallback(P.n || d.key, (P.fields || []).filter(f => f.t === 'text' || f.t === 'area').map(f => plain(d.p[f.id])).filter(Boolean), COLW);
        return Object.assign(await penSvg(r.els, COLW, Math.max(40, Math.round(r.h))), { hc: null }); }
      const r = await webSvg(d.key, d.p, d.o, d.w); return { dataURL: r.dataURL, w: r.w * K, h: r.h * K, hc: r.h };
    }
    const m = d.m || {};
    if (d.look === 'pen') { let r = null; try { if (window.CPEN && CPEN.mail) r = CPEN.mail(m, { n: d.n, kedy: d.kedy, namet: !!m.namet }); } catch (e) { console.error('CPEN.mail', e); }
      if (!r || !r.els) r = penFallback((m.namet ? 'Námet: ' : 'E-mail ' + d.n + ': ') + (m.pred || m.nazov || ''), [m.pre, m.otazka, plain(m.text).slice(0, 120), m.cta && m.cta.t].map(plain), COLW);
      const s = await penSvg(r.els, COLW, Math.max(40, Math.round(r.h))); return { dataURL: s.dataURL, w: MAILW, h: s.h * MAILW / COLW, hc: null }; }
    const r = await cardSvg(m.namet ? namDoc(m, d.n) : kartaDoc(m, d.n), MAILPX + 40);
    return { dataURL: r.dataURL, w: r.w * K, h: r.h * K, hc: r.h };
  }
  function want(d) {
    const fid = fidOf(d);
    if (!RM.has(fid)) RM.set(fid, limit(() => draw(d)).catch(e => { console.error('xCesta: kreslenie', d.kind, d.key || '', e); return d.kind === 'part' ? failSvg(COLW, 300, 'Túto časť sa nepodarilo nakresliť') : failSvg(MAILW, 200, 'E-mail sa nepodarilo nakresliť'); })
      .then(r => { r.mime = 'image/svg+xml'; RD.set(fid, r); return r; }));
    return { fid, p: RM.get(fid) };
  }
  const fileOf = (id, r) => ({ id, dataURL: r.dataURL, mimeType: r.mime || 'image/svg+xml', created: Date.now() });
  function addFile(fid, r) { const A = api(); if (!A || !r) return; const F = A.getFiles(); if (!F[fid]) A.addFiles([fileOf(fid, r)]); }

  /* ---------- pamäť: každá úprava časti vyrobí nový obrázok cp-*. Staré, ktoré už žiadny prvok nepoužíva, sa po chvíli pokoja zahodia
     (zo súborov tabule, z pamäte obrázkov aj z vykreslení). Späť ich podľa potreby nakreslí znova z customData. ---------- */
  let pruneT = 0;
  const appOf = () => { try { const el = document.querySelector('#xb .excalidraw'); const k = el && Object.keys(el).find(q => q.startsWith('__reactFiber$')); let f = k && el[k];
    for (let i = 0; f && i < 80; i++, f = f.return) if (f.stateNode && f.stateNode.imageCache instanceof Map && f.stateNode.files) return f.stateNode; } catch (e) {} return null; };
  function prune() {
    pruneT = 0; const A = api(); if (!A || !mounted || swapped) return;
    const st = A.getAppState(); if (runN + runQ.length || st.openDialog || st.editingElement) return schedPrune();
    const used = new Set(); A.getSceneElementsIncludingDeleted().forEach(e => { if (e.fileId) used.add(e.fileId); });
    const F = A.getFiles(), app = appOf(); let n = 0;
    Object.keys(F).forEach(id => { if (/^cp-/.test(id) && !used.has(id)) { delete F[id]; n++; try { if (app) app.imageCache.delete(id); } catch (e) {} } });
    const old = [...RD.keys()].filter(id => !used.has(id)); old.slice(0, Math.max(0, old.length - 12)).forEach(id => { RD.delete(id); RM.delete(id); });   // posledných 12 ostáva pre rýchle Späť
    if (n) emit('prune', { n });
  }
  const schedPrune = () => { clearTimeout(pruneT); pruneT = setTimeout(prune, 6000); };

  /* ---------- Safari a iPhone (WebKit): časť ako na webe je SVG s foreignObject a také SVG „zašpiní“ plátno, čítanie späť (PNG, PDF,
     náhľad tabule, Poslať Claudovi) by zlyhalo. Pri exporte sa preto časti a e-maily nakreslia ceruzkou (čisté SVG) v rozmere prvku.
     V prehliadači, ktorý plátno nešpiní (Chrome), sa nič nemení. ---------- */
  let TAINT = false, TNOTE = 0, swapped = null;
  const taintP = (async () => {   // skúška: malé SVG s foreignObject do plátna a späť
    try { const img = new Image(); img.src = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><foreignObject width="4" height="4"><div xmlns="http://www.w3.org/1999/xhtml" style="width:4px;height:4px;background:#fff"></div></foreignObject></svg>');
      await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 4; c.getContext('2d').drawImage(img, 0, 0); c.toDataURL(); return false; }
    catch (e) { return !!(e && e.name === 'SecurityError'); }
  })().then(t => { TAINT = t; if (t) { wrapLib(); libWait(); } return t; });
  const svgText = u => { const i = u.indexOf(','), meta = u.slice(0, i), body = u.slice(i + 1); return /;base64/i.test(meta) ? new TextDecoder().decode(Uint8Array.from(atob(body), c => c.charCodeAt(0))) : decodeURIComponent(body); };
  function fitSvg(u, w, h) {   // ceruzkové SVG v rozmere prvku: bez skreslenia, zarovnané hore
    try { return svgUrl(svgText(u).replace(/<svg\b[^>]*>/, t => t.replace(/\s(?:width|height|preserveAspectRatio)="[^"]*"/g, '').replace(/^<svg/, '<svg width="' + Math.round(w) + '" height="' + Math.round(h) + '" preserveAspectRatio="xMidYMin meet"'))); } catch (e) { return null; }
  }
  function mailPos(live) {   // poradie e-mailov v stĺpci a text dňa (ceruzková karta ich má)
    const ms = new Map(), pos = new Map(); live.forEach(e => { const it = itemOf(e); if (it && it.kind === 'mail') { if (!ms.has(it.cd.sid)) ms.set(it.cd.sid, []); ms.get(it.cd.sid).push(e); } });
    ms.forEach(L => { L.sort((a, b) => a.y - b.y); let prev; L.forEach((e, i) => { const d = e.customData.mail.m && e.customData.mail.m.den; pos.set(e.id, [i + 1, pillText(d, prev, i + 1)]); if (has(d)) prev = d; }); });
    return pos;
  }
  const SAFE = new Map(), SAFER = new Map();   // súbor|rozmer → ceruzková náhrada (sľub a hotové dataURL)
  function safeOne(e, pos) {
    const it = itemOf(e); if (!it || it.cd.look === 'pen') return null; const k = e.fileId + '|' + Math.round(e.width) + 'x' + Math.round(e.height);
    if (!SAFE.has(k)) { const ps = pos.get(e.id) || [1, ''], cd = Object.assign({}, it.cd, { look: 'pen' });
      SAFE.set(k, want(it.kind === 'part' ? descPart(cd) : descMail(cd, ps[0], ps[1])).p.then(r => { const u = fitSvg(r.dataURL, e.width, e.height); if (u && SAFE.has(k)) SAFER.set(k, u); return u; }).catch(() => null));
      while (SAFE.size > 300) { const k0 = SAFE.keys().next().value; SAFE.delete(k0); SAFER.delete(k0); } }
    return { k, p: SAFE.get(k) };
  }
  async function safeFiles(elements, files) {   // súbory na export: časti ako na webe nahradí ceruzkou (len keď prehliadač plátno špiní)
    if (!files || !(await taintP)) return { files, n: 0 }; const live = (elements || []).filter(e => e && !e.isDeleted && /^cp-/.test(e.fileId || '') && files[e.fileId]); if (!live.length) return { files, n: 0 };
    await ready; const pos = mailPos(live), out = Object.assign({}, files); let n = 0;
    await Promise.all(live.map(async e => { const s2 = safeOne(e, pos); if (!s2) return; const u = await s2.p; if (u) { out[e.fileId] = Object.assign({}, files[e.fileId], { dataURL: u, mimeType: 'image/svg+xml' }); n++; } }));
    return { files: out, n };
  }
  const taintNote = () => { if (Date.now() - TNOTE < 20000) return; TNOTE = Date.now(); if (emit('taint') === true) return;   // okno Poslať Claudovi ukáže vetu u seba, hláška by zakryla jeho tlačidlá
    try { toast('Tento prehliadač nevie uložiť časti ako na webe. V súbore sú nakreslené ceruzkou.'); clearTimeout(toastT); toastT = setTimeout(() => { const o = document.getElementById('toast'); if (o) o.classList.remove('on'); }, 6000); } catch (e) {} };
  function wrapLib() {   // exporty Štúdia aj cesty (exportToCanvas, exportToBlob, exportToSvg) dostanú bezpečné súbory
    const O = window.ExcalidrawLib; if (!O || O.__cestaOrig) return; const N = {}; Object.keys(O).forEach(k => { try { N[k] = O[k]; } catch (e) {} });
    const wrap = f => async function (o) { if (o && o.files && o.elements) { const r = await safeFiles(o.elements, o.files); if (r.n) { o = Object.assign({}, o, { files: r.files }); if (!(o.maxWidthOrHeight && o.maxWidthOrHeight <= 640)) taintNote(); } } return f.call(this, o); };
    ['exportToCanvas', 'exportToBlob', 'exportToSvg'].forEach(k => { if (typeof O[k] === 'function') N[k] = wrap(O[k]); });
    Object.defineProperty(N, '__cestaOrig', { value: O }); try { window.ExcalidrawLib = N; } catch (e) { console.warn('xCesta: export v Safari', e); }
  }
  function libWrap() { if (TAINT && window.ExcalidrawLib && !window.ExcalidrawLib.__cestaOrig) wrapLib(); }   // volá sa aj pri otvorení, skladaní a exporte
  let libT = 0;
  function libWait() {   // Excalidraw sa ešte načítava (dlaždica kliknutá hneď, pomalá sieť): obaliť hneď, ako príde
    if (libT || !TAINT) return; const t0 = Date.now();
    const done = () => !!(window.ExcalidrawLib && window.ExcalidrawLib.__cestaOrig);
    if (done()) return; libT = setInterval(() => { libWrap(); if (done() || Date.now() - t0 > 300000) { clearInterval(libT); libT = 0; } }, 50);
  }
  function swapIn() {   // okno „Obrázok s nastaveniami“ kreslí zo súborov tabule: kým je otvorené, časti sú v nich ceruzkou
    const A = api(); if (!TAINT || !A || swapped) return; swapped = {}; const F = A.getFiles(), live = A.getSceneElements().filter(e => /^cp-/.test(e.fileId || '') && F[e.fileId]), pos = mailPos(live), now = [], later = [];
    live.forEach(e => { const s2 = safeOne(e, pos); if (!s2) return; const u = SAFER.get(s2.k); if (u) now.push([e.fileId, u]); else later.push(s2.p.then(x => [e.fileId, x])); });
    const put = L => { if (!swapped || api() !== A) return; const F2 = A.getFiles(), add = []; L.forEach(([id, u]) => { if (!u || !F2[id]) return; if (!swapped[id]) swapped[id] = F2[id]; add.push(Object.assign({}, F2[id], { dataURL: u, mimeType: 'image/svg+xml' })); }); if (add.length) A.addFiles(add); };
    put(now); if (later.length) Promise.all(later).then(put); if (now.length || later.length) taintNote();
  }
  function swapOut() { const A = api(), S2 = swapped; swapped = null; if (A && S2) { const back = Object.values(S2); if (back.length) A.addFiles(back); } }
  function safeWarm() { const A = api(); if (!TAINT || !A) return; const F = A.getFiles(), live = A.getSceneElements().filter(e => /^cp-/.test(e.fileId || '') && F[e.fileId]), pos = mailPos(live); live.forEach(e => safeOne(e, pos)); }

  /* ---------- čo je na tabuli ---------- */
  const isItem = e => !!(e && !e.isDeleted && e.type === 'image' && e.customData && e.customData.k === 'cesta' && (e.customData.part || e.customData.mail));
  const itemOf = e => (!isItem(e) ? null : e.customData.part ? { kind: 'part', cd: e.customData.part } : { kind: 'mail', cd: e.customData.mail });
  const isDer = e => !!(e && e.customData && e.customData.k === 'cesta-d');
  const isCestaEl = e => !!(e && !e.isDeleted && e.customData && (e.customData.k === 'cesta' || e.customData.k === 'cesta-d' || e.customData.cesta));
  const setCd = (e, patch) => { const c = Object.assign({}, e.customData), o = c.part ? 'part' : 'mail'; c[o] = Object.assign({}, c[o], patch); return c; };
  function secs(live) {   // kroky cesty: sekcie Štúdia s customData.cesta, podľa čísla
    if (typeof xSecAll !== 'function') return [];
    return [...xSecAll(live).values()].filter(s => s.card && !s.card.isDeleted && s.card.customData.cesta && !s.card.customData.pod)
      .map(s => { const c = s.card.customData.cesta || {}; return { sid: s.sid, card: s.card, n: s.card.customData.n || 0, typ: c.typ || 'iny', stav: c.stav || '', page: c.page || null, title: s.title ? String(s.title.text || '').trim() : '', s }; })
      .sort((a, b) => (a.n || 999) - (b.n || 999) || a.card.x - b.card.x);
  }
  function homeOf(e, cand, own) {
    const cx = e.x + e.width / 2, cy = e.y + e.height / 2; let best = null;
    for (const s of cand) { const c = s.card; if (cx < c.x || cx > c.x + c.width || cy < c.y || cy > c.y + c.height) continue; if (s.sid === own) return s; if (!best || c.width * c.height < best.card.width * best.card.height) best = s; }
    return best;
  }
  const pillText = (den, prev, n) => (!has(den) ? 'deň doplníš' : n === 1 || !has(prev) ? WMAIL.kedy(+den) : WMAIL.kedy(+den, +prev));
  let mctx = null; const tw = (t, fs, ff) => { mctx = mctx || document.createElement('canvas').getContext('2d'); mctx.font = fs + 'px ' + (ff || 'Virgil'); return mctx.measureText(t).width; };

  /* ---------- strážca: stĺpce, karty, pečiatky, dni; nikdy nezapisuje do histórie ---------- */
  let fresh = false, mounted = false, cur = { api: null, board: null }, lastSig = '', selSig = '', paused = false, spin = [], mode = 'mapa', curPage = '', mem = { y: new Map(), ids: new Map() }, insets = { l: 300, r: 400, t: 76, b: 24 }, pendT = 0, lastEmit = '';
  function watch(force) {
    const A = api(); if (!A) return;
    if (A !== cur.api) { if (mounted) { mounted = false; emit('unmount'); } return; }
    if (TAINT && mounted) { const od = A.getAppState().openDialog, img = od === 'imageExport' || !!(od && od.name === 'imageExport'); if (img) swapIn(); else if (swapped) swapOut(); }
    if (!mounted || paused) return;
    try { selCheck(A); } catch (e) {}
    if (typeof xSecDrag !== 'undefined' && (xSecDrag || xSecRz || xSecBand)) return;
    if (typeof xIntroOn !== 'undefined' && xIntroOn) return;
    const st = A.getAppState(); if (st.draggingElement || st.resizingElement || st.editingElement || st.multiElement || st.selectedElementsAreBeingDragged || st.selectionElement || st.isResizing || st.isRotating) return;
    const sig = typeof xLast !== 'undefined' ? String(xLast) : String(Math.random()); if (!force && sig === lastSig) return;
    schedPrune(); let changed = false; try { changed = pass(A); } catch (e) { console.error('xCesta.watch', e); paused = true; return; }
    if (changed) { const t = performance.now(); spin = spin.filter(x => t - x < 2500); spin.push(t); if (spin.length > 40) { paused = true; console.warn('xCesta: strážca zastavený, zmeny sa neustálili'); } lastSig = ''; }
    else { lastSig = sig; if (sig !== lastEmit) { lastEmit = sig; emit('change'); } }
  }
  function selCheck(A) { const ids = A.getAppState().selectedElementIds || {}, s = Object.keys(ids).filter(k => ids[k]).sort().join(','); if (s !== selSig) { selSig = s; emit('sel', selection()); } }
  function freeBoxes(live, s) {
    const c = s.card, R = [c.x, c.y, c.x + c.width, c.y + c.height], out = [], L = Lib();
    for (const e of live) { if (e.id === c.id || isDer(e) || isItem(e) || (e.customData && (e.customData.k === 'sek' || e.customData.k === 'done')) || (e.type === 'text' && e.containerId) || e.type === 'frame') continue;
      const b = L.getCommonBounds([e]), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; if (cx >= R[0] && cx <= R[2] && cy >= R[1] && cy <= R[3]) out.push(b); }
    return out;
  }
  function layout(s, list, get, put, wantD, files, need) {   // jeden stĺpec: poradie je dané, rozmery z vykreslenia, karta sa prispôsobí
    const mailCol = s.typ === 'mail', c = get(s.card), x0 = c.x + XSG.PAD, top = c.y + XSG.PAD + (mailCol ? 0 : BAR); let y = top, prev, n = 0;
    for (const x of list) {
      const e = get(x.e), it = itemOf(e); n++; let kedy = '';
      if (mailCol) { const den = it.cd.m && it.cd.m.den; kedy = pillText(den, prev, n); if (has(den)) prev = den; y += PILL + PGAP; }
      const d = it.kind === 'part' ? descPart(it.cd) : descMail(it.cd, n, kedy), fid = fidOf(d), r = RD.get(fid); let w = mailCol ? MAILW : COLW, h = e.height;
      if (r) { if (!files[fid]) addFile(fid, r); w = r.w; h = r.h; if (e.fileId !== fid) put(e, { fileId: fid, status: 'saved' }); if (r.hc && it.cd.hc !== r.hc) put(e, { customData: setCd(get(e), { hc: r.hc }) }); }
      else need.push(d);
      const e2 = get(e), u = {}; if (Math.abs(e2.x - x0) > .5) u.x = x0; if (Math.abs(e2.y - y) > .5) u.y = y; if (Math.abs(e2.width - w) > .5) u.width = w; if (Math.abs(e2.height - h) > .5) u.height = h; if (e2.angle) u.angle = 0;
      if (Object.keys(u).length) put(e2, u);
      if (mailCol) wantD.set('pill:' + it.cd.id, pillSpec(kedy, x0, y - PILL - PGAP));
      mem.y.set(it.cd.id, y + h / 2); mem.ids.set(it.cd.id, e.id); y += h + (mailCol ? MGAP : 0);
    }
    const colH = list.length ? y - top - (mailCol ? MGAP : 0) : EMPTY, colW = mailCol ? MAILW : COLW;
    if (!list.length) wantD.set('empty:' + s.sid, { role: 'empty', x: x0, y: top, w: colW, h: EMPTY, text: mailCol ? '+ Prvý e-mail' : '+ Prvá časť', fs: 30, ff: 1, color: MUTE, stroke: '#b5a08a', fill: 'transparent', dash: 1, rough: 1 });
    if (!mailCol) { const pg = (s.page || {}), t = (pg.adresa || 'jsmentor.sk/…') + (pg.viditelnost === 'verejna' ? '' : '   ·   skrytá');
      wantD.set('bar:' + s.sid, { role: 'bar', x: x0, y: top - BAR, w: COLW, h: BAR - 8, text: t, fs: 17, ff: 2, color: MUTE, stroke: '#d9cbb8', fill: IVORY, rough: 0, align: 'left' }); }
    let bottom = top + colH + XSG.PAD, right = x0 + colW + XSG.PAD;
    return { bottom, right };
  }
  const pillSpec = (t, x, y) => ({ role: 'pill', x, y, w: Math.ceil(tw(t, 20) + 34), h: PILL, text: t, fs: 20, ff: 1, color: INK, stroke: INK, fill: IVORY, rough: 1 });
  function pass(A) {
    const L = Lib(), nw = L.newElementWith, all = A.getSceneElementsIncludingDeleted(), live = all.filter(e => !e.isDeleted), files = A.getFiles();
    const ch = new Map(), add = [], get = e => ch.get(e.id) || e, put = (e, x) => ch.set(e.id, nw(get(e), x)), wantD = new Map(), need = [];
    const S = secs(live), bySid = new Map(S.map(s => [s.sid, s])), pages = S.filter(s => s.typ === 'web'), msec = S.filter(s => s.typ === 'mail');
    // 1. kópie (⌘D, vloženie, Alt+ťahanie) dostanú vlastné id
    const seen = new Map();
    for (const e of live) { const it = itemOf(e); if (!it) continue; const id = it.cd.id, p = seen.get(id); if (!p) { seen.set(id, e); continue; }
      const keepP = mem.ids.get(id) !== e.id, other = keepP ? e : p; if (!keepP) seen.set(id, e); put(other, { customData: setCd(get(other), { id: nid(it.kind === 'part' ? 'q' : 'm') }) }); }
    // 2. kam patrí každá časť a e-mail: stred na karte stránky = tam; mimo stránok = späť na svoje miesto
    const cols = new Map(S.map(s => [s.sid, []])), wasFresh = fresh; fresh = false;
    const gapKey = (s, e) => {   // miesto, odkiaľ položku presunula stará karta: medzera v jej vlastnom stĺpci (bez medzery = na koniec)
      const mc = s.typ === 'mail', c = get(s.card), lead = mc ? PILL + PGAP : 0, step = mc ? MGAP + PILL + PGAP : 0; let y = c.y + XSG.PAD + (mc ? 0 : BAR) + lead;
      const L = live.filter(q => q.id !== e.id && (itemOf(q) || {}).cd && itemOf(q).cd.sid === s.sid).map(get).sort((a, b) => a.y - b.y);
      for (const q of L) { if (q.y - y > 4) return y + 1; y = q.y + q.height + step; } return 1e12; };
    for (const e0 of live) { const e = get(e0), it = itemOf(e); if (!it) continue; const cand = it.kind === 'part' ? pages : msec, own = it.cd.sid, home = homeOf(e, cand, own); let sid, key;
      if (home && wasFresh && home.sid !== own && bySid.has(own) && cand.includes(bySid.get(own))) { sid = own; key = gapKey(bySid.get(own), e); }   // pri otvorení: položku v cudzom stĺpci presunula stará karta bez Cesty, vráti sa na svoju stránku
      else if (home) { sid = home.sid; key = e.y + e.height / 2; }
      else if (bySid.has(own) && cand.includes(bySid.get(own))) { sid = own; const my = mem.y.get(it.cd.id); key = my != null ? my : wasFresh ? gapKey(bySid.get(own), e) : 1e12; }
      else continue;   // bez stránky (napr. zmazaná sekcia): ostane voľne na tabuli
      if (sid !== own) put(e, { customData: setCd(e, { sid }) });
      cols.get(sid).push({ e: e0, key }); }
    // 3. stĺpce a karty
    for (const s of S) {
      if (s.typ !== 'web' && s.typ !== 'mail') continue;
      const list = cols.get(s.sid).sort((a, b) => a.key - b.key || a.e.y - b.e.y), r = layout(s, list, get, put, wantD, files, need);
      let bottom = r.bottom, right = r.right; for (const b of freeBoxes(live, s)) { bottom = Math.max(bottom, b[3] + XSG.PAD); right = Math.max(right, b[2] + XSG.PAD); }
      const c = get(s.card), W = right - c.x, H = bottom - c.y; if (Math.abs(c.width - W) > .5 || Math.abs(c.height - H) > .5) put(c, { width: W, height: H });
    }
    // 4. pečiatky stavu vpravo hore na karte
    for (const s of S) { const st = STAV[s.stav]; if (!st) continue; const c = get(s.card), fs = 34, w = Math.ceil(tw(st[0], fs) + 52), h = fs + 24;
      wantD.set('stamp:' + s.sid, { role: 'stamp', x: c.x + c.width - 44 - w, y: c.y - h / 2 + 3, w, h, text: st[0], fs, ff: 1, color: s.stav === 'claude' ? INK : st[1], stroke: st[1], fill: s.stav === 'claude' ? GOLDF : '#f8f5ef', dash: st[2], rough: 1.2, hatch: s.stav === 'claude' }); }
    // 5. odvodené prvky: len sa posunú, pri inom texte vzniknú nanovo
    reconcile(live, wantD, get, put, add);
    if (need.length) request(need);
    if (!ch.size && !add.length) return false;
    xSecPut({ elements: all.map(e => ch.get(e.id) || e).concat(add) });
    return true;
  }
  function request(list) {   // vykresliť chýbajúce a potom ešte raz prejsť tabuľu
    const P = list.map(d => want(d).p); clearTimeout(pendT);
    Promise.all(P).then(() => { pendT = setTimeout(() => { lastSig = ''; watch(true); }, 0); }).catch(() => {});
  }
  function reconcile(live, wantD, get, put, add) {
    const have = new Map(); live.filter(isDer).forEach(e => { const k = e.customData.key; if (!have.has(k)) have.set(k, []); have.get(k).push(e); });
    for (const [k, w] of wantD) {
      const H = have.get(k) || [], box = H.find(e => e.type !== 'text'), tx = H.find(e => e.type === 'text'), sg = JSON.stringify([w.role, w.text, Math.round(w.w), Math.round(w.h), w.color, w.stroke, w.fill, w.dash || 0]); have.delete(k);
      if (box && tx && H.length === 2 && box.customData.sig === sg) { const dx = w.x - box.x, dy = w.y - box.y; if (Math.abs(dx) > .5 || Math.abs(dy) > .5) { put(box, { x: w.x, y: w.y }); put(tx, { x: tx.x + dx, y: tx.y + dy }); } continue; }
      H.forEach(e => put(e, { isDeleted: true }));
      const els = xConv([{ type: 'rectangle', x: w.x, y: w.y, width: w.w, height: w.h, strokeColor: w.stroke, backgroundColor: w.fill, fillStyle: w.hatch ? 'hachure' : 'solid', strokeWidth: 2, strokeStyle: w.dash ? 'dashed' : 'solid', roughness: w.rough, roundness: { type: 3 }, opacity: 100,
        label: { text: w.text, fontSize: w.fs, fontFamily: w.ff, strokeColor: w.color, textAlign: w.align || 'center', verticalAlign: 'middle' } }], { regenerateIds: true });
      els.forEach(e => { e.locked = true; e.customData = { k: 'cesta-d', role: w.role, key: k, sig: sg }; }); add.push(...els);
    }
    have.forEach(H => H.forEach(e => put(e, { isDeleted: true })));
  }

  /* ---------- otvorenie tabule ---------- */
  const CSS = '.xp .x-ceseg{display:flex;gap:2px;background:#f1e9dc;border-radius:11px;padding:3px;margin:0 2px}.xp .x-ceseg button{width:auto;height:34px;padding:1px 12px 0;border-radius:9px;font:600 13px "Matter",system-ui,sans-serif;color:#3f2e24}'
    + '.xp .x-ceseg button:hover{background:rgba(63,46,36,.08)}.xp .x-ceseg button.on{background:#3f2e24;color:#f6ecdf}.xb.mob .x-ceseg,.xb.mob .x-tl .x-cesep{display:none}#xmenu button.x-cemi.on{background:none;color:#3f2e24}#xmenu button.x-cemi.on:hover{background:rgba(63,46,36,.06)}#xmenu button.x-cemi .x-cechk{width:17px;height:17px;margin-left:auto;stroke:#c9992f;stroke-width:2.2}';
  const SEND_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 10.2 13.8M21 3l-6.6 18-4.2-7.2L3 9.6z"/></svg>';
  function css() { if (document.getElementById('xcesta-css')) return; const s = document.createElement('style'); s.id = 'xcesta-css'; s.textContent = CSS; document.head.appendChild(s); }
  const modeKey = () => 'pp-xcmode:' + (cur.board || ''), pageKey = () => 'pp-xcpage:' + (cur.board || '');
  const savePage = () => { try { if (curPage) localStorage.setItem(pageKey(), curPage); } catch (e) {} };   // po obnovení sa Web otvorí na tej istej stránke
  function chrome() {   // prepínač Mapa · Web · E-maily v hornej lište, na telefóne v ponuke ⋮; tlačidlo PDF ↔ Poslať Claudovi
    const tl = document.querySelector('.xb .x-tl'); if (!tl) return;
    let seg = tl.querySelector('.x-ceseg');
    if (!seg) { const nm = tl.querySelector('#xname'), sep = document.createElement('i'); sep.className = 'sep x-cesep'; seg = document.createElement('div'); seg.className = 'x-ceseg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Pohľad na cestu');
      const KEYN = { mapa: '   M', web: '   W', mail: '' };
      seg.innerHTML = MODES.map(k => '<button data-a="x-cemode" data-k="' + k + '" data-tip="' + MODEN[k] + KEYN[k] + '" aria-pressed="false">' + MODEN[k] + '</button>').join('');
      const at = nm ? nm.nextSibling : null; tl.insertBefore(sep, at); tl.insertBefore(seg, at); }
    seg.querySelectorAll('button').forEach(b => { const on = b.dataset.k === mode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    const xb = document.getElementById('xb'); if (xb) MODES.forEach(k => xb.classList.toggle('ce-' + k, k === mode));
    const pdf = document.querySelector('.xb .x-tr .pdf');
    if (pdf) { if (!pdf.dataset.ceo) { pdf.dataset.ceo = pdf.innerHTML; pdf.dataset.cet = pdf.dataset.tip || ''; } const send = mode !== 'mapa';
      pdf.dataset.a = send ? 'x-cesend' : 'x-bpdf'; pdf.innerHTML = send ? SEND_IC + 'Poslať Claudovi' : pdf.dataset.ceo; const t = send ? (mode === 'web' ? 'Poslať Claudovi túto stránku' : 'Poslať Claudovi e-maily') : pdf.dataset.cet; pdf.dataset.tip = t; pdf.setAttribute('aria-label', t); }
    menuItems();
  }
  function menuItems() {   // ponuka ⋮ na tabuli s cestou: vzhľad častí (na telefóne aj Mapa · Web · E-maily)
    const m = document.getElementById('xmenu'), xb = document.getElementById('xb'); if (!m || m.hidden || !xb || !mounted || api() !== cur.api || m.querySelector('.x-cemi')) return;
    const ico = k => { try { return xi(k); } catch (e) { return ''; } }, lk = boardLook(), chk = on => on ? ico('check').replace('<svg ', '<svg class="x-cechk" ') : '',   // zvolená možnosť: zlatá fajka vpravo
      it = (a, k, t, on, ic) => '<button class="x-cemi' + (on ? ' on' : '') + '" data-a="' + a + '" data-k="' + k + '"' + (on ? ' aria-current="true"' : '') + '>' + ico(ic) + t + chk(on) + '</button>';
    const mob = xb.classList.contains('mob'), I = { mapa: 'map', web: 'screen', mail: 'file' };
    m.insertAdjacentHTML('afterbegin', (mob ? MODES.map(k => it('x-cemode', k, MODEN[k], k === mode, I[k])).join('') + '<i class="sep"></i>' : '')
      + it('x-celook', 'web', 'Časti ako na webe', lk === 'web', 'screen') + it('x-celook', 'pen', 'Časti ceruzkou', lk === 'pen', 'pen') + '<i class="sep"></i>'); }
  function menuFit(m) {   // telefón: ponuka ⋮ s položkami cesty je dlhšia ako obrazovka, posúva sa vo vnútri (na iných tabuliach bez zmeny)
    const xb = document.getElementById('xb'), on = !m.hidden && mounted && api() === cur.api && !!xb && xb.classList.contains('mob');
    if (on) { const t = Math.max(0, m.getBoundingClientRect().top); m.style.maxHeight = Math.max(160, Math.floor(innerHeight - t - 12)) + 'px'; m.style.overflowY = 'auto'; m.style.overscrollBehavior = 'contain'; m.dataset.cefit = '1'; }
    else if (m.dataset.cefit) { m.style.maxHeight = ''; m.style.overflowY = ''; m.style.overscrollBehavior = ''; delete m.dataset.cefit; }
  }
  let menuObs = null, keyOn = false, pdn = null;
  function hitFix(cx, cy) {   // pri malom priblížení Excalidraw zväčší dosah kliknutia, tenkú časť by preskočil a vybral susednú: vyberie sa tá, v ktorej klik naozaj je
    const A = api(); if (!A || !mounted || A !== cur.api || mode === 'mapa') return; const st = A.getAppState(); if (st.activeTool && st.activeTool.type !== 'selection') return;
    const sel = selection(); if (sel.length !== 1) return; const z = st.zoom.value, sx = (cx - (st.offsetLeft || 0)) / z - st.scrollX, sy = (cy - (st.offsetTop || 0)) / z - st.scrollY;
    const inside = e => sx >= e.x && sx <= e.x + e.width && sy >= e.y && sy <= e.y + e.height, e0 = findEl(sel[0].id); if (!e0 || inside(e0)) return;
    const hit = A.getSceneElements().filter(e => isItem(e) && inside(e)); if (hit.length === 1) select(itemOf(hit[0]).cd.id);
  }
  function bindDom() {
    const m = document.getElementById('xmenu'); if (menuObs) menuObs.disconnect(); if (m) { menuObs = new MutationObserver(() => { if (mounted && api() === cur.api) { menuItems(); if (TAINT && !m.hidden) safeWarm(); } menuFit(m); }); menuObs.observe(m, { childList: true, attributes: true, attributeFilter: ['hidden'] }); }
    if (m && !m.dataset.cesafe) { m.dataset.cesafe = '1'; m.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-a="x-png"]'); if (b && TAINT && mounted && api() === cur.api) swapIn(); }, true); }
    const bw = document.getElementById('bw'); if (bw && !bw.dataset.ce) { bw.dataset.ce = '1'; bw.addEventListener('dblclick', dbl, true); bw.addEventListener('touchstart', dtap, { capture: true, passive: true });
      bw.addEventListener('pointerdown', e => { pdn = e.button === 0 && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey ? { x: e.clientX, y: e.clientY } : null; }, true);
      bw.addEventListener('pointerup', e => { const d = pdn; pdn = null; if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 4) setTimeout(() => { hitFix(e.clientX, e.clientY); emptyClick(e.clientX, e.clientY); }, 0); }, true); }
    if (!keyOn) { keyOn = true; window.addEventListener('keydown', key, true); window.addEventListener('resize', onResize);
      window.addEventListener('keydown', e => { const k = (e.key || '').toLowerCase(), t = e.target; if (!(e.metaKey || e.ctrlKey) || (k !== 'z' && k !== 'y')) return;
        if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'checkbox') || t.isContentEditable)) return; undoSnap(); }, true);
      document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('.undo-button-container, .redo-button-container, [data-a="x-undo"], [data-a="x-redo"]'); if (b) undoSnap(); }, true); }
  }
  /* ---------- Späť a Znova: Excalidraw vráti aj výber z času tej zmeny, panel by potom ukázal inú časť alebo iný e-mail.
     Vyberie sa to, čo sa naozaj vrátilo: obnovená alebo zmenená položka, pri zmiznutej položke nič (nastavenia). ---------- */
  let unSnap = null;
  function itemSig() { const A = api(), M = new Map(); if (!A) return M;
    A.getSceneElementsIncludingDeleted().forEach(e => { const cd = e.type === 'image' && e.customData && e.customData.k === 'cesta' && (e.customData.part || e.customData.mail); if (cd && cd.id) M.set(cd.id, { d: !!e.isDeleted, c: JSON.stringify(cd), y: Math.round(e.y) }); });
    return M; }
  function undoSnap() { if (!mounted || api() !== cur.api) return; unSnap = { m: itemSig(), sel: selection().map(x => x.id), ids: Object.assign({}, api().getAppState().selectedElementIds || {}) }; setTimeout(() => requestAnimationFrame(() => setTimeout(undoFix, 30)), 0); }
  function undoFix() {
    const U = unSnap; unSnap = null; const A = api(); if (!U || !mounted || !A || A !== cur.api) return; const back = [], edit = [], moved = [], gone = [];
    itemSig().forEach((b, id) => { const a = U.m.get(id); if (!a) { if (!b.d) back.push(id); return; } if (a.d && !b.d) back.push(id); else if (!a.d && b.d) gone.push(id); else if (!b.d && a.c !== b.c) edit.push(id); else if (!b.d && a.y !== b.y) moved.push(id); });
    const now = selection().map(x => x.id), pick = back[0] || edit[0] || (gone.length ? null : moved.find(id => U.sel.includes(id)) || moved.find(id => now.includes(id)) || moved[0]);
    if (pick) {
      const e = findEl(pick), it = e && itemOf(e);
      if (mode === 'web' && it && it.kind === 'part' && it.cd.sid !== currentPage()) {   // zmena bola na inej stránke: Web prejde na ňu, nech je vrátená časť vidno
        curPage = it.cd.sid; savePage(); A.updateScene({ appState: { selectedElementIds: { [e.id]: true }, selectedGroupIds: {}, editingGroupId: null } }); camera(false, pick); emit('page', curPage); return;
      }
      if (now.length !== 1 || now[0] !== pick) select(pick);
    }
    else if (gone.length && now.length) A.updateScene({ appState: { selectedElementIds: {}, selectedGroupIds: {} } });
    else if (now.some(id => !U.sel.includes(id))) {   // Späť vrátil len staršie označenie (napr. časť z inej stránky po premenovaní): ostane to, čo bolo označené pred Späť
      const live = new Set(A.getSceneElements().map(x => x.id)), keep = {}; Object.keys(U.ids || {}).forEach(id => { if (U.ids[id] && live.has(id)) keep[id] = true; });
      A.updateScene({ appState: { selectedElementIds: keep, selectedGroupIds: {} } });
    }
  }
  let rzT = 0;
  function onResize() {   // iná veľkosť okna vo Web a E-mailoch: stĺpec znova na stred, hore ostane to isté miesto stránky
    clearTimeout(rzT); rzT = setTimeout(() => { try { const A = api(); if (!mounted || A !== cur.api || mode === 'mapa' || (typeof R !== 'undefined' && R.v !== 'tabula')) return;
      const st = A.getAppState(); camera(true, null, (camT + 22) / st.zoom.value - st.scrollY); } catch (e) {} }, 220);
  }
  function key(e) {
    if (!mounted || api() !== cur.api || (typeof xModal !== 'undefined' && xModal) || (typeof xCl !== 'undefined' && xCl)) return; if (typeof R !== 'undefined' && (R.v !== 'tabula' || !R.a)) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = (e.key || '').toLowerCase();   // M = Mapa (na Mape prepne na Web), W = Web
    if ((k === 'm' || k === 'w') && !document.querySelector('.excalidraw .Modal')) { e.preventDefault(); e.stopPropagation(); setMode(k === 'w' || mode === 'mapa' ? 'web' : 'mapa'); }
  }
  function hit(e) { const A = api(); if (!A) return null; const p = Lib().viewportCoordsToSceneCoords({ clientX: e.clientX, clientY: e.clientY }, A.getAppState()), L = A.getSceneElements();
    for (let i = L.length - 1; i >= 0; i--) { const x = L[i]; if (isItem(x) && p.x >= x.x && p.x <= x.x + x.width && p.y >= x.y && p.y <= x.y + x.height) return x; } return null; }
  function hitEmpty(cx, cy) {   // „+ Prvá časť“ alebo „+ Prvý e-mail“ pod kurzorom (len nápis, nie položka)
    const A = api(); if (!A) return null; const p = Lib().viewportCoordsToSceneCoords({ clientX: cx, clientY: cy }, A.getAppState());
    const x = A.getSceneElements().find(e => isDer(e) && e.customData.role === 'empty' && p.x >= e.x && p.x <= e.x + e.width && p.y >= e.y && p.y <= e.y + e.height);
    return x ? String(x.customData.key || '').replace(/^empty:/, '') : null;
  }
  function emptyClick(cx, cy) {   // klik na „+ Prvá časť“ otvorí knižnicu častí, na „+ Prvý e-mail“ pridá prvý e-mail
    if (!mounted || api() !== cur.api || hit({ clientX: cx, clientY: cy })) return; const sid = hitEmpty(cx, cy); if (!sid) return; const s = secs(api().getSceneElements()).find(q => q.sid === sid); if (!s) return;
    if (s.typ === 'web') { if (mode !== 'web') { curPage = sid; savePage(); setMode('web'); } else if (sid !== curPage) setCurrentPage(sid); }
    else if (s.typ === 'mail' && mode !== 'mail') setMode('mail');
    emit('empty', { sid, typ: s.typ }); }
  function dbl(e) {   // dvojklik na časť alebo e-mail: Web alebo E-maily, vybraná položka (namiesto nového textu cez obrázok)
    if (!mounted || e.defaultPrevented || api() !== cur.api) return; const x = hit(e);
    if (!x) { if (hitEmpty(e.clientX, e.clientY)) { e.preventDefault(); e.stopPropagation(); } return; }   // dvojklik na „+ Prvá časť“: žiadny nový text cez nápis
    e.preventDefault(); e.stopPropagation(); dblOn(x);
  }
  let tap0 = null;
  function dtap(e) {   // telefón: dvojťuk nevyvolá dblclick, Excalidraw ho zachytí cez touchstart a otvorí nový text. Druhý ťuk na časť sa sem zachytí skôr.
    if (!e.touches || e.touches.length !== 1) { tap0 = null; return; } const t = e.touches[0], now = performance.now();
    const twice = !!tap0 && now - tap0.t < 320 && Math.hypot(t.clientX - tap0.x, t.clientY - tap0.y) < 40; tap0 = twice ? null : { t: now, x: t.clientX, y: t.clientY };
    if (!twice || !mounted || api() !== cur.api) return; const x = hit({ clientX: t.clientX, clientY: t.clientY });
    if (!x && !hitEmpty(t.clientX, t.clientY)) return; e.stopPropagation(); if (x) setTimeout(() => dblOn(x), 0);
  }
  function dblOn(x) {
    const it = itemOf(x), m = it.kind === 'part' ? 'web' : 'mail', was = currentPage(); if (it.kind === 'part') { curPage = it.cd.sid; savePage(); } select(it.cd.id);
    if (mode !== m || (it.kind === 'part' && was !== it.cd.sid)) setMode(m, { focus: it.cd.id }); else emit('sel', selection());
  }
  async function mount() {
    await ready; libWrap(); const A = api(); if (!A) return false; const t0 = performance.now();
    if (cur.api !== A) { mem = { y: new Map(), ids: new Map() }; paused = false; spin = []; }
    cur = { api: A, board: board() }; mounted = true; lastSig = ''; selSig = ''; fresh = true;
    let m = 'mapa'; try { m = localStorage.getItem(modeKey()) || 'mapa'; } catch (e) {} mode = MODES.includes(m) ? m : 'mapa'; curPage = ''; try { curPage = localStorage.getItem(pageKey()) || ''; } catch (e) {}
    css(); bindDom(); chrome(); watch(true); T.open = Math.round(performance.now() - t0);
    if (!uiP) uiP = load('cesta-ui.js').catch(() => null); uiP.then(() => { if (mounted && api() === A) emit('mount', { board: cur.board, mode }); });
    return true;
  }
  function act(a, b, k) {
    if (!mounted || api() !== cur.api) { if (api()) mount().then(() => act(a, b, k)); return; }
    try { if (b && b.closest && b.closest('#xmenu')) xClose(); } catch (e) {}
    if (a === 'x-cemode') return setMode(k);
    if (a === 'x-celook') return setLook(k);
    if (a === 'x-cepage') { setCurrentPage(k); return; }
    if (a === 'x-cesend') { if (emit('send', { mode, sid: mode === 'mail' ? mailSid() : currentPage() }) === true) return; return void sendFallback(); }
    emit('act', { a, b, k });
  }

  /* ---------- režimy a kamera ---------- */
  function setMode(m, o) {
    if (!MODES.includes(m) || !api()) return; mode = m; try { localStorage.setItem(modeKey(), m); } catch (e) {} chrome();
    const xm = document.getElementById('xmenu'); if (xm && !xm.hidden && xm.querySelector('.x-cemi')) xm.hidden = true;
    if (!(o && o.camera === false)) camera(o && o.instant, o && o.focus); emit('mode', m);
  }
  let twRun = 0;
  function tween(z1, sx1, sy1, instant) {
    const A = api(); if (!A) return; const st = A.getAppState(), z0 = st.zoom.value, W = st.width, H = st.height, c0 = [W / 2 / z0 - st.scrollX, H / 2 / z0 - st.scrollY], c1 = [W / 2 / z1 - sx1, H / 2 / z1 - sy1];
    const set = u => { if (api() !== A) return; const z = z0 * Math.pow(z1 / z0, u), cx = c0[0] + (c1[0] - c0[0]) * u, cy = c0[1] + (c1[1] - c0[1]) * u; A.updateScene({ appState: { zoom: { value: z }, scrollX: W / 2 / z - cx, scrollY: H / 2 / z - cy } }); };
    if (instant || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return set(1);
    const t0 = performance.now(), run = ++twRun, D = 380, tick = now => { if (run !== twRun) return; const u = Math.min(1, (now - t0) / D); set(1 - Math.pow(1 - u, 3)); if (u < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }
  let camT = 76;   // horný okraj, s ktorým naposledy rátala kamera (pri zmene okna)
  function camera(instant, focus, keepY) {
    const A = api(); if (!A) return; const live = A.getSceneElements(); if (!live.length) return;
    const xb = document.getElementById('xb'), mob = !!(xb && xb.classList.contains('mob')), oy = A.getAppState().offsetTop || 0;   // telefón: plátno začína pod lištou, nástroje sú pod ňou, dole je spodná lišta
    if (mode === 'mapa') {   // celá cesta medzi lištami (nástroje vľavo, názov hore)
      const st = A.getAppState(), b = Lib().getCommonBounds(live), M = mob ? { l: 14, t: Math.max(0, 128 - oy), r: 14, b: 84 } : { l: 112, t: 108, r: 30, b: 84 }, aw = Math.max(200, st.width - M.l - M.r), ah = Math.max(200, st.height - M.t - M.b);
      const z = clamp(Math.min(aw / Math.max(1, b[2] - b[0]), ah / Math.max(1, b[3] - b[1])), .05, 1);
      return tween(z, (M.l + aw / 2) / z - (b[0] + b[2]) / 2, (M.t + ah / 2) / z - (b[1] + b[3]) / 2, instant);
    }
    const s = mode === 'web' ? secs(live).find(q => q.sid === currentPage()) : secs(live).find(q => q.sid === mailSid()); if (!s) return;
    const st = A.getAppState(), I = mob ? { l: 0, r: 16, t: Math.max(0, 104 - oy), b: 70 } : insets, colW = mode === 'web' ? COLW : MAILW, avail = Math.max(240, st.width - I.l - I.r - 48); let z = clamp(avail / colW, .1, mode === 'web' ? 1.6 : 1);   // telefón: vpravo ostane miesto pre pás nástrojov; e-maily najviac 100 %
    const x0 = s.card.x + XSG.PAD, top = s.card.y + XSG.PAD - 6, f = focus && findEl(focus);
    const stp = live.find(e => isDer(e) && e.customData.key === 'stamp:' + s.sid), hd = [s.s.badge, s.s.num, s.s.title, stp].filter(e => e && !e.isDeleted);
    const hTop = Math.min(s.card.y - 30, ...hd.map(e => e.y)), hBot = Math.max(s.card.y - 30, ...hd.map(e => e.y + e.height)), hOut = () => (top - hBot) * z - 2 >= I.t + 8;
    let sx = (I.l + 24 + (avail - colW * z) / 2) / z - x0;
    {   // hlavička kroku (číslo, názov, pečiatka) nie je schovaná pod panelmi ani pod pásom nástrojov na telefóne
      const mt = mob && xb ? xb.querySelector('.mobile-misc-tools-container') : null, mr = mt ? mt.getBoundingClientRect() : null, xr = xb ? xb.getBoundingClientRect() : { left: 0 };
      const lft = mob ? 4 : I.l - 3, rgt = mob ? (mr && mr.width ? mr.left - xr.left - 4 : st.width - 40) : st.width - I.r + 2;
      const bx = hOut() ? x0 : Math.min(x0, ...hd.map(e => e.x)), br = Math.max(x0 + colW, stp ? stp.x + stp.width : 0), z2 = Math.min(z, (rgt - lft) / Math.max(1, br - bx));
      if (z2 >= z * .85) { z = z2; sx = (lft + (rgt - lft - (br - bx) * z) / 2) / z - bx; }
    }
    const viewH = (st.height - I.t - 40) / z, at = f && f.y + Math.min(f.height, viewH * .6) > top + viewH ? f.y - 40 / z : top;   // vybraná položka pod okrajom: pohľad začne pri nej
    const full = I.t + 14 + (top - hTop) * z, out = (top - hBot) * z - 2;   // hlavička je celá na obrazovke alebo celá nad ňou, nikdy nie odrezaná
    let sy = (at === top ? (hOut() ? out : full) : I.t + 22) / z - at;
    if (keepY != null) sy = (I.t + 22) / z - keepY; camT = I.t;
    tween(z, sx, sy, instant);
  }
  function currentPage() { const S = secs(api() ? api().getSceneElements() : []).filter(s => s.typ === 'web'); if (!S.some(s => s.sid === curPage)) curPage = S.length ? S[0].sid : ''; return curPage; }
  function setCurrentPage(sid) { const S = secs(api().getSceneElements()); if (!S.some(s => s.sid === sid && s.typ === 'web')) return false; curPage = sid; savePage(); if (mode === 'web') camera(); emit('page', sid); return true; }
  const mailSid = () => { const S = secs(api() ? api().getSceneElements() : []).filter(s => s.typ === 'mail'); const sel = selection().find(x => x.kind === 'mail'); return (sel && sel.sid) || (S[0] && S[0].sid) || ''; };

  /* ---------- čítanie ---------- */
  function liveEls() { const A = api(); return A ? A.getSceneElements() : []; }
  function items(sid, kind) {   // položky stĺpca v poradí zhora
    return liveEls().filter(e => { const it = itemOf(e); return it && it.kind === kind && it.cd.sid === sid; }).sort((a, b) => a.y - b.y);
  }
  function findEl(id) { return liveEls().find(e => { const it = itemOf(e); return it && it.cd.id === id; }) || null; }
  function partInfo(e) { const cd = e.customData.part, P = PART(cd.key) || {}; return { id: cd.id, sid: cd.sid, key: cd.key, name: P.n || cd.key, o: normO(cd.key, cd.o), p: linkP(cd.key, full(cd.key, cd.p)), changed: Object.keys(cd.p || {}), form: formFix(cd.form), note: cd.note || '', look: cd.look === 'pen' ? 'pen' : 'web', hc: cd.hc || null, el: e.id }; }
  const krokUrl = a => { const q = String(a || '').trim().replace(/^(https?:\/\/)?(www\.)?jsmentor\.sk\/?/i, '').replace(/^\/+/, ''); return q ? 'https://www.jsmentor.sk/' + q : ''; };
  function ctaFix(m, S) {   // tlačidlo „Krok n“ ide vždy na terajšiu adresu toho kroku (aj keď sa adresa stránky zmenila); inak plná adresa podľa adresa()
    const c = m && m.cta; if (!c || typeof c !== 'object' || Array.isArray(c)) return m;
    if (/^krok:/.test(c.krok || '')) { const s = (S || secs(liveEls())).find(q => q.sid === c.krok.slice(5)); if (s) { const url = krokUrl((s.page || {}).adresa); if (url !== (c.url || '')) m.cta = Object.assign({}, c, { url }); return m; } }
    if (typeof c.url === 'string' && c.url) { const url = adresa(c.url).abs; if (url !== c.url) m.cta = Object.assign({}, c, { url }); }
    return m;
  }
  function formFix(f) {   // formulár: napísaná adresa „Po odoslaní“ podľa adresa() (krok, „ostane“ a slovo bez bodky ostanú, ako sú)
    f = clone(f) || null; if (f && typeof f.dalej === 'string' && f.dalej) { const a = adresa(f.dalej); if (a.ok && a.k !== 'prazdna') f.dalej = a.v; } return f;
  }
  function mailInfo(e, n, kedy, S) { const cd = e.customData.mail; return { id: cd.id, sid: cd.sid, n, kedy, m: ctaFix(clone(cd.m) || {}, S), namet: !!(cd.m && cd.m.namet), ukazka: !!(cd.m && cd.m.ukazka), look: cd.look === 'pen' ? 'pen' : 'web', note: cd.note || '', el: e.id }; }
  function steps() { return secs(liveEls()).map(s => ({ sid: s.sid, n: s.n, title: s.title, typ: s.typ, stav: s.stav || '', page: clone(s.page), box: [s.card.x, s.card.y, s.card.width, s.card.height] })); }
  function page(sid) { const s = secs(liveEls()).find(q => q.sid === sid); if (!s) return null; return { sid, n: s.n, title: s.title, typ: s.typ, stav: s.stav || '', settings: clone(s.page) || {}, parts: items(sid, 'part').map(partInfo) }; }
  function mails(sid) { sid = sid || mailSid(); let prev, n = 0; const S = secs(liveEls()); return items(sid, 'mail').map(e => { n++; const d = e.customData.mail.m && e.customData.mail.m.den, k = pillText(d, prev, n); if (has(d)) prev = d; return mailInfo(e, n, k, S); }); }
  function selection() { const A = api(); if (!A) return []; const ids = A.getAppState().selectedElementIds || {}; return A.getSceneElements().filter(e => ids[e.id] && isItem(e)).map(e => { const it = itemOf(e); return { kind: it.kind, id: it.cd.id, sid: it.cd.sid, key: it.cd.key || null, el: e.id }; }); }
  function catalog() {
    const W = window.WPARTS || { parts: {} }, parts = {}; Object.keys(W.parts).forEach(k => { const P = W.parts[k]; parts[k] = { key: k, n: P.n, d: P.d || '', src: P.src, layouts: P.layouts || [], dark: !!P.dark, tones: P.tones || null, fields: P.fields || [], form: hasForm(k) }; });
    const groups = { lead: Object.keys(parts).filter(k => parts[k].src === 'lead'), kurz: Object.keys(parts).filter(k => parts[k].src === 'kurz'), dakujem: Object.keys(parts).filter(k => parts[k].src === 'dakujem') };
    return { parts, groups, pages: Object.fromEntries(Object.entries(TPL).map(([k, [n, f]]) => [k, { key: k, n, parts: f() }])), mail: window.WMAIL ? { fields: WMAIL.fields, examples: clone(WMAIL.examples), ciele: WMAIL.ciele, blank: WMAIL.blank() } : null };
  }

  /* ---------- zmeny cez API: najprv sa nakreslí, potom jeden zápis do histórie ---------- */
  function commitWith(fn, live) {   // fn(get, put, add, all) → zmeny; jeden updateScene (do histórie, ak live nie je true)
    const A = api(), L = Lib(), nw = L.newElementWith, all = A.getSceneElementsIncludingDeleted(), ch = new Map(), add = [], get = e => ch.get(e.id) || e, put = (e, x) => ch.set(e.id, nw(get(e), x));
    const r = fn(get, put, add, all, (id, el) => ch.set(id, el)); const els = all.map(e => ch.get(e.id) || e).concat(add.map(e => ch.get(e.id) || e));   // aj nové prvky s polohou z prerovnania
    xSecPut(live ? { elements: els } : { elements: els, commitToHistory: true }); lastSig = ''; setTimeout(() => watch(true), 0); return r;
  }
  function packInto(s, order, get, put, add) {   // poradie stĺpca po zmene (bez čakania na strážcu), aj veľkosť karty
    const A = api(), files = A.getFiles(), wantD = new Map(), need = [], list = order.map(e => ({ e }));
    const r = layout(s, list, get, put, wantD, files, need), c = get(s.card); let bottom = r.bottom, right = r.right;
    for (const b of freeBoxes(A.getSceneElements(), s)) { bottom = Math.max(bottom, b[3] + XSG.PAD); right = Math.max(right, b[2] + XSG.PAD); }
    if (Math.abs(c.width - (right - c.x)) > .5 || Math.abs(c.height - (bottom - c.y)) > .5) put(c, { width: right - c.x, height: bottom - c.y });
  }
  function mkItem(x, y, w, h, fid, cdata) { const [e] = xConv([{ type: 'image', x, y, width: w, height: h, fileId: fid, strokeColor: 'transparent', backgroundColor: 'transparent', roughness: 0, customData: cdata }], { regenerateIds: true }); e.status = 'saved'; e.locked = false; return e; }
  const secOf = sid => secs(liveEls()).find(s => s.sid === sid) || null;
  const seq = new Map();
  async function addPart(sid, key, opt) {
    await ready; opt = opt || {}; const s = secOf(sid); if (!s || s.typ !== 'web') throw new Error('Stránka ' + sid + ' neexistuje'); if (!PART(key)) throw new Error('Časť ' + key + ' neexistuje');
    const bl = boardLook(), look = opt.look || (bl === 'pen' ? 'pen' : 'web'), cd = { id: nid('q'), sid, key, o: normO(key, opt.o), p: diff(key, full(key, opt.p)), form: opt.form !== undefined ? opt.form : defForm(key, nextWeb(sid)), note: opt.note || '', look, w: WD };
    const d = descPart(cd), w = want(d), r = await w.p; if (!api()) return null; addFile(w.fid, r); cd.hc = r.hc;
    return commitWith((get, put, add) => { const L0 = items(sid, 'part'), el = mkItem(s.card.x + XSG.PAD, s.card.y + XSG.PAD + BAR, r.w, r.h, w.fid, { k: 'cesta', part: cd }); add.push(el);
      let i = opt.after ? L0.findIndex(e => e.customData.part.id === opt.after) + 1 : opt.index != null ? opt.index : L0.length; i = clamp(i < 0 ? L0.length : i, 0, L0.length); const O = L0.slice(); O.splice(i, 0, el);
      packInto(s, O, get, put, add); if (opt.select !== false) setTimeout(() => select(cd.id), 30); return cd.id; });
  }
  async function updateItem(kind, id, patch, opt) {
    await ready; opt = opt || {}; patch = patch || {}; const e0 = findEl(id); if (!e0) throw new Error('Položka ' + id + ' neexistuje');
    const it = itemOf(e0), cd = clone(it.cd); let redraw = false;
    if (kind === 'part') { if (patch.key && PART(patch.key) && patch.key !== cd.key) { cd.key = patch.key; cd.p = {}; cd.o = normO(cd.key); redraw = true; }
      if (patch.p) { cd.p = diff(cd.key, Object.assign(full(cd.key, cd.p), clone(patch.p))); redraw = true; } if (patch.o) { cd.o = Object.assign(normO(cd.key, cd.o), patch.o); redraw = true; } if ('form' in patch) cd.form = clone(patch.form); }
    else { if (patch.m) { cd.m = Object.assign({}, cd.m || {}, clone(patch.m)); redraw = true; } }
    if ('note' in patch) cd.note = String(patch.note || ''); if (patch.look && patch.look !== cd.look) { cd.look = patch.look === 'pen' ? 'pen' : 'web'; redraw = true; }
    const n = (seq.get(id) || 0) + 1; seq.set(id, n);
    let w = null, r = null; if (redraw) { const pos = kind === 'mail' ? mails(cd.sid).find(x => x.id === id) : null; w = want(kind === 'part' ? descPart(cd) : descMail(cd, pos ? pos.n : 1, pos ? pos.kedy : '')); r = await w.p; if (seq.get(id) !== n || !api()) return false; addFile(w.fid, r); if (r.hc) cd.hc = r.hc; }
    commitWith((get, put, add) => { const e = findEl(id); if (!e) return; const u = { customData: Object.assign({}, e.customData, { [kind]: cd }) }; if (r) { u.fileId = w.fid; u.width = r.w; u.height = r.h; } put(e, u);
      const s = secOf(cd.sid); if (s) packInto(s, items(cd.sid, kind).map(x => (x.id === e.id ? get(e) : x)), get, put, add); }, opt.live);
    emit('change'); return true;
  }
  function moveItem(kind, id, to) {
    const e = findEl(id); if (!e) return false; const it = itemOf(e), from = it.cd.sid, dst = (to && to.toSid) || from, sd = secOf(dst), sf = secOf(from); if (!sd || sd.typ !== (kind === 'part' ? 'web' : 'mail')) return false;
    const L0 = items(from, kind), i0 = L0.findIndex(x => x.id === e.id); let O = dst === from ? L0.filter(x => x.id !== e.id) : items(dst, kind);
    let i = typeof to === 'number' ? i0 + to : to && to.toIndex != null ? to.toIndex : O.length; i = clamp(i, 0, O.length); if (dst === from && i === i0) return false;
    const ok = commitWith((get, put, add) => { if (dst !== from) put(e, { customData: setCd(e, { sid: dst }) }); O = O.slice(); O.splice(i, 0, get(e)); packInto(sd, O, get, put, add);
      if (dst !== from && sf) packInto(sf, L0.filter(x => x.id !== e.id), get, put, add); return true; });
    if (ok && typeof to === 'number') setTimeout(() => follow(id), 80);   // Vyššie a Nižšie: pohľad ide za časťou
    return ok;
  }
  function follow(id) {
    const A = api(), e = findEl(id); if (!A || !e || mode === 'mapa') return; const st = A.getAppState(), z = st.zoom.value, top = (e.y + st.scrollY) * z, t0 = (camT || insets.t) + 10;
    if (top < t0 || top > st.height - 80) tween(z, st.scrollX, (t0 + 20) / z - e.y);
  }
  function removeItem(kind, id) {
    const e = findEl(id); if (!e) return false; const it = itemOf(e), s = secOf(it.cd.sid);
    return commitWith((get, put, add) => { put(e, { isDeleted: true }); if (s) packInto(s, items(it.cd.sid, kind).filter(x => x.id !== e.id), get, put, add); return true; });
  }
  async function dupItem(kind, id) {
    const e = findEl(id); if (!e) return null; const it = itemOf(e), cd = clone(it.cd); cd.id = nid(kind === 'part' ? 'q' : 'm'); if (kind === 'mail' && cd.m) delete cd.m.ukazka; const s = secOf(cd.sid); if (!s) return null;   // kópia ukážky je už bežný e-mail
    return commitWith((get, put, add) => { const el = mkItem(e.x, e.y + e.height, e.width, e.height, e.fileId, { k: 'cesta', [kind]: cd }); add.push(el); const O = items(cd.sid, kind); O.splice(O.findIndex(x => x.id === e.id) + 1, 0, el); packInto(s, O, get, put, add); setTimeout(() => select(cd.id), 30); return cd.id; });
  }
  function select(id) {
    const A = api(), e = findEl(id); if (!A || !e) return false; A.updateScene({ appState: { selectedElementIds: { [e.id]: true }, selectedGroupIds: {}, editingGroupId: null } });
    if (mode !== 'mapa') { const st = A.getAppState(), z = st.zoom.value, top = (e.y + st.scrollY) * z, bot = (e.y + e.height + st.scrollY) * z; if (top > st.height - 80 || bot < insets.t + 40) tween(z, st.scrollX, (insets.t + 30) / z - e.y); }
    return true;
  }
  function setStepCd(sid, fn) { const s = secOf(sid); if (!s) return false; return commitWith((get, put) => { const c = get(s.card), cd = Object.assign({}, c.customData), ce = Object.assign({}, cd.cesta || {}); fn(ce); cd.cesta = ce; put(c, { customData: cd }); return true; }); }
  function setPageSettings(sid, patch) {
    patch = clone(patch) || {}; const s = secOf(sid); if (!s) return false; const title = patch.title; delete patch.title;
    const url = 'adresa' in patch ? krokUrl(patch.adresa) : null;
    const r = commitWith((get, put) => { const c = get(s.card), cd = Object.assign({}, c.customData), ce = Object.assign({}, cd.cesta || {}); ce.page = Object.assign({}, ce.page || {}, patch); cd.cesta = ce; put(c, { customData: cd });
      if (url != null) liveEls().forEach(e => { const it = itemOf(e), m = it && it.kind === 'mail' && it.cd.m, k = m && m.cta && typeof m.cta === 'object' ? m.cta : null;   // e-maily s tlačidlom na tento krok: nová adresa v tom istom kroku späť
        if (k && k.krok === 'krok:' + sid && (k.url || '') !== url) { const md = clone(it.cd); md.m.cta = Object.assign({}, k, { url }); put(e, { customData: Object.assign({}, e.customData, { mail: md }) }); } });
      return true; });
    if (title != null && s.s.title && String(title).trim() && String(title).trim() !== s.title) renameStep(sid, String(title).trim()); return r;
  }
  function renameStep(sid, t) { const s = secOf(sid); if (!s || !s.s.title) return false; const o = s.s.title; return commitWith((get, put, add, all, rep) => { const [ne] = xConv([{ type: 'text', id: o.id, x: o.x, y: o.y, text: t, fontSize: o.fontSize, fontFamily: o.fontFamily, strokeColor: o.strokeColor, customData: o.customData }], { regenerateIds: false }); ne.version = o.version + 1; ne.versionNonce = nonce(); ne.locked = o.locked; rep(o.id, ne); return true; }); }
  const nonce = () => 1 + Math.floor(Math.random() * 2147483646);   // nový prvok z xConv má versionNonce 0 ako pôvodný názov, Späť by si ich v histórii zamenil
  const setStav = (sid, st) => {   // sid alebo zoznam sid (Poslať Claudovi celú cestu): jeden krok späť
    if (!(STAV[st] || st === '')) return false; if (!Array.isArray(sid)) return setStepCd(sid, ce => { ce.stav = st; });
    const L = sid.map(secOf).filter(Boolean); if (!L.length) return false;
    return commitWith((get, put) => { L.forEach(s => { const c = get(s.card), cd = Object.assign({}, c.customData), ce = Object.assign({}, cd.cesta || {}); ce.stav = st; cd.cesta = ce; put(c, { customData: cd }); }); return true; });
  };
  const nextWeb = sid => { const S = secs(liveEls()), i = S.findIndex(s => s.sid === sid); const n = S.slice(i + 1).find(s => s.typ === 'web'); return n ? n.sid : ''; };
  const ofKind = kind => e => isItem(e) && (!kind || itemOf(e).kind === kind);
  function boardLook(kind) { const L = liveEls().filter(ofKind(kind)); if (!L.length) return 'web'; const p = L.filter(e => itemOf(e).cd.look === 'pen').length; return p === L.length ? 'pen' : p ? 'mix' : 'web'; }
  async function setLook(l, kind) {   // kind 'part' | 'mail' = len časti stránok alebo len e-maily (editor), inak všetko
    await ready; l = l === 'pen' ? 'pen' : 'web'; kind = kind === 'part' || kind === 'mail' ? kind : null; const A = api(); if (!A) return false; const L0 = A.getSceneElements().filter(ofKind(kind)); if (!L0.length) return false; say(l === 'pen' ? 'Kreslím ceruzkou…' : 'Kreslím ako na webe…');
    const S = secs(A.getSceneElements()), D = []; S.forEach(s => { if (s.typ === 'mail') { if (kind !== 'part') mails(s.sid).forEach(x => D.push([x.id, 'mail', x.n, x.kedy])); } else if (kind !== 'mail') items(s.sid, 'part').forEach(e => D.push([e.customData.part.id, 'part'])); });
    const W = await Promise.all(D.map(async ([id, kind, n, kedy]) => { const e = findEl(id); if (!e) return null; const cd = Object.assign({}, itemOf(e).cd, { look: l }), w = want(kind === 'part' ? descPart(cd) : descMail(cd, n, kedy)); const r = await w.p; return { id, kind, cd, fid: w.fid, r }; }));
    if (api() !== A) return false; W.forEach(x => x && addFile(x.fid, x.r));
    commitWith((get, put, add) => { W.forEach(x => { if (!x) return; const e = findEl(x.id); if (e) put(e, { fileId: x.fid, width: x.r.w, height: x.r.h, customData: Object.assign({}, e.customData, { [x.kind]: Object.assign({}, x.cd, x.r.hc ? { hc: x.r.hc } : {}) }) }); });
      S.filter(s => s.typ === 'web' || s.typ === 'mail').forEach(s => packInto(s, items(s.sid, s.typ === 'mail' ? 'mail' : 'part').map(get), get, put, add)); });
    hush(l === 'pen' ? 'Kreslím ceruzkou…' : 'Kreslím ako na webe…'); emit('look', l); return true;
  }

  /* ---------- nová stránka a predvolená cesta ---------- */
  function bubbles(x, y, labels, o) {   // ceruzkové bubliny pod sebou (Odkiaľ prídu, Renta plán)
    const els = [], B = []; labels.forEach((t, i) => { const yy = y + i * (o.h + o.gap), g = (o.gold || []).includes(i);
      const E = xConv([{ type: 'ellipse', x, y: yy, width: o.w, height: o.h, strokeColor: g ? '#8a6a1f' : '#8a7058', backgroundColor: g ? '#c9992f' : '#dfd0b6', fillStyle: 'hachure', strokeWidth: 1.5, roughness: 1.7, label: { text: t, fontSize: o.fs || 28, fontFamily: 1, strokeColor: INK } }], { regenerateIds: true }); B.push(E[0]); els.push(...E); });   // ako schválený návrh: béžové ceruzkové elipsy, Klient zlatý (farby CPEN)
    if (o.arrows && typeof xArrow === 'function') for (let i = 1; i < B.length; i++) { const ar = xArrow(B[i - 1], B[i], INK); B[i - 1].boundElements = (B[i - 1].boundElements || []).concat({ id: ar.id, type: 'arrow' }); B[i].boundElements = (B[i].boundElements || []).concat({ id: ar.id, type: 'arrow' }); els.push(ar); }
    return { els, w: o.w, h: labels.length * o.h + (labels.length - 1) * o.gap };
  }
  function defMails() {
    const X = (window.WMAIL && WMAIL.examples) || [], out = X.map(m => ({ id: nid('m'), m: clone(m), look: 'web', note: '' }));
    NAMETY.forEach(([t, q, k], i) => out.push({ id: nid('m'), m: Object.assign(window.WMAIL ? WMAIL.blank() : {}, { nazov: t, namet: true, plan: (X.length + i + 1) + ' · ' + t, otazka: q, krok: k, den: null }), look: 'web', note: '' }));
    return out;
  }
  async function renderAll(S) { const J = []; S.forEach(s => { (s.parts || []).forEach(c => { const w = want(descPart(c)); c.fid = w.fid; J.push(w.p.then(r => { c.r = r; c.hc = r.hc; })); }); (s.mails || []).forEach((c, i) => { const w = want(descMail(c, i + 1, '')); c.fid = w.fid; J.push(w.p.then(r => { c.r = r; c.hc = r.hc; })); }); }); await Promise.all(J); }
  function lay(S, x0, y0, n0) {   // sekcie zľava doprava, karty zarovnané hore; vráti prvky a polohy
    const P = XSG.PAD, out = [], made = {}; let x = x0, n = n0; const TF = XSG.TF; XSG.TF = 60;
    try { for (const S1 of S) {
      n++; const cx = x + P, top = y0 + P; let cw = 0, chh = 0; const content = [];
      if (S1.parts) { cw = COLW; let y = top + BAR; S1.parts.forEach(c => { content.push([c, cx, y]); y += c.r.h; }); chh = BAR + (S1.parts.length ? y - top - BAR : EMPTY); }
      else if (S1.mails) { cw = MAILW; let y = top; S1.mails.forEach(c => { y += PILL + PGAP; content.push([c, cx, y]); y += c.r.h + MGAP; }); chh = S1.mails.length ? y - top - MGAP : EMPTY; }
      else if (S1.bubbles) { const b = bubbles(cx, top, S1.bubbles, S1.bo); out.push(...b.els); cw = b.w; chh = b.h; if (S1.note) { const [t] = xConv([{ type: 'text', x: cx, y: top + b.h + 30, text: S1.note, fontSize: 21, fontFamily: 1, strokeColor: MUTE }]); out.push(t); cw = Math.max(cw, t.width); chh += 30 + t.height; } }
      const Rr = [x, y0, x + cw + 2 * P, y0 + chh + 2 * P], sm = xSecMake(Rr, { n, title: S1.title, f: IVORY, b: 'line', pen: true, route: true });
      sm.s.card.customData = Object.assign({}, sm.s.card.customData, { cesta: clone(S1.cesta) }); made[S1.k || n] = { sid: sm.sid, R: Rr }; S1.sid = sm.sid;
      out.unshift(...sm.els); content.forEach(([c, xx, yy]) => { c.sid = sm.sid; c.x = xx; c.y = yy; }); x = Rr[2] + GAP;
    } } finally { XSG.TF = TF; }
    return { out, made, right: x - GAP };
  }
  function itemsOf(S) { const out = []; S.forEach(s => { (s.parts || []).forEach(c => out.push(mkItem(c.x, c.y, c.r.w, c.r.h, c.fid, { k: 'cesta', part: { id: c.id, sid: c.sid, key: c.key, o: c.o, p: c.p, form: c.form, note: c.note, look: c.look, w: c.w, hc: c.hc } })));
    (s.mails || []).forEach(c => out.push(mkItem(c.x, c.y, c.r.w, c.r.h, c.fid, { k: 'cesta', mail: { id: c.id, sid: c.sid, m: c.m, look: c.look, note: c.note, hc: c.hc } }))); }); return out; }
  const mkPart = key => ({ id: nid('q'), key, o: normO(key), p: {}, form: defForm(key, ''), note: '', look: 'web', w: WD });
  const defSpec = () => [{ k: 'zdroj', title: 'Odkiaľ prídu', cesta: { typ: 'zdroj' }, bubbles: ['Instagram', 'YouTube', 'Facebook'], bo: { w: 260, h: 92, gap: 34, fs: 30 } },
      { k: 'lead', title: 'Lead stránka', cesta: { typ: 'web', stav: 'web', page: PAGE.lead }, parts: LEAD.filter(PART).map(mkPart) },
      { k: 'dak', title: 'Ďakovná', cesta: { typ: 'web', stav: 'pisem', page: PAGE.dak }, parts: dakOrder().filter(PART).map(mkPart) },
      { k: 'mail', title: 'E-maily', cesta: { typ: 'mail', stav: 'pisem', page: PAGE.mail }, mails: defMails() },
      { k: 'kurz', title: 'Kurz', cesta: { typ: 'web', stav: 'web', page: PAGE.kurz }, parts: KURZ.filter(PART).map(mkPart) },
      { k: 'plan', title: 'Renta plán', cesta: { typ: 'plan' }, bubbles: ['Krátky hovor', 'Stratégia do 7 dní', 'Ostávam pri tebe'], bo: { w: 360, h: 120, gap: 56, arrows: 1, fs: 28 }, note: 'Hovor cez Google Meet, najviac 30 minút.\nHovor aj stratégia sú zadarmo.' }];
  let warm = null;
  function prewarm() {   // dlaždica: časti predvolenej cesty sa kreslia už počas otvárania tabule (rovnaký obsah = rovnaký súbor)
    libWrap(); if (!warm) warm = ready.then(() => { libWrap(); const S = defSpec(); return renderAll(S).then(() => true); }).catch(() => false); return warm;
  }
  async function build() {
    await ready; libWrap(); const A = api(); if (!A) return false; const bd = board(), t0 = performance.now(); say('Skladám cestu zákazníka…'); try { xStat('Skladám cestu…'); } catch (e) {}
    try { const em = document.getElementById('xempty'); if (em) em.hidden = true; } catch (e) {}
    const S = defSpec();
    await renderAll(S); if (api() !== A || board() !== bd) return false; T.render = Math.round(performance.now() - t0);
    const g = lay(S, 0, 0, 0), dak = S.find(s => s.k === 'dak'); S.find(s => s.k === 'lead').parts.forEach(c => { if (c.form && c.form.akcia === 'ecomail') c.form.dalej = dak.sid; });
    const plan = g.made.plan, kx = plan.R[2] + 170, ky = XSG.PAD + 40, goal = bubbles(kx, ky, ['Klient'], { w: 240, h: 110, gap: 0, fs: 32, gold: [0] });
    const [ar] = xConv([{ type: 'arrow', x: plan.R[2] + 14, y: ky + 55, width: kx - plan.R[2] - 28, height: 1, points: [[0, 0], [kx - plan.R[2] - 28, 0]], strokeColor: INK, strokeWidth: 2, roughness: 1 }]);
    S.forEach(s => (s.parts || []).concat(s.mails || []).forEach(c => addFile(c.fid, c.r)));
    const add = g.out.concat(itemsOf(S), goal.els, [ar]);
    try { A.history.clear(); } catch (e) {}   // nová tabuľa: zložená cesta je prvý krok histórie, ⌘Z hneď po nej tabuľu nevyprázdni
    xSecPut({ elements: xSecOrder(A.getSceneElementsIncludingDeleted().concat(add)), appState: { selectedElementIds: {}, selectedGroupIds: {} }, commitToHistory: true });
    try { xSecRt = '~'; xSecWatch(true); } catch (e) {}
    await mount(); mode = 'mapa'; try { localStorage.setItem(modeKey(), 'mapa'); } catch (e) {} chrome();
    setTimeout(() => { if (api() === A) camera(true); }, 80); try { xStat('Uložené'); } catch (e) {} hush('Skladám cestu zákazníka…');
    T.build = Math.round(performance.now() - t0); emit('build', { ms: T.build }); return true;
  }
  async function addPage(tpl, opt) {
    await ready; opt = opt || {}; const A = api(); if (!A) return null; const t = TPL[tpl] || TPL.prazdna, keys = t[1]().filter(PART), live = A.getSceneElements();
    const S = [{ k: 'nova', title: opt.title || t[0], cesta: { typ: 'web', stav: 'napad', page: Object.assign({ adresa: '', viditelnost: 'skryta', titulok: '', popis: '', obrazok: '' }, opt.page || {}) }, parts: keys.map(k => Object.assign(mkPart(k), { look: boardLook() === 'pen' ? 'pen' : 'web' })) }];
    await renderAll(S); if (api() !== A) return null;
    const b = live.length ? Lib().getCommonBounds(live) : [0, 0, 0, 0], st0 = secs(live), n0 = Math.max(0, ...xSecList(true).filter(s => s.n && !s.pod).map(s => s.n)), y0 = st0.length ? Math.min(...st0.map(s => s.card.y)) : 0;
    const g = lay(S, opt.x != null ? opt.x : b[2] + GAP, opt.y != null ? opt.y : y0, n0); S[0].parts.forEach(c => addFile(c.fid, c.r));
    xSecPut({ elements: xSecOrder(A.getSceneElementsIncludingDeleted().concat(g.out, itemsOf(S))), appState: { selectedElementIds: {}, selectedGroupIds: {} }, commitToHistory: true });
    try { xSecRt = '~'; xSecWatch(true); } catch (e) {} if (!mounted) await mount(); lastSig = ''; setTimeout(() => watch(true), 0);
    curPage = S[0].sid; savePage(); if (mode === 'web') setTimeout(() => camera(), 60); emit('page', curPage); return S[0].sid;
  }
  async function addMail(m, opt) {
    await ready; opt = opt || {}; const sid = opt.sid || mailSid(), s = secOf(sid); if (!s || s.typ !== 'mail') throw new Error('Na tabuli nie je sekcia E-maily');
    const cd = { id: nid('m'), sid, m: Object.assign(WMAIL.blank(), clone(m) || {}), look: opt.look || (boardLook() === 'pen' ? 'pen' : 'web'), note: '' };
    const L0 = items(sid, 'mail'); let i = opt.after ? L0.findIndex(e => e.customData.mail.id === opt.after) + 1 : opt.index != null ? opt.index : L0.length; i = clamp(i < 0 ? L0.length : i, 0, L0.length);
    const w = want(descMail(cd, i + 1, '')), r = await w.p; if (!api()) return null; addFile(w.fid, r); cd.hc = r.hc;
    return commitWith((get, put, add) => { const el = mkItem(s.card.x + XSG.PAD, s.card.y + XSG.PAD, r.w, r.h, w.fid, { k: 'cesta', mail: cd }); add.push(el); const O = items(sid, 'mail'); O.splice(i, 0, el); packInto(s, O, get, put, add); setTimeout(() => select(cd.id), 30); return cd.id; });
  }

  /* ---------- pri otvorení: nakresliť chýbajúce súbory cp-* (volá patchnutý xIkFill aj pre náhľady tabúľ) ---------- */
  window.xPartFill = async (els, F) => {
    await ready; libWrap(); const t0 = performance.now(), live = (els || []).filter(e => e && !e.isDeleted), J = [];
    Object.keys(F || {}).forEach(id => { if (/^ceu-/.test(id) && F[id] && F[id].dataURL) UPF.set(id, F[id].dataURL); });   // nahraté fotky sú v uloženej tabuli, ešte pred xApi
    const ms = new Map(); live.forEach(e => { const it = itemOf(e); if (it && it.kind === 'mail') { if (!ms.has(it.cd.sid)) ms.set(it.cd.sid, []); ms.get(it.cd.sid).push(e); } });
    const pos = new Map(); ms.forEach(L => { L.sort((a, b) => a.y - b.y); let prev; L.forEach((e, i) => { const d = e.customData.mail.m && e.customData.mail.m.den; pos.set(e.id, [i + 1, pillText(d, prev, i + 1)]); if (has(d)) prev = d; }); });
    live.forEach(e => { if (!/^cp-/.test(e.fileId || '') || F[e.fileId]) return; const it = itemOf(e); if (!it) return; const ps = pos.get(e.id) || [1, ''];
      const w = want(it.kind === 'part' ? descPart(it.cd) : descMail(it.cd, ps[0], ps[1])); J.push(w.p.then(r => { F[e.fileId] = fileOf(e.fileId, r); if (w.fid !== e.fileId) F[w.fid] = fileOf(w.fid, r); })); });
    await Promise.all(J); T.fill = Math.round(performance.now() - t0); return F;
  };

  /* ---------- export pre Clauda ---------- */
  function sectionEls(s, live) { const c = s.card, R = [c.x, c.y, c.x + c.width, c.y + c.height], L = Lib(); const hs = [s.s.badge, s.s.num, s.s.title].filter(Boolean).map(e => e.id);
    return live.filter(e => { if (hs.includes(e.id) || e.id === c.id) return true; if (e.type === 'text' && e.containerId) { const p = live.find(x => x.id === e.containerId); if (!p) return false; e = p; } const b = L.getCommonBounds([e]), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; return cx >= R[0] && cx <= R[2] && cy >= R[1] && cy <= R[3]; }); }
  function freeTexts(s, live) { return sectionEls(s, live).filter(e => e.type === 'text' && !isDer(e) && !(e.customData && (e.customData.k === 'sek' || e.customData.k === 'cesta-up')) && !(e.containerId && isDer(live.find(x => x.id === e.containerId) || null))).map(e => String(e.text || '').trim()).filter(Boolean); }
  function exportData(scope) {
    const live = liveEls(), S = secs(live), name = ((typeof xIdx !== 'undefined' && xIdx || []).find(b => b.id === board()) || {}).name || 'Tabuľa';
    const pick = scope == null || scope === 'all' ? S : scope === 'web' ? S.filter(s => s.sid === currentPage()) : scope === 'mail' ? S.filter(s => s.typ === 'mail') : S.filter(s => s.sid === scope);
    const nm = sid => { const q = S.find(s => s.sid === sid); return q ? q.title : ''; };
    return { format: 'jsmentor-cesta', v: 1, board: name, date: new Date().toISOString().slice(0, 10), steps: pick.map(s => {
      const o = { n: s.n, sid: s.sid, title: s.title, type: s.typ, state: s.stav || '', stateName: (STAV[s.stav] || [''])[0], settings: clone(s.page) || {}, notes: freeTexts(s, live) };
      if (s.typ === 'web') o.parts = items(s.sid, 'part').map(partInfo).map(p => ({ key: p.key, name: p.name, layout: p.o.layout, background: p.o.dark ? 'tmavé' : 'svetlé', o: p.o, fields: linkP(p.key, p.p, true), changed: p.changed, form: p.form ? Object.assign({}, p.form, p.form.dalej ? { dalej: adresa(p.form.dalej).abs, dalejNazov: nm(p.form.dalej) } : {}) : null, note: p.note, look: p.look }));
      if (s.typ === 'mail') o.mails = mails(s.sid).map(x => ({ n: x.n, when: x.kedy, day: x.m.den, kind: x.namet ? 'námet' : x.ukazka ? 'ukážka' : 'e-mail', model: x.m, note: x.note, html: x.namet || !window.WMAIL ? null : (() => { try { return WMAIL.html(x.m); } catch (e) { return null; } })() }));
      return o; }) };
  }
  function exportText(scope) {   // čitateľné zhrnutie v slovenčine (do schránky pre Clauda)
    const D = exportData(scope), L = ['# ' + D.board + ' (' + D.date + ')'];
    D.steps.forEach(s => { L.push('', '## ' + s.n + '. ' + s.title + (s.stateName ? ' · ' + s.stateName : ''));
      if (s.settings && s.settings.adresa) L.push('Adresa: ' + s.settings.adresa + (s.settings.viditelnost === 'verejna' ? ' (verejná)' : ' (skrytá)'));
      (s.parts || []).forEach((p, i) => { L.push('', (i + 1) + '. ' + p.name + ' [' + p.key + '], rozloženie ' + p.layout + ', ' + p.background); p.changed.forEach(k => L.push('   ' + k + ': ' + JSON.stringify(p.fields[k]))); if (p.form) L.push('   formulár: ' + JSON.stringify(p.form)); if (p.note) L.push('   poznámka: ' + p.note); });
      (s.mails || []).forEach(m => L.push('', 'E-mail ' + m.n + ' (' + m.when + ', ' + m.kind + '): ' + (m.model.pred || m.model.nazov || '') + (m.model.pre ? ' / ' + m.model.pre : '')));
      s.notes.forEach(t => L.push((s.type === 'web' || s.type === 'mail' ? 'Poznámka: ' : 'Na tabuli: ') + t)); });
    return L.join('\n');
  }
  async function exportPng(scope) {   // PNG s vloženou tabuľou (dá sa nahrať späť) a s údajmi cesty v kúsku tEXt „jsmentor-cesta“
    libWrap(); const A = api(), live = A.getSceneElements(), S = secs(live), pick = scope == null || scope === 'all' ? null : S.filter(s => scope === 'web' ? s.sid === currentPage() : scope === 'mail' ? s.typ === 'mail' : s.sid === scope);
    const els = pick ? [...new Set(pick.flatMap(s => sectionEls(s, live)))] : live; if (!els.length) return null;
    const blob = await Lib().exportToBlob({ elements: els, files: A.getFiles(), mimeType: 'image/png', exportPadding: 40, appState: { exportBackground: true, viewBackgroundColor: A.getAppState().viewBackgroundColor || '#f8f5ef', exportEmbedScene: true }, getDimensions: (w, h) => { const sc = Math.min(2, 7000 / Math.max(w, h)); return { width: Math.round(w * sc), height: Math.round(h * sc), scale: sc }; } });
    const u = new Uint8Array(await blob.arrayBuffer()), kw = 'jsmentor-cesta', txt = b64(JSON.stringify(exportData(scope))), data = new TextEncoder().encode(kw + '\0' + txt);
    const chunk = new Uint8Array(12 + data.length), dv = new DataView(chunk.buffer); dv.setUint32(0, data.length); chunk.set(new TextEncoder().encode('tEXt'), 4); chunk.set(data, 8); dv.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
    const end = u.length - 12; const out = new Uint8Array(u.length + chunk.length); out.set(u.subarray(0, end), 0); out.set(chunk, end); out.set(u.subarray(end), end + chunk.length);
    return new Blob([out], { type: 'image/png' });
  }
  async function sendFallback() {   // kým cesta-ui.js nemá vlastné okno: stiahne obrázok s údajmi a zhrnutie dá do schránky
    const sc = mode === 'mail' ? 'mail' : 'web', s = secOf(sc === 'mail' ? mailSid() : currentPage()); if (!s) return say('Najprv vyber stránku');
    try { const bl = await exportPng(sc); if (!bl) return say('Na stránke zatiaľ nič nie je'); dlSave(bl, (s.title || 'Cesta').replace(/[\\/:*?"<>|]+/g, ' ').trim() + ' (pre Clauda).png');
      let clip = false; try { await navigator.clipboard.writeText(exportText(sc)); clip = true; } catch (e) {}
      say(clip ? 'Obrázok stiahnutý, popis je v schránke. Vlož oboje Claudovi.' : 'Obrázok pre Clauda stiahnutý'); } catch (e) { console.error(e); say('Obrázok sa nepodarilo pripraviť'); }
  }

  function pdfRest(rest, G) {   // PDF po stranách (volá patchnutý xPdfGroups): voľný prvok tesne vpravo od kroku cesty (Klient so šípkou, poznámka) ide na stranu toho kroku
    const L = Lib(), C = G.map(g => g.find(e => e.customData && e.customData.k === 'sek' && e.customData.cesta && (typeof xSR !== 'function' || xSR(e) === 'card')) || null);
    if (!C.some(Boolean)) return rest;
    const out = (rest || []).filter(e => { const b = L.getCommonBounds([e]); let best = -1, bd = 1e9;
      C.forEach((c, i) => { if (!c) return; const gap = b[0] - (c.x + c.width); if (gap < -20 || gap > 700 || b[3] < c.y || b[1] > c.y + c.height) return; if (gap < bd) { bd = gap; best = i; } });
      if (best < 0) return true; G[best].push(e); return false; });
    pdfSplit(G, C); return out;
  }
  const PDF_LIM = 700;   // vysoká stránka alebo dlhý rad e-mailov: na jednu stranu PDF ide najviac toľko výšky tabule, inak je všetko nečitateľne malé
  function pdfSplit(G, C) {   // delí sa medzi časťami (alebo e-mailmi), každá strana dostane kus karty kroku a na prvej je hlavička kroku
    const L = Lib();
    for (let i = G.length - 1; i >= 0; i--) {
      const g = G[i], card = C[i], typ = card && (card.customData.cesta || {}).typ; if (typ !== 'web' && typ !== 'mail') continue;
      const b = L.getCommonBounds(g); if (b[3] - b[1] <= PDF_LIM * 1.2) continue;
      const its = g.filter(e => isItem(e) && itemOf(e).kind === (typ === 'web' ? 'part' : 'mail')).sort((a, c) => a.y - c.y); if (its.length < 2) continue;
      const cuts = []; let top = b[1]; its.forEach((e, j) => { if (j && e.y + e.height - top > PDF_LIM) { const y = typ === 'mail' ? e.y - PILL - PGAP - 2 : e.y - 1; cuts.push(y); top = y; } });
      if (!cuts.length) continue;
      const band = [-1e12, ...cuts, 1e12], parts = cuts.map(() => []).concat([[]]);
      g.forEach(e => { if (e === card) return; const eb = L.getCommonBounds([e]), cy = (eb[1] + eb[3]) / 2; let k = 0; while (k < parts.length - 1 && cy >= band[k + 1]) k++; parts[k].push(e); });
      const pages = parts.filter(q => q.length).map(q => { const qb = L.getCommonBounds(q), y0 = Math.max(card.y, qb[1] - XSG.PAD), y1 = Math.min(card.y + card.height, qb[3] + XSG.PAD);
        return y1 > y0 + 4 ? [Object.assign({}, card, { y: y0, height: y1 - y0, boundElements: null }), ...q] : q; });
      G.splice(i, 1, ...pages);
    }
  }

  /* ---------- rozhranie ---------- */
  window.xCesta = {
    v: V, ready, T, K, COLW, MAILW,
    isCesta: els => (els || liveEls()).some(isCestaEl), derived: isDer, isItem,
    build, prewarm, mount, watch: f => watch(f), act,
    mode: () => mode, setMode, look: kind => boardLook(kind), setLook: (l, kind) => setLook(l, kind),
    on: onEv, steps, page, currentPage, setCurrentPage, catalog,
    addPart: (sid, key, o) => addPart(sid, key, o), updatePart: (id, p, o) => updateItem('part', id, p, o), movePart: (id, to) => moveItem('part', id, to), dupPart: id => dupItem('part', id), removePart: id => removeItem('part', id),
    select, selection, pageSettings: sid => { const s = secOf(sid); return s ? clone(s.page) || {} : null; }, setPageSettings, setStav, renameStep, addPage,
    mails, addMail, updateMail: (id, p, o) => updateItem('mail', id, p, o), removeMail: id => removeItem('mail', id), moveMail: (id, to) => moveItem('mail', id, to), dupMail: id => dupItem('mail', id),
    renderPart: async (key, p, o, opt) => { await ready; const r = await webSvg(key, full(key, p), normO(key, o), (opt && opt.w) === 390 ? 390 : WD); return { dataURL: r.dataURL, h: r.h, w: r.w }; },
    partDoc: (key, p, o) => WPARTS.doc(key, linkP(key, fixHl(resolveUp(full(key, p)), key), true), normO(key, o)), adresa, fixHl: p => fixHl(clone(p)),
    upload: (id, dataURL) => { if (/^ceu-/.test(id) && dataURL) UPF.set(id, dataURL); }, uploadData: x => upData(String(x || '').replace(/^ceu[:-]/, '')),
    renderMail: async (m, o) => { await ready; const r = await want(descMail({ m, look: (o && o.look) || 'web' }, (o && o.n) || 1, (o && o.kedy) || '')).p; return { dataURL: r.dataURL, w: r.w, h: r.h }; },
    fotky: () => clone(KAT.fotky || []), videa: () => clone(KAT.videa || []), recenzie: () => clone(KAT.recenzie || []),
    busy: () => runN + runQ.length, cached: () => RD.size,
    exportData, exportText, exportPng, pdfRest, setInsets: o => { Object.assign(insets, o || {}); }, insets: () => Object.assign({}, insets), refresh: () => { lastSig = ''; paused = false; spin = []; watch(true); }
  };
})();
