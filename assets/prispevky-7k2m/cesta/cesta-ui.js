/* cesta-ui.js · editor cesty zákazníka v Štúdiu obsahu (Tabule)
   Web: vľavo Časti stránky (knižnica častí a celé stránky), vpravo vybraná časť alebo nastavenia stránky.
   E-maily: vľavo poradie e-mailov, vpravo vybraný e-mail alebo nastavenia e-mailov.
   Náhľad naostro (počítač a mobil) a Poslať Claudovi (PNG s údajmi cesty a HTML stránok).
   Stavia na window.xCesta (cesta.js, pozri API.md). Jadro ho načíta raz, pred prvým 'mount'. */
(() => {
  'use strict';
  const X = window.xCesta; if (!X || window.xCestaUI) return;
  const me = document.currentScript, V = (me && (/[?&]v=([^&#]+)/.exec(me.src) || [])[1]) || '1';
  const DIR = '/assets/prispevky-7k2m/cesta/', QV = '?v=' + encodeURIComponent(V), SITE = 'https://www.jsmentor.sk';
  const LPW = 420, RPW = 364;   // miesto, ktoré panely zaberú (kamera ich obíde)

  /* ---------- drobnosti ---------- */
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nb1 = h => String(h).split(' ').reduce((o, w, i, a) => o + w + (i < a.length - 1 ? (/^[(„]?[aikosuvzAIKOSUVZ]$/.test(w) ? '&nbsp;' : ' ') : ''), '');   // jednopísmenové slovo (a, v, s, z, k, o, u, i) nesmie ostať na konci riadku: pevná medzera za ním (len v HTML, ktoré už prešlo esc)
  const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const api = () => (typeof xApi !== 'undefined' ? xApi : null);
  const Lib = () => window.ExcalidrawLib;
  const pl = (n, a, b, c) => (n === 1 ? a : n >= 2 && n <= 4 ? b : c);
  const nCast = n => n + ' ' + pl(n, 'časť', 'časti', 'častí');
  const say = (t, ms) => { try { toast(t); if (ms) { clearTimeout(toastT); toastT = setTimeout(() => { const o = $('toast'); if (o) o.classList.remove('on'); }, ms); } } catch (e) {} };
  const words = s => (window.WMAIL ? WMAIL.words(s || '') : String(s || '').trim().split(/\s+/).filter(Boolean).length);
  const getIn = (o, path) => String(path).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  function setIn(o, path, v) { const ks = String(path).split('.'); let t = o; for (let i = 0; i < ks.length - 1; i++) { const k = ks[i]; if (t[k] == null || typeof t[k] !== 'object') t[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; t = t[k]; } t[ks[ks.length - 1]] = v; }
  const hashStr = s => { let h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57 ^ s.length; for (let i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };
  const abs = s => { s = String(s || ''); if (!s) return ''; if (/^ceu:/.test(s)) return X.uploadData(s) || ''; if (/^(data|blob|https?):/i.test(s)) return s; return SITE + '/' + s.replace(/^\/+/, ''); };
  const relp = s => String(s || '').replace(/^https?:\/\/(www\.)?jsmentor\.sk\//, '').replace(/^\/+/, '').split(/[?#]/)[0];
  const fileName = s => String(s || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  const isUrl = s => /^(https?:\/\/|mailto:|tel:|#)/i.test(String(s || '').trim());
  /* adresy (Kolo 4): jedno pravidlo X.adresa() z jadra pre polia, kontroly a exporty */
  const ADRF = /(?:^|\.)to$|^@form\.dalej$|^m\.cta\.url$/;   // polia, do ktorých sa píše adresa
  const ADRW = 'Toto nevyzerá ako adresa. Napíš ju celú, napríklad jsmentor.sk/kalendar.';
  const adrOf = (f, v) => { const a = X.adresa(v); return f === 'm.cta.url' ? a.abs : a.v; };   // e-mail potrebuje plnú adresu, stránka si cestu „/…“ nechá
  const adrBad = v => !!String(v == null ? '' : v).trim() && !X.adresa(v).ok;
  const adrWarn = (f, v) => '<div class="ce-iss" data-adr="' + esc(f) + '"' + (adrBad(v) ? '' : ' hidden') + '><p>' + ADRW + '</p></div>';
  const stepRef = v => { const s = String(v || ''); if (!/^s[a-z0-9]{8,12}$/.test(s) || X.adresa(s).k !== 'zla') return false;   // „Po odoslaní“ na krok: id kroku ('s' + čas + náhoda), nie napísané slovo
    const t = parseInt(s.slice(1, 9), 36); return t > 1735689600000 && t < Date.now() + 864e5; };
  // skoky na iné časti tej istej stránky: kotva časti, ako sa volá v ponuke, a veta, keď na stránke nie je
  const KOTVY = { 'kurz-kapitoly': ['#kapitoly', 'kapitoly', 'ktoré na tejto stránke nie sú'], 'kurz-cislo': ['#renta-cislo', 'Renta číslo', 'ktoré na tejto stránke nie je'],
    'kurz-skore': ['#renta-skore', 'Renta skóre', 'ktoré na tejto stránke nie je'], 'lead-prekoho': ['#pre-koho', 'časť Pre koho je kurz', 'ktorá na tejto stránke nie je'],
    'lead-program': ['#program', 'program kurzu', 'ktorý na tejto stránke nie je'], 'lead-referencie': ['#referencie', 'skúsenosti ľudí', 'ktoré na tejto stránke nie sú'],
    'lead-otazky': ['#otazky', 'výhovorky', 'ktoré na tejto stránke nie sú'] };
  const kotva = to => { const k = Object.keys(KOTVY).find(q => KOTVY[q][0] === String(to || '').trim()); return k ? { key: k, id: KOTVY[k][0], n: KOTVY[k][1], nie: KOTVY[k][2] } : null; };
  const pageKeys = sid => { const pg = sid && X.page(sid); return pg ? pg.parts.map(q => q.key) : []; };
  const plain = s => String(s == null ? '' : s).replace(/\*\*|\[\[|\]\]/g, '').replace(/\s+/g, ' ').trim();
  const IC = {
    parts: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 13h8M8 16.5h5"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
    send: '<path d="M21 3 10.2 13.8M21 3l-6.6 18-4.2-7.2L3 9.6z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', ok: '<path d="M5 12.5l4.2 4.2L19 7"/>', warn: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    dup: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    set: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    pc: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>', phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    img: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5.5-5.5L6 19.5"/>',
    crop: '<path d="M6.5 2.5v13a2 2 0 0 0 2 2h13M2.5 6.5h13a2 2 0 0 1 2 2v13"/>',
    upl: '<path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    dl: '<path d="M12 4v11.5M7.5 11 12 15.5l4.5-4.5M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    chev: '<path d="M9 6l6 6-6 6"/>', play: '<path d="M9 7.5v9l7.5-4.5z"/>'
  };
  const sv = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>';

  /* ---------- vzhľad: krémové panely Štúdia, hnedá a zlatá ---------- */
  const F = '"Matter",system-ui,sans-serif';
  const STYLE = `
.xb.ce-lp .x-mini{visibility:hidden}
.xb.ce-web .excalidraw .App-menu__left,.xb.ce-mail .excalidraw .App-menu__left{display:none!important}
.xb.ce-isel .x-style,.xb.ce-isel .excalidraw .App-menu__left{display:none!important}
.xb.mob .x-ce,.xb.cl .x-ce,.xb.mob .ce-hint,.xb.cl .ce-hint{display:none!important}
.x-tools button.fin.ce-on,.x-tools button.fin.ce-on:hover{background:#3f2e24;color:#f6ecdf}
.x-ce{max-height:calc(100% - 152px);z-index:4}
.x-ce.x-cer{left:auto;right:16px}
.x-ce .fh{min-height:50px}
.x-ce .fh .ce-h{flex:1;min-width:0;display:grid;gap:1px;padding:1px 0 0 8px}
.x-ce .fh .ce-h b{padding:0;font:600 15px ${F};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x-ce .fh .ce-h small{font:500 12px ${F};color:#8a7968;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x-ce .fbody{gap:6px;padding:10px 12px 12px;overscroll-behavior:contain}
.x-ce .ce-p{font:500 13px/1.5 ${F};color:#7a6a5c;margin:2px 4px 4px}
.x-ce .ce-fg{font:600 12.5px ${F};color:#8a7968;margin:10px 4px 0}
.x-ce .fseg{margin:0}
.x-ce .fs{padding:3px 4px 4px}
.x-ce .fseg.f3{grid-template-columns:repeat(3,1fr)} .x-ce .fseg.f4{grid-template-columns:repeat(4,1fr)} .x-ce .fseg.f4 button{font-size:12px}
.x-ce .ce-tabs{margin:6px 0 2px}
.x-ce button.ce-bt,.ce-modal button.ce-bt{width:auto;height:36px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:1px 12px 0;border-radius:10px;background:#f1e9dc;color:#3f2e24;font:600 13px ${F};white-space:nowrap}
.x-ce button.ce-bt:hover,.ce-modal button.ce-bt:hover{background:#e6dccd}
.x-ce button.ce-bt svg,.ce-modal button.ce-bt svg{width:17px;height:17px}
.x-ce .ce-2{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0 2px}
.x-ce .ce-2 .ce-bt{width:100%;padding:1px 8px 0}
.x-ce .ce-top{position:sticky;top:-10px;z-index:3;display:grid;gap:6px;background:#fffdf9;margin:-10px -12px 0;padding:10px 12px 4px}
.x-ce .ce-bot{position:sticky;bottom:-12px;z-index:3;background:#fffdf9;margin:0 -12px -12px;padding:4px 12px 12px;border-top:1px solid rgba(63,46,36,.08)}
.x-ce .ce-sel{position:relative;display:block}
.x-ce .ce-sel select{-webkit-appearance:none;appearance:none;width:100%;height:38px;border:1px solid #d9cbb8;border-radius:10px;background:#fff;padding:1px 34px 0 11px;font:600 14px ${F};color:#3f2e24;outline:none;cursor:pointer;text-overflow:ellipsis}
.x-ce .ce-sel select:focus{border-color:#3f2e24;box-shadow:0 0 0 2px rgba(63,46,36,.14)}
.x-ce .ce-sel::after{content:"";position:absolute;right:14px;top:50%;width:7px;height:7px;border-right:1.8px solid #8a7968;border-bottom:1.8px solid #8a7968;transform:translateY(-70%) rotate(45deg);pointer-events:none}
.x-ce .fa{display:grid;gap:5px;padding:3px 4px 5px;font:500 13.5px/1.3 ${F};color:#5a4a3d;min-width:0}
.x-ce .fa>span{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.x-ce .fa em{font:500 12px ${F};font-style:normal;color:#8a7968;white-space:nowrap}
.x-ce .fa em.ok{color:#2a6647} .x-ce .fa em.bad{color:#ab4132}
.x-ce textarea,.x-ce input.ce-in{width:100%;resize:none;border:1px solid #d9cbb8;border-radius:10px;background:#fff;padding:8px 11px 7px;font:500 14px/1.45 ${F};color:#3f2e24;outline:none;display:block;overflow:hidden;min-height:38px;margin:0}
.x-ce input.ce-in{height:38px}
.x-ce textarea:focus,.x-ce input.ce-in:focus{border-color:#3f2e24;box-shadow:0 0 0 2px rgba(63,46,36,.14)}
.x-ce textarea::placeholder,.x-ce input::placeholder,.ce-modal textarea::placeholder,.ce-modal input::placeholder{color:#b0a08c}
.x-ce .ce-sub{font:500 12.5px ${F};color:#8a7968;margin-top:3px}
.x-ce .ce-hint{font:500 12.5px/1.45 ${F};color:#8a7968;margin:0}
.x-ce .ce-hint.ce-pom{margin:-2px 4px 0}
.x-ce .ce-url{display:flex;align-items:center;border:1px solid #d9cbb8;border-radius:10px;background:#fff;height:38px;padding:0 0 0 11px}
.x-ce .ce-url:focus-within{border-color:#3f2e24;box-shadow:0 0 0 2px rgba(63,46,36,.14)}
.x-ce .ce-url i{font:500 14px ${F};font-style:normal;color:#8a7968;white-space:nowrap;padding-top:1px}
.x-ce .ce-url input{flex:1;min-width:0;border:0;outline:none;background:transparent;font:600 14px ${F};color:#3f2e24;padding:1px 10px 0 1px;height:36px}
.x-ce label.fc{padding:7px 4px 5px}
.x-ce .cw-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 10px;padding:0 2px 6px}
.x-ce .cw-g button{width:auto;height:auto;display:grid;gap:5px;padding:6px 6px 8px;border-radius:12px;text-align:center;align-content:start;justify-items:center}
.x-ce .cw-g button:hover{background:rgba(63,46,36,.05)}
.x-ce .cw-g img,.x-ce .cw-g .ce-noimg{width:100%;height:88px;object-fit:cover;object-position:top center;border-radius:9px;border:1px solid #e6dccd;background:#fffdf9;display:block}
.x-ce .cw-g.tg img,.x-ce .cw-g.tg .ce-noimg{height:158px}
.x-ce .cw-g .ce-noimg{border-style:dashed;border-color:#cbb9a4;display:grid;place-items:center;font:600 12.5px ${F};color:#8a7968}
.x-ce .cw-g b{font:600 13.5px/1.2 ${F};color:#3f2e24;padding:0 2px}
.x-ce .cw-g small{font:500 12px/1.3 ${F};color:#8a7968;padding:0 2px;margin-top:-3px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.x-ce .cm-rail{display:grid;grid-template-columns:minmax(0,1fr);margin:4px 0 8px}
.x-ce .cm-rail button{width:100%;height:auto;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 7px;border-radius:11px;text-align:left;justify-content:flex-start;min-width:0}
.x-ce .cm-rail button.on,.x-ce .cm-rail button.on:hover{background:#f5efe5;color:#3f2e24;box-shadow:inset 0 0 0 1.5px #c9992f}
.x-ce .cm-rail i{width:28px;height:28px;border-radius:50%;background:#d9b15c;display:grid;place-items:center;font:700 13px ${F};color:#3f2e24;font-style:normal;flex:none;padding-top:1px}
.x-ce .cm-rail button.nm i{background:#fffdf9;box-shadow:inset 0 0 0 1.5px #cbb9a4;color:#8a7968}
.x-ce .cm-rail button>div{flex:1;min-width:0}
.x-ce .cm-rail b{display:block;font:600 13.5px ${F};color:#3f2e24;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x-ce .cm-rail small{display:block;font:500 12px ${F};color:#8a7968;margin-top:2px}
.x-ce .cm-gap{font:500 11.5px ${F};color:#8a7968;padding:3px 0 3px 22px;margin-left:21px;border-left:1.5px dashed #cbb9a4}
.x-ce .cm-gap.e{padding:0;height:8px}
.x-ce .st{font:600 11.5px ${F};font-style:normal;padding:3px 8px 2px;border-radius:7px;white-space:nowrap;flex:none}
.x-ce .st.uk{box-shadow:inset 0 0 0 1.5px #3f2e24;color:#3f2e24} .x-ce .st.napad{outline:1.5px dashed #b5a593;outline-offset:-1.5px;color:#8a7968}
.x-ce button.cm-add,.x-ce button.ce-add{width:100%;height:40px;border-radius:11px;box-shadow:inset 0 0 0 1.5px #cbb9a4;font:600 13.5px ${F};color:#5a4a3d;display:grid;place-items:center}
.x-ce button.ce-add{height:36px;margin-top:2px}
.x-ce .cm-chips{display:flex;flex-wrap:wrap;gap:6px;padding:2px 2px 6px}
.x-ce .cm-chips button{width:auto;height:auto;font:600 12.5px ${F};color:#5a4a3d;background:#f1e9dc;padding:7px 10px 6px;border-radius:9px}
.x-ce .cm-chips button:hover{background:#e6dccd}
.x-ce .ce-fmt{display:flex;flex-wrap:wrap;gap:5px}
.x-ce .ce-fmt button{width:auto;height:auto;font:600 12px ${F};color:#5a4a3d;background:#f1e9dc;padding:6px 9px 5px;border-radius:8px}
.x-ce .ce-fmt button:hover{background:#e6dccd}
.x-ce button.cm-note{width:auto;margin:4px 4px 2px;height:38px;border-radius:10px;box-shadow:inset 0 0 0 1.5px #cbb9a4;display:flex;align-items:center;justify-content:flex-start;padding:0 12px;font:600 13px ${F};color:#7a6a5c;background:transparent;border:0;outline-offset:1px}
.x-ce button.cm-note{border:1.5px dashed #cbb9a4;box-shadow:none}
.x-ce .ce-lay{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.x-ce .ce-lay button{width:auto;height:auto;display:grid;gap:4px;padding:4px 4px 6px;border-radius:10px;justify-items:stretch;text-align:center;align-content:start}
.x-ce .ce-lay button.on,.x-ce .ce-lay button.on:hover{background:#f5efe5;color:#3f2e24;box-shadow:inset 0 0 0 1.5px #c9992f}
.x-ce .ce-lay i{display:block;height:58px;border-radius:7px;border:1px solid #e6dccd;background:#f1e9dc center top/100% auto no-repeat}
.x-ce .ce-lay small{font:600 11.5px/1.25 ${F};color:#5a4a3d}
.x-ce .ce-btn .ce-sel{margin-top:1px}
.x-ce .ce-ph .ce-phr{display:flex;gap:10px;align-items:center}
.x-ce .ce-th{width:76px;height:76px;border-radius:10px;overflow:hidden;background:#f1e9dc;border:1px solid #e6dccd;flex:none;display:block}
.x-ce .ce-th img{width:100%;height:100%;object-fit:cover;display:block}
.x-ce .ce-th.ic img{object-fit:contain;padding:8px}
.x-ce .ce-th.sh img{object-fit:contain;object-position:top}
.x-ce .ce-phb{display:grid;gap:6px;min-width:0;flex:1}
.x-ce .ce-phb .ce-bt{width:100%;justify-content:flex-start}
.x-ce button.ce-vp{width:100%;height:auto;display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:11px;border:1px solid #d9cbb8;background:#fff;text-align:left;justify-content:flex-start}
.x-ce button.ce-vp:hover{border-color:#b5a593;background:#fff}
.x-ce button.ce-vp img,.x-ce button.ce-vp .ce-vi{width:74px;height:42px;border-radius:7px;object-fit:cover;flex:none;background:#3f2e24;display:block}
.x-ce button.ce-vp div{flex:1;min-width:0} .x-ce button.ce-vp b{display:block;font:600 13.5px ${F};color:#3f2e24;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .x-ce button.ce-vp small{display:block;font:500 12px ${F};color:#8a7968;margin-top:2px}
.x-ce button.ce-vp svg{width:16px;height:16px;color:#8a7968}
.x-ce .ce-ico{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
.x-ce .ce-ico button{width:100%;height:38px;border-radius:9px;padding:3px}
.x-ce .ce-ico button.on,.x-ce .ce-ico button.on:hover{background:#f5efe5;box-shadow:inset 0 0 0 1.5px #c9992f}
.x-ce .ce-ico img{width:30px;height:30px;object-fit:contain;display:block}
.x-ce .ce-ico button.ce-ico0{grid-column:span 2;border:1.5px dashed #cbb9a4;font:600 11.5px ${F};color:#8a7968;line-height:1.1}
.x-ce .ce-ls{gap:6px}
.x-ce .ce-it{display:grid;gap:4px;padding:8px 8px 6px;border-radius:12px;background:#f8f5ef;border:1px solid #ece3d6}
.x-ce .ce-it .fa{padding:2px 0 3px}
.x-ce .ce-it.one{grid-template-columns:minmax(0,1fr) auto;align-items:start;padding:0;background:none;border:0;gap:4px}
.x-ce .ce-ith{display:flex;align-items:center;gap:6px;min-width:0}
.x-ce .ce-ith b{font:700 13px ${F};color:#3f2e24} .x-ce .ce-ith small{flex:1;min-width:0;font:500 12.5px ${F};color:#8a7968;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x-ce .ce-lb{display:flex;gap:0;flex:none}
.x-ce .ce-lb button{width:28px;height:28px;border-radius:8px}
.x-ce .ce-it.one .ce-lb{padding-top:5px}
.x-ce .ce-lb button svg{width:15px;height:15px}
.x-ce .ce-lb button:disabled{opacity:.28;cursor:default}
.x-ce .ce-grp{display:grid;gap:4px;margin:8px 0 2px;padding-top:10px;border-top:1px solid rgba(63,46,36,.10)}
.x-ce .ce-gh{font:600 14px ${F};color:#3f2e24;margin:0 4px 2px}
.x-ce .ce-chips{display:flex;flex-wrap:wrap;gap:5px;margin:0 4px 4px}
.x-ce .ce-chips span{font:500 12.5px ${F};color:#5a4a3d;background:#f1e9dc;padding:5px 9px 4px;border-radius:8px}
.x-ce .ce-iss{display:grid;gap:4px;margin:0 4px}
.x-ce [hidden],.ce-modal [hidden]{display:none!important}
.x-ce .ce-iss p{margin:0;font:500 12.5px/1.45 ${F};color:#ab4132}
.x-ce .ce-iss p.r{color:#8a6a1f}
.x-ce .ce-iss p.n{color:#8a7968}
.x-ce .ce-box{margin:6px 4px 2px;padding:10px 12px 9px;border-radius:12px;background:#f7e9e3;display:grid;gap:5px}
.x-ce .ce-box p{margin:0;font:500 13px/1.45 ${F};color:#8c3326}
.x-ce .ce-box button{width:auto;height:auto;justify-self:start;padding:5px 10px 4px;border-radius:8px;background:#fffdf9;font:600 12.5px ${F};color:#3f2e24}
.x-ce .ce-ft{padding-top:8px}
.x-ce .ce-acts{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.x-ce .ce-acts button{width:auto;height:54px;display:grid;place-items:center;align-content:center;gap:3px;border-radius:11px;background:#f5efe5;font:600 12px ${F};color:#3f2e24;padding:3px 2px 2px}
.x-ce .ce-acts button:hover{background:#ece3d6}
.x-ce .ce-acts button svg{width:18px;height:18px}
.x-ce .ce-acts button.dng{color:#a5332b}
.x-ce .ce-acts button:disabled{opacity:.35;cursor:default}
.x-ce .ce-go,.x-ce .ce-go:hover{width:auto;height:44px;margin:8px 0 2px;border-radius:12px;background:#3f2e24;color:#f6ecdf;font:600 14.5px ${F};display:grid;place-items:center}
.x-ce .ce-go:hover{background:#2f221a}
#xcehint{z-index:5}
.x-ce .ce-ft,.x-ce .ce-top,.x-ce .ce-bot{z-index:6;background:#fffdf9}
.ce-modal .wzc{position:relative}
.ce-modal .ce-sel{position:relative;display:block}
.ce-modal .ce-sel::after{content:"";position:absolute;right:15px;top:50%;width:7px;height:7px;border-right:1.8px solid #8a7968;border-bottom:1.8px solid #8a7968;transform:translateY(-70%) rotate(45deg);pointer-events:none}
.ce-pick .wzc{width:min(820px,100%);padding:18px 28px 20px;display:flex;flex-direction:column;overflow:hidden}
.ce-pick .pk-b{flex:1;min-height:0;overflow-y:auto;margin:0 -28px;padding:0 28px 8px;overscroll-behavior:contain}
.ce-pick .wzb{flex:none;margin-top:0;padding-top:14px;border-top:1px solid rgba(63,46,36,.1)}
.ce-pick h2{margin-bottom:12px}
.ce-pick .pk-h{font:600 13.5px ${F};color:#5a4a3d;margin:14px 0 8px}
.ce-pick .pk-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.ce-pick .pk-g button{display:grid;gap:6px;padding:6px;border-radius:12px;text-align:left;align-content:start;color:#3f2e24}
.ce-pick .pk-g button:hover{background:rgba(63,46,36,.05)}
.ce-pick .pk-g button.on{background:#f5efe5;box-shadow:inset 0 0 0 1.5px #c9992f}
.ce-pick .pk-g img{width:100%;aspect-ratio:4/3;object-fit:contain;border-radius:9px;background:#f1e9dc;display:block}
.ce-pick .pk-g.ic img{object-fit:contain;padding:12px;background:#f8f5ef}
.ce-pick .pk-g.sh img{object-fit:contain;object-position:top;background:#f8f5ef}
.ce-pick .pk-g b{font:600 12.5px/1.3 ${F};display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ce-pick .pk-v{display:grid;gap:6px}
.ce-pick .pk-v button{display:flex;align-items:center;gap:14px;padding:7px 12px 7px 7px;border-radius:12px;text-align:left;color:#3f2e24}
.ce-pick .pk-v button:hover{background:rgba(63,46,36,.05)}
.ce-pick .pk-v button.on{background:#f5efe5;box-shadow:inset 0 0 0 1.5px #c9992f}
.ce-pick .pk-v img,.ce-pick .pk-v .ce-vi{width:128px;aspect-ratio:16/9;object-fit:cover;border-radius:9px;background:#3f2e24;flex:none;display:block}
.ce-pick .pk-v b{display:block;font:600 14.5px ${F}} .ce-pick .pk-v small{display:block;font:500 13px ${F};color:#8a7968;margin-top:3px}
.ce-pick .pk-o{display:grid;gap:7px;margin:0;padding:12px 0 14px;border-top:1px solid rgba(63,46,36,.1);font:600 13.5px ${F};color:#5a4a3d;flex:none}
.ce-pick .pk-o .wze{margin:2px 0 0}
.ce-pick .pk-o+.wzb{border-top:0;padding-top:0}
.ce-pick .pk-in{display:flex;gap:8px}
.ce-pick .pk-in input{flex:1;min-width:0;height:44px;border:1px solid #d9cbb8;border-radius:11px;background:#fff;padding:1px 13px 0;font:500 15px ${F};color:#3f2e24;outline:none}
.ce-pick .pk-in input:focus{border-color:#3f2e24;box-shadow:0 0 0 3px rgba(63,46,36,.12)}
.ce-pick .pk-in button{height:44px;padding:1px 18px 0;border-radius:11px;background:#3f2e24;color:#f6ecdf;font:600 14px ${F}}
.ce-pick .wzb .nx{display:inline-flex;align-items:center;justify-content:center;gap:9px}
.ce-crop .ccc{display:grid;grid-template-columns:auto 280px;gap:28px;border-radius:24px;background:#fffcf7;padding:26px;max-height:94vh;box-shadow:0 30px 80px rgba(20,14,10,.35)}
.ce-crop .cst{position:relative;margin:4px;border-radius:12px;background:#241e1a;touch-action:none;user-select:none}
.ce-crop .cst>img{display:block;width:100%;height:100%;pointer-events:none;-webkit-user-drag:none;border-radius:12px}
.ce-crop .cmask{position:absolute;inset:0;overflow:hidden;border-radius:12px;pointer-events:none}
.ce-crop .cmask i{position:absolute;box-shadow:0 0 0 4000px rgba(36,30,26,.66)}
.ce-crop .cfr{position:absolute;box-shadow:0 0 0 2.5px #fffcf7;cursor:move;touch-action:none;outline:none}
.ce-crop .cfr:focus-visible{box-shadow:0 0 0 2.5px #fffcf7,0 0 0 5px #c9992f}
.ce-crop .cfr.kr,.ce-crop .cmask i.kr{border-radius:50%}
.ce-crop .cfr i{position:absolute;width:24px;height:24px;margin:-12px;border-radius:50%;background:#d9b15c;border:3px solid #fffcf7;touch-action:none}
.ce-crop h2{font:600 24px/1.2 ${F};color:#3f2e24;margin:0}
.ce-crop p{margin:10px 0 16px;color:#5a4a3d;font:500 14px/1.5 ${F}}
.ce-crop .cshp{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.ce-crop .cshp button{min-height:40px;border-radius:10px;background:#f4eee4;font:600 13.5px ${F};color:#3f2e24;text-align:center;padding:2px 10px 0}
.ce-crop .cshp button:hover{background:#f1e9dc}
.ce-crop .cshp button.on{background:#3f2e24;color:#f6ecdf}
.ce-crop .czm{display:grid;gap:4px;margin-top:16px;font:600 13.5px ${F};color:#5a4a3d}
.ce-crop .czm input{width:100%}
.ce-crop .ckon{display:grid;grid-template-columns:1fr 1.4fr;gap:8px;margin-top:22px}
.ce-crop .ckon button{min-height:50px;border-radius:12px;font:600 15px ${F};background:#f4eee4;color:#3f2e24;text-align:center;padding:2px 14px 0}
.ce-crop .ckon .zlt{background:#d9b15c}
.ce-crop .ccc>div:last-child{display:flex;flex-direction:column;min-width:0}
.ce-crop button:focus-visible{outline:2px solid #c9992f;outline-offset:2px}
.ce-nah{padding:16px}
.ce-nah .nhc{width:min(1380px,100%);height:calc(100vh - 32px);display:flex;flex-direction:column;background:#fffdf9;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px rgba(20,14,10,.35);animation:xwzc .32s cubic-bezier(.22,.61,.36,1)}
.ce-nah .nht{display:flex;align-items:center;gap:14px;padding:12px 14px 12px 22px;border-bottom:1px solid rgba(63,46,36,.1);flex:none}
.ce-nah .nht b{flex:1;min-width:0;font:600 16px ${F};color:#3f2e24;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-nah .nht b small{font:500 13px ${F};color:#8a7968;margin-left:10px}
.ce-nah .nhs{display:grid;grid-template-columns:1fr 1fr;gap:3px;background:#f3ece1;border-radius:12px;padding:3px;width:260px}
.ce-nah .nhs button{height:36px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font:600 13.5px ${F};color:#5a4a3d}
.ce-nah .nhs button svg{width:17px;height:17px}
.ce-nah .nhs button.on{background:#3f2e24;color:#f6ecdf}
.ce-nah .nhx{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;color:#3f2e24}
.ce-nah .nhx:hover{background:rgba(63,46,36,.07)}
.ce-nah .nhb{flex:1;overflow:auto;background:#efe7da;padding:26px 20px 40px;overscroll-behavior:contain}
.ce-nah .nhd{margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 12px 40px rgba(40,28,20,.16)}
.ce-nah .nhbar{height:34px;display:flex;align-items:center;gap:7px;padding:0 14px;background:#f8f5ef;border-bottom:1px solid #e6dccd;font:500 13px ${F};color:#8a7968}
.ce-nah .nhbar i{width:10px;height:10px;border-radius:50%;background:#d9cbb8;flex:none}
.ce-nah .nhbar span{margin-left:10px;background:#fffdf9;border-radius:7px;padding:4px 12px 3px;flex:1;max-width:520px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ce-nah .nhk{transform-origin:0 0}
.ce-nah iframe{display:block;border:0;background:#fff;width:100%}
.ce-nah .nhp{margin:0 auto;width:414px;border-radius:46px;background:#2c241e;padding:12px;box-shadow:0 18px 50px rgba(40,28,20,.28)}
.ce-nah .nhp .nhscr{width:390px;border-radius:34px;overflow-y:auto;overflow-x:hidden;background:#fff;scrollbar-width:none}
.ce-nah .nhp .nhscr::-webkit-scrollbar{display:none}
.ce-nah .nhm{margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 12px 40px rgba(40,28,20,.16)}
.ce-nah .nhe{font:500 15px/1.5 ${F};color:#6b5a4c;text-align:center;padding:60px 20px}
.ce-miss .wzc{width:min(540px,100%);padding:18px 30px 22px}
.ce-miss ul{margin:2px 0 4px;padding:0;list-style:none;display:grid;gap:8px;max-height:46vh;overflow-y:auto}
.ce-miss li{display:flex;gap:10px;align-items:flex-start;font:500 14.5px/1.4 ${F};color:#8c3326}
.ce-miss li svg{width:19px;height:19px;flex:none;margin-top:1px;stroke:#ab4132;stroke-width:1.9}
.ce-send .wzc{width:min(780px,100%);padding:18px 30px 22px;display:flex;flex-direction:column;overflow:hidden}
.ce-send .wzc>.wzt,.ce-send .wzc>h2,.ce-send .wzc>.wzd,.ce-send .wzc>.wseg,.ce-send .wzc>.wzb{flex:none}
.ce-send .cm-mid{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:0 -30px;padding:0 30px 4px}
.ce-send .cm-mid.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 40px),transparent);mask-image:linear-gradient(#000 calc(100% - 40px),transparent)}
.ce-send .wzc>.wzb{margin-top:0;padding-top:16px;border-top:1px solid #e6dccd}
.ce-send .wzd{margin-bottom:14px;text-wrap:pretty}
.ce-send .cm-sum{display:grid;grid-template-columns:236px 1fr;gap:24px;margin-top:16px;align-items:start}
.ce-send .cm-sum .ci{width:100%;height:352px;border-radius:12px;border:1px solid #e6dccd;display:block;background:#f6efe4 center top/cover no-repeat}
.ce-send .cm-sum .ci.fit{background-position:center;background-size:contain}
.ce-send h3{font:600 14.5px ${F};color:#3f2e24;margin:2px 0 9px}
.ce-send ul{margin:0 0 14px;padding:0;list-style:none;display:grid;gap:7px}
.ce-send li{display:flex;gap:10px;align-items:flex-start;font:500 14.5px/1.4 ${F};color:#3f2e24}
.ce-send li svg{width:19px;height:19px;flex:none;margin-top:1px;stroke:#2a6647;stroke-width:2.2}
.ce-send .w li{color:#8c3326} .ce-send .w li svg{stroke:#ab4132;stroke-width:1.9}
.ce-send .w li.ok{color:#2a6647} .ce-send .w li.ok svg{stroke:#2a6647;stroke-width:2.2}

.ce-send textarea{width:100%;height:64px;resize:none;border:1px solid #d9cbb8;border-radius:10px;background:#fff;padding:9px 11px 8px;font:500 14px/1.45 ${F};color:#3f2e24;outline:none;display:block}
.ce-send textarea:focus{border-color:#3f2e24;box-shadow:0 0 0 3px rgba(63,46,36,.12)}
.ce-send .cm-file{margin-top:16px;padding:11px 14px 10px;border-radius:12px;background:#f6efe4;font:500 13px/1.5 ${F};color:#6b5a4c}
.ce-send .cm-file b{color:#3f2e24;font-weight:600}
.ce-send .cm-tn{margin:8px 2px 0;font:500 13px/1.5 ${F};color:#6b5a4c}
.ce-send .wzb .nx{display:inline-flex;align-items:center;justify-content:center;gap:9px}
.ce-send .wzb .nx svg{width:18px;height:18px}
.ce-send .wzb .nx:disabled{opacity:.6;cursor:progress}
@media (max-width:760px){.ce-send .cm-sum{grid-template-columns:1fr}.ce-send .cm-sum .ci{height:180px}.ce-pick .pk-g{grid-template-columns:repeat(2,minmax(0,1fr))}.ce-crop .ccc{grid-template-columns:1fr;overflow:auto}.ce-nah{padding:0}.ce-nah .nhc{height:100vh;border-radius:0}.ce-nah .nhs{width:200px}.ce-nah .nhb{padding:14px 8px 30px}.ce-nah .nhp{transform:scale(.86);transform-origin:top center}.ce-nah .nhb.fl{padding:0;overflow:hidden}.ce-nah .nhp.fl{width:auto;padding:0;border-radius:0;background:none;box-shadow:none;transform:none}.ce-nah .nhp.fl .nhscr{width:100%;border-radius:0}}
@media (max-width:480px){.x-wiz.ce-modal .wzb{flex-wrap:wrap-reverse}.x-wiz.ce-modal .wzb button{flex:1 1 auto;min-width:0}}
`;
  function css() { if ($('xceui-css')) return; const s = document.createElement('style'); s.id = 'xceui-css'; s.textContent = STYLE; document.head.appendChild(s); }

  /* ---------- stav editora ---------- */
  const S = { on: false, api: null, lp: true, rpHide: false, tab: 'casti', lsig: '', rsig: '', noteOpen: '', urlOpen: new Set(), tagMem: {}, modal: null, selSig: '', note: '' };
  let W = null;   // pracovná kópia upravovanej položky: { kind, id|sid, key, p, o, form, note, m, page, title, pend }
  let CAT = null; const cat = () => CAT || (CAT = X.catalog());
  const alive = () => S.on && !!api() && api() === S.api && !!$('xcel') && (typeof R === 'undefined' || R.v === 'tabula');
  const steps = () => X.steps();
  const stepOf = sid => steps().find(s => s.sid === sid) || null;
  const mailStep = () => { const s = X.selection().find(x => x.kind === 'mail'); if (s) return s.sid; const M = steps().filter(x => x.typ === 'mail'); return M.length ? M[0].sid : ''; };
  const findItem = id => (api() ? api().getSceneElements() : []).find(e => X.isItem(e) && (e.customData.part || e.customData.mail).id === id) || null;
  function partInfo(id) { const e = findItem(id); if (!e || !e.customData.part) return null; const pg = X.page(e.customData.part.sid); if (!pg) return null; const i = pg.parts.findIndex(p => p.id === id); return i < 0 ? null : Object.assign({}, pg.parts[i], { i, N: pg.parts.length, pg }); }
  function mailInfo(id) { const e = findItem(id); if (!e || !e.customData.mail) return null; const sid = e.customData.mail.sid, M = X.mails(sid), i = M.findIndex(m => m.id === id); return i < 0 ? null : Object.assign({}, M[i], { i, N: M.length, st: stepOf(sid) }); }
  const finOpen = () => { const a = $('xfin'), b = $('xico'); return !!((a && !a.hidden) || (b && !b.hidden)); };
  const brandOf = set => (set && set.kontakt ? { kontakt: String(set.kontakt).trim() } : {});
  function deselect() { const A = api(); if (A) A.updateScene({ appState: { selectedElementIds: {}, selectedGroupIds: {}, editingGroupId: null } }); }

  /* ---------- pripojenie k tabuli ---------- */
  X.on('mount', () => { try { mountUI(); } catch (e) { console.error('cesta-ui mount', e); } });
  X.on('unmount', () => { try { unmountUI(); } catch (e) {} });
  X.on('mode', () => { if (!alive()) return; commitNow(); S.rpHide = false; S.lsig = ''; S.rsig = ''; insets(); sync(); });
  X.on('page', () => { if (!alive()) return; const sel = X.selection().find(s => s.kind === 'part'); if (sel && sel.sid !== X.currentPage()) { commitNow(); deselect(); } S.lsig = ''; sync(); renderRight(true); });
  X.on('sel', () => { if (!alive()) return; const sg = X.selection().map(s => s.id).join(','); if (sg !== S.selSig) { S.selSig = sg; if (sg) S.rpHide = false; commitNow(); sync(); renderRight(true); hint(); isel(); } });
  let chT = 0; X.on('change', () => { if (!alive()) return; clearTimeout(chT); chT = setTimeout(() => { if (!alive()) return; renderLeft(); renderRight(); isel(); }, 40); });
  X.on('look', () => { if (!alive()) return; S.lsig = ''; renderLeft(); });
  X.on('send', () => { if (!api()) return; openSend(); return true; });
  X.on('taint', () => { const tn = $('xcesend') && $('xcesend').querySelector('[data-r="tn"]'); if (!tn) return; tn.textContent = 'Tento prehliadač nevie uložiť časti ako na webe. V súbore budú nakreslené ceruzkou.'; tn.hidden = false; return true; });   // Safari: veta v okne, nie hláška cez jeho tlačidlá
  X.on('act', ({ a }) => { if (a === 'x-cenahlad') openPreview(); else if (a === 'x-cepanel') toggleLeft(); });
  X.on('empty', ({ sid, typ }) => { if (!alive()) return; if (typ === 'mail') return void addMailUI(null, sid);   // „+ Prvý e-mail“ na tabuli
    if (typ !== 'web') return; S.tab = 'casti'; S.lsig = ''; if (!S.lp) toggleLeft(true); else renderLeft(); say('Vyber časť vľavo a pridá sa do stránky.'); });

  let obs = [];
  function mountUI() {
    const xb = $('xb'); if (!xb) return;
    S.on = true; S.api = api(); S.rpHide = false; S.lsig = ''; S.rsig = ''; S.noteOpen = ''; S.urlOpen = new Set(); S.selSig = ''; CAT = null; W = null;
    try { S.lp = localStorage.getItem('pp-xcelp') !== '0'; } catch (e) {}
    css();
    if (!$('xcel')) { const l = document.createElement('div'); l.className = 'xp x-fin x-ce x-cel'; l.id = 'xcel'; l.hidden = true; l.setAttribute('role', 'region'); l.setAttribute('aria-label', 'Časti stránky'); xb.appendChild(l); bindPanel(l); }
    if (!$('xcer')) { const r = document.createElement('div'); r.className = 'xp x-fin x-ce x-cer'; r.id = 'xcer'; r.hidden = true; r.setAttribute('role', 'region'); r.setAttribute('aria-label', 'Vlastnosti'); xb.appendChild(r); bindPanel(r); }
    if (!$('xcehint')) { const h = document.createElement('div'); h.className = 'x-hint ce-hint'; h.id = 'xcehint'; h.hidden = true; xb.appendChild(h); }
    obs.forEach(o => o.disconnect()); obs = [];
    const watchAttr = (el, fn, opt) => { if (!el) return; const o = new MutationObserver(fn); o.observe(el, opt || { attributes: true, attributeFilter: ['hidden'] }); obs.push(o); };
    watchAttr($('xfin'), () => { if (alive()) { insets(); sync(); } }); watchAttr($('xico'), () => { if (alive()) { insets(); sync(); } });
    watchAttr($('xhint'), hint, { attributes: true, attributeFilter: ['hidden'], childList: true });
    watchAttr($('xmenu'), () => { if (alive()) menuMine(); }, { attributes: true, attributeFilter: ['hidden'], childList: true });
    const bw = $('bw'); if (bw && !bw.dataset.ceui) { bw.dataset.ceui = '1'; bw.addEventListener('dblclick', onDbl, true); }
    insets(); sync();
    if (X.mode() !== 'mapa') setTimeout(() => { if (alive()) X.setMode(X.mode(), { instant: true }); }, 30);   // otvorená tabuľa vo Web/E-mailoch: pohľad na stránku
  }
  function unmountUI() { S.on = false; closeModals(); obs.forEach(o => o.disconnect()); obs = []; ['xcel', 'xcer', 'xcehint'].forEach(id => { const e = $(id); if (e) e.remove(); }); try { if (xModal === keyMine) xModal = null; } catch (e) {} W = null; }

  function insets() { const lp = S.lp && !finOpen(); X.setInsets({ l: lp ? LPW : 80, r: S.rpHide ? 30 : RPW, t: 76, b: 24 }); }
  function camera() { if (X.mode() !== 'mapa') X.setMode(X.mode()); }
  function toggleLeft(v) { S.lp = v == null ? !S.lp : !!v; try { localStorage.setItem('pp-xcelp', S.lp ? '1' : '0'); } catch (e) {} if (S.lp && finOpen()) { try { xFin = false; xFb = null; xFinDraw(); xIco = false; xIcoDraw(); } catch (e) {} } insets(); sync(); camera(); }
  function finBtn(m) {   // prvé tlačidlo nástrojov: vo Web a E-mailoch otvára náš ľavý panel (ako v návrhu), na Mape finančné bloky
    const b = document.querySelector('#xtools .fin'); if (!b) return;
    if (!b.dataset.ceo) { b.dataset.ceo = b.innerHTML; b.dataset.cet = b.dataset.tip || ''; b.dataset.cel = b.getAttribute('aria-label') || ''; }
    if (m === 'mapa' || !alive()) { if (b.dataset.a !== 'x-fin') { b.innerHTML = b.dataset.ceo; b.dataset.a = 'x-fin'; b.dataset.tip = b.dataset.cet; b.setAttribute('aria-label', b.dataset.cel); } b.classList.remove('ce-on'); return; }
    const t = m === 'web' ? 'Časti stránky' : 'E-maily'; if (b.dataset.a !== 'x-cepanel' || b.dataset.tip !== t) { b.innerHTML = sv(m === 'web' ? 'parts' : 'mail'); b.dataset.a = 'x-cepanel'; b.dataset.tip = t; b.setAttribute('aria-label', t); }
    b.classList.toggle('ce-on', S.lp && !finOpen()); b.setAttribute('aria-pressed', S.lp && !finOpen() ? 'true' : 'false');
  }
  function sync() {
    if (!alive()) return; const m = X.mode(), ed = m !== 'mapa', xb = $('xb'), L = $('xcel'), Rr = $('xcer'), lp = ed && S.lp && !finOpen();
    xb.classList.toggle('ce-lp', lp); finBtn(m);
    if (L.hidden === lp) L.hidden = !lp; const rp = ed && !S.rpHide; if (Rr.hidden === rp) Rr.hidden = !rp;
    if (lp) renderLeft(); if (rp) renderRight(); hint(); isel(); modalSync();
  }
  function isel() { const xb = $('xb'); if (!xb || !api()) return; const st = api().getAppState(), ids = Object.keys(st.selectedElementIds || {}).filter(k => st.selectedElementIds[k]); const its = X.selection(); xb.classList.toggle('ce-isel', !!ids.length && its.length === ids.length); }
  function hint() {
    const h = $('xcehint'); if (!h || !alive()) return; const sx = $('xhint'), m = X.mode(), lp = S.lp && !finOpen();
    const t = m === 'mapa' ? 'Dvojklik na stránku alebo e-mail ťa prepne na <kbd>Web</kbd> alebo <kbd>E-maily</kbd>'
      : m === 'web' ? (S.tab === 'stranky' && lp ? 'Klikni na šablónu a pridá sa na koniec cesty' : 'Vyber časť a prepíš ju vpravo. Ťahaním zmeníš poradie, <kbd>Delete</kbd> ju zmaže')
      : 'Vyber e-mail a prepíš ho vpravo. Poradie zmeníš ťahaním karty na tabuli';
    let sel = 0; try { sel = m === 'mapa' ? 0 : (X.selection() || []).length; } catch (e) {}
    const show = !!t && !sel && (!sx || sx.hidden) && !S.modal; if (h.dataset.t !== t) { h.dataset.t = t; h.innerHTML = t; } if (h.hidden === show) h.hidden = !show;
  }

  /* ---------- ľavý panel ---------- */
  function renderLeft(force) {
    const L = $('xcel'); if (!L || L.hidden || !alive()) return; const m = X.mode(); if (m === 'mapa') return;
    const d = m === 'web' ? leftWeb() : leftMail(); if (!force && d.sig === S.lsig) return; S.lsig = d.sig;
    const body = L.querySelector('.fbody'), st = body ? body.scrollTop : 0, keep = focusKeep(L);
    L.innerHTML = '<div class="fh"><b>' + esc(d.title) + '</b><button data-u="lp" aria-label="Zavrieť panel">' + sv('x') + '</button></div><div class="fbody ce-b">' + d.body + '</div>';
    const nb = L.querySelector('.fbody'); if (nb && d.same !== false) nb.scrollTop = st; focusBack(L, keep);
  }
  function srcOfPage(sid) { const pg = sid && X.page(sid); if (!pg || !pg.parts.length) return ''; const n = {}; pg.parts.forEach(p => { const s = (cat().parts[p.key] || {}).src; n[s] = (n[s] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }
  function leftWeb() {
    const P = steps().filter(s => s.typ === 'web'), cur = X.currentPage(), lk = X.look('part'), c = cat(), dom = srcOfPage(cur);
    const sig = JSON.stringify(['w', S.tab, cur, P.map(p => [p.sid, p.n, p.title]), lk, dom]);
    let b = '';
    if (!P.length) b += '<p class="ce-p">Na tabuli zatiaľ nie je žiadna stránka. Pridaj ju v záložke Celé stránky.</p>';
    else b += '<div class="ce-top"><div class="ce-sel"><select data-u="page" aria-label="Stránka, ktorú upravuješ">' + P.map(p => '<option value="' + esc(p.sid) + '"' + (p.sid === cur ? ' selected' : '') + '>' + esc(p.n + ' · ' + p.title) + '</option>').join('') + '</select></div>'
      + '<div class="ce-2"><button class="ce-bt" data-u="nahlad">' + sv('eye') + 'Náhľad naostro</button><button class="ce-bt" data-u="nastavenia">' + sv('set') + 'Nastavenia stránky</button></div></div>';   // ostáva hore aj pri posúvaní knižnice
    b += '<div class="fs"><span>Vzhľad častí</span><div class="fseg"><button data-u="look" data-k="web" class="' + (lk === 'web' ? 'on' : '') + '" aria-pressed="' + (lk === 'web') + '">Ako na webe</button><button data-u="look" data-k="pen" class="' + (lk === 'pen' ? 'on' : '') + '" aria-pressed="' + (lk === 'pen') + '">Ceruzkou</button></div></div>';
    b += '<div class="fseg ce-tabs" role="tablist"><button role="tab" data-u="tab" data-k="casti" class="' + (S.tab === 'casti' ? 'on' : '') + '" aria-selected="' + (S.tab === 'casti') + '">Časti</button><button role="tab" data-u="tab" data-k="stranky" class="' + (S.tab === 'stranky' ? 'on' : '') + '" aria-selected="' + (S.tab === 'stranky') + '">Celé stránky</button></div>';
    if (S.tab === 'casti') {
      b += '<p class="ce-p">Klikni na časť a&nbsp;pridá sa do stránky. Poradie zmeníš ťahaním.</p>';
      const G = [['lead', 'Lead stránka'], ['dakujem', 'Ďakovná'], ['kurz', 'Stránka kurzu']].sort((a, x) => (x[0] === dom) - (a[0] === dom));
      G.forEach(([g, n]) => { const K = c.groups[g] || []; if (!K.length) return; b += '<p class="ce-fg">' + n + '</p><div class="cw-g">' + K.map(k => { const q = c.parts[k];
        return '<button data-u="add" data-k="' + k + '" title="' + esc(q.n + '. ' + q.d) + '"><img src="' + DIR + 'nahlady/' + k + '.webp' + QV + '" alt="" loading="lazy" decoding="async" data-nh="' + k + '"><b>' + nb1(esc(q.n)) + '</b><small>' + nb1(esc(q.d)) + '</small></button>'; }).join('') + '</div>'; });
    } else {
      b += '<p class="ce-p">Šablóna pridá na mapu celú stránku ako ďalší krok. Texty si potom prepíšeš.</p><div class="cw-g tg">' + Object.values(c.pages).map(t => '<button data-u="tpl" data-k="' + t.key + '">'
        + (t.parts.length ? '<img src="' + DIR + 'nahlady/tpl-' + t.key + '.webp' + QV + '" alt="" loading="lazy" decoding="async">' : '<span class="ce-noimg">+ Prvá časť</span>') + '<b>' + esc(t.n) + '</b><small>' + (t.parts.length ? nCast(t.parts.length) : 'bez častí') + '</small></button>').join('') + '</div>';
    }
    return { sig, title: 'Časti stránky', body: b };
  }
  function leftMail() {
    const sid = mailStep(), M = sid ? X.mails(sid) : [], lk = X.look('mail'), sel = X.selection().find(s => s.kind === 'mail'), on = sel ? sel.id : '';
    const sig = JSON.stringify(['m', sid, on, lk, M.map(m => [m.id, m.n, m.kedy, m.m.pred, m.m.nazov, m.m.den, m.namet, m.ukazka])]);
    let b = '<div class="fs"><span>Vzhľad e-mailov</span><div class="fseg"><button data-u="look" data-k="web" class="' + (lk === 'web' ? 'on' : '') + '" aria-pressed="' + (lk === 'web') + '">Ako e-mail</button><button data-u="look" data-k="pen" class="' + (lk === 'pen' ? 'on' : '') + '" aria-pressed="' + (lk === 'pen') + '">Ceruzkou</button></div></div>';
    if (!sid) b += '<p class="ce-p">Na tabuli nie je krok s e-mailmi. Pridáš ho na Mape ako sekciu.</p>';
    else if (!M.length) b += '<p class="ce-p">Zatiaľ tu nie je žiadny e-mail. Pridaj prvý tlačidlom nižšie.</p>';
    else b += '<div class="cm-rail">' + M.map((x, i) => { const d = x.m.den, has = !(d === null || d === undefined || d === ''), dn = !has ? 'Deň doplníš' : +d === 0 ? 'Deň 0 · hneď po prihlásení' : 'Deň ' + d;
      return (i ? '<div class="cm-gap' + (has ? '' : ' e') + '">' + (has ? esc(x.kedy) : '') + '</div>' : '') + '<button data-u="msel" data-k="' + x.id + '" class="' + (x.id === on ? 'on' : '') + (x.namet ? ' nm' : '') + '"' + (x.id === on ? ' aria-current="true"' : '') + '><i>' + x.n + '</i><div><b>' + esc(x.m.pred || x.m.nazov || 'Bez predmetu') + '</b><small>' + esc(dn) + '</small></div>'
        + (x.namet ? '<em class="st napad">Námet</em>' : x.ukazka ? '<em class="st uk">Ukážka</em>' : '') + '</button>'; }).join('') + '</div>';
    if (sid) b += '<button class="cm-add" data-u="madd">+ Pridať e-mail</button>' + (window.WMAIL ? '<p class="ce-fg">Alebo zo šablóny</p><div class="cm-chips">' + WMAIL.examples.map((x, i) => '<button data-u="mtpl" data-k="' + i + '">' + esc(x.nazov || x.pred) + '</button>').join('') + '</div>' : '')
      + '<div class="ce-bot"><div class="ce-2"><button class="ce-bt" data-u="nahlad">' + sv('eye') + 'Náhľad naostro</button><button class="ce-bt" data-u="ecomail">' + sv('dl') + 'Stiahnuť pre Ecomail</button></div></div>';   // ostáva dole na očiach
    return { sig, title: 'E-maily', body: b };
  }

  /* ---------- pravý panel ---------- */
  function viewOf() {
    const m = X.mode(), kind = m === 'web' ? 'part' : 'mail', its = X.selection().filter(s => s.kind === kind);
    if (its.length === 1) return { t: kind, id: its[0].id };
    if (its.length > 1) return { t: 'multi', n: its.length, kind };
    return m === 'web' ? { t: 'page', sid: X.currentPage() } : { t: 'mailset', sid: mailStep() };
  }
  const sameItem = (w, v) => !!(w && v && w.kind === v.t && (v.id ? w.id === v.id : w.sid === v.sid));
  function rsigOf(v) {
    const st = steps().map(s => [s.sid, s.n, s.title, s.typ, s.stav, s.page]);
    if (v.t === 'part') { const e = findItem(v.id), info = e && partInfo(v.id); return JSON.stringify([v, e && e.customData.part && [e.customData.part.key, e.customData.part.p, e.customData.part.o, e.customData.part.form, e.customData.part.note], info && [info.i, info.N], st, S.noteOpen === v.id, [...S.urlOpen]]); }
    if (v.t === 'mail') { const e = findItem(v.id), info = e && mailInfo(v.id); return JSON.stringify([v, e && e.customData.mail && [e.customData.mail.m, e.customData.mail.note], info && [info.i, info.N, info.kedy], st, S.noteOpen === v.id, [...S.urlOpen]]); }
    if (v.t === 'page') { const pg = v.sid && X.page(v.sid); return JSON.stringify([v, pg && pg.parts.length, st]); }
    if (v.t === 'mailset') return JSON.stringify([v, v.sid && X.mails(v.sid).length, st]);
    return JSON.stringify(v);
  }
  function makeW(v) {
    if (v.t === 'part') { const i = partInfo(v.id); if (!i) return null; return { kind: 'part', id: v.id, sid: i.sid, key: i.key, p: clone(i.p), o: clone(i.o), form: clone(i.form), note: i.note || '', pend: null }; }
    if (v.t === 'mail') { const i = mailInfo(v.id); if (!i) return null; return { kind: 'mail', id: v.id, sid: i.sid, m: clone(i.m), note: i.note || '', pend: null }; }
    if (v.t === 'page' || v.t === 'mailset') { const s = stepOf(v.sid); if (!s) return null; return { kind: v.t, sid: v.sid, page: clone(s.page) || {}, title: s.title, title0: s.title, pend: null }; }
    return null;
  }
  function renderRight(force, keepW) {   // keepW: panel z rozpísaného stavu (uloženie ešte beží), nie zo staršieho záznamu
    const box = $('xcer'); if (!box || box.hidden || !alive() || X.mode() === 'mapa') return;
    const v = viewOf(), same = sameItem(W, v);
    if (same && W.pend && !force) return;   // práve sa píše: panel sa neprekresľuje
    const sig = rsigOf(v); if (!force && sig === S.rsig) return;
    if (!same && W && W.pend) commitNow();
    if (!same || (!W.pend && !keepW)) W = makeW(v);
    const d = !W ? { title: 'Vlastnosti', sub: '', body: '<p class="ce-p">' + (v.t === 'multi' ? 'Vybrané sú ' + v.n + ' položky. Klikni na jednu a uprav ju.' : X.mode() === 'web' ? 'Na tabuli zatiaľ nie je žiadna stránka. Pridaj ju vľavo v záložke Celé stránky.' : 'Na tabuli nie je krok s e-mailmi.') + '</p>' }
      : W.kind === 'part' ? partView() : W.kind === 'mail' ? mailView() : W.kind === 'page' ? pageView() : mailSetView();
    const body = box.querySelector('.fbody'), st = body && same ? body.scrollTop : 0, keep = same ? focusKeep(box) : null;
    box.innerHTML = '<div class="fh"><div class="ce-h"><b>' + esc(d.title) + '</b>' + (d.sub ? '<small>' + esc(d.sub) + '</small>' : '') + '</div><button data-u="rp-x" aria-label="Zavrieť panel">' + sv('x') + '</button></div><div class="fbody ce-b" id="xcerb">' + d.body + '</div>';
    const nb = box.querySelector('.fbody'); nb.scrollTop = st; box.querySelectorAll('textarea').forEach(grow); focusBack(box, keep);
    S.rsig = sig; if (W && W.kind === 'part') { layMinis(); partHints(); boldHints(); } if (W && W.kind === 'mail') mailHints();
  }
  function focusKeep(root) { const a = document.activeElement; if (!a || !root.contains(a)) return null; const k = a.dataset.f ? '[data-f="' + CSS.escape(a.dataset.f) + '"]' : a.dataset.u ? '[data-u="' + CSS.escape(a.dataset.u) + '"]' + (a.dataset.p ? '[data-p="' + CSS.escape(a.dataset.p) + '"]' : '') + (a.dataset.k ? '[data-k="' + CSS.escape(a.dataset.k) + '"]' : '') : ''; return k ? { k, s: a.selectionStart, e: a.selectionEnd } : null; }
  function focusBack(root, keep) { if (!keep) return; const n = root.querySelector(keep.k); if (!n) return modalSync(); try { n.focus({ preventScroll: true }); if (keep.s != null && n.setSelectionRange) n.setSelectionRange(keep.s, keep.e); } catch (e) {} }
  const grow = t => { if (!t || t.tagName !== 'TEXTAREA' || !t.isConnected) return; t.style.height = 'auto'; t.style.height = Math.max(38, t.scrollHeight + 2) + 'px'; };

  /* ---------- časť stránky ---------- */
  const bgOk = P => !!P && (P.src === 'dakujem' || !!(P.tones && P.tones.includes('light') && P.tones.includes('dark')));
  const isSubmit = f => /formulára/i.test(f.n || '');
  const HL_NIC = new Set(['kurz-hero', 'kurz-kapitoly', 'kurz-plan', 'kurz-skore']);   // na stránke kurzu vyzerajú zvýraznené slová rovnako ako nadpis: pole by nič nezmenilo
  const POLE_ZA = { 'kurz-plan': { altT: 'alt', altL: 'alt' } };   // pole má zmysel, len keď je zapnutý prepínač
  function fieldShown(key, id, p) { if (id === 'hl' && HL_NIC.has(key)) return false; const dep = (POLE_ZA[key] || {})[id]; return !dep || !!(p && (p[dep] === true || p[dep] === 'true' || p[dep] === 1)); }
  function partView() {
    const info = partInfo(W.id), P = cat().parts[W.key] || { n: W.key, layouts: [], fields: [] }, pg = info ? info.pg : { n: '', title: '' }, i = info ? info.i : 0, N = info ? info.N : 1;
    let b = '';
    if ((P.layouts || []).length > 1) b += '<div class="fs"><span>Rozloženie</span><div class="ce-lay">' + P.layouts.map(l => '<button data-u="lay" data-k="' + esc(l.id) + '" class="' + (W.o.layout === l.id ? 'on' : '') + '" aria-pressed="' + (W.o.layout === l.id) + '"><i data-mini="' + esc(l.id) + '"></i><small>' + esc(l.n) + '</small></button>').join('') + '</div></div>';
    if (bgOk(P)) b += '<div class="fs"><span>Pozadie</span><div class="fseg"><button data-u="dark" data-k="0" class="' + (!W.o.dark ? 'on' : '') + '">Svetlé</button><button data-u="dark" data-k="1" class="' + (W.o.dark ? 'on' : '') + '">Tmavé</button></div></div>';
    const hasH = (P.fields || []).some(f => f.id === 'h');
    (P.fields || []).filter(f => fieldShown(W.key, f.id, W.p)).forEach(f => { b += fieldHtml(f, W.p[f.id], f.id); if (f.id === 'hl' && hasH) b += '<div class="ce-iss" data-hlh hidden><p class="r">Tieto slová v nadpise nie sú, preto nebudú zlaté.</p></div>'; });
    if (P.form) b += formHtml();
    b += noteHtml();
    b += '<div class="ft ce-ft"><div class="ce-acts"><button data-u="mv" data-k="-1"' + (i > 0 ? '' : ' disabled') + '>' + sv('up') + 'Vyššie</button><button data-u="mv" data-k="1"' + (i < N - 1 ? '' : ' disabled') + '>' + sv('down') + 'Nižšie</button><button data-u="dup">' + sv('dup') + 'Duplikovať</button><button data-u="del" class="dng">' + sv('trash') + 'Zmazať</button></div></div>';
    return { title: P.n, sub: 'Krok ' + pg.n + ' · ' + pg.title + ' · časť ' + (i + 1) + ' z ' + N, body: b };
  }
  const noteHtml = () => (W.note || S.noteOpen === W.id ? '<label class="fa"><span>Poznámka pre Clauda</span><textarea rows="2" data-f="@note" placeholder="Čo má Claude vedieť navyše?">' + esc(W.note) + '</textarea></label>' : '<button class="cm-note" data-u="note">+ Poznámka pre Clauda</button>');
  const photoVal = v => (typeof v === 'string' ? { src: v, crop: null, alt: '' } : v && typeof v === 'object' ? v : { src: '', crop: null, alt: '' });
  const photoKind = f => (/^ikonk/i.test(f.n || '') ? 'icon' : /správa|screenshot/i.test(f.n || '') ? 'shot' : 'photo');
  const cropCss = c => { if (!c || !(c.w > 0 && c.h > 0)) return ''; const q = n => (Math.max(0, n) * 100).toFixed(2) + '%'; return ' style="object-view-box:inset(' + q(c.y) + ' ' + q(1 - c.x - c.w) + ' ' + q(1 - c.y - c.h) + ' ' + q(c.x) + ')"'; };
  function fieldHtml(f, v, path, inList) {
    const n = esc(f.n);
    switch (f.t) {
      case 'toggle': return '<label class="fc"><input type="checkbox" data-f="' + esc(path) + '"' + (v ? ' checked' : '') + '>' + n + '</label>';
      case 'text': case 'area': return '<label class="fa"><span>' + n + '</span><textarea rows="1" data-f="' + esc(path) + '"' + (f.t === 'text' ? ' data-one="1"' : '') + (inList ? ' placeholder="Sem napíš text"' : '') + ' spellcheck="true">' + esc(v) + '</textarea></label>';
      case 'button': { const bt = v && typeof v === 'object' ? v : { label: String(v || ''), to: '' };
        let h = '<div class="fa ce-btn"><span>' + n + '</span><textarea rows="1" data-f="' + esc(path) + '.label" data-one="1" aria-label="' + n + ': text"' + (inList ? ' placeholder="Sem napíš text"' : '') + '>' + esc(bt.label) + '</textarea>';
        if (isSubmit(f)) h += '<p class="ce-hint">Kam pôjde človek po odoslaní, nastavíš nižšie vo Formulári.</p>';
        else { const o = toOptions(bt.to, path); h += '<span class="ce-sub">Kam vedie</span><div class="ce-sel"><select data-u="to" data-p="' + esc(path) + '" aria-label="' + n + ': kam vedie">' + o.html + '</select></div>'
          + (o.url ? '<input class="ce-in" data-f="' + esc(path) + '.to" value="' + esc(bt.to) + '" placeholder="napríklad jsmentor.sk/kalendar" spellcheck="false" autocomplete="off" aria-label="' + n + ': adresa">' + adrWarn(path + '.to', bt.to) : ''); }
        return h + '</div>'; }
      case 'choice': { const O = f.options || [], cur = String(v == null ? '' : v);
        if (O.some(o => o.src)) return '<div class="fa"><span>' + n + '</span><div class="ce-ico">' + O.map(o => '<button data-u="ch" data-p="' + esc(path) + '" data-k="' + esc(o.id) + '" class="' + (String(o.id) === cur ? 'on' : '') + (o.src ? '' : ' ce-ico0') + '" title="' + esc(o.n) + '" aria-label="' + esc(o.n) + '" aria-pressed="' + (String(o.id) === cur) + '">' + (o.src ? '<img src="' + esc(abs(o.src)) + '" alt="">' : esc(o.n)) + '</button>').join('') + '</div></div>';
        if (O.length <= 3 && O.every(o => String(o.n).length <= 22)) return '<div class="fs"><span>' + n + '</span><div class="fseg' + (O.length === 3 ? ' f3' : '') + '" style="grid-template-columns:repeat(' + O.length + ',1fr)">' + O.map(o => '<button data-u="ch" data-p="' + esc(path) + '" data-k="' + esc(o.id) + '" class="' + (String(o.id) === cur ? 'on' : '') + '">' + esc(o.n) + '</button>').join('') + '</div></div>';
        return '<div class="fa"><span>' + n + '</span><div class="ce-sel"><select data-u="chs" data-p="' + esc(path) + '" aria-label="' + n + '">' + O.map(o => '<option value="' + esc(o.id) + '"' + (String(o.id) === cur ? ' selected' : '') + '>' + esc(o.n) + '</option>').join('') + '</select></div></div>'; }
      case 'photo': { const ph = photoVal(v), k = photoKind(f), src = abs(ph.src), opt = /nepovinn|bez fotky/i.test(f.n || '');
        return '<div class="fa ce-ph"><span>' + n + '</span><div class="ce-phr"><span class="ce-th' + (k === 'icon' ? ' ic' : k === 'shot' ? ' sh' : '') + '">' + (src ? '<img src="' + esc(src) + '" alt=""' + cropCss(ph.crop) + '>' : '') + '</span><div class="ce-phb">'
          + '<button class="ce-bt" data-u="photo" data-p="' + esc(path) + '">' + sv('img') + (k === 'icon' ? 'Vybrať ikonku' : k === 'shot' ? 'Vybrať správu' : 'Vybrať fotku') + '</button>'
          + (k === 'photo' && src ? '<button class="ce-bt" data-u="crop" data-p="' + esc(path) + '">' + sv('crop') + 'Orezať</button>' : '') + (opt && src ? '<button class="ce-bt" data-u="phdel" data-p="' + esc(path) + '">' + sv('x') + 'Bez fotky</button>' : '') + '</div></div></div>'; }
      case 'video': { const vv = v && typeof v === 'object' ? v : {}, nm = vidName(vv);
        return '<div class="fa"><span>' + n + '</span><button class="ce-vp" data-u="video" data-p="' + esc(path) + '" aria-label="' + n + ': vybrať video">' + (vv.poster ? '<img src="' + esc(abs(vv.poster)) + '" alt="">' : '<span class="ce-vi"></span>') + '<div><b>' + esc(nm || 'Vyber video') + '</b><small>' + esc(vv.len || (vv.src ? 'video na webe' : vv.id ? 'Vimeo' : 'zatiaľ bez videa')) + '</small></div>' + sv('chev') + '</button>'
          + '<span class="ce-sub">Názov videa</span><textarea rows="1" data-f="' + esc(path) + '.title" data-one="1" aria-label="Názov videa">' + esc(vv.title) + '</textarea><p class="ce-hint">Na stránke sa neukáže, je to popis videa pre nevidiacich.</p></div>'; }
      case 'list': { const L = Array.isArray(v) ? v : [], it = f.items || [], mn = f.min || 0, mx = f.max || 12, one = it.length === 1 && (it[0].t === 'text' || it[0].t === 'area');
        let h = '<div class="fa ce-ls"><span>' + n + '<em>' + L.length + ' z ' + mx + '</em></span>';
        L.forEach((x, i) => { const ctl = '<span class="ce-lb"><button data-u="li" data-k="up" data-p="' + esc(path) + '" data-i="' + i + '" aria-label="Posunúť vyššie"' + (i ? '' : ' disabled') + '>' + sv('up') + '</button><button data-u="li" data-k="down" data-p="' + esc(path) + '" data-i="' + i + '" aria-label="Posunúť nižšie"' + (i < L.length - 1 ? '' : ' disabled') + '>' + sv('down') + '</button><button data-u="li" data-k="del" data-p="' + esc(path) + '" data-i="' + i + '" aria-label="Odstrániť"' + (L.length > mn ? '' : ' disabled') + '>' + sv('x') + '</button></span>';
          if (one) h += '<div class="ce-it one"><textarea rows="1" data-f="' + esc(path + '.' + i + '.' + it[0].id) + '"' + (it[0].t === 'text' ? ' data-one="1"' : '') + ' aria-label="' + esc(it[0].n + ' ' + (i + 1)) + '" placeholder="Sem napíš text">' + esc(x && x[it[0].id]) + '</textarea>' + ctl + '</div>';
          else h += '<div class="ce-it"><div class="ce-ith"><b>' + (i + 1) + '.</b><small>' + esc(itemTitle(x, it)) + '</small>' + ctl + '</div>' + it.map(s => fieldHtml(s, x ? x[s.id] : undefined, path + '.' + i + '.' + s.id, true)
            + (s.id === 'b' && /^Tučná/.test(s.n || '') && it.some(q => q.id === 't') ? '<div class="ce-iss" data-bh="' + esc(path + '.' + i) + '" hidden><p class="r">Tieto slová v texte nie sú, preto nebudú tučné.</p></div>' : '')).join('') + '</div>'; });
        if (L.length < mx) h += '<button class="ce-add" data-u="li" data-k="add" data-p="' + esc(path) + '">+ Pridať</button>';
        return h + '</div>'; }
    }
    return '';
  }
  const itemTitle = (x, it) => { if (!x) return ''; for (const s of it) if ((s.t === 'text' || s.t === 'area') && plain(x[s.id])) return plain(x[s.id]); return ''; };
  const uk = path => (W ? W.id || W.sid || '' : '') + '|' + path;   // „Na inú adresu…“ platí len pre túto časť alebo tento e-mail
  function toOptions(to, path) {   // kam vedie tlačidlo časti stránky
    const st = steps(), i = st.findIndex(s => s.sid === W.sid), next = st.slice(i + 1).find(s => s.typ === 'web'), O = [['#form', 'Na formulár na tejto stránke']], keys = pageKeys(W.sid);
    Object.keys(KOTVY).forEach(k => { if (keys.includes(k)) O.push([KOTVY[k][0], 'Na ' + KOTVY[k][1] + ' na tejto stránke']); });   // iná časť tej istej stránky (Začať kurz → na kapitoly)
    if (next) O.push(['step:' + next.sid, 'Na ďalší krok: ' + next.title]);
    st.filter(s => s.typ === 'web' && s.sid !== W.sid && (!next || s.sid !== next.sid)).forEach(s => O.push(['step:' + s.sid, 'Na krok ' + s.n + ': ' + s.title]));
    const cur = to == null ? '' : String(to); if (/^step:/.test(cur) && !O.some(o => o[0] === cur)) O.push([cur, 'Na krok, ktorý už nie je na mape']);
    const ko = kotva(cur); if (ko && !O.some(o => o[0] === cur)) O.push([cur, 'Na ' + ko.n + ', ' + ko.nie]);
    O.push(['', 'Zatiaľ nikam'], ['__url', 'Na inú adresu…']);
    const url = S.urlOpen.has(uk(path + '.to')) || !O.some(o => o[0] === cur && o[0] !== '__url');
    return { url, html: O.map(([v, t]) => '<option value="' + esc(v) + '"' + ((url ? v === '__url' : v === cur) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') };
  }
  const vidLib = () => { const out = [], seen = new Set(); Object.values(cat().parts).forEach(P => (P.fields || []).forEach(f => { if (f.t === 'video' && Array.isArray(f.lib)) f.lib.forEach(x => { const k = x.id || x.src; if (k && !seen.has(k)) { seen.add(k); out.push(x); } }); })); return out; };
  function vidName(v) { if (!v) return ''; const k = v.id || v.src; const l = vidLib().find(x => (x.id || x.src) === k); if (l && l.n) return l.n; const c = X.videa().find(x => (x.id && x.id === v.id) || (x.src && x.src === v.src)); return (c && c.title) || v.title || ''; }

  /* formulár časti: kam idú údaje a kam pôjde človek po odoslaní */
  function formFields() {   // políčka, ktoré formulár ukazuje (z vykreslenej časti)
    try { const P = window.WPARTS && WPARTS.parts[W.key]; if (!P) return []; const d = new DOMParser().parseFromString('<div>' + P.html(Object.assign(WPARTS.defaults(W.key), W.p), W.o) + '</div>', 'text/html'), out = [];
      d.querySelectorAll('input, textarea, select').forEach(el => { const t = (el.getAttribute('type') || '').toLowerCase(); if (['hidden', 'submit', 'button', 'checkbox', 'radio'].includes(t)) return; const lb = el.id && d.querySelector('label[for="' + el.id + '"]'); const n = plain(el.getAttribute('placeholder') || el.getAttribute('aria-label') || (lb && lb.textContent) || ''); if (n && !out.includes(n)) out.push(n); });
      return out.slice(0, 8); } catch (e) { return []; }
  }
  function formHtml() {
    const f = W.form || {}, ak = f.akcia || '', st = steps(), i = st.findIndex(s => s.sid === W.sid), next = st.slice(i + 1).find(s => s.typ === 'web'), FF = formFields();
    let h = '<div class="ce-grp"><p class="ce-gh">Formulár</p>' + (FF.length ? '<div class="ce-chips">' + FF.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>' : '');
    const A = [['ecomail', 'Do Ecomailu so štítkom…'], ['formspree', 'Mne na e-mail'], ['nikam', 'Nikam']]; if (!ak) A.unshift(['', 'Vyber, kam idú údaje']);
    h += '<div class="fa"><span>Kam idú údaje</span><div class="ce-sel"><select data-u="fakcia" aria-label="Kam idú údaje z formulára">' + A.map(([v, t]) => '<option value="' + v + '"' + (v === ak ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div></div>';
    if (ak === 'ecomail') h += '<label class="fa"><span>Štítok v Ecomaili</span><textarea rows="1" data-f="@form.stitok" data-one="1" spellcheck="false">' + esc(f.stitok || '') + '</textarea></label>';
    const dl = f.dalej || (ak === 'formspree' ? 'ostane' : ''), D = [];
    if (next) D.push([next.sid, 'Na ďalší krok: ' + next.title]);
    st.filter(s => s.typ === 'web' && s.sid !== W.sid && (!next || s.sid !== next.sid)).forEach(s => D.push([s.sid, 'Na krok ' + s.n + ': ' + s.title]));
    if (dl && stepRef(dl) && !D.some(d => d[0] === dl)) D.push([dl, 'Na krok, ktorý už nie je na mape']);
    D.push(['ostane', 'Zostane na stránke s poďakovaním'], ['__url', 'Na inú adresu…']);
    const url = S.urlOpen.has(uk('@form.dalej')) || (!!dl && !D.some(d => d[0] === dl)); if (!dl && !url) D.unshift(['', 'Vyber, kam pôjde']);
    const typed = dl && !D.some(d => d[0] === dl) ? dl : '';   // napísaná adresa sa v poli ukáže vždy (aj po obnovení stránky)
    h += '<div class="fa"><span>Po odoslaní</span><div class="ce-sel"><select data-u="fdalej" aria-label="Kam pôjde človek po odoslaní">' + D.map(([v, t]) => '<option value="' + esc(v) + '"' + ((url ? v === '__url' : v === dl) ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></div>'
      + (url ? '<input class="ce-in" data-f="@form.dalej" value="' + esc(typed) + '" placeholder="napríklad jsmentor.sk/kalendar" spellcheck="false" autocomplete="off" aria-label="Adresa po odoslaní">' + adrWarn('@form.dalej', typed) : '') + '</div>';
    return h + '</div>';
  }

  /* ---------- nastavenia stránky a e-mailov ---------- */
  const STAVY = [['napad', 'Nápad'], ['pisem', 'Píšem'], ['claude', 'U Clauda'], ['web', 'Na webe']];
  const stavHtml = cur => '<div class="fs"><span>Stav</span><div class="fseg f4">' + STAVY.map(([k, t]) => '<button data-u="stav" data-k="' + k + '" class="' + (cur === k ? 'on' : '') + '" aria-pressed="' + (cur === k) + '">' + t + '</button>').join('') + '</div></div>';
  const slugOf = a => String(a || '').trim().replace(/^(https?:\/\/)?(www\.)?jsmentor\.sk\/?/i, '');
  const cleanSlug = a => slugOf(a).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[?#].*$/, '').replace(/\s+/g, '-')   // malé písmená bez diakritiky, medzera je pomlčka
    .replace(/[^a-z0-9._\/-]+/g, '-').replace(/-{2,}/g, '-').replace(/\/{2,}/g, '/').replace(/^[\/-]+|[\/-]+$/g, '');
  const adresaOf = slug => { const s = cleanSlug(slug); return s ? 'jsmentor.sk/' + s : ''; };
  function pageView() {
    const s = stepOf(W.sid), pg = X.page(W.sid), set = W.page || {}; if (!s) return { title: 'Nastavenia stránky', body: '' };
    let b = '<label class="fa"><span>Názov kroku</span><textarea rows="1" data-f="@title" data-one="1">' + esc(W.title) + '</textarea></label>'
      + '<div class="fa"><span>Adresa</span><div class="ce-url"><i>jsmentor.sk/</i><input data-f="@adresa" value="' + esc(slugOf(set.adresa)) + '" placeholder="nazov-stranky" spellcheck="false" autocomplete="off" aria-label="Adresa stránky za jsmentor.sk/"></div></div>'
      + '<div class="fs"><span>Viditeľnosť</span><div class="fseg"><button data-u="vis" data-k="skryta" class="' + (set.viditelnost !== 'verejna' ? 'on' : '') + '">Skrytá</button><button data-u="vis" data-k="verejna" class="' + (set.viditelnost === 'verejna' ? 'on' : '') + '">Verejná</button></div></div>'
      + '<label class="fa"><span>Názov v Google</span><textarea rows="1" data-f="@titulok" placeholder="Nadpis, ktorý ukáže Google a zdieľanie">' + esc(set.titulok || '') + '</textarea></label>'
      + '<label class="fa"><span>Popis v Google</span><textarea rows="2" data-f="@popis" placeholder="Jedna alebo dve vety pod nadpisom v Google">' + esc(set.popis || '') + '</textarea></label>'
      + '<div class="fa ce-ph"><span>Obrázok pri zdieľaní</span><div class="ce-phr"><span class="ce-th">' + (set.obrazok ? '<img src="' + esc(abs(set.obrazok)) + '" alt="">' : '') + '</span><div class="ce-phb"><button class="ce-bt" data-u="photo" data-p="@obrazok">' + sv('img') + 'Vybrať obrázok</button></div></div></div>'
      + stavHtml(s.stav)
      + '<label class="fa"><span>Poznámka pre Clauda</span><textarea rows="2" data-f="@poznamka" placeholder="Čo má Claude vedieť o celej stránke?">' + esc(set.poznamka || '') + '</textarea></label>';
    if (pg && !pg.parts.length) b += '<p class="ce-p">Stránka je zatiaľ prázdna. Klikni vľavo na časť a pridá sa sem.</p>';
    else b += '<p class="ce-p">Klikni na časť stránky na tabuli a uprav ju tu.</p>';
    return { title: 'Nastavenia stránky', sub: setSub(), body: b };
  }
  function setSub() {   // podnadpis nastavení: názov kroku tak, ako ho práve píšeš
    const s = W && stepOf(W.sid); if (!s) return ''; const t = String(W.title || '').trim() || s.title;
    if (W.kind === 'page') { const pg = X.page(W.sid); return 'Krok ' + s.n + ' · ' + t + (pg ? ' · ' + nCast(pg.parts.length) : ''); }
    const M = X.mails(W.sid); return 'Krok ' + s.n + ' · ' + t + ' · ' + M.length + ' ' + pl(M.length, 'e-mail', 'e-maily', 'e-mailov');
  }
  function mailSetView() {
    const s = stepOf(W.sid), set = W.page || {}, M = X.mails(W.sid); if (!s) return { title: 'Nastavenia e-mailov', body: '' };
    const b = '<label class="fa"><span>Názov kroku</span><textarea rows="1" data-f="@title" data-one="1">' + esc(W.title) + '</textarea></label>'
      + '<label class="fa"><span>Štítok v Ecomaili</span><textarea rows="1" data-f="@stitok" data-one="1" spellcheck="false" placeholder="napríklad renta-kurz">' + esc(set.stitok || '') + '</textarea></label>'
      + '<div class="fa"><span>Kontaktný e-mail v pätke</span><input class="ce-in" data-f="@kontakt" value="' + esc(set.kontakt || '') + '" placeholder="E-mail, na ktorý ti ľudia môžu napísať" spellcheck="false" autocomplete="off"><p class="ce-hint">Zo zákona musí byť v pätke každého e-mailu.</p></div>'
      + stavHtml(s.stav)
      + '<label class="fa"><span>Poznámka pre Clauda</span><textarea rows="2" data-f="@poznamka" placeholder="Čo má Claude vedieť o e-mailoch?">' + esc(set.poznamka || '') + '</textarea></label>'
      + '<p class="ce-p">' + (M.length ? 'Vyber e-mail vľavo alebo na tabuli a prepíš ho tu.' : 'Zatiaľ tu nie je žiadny e-mail. Pridaj prvý vľavo.') + '</p>';
    return { title: 'Nastavenia e-mailov', sub: setSub(), body: b };
  }

  /* ---------- e-mail ---------- */
  const MF = () => (window.WMAIL ? Object.fromEntries(WMAIL.fields.map(f => [f.id, f])) : {});
  function mailView() {
    const info = mailInfo(W.id), m = W.m, F2 = MF(), n = info ? info.n : 1, N = info ? info.N : 1, s = info ? info.st : null, i = info ? info.i : 0;
    const acts = '<div class="ft ce-ft"><div class="ce-acts"><button data-u="mv" data-k="-1"' + (i > 0 ? '' : ' disabled') + '>' + sv('up') + 'Vyššie</button><button data-u="mv" data-k="1"' + (i < N - 1 ? '' : ' disabled') + '>' + sv('down') + 'Nižšie</button><button data-u="dup">' + sv('dup') + 'Duplikovať</button><button data-u="del" class="dng">' + sv('trash') + 'Zmazať</button></div></div>';
    const sub = 'Krok ' + (s ? s.n : '') + ' · ' + (s ? s.title : 'E-maily') + ' · e-mail ' + n + ' z ' + N;
    const den = '<div class="fa"><span>Kedy odíde</span><div class="ce-sel"><select data-u="mden" aria-label="Kedy odíde">' + '<option value=""' + (m.den == null || m.den === '' ? ' selected' : '') + '>Zatiaľ neviem</option>'
      + ((F2.den && F2.den.opts) || [[0, 'Hneď po prihlásení']]).map(([v, t]) => '<option value="' + v + '"' + (m.den != null && m.den !== '' && +m.den === +v ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></div><div class="ce-iss" data-pole="den"></div></div>';
    if (m.namet) {
      const b = '<p class="ce-p">Námet je zatiaľ len téma. Keď začneš písať, zmení sa na e-mail.</p>'
        + '<label class="fa"><span>Téma</span><textarea rows="1" data-f="m.nazov" data-one="1">' + esc(m.nazov || '') + '</textarea></label>'
        + '<label class="fa"><span>Otázka čitateľa</span><textarea rows="1" data-f="m.otazka">' + esc(m.otazka || '') + '</textarea></label>'
        + '<label class="fa"><span>Hlavný krok</span><textarea rows="1" data-f="m.krok" data-one="1">' + esc(m.krok || '') + '</textarea></label>' + den
        + '<button class="ce-go" data-u="mstart">Začať písať</button>' + noteHtml() + acts;
      return { title: 'Námet ' + n, sub, body: b };
    }
    const cnt = id => { const f = F2[id] || {}, w = words(m[id]); return f.max ? '<em data-cnt="' + id + '" class="' + (w > f.max ? 'bad' : w ? 'ok' : '') + '">' + w + ' zo ' + f.max + ' slov</em>' : ''; };
    const txt = (id, rows, one) => { const f = F2[id] || { n: id }; return '<label class="fa"><span>' + esc(f.n) + (cnt(id) || (f.hint && rows > 2 ? '<em>' + esc(f.hint) + '</em>' : '')) + '</span><textarea rows="' + (rows || 1) + '" data-f="m.' + id + '"' + (one ? ' data-one="1"' : '') + ' placeholder="' + esc(f.ph || '') + '">' + esc(m[id] || '') + '</textarea></label><div class="ce-iss" data-pole="' + id + '"></div>'; };
    const cta = m.cta && typeof m.cta === 'object' ? m.cta : { t: '', url: '' }, C = (window.WMAIL && WMAIL.ciele) || [];
    const web = steps().filter(x => x.typ === 'web' && x.page && x.page.adresa).map(x => ['krok:' + x.sid, 'Krok ' + x.n + ': ' + x.title, 'https://www.' + slugOf(x.page.adresa).replace(/^/, 'jsmentor.sk/')]).filter(x => !C.some(c => c[2] && c[2] === x[2]));
    const all = C.filter(c => c[0] !== 'ina').concat(web), curK = cta.krok && all.some(c => c[0] === cta.krok) ? cta.krok : (all.find(c => c[2] && c[2] === cta.url) || [])[0] || (cta.url || S.urlOpen.has(uk('m.cta.url')) ? 'ina' : '');
    const ctaN = [...String(cta.t || '')].length;   // znaky ako ich ráta kontrola (emoji = 1)
    const ctaH = '<div class="fa ce-btn"><span>Tlačidlo<em data-cnt="cta" class="' + (ctaN > ((F2.cta || {}).max || 22) ? 'bad' : '') + '">' + ctaN + ' z ' + ((F2.cta || {}).max || 22) + ' znakov</em></span><textarea rows="1" data-f="m.cta.t" data-one="1" placeholder="' + esc((F2.cta || {}).ph || '') + '">' + esc(cta.t || '') + '</textarea>'
      + '<span class="ce-sub">Kam vedie tlačidlo</span><div class="ce-sel"><select data-u="mcta" aria-label="Kam vedie tlačidlo">' + (curK ? '' : '<option value="" selected>Vyber, kam vedie</option>') + all.map(c => '<option value="' + esc(c[0]) + '"' + (c[0] === curK ? ' selected' : '') + '>' + esc(c[1]) + '</option>').join('') + '<option value="ina"' + (curK === 'ina' ? ' selected' : '') + '>Iná adresa…</option></select></div>'
      + (curK === 'ina' ? '<input class="ce-in" data-f="m.cta.url" value="' + esc(cta.url || '') + '" placeholder="napríklad jsmentor.sk/kalendar" spellcheck="false" autocomplete="off" aria-label="Adresa tlačidla">' : '') + '<div class="ce-iss" data-pole="cta"></div></div>';
    const pom = (F2.text && F2.text.pomoc) ? '<p class="ce-hint ce-pom">' + esc(F2.text.pomoc) + '</p>' : '';
    let b = txt('pred', 1, 1) + txt('pre', 1, 1) + txt('osl', 1, 1)
      + '<div class="fa"><span>' + esc((F2.text || {}).n || 'Text') + '<em>' + esc((F2.text || {}).hint || '') + '</em></span>'
      + '<div class="ce-fmt" role="group" aria-label="Úprava textu">' + [['b', 'Tučné'], ['a', 'Odkaz'], ['h', 'Hlavná myšlienka'], ['li', 'Odrážka']].map(([k, t]) => '<button data-u="fmt" data-k="' + k + '">' + t + '</button>').join('') + '</div>'
      + '<textarea rows="6" data-f="m.text" aria-label="' + esc((F2.text || {}).n || 'Text') + '" placeholder="' + esc((F2.text || {}).ph || '') + '">' + esc(m.text || '') + '</textarea></div>' + pom + '<div class="ce-iss" data-pole="text"></div>'
      + ctaH + txt('pod', 2) + txt('ps', 2) + den
      + '<label class="fc"><input type="checkbox" data-f="m.obr"' + (m.obr ? ' checked' : '') + '>Obrázok v e-maile</label>';
    if (m.obr) b += '<div class="fa"><span>Adresa obrázka</span><input class="ce-in" data-f="m.obrUrl" value="' + esc(m.obrUrl || '') + '" placeholder="https://" spellcheck="false" autocomplete="off"></div>'
      + '<label class="fa"><span>Čo je na obrázku</span><textarea rows="1" data-f="m.obrAlt" data-one="1">' + esc(m.obrAlt || '') + '</textarea></label>'
      + '<div class="fs"><span>Kde bude</span><div class="fseg f3">' + [['hore', 'Pod logom'], ['nad', 'Nad tlačidlom'], ['dole', 'Pod tlačidlom']].map(([k, t]) => '<button data-u="ch" data-p="m.obrKde" data-k="' + k + '" class="' + ((m.obrKde || 'hore') === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div></div><div class="ce-iss" data-pole="obr"></div>';
    b += '<div class="ce-box" data-box="1" hidden></div>' + noteHtml() + acts;
    return { title: 'E-mail ' + n, sub, body: b };
  }
  function partHints() {   // zlaté slová, ktoré v nadpise nie sú, dostanú vetu pod poľom
    const e = W && W.kind === 'part' && $('xcer') ? $('xcer').querySelector('[data-hlh]') : null; if (!e) return;
    const p = W.p || {}, hl = String(p.hl || '').trim(); let bad = false;
    if (hl) { let q = p; try { if (X.fixHl) q = X.fixHl(p); } catch (er) {} bad = String(q.h || '').indexOf(String(q.hl || '')) < 0; }
    e.hidden = !bad;
  }
  function boldHints() {   // „Tučná časť textu“ v referenciách: slová, ktoré v texte nie sú, dostanú vetu pod poľom
    const box = W && W.kind === 'part' && $('xcer'); if (!box) return;
    box.querySelectorAll('[data-bh]').forEach(e => { const r = getIn(W.p, e.dataset.bh) || {}, bb = String(r.b || '').trim(); e.hidden = !bb || looseIn(r.t, bb); });
  }
  function looseIn(t, h) {   // ako na časti: pevná medzera v texte je to isté ako obyčajná v napísaných slovách
    t = String(t || ''); if (t.indexOf(h) >= 0) return true; const bits = h.split(/[\s\u2060]+/).filter(Boolean).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return !!bits.length && new RegExp(bits.join('[\\s\\u2060]+'), 'i').test(t);
  }
  const hasD = v => v !== null && v !== undefined && v !== '' && isFinite(+v);
  function dayOrder(sid, id, den) {   // e-mail ide skôr ako e-mail nad ním (alebo neskôr ako e-mail pod ním): poradie a dni si odporujú
    const M = X.mails(sid), i = M.findIndex(x => x.id === id); if (i < 0 || !hasD(den)) return ''; const d = +den;
    for (let j = i - 1; j >= 0; j--) if (hasD(M[j].m.den)) { if (+M[j].m.den > d) return 'Tento e-mail odíde skôr ako e-mail nad ním. Zmeň deň alebo poradie.'; break; }
    for (let j = i + 1; j < M.length; j++) if (hasD(M[j].m.den)) { if (+M[j].m.den < d) return 'E-mail pod ním odíde skôr ako tento. Zmeň deň alebo poradie.'; break; }
    return '';
  }
  function mailHints() {   // počty slov a upozornenia e-mailu priamo pri poliach (počas písania)
    if (W && W.kind === 'mail' && W.m.namet && $('xcer')) { const el = $('xcer').querySelector('.ce-iss[data-pole="den"]'), dz = dayOrder(W.sid, W.id, W.m.den); if (el) el.innerHTML = dz ? '<p>' + esc(dz) + '</p>' : ''; }
    if (!W || W.kind !== 'mail' || W.m.namet || !window.WMAIL) return; const box = $('xcer'); if (!box) return; const F2 = MF(), m = W.m, set = (stepOf(W.sid) || {}).page || {};
    ['pred', 'pre'].forEach(id => { const e = box.querySelector('[data-cnt="' + id + '"]'); if (!e) return; const w = words(m[id]), mx = (F2[id] || {}).max || 6; e.textContent = w + ' zo ' + mx + ' slov'; e.className = w > mx ? 'bad' : w ? 'ok' : ''; });
    const ce = box.querySelector('[data-cnt="cta"]'); if (ce) { const l = [...String((m.cta || {}).t || '')].length, mx = (F2.cta || {}).max || 22; ce.textContent = l + ' z ' + mx + ' znakov'; ce.className = l > mx ? 'bad' : ''; }
    let I = []; try { I = WMAIL.issues(m, { brand: brandOf(set) }); } catch (e) {}
    const dz = dayOrder(W.sid, W.id, m.den); if (dz) I.push({ pole: 'den', vaha: 'chyba', text: dz });
    const nic = !['pred', 'pre', 'text', 'pod', 'ps'].some(k => String(m[k] || '').trim()) && !String((m.cta || {}).t || '').trim();   // nový prázdny e-mail: jedna pokojná veta namiesto červených chýb
    if (nic) I = [{ pole: 'pred', vaha: 'nic', text: 'Ešte doplň predmet, náhľad, text, tlačidlo a P.S.' }].concat(dz ? [{ pole: 'den', vaha: 'chyba', text: dz }] : []);
    const shown = new Set(); box.querySelectorAll('.ce-iss[data-pole]').forEach(el => { const p = el.dataset.pole, L = I.filter(x => x.pole === p); L.forEach(x => shown.add(x)); el.innerHTML = L.map(x => '<p class="' + (x.vaha === 'rada' ? 'r' : x.vaha === 'nic' ? 'n' : '') + '">' + esc(x.text) + '</p>').join(''); });
    const rest = I.filter(x => !shown.has(x)), bx = box.querySelector('[data-box]');
    if (bx) { bx.hidden = !rest.length; bx.innerHTML = rest.map(x => '<p>' + esc(x.text) + '</p>').join('') + (rest.some(x => x.pole === 'paticka') ? '<button data-u="mset">Doplniť v nastaveniach e-mailov</button>' : ''); }
  }

  /* ---------- zápis: náhľad počas písania, jeden krok späť po pauze ---------- */
  let chain = Promise.resolve(), liveT = 0, liveBusy = false, liveAgain = false, idleT = 0;
  const run = fn => (chain = chain.then(fn).catch(e => { console.error('cesta-ui', e); }));
  function setW(path, v) {
    if (!W) return; const P = W.pend || (W.pend = {});
    if (W.kind === 'part') {
      if (path === '@note') { W.note = v; P.note = v; return; }
      if (path.startsWith('@form.')) { W.form = Object.assign({}, W.form || {}); W.form[path.slice(6)] = v; P.form = clone(W.form); return; }
      setIn(W.p, path, v); const top = path.split('.')[0]; (P.p || (P.p = {}))[top] = clone(W.p[top]); return;
    }
    if (W.kind === 'mail') { if (path === '@note') { W.note = v; P.note = v; return; } const q = path.replace(/^m\./, ''); setIn(W.m, q, v); const top = q.split('.')[0]; (P.m || (P.m = {}))[top] = clone(W.m[top]);
      if (W.m.ukazka && /^(pred|pre|osl|text|cta|pod|ps)$/.test(top)) { W.m.ukazka = false; P.m.ukazka = false; }   // prepísaná ukážka je už tvoj e-mail
      return; }
    if (path === '@title') { W.title = v; P.title = v; return; }
    const k = path.slice(1); W.page[k] = v; (P.page || (P.page = {}))[k] = v;
  }
  const wGet = f => (!W ? undefined : W.kind === 'part' ? (f.startsWith('@form.') ? (W.form || {})[f.slice(6)] : getIn(W.p, f)) : W.kind === 'mail' ? getIn(W.m, f.replace(/^m\./, '')) : undefined);
  function adrHint(t, bad) { const box = t && t.closest('.fa'), e = box && [...box.querySelectorAll('[data-adr]')].find(x => x.dataset.adr === t.dataset.f); if (e) e.hidden = !bad; }
  function kick() {
    clearTimeout(idleT); idleT = setTimeout(commitNow, 900);
    if (liveBusy) { liveAgain = true; return; }
    clearTimeout(liveT); liveT = setTimeout(pushLive, 140);
  }
  function pushLive() {
    const w = W; if (!w || !w.pend) return; liveBusy = true; const P = clone(w.pend);
    run(() => apply(w, P, true)).then(() => { liveBusy = false; if (liveAgain) { liveAgain = false; if (W === w && w.pend) { clearTimeout(liveT); liveT = setTimeout(pushLive, 40); } } });
  }
  function commitNow() {
    clearTimeout(idleT); clearTimeout(liveT); const w = W; if (!w || !w.pend) return chain; const P = w.pend; w.pend = null;
    return run(() => apply(w, P, false)).then(() => { if (W === w && !w.pend && alive()) S.rsig = rsigOf(viewOf()); });
  }
  async function apply(w, P, live) {
    if (!api()) return;
    if (w.kind === 'part') { const u = {}; if (P.p && Object.keys(P.p).length) u.p = P.p; if (P.o) u.o = P.o; if ('form' in P) u.form = P.form; if ('note' in P) u.note = P.note; if (!Object.keys(u).length || (live && !u.p && !u.o)) return; if (!findItem(w.id)) return; return X.updatePart(w.id, u, live ? { live: true } : {}); }
    if (w.kind === 'mail') { const u = {}; if (P.m && Object.keys(P.m).length) u.m = P.m; if ('note' in P) u.note = P.note; if (!Object.keys(u).length || (live && !u.m)) return; if (!findItem(w.id)) return; return X.updateMail(w.id, u, live ? { live: true } : {}); }
    if (!stepOf(w.sid)) return;
    if (live) { if (P.page) liveCard(w.sid, P.page); if (P.title != null && String(P.title).trim()) liveTitle(w.sid, String(P.title).trim()); return; }
    if (P.page) X.setPageSettings(w.sid, P.page);
    const t = P.title != null ? String(P.title).trim() : '';   // premenovanie je vlastný krok späť (živý názov na tabuli sa do histórie nezapisuje)
    if (t && t !== w.title0) { X.renameStep(w.sid, t); w.title0 = t; }
  }
  function liveCard(sid, patch) {   // nastavenia stránky počas písania: karta bez zápisu do histórie, adresa na tabuli sa hneď prepíše
    const A = api(), s = xSecAll(A.getSceneElements()).get(sid); if (!s || !s.card) return; const c = s.card, cd = Object.assign({}, c.customData), ce = Object.assign({}, cd.cesta || {});
    ce.page = Object.assign({}, ce.page || {}, patch); cd.cesta = ce; const ne = Lib().newElementWith(c, { customData: cd }); xSecPut({ elements: A.getSceneElementsIncludingDeleted().map(e => (e.id === c.id ? ne : e)) });
  }
  function liveTitle(sid, t) {
    const A = api(), s = xSecAll(A.getSceneElements()).get(sid), o = s && s.title; if (!o || o.text === t) return;
    const [ne] = xConv([{ type: 'text', id: o.id, x: o.x, y: o.y, text: t, fontSize: o.fontSize, fontFamily: o.fontFamily, strokeColor: o.strokeColor, customData: o.customData }], { regenerateIds: false }); ne.version = o.version + 1; ne.versionNonce = 1 + Math.floor(Math.random() * 2147483646); ne.locked = o.locked;   // vlastný versionNonce, inak by história Excalidraw zamenila nový názov so starým
    xSecPut({ elements: A.getSceneElementsIncludingDeleted().map(e => (e.id === o.id ? ne : e)) });
  }
  function discrete(path, v) { setW(path, v); commitNow(); renderRight(true, true); }   // panel hneď z rozpísaného stavu, uloženie dobehne potom

  /* ---------- udalosti v paneloch ---------- */
  function bindPanel(el) {
    el.addEventListener('click', onClick);
    el.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('[data-u="fmt"]')) e.preventDefault(); });   // výber v texte e-mailu ostane
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChangeEv);
    el.addEventListener('keydown', onKey);
    el.addEventListener('focusout', e => { const t = e.target; if (t && t.dataset && t.dataset.f && W && W.pend) commitNow(); });
    el.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.dataset.nh && !t.dataset.fb) { t.dataset.fb = '1'; thumbFallback(t); } }, true);
  }
  function onKey(e) {
    const t = e.target, txt = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'checkbox'));
    if ((e.metaKey || e.ctrlKey) && (e.key || '').toLowerCase() === 'z' && !txt) return;   // ⌘Z mimo poľa: späť na tabuli
    e.stopPropagation();   // klávesy z panela nejdú do tabule (ako #xfin)
    if (e.key === 'Escape') { e.preventDefault(); if (t && t.blur) t.blur(); return; }
    if (e.key === 'Enter' && t && t.dataset && t.dataset.one && !e.shiftKey) { e.preventDefault(); t.blur(); }
    if (e.key === 'Enter' && t && t.tagName === 'INPUT' && t.type !== 'checkbox') { e.preventDefault(); t.blur(); }
  }
  function onInput(e) {
    const t = e.target, f = t.dataset && t.dataset.f; if (!f || t.type === 'checkbox' || !W) return;
    if (t.dataset.one && /[\r\n]/.test(t.value)) { const s = t.selectionStart; t.value = t.value.replace(/\s*[\r\n]+\s*/g, ' '); try { t.setSelectionRange(s, s); } catch (er) {} }
    if (t.tagName === 'TEXTAREA') grow(t);
    let v = t.value; if (f === '@adresa') { v = adresaOf(v); if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') t.value = slugOf(v); } if (f === '@kontakt') v = v.trim();
    if (ADRF.test(f)) { v = adrOf(f, v); if (!adrBad(v)) adrHint(t, false); }   // adresa sa ukladá upravená; upozornenie zmizne hneď, ukáže sa až po opustení poľa
    setW(f, v); if (W.kind === 'mail') mailHints(); else if (W.kind === 'part' && (f === 'h' || f === 'hl')) partHints(); else if (W.kind === 'part' && /\.\d+\.(b|t)$/.test(f)) boldHints();
    if (f === '@title') { const sm = $('xcer') && $('xcer').querySelector('.ce-h small'); if (sm) sm.textContent = setSub(); }
    kick();
  }
  function onChangeEv(e) {
    const t = e.target, u = t.dataset && t.dataset.u; if (!W && u !== 'page') return;
    if (t.dataset && t.dataset.f === '@adresa') { const v = slugOf(adresaOf(t.value)); if (t.value !== v) t.value = v; return; }   // po opustení poľa ukáže adresu tak, ako je uložená
    if (t.dataset && t.dataset.f && ADRF.test(t.dataset.f) && W) { const f = t.dataset.f, v = adrOf(f, t.value); if (t.value !== v) t.value = v; if (wGet(f) !== v) { setW(f, v); kick(); } adrHint(t, adrBad(v)); if (W.kind === 'mail') mailHints(); return; }   // po opustení poľa: celá adresa
    if (u === 'page') return pageUI(t.value);
    if (u === 'to') { const p = t.dataset.p, key = p + '.to'; if (t.value === '__url') { S.urlOpen.add(uk(key)); setW(key, ''); commitNow(); renderRight(true, true); focusLater('input[data-f="' + CSS.escape(key) + '"]'); return; } S.urlOpen.delete(uk(key)); return discrete(key, t.value); }
    if (u === 'chs') return discrete(t.dataset.p, t.value);
    if (u === 'fakcia') return formAkcia(t.value);
    if (u === 'fdalej') { if (t.value === '__url') { S.urlOpen.add(uk('@form.dalej')); setW('@form.dalej', ''); commitNow(); renderRight(true, true); focusLater('input[data-f="@form.dalej"]'); return; } S.urlOpen.delete(uk('@form.dalej')); return discrete('@form.dalej', t.value); }
    if (u === 'mcta') return mailCta(t.value);
    if (u === 'mden') return discrete('m.den', t.value === '' ? null : +t.value);
    if (t.type === 'checkbox' && t.dataset.f) return discrete(t.dataset.f, t.checked);
  }
  function onClick(e) {
    const b = e.target.closest('[data-u]'); if (!b || b.disabled || b.tagName === 'SELECT') return; const u = b.dataset.u, k = b.dataset.k, p = b.dataset.p;
    if (b.tagName === 'BUTTON' && e.detail) b.blur();   // ako Štúdio: po kliknutí myšou ostanú skratky tabule
    try { act(u, k, p, b); } catch (er) { console.error('cesta-ui', u, er); }
  }
  function fmt(k) {   // štyri tlačidlá nad textom e-mailu: zapíšu tú istú značku, akú opisuje riadok pod poľom
    const t = $('xcer') && $('xcer').querySelector('textarea[data-f="m.text"]'); if (!t) return;
    const v = t.value, a = t.selectionStart, z = t.selectionEnd; let nv = v, sa = a, sz = z;
    if (k === 'b' || k === 'a') { const [o, c, ph] = k === 'b' ? ['**', '**', 'tučné'] : ['[[', ']]', 'odkaz'], mid = v.slice(a, z).replace(/^\s+|\s+$/g, '') || ph;
      nv = v.slice(0, a) + o + mid + c + v.slice(z); sa = a + o.length; sz = sa + mid.length; }
    else { const p0 = v.lastIndexOf('\n', a - 1) + 1, p1 = v.indexOf('\n', Math.max(a, z - (z > a && v[z - 1] === '\n' ? 1 : 0))), e1 = p1 < 0 ? v.length : p1, pre = k === 'h' ? '# ' : '• ';
      const L = v.slice(p0, e1).split('\n'), on = L.every(l => l.startsWith(pre)), M = L.map(l => on ? l.slice(pre.length) : (k === 'h' ? l.replace(/^(• |- )/, '') : l.replace(/^# /, '')).replace(/^/, pre));
      nv = v.slice(0, p0) + M.join('\n') + v.slice(e1); sa = p0; sz = p0 + M.join('\n').length; if (a === z) sa = sz; }
    t.focus(); t.value = nv; try { t.setSelectionRange(sa, sz); } catch (e) {} t.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function act(u, k, p, b) {
    switch (u) {
      case 'fmt': return fmt(k);
      case 'lp': return toggleLeft(false);
      case 'rp-x': commitNow(); S.rpHide = true; insets(); sync(); return camera();
      case 'nahlad': return openPreview();
      case 'nastavenia': commitNow(); deselect(); S.rpHide = false; sync(); return renderRight(true);
      case 'look': return X.setLook(k, X.mode() === 'web' ? 'part' : 'mail');
      case 'tab': S.tab = k; S.lsig = ''; renderLeft(true); return hint();
      case 'add': return addPartUI(k);
      case 'tpl': return addPageUI(k);
      case 'msel': commitNow(); return X.select(k);
      case 'madd': return addMailUI(null);
      case 'mtpl': return addMailUI(+k);
      case 'ecomail': return dlEcomail();
      case 'mset': commitNow(); return deselect();
      case 'lay': if (!W || W.kind !== 'part' || W.o.layout === k) return; W.o = Object.assign({}, W.o, { layout: k }); (W.pend || (W.pend = {})).o = Object.assign({}, W.pend.o || {}, { layout: k }); commitNow(); return renderRight(true, true);
      case 'dark': { if (!W || W.kind !== 'part') return; const d = k === '1'; if (!!W.o.dark === d) return; W.o = Object.assign({}, W.o, { dark: d, bg: '' }); (W.pend || (W.pend = {})).o = Object.assign({}, W.pend.o || {}, { dark: d, bg: '' }); commitNow(); return renderRight(true, true); }
      case 'ch': if (!W) return; return discrete(p, k);
      case 'li': return listOp(p, k, +b.dataset.i);
      case 'photo': return openPhoto(p);
      case 'crop': return cropExisting(p);
      case 'phdel': return discrete(p, { src: '', crop: null, alt: '' });
      case 'video': return openVideo(p);
      case 'note': S.noteOpen = W ? W.id : ''; renderRight(true); { const n = $('xcer').querySelector('[data-f="@note"]'); if (n) n.focus(); } return;
      case 'mv': if (!W) return; commitNow(); { const id = W.id, kind = W.kind; return run(() => (kind === 'part' ? X.movePart(id, +k) : X.moveMail(id, +k))); }
      case 'dup': if (!W) return; commitNow(); { const id = W.id, kind = W.kind; return run(() => (kind === 'part' ? X.dupPart(id) : X.dupMail(id))); }
      case 'del': if (!W) return; commitNow(); { const id = W.id, kind = W.kind; return run(() => { const ok = kind === 'part' ? X.removePart(id) : X.removeMail(id); deselect(); if (ok) say(kind === 'part' ? 'Časť je zmazaná. Vrátiš ju cez ⌘Z.' : 'E-mail je zmazaný. Vrátiš ho cez ⌘Z.'); }); }
      case 'vis': return discrete('@viditelnost', k);
      case 'stav': if (!W) return; commitNow(); { const sid = W.sid; return run(() => X.setStav(sid, k)).then(() => renderRight(true)); }
      case 'mstart': if (!W || W.kind !== 'mail') return; setW('m.namet', false); if (W.m.den === undefined) setW('m.den', null); commitNow(); return renderRight(true, true);
    }
  }
  function pageUI(sid) { commitNow(); const sel = X.selection().find(s => s.kind === 'part'); if (sel && sel.sid !== sid) deselect(); X.setCurrentPage(sid); }
  function formAkcia(v) {
    if (!W || W.kind !== 'part') return; const f = W.form || {}, dalej = f.dalej || '', ms = steps().find(s => s.typ === 'mail'); if (f.stitok) S.tagMem[W.id] = f.stitok;   // napísaný štítok sa vráti, keď sa prepneš späť na Ecomail
    const tag = f.stitok || S.tagMem[W.id] || (ms && ms.page && ms.page.stitok) || 'renta-kurz';
    W.form = v === 'ecomail' ? { akcia: 'ecomail', stitok: tag, dalej } : v === 'formspree' ? { akcia: 'formspree', formspree: 'xykqednp', komu: 'Ivanovi na e-mail', dalej } : v === 'nikam' ? { akcia: 'nikam', dalej } : null;
    (W.pend || (W.pend = {})).form = clone(W.form); commitNow(); renderRight(true, true);
  }
  function focusLater(q, scroll) {   // po výbere v roletke prehliadač vráti kurzor do roletky, po prekreslení panelu ostane na BODY: pole dostane kurzor až potom
    const f = () => { const n = $('xcer') && $('xcer').querySelector(q), a = document.activeElement; if (n && a !== n && (!a || a === document.body || a.tagName === 'SELECT' || a.tagName === 'BUTTON')) { n.focus({ preventScroll: !scroll }); if (scroll) n.scrollIntoView({ block: 'nearest' }); } }; f(); setTimeout(f, 0); setTimeout(f, 120);
  }
  function mailCta(k) {
    if (!W || W.kind !== 'mail') return; const C = (window.WMAIL && WMAIL.ciele) || [], cta = Object.assign({ t: '', url: '' }, W.m.cta || {});
    if (k === 'ina') { S.urlOpen.add(uk('m.cta.url')); cta.krok = 'ina'; if (C.some(c => c[2] === cta.url)) cta.url = ''; setW('m.cta', cta); commitNow(); renderRight(true, true); focusLater('input[data-f="m.cta.url"]'); return; }
    S.urlOpen.delete(uk('m.cta.url')); const c = C.find(x => x[0] === k); if (c) { cta.krok = k; cta.url = c[2]; } else if (/^krok:/.test(k)) { const s = stepOf(k.slice(5)); cta.krok = k; cta.url = s && s.page && s.page.adresa ? 'https://www.' + adresaOf(s.page.adresa) : ''; }
    discrete('m.cta', cta);
  }
  function listOp(path, op, i) {
    if (!W || W.kind !== 'part') return; const P = cat().parts[W.key] || {}, f = (P.fields || []).find(x => x.id === String(path).split('.')[0]); if (!f || f.t !== 'list') return;
    const L = clone(getIn(W.p, path)) || [];
    if (op === 'add') L.push(Object.fromEntries((f.items || []).map(s => [s.id, s.t === 'photo' || s.t === 'video' ? clone(s.def != null ? s.def : s.t === 'photo' ? { src: '', crop: null, alt: '' } : {})
      : s.t === 'choice' ? clone(s.def != null ? s.def : ((s.options || [])[0] || {}).id) : s.def ? clone(s.def) : s.t === 'button' ? { label: '', to: '' } : ''])));   // nový riadok: prázdne polia s pomôckou „Sem napíš text“ a bez fotky, ikonky či náhľadu z predošlého (Kolo 4)
    else if (op === 'del') L.splice(i, 1); else if (op === 'up' && i > 0) L.splice(i - 1, 2, L[i], L[i - 1]); else if (op === 'down' && i < L.length - 1) L.splice(i, 2, L[i + 1], L[i]); else return;
    setW(path, L); commitNow(); renderRight(true, true);
    if (op === 'add') focusLater('textarea[data-f^="' + CSS.escape(path + '.' + (L.length - 1) + '.') + '"], input[data-f^="' + CSS.escape(path + '.' + (L.length - 1) + '.') + '"]', true);
  }
  async function addPartUI(key) {
    await commitNow(); const sel = X.selection().find(s => s.kind === 'part'), sid = sel ? sel.sid : X.currentPage();
    if (!sid) return say('Najprv pridaj stránku v záložke Celé stránky');
    try { await run(() => X.addPart(sid, key, sel ? { after: sel.id } : {})); } catch (e) { console.error(e); say('Časť sa nepodarilo pridať'); }
  }
  async function addPageUI(tpl) {
    await commitNow(); say('Pridávam stránku…');
    let sid = null; try { sid = await X.addPage(tpl); } catch (e) { console.error(e); } if (!sid) return say('Stránku sa nepodarilo pridať');
    deselect(); S.rpHide = false; S.tab = 'casti'; S.lsig = ''; sync(); renderRight(true); say('Nová stránka je na konci cesty. Doplň jej adresu.');
  }
  async function addMailUI(i, sid0) {
    await commitNow(); const sid = sid0 || mailStep(); if (!sid) return say('Na tabuli nie je krok s e-mailmi');
    const sel = X.selection().find(s => s.kind === 'mail' && s.sid === sid), ex = i != null && window.WMAIL && WMAIL.examples[i] ? Object.assign(clone(WMAIL.examples[i]), { ukazka: false }) : { den: null };
    if (hasD(ex.den)) {   // deň zo šablóny nikdy nie je skôr ako e-mail nad novým; keď sa nezmestí pred e-mail pod ním, ostane „deň doplníš“
      const M = X.mails(sid), at = sel ? M.findIndex(x => x.id === sel.id) + 1 : M.length, up = M.slice(0, at).map(x => x.m.den).filter(hasD), dn = M.slice(at).map(x => x.m.den).filter(hasD);
      const pd = up.length ? +up[up.length - 1] : null, nd = dn.length ? +dn[0] : null; let d = +ex.den;
      if (pd != null && d <= pd) d = pd + 1; ex.den = nd != null && d > nd ? null : Math.min(30, d);
    }
    try { await run(() => X.addMail(ex, { sid, after: sel ? sel.id : undefined })); } catch (e) { console.error(e); say('E-mail sa nepodarilo pridať'); }
  }
  function dlEcomail() {
    const s = X.selection().find(x => x.kind === 'mail'); if (!s) return say('Najprv vyber e-mail vľavo');
    commitNow(); const info = mailInfo(s.id); if (!info) return; const m = W && W.kind === 'mail' && W.id === s.id ? W.m : info.m;
    if (m.namet) return say('Námet ešte nemá text. Klikni na Začať písať.');
    const set = (stepOf(info.sid) || {}).page || {};
    const go = () => { let html = ''; try { html = WMAIL.html(m, { brand: brandOf(set) }); } catch (e) { return say('E-mail sa nepodarilo pripraviť'); }
      dlSave(new Blob([html], { type: 'text/html;charset=utf-8' }), fileName('E-mail ' + info.n + ', ' + (m.pred || 'bez predmetu')) + '.html');
      say('E-mail je v Stiahnutých. Nahraj ho do Ecomailu.'); };
    let I = []; try { I = WMAIL.issues(m, { brand: brandOf(set) }).filter(x => x.vaha === 'chyba').map(x => x.text); } catch (e) {}
    const dz = dayOrder(info.sid, s.id, m.den); if (dz) I.push(dz); if (!I.length) return go();
    const M = modal('xcemiss', 'ce-miss', '<div class="wzc"><div class="wzt"><span>E-mail ' + info.n + '</span><button data-x="1" aria-label="Zavrieť">' + sv('x') + '</button></div><h2>E-mail ešte nie je hotový</h2><p class="wzd">Kým ho nahráš do Ecomailu, doplň:</p><ul>'
      + I.map(t => '<li>' + sv('warn') + '<span>' + esc(t) + '</span></li>').join('') + '</ul><div class="wzb"><button class="bk" data-k="dl">Stiahnuť aj tak</button><button class="nx" data-x="1">Doplniť</button></div></div>', { label: 'E-mail ešte nie je hotový' });
    M.w.querySelector('[data-k="dl"]').addEventListener('click', () => { M.close(null); go(); }); M.w.querySelector('.nx').focus({ preventScroll: true });
  }

  /* ---------- malé obrázky rozložení (skutočné vykreslenie, v pamäti) ---------- */
  const MINI = new Map(); let miniRun = 0;
  async function rasterize(dataURL, w, maxH) { const img = new Image(); img.src = dataURL; await img.decode(); const sc = w / img.naturalWidth, h = Math.min(Math.round(img.naturalHeight * sc), maxH || 9999); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#fffdf9'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, img.naturalHeight * sc); return c.toDataURL('image/webp', .82); }
  async function miniOf(dataURL, w, h) {   // Safari plátno so stránkou nepustí späť: obrázok ostane ako SVG (vyzerá rovnako)
    try { return await rasterize(dataURL, w, h); } catch (e) { if (e && e.name === 'SecurityError') return dataURL; throw e; }
  }
  function layMinis() {   // v slučke sú len názvy rozložení (nie prvky panela), panel sa medzitým môže prekresliť
    const box = $('xcer'); if (!box || !W || W.kind !== 'part') return; const o = W.o, lays = [...box.querySelectorAll('[data-mini]')].map(el => el.dataset.mini).sort((a, b) => (b === o.layout) - (a === o.layout)); if (!lays.length) return;
    const run1 = ++miniRun, key = W.key, p = clone(W.p), sp = JSON.stringify(p);
    (async () => { for (const lay of lays) { if (run1 !== miniRun) return; const ck = key + '|' + lay + '|' + !!o.dark + '|' + (o.bg || '') + '|' + sp;
      let u = MINI.get(ck); if (!u) { try { const r = await X.renderPart(key, p, Object.assign({}, o, { layout: lay })); u = await miniOf(r.dataURL, 200, 130); MINI.set(ck, u); if (MINI.size > 120) MINI.delete(MINI.keys().next().value); } catch (e) { continue; } }
      if (run1 !== miniRun) return; const b2 = $('xcer'), cur = b2 && b2.querySelector('[data-mini="' + CSS.escape(lay) + '"]'); if (cur) cur.style.backgroundImage = 'url("' + u + '")'; } })();
  }
  async function thumbFallback(img) {   // chýba statický náhľad: nakreslí sa z časti
    try { const r = await X.renderPart(img.dataset.nh, {}, {}); img.src = await miniOf(r.dataURL, 280, 165); } catch (e) {}
  }

  /* ---------- okná: spoločné ---------- */
  function mine(el) { return !!(el && el.closest && el.closest('.x-ce, .ce-modal')); }
  function keyMine(e) { if (!mine(document.activeElement)) { try { xModal = null; } catch (er) {} } }   // pole v paneli má kláves; skratky Štúdia nič nerobia
  function modalSync() { if (S.modal) return; try { const on = mine(document.activeElement); if (on && !xModal) xModal = keyMine; else if (!on && xModal === keyMine) xModal = null; } catch (e) {} }
  document.addEventListener('focusin', () => modalSync(), true);
  document.addEventListener('focusout', () => setTimeout(modalSync, 0), true);
  function modal(id, cls, html, o) {   // okno v štýle Štúdia (.x-wiz): Esc a × zavrú, Tab ostáva v okne
    closeModal(id); { const t = $('toast'); if (t) t.classList.remove('on'); }   // Kolo 6: správa z predchádzajúceho kroku (napr. „Uložené v Stiahnutých…“) leží nad oknom, zakryla by jeho tlačidlá a zobrala im klik
    const back = document.activeElement, w = document.createElement('div'); w.className = 'x-wiz ce-modal ' + cls; w.id = id; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); if (o && o.label) w.setAttribute('aria-label', o.label); w.innerHTML = html; document.body.appendChild(w);
    const close = v => { if (!w.isConnected) return; w.remove(); if (S.modal && S.modal.w === w) { S.modal = S.modal.prev; try { xModal = S.modal ? S.modal.key : null; } catch (e) {} } if (o && o.onClose) o.onClose(v); try { if (back && back.isConnected) back.focus({ preventScroll: true }); } catch (e) {} modalSync(); hint(); };
    const key = e => { e.stopPropagation(); if (!w.isConnected) { try { xModal = null; } catch (er) {} return; } if (e.key === 'Escape') { e.preventDefault(); return close(null); } if (o && o.onKey && o.onKey(e) === true) return; trap(e, w); };
    S.modal = { w, key, prev: S.modal, close }; try { xModal = key; } catch (e) {}
    w.addEventListener('keydown', e => e.stopPropagation()); w.addEventListener('pointerdown', e => { if (e.target === w && !(o && o.sticky)) close(null); });
    w.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', () => close(null))); hint();
    return { w, close };
  }
  function trap(e, o) {   // Tab ostáva v okne (aj textové polia a výbery)
    if (e.key !== 'Tab') return; const F = [...o.querySelectorAll('button:not([disabled]), input:not([type="hidden"]), textarea, select, [tabindex="0"]')].filter(x => x.offsetParent !== null && !x.closest('[hidden]')); if (!F.length) return;
    const i = F.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : (i < 0 || i === F.length - 1)) { e.preventDefault(); F[e.shiftKey ? F.length - 1 : 0].focus(); }
  }
  function closeModal(id) { const w = $(id); if (w && S.modal) { let m = S.modal; while (m && m.w !== w) m = m.prev; if (m) return m.close(null); } if (w) w.remove(); }
  function closeModals() { while (S.modal) S.modal.close(null); }
  const imgDims = src => new Promise(ok => { const i = new Image(); i.onload = () => ok([i.naturalWidth, i.naturalHeight]); i.onerror = () => ok(null); i.src = abs(src); });

  /* ---------- výber fotky ---------- */
  function photoSources(kind, f, path, w) {
    const S2 = [], seen = new Set(), add = (sec, x) => { if (!x || !x.src) return; const k = /^ceu:/.test(x.src) ? x.src : relp(x.src).replace(/-\d{3,4}(?=\.[a-z0-9]+$)/i, ''); if (seen.has(k)) return; /* tá istá fotka v dvoch veľkostiach (-1200, -720) je jedna dlaždica */ seen.add(k); (S2.find(s => s.n === sec) || S2[S2.push({ n: sec, L: [] }) - 1]).L.push(x); };
    const ups = uploads(); const lead = w && w.kind === 'part' && (cat().parts[w.key] || {}).src !== 'dakujem';
    if (kind === 'icon') { const dk = (cat().parts['dk-karty'] || { fields: [] }).fields.find(x => x.id === 'karty'), O = dk ? ((dk.items || []).find(s => s.id === 'ikona') || {}).options || [] : []; O.forEach(o => add('Ikonky', { src: lead ? '/assets/images/renta2/' + relp(o.src).split('/').pop() + '?v=2' : o.src, n: o.n, alt: '' })); return S2; }
    if (kind === 'shot') { X.recenzie().filter(r => r.typ === 'whatsapp' && /^\/assets\/images\//.test(r.src)).forEach(r => add('Správy od klientov', { src: r.src, n: r.n, alt: 'Správa od klienta', iw: r.w, ih: r.h })); (f.lib || []).forEach(x => add('Správy od klientov', x)); ups.forEach(u => add('Tvoje nahraté', u)); return S2; }
    ups.forEach(u => add('Tvoje nahraté', u));
    if (w && w.kind === 'part') {   // fotky z tej istej časti, len z polí rovnakého druhu (fotka k fotke, ikonka k ikonke)
      const P = cat().parts[w.key] || {}, here = photoVal(getIn(w.p, path)).src, cur = [], put = (v, ph) => { v = photoVal(v); if (v.src) cur.push([v, ph === path]); };
      (P.fields || []).forEach(fl => { if (fl.t === 'photo' && photoKind(fl) === kind) put(w.p[fl.id], fl.id);
        else if (fl.t === 'list') { const its = (fl.items || []).filter(s => s.t === 'photo' && photoKind(s) === kind); (Array.isArray(w.p[fl.id]) ? w.p[fl.id] : []).forEach((row, i) => its.forEach(s => put(row && row[s.id], fl.id + '.' + i + '.' + s.id))); } });
      cur.sort((a, b2) => b2[1] - a[1]).forEach(([x, me]) => add('Z tejto časti', { src: x.src, n: me || x.src === here ? 'Teraz tu' : 'Inde v tejto časti', alt: x.alt, iw: x.iw, ih: x.ih }));
    }
    (f.lib || []).forEach(x => add('Tvoje fotky z webu', x));
    if (/refs/.test(path)) X.recenzie().filter(r => r.typ === 'referencia_s_fotkou' && r.src).forEach(r => add('Ľudia z referencií', { src: r.src, n: r.n, alt: r.n }));
    X.fotky().forEach(x => add(x.typ === 'foto' ? 'Tvoje fotky z webu' : x.typ === 'titulka' ? 'Titulky' : 'Obálky a náhľady videí', { src: x.src, n: x.n, alt: x.typ === 'foto' ? 'Ivan Jašík' : '', iw: x.w, ih: x.h }));
    return S2;
  }
  function uploads() {   // fotky nahraté z počítača (súbory ceu-* na tabuli)
    const A = api(); if (!A) return []; const F2 = A.getFiles(), els = A.getSceneElements(); return Object.keys(F2).filter(k => /^ceu-/.test(k)).map(k => { const e = els.find(x => x.fileId === k && x.customData && x.customData.k === 'cesta-up'); return { src: 'ceu:' + k.slice(4), n: (e && e.customData.n) || 'Nahratá fotka', alt: '', iw: e && e.customData.iw, ih: e && e.customData.ih }; });
  }
  function pickPhoto(title, secs, kind, cur) {
    return new Promise(done => {
      let out = null; const all = []; secs.forEach(s => s.L.forEach(x => all.push(x)));
      const curK = cur && cur.src ? (/^ceu:/.test(cur.src) ? cur.src : relp(cur.src)) : '';
      const html = '<div class="wzc"><div class="wzt"><span>' + esc(title) + '</span><button data-x="1" aria-label="Zavrieť">' + sv('x') + '</button></div><h2>' + (kind === 'icon' ? 'Vyber ikonku' : kind === 'shot' ? 'Vyber správu' : 'Vyber fotku') + '</h2><div class="pk-b">'
        + (all.length ? secs.map(s => '<p class="pk-h">' + esc(s.n) + '</p><div class="pk-g' + (kind === 'icon' ? ' ic' : kind === 'shot' ? ' sh' : '') + '">' + s.L.map(x => { const i = all.indexOf(x), k = /^ceu:/.test(x.src) ? x.src : relp(x.src); return '<button data-i="' + i + '" class="' + (k === curK ? 'on' : '') + '"><img src="' + esc(abs(x.src)) + '" alt="" loading="lazy" decoding="async"><b>' + esc(x.n || '') + '</b></button>'; }).join('') + '</div>').join('') : '<p class="wzd">Zatiaľ tu nič nie je. Nahraj fotku z počítača.</p>')
        + '</div><div class="wzb"><button class="bk" data-x="1">Zrušiť</button>' + (kind === 'icon' ? '' : '<button class="nx" data-k="up">' + sv('upl') + 'Nahrať z počítača</button>') + '</div></div>';
      const M = modal('xcepick', 'ce-pick', html, { label: title, onClose: () => done(out) });
      M.w.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.i != null) { out = all[+b.dataset.i]; return M.close(out); }
        if (b.dataset.k === 'up') { const u = await upload(); if (u) { out = u; M.close(u); } } });
      const f = M.w.querySelector('.pk-g button.on') || M.w.querySelector('.pk-g button') || M.w.querySelector('button'); if (f) f.focus({ preventScroll: false });
    });
  }
  function upload() {   // fotka z počítača: zmenší sa na 1600 px a uloží ako súbor tabule (ceu-…)
    return new Promise(done => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none'; document.body.appendChild(inp);
      inp.addEventListener('change', async () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) return done(null);
        try { const u = URL.createObjectURL(f), img = new Image(); img.src = u; await img.decode(); const sc = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * sc), h = Math.round(img.naturalHeight * sc);
          const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const png = f.type === 'image/png'; if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); } g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(u);
          const mime = png ? 'image/png' : 'image/jpeg', dataURL = c.toDataURL(mime, .86), x = hashStr(dataURL), fid = 'ceu-' + x;
          X.upload(fid, dataURL); const A = api(); if (A && !A.getFiles()[fid]) A.addFiles([{ id: fid, dataURL, mimeType: mime, created: Date.now() }]);
          done({ src: 'ceu:' + x, n: f.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Nahratá fotka', alt: '', iw: w, ih: h, up: { fid, iw: w, ih: h, n: f.name } }); } catch (e) { console.error(e); say('Fotku sa nepodarilo načítať'); done(null); } });
      inp.addEventListener('cancel', () => { inp.remove(); done(null); });
      inp.click();
    });
  }
  function stripAdd(sid, up) {   // nahratá fotka ostane na tabuli: malý obrázok v páse „Tvoje fotky“ vedľa stĺpca stránky (bez zápisu do histórie; zapíše ho ďalší krok)
    const A = api(); if (!A || !up) return; const els = A.getSceneElements(), s = xSecAll(els).get(sid); if (!s || !s.card) return;
    const mineE = els.filter(e => e.customData && e.customData.k === 'cesta-up' && e.customData.sid === sid); if (mineE.some(e => e.fileId === up.fid)) return;
    const c = s.card, PAD = XSG.PAD, x = c.x + PAD + X.COLW + 30, W2 = 100, h = Math.round(W2 * up.ih / up.iw), add = [], top = c.y + PAD + 46;
    if (!mineE.some(e => e.customData.label)) { const [t] = xConv([{ type: 'text', x, y: top, text: 'Tvoje fotky', fontSize: 16, fontFamily: 2, strokeColor: '#8a7968' }]); t.locked = true; t.customData = { k: 'cesta-up', sid, label: 1 }; add.push(t); }
    const imgs = mineE.filter(e => e.type === 'image'), y = imgs.length ? Math.max(...imgs.map(e => e.y + e.height)) + 14 : top + 30;
    const [im] = xConv([{ type: 'image', x, y, width: W2, height: h, fileId: up.fid, strokeColor: 'transparent', backgroundColor: 'transparent', roughness: 0 }], { regenerateIds: true }); im.status = 'saved'; im.locked = true; im.customData = { k: 'cesta-up', sid, fid: up.fid, iw: up.iw, ih: up.ih, n: String(up.n || '').slice(0, 60) }; add.push(im);
    const needW = x + W2 + PAD - c.x, needH = y + h + PAD - c.y, cp = {}; if (needW > c.width) cp.width = needW; if (needH > c.height) cp.height = needH;
    xSecPut({ elements: A.getSceneElementsIncludingDeleted().map(e => (e.id === c.id && Object.keys(cp).length ? Lib().newElementWith(e, cp) : e)).concat(add) });
  }
  async function openPhoto(path) {
    if (!W) return; await commitNow(); const w = W, isPage = path === '@obrazok';
    const f = isPage ? { n: 'Obrázok pri zdieľaní', t: 'photo' } : fieldOf(w, path); if (!f) return;
    const kind = isPage ? 'og' : photoKind(f), cur = isPage ? { src: (w.page || {}).obrazok || '' } : photoVal(getIn(w.p, path));
    const pick = await pickPhoto(isPage ? 'Obrázok pri zdieľaní' : f.n, photoSources(kind, f, path, w), kind, cur); if (!pick || W !== w) return;
    if (isPage) { run(() => { if (pick.up) stripAdd(w.sid, pick.up); }); return discrete('@obrazok', pick.src); }
    let val = { src: pick.src, crop: null, alt: pick.alt != null && pick.alt !== '' ? pick.alt : cur.alt || '' }; if (pick.iw && pick.ih) { val.iw = pick.iw; val.ih = pick.ih; }
    let extra = null;
    if (kind === 'photo') { const r = await cropFlow(w, path, val); if (!r || W !== w) return; if (!r.skip) { val.crop = r.crop; extra = r.tvar; } }
    run(() => { if (pick.up) stripAdd(w.sid, pick.up); }); setW(path, val); if (extra) setW('tvar', extra); commitNow(); renderRight(true, true);
  }
  async function cropExisting(path) { if (!W) return; await commitNow(); const w = W, val = clone(photoVal(getIn(w.p, path))); if (!val.src) return; const r = await cropFlow(w, path, val); if (!r || r.skip || W !== w) return; val.crop = r.crop; setW(path, val); if (r.tvar) setW('tvar', r.tvar); commitNow(); renderRight(true, true); }
  const fieldOf = (w, path) => { const P = cat().parts[w.key] || {}, ks = String(path).split('.'), f = (P.fields || []).find(x => x.id === ks[0]); if (!f) return null; if (ks.length === 3 && f.t === 'list') return (f.items || []).find(s => s.id === ks[2]) || null; return f; };
  async function cropFlow(w, path, val) {   // výrez fotky: tvar podľa miesta na stránke (Ďakovná: tvary ako v editore ďakovnej)
    const d = (val.iw && val.ih) ? [val.iw, val.ih] : await imgDims(val.src); if (!d) { say('Fotku sa nepodarilo načítať'); return null; } val.iw = d[0]; val.ih = d[1];
    const P = cat().parts[w.key] || {}, dk = P.src === 'dakujem', round = dk && 'tvar' in (w.p || {}) && !String(path).includes('.');
    let o;
    if (dk) o = { shapes: true, round, shape: round && w.p.tvar === 'kruh' ? 'kr' : null };
    else { const a = await slotAspect(w.key, w.p, w.o, path, val); o = a ? { aspect: a } : { shapes: true, round: false }; }
    const r = await openCrop(val, o); if (!r) return { skip: true };   // Zrušiť: fotka ostane, len bez vlastného výrezu
    return { crop: r.crop, tvar: round ? (r.shape === 'kr' ? 'kruh' : 'vyrez') : null };
  }
  const SLOT = new Map();
  async function slotAspect(key, p, o, path, val) {   // tvar miesta pre fotku: časť sa vykreslí v skrytom rámiku a fotka sa zmeria
    const ck = key + '|' + path + '|' + o.layout + '|' + !!o.dark; if (SLOT.has(ck)) return SLOT.get(ck);
    let res = null; const fr = document.createElement('iframe');
    try { const q = clone(p), mark = abs(val.src) + '#cemark'; setIn(q, path, Object.assign({}, val, { src: mark, crop: null }));
      const doc = WPARTS.doc(key, Object.assign(WPARTS.defaults(key), q), o).replace(/\sloading=(["'])lazy\1/gi, '');
      fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;left:-12000px;top:0;width:1200px;height:900px;border:0;visibility:hidden;pointer-events:none'; fr.srcdoc = doc;
      await new Promise(ok => { fr.onload = ok; document.body.appendChild(fr); setTimeout(ok, 4000); });
      const d = fr.contentDocument, im = d && [...d.images].find(i => i.getAttribute('src') === mark);
      if (im) { await Promise.race([im.decode().catch(() => 0), new Promise(ok => setTimeout(ok, 3000))]); const r1 = im.getBoundingClientRect(), fit = getComputedStyle(im).objectFit;
        if (r1.width > 4 && r1.height > 4) { im.style.setProperty('object-view-box', 'inset(0% 0% 50% 0%)'); const r2 = im.getBoundingClientRect(); const a1 = r1.width / r1.height, a2 = r2.width / Math.max(1, r2.height);
          if (Math.abs(a1 - a2) < .01 && (fit === 'cover' || fit === 'contain' || fit === 'fill')) res = a1; } }
    } catch (e) { console.warn('cesta-ui slot', e); } finally { fr.remove(); }
    SLOT.set(ck, res); return res;
  }

  /* ---------- okno výrezu (ako v editore ďakovnej, navyše priblíženie) ---------- */
  const TV = [['cele', 'Celá fotka', 0], ['vys', 'Na výšku', 4 / 5], ['stv', 'Štvorec', 1], ['kr', 'Kruh', 1], ['sir', 'Na šírku', 3 / 2], ['pas', 'Široký pás', 16 / 9], ['vol', 'Voľne', null]];
  function cele(iw, ih, pom) { if (!pom) return [0, 0, 1, 1]; const p = iw / ih; if (p > pom) { const w = pom / p; return [(1 - w) / 2, 0, w, 1]; } const h = p / pom; return [0, (1 - h) * .12, 1, h]; }
  function openCrop(val, o) {
    return new Promise(done => {
      const iw = val.iw, ih = val.ih, mw = Math.max(260, Math.min(innerWidth - 420, 640)), mh = Math.max(220, innerHeight * .94 - 60), z = Math.min(mw / iw, mh / ih), W2 = iw * z, H2 = ih * z;
      const shapes = o.shapes ? TV.filter(t => o.round || t[0] !== 'kr') : [];
      let c = val.crop && val.crop.w > 0 ? [val.crop.x, val.crop.y, val.crop.w, val.crop.h] : null, tv;
      if (o.aspect) { tv = 'fix'; const pa = (c ? c[2] * iw / (c[3] * ih) : 0); if (!c || Math.abs(pa - o.aspect) > .02) c = cele(iw, ih, o.aspect); }
      else { tv = o.shape || (c ? (TV.find(t => t[2] && Math.abs(c[2] * iw / (c[3] * ih) - t[2]) < .02 && t[0] !== 'kr') || ['vol'])[0] : 'cele'); const p0 = (TV.find(t => t[0] === tv) || [])[2];
        if (!c) c = [0, 0, 1, 1]; if (p0 && Math.abs(c[2] * iw / (c[3] * ih) - p0) > .02) c = cele(iw, ih, p0); }   // Kruh a pevné tvary: rám v správnom pomere aj pri novej fotke
      const pom = () => (tv === 'fix' ? o.aspect : (TV.find(t => t[0] === tv) || [])[2] || null);
      const html = '<div class="ccc"><div class="cst" style="width:' + W2 + 'px;height:' + H2 + 'px"><img src="' + esc(abs(val.src)) + '" alt=""><div class="cmask"><i></i></div><div class="cfr" tabindex="0" role="slider" aria-label="Výrez fotky. Šípky ho posúvajú."><i data-h="nw" style="left:0;top:0;cursor:nwse-resize"></i><i data-h="ne" style="left:100%;top:0;cursor:nesw-resize"></i><i data-h="sw" style="left:0;top:100%;cursor:nesw-resize"></i><i data-h="se" style="left:100%;top:100%;cursor:nwse-resize"></i></div></div>'
        + '<div><h2 id="xcecroph">Čo má byť z fotky vidieť?</h2><p>' + (o.aspect ? 'Rám má tvar miesta na stránke. Posuň ho ťahaním, veľkosť zmeníš za rohy alebo posuvníkom.' : 'Vyber tvar. Rám posunieš ťahaním, veľkosť zmeníš za rohy.') + '</p>'
        + (shapes.length ? '<div class="cshp">' + shapes.map(t => '<button data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' : '')
        + '<label class="czm">Priblíženie<div class="wt"><input type="range" min="0" max="100" step="1" value="0" aria-label="Priblíženie"></div></label>'
        + '<div class="ckon" style="margin-top:auto"><button data-x="1">Zrušiť</button><button class="zlt" data-k="ok">Použiť</button></div></div></div>';
      let res = null; const M = modal('xcecrop', 'ce-crop', html, { label: 'Výrez fotky', onClose: () => done(res), onKey: e => { if (e.target && e.target.classList && e.target.classList.contains('cfr') && /^Arrow/.test(e.key)) { e.preventDefault(); const st = e.shiftKey ? .05 : .01; if (e.key === 'ArrowLeft') c[0] -= st; if (e.key === 'ArrowRight') c[0] += st; if (e.key === 'ArrowUp') c[1] -= st; if (e.key === 'ArrowDown') c[1] += st; clampC(); ks(); return true; } } });
      const w = M.w, fr = w.querySelector('.cfr'), mk = w.querySelector('.cmask i'), rg = w.querySelector('input[type=range]'), stage = w.querySelector('.cst');
      const clampC = () => { c[2] = Math.min(1, Math.max(.05, c[2])); c[3] = Math.min(1, Math.max(.05, c[3])); c[0] = Math.max(0, Math.min(1 - c[2], c[0])); c[1] = Math.max(0, Math.min(1 - c[3], c[1])); };
      const maxW = () => { const p = pom(); if (!p) return 1; return Math.min(1, p * ih / iw); };
      const zoomOf = () => { const mx = maxW(); return Math.round(Math.max(0, Math.min(100, (1 - c[2] / mx) / .85 * 100))); };
      const setRange = () => { rg.value = zoomOf(); rg.style.setProperty('--p', rg.value + '%'); };
      const ks = () => { const st2 = 'left:' + c[0] * 100 + '%;top:' + c[1] * 100 + '%;width:' + c[2] * 100 + '%;height:' + c[3] * 100 + '%'; fr.style.cssText = st2; mk.style.cssText = st2; const k = tv === 'kr'; fr.classList.toggle('kr', k); mk.classList.toggle('kr', k); w.querySelectorAll('.cshp button').forEach(b => b.classList.toggle('on', b.dataset.t === tv)); setRange(); };
      const zoomTo = v => { const mx = maxW(), cx = c[0] + c[2] / 2, cy = c[1] + c[3] / 2, p = pom(), ar = c[2] / c[3]; let nw = mx * (1 - .85 * v / 100), nh = p ? nw * iw / (p * ih) : nw / ar; if (nh > 1) { nh = 1; nw = p ? nh * p * ih / iw : nh * ar; } c = [cx - nw / 2, cy - nh / 2, nw, nh]; if (tv === 'cele') tv = 'vol'; clampC(); ks(); };
      w.querySelectorAll('.cshp button').forEach(b => b.addEventListener('click', () => { tv = b.dataset.t; const p = pom(); c = tv === 'vol' ? c : cele(iw, ih, p); ks(); }));
      rg.addEventListener('input', () => zoomTo(+rg.value));
      stage.addEventListener('wheel', e => { e.preventDefault(); zoomTo(Math.max(0, Math.min(100, zoomOf() + (e.deltaY < 0 ? 5 : -5)))); }, { passive: false });
      fr.addEventListener('pointerdown', ev => { ev.preventDefault(); const h = ev.target.dataset.h, x0 = ev.clientX, y0 = ev.clientY, s = c.slice(); fr.setPointerCapture(ev.pointerId); if (tv === 'cele' && h) tv = 'vol';
        const mv = q => { const dx = (q.clientX - x0) / W2, dy = (q.clientY - y0) / H2; if (!h) { c[0] = Math.max(0, Math.min(1 - s[2], s[0] + dx)); c[1] = Math.max(0, Math.min(1 - s[3], s[1] + dy)); ks(); return; }
          const l = h[1] === 'w', u = h[0] === 'n', p = pom(), ax = l ? s[0] + s[2] : s[0], ay = u ? s[1] + s[3] : s[1], Mx = l ? ax : 1 - ax, My = u ? ay : 1 - ay; let ww = Math.max(.12, Math.min(Mx, s[2] + (l ? -dx : dx))), hh = Math.max(.12, Math.min(My, s[3] + (u ? -dy : dy)));
          if (p) { const k = p * ih / iw; ww = Math.max(ww, hh * k); ww = Math.min(ww, Mx, My * k); hh = ww / k; } c = [l ? ax - ww : ax, u ? ay - hh : ay, ww, hh]; ks(); };
        const up = () => { fr.removeEventListener('pointermove', mv); fr.removeEventListener('pointerup', up); fr.removeEventListener('pointercancel', up); }; fr.addEventListener('pointermove', mv); fr.addEventListener('pointerup', up); fr.addEventListener('pointercancel', up); });
      w.querySelector('[data-k="ok"]').addEventListener('click', () => { const q = n => +(+n).toFixed(4); res = { crop: tv === 'cele' ? null : { x: q(c[0]), y: q(c[1]), w: q(c[2]), h: q(c[3]) }, shape: tv }; M.close(res); });
      clampC(); ks(); w.querySelector('[data-k="ok"]').focus({ preventScroll: true });
    });
  }

  /* ---------- výber videa ---------- */
  function videoList() {
    const out = [], seen = new Set(), add = x => { const k = x.id || x.src; if (!k || seen.has(k)) return; seen.add(k); out.push(x); };
    vidLib().forEach(x => add({ n: x.n || x.title, id: x.id || '', hash: x.hash || '', src: x.src || '', title: x.title || '', len: x.len || '', poster: x.poster || '' }));
    X.videa().filter(v => v.typ !== 'ukazka' && (v.id || v.src)).forEach(v => add({ n: v.title, id: v.id || '', hash: v.hash || '', src: v.id ? '' : v.src || '', title: v.title || '', len: v.len || '', poster: v.poster || v.nahlad || '' }));
    return out;
  }
  async function openVideo(path) {
    if (!W) return; await commitNow(); const w = W, cur = getIn(w.p, path) || {}, L = videoList(), k0 = cur.id || cur.src;
    const html = '<div class="wzc"><div class="wzt"><span>Video</span><button data-x="1" aria-label="Zavrieť">' + sv('x') + '</button></div><h2>Vyber video</h2><div class="pk-b"><div class="pk-v">'
      + L.map((v, i) => '<button data-i="' + i + '" class="' + ((v.id || v.src) === k0 ? 'on' : '') + '">' + (v.poster ? '<img src="' + esc(abs(v.poster)) + '" alt="" loading="lazy">' : '<span class="ce-vi"></span>') + '<div><b>' + esc(v.n) + '</b><small>' + esc([v.len, v.id ? 'Vimeo' : 'video na webe'].filter(Boolean).join(' · ')) + '</small></div></button>').join('')
      + '</div></div><div class="pk-o">Iné video z Vimea<div class="pk-in"><input placeholder="https://vimeo.com/…" spellcheck="false" autocomplete="off" aria-label="Odkaz na video z Vimea"><button data-k="vimeo">Použiť</button></div><p class="wze" hidden></p></div>'
      + '<div class="wzb"><button class="bk" data-x="1">Zrušiť</button><span></span></div></div>';
    const pick = await new Promise(done => { let out = null; const M = modal('xcevid', 'ce-pick', html, { label: 'Vyber video', onClose: () => done(out), onKey: e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); M.w.querySelector('[data-k="vimeo"]').click(); return true; } } });
      M.w.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i != null) { out = L[+b.dataset.i]; return M.close(out); }
        if (b.dataset.k === 'vimeo') { const inp = M.w.querySelector('.pk-in input'), er = M.w.querySelector('.wze'); if (b.disabled) return; er.hidden = true; b.disabled = true; const t0 = b.textContent; b.textContent = 'Hľadám…';
          const v = await vimeoOf(inp.value); b.disabled = false; b.textContent = t0; if (!M.w.isConnected) return;
          if (!v) { er.hidden = false; er.textContent = 'Toto nevyzerá ako odkaz na video z Vimea.'; return; }
          if (!v.ok && M.w.dataset.ask !== v.id) { M.w.dataset.ask = v.id; er.hidden = false; er.textContent = 'Video z Vimea sa teraz nedá načítať, preto nemá obrázok ani názov. Skontroluj odkaz. Ak je správny, klikni znova na Použiť.'; return; }
          out = v; M.close(v); } });
      const f = M.w.querySelector('.pk-v button.on') || M.w.querySelector('.pk-v button'); if (f) f.focus(); });
    if (!pick || W !== w) return;
    const olds = new Set(['Video z Vimea', vidName(cur)].concat(L.filter(x => (x.id && x.id === cur.id) || (x.src && x.src === cur.src)).flatMap(x => [x.title, x.n]))), keep = !!cur.title && !olds.has(cur.title);   // vlastný názov ostane, prepíše sa len názov predošlého videa
    const val = Object.assign({}, typeof cur === 'object' ? cur : {}, { id: pick.id || '', hash: pick.hash || '', src: pick.src || '', title: keep ? cur.title : pick.title || cur.title || '', len: pick.len || '', poster: pick.poster || '' });
    discrete(path, val);
  }
  async function vimeoOf(s) {   // odkaz na Vimeo: id, hash, názov, dĺžka a obrázok (oEmbed, ak odpovie do 4 s)
    s = String(s || '').trim(); const m = /vimeo\.com\/(?:video\/)?(\d{6,})(?:\/([0-9a-f]{6,}))?/i.exec(s); if (!m) return null; const id = m[1], hash = m[2] || ((/[?&]h=([0-9a-f]{6,})/i.exec(s) || [])[1]) || '';
    const v = { n: 'Video z Vimea', id, hash, src: '', title: '', len: '', poster: '', ok: false };
    try { const ac = new AbortController(), t = setTimeout(() => ac.abort(), 4000); const r = await fetch('https://vimeo.com/api/oembed.json?url=' + encodeURIComponent('https://vimeo.com/' + id + (hash ? '/' + hash : '')), { signal: ac.signal }); clearTimeout(t);
      if (r.ok) { const j = await r.json(); v.ok = true; if (j.title) v.title = v.n = j.title; if (j.duration) v.len = Math.floor(j.duration / 60) + ':' + String(j.duration % 60).padStart(2, '0'); if (j.thumbnail_url) v.poster = j.thumbnail_url; } } catch (e) {}
    return v;
  }

  /* ---------- náhľad naostro ---------- */
  function openPreview(dev) {
    if (!api()) return; commitNow(); const m = X.mode(), ms = X.selection().find(s => s.kind === 'mail');
    const mailMode = m === 'mail', sid = mailMode ? '' : X.currentPage(), s = sid ? stepOf(sid) : null;
    let mail = null; if (mailMode) { const sel = ms ? mailInfo(ms.id) : null, M = X.mails(mailStep()); mail = sel || M.find(x => !x.namet) || null; }
    const title = mailMode ? (mail ? 'E-mail ' + mail.n + '<small>' + esc(mail.m.pred || '') + '</small>' : 'E-maily') : s ? esc(s.title) + '<small>' + esc((s.page && s.page.adresa) || '') + '</small>' : 'Náhľad';
    const narrow = innerWidth <= 760, html = '<div class="nhc"><div class="nht"><b>' + (narrow ? 'Náhľad' : 'Náhľad naostro · ' + title) + '</b><div class="nhs" role="group" aria-label="Zariadenie"><button data-d="pc" aria-pressed="false">' + sv('pc') + 'Počítač</button><button data-d="mob" aria-pressed="false">' + sv('phone') + 'Mobil</button></div><button class="nhx" data-x="1" aria-label="Zavrieť náhľad">' + sv('x') + '</button></div><div class="nhb"></div></div>';
    const M = modal('xcenah', 'ce-nah', html, { label: 'Náhľad naostro', sticky: true }); const w = M.w, body = w.querySelector('.nhb');
    const draw = d => {
      w.querySelectorAll('.nhs button').forEach(b => { b.classList.toggle('on', b.dataset.d === d); b.setAttribute('aria-pressed', b.dataset.d === d); }); body.innerHTML = ''; body.scrollTop = 0;
      const fl = d === 'mob' && innerWidth <= 760; body.classList.toggle('fl', fl); const fw = n => (fl ? Math.max(300, body.clientWidth) : n), fh = () => (fl ? body.clientHeight : Math.min(844, innerHeight - 170)) + 'px';   // na telefóne: Mobil cez celú šírku, bez rámu telefónu
      if (mailMode) { if (!mail || mail.namet) { body.innerHTML = '<p class="nhe">' + (mail ? 'Námet ešte nemá text.' : 'Vyber e-mail, ktorý chceš vidieť.') + '</p>'; return; } const set = (stepOf(mail.sid) || {}).page || {}; let doc = ''; try { doc = WMAIL.html(W && W.kind === 'mail' && W.id === mail.id ? W.m : mail.m, { nahlad: true, brand: brandOf(set) }); } catch (e) {}
        const box = document.createElement('div'); box.className = d === 'mob' ? 'nhp' + (fl ? ' fl' : '') : 'nhm'; if (d !== 'mob') box.style.width = '600px'; const scr = document.createElement('div'); scr.className = d === 'mob' ? 'nhscr' : ''; if (d === 'mob') scr.style.height = fh(); box.appendChild(scr); body.appendChild(box); frame(scr, doc, d === 'mob' ? fw(390) : 600); return; }
      const pg = sid ? X.page(sid) : null; if (!pg || !pg.parts.length) { body.innerHTML = '<p class="nhe">Stránka je zatiaľ prázdna. Pridaj na ňu časti vľavo.</p>'; return; }
      const docs = pg.parts.map(p => { try { return X.partDoc(p.key, p.p, p.o); } catch (e) { return ''; } });
      if (d === 'mob') { const ph = document.createElement('div'); ph.className = 'nhp' + (fl ? ' fl' : ''); const scr = document.createElement('div'); scr.className = 'nhscr'; scr.style.height = fh(); ph.appendChild(scr); body.appendChild(ph); docs.forEach(doc => frame(scr, doc, fw(390))); return; }
      const avail = body.clientWidth - 40, k = Math.min(1, avail / 1200), box = document.createElement('div'); box.className = 'nhd'; box.style.width = Math.round(1200 * k) + 'px';
      box.innerHTML = '<div class="nhbar"><i></i><i></i><i></i><span>' + esc((s.page && s.page.adresa) || 'jsmentor.sk/…') + '</span></div>'; const sc = document.createElement('div'), inner = document.createElement('div'); inner.className = 'nhk'; inner.style.cssText = 'width:1200px;transform:scale(' + k + ')'; sc.appendChild(inner); box.appendChild(sc); body.appendChild(box);
      const fit = () => { sc.style.height = Math.ceil(inner.scrollHeight * k) + 'px'; }; docs.forEach(doc => frame(inner, doc, 1200, fit)); fit();
    };
    w.querySelectorAll('.nhs button').forEach(b => b.addEventListener('click', () => draw(b.dataset.d))); draw(dev || (narrow ? 'mob' : 'pc')); w.querySelector('.nhs button.on').focus({ preventScroll: true });
    return M;
  }
  function frame(parent, doc, width, onSize) {   // jedna časť (alebo e-mail) ako samostatný rámik, výška podľa obsahu
    const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin'); f.setAttribute('scrolling', 'no'); f.setAttribute('title', 'Náhľad'); f.style.width = width + 'px'; f.style.height = '200px';
    f.srcdoc = String(doc || '').replace(/\sloading=(["'])lazy\1/gi, '').replace(/<\/head>/i, '<style>a,button,input,select,textarea,label,summary{pointer-events:none!important}html,body{overflow:hidden!important}</style></head>');
    // Kolo 5: výška podľa obsahu stránky (body), nie podľa okna rámika, ktoré má na začiatku 200 px: nízka časť tak nenechá pod sebou tmavý pruh
    const fit = () => { try { const d = f.contentDocument, B = d && d.body; if (!d || !d.documentElement) return; const h = B ? Math.ceil(Math.max(B.scrollHeight, B.getBoundingClientRect().bottom)) : d.documentElement.scrollHeight; if (h > 10 && Math.abs(parseFloat(f.style.height) - h) > 1) { f.style.height = h + 'px'; if (onSize) onSize(); } } catch (e) {} };
    f.addEventListener('load', () => { fit(); [300, 1000, 2500, 5000].forEach(t => setTimeout(fit, t)); try { f.contentDocument.addEventListener('click', e => e.preventDefault(), true); [...f.contentDocument.images].forEach(i => i.addEventListener('load', fit)); } catch (e) {} });
    parent.appendChild(f); return f;
  }

  /* ---------- Poslať Claudovi ---------- */
  const PLACE = /Sem napíš|Klikni doň a prepíš/i;
  function describeTo(to, keys) {   // kam vedie tlačidlo, slovami (keys: časti tej istej stránky)
    const t = String(to || '').trim(); if (t === '#form') return 'na formulár na tejto stránke';
    if (/^step:/.test(t)) { const s = stepOf(t.slice(5)); return s ? 'na krok ' + s.n + ': ' + s.title + (s.page && s.page.adresa ? ' (' + s.page.adresa + ')' : '') : 'na krok, ktorý už nie je na mape'; }
    const ko = kotva(t); if (ko) return 'na ' + ko.n + (keys && !keys.includes(ko.key) ? ', ' + ko.nie : ' na tejto stránke');
    if (!t) return 'zatiaľ nikam'; const a = X.adresa(t); return a.ok ? a.abs : '„' + t + '“, čo nevyzerá ako adresa';
  }
  function buttonsOf(part, keys) {   // všetky tlačidlá časti s textom a cieľom (adresa plná, ako pôjde na web)
    const P = cat().parts[part.key] || {}, out = [], K = keys || pageKeys(part.sid), to = v => X.adresa(v || '').abs;
    (P.fields || []).forEach(f => { if (f.t === 'button') { const b = part.p[f.id] || {}; if (plain(b.label)) out.push({ pole: f.n, text: plain(b.label), to: to(b.to), kam: isSubmit(f) ? 'odošle formulár' : describeTo(b.to, K), submit: isSubmit(f) }); }
      if (f.t === 'list') (part.p[f.id] || []).forEach((x, i) => (f.items || []).forEach(s => { if (s.t === 'button' && x && x[s.id] && plain(x[s.id].label)) out.push({ pole: f.n + ' ' + (i + 1) + ': ' + s.n, text: plain(x[s.id].label), to: to(x[s.id].to), kam: describeTo(x[s.id].to, K) }); })); });
    return out;
  }
  function checks(sids) {   // čo ešte chýba, kým to Claude postaví (skutočné kontroly)
    const out = [], st = steps(), has = sid => st.some(s => s.sid === sid);
    st.filter(s => sids.includes(s.sid)).forEach(s => {
      const lab = sids.length > 1 ? 'Krok ' + s.n + ' · ' + s.title : s.title, ml = n => (sids.length > 1 ? 'Krok ' + s.n + ' · ' : '') + 'E-mail ' + n;   // celá cesta: každý riadok povie, o ktorý krok ide
      if (s.typ === 'web') { const pg = X.page(s.sid), set = s.page || {};
        if (!set.adresa) out.push(lab + ': stránka nemá adresu.'); if (!pg.parts.length) out.push(lab + ': stránka je zatiaľ prázdna.');
        const keys = pg.parts.map(q => q.key);
        pg.parts.forEach((pt, i) => { const P = cat().parts[pt.key] || { fields: [] }, nm = lab + ', časť ' + (i + 1) + ' (' + (P.n || pt.key) + ')';
          let place = false; const walk = v => { if (typeof v === 'string') { if (PLACE.test(v)) place = true; } else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(pt.p); if (place) out.push(nm + ': ostal text „Sem napíš“, prepíš ho.');
          (P.fields || []).forEach(f => { if (f.t !== 'list') return; const T = (f.items || []).filter(x => x.t === 'text' || x.t === 'area' || x.t === 'button'); if (!T.length) return;
            (Array.isArray(pt.p[f.id]) ? pt.p[f.id] : []).forEach((row, j) => { if (row && T.every(x => !plain(x.t === 'button' ? (row[x.id] || {}).label : row[x.id]))) out.push(nm + ': v zozname „' + f.n + '“ je prázdny riadok ' + (j + 1) + ', doplň ho alebo ho zmaž.'); }); });
          (P.fields || []).forEach(f => { if ((f.t === 'text' || f.t === 'area') && /^(nadpis|h|h1|veta)$/.test(f.id) && !plain(pt.p[f.id])) out.push(nm + ': chýba nadpis.'); });
          buttonsOf(pt, keys).forEach(b => { if (b.submit) return; const ko = kotva(b.to);
            if (!b.to) out.push(nm + ': tlačidlo „' + b.text + '“ zatiaľ nikam nevedie.'); else if (/^step:/.test(b.to) && !has(b.to.slice(5))) out.push(nm + ': tlačidlo „' + b.text + '“ vedie na krok, ktorý už nie je na mape.');
            else if (ko && !keys.includes(ko.key)) out.push(nm + ': tlačidlo „' + b.text + '“ vedie na ' + ko.n + ', ' + ko.nie + '.');
            else if (adrBad(b.to)) out.push(nm + ': tlačidlo „' + b.text + '“ vedie na „' + b.to + '“. ' + ADRW); });
          if (P.form) { const f = pt.form;
            if (!f || !f.akcia) out.push(nm + ': formulár nevie, kam má poslať údaje.');
            else { if (f.akcia === 'nikam') out.push(nm + ': formulár zatiaľ údaje nikam neposiela.'); if (f.akcia === 'ecomail' && !String(f.stitok || '').trim()) out.push(nm + ': doplň štítok pre Ecomail.');
              if (!f.dalej && f.akcia !== 'formspree') out.push(nm + ': formulár, kam pôjde človek po odoslaní?');
              else if (f.dalej && f.dalej !== 'ostane' && !has(f.dalej)) { if (stepRef(f.dalej)) out.push(nm + ': krok po odoslaní už na mape nie je.'); else if (adrBad(f.dalej)) out.push(nm + ': po odoslaní formulára ide človek na „' + f.dalej + '“. ' + ADRW); } } } }); }
      if (s.typ === 'mail' && window.WMAIL) { const set = s.page || {}, M = X.mails(s.sid), nam = M.filter(m => m.namet).length;
        M.filter(m => !m.namet).forEach(m => { let I = []; try { I = WMAIL.issues(m.m, { brand: brandOf(set) }).filter(x => x.vaha === 'chyba' && x.pole !== 'paticka'); } catch (e) {} if (!I.length) return;
          const mm = m.m || {}; if (!plain(mm.pred) && !plain(mm.text)) { out.push(ml(m.n) + ' je zatiaľ prázdny.'); return; }
          const miss = [], rest = []; I.forEach(x => { const r = /^Chýba (P\.S\.|[^.]+)/.exec(x.text); if (r) miss.push(r[1]); else rest.push(x.text); });   // „Chýba predmet.“ + „Chýba text mailu.“ → jeden riadok
          if (miss.length) { const L = miss.length < 2 ? miss[0] : miss.slice(0, -1).join(', ') + ' a ' + miss[miss.length - 1]; out.push(ml(m.n) + ': chýba ' + L + (/\.$/.test(L) ? '' : '.')); }
          rest.forEach(t => out.push(ml(m.n) + ': ' + t)); });
        let pd = null; M.forEach(m => { const d = (m.m || {}).den; if (!hasD(d)) return; if (pd != null && +d < pd) out.push(ml(m.n) + ' odíde skôr ako e-mail nad ním. Zmeň deň alebo poradie.'); pd = +d; });
        if (!set.kontakt && M.some(m => !m.namet)) out.push((sids.length > 1 ? 'Krok ' + s.n + ' · ' + s.title : 'E-maily') + ': v pätke chýba kontaktný e-mail. Doplníš ho v nastaveniach e-mailov.');
        if (nam) out.push((sids.length > 1 ? 'Krok ' + s.n + ' · ' + s.title + ': ' : '') + nam + ' ' + pl(nam, 'e-mail je zatiaľ len námet bez textu.', 'e-maily sú zatiaľ len námety bez textu.', 'e-mailov zatiaľ nemá text, sú to len námety.')); }
    });
    return out;
  }
  function scopeOf(k) {   // 'page' | 'mail' | 'all' → zoznam krokov
    const st = steps(); if (k === 'all') return { k, sids: st.map(s => s.sid), arg: 'all' };
    if (k === 'mail') { const sid = mailStep(); return { k, sids: sid ? [sid] : [], arg: sid || 'mail' }; }
    const sid = X.currentPage(); return { k: 'page', sids: sid ? [sid] : [], arg: sid || 'web' };
  }
  function scopeEls(sc) {
    const A = api(), live = A.getSceneElements(); if (sc.k === 'all') return live.slice();
    const M = xSecAll(live), out = new Set(), L = Lib();
    sc.sids.forEach(sid => { const s = M.get(sid); if (!s || !s.card) return; const c = s.card, R2 = [c.x, c.y, c.x + c.width, c.y + c.height]; [s.badge, s.num, s.title, c].filter(Boolean).forEach(e => out.add(e));
      live.forEach(e => { if (out.has(e)) return; let t = e; if (e.type === 'text' && e.containerId) { t = live.find(x => x.id === e.containerId); if (!t) return; } const b = L.getCommonBounds([t]), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; if (cx >= R2[0] && cx <= R2[2] && cy >= R2[1] && cy <= R2[3]) out.add(e); }); });
    return live.filter(e => out.has(e));
  }
  const asciiJson = o => JSON.stringify(o).replace(/[\u007f-￿]/g, ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'));
  function chunk(type, data) { const c = new Uint8Array(12 + data.length), dv = new DataView(c.buffer); dv.setUint32(0, data.length); c.set(new TextEncoder().encode(type), 4); c.set(data, 8); dv.setUint32(8 + data.length, crc32(c.subarray(4, 8 + data.length)) >>> 0); return c; }
  async function zlibOf(str) { const cs = new CompressionStream('deflate'), wr = cs.writable.getWriter(); wr.write(new TextEncoder().encode(str)); wr.close(); return new Uint8Array(await new Response(cs.readable).arrayBuffer()); }
  async function pngOf(els, maxSide, minScale, box) {   // box {w, h}: náhľad do rámčeka, ostrý podľa hustoty obrazovky, len horná časť; box.fit 'contain' (Kolo 7, celá cesta): celý obrázok v rámčeku
    const A = api(); if (!els.length) return null;
    return Lib().exportToBlob({ elements: els, files: A.getFiles(), mimeType: 'image/png', exportPadding: 40, appState: { exportBackground: true, viewBackgroundColor: A.getAppState().viewBackgroundColor || '#f8f5ef', exportEmbedScene: false },
      getDimensions: (w, h) => { if (box) { const d = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), cn = box.fit === 'contain', sc = Math.min(2, (cn ? Math.min : Math.max)(box.w * d / w, box.h * d / h)); return { width: Math.round(w * sc), height: Math.round(cn ? h * sc : Math.min(h * sc, box.h * d * 1.05)), scale: sc }; }
        const sc = Math.max(minScale || 0, Math.min(2, maxSide / Math.max(w, h))); return { width: Math.round(w * sc), height: Math.round(h * sc), scale: sc }; } });
  }
  function ceuRefs(o, acc) { if (typeof o === 'string') { const m = /^ceu:([a-z0-9]+)$/.exec(o); if (m) acc.add(m[1]); } else if (o && typeof o === 'object') Object.values(o).forEach(v => ceuRefs(v, acc)); return acc; }
  const ceuName = (x, F2) => 'nahrate/ceu-' + x + ((F2['ceu-' + x] || {}).mimeType === 'image/png' ? '.png' : '.jpg');
  function ceuSwap(o, F2) { if (typeof o === 'string') return /^ceu:[a-z0-9]+$/.test(o) ? ceuName(o.slice(4), F2) : o; if (Array.isArray(o)) return o.map(v => ceuSwap(v, F2)); if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, ceuSwap(v, F2)])); return o; }
  function pageHtml(pg, F2) {   // celá stránka z častí v poradí z tabule (CSS každej knižnice raz)
    const s = stepOf(pg.sid) || {}, set = s.page || {}, srcs = [...new Set(pg.parts.map(p => (WPARTS.parts[p.key] || {}).src).filter(Boolean))];
    const bodies = pg.parts.map((p, i) => { let d = ''; try { d = X.partDoc ? X.partDoc(p.key, ceuSwap(p.p, F2), p.o) : WPARTS.doc(p.key, Object.assign(WPARTS.defaults(p.key), ceuSwap(p.p, F2)), p.o); } catch (e) {} const a = d.indexOf('<body'), b = d.indexOf('>', a), c = d.lastIndexOf('</body>'); return '<!-- ' + (i + 1) + '. ' + ((cat().parts[p.key] || {}).n || p.key) + ' [' + p.key + '] -->\n' + (a >= 0 && c > b ? d.slice(b + 1, c) : ''); });
    return siteAbs('<!doctype html>\n<html lang="sk">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + esc(set.titulok || s.title || '') + '</title>\n'
      + (set.popis ? '<meta name="description" content="' + esc(set.popis) + '">\n' : '') + (set.viditelnost !== 'verejna' ? '<meta name="robots" content="noindex">\n' : '') + (set.obrazok ? '<meta property="og:image" content="' + esc(ogImg(ceuSwap(set.obrazok, F2))) + '">\n' : '')
      + '<style>\n' + srcs.map(x => '/* ' + x + ' */\n' + (WPARTS.css[x] || '')).join('\n') + '\n</style>\n</head>\n<body class="wp-body">\n' + bodies.join('\n') + '\n</body>\n</html>\n');
  }
  const ogImg = v => (/^nahrate\//.test(v) ? v : abs(v));   // nahratá fotka ostane vedľa súboru
  const SITEW = 'https://www.jsmentor.sk/';
  function siteUrl(v) {   // cesta webu („/assets/…“ aj „assets/…“, ako s <base> na koreň webu) → plná adresa; adresy, kotvy, data:, nahrate/… a kód (%23…) ostanú
    if (/^\/(?!\/)/.test(v)) return SITEW + v.slice(1);
    if (!/^(?:\.{1,2}\/)*[A-Za-z0-9_]/.test(v) || /^[a-z][a-z0-9+.-]*:/i.test(v) || /^(?:\.{1,2}\/)*nahrate\//.test(v)) return v;
    return SITEW + v.replace(/^(?:\.{1,2}\/)+/, '');
  }
  function siteAbs(h) {   // bez <base>: cesty webu idú na jsmentor.sk, nahraté fotky („nahrate/…“) ostanú vedľa súboru
    return h.replace(/(\s(?:src|href|poster|action|data-src|data-poster|data-bg|xlink:href)=)(["'])([^"']*)\2(\s+data-wp-to=)?/g, (m, a, q, v, bt) => (bt ? m : a + q + siteUrl(v) + q))   // odkaz tlačidla (data-wp-to) už má plnú adresu z X.adresa
      .replace(/(\scontent=["'])\/(?!\/)/g, '$1' + SITEW)
      .replace(/(url\(\s*)(["']?)([^"')\s]+)\2(\s*\))/g, (m, a, q, v, z) => a + q + siteUrl(v) + q + z)
      .replace(/(\ssrcset=)(["'])([^"']*)\2/g, (m, a, q, v) => a + q + v.split(',').map(x => x.replace(/^(\s*)(\S+)/, (m2, s, u) => s + siteUrl(u))).join(',') + q);
  }
  function buildExport(scK, note) {
    const sc = scopeOf(scK), A = api(), F2 = A.getFiles(), D = X.exportData(sc.arg), refs = new Set();
    D.info = 'Export z Tabule Štúdia obsahu (Cesta zákazníka) pre Clauda. pages[].html je stránka poskladaná z častí v poradí z tabule, steps[].parts[].fields sú presné texty a nastavenia, uploads sú fotky nahraté z počítača (súbory nahrate/…). E-mail s kind „ukážka“ je vzorový e-mail zo šablóny, ktorý Ivan ešte neprepísal; „námet“ je len téma bez textu.';
    D.scope = sc.k; D.scopeName = sc.k === 'all' ? 'celá cesta' : sc.k === 'mail' ? 'e-maily' : 'jedna stránka'; D.note = String(note || '').trim(); D.check = checks(sc.sids); D.stepsTotal = steps().length; D.pages = []; D.mailsHtml = [];
    D.steps.forEach(s => {
      if (s.type === 'web') { const pg = X.page(s.sid); ceuRefs(pg.parts.map(p => p.p), refs); ceuRefs(s.settings, refs);
        s.parts.forEach((p, i) => { const info = pg.parts[i]; if (!info) return; p.id = info.id; p.buttons = buttonsOf(info); if (p.form) p.form.kam = p.form.akcia === 'ecomail' ? 'do Ecomailu so štítkom ' + (p.form.stitok || '') : p.form.akcia === 'formspree' ? 'Ivanovi na e-mail' : 'nikam'; if (p.form) { const dj = (info.form || {}).dalej || ''; p.form.poOdoslani = dj === 'ostane' || (!dj && p.form.akcia === 'formspree') ? 'zostane na stránke s poďakovaním' : dj ? (stepOf(dj) ? 'na krok ' + stepOf(dj).n + ': ' + stepOf(dj).title : stepRef(dj) ? 'na krok, ktorý už nie je na mape' : describeTo(dj)) : 'zatiaľ nevyplnené'; } });
        D.pages.push({ sid: s.sid, n: s.n, title: s.title, adresa: (s.settings || {}).adresa || '', parts: pg.parts.map(p => p.key), html: pageHtml(pg, F2) }); }
      if (s.type === 'mail') { const set = s.settings || {}; (s.mails || []).forEach(m => { if (m.kind === 'námet') return; try { m.html = WMAIL.html(m.model, { brand: brandOf(set) }); m.issues = WMAIL.check(m.model, { brand: brandOf(set) }); } catch (e) {} D.mailsHtml.push({ n: m.n, subject: m.model.pred || '', file: fileName('E-mail ' + m.n + ', ' + (m.model.pred || 'bez predmetu')) + '.html' }); }); }
    });
    scopeEls(sc).forEach(e => { if (e.customData && e.customData.k === 'cesta-up' && /^ceu-/.test(e.fileId || '')) refs.add(e.fileId.slice(4)); });
    const out = ceuSwap(D, F2); out.uploads = {}; refs.forEach(x => { const f = F2['ceu-' + x]; if (f) out.uploads['ceu-' + x] = { file: ceuName(x, F2), mime: f.mimeType, dataURL: f.dataURL }; });
    return { data: out, sc };
  }
  async function makeSendPng(scK, note) {
    const { data, sc } = buildExport(scK, note), A = api(), els = scopeEls(sc), blob = await pngOf(els, 4000); if (!blob) return null;
    const F2 = A.getFiles(), used = new Set(els.map(e => e.fileId).filter(Boolean)), files = {}; used.forEach(id => { if (!/^cp-/.test(id) && F2[id]) files[id] = F2[id]; });
    const scene = { type: 'excalidraw', version: 2, source: 'jsmentor-cesta', elements: els, appState: { viewBackgroundColor: A.getAppState().viewBackgroundColor || '#f8f5ef' }, files };
    const u = new Uint8Array(await blob.arrayBuffer()), enc = new TextEncoder();
    const t1 = chunk('tEXt', enc.encode('jsmentor-cesta\0' + asciiJson(data))), z = await zlibOf(asciiJson(scene)), kw = enc.encode('jsmentor-scena\0\0'), zd = new Uint8Array(kw.length + z.length); zd.set(kw, 0); zd.set(z, kw.length);
    const t2 = chunk('zTXt', zd), end = u.length - 12, o = new Uint8Array(u.length + t1.length + t2.length); o.set(u.subarray(0, end), 0); o.set(t1, end); o.set(t2, end + t1.length); o.set(u.subarray(end), end + t1.length + t2.length);
    return { blob: new Blob([o], { type: 'image/png' }), data, sc };
  }
  function stamp() { const d = new Date(), p2 = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + '.' + p2(d.getMinutes()); }
  function sendName(sc) { const t = sc.k === 'all' ? 'celá cesta' : ((stepOf(sc.sids[0]) || {}).title || 'stránka'); return fileName('Cesta zákazníka, ' + t + ', pre Clauda, ' + stamp()) + '.png'; }
  function openSend() {
    if (!api() || $('xcesend')) return; commitNow(); const m = X.mode(); let scK = m === 'mail' ? 'mail' : m === 'web' ? 'page' : 'all'; const one = m === 'mail' ? 'Len e-maily' : 'Len túto stránku';
    if (scK === 'page' && !X.currentPage()) scK = 'all';
    const html = '<div class="wzc"><div class="wzt"><span data-r="kick"></span><button data-x="1" aria-label="Zavrieť">' + sv('x') + '</button></div><h2 id="xcesendh" data-r="h"></h2><p class="wzd">Uložím ti jeden súbor do Stiahnutých. Potom napíš Claudovi do chatu „hotovo“. Postaví to a&nbsp;pošle ti to na schválenie.</p>'
      + '<div class="wseg" role="group" aria-label="Čo poslať"><button data-s="one">' + one + '</button><button data-s="all">Celú cestu</button></div>'
      + '<div class="cm-mid" data-r="mid"><div class="cm-sum"><span class="ci" data-r="img" role="img" aria-label="Náhľad toho, čo Claude dostane"></span><div><h3>Claude dostane</h3><ul data-r="ok"></ul><h3 data-r="wh">Ešte doplň</h3><ul class="w" data-r="w"></ul><h3>Poznámka pre Clauda</h3><textarea data-r="note" placeholder="Nepovinné. Čo má Claude vedieť navyše?"></textarea></div></div>'
      + '<div class="cm-file" data-r="file"></div><p class="cm-tn" data-r="tn" hidden></p></div><div class="wzb"><button class="bk" data-x="1">Zrušiť</button><button class="nx" data-r="go">' + sv('send') + 'Stiahnuť pre Clauda</button></div></div>';
    const M = modal('xcesend', 'ce-send', html, { label: 'Poslať Claudovi' }), w = M.w, r = k => w.querySelector('[data-r="' + k + '"]'); let imgU = '', imgRun = 0; r('note').value = S.note || '';
    r('note').addEventListener('input', () => { S.note = r('note').value; });
    const fill = () => {
      const sc = scopeOf(scK), st = steps(), s0 = stepOf(sc.sids[0]), webN = sc.sids.filter(sid => (stepOf(sid) || {}).typ === 'web'), pg = sc.k === 'page' && s0 ? X.page(s0.sid) : null, mailsN = sc.sids.reduce((a, sid) => a + ((stepOf(sid) || {}).typ === 'mail' ? X.mails(sid).length : 0), 0);
      w.querySelectorAll('.wseg button').forEach(b => { const on = (b.dataset.s === 'all') === (sc.k === 'all'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      r('kick').textContent = 'Cesta zákazníka · ' + (sc.k === 'all' ? st.length + ' ' + pl(st.length, 'krok', 'kroky', 'krokov') : 'krok ' + (s0 ? s0.n : '') + ' z ' + st.length);
      r('h').textContent = sc.k === 'all' ? 'Pošli Claudovi celú cestu' : sc.k === 'mail' ? 'Pošli Claudovi e-maily' : s0 && s0.title ? 'Pošli Claudovi: ' + s0.title : 'Pošli Claudovi túto stránku';
      const ok = [], ups = new Set(); sc.sids.forEach(sid => { const pg2 = (stepOf(sid) || {}).typ === 'web' ? X.page(sid) : null; if (pg2) ceuRefs(pg2.parts.map(p => p.p), ups); });
      if (sc.k === 'page' && pg) ok.push(nCast(pg.parts.length) + ' v tomto poradí, ako sú na tabuli', 'Tvoje texty, slovo po slove', 'Kam vedie každé tlačidlo a formulár', 'Adresu a nastavenia stránky pre Google');
      else if (sc.k === 'mail') ok.push(mailsN + ' ' + pl(mailsN, 'e-mail', 'e-maily', 'e-mailov') + ' v poradí aj s dňom odoslania', 'Tvoje texty, slovo po slove', 'Hotové HTML každého e-mailu pre Ecomail');
      else ok.push(st.length + ' ' + pl(st.length, 'krok', 'kroky', 'krokov') + ', ' + webN.length + ' ' + pl(webN.length, 'stránka', 'stránky', 'stránok') + ' a ' + mailsN + ' ' + pl(mailsN, 'e-mail', 'e-maily', 'e-mailov'), 'Tvoje texty, slovo po slove', 'Kam vedie každé tlačidlo a formulár', 'Hotové HTML e-mailov pre Ecomail');
      if (ups.size) ok.push(ups.size + ' ' + pl(ups.size, 'nahratú fotku', 'nahraté fotky', 'nahratých fotiek') + ' z počítača');
      r('ok').innerHTML = ok.map(t => '<li>' + sv('ok') + '<span>' + nb1(esc(t)) + '</span></li>').join('');
      const C = checks(sc.sids), wl = r('w'); wl.innerHTML = C.length ? C.map(t => '<li>' + sv('warn') + '<span>' + nb1(esc(t)) + '</span></li>').join('') : '<li class="ok">' + sv('ok') + '<span>Všetko potrebné je vyplnené.</span></li>';
      const mid = r('mid'), fade = () => mid.classList.toggle('more', mid.scrollTop + mid.clientHeight < mid.scrollHeight - 4); requestAnimationFrame(fade); if (!mid.dataset.f) { mid.dataset.f = '1'; mid.addEventListener('scroll', fade, { passive: true }); addEventListener('resize', fade, { passive: true }); }   // spodok sa jemne stratí, keď je pod ním ešte niečo
      const stampN = sc.sids.filter(sid => ['web', 'mail'].includes((stepOf(sid) || {}).typ)).length;
      r('file').innerHTML = 'Súbor: <b>' + esc(sendName(sc)) + '</b>. ' + (sc.k === 'all' ? 'Na mape dostanú stránky a&nbsp;e-maily pečiatku <b>U&nbsp;Clauda</b>, okrem tých, ktoré sú už na webe.' : stampN ? 'Na mape dostane ' + (sc.k === 'mail' ? 'krok E-maily' : 'stránka') + ' pečiatku <b>U&nbsp;Clauda</b>.' : '');
      const run1 = ++imgRun; r('img').style.backgroundImage = ''; r('img').classList.toggle('fit', sc.k === 'all'); r('img').style.backgroundColor = sc.k === 'all' ? ((api() && api().getAppState().viewBackgroundColor) || '#f8f5ef') : ''; const ib = r('img').getBoundingClientRect(); pngOf(scopeEls(sc), 900, 0, ib.width > 20 ? { w: ib.width, h: ib.height, fit: sc.k === 'all' ? 'contain' : '' } : null).then(b => { if (!b || run1 !== imgRun || !w.isConnected) return; if (imgU) URL.revokeObjectURL(imgU); imgU = URL.createObjectURL(b); r('img').style.backgroundImage = 'url("' + imgU + '")'; }).catch(() => {});
    };
    w.querySelectorAll('.wseg button').forEach(b => b.addEventListener('click', () => { scK = b.dataset.s === 'all' ? 'all' : m === 'mail' ? 'mail' : 'page'; if (scK === 'page' && !X.currentPage()) scK = 'all'; fill(); }));
    r('go').addEventListener('click', async () => { const go = r('go'); if (go.disabled) return; go.disabled = true; go.lastChild.textContent = 'Pripravujem…';
      try { const res = await makeSendPng(scK, r('note').value); if (!res) { say('Na tejto stránke zatiaľ nič nie je'); go.disabled = false; go.lastChild.textContent = 'Stiahnuť pre Clauda'; return; }
        dlSave(res.blob, sendName(res.sc)); const sids = res.sc.sids.filter(sid => { const st = stepOf(sid) || {}; return ['web', 'mail'].includes(st.typ) && !(res.sc.k === 'all' && st.stav === 'web'); }); if (sids.length) await run(() => X.setStav(sids, 'claude'));   // celá cesta: čo je už na webe, ostane Na webe
        S.note = ''; M.close(true); say('Uložené v Stiahnutých. Napíš Claudovi do chatu „hotovo“.', 6500);
      } catch (e) { console.error('cesta-ui send', e); say('Súbor sa nepodarilo pripraviť'); go.disabled = false; go.lastChild.textContent = 'Stiahnuť pre Clauda'; } });
    fill(); const go = r('go'); go.focus({ preventScroll: true });
    const prevClose = M.close; return Object.assign(M, { close: v => { if (imgU) URL.revokeObjectURL(imgU); prevClose(v); } });
  }

  /* ---------- ponuka ⋮, dvojklik na stránku v Mape ---------- */
  function menuMine() {
    const m = $('xmenu'); if (!m || m.hidden || !alive() || m.querySelector('.x-ceui')) return; const L = [...m.querySelectorAll('.x-cemi')]; if (!L.length) return;
    let at = L[L.length - 1]; if (at.nextElementSibling && at.nextElementSibling.tagName === 'I') at = at.nextElementSibling;
    const ico = k => { try { return xi(k); } catch (e) { return ''; } };
    at.insertAdjacentHTML('afterend', '<button class="x-ceui" data-a="x-cenahlad">' + ico('eye') + 'Náhľad naostro</button><button class="x-ceui" data-a="x-cesend">' + sv('send') + 'Poslať Claudovi</button><i class="sep x-ceui"></i>');
    const me = m.querySelector('.x-cemi[data-a="x-cemode"][data-k="mail"] svg:not(.x-cechk)'); if (me) me.outerHTML = sv('mail');   // E-maily s obálkou (ako tlačidlo panela)
  }
  function onDbl(e) {   // dvojklik na stĺpec stránky v Mape (nie na časť): Web na tej stránke; na e-maily: E-maily
    if (!alive() || e.defaultPrevented || X.mode() !== 'mapa') return; const A = api(); if (A.getAppState().editingElement) return;
    const p = Lib().viewportCoordsToSceneCoords({ clientX: e.clientX, clientY: e.clientY }, A.getAppState()), st = steps().filter(s => (s.typ === 'web' || s.typ === 'mail') && p.x >= s.box[0] && p.x <= s.box[0] + s.box[2] && p.y >= s.box[1] && p.y <= s.box[1] + s.box[3]);
    if (!st.length) return; const s = st[0], card = (xSecAll(A.getSceneElements()).get(s.sid) || {}).card;
    const other = A.getSceneElements().some(x => x !== card && !X.derived(x) && !(x.customData && (x.customData.k === 'sek' || x.customData.k === 'cesta-up')) && !X.isItem(x) && x.type !== 'arrow' && p.x >= x.x && p.x <= x.x + x.width && p.y >= x.y && p.y <= x.y + x.height);
    if (other) return;   // lístok alebo text v karte: dvojklik ostane na písanie
    e.preventDefault(); e.stopPropagation(); if (s.typ === 'web') X.setCurrentPage(s.sid); X.setMode(s.typ === 'web' ? 'web' : 'mail');
  }

  /* ---------- pre testy ---------- */
  window.xCestaUI = {
    v: V, state: () => ({ on: S.on, mode: X.mode(), lp: S.lp, rpHide: S.rpHide, tab: S.tab, view: alive() ? viewOf() : null, W: W && { kind: W.kind, id: W.id || null, sid: W.sid, pend: !!W.pend }, modal: S.modal ? S.modal.w.id : null }),
    idle: () => chain.then(() => ({ live: liveBusy, pend: !!(W && W.pend) })), flush: () => commitNow(),
    checks: k => checks(scopeOf(k || 'all').sids), exportData: (k, note) => buildExport(k || 'all', note).data,
    openSend, openPreview, closeModals
  };
})();
