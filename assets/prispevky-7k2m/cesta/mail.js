/*! mail.js v1 · Štúdio obsahu, Tabule, režim E-maily · 2026-12-18
 *
 *  window.WMAIL = { v, fields, blank, norm, html, text, check, issues, kedy, words, bold, bloky, examples, brand, ciele, karta, obrazok, ceruzka }
 *  Plain browser JS, no dependencies (also runs in Node for tests: it then sets globalThis.WMAIL).
 *
 *  html() fills the skeleton of Ivan's ecomail-js skill (assets/kostra.html) and changes only the content:
 *  600 px table layout, inline CSS, Outlook button (v:roundrect) + normal <a> with the same URL,
 *  greeting *|IF:NAME|*Ahoj *|NAME|*,*|ELSE:|*Ahoj,*|END:IF|*, *|WEBVERSION|* and *|UNSUB|* as href.
 *
 *  Model of one e-mail (stored by the board in the card's customData):
 *    { pred, pre, osl, text, cta: { t, url, krok? }, pod, ps, den, obr, obrUrl, obrAlt, obrKde, obrW?, obrH? }
 *  Markup inside text / pod / ps (one line = one paragraph):
 *    **tučné**   [[odkaz]] (leads where the button leads)   "# " hlavná myšlienka   "• " or "- " odrážka
 */
(function (root) {
  'use strict';
  const V = '1';

  // ---------- constants of the skill skeleton (do not restyle here: the skill owns the look) ----------
  const C = { bg: '#f0f1f5', card: '#fffcf8', ink: '#181916', mute: '#6e6a5e', cta: '#29614a', ps: '#f8f6f1' };
  const FONT = 'Arial, Helvetica, sans-serif';
  const MAXW = 6;        // subject and preview: at most 6 words (copy-pravidla.md)
  const MAXC = 22;       // button label: 22 characters still fit the button on a 360 px phone (measured in Chrome: 23 to 25
                         // can push the whole mail sideways there; 375 px holds 25, the 280 px Outlook button about 28)
  const MAXSLOV = 600;   // about 3 minutes of reading
  const KURZ = 'https://www.jsmentor.sk/renta2.0-kurz';
  const CIELE = [   // [krok, label, url]: anchors that exist on the live page (ids kurz, renta-cislo, renta-skore, formular)
    ['kurz', 'Kurz', KURZ],
    ['cislo', 'Kurz · renta číslo', KURZ + '#renta-cislo'],
    ['skore', 'Kurz · Renta skóre', KURZ + '#renta-skore'],
    ['plan', 'Renta plán · formulár', KURZ + '#formular'],
    ['ina', 'Iná adresa', ''],
  ];
  const FIRMA = ['Jashik s.r.o. · Veľká okružná 17, 010 01 Žilina', 'IČO: 54253969 · DIČ: 2121623086'];   // from the skill

  // Sender data. The host may change these once (e.g. WMAIL.brand.kontakt = '…' after Ivan confirms it).
  const brand = {
    od: 'Ivan Jašík',                                                      // signature + sender on the board card
    popis: 'Wealth Manager · licencia NBS',                                // his own signature line (July CashFlow mail)
    logo: 'https://www.jsmentor.sk/assets/images/js-mentor-logo-hneda.png',  // 879 × 310 px, live on the site
    logoAlt: 'JS Mentor', logoW: 220, logoH: 78,
    kontakt: '',                                                           // footer contact e-mail: NOT confirmed yet
    dovod: 'Tento e-mail ti prišiel, pretože si sa prihlásil na odber.',
  };

  const CSS = [
    '        body { margin:0; padding:0; }',
    '        table { mso-table-lspace:0; mso-table-rspace:0; border-collapse:collapse; }',
    '        p, span, h1, h2, h3 { margin:0; padding:0; }',
    '        p { line-height:inherit; }',
    '        img { border:0; outline:none; text-decoration:none; }',
    '        a[x-apple-data-detectors] { color:inherit !important; text-decoration:inherit !important; }',
    '        #MessageViewBody a { color:inherit; text-decoration:none; }',
    '        img + div { display:none; }',
    '        .cta-link { white-space:nowrap; mso-line-height-rule:exactly; }',
    '',
    '        @media (max-width:639px) {',
    '            .ecw { width:100% !important; min-width:0 !important; }',
    '            .content-pad { padding-left:24px !important; padding-right:24px !important; }',
    '            .h1-text { font-size:22px !important; line-height:1.35 !important; }',
    '            .body-text { font-size:15.5px !important; }',
    '            .cta-link { display:block !important; width:100% !important; box-sizing:border-box !important;',
    '                        font-size:17px !important; padding-top:17px !important; padding-bottom:17px !important; }',
    '            .ps-box { padding:16px !important; }',
    '        }',
  ].join('\n');
  const BODY_STYLE = 'width:100%;-webkit-text-size-adjust:100%;text-size-adjust:100%;background-color:' + C.bg + ';margin:0;padding:0;font-family:' + FONT + ';';

  // ---------- form schema for the right panel ----------
  const DNI = [[0, 'Hneď po prihlásení']];
  for (let d = 1; d <= 30; d++) DNI.push([d, 'Deň ' + d]);
  const fields = [
    { id: 'pred', n: 'Predmet', t: 'text', def: '', max: MAXW, ph: 'Čo z mailu bude mať čitateľ',
      hint: 'Najviac 6 slov, viac sa na mobile neukáže.' },
    { id: 'pre', n: 'Náhľad v schránke', t: 'text', def: '', max: MAXW, ph: 'Dopĺňa predmet, neopakuje ho',
      hint: 'Najviac 6 slov. V schránke stojí hneď za predmetom.' },
    { id: 'osl', n: 'Oslovenie', t: 'text', def: 'Ahoj', ph: 'Ahoj',
      hint: 'Meno doplní Ecomail. Kto meno nemá, dostane len „Ahoj,“.' },
    { id: 'text', n: 'Text', t: 'area', rows: 8, def: '', ph: 'Jeden riadok, jedna myšlienka.',
      hint: 'riadok = jedna myšlienka', pomoc: '**tučné**   [[odkaz]]   # hlavná myšlienka   • odrážka' },
    { id: 'cta', n: 'Tlačidlo', t: 'button', def: { t: '', url: '' }, max: MAXC, ph: 'Chcem svoj Renta plán',
      kam: 'Kam vedie tlačidlo', ciele: CIELE, hint: 'Sľúb výsledok, nie akciu. Všetky odkazy v maili vedú sem.',
      pomoc: 'Krátky mail môže mať namiesto tlačidla len [[odkaz]] v texte.' },
    { id: 'pod', n: 'Pod tlačidlom', t: 'area', rows: 2, def: '', volitelne: true, ph: 'Čo nehrozí, ako sa to dá zrušiť',
      hint: 'Nepovinné. Zhoď riziko.' },
    { id: 'ps', n: 'P.S.', t: 'area', rows: 3, def: '', ph: 'Hlavná myšlienka, dôvod konať a [[odkaz]]',
      hint: 'Nie poďakovanie.' },
    { id: 'den', n: 'Kedy odíde', t: 'choice', def: 0, opts: DNI, hint: 'Koľko dní po prihlásení.' },
    { id: 'obr', n: 'Obrázok', t: 'toggle', def: false, volitelne: true, hint: 'Nepovinné. Banner 16:9 z tvojich podkladov.',
      sub: [
        { id: 'obrUrl', n: 'Adresa obrázka', t: 'text', def: '', ph: 'https://' },
        { id: 'obrAlt', n: 'Čo je na obrázku', t: 'text', def: '', ph: 'Ukáže sa, keď sa obrázky nenačítajú' },
        { id: 'obrKde', n: 'Kde bude', t: 'choice', def: 'hore', opts: [['hore', 'Pod logom'], ['nad', 'Nad tlačidlom'], ['dole', 'Pod tlačidlom']] },
      ] },
  ];

  // ---------- small helpers ----------
  const str = v => (v == null ? '' : String(v));
  const esc = s => str(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pl = (n, a, b, c) => (n === 1 ? a : n >= 2 && n <= 4 ? b : c);   // 1 slovo, 2 slová, 5 slov
  const clone = v => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
  const isUrl = u => /^https:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(str(u).trim());
  const lower1 = s => s.replace(/^([„"(]?)(\p{Lu})/u, (_, q, c) => q + c.toLocaleLowerCase('sk'));
  const short = (s, n) => { const w = str(s).split(/\s+/); return w.length > n ? w.slice(0, n).join(' ') + '…' : str(s); };
  // Slovak typesetting for HTML only: bind one-letter words and numbers to the next word (as the live site does).
  // The last word of a paragraph stays with the one before it when it is short (no lonely "25." on the last line).
  const typo = h => h.replace(/(^|[\s(„])([aikosuvzAIKOSUVZ])\s+(?=\S)/g, '$1$2&nbsp;').replace(/(\d\.?)\s+(?=[\d€%\p{L}])/gu, '$1&nbsp;')
    .replace(/\s+(\S+)$/u, (all, w) => (w.replace(/\*\*|\[\[|\]\]|&[a-z]+;|[.,!?…:;"“”)]/g, '').length <= 5 ? '&nbsp;' + w : all));

  function words(s) {   // words as a reader counts them: "2 000 €" is one word, "€", "·", "→" are not words
    const t = str(s).replace(/(\d)[\s  ]+(?=\d{3}(?!\d))/g, '$1');
    return t.split(/[\s  ]+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;
  }
  function blank() {
    const m = {};
    fields.forEach(f => { m[f.id] = clone(f.def); (f.sub || []).forEach(s => { m[s.id] = clone(s.def); }); });
    return m;
  }
  // the one address rule of the board (cesta.js adresa(), round 4): jsmentor.sk/kalendar -> https://www.jsmentor.sk/kalendar; without the board (Node) the url stays as typed
  const adr = u => { const A = root.xCesta && root.xCesta.adresa; return A ? A(u).abs : u; };
  const zla = u => { const A = root.xCesta && root.xCesta.adresa; return !!A && !A(u).ok; };
  function ctaList(c) {   // the model has one button; arrays are accepted (imported mails) so that check() can report them
    return [].concat(c == null ? [] : c).map(b => (typeof b === 'string' ? { t: b, url: '' } : { t: str(b && b.t).trim(), url: adr(str(b && b.url).trim()), krok: b && b.krok }))
      .filter(b => b.t || b.url);
  }
  // A short mail may carry its goal as one [[link]] in the text instead of a button (copy-pravidla.md).
  const jenOdkaz = M => !M.cta.t && M.ctas.length <= 1 && /\[\[.+?\]\]/.test(M.text + '\n' + M.pod);
  function norm(m) {
    const o = Object.assign(blank(), m || {});
    ['pred', 'pre', 'osl', 'text', 'pod', 'ps', 'obrUrl', 'obrAlt'].forEach(k => { o[k] = str(o[k]).replace(/\r\n?/g, '\n').trim(); });
    o.osl = o.osl.replace(/\{meno\}|\*\|NAME\|\*/gi, '').replace(/[\s,]+$/, '').trim();   // "Ahoj {meno}," → "Ahoj"
    o.ps = o.ps.replace(/^p\.\s?s\.?\s*/i, '');                                            // "P.S. text" → "text"
    o.ctas = ctaList(o.cta);
    o.cta = o.ctas[0] || { t: '', url: '' };
    o.den = Math.max(0, parseInt(o.den, 10) || 0);
    o.obr = !!o.obr;
    if (!['hore', 'nad', 'dole'].includes(o.obrKde)) o.obrKde = 'hore';
    return o;
  }

  // One line = one block. "# " heading (the skeleton's key thought), "• "/"- " bullet, anything else a paragraph.
  function bloky(text) {
    const out = [];
    str(text).replace(/\r\n?/g, '\n').split('\n').forEach(raw => {
      const l = raw.trim(); let x;
      if (!l) return;
      if ((x = /^#{1,3}\s+(.+)$/.exec(l))) out.push({ k: 'h', t: x[1] });
      else if ((x = /^[-–—•]\s+(.+)$/.exec(l))) out.push({ k: 'li', t: x[1] });
      else out.push({ k: 'p', t: l });
    });
    out.forEach(b => { b.plain = b.t.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[\[(.+?)\]\]/g, '$1'); });
    return out;
  }
  function bold(m) {   // the bold test: the bold parts read one after another
    const M = norm(m), all = [M.text, M.pod, M.ps].join('\n'), out = [];
    all.replace(/\*\*(.+?)\*\*/g, (_, t) => { out.push(t.trim()); return _; });
    return out.join(' ');
  }

  // ---------- HTML e-mail ----------
  function inl(s, url) {   // escaped text + typesetting + **bold** + [[link]] (always the button's URL: one goal)
    return typo(esc(s))
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[\[(.+?)\]\]/g, (_, t) => '<a href="' + esc(url || '#') + '" target="_blank" rel="noopener" style="color:' + C.cta + ';text-decoration:underline;">' + t + '</a>');
  }
  const P = (h, pb) => '                    <p class="body-text" style="font-size:16px;padding-bottom:' + pb + 'px;">' + h + '</p>';
  const H1 = (h, pb) => '                    <p class="h1-text" style="font-size:24px;font-weight:800;line-height:1.3;color:' + C.ink + ';padding-bottom:' + pb + 'px;">' + h + '</p>';
  function list(items, url, pbLast) {
    const td = 'font-family:' + FONT + ';font-size:16px;line-height:1.55;color:' + C.ink + ';';
    const rows = items.map((t, i) => {
      const pb = i === items.length - 1 ? pbLast : 6;
      return '                        <tr>\n'
        + '                            <td valign="top" class="body-text" style="' + td + 'width:22px;padding-bottom:' + pb + 'px;">&bull;</td>\n'
        + '                            <td valign="top" class="body-text" style="' + td + 'padding-bottom:' + pb + 'px;">' + inl(t, url) + '</td>\n'
        + '                        </tr>';
    });
    return '                    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0">\n'
      + '                        <tbody>\n' + rows.join('\n') + '\n                        </tbody>\n                    </table>';
  }
  function blocksHtml(B, url, pbLast) {   // paragraphs 16, heading 8, the last block pbLast (skeleton: 20 above CTA, 24 under it)
    const out = [];
    for (let i = 0; i < B.length; i++) {
      const b = B[i], last = i === B.length - 1;
      if (b.k === 'li') {
        const items = [];
        while (i < B.length && B[i].k === 'li') items.push(B[i++].t);
        i--;
        out.push(list(items, url, i === B.length - 1 ? pbLast : 16));
      } else if (b.k === 'h') out.push(H1(inl(b.t, url), last ? pbLast : 8));
      else out.push(P(inl(b.t, url), last ? pbLast : 16));
    }
    return out.join('\n\n');
  }
  function ctaRow(c, soft) {   // bez textu tlačidla sa tlačidlo nevloží (na tabuli len jemný obrys „Tlačidlo doplníš“), bez adresy vedie na „#“
    if (!c.t) return soft ? '            <!-- CTA -->\n            <tr>\n                <td align="center" style="padding:4px 24px 24px;">\n'
      + '                    <span style="display:inline-block;padding:14px 38px;border:2px dashed ' + C.mute + ';border-radius:8px;color:' + C.mute + ';font-family:' + FONT + ';font-size:17px;font-weight:600;">Tlačidlo doplníš</span>\n'
      + '                </td>\n            </tr>' : '';
    const u = esc(c.url || '#'), t = esc(c.t);
    return '            <!-- CTA -->\n'
      + '            <tr>\n'
      + '                <td align="center" style="padding:4px 24px 24px;">\n'
      + '                    <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="' + u + '" style="height:54px;width:280px;v-text-anchor:middle;" arcsize="15%" fillcolor="' + C.cta + '" strokecolor="' + C.cta + '"><w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:18px;font-weight:bold;">' + t + '</center></v:roundrect><![endif]-->\n'
      + '                    <!--[if !mso]><!-->\n'
      + '                    <a href="' + u + '" target="_blank" rel="noopener" class="cta-link" style="background-color:' + C.cta + ';color:#ffffff;text-decoration:none;display:inline-block;padding:16px 40px;border-radius:8px;text-align:center;font-family:' + FONT + ';font-size:18px;font-weight:700;letter-spacing:0.2px;">' + t + '</a>\n'
      + '                    <!--<![endif]-->\n'
      + '                </td>\n'
      + '            </tr>';
  }
  function imgRow(M, url) {   // optional banner, full content width (552 = 600 - 2 × 24), linked to the same goal
    const W = 552, h = M.obrW > 0 && M.obrH > 0 ? Math.round(W * M.obrH / M.obrW) : Math.round(W * 9 / 16);
    const img = '<img src="' + esc(M.obrUrl) + '" width="' + W + '" height="' + h + '" alt="' + esc(M.obrAlt) + '" style="display:block;width:' + W + 'px;height:auto;max-width:100%;">';
    return '            <!-- OBRÁZOK -->\n'
      + '            <tr>\n'
      + '                <td align="center" style="padding:12px 24px 12px 24px;">\n'
      + '                    ' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + img + '</a>' : img) + '\n'
      + '                </td>\n'
      + '            </tr>';
  }

  // Everything inside <body>, shared by html() (the file for Ecomail) and karta() (the board card).
  function parts(m, o) {
    o = o || {};
    const B = Object.assign({}, brand, o.brand || {}), M = norm(m), nahlad = !!o.nahlad, pata = o.pata !== false;
    const url = M.cta.url, w = esc(M.osl || 'Ahoj'), meno = o.meno == null ? 'Matúš' : str(o.meno).trim();
    const greet = nahlad ? (meno ? w + ' ' + esc(meno) + ',' : w + ',') : '*|IF:NAME|*' + w + ' *|NAME|*,*|ELSE:|*' + w + ',*|END:IF|*';
    const mn = s => menoV(s, nahlad, esc(meno));   // Kolo 5: {meno} v texte, pod tlačidlom a v P.S. doplní Ecomail, v náhľade ukážkové meno
    const web = nahlad ? '#' : '*|WEBVERSION|*', unsub = nahlad ? '#' : '*|UNSUB|*';
    const banner = M.obr && M.obrUrl ? imgRow(M, url) : '';   // obrázok bez adresy sa nevloží
    const content = blocksHtml(bloky(M.text), url, 20);
    const below = bloky(M.pod);
    const rows = [];
    rows.push('            <!-- LOGO -->\n            <tr>\n                <td align="center" style="padding:28px 24px 4px 24px;">\n'
      + '                    <img src="' + esc(B.logo) + '" width="' + B.logoW + '" height="' + B.logoH + '" alt="' + esc(B.logoAlt) + '" style="display:block;width:' + B.logoW + 'px;height:auto;max-width:100%;">\n'
      + '                </td>\n            </tr>');
    if (banner && M.obrKde === 'hore') rows.push(banner);
    rows.push('            <!-- OBSAH -->\n            <tr>\n'
      + '                <td class="content-pad" style="padding:12px 40px 8px 40px;color:' + C.ink + ';font-size:16px;line-height:1.55;font-family:' + FONT + ';text-align:left;">\n\n'
      + P(greet, 16) + (content ? '\n\n' + content : '') + '\n\n'
      + '                </td>\n            </tr>');
    if (banner && M.obrKde === 'nad') rows.push(banner);
    if (!jenOdkaz(M)) (M.ctas.length ? M.ctas : [M.cta]).forEach(c => { const r = ctaRow(c, !!o.soft); if (r) rows.push(r); });
    if (below.length) rows.push('            <!-- OBSAH POD CTA -->\n            <tr>\n'
      + '                <td class="content-pad" style="padding:0 40px 8px 40px;color:' + C.ink + ';font-size:16px;line-height:1.55;font-family:' + FONT + ';text-align:left;">\n'
      + blocksHtml(below, url, 24).replace(/\n\n/g, '\n') + '\n'
      + '                </td>\n            </tr>');
    if (banner && M.obrKde === 'dole') rows.push(banner);
    rows.push('            <!-- PODPIS -->\n            <tr>\n                <td align="center" style="padding:' + (below.length ? '0' : '8px') + ' 24px ' + (M.ps ? 16 : 28) + 'px;">\n'
      + '                    <p style="font-size:17px;font-weight:800;color:' + C.ink + ';font-family:' + FONT + ';">' + esc(B.od) + '</p>\n'
      + (B.popis ? '                    <p style="font-size:14px;color:' + C.mute + ';font-family:' + FONT + ';padding-top:2px;">' + esc(B.popis) + '</p>\n' : '')
      + '                </td>\n            </tr>');
    if (M.ps) rows.push('            <!-- P.S. -->\n            <tr>\n                <td style="padding:8px 24px 28px;">\n'
      + '                    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:' + C.ps + ';border-radius:6px;">\n'
      + '                        <tbody>\n                            <tr>\n                                <td class="ps-box" style="padding:16px 20px;">\n'
      + '                                    <p style="color:' + C.mute + ';font-size:13px;font-style:italic;font-family:' + FONT + ';line-height:1.6;">P.S. ' + inl(M.ps, url) + '</p>\n'
      + '                                </td>\n                            </tr>\n                        </tbody>\n                    </table>\n'
      + '                </td>\n            </tr>');
    const T = '<table align="center" width="600" border="0" cellpadding="0" cellspacing="0" role="presentation" class="ecw" style="max-width:600px;margin:0 auto;';
    const foot = FIRMA.map(l => esc(l).replace(/·/g, '&middot;')).join('<br>\n                    ') + '<br>\n'
      + '                    ' + (B.kontakt ? esc(B.kontakt) + '<br>' : '') + '<br>\n'
      + '                    ' + esc(B.dovod) + '<br>\n'
      + '                    <a href="' + unsub + '" target="_blank" rel="noopener" style="color:' + C.mute + ';text-decoration:underline;">Odhlásiť sa z odberu</a>';
    const body = '<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">' + esc(M.pre) + '&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>\n\n'
      + '<table width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="' + C.bg + '" style="background-color:' + C.bg + ';">\n<tbody>\n<tr>\n'
      + '<td style="background-color:' + C.bg + ';padding:16px 12px 24px 12px;">\n'
      + '<!--[if mso]><center><table align="center" border="0" cellpadding="0" cellspacing="0" width="600"><tbody><tr><td><![endif]-->\n\n'
      + '    <!-- ODKAZ NA ONLINE VERZIU -->\n'
      + '    ' + T + 'width:600px;min-width:0;">\n        <tbody>\n            <tr>\n'
      + '                <td align="center" style="padding:0 24px 12px 24px;font-family:' + FONT + ';font-size:12px;color:' + C.mute + ';">\n'
      + '                    <a href="' + web + '" target="_blank" rel="noopener" style="color:' + C.mute + ';text-decoration:underline;">Zobraziť v prehliadači</a>\n'
      + '                </td>\n            </tr>\n        </tbody>\n    </table>\n\n'
      + '    <!-- TELO MAILU -->\n'
      + '    ' + T + 'background-color:' + C.card + ';width:600px;min-width:0;">\n        <tbody>\n\n'
      + rows.join('\n\n') + '\n\n'
      + '        </tbody>\n    </table>\n\n'
      + (pata ? '    <!-- PÄTKA, zo zákona musí obsahovať identifikáciu firmy, kontakt, dôvod prijímania a odhlásenie. Nemaž. -->\n'
      + '    ' + T + 'width:600px;min-width:0;">\n        <tbody>\n            <tr>\n'
      + '                <td align="center" style="padding:20px 24px 8px 24px;font-family:' + FONT + ';font-size:12px;line-height:1.6;color:' + C.mute + ';text-align:center;">\n'
      + '                    ' + foot + '\n'
      + '                </td>\n            </tr>\n        </tbody>\n    </table>\n\n' : '')
      + '<!--[if mso]></td></tr></tbody></table></center><![endif]-->\n</td>\n</tr>\n</tbody>\n</table>\n';
    return { M, B, title: mn(esc(M.pred || 'E-mail')), body: mn(body), mn };
  }
  // menoV(s, nahlad, meno): {meno} mimo oslovenia → *|NAME|* pre Ecomail (kto meno nemá, má tam prázdne miesto); v náhľade ukážkové meno aj za *|NAME|*
  function menoV(s, nahlad, meno) { const t = nahlad ? meno : '*|NAME|*'; return String(s).replace(nahlad ? /\{meno\}|\*\|NAME\|\*/gi : /\{meno\}/gi, () => t); }

  // html(m, {nahlad, meno, brand}) → the complete e-mail. Without nahlad it is the file for Ecomail (merge tags).
  // With nahlad:true it is a preview for the board / "Náhľad naostro": greeting with a sample name, footer links inert.
  function html(m, o) {
    const p = parts(m, Object.assign({}, o, { pata: true }));   // the file for Ecomail always keeps the legal footer
    return '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">\n'
      + '<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">\n\n'
      + '<head>\n'
      + '    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">\n'
      + '    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
      + '    <meta name="format-detection" content="telephone=no, date=no, address=no, email=no">\n'
      + '    <meta name="x-apple-disable-message-reformatting">\n'
      + '    <title>' + p.title + '</title>\n'
      + '    <style>\n' + CSS + '\n    </style>\n'
      + '    <!--[if mso]><noscript><xml><w:WordDocument xmlns:w="urn:schemas-microsoft-com:office:word"><w:DontUseAdvancedTypographyReadingMail/></w:WordDocument><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->\n'
      + '</head>\n\n'
      + '<body style="' + BODY_STYLE + '">\n'
      + p.body
      + '\n</body>\n</html>\n';
  }

  // ---------- plain-text version (Ecomail's text part; same merge tags) ----------
  function text(m, o) {
    o = o || {};
    const B = Object.assign({}, brand, o.brand || {}), M = norm(m), nahlad = !!o.nahlad, url = M.cta.url;
    const meno = o.meno == null ? 'Matúš' : str(o.meno).trim(), w = M.osl || 'Ahoj';
    const flat = s => str(s).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[\[(.+?)\]\]/g, (_, t) => t + (url ? ' (' + url + ')' : ''));
    const blocks = B2 => {
      const out = []; let prev = '';
      B2.forEach(b => { const l = (b.k === 'li' ? '• ' : '') + flat(b.t); out.push((b.k === 'li' && prev === 'li' ? '' : '\n') + l); prev = b.k; });
      return out.join('\n').replace(/^\n/, '');
    };
    const L = [];
    L.push(nahlad ? (meno ? w + ' ' + meno + ',' : w + ',') : '*|IF:NAME|*' + w + ' *|NAME|*,*|ELSE:|*' + w + ',*|END:IF|*');
    const body = blocks(bloky(M.text)); if (body) L.push(body);
    if (!jenOdkaz(M)) (M.ctas.length ? M.ctas : [M.cta]).forEach(c => { if (c.t) L.push(c.url ? c.t + ':\n' + c.url : c.t); });
    const pod = blocks(bloky(M.pod)); if (pod) L.push(pod);
    L.push(B.od + (B.popis ? '\n' + B.popis : ''));
    if (M.ps) L.push('P.S. ' + flat(M.ps));
    L.push(FIRMA.join('\n') + (B.kontakt ? '\n' + B.kontakt : ''));
    L.push(B.dovod + '\nOdhlásiť sa z odberu: ' + (nahlad ? '(odkaz doplní Ecomail)' : '*|UNSUB|*')
      + '\nZobraziť v prehliadači: ' + (nahlad ? '(odkaz doplní Ecomail)' : '*|WEBVERSION|*'));
    return menoV(L.join('\n\n') + '\n', nahlad, meno);
  }

  // ---------- checks (copy-pravidla.md + the SKILL.md checklist) ----------
  const DASH = /[‒–—―⸺⸻]|(^|\s)-{1,3}(?=\s|$)|\S--|--\S/m;
  const RANGE = /\d\s?-\s?\d/;
  const LETTER = '\\p{L}';
  const wordRe = list => new RegExp('(^|[^' + LETTER + '])(' + list + ')(?![' + LETTER + '])', 'iu');
  const VY = wordRe('vás|vám|vami|váš|vaš(?:a|e|u|ej|ich|im|imi|om|ou)|vášho|vášmu|vaším');
  const VATA = new RegExp('(^|[^' + LETTER + '])(vlastne|v podstate|jednoducho|v rámci|v neposlednom rade|radi by sme)(?![' + LETTER + '])', 'giu');
  const SLABE = /^(klikni|kliknite|klik|viac info|viac informácií|ďalej|pokračuj|pokračovať|tu|sem|odkaz)(?=$|[\s.!:→>])/i;
  const DAKUJEM = /ďakuj|vďak|prajem|pekný deň|krásny deň|pekný víkend|krásny víkend|maj sa|majte sa/i;
  const SUPER = wordRe('najlepš\\p{L}*|revolučn\\p{L}*|unikátn\\p{L}*');
  const CLICKBAIT = /neuveríš|neuveríte|šokuj|zázrak|tento trik|zmení ti život|zmení tvoj život/i;
  const PLACEHOLDER = /(?<!\[)\[(?!\[)([^[\]\n]+)\](?!\])/;
  const MENO = /\{meno\}|\*\|NAME\|\*/i;
  const URLRE = /https?:\/\/[^\s)]+|www\.[^\s)]+/gi;
  const EMOJI = /\p{Extended_Pictographic}/gu;
  const sentences = s => str(s).replace(/\*\*|\[\[|\]\]/g, '').split(/(?<=[.!?…])\s+(?=[„"(]?\p{Lu})|(?<=[^\d\s][.!?…])\s+(?=[„"(]?\d)/u).filter(x => /[\p{L}\d]/u.test(x)).length;   // dátum „18. 12. 2026“ nie sú tri vety
  const noBullets = s => str(s).split('\n').map(l => l.replace(/^\s*[-–—•]\s+/, '')).join('\n');

  // issues(m) → [{ pole, vaha: 'chyba' | 'rada', text }] in the order of the form; check(m) → the texts only.
  function issues(m, o) {
    o = o || {};
    const B = Object.assign({}, brand, o.brand || {}), M = norm(m), out = [];
    const add = (pole, vaha, t) => out.push({ pole, vaha, text: t });
    const dash = (pole, s, kde) => {
      const t = pole === 'text' || pole === 'pod' ? noBullets(s) : str(s);
      if (DASH.test(t)) add(pole, 'chyba', kde + ' je pomlčka. Nahraď ju čiarkou, dvojbodkou, slovom „až“ alebo novou vetou.');
      else if (RANGE.test(t)) add(pole, 'rada', 'Rozsah napíš slovom: „1 až 3“, nie „1-3“.');
    };
    const holder = (pole, s, kde) => { const x = PLACEHOLDER.exec(str(s)); if (x) add(pole, 'chyba', kde + ' ostal zástupný text „[' + x[1] + ']“. Doplň ho.'); };

    // subject
    const np = words(M.pred);
    if (!M.pred) add('pred', 'chyba', 'Chýba predmet.');
    else {
      if (np > MAXW) add('pred', 'chyba', 'Predmet má ' + np + ' ' + pl(np, 'slovo', 'slová', 'slov') + '. Na mobile sa ukáže najviac 6, skráť ho.');
      dash('pred', M.pred, 'V predmete');
      const caps = /(^|[^\p{L}])(\p{Lu}{4,})(?!\p{L})/u.exec(M.pred);
      if (caps) add('pred', 'chyba', 'V predmete je slovo veľkými písmenami („' + caps[2] + '“). Napíš ho normálne.');
      if (CLICKBAIT.test(M.pred)) add('pred', 'chyba', 'Predmet znie ako clickbait. Sľúb len to, čo mail naozaj splní.');
      if (/posledná šanca/i.test(M.pred)) add('pred', 'chyba', '„Posledná šanca“ do predmetu nepatrí, pôsobí ako leták.');
      if (/!/.test(M.pred)) add('pred', 'rada', 'Výkričník v predmete pôsobí ako reklama. Daj ho preč.');
      if (MENO.test(M.pred)) add('pred', 'rada', 'Meno do predmetu nedávaj. Kto ho nemá, uvidí prázdne miesto.');
      holder('pred', M.pred, 'V predmete');
    }
    // preview text
    const nn = words(M.pre), same = a => str(a).toLocaleLowerCase('sk').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (!M.pre) add('pre', 'chyba', 'Chýba náhľad v schránke. Bez neho sa vedľa predmetu ukáže „Zobraziť v prehliadači“.');
    else {
      if (nn > MAXW) add('pre', 'chyba', 'Náhľad v schránke má ' + nn + ' ' + pl(nn, 'slovo', 'slová', 'slov') + ', najviac môže mať 6.');
      if (M.pred && (same(M.pre) === same(M.pred) || same(M.pred).includes(same(M.pre)) || same(M.pre).includes(same(M.pred))))
        add('pre', 'chyba', 'Náhľad opakuje predmet. Má ho doplniť, nie zopakovať.');
      dash('pre', M.pre, 'V náhľade');
      holder('pre', M.pre, 'V náhľade');
    }
    // greeting
    if (!M.osl) add('osl', 'chyba', 'Chýba oslovenie. Mail má začínať „Ahoj“ a menom.');
    else if (/^(vážen|dobrý deň|dobry den)/i.test(M.osl)) add('osl', 'rada', 'Oslovenie je na vy. V mailoch tykáme, napíš „Ahoj“.');
    // body
    const B1 = bloky(M.text);
    if (!B1.length) add('text', 'chyba', 'Chýba text mailu.');
    else {
      const first = B1[0];
      if (/^(ahoj|čau|čaute|dobrý deň|zdravím|vážen)/i.test(first.plain)) add('text', 'chyba', 'Oslovenie máš aj v texte. Zmaž ho z prvého riadku, pridá sa samo.');
      else if (first.k === 'p' && /^[„"(]?\p{Lu}/u.test(first.plain))
        add('text', 'rada', 'Veta pod oslovením pokračuje malým písmenom: „' + short(lower1(first.plain), 5) + '“. Veľké písmeno nechaj len pri mene.');
      B1.forEach(b => { const n = sentences(b.t); if (b.k !== 'h' && n > 3) add('text', 'chyba', 'Odsek „' + short(b.plain, 4) + '“ má ' + n + ' ' + pl(n, 'vetu', 'vety', 'viet') + '. Rozdeľ ho, odsek má mať najviac 3.'); });
      const all = B1.map(b => b.plain).join(' '), nw = words(all);
      if (nw > MAXSLOV) add('text', 'rada', 'Mail má ' + nw + ' slov, čítal by sa dlhšie ako 3 minúty. Škrtaj.');
      if (!/\*\*.+?\*\*/.test([M.text, M.pod, M.ps].join('\n'))) add('text', 'rada', 'Nič nie je tučné. Vety, ktoré prečítané za sebou zhrnú mail, daj medzi dve hviezdičky: **takto**.');
      if (MENO.test(M.text)) add('text', 'rada', 'Meno nechaj len v oslovení. Kto ho nemá, uvidí v texte prázdne miesto.');
      dash('text', M.text, 'V texte');
      holder('text', M.text, 'V texte');
    }
    // links in text, under the button and in the P.S.: one goal
    const raw = [M.text, M.pod, M.ps].join('\n').match(URLRE) || [], norm1 = u => str(u).replace(/^https?:\/\//i, '').replace(/[#?].*$/, '').replace(/\/+$/, '').toLowerCase();
    if (raw.length) {
      const other = raw.filter(u => !M.cta.url || norm1(u) !== norm1(M.cta.url));
      if (other.length) add('text', 'chyba', 'V texte je odkaz, ktorý vedie inam ako tlačidlo. Jeden mail má jeden cieľ.');
      else add('text', 'rada', 'V texte je holá adresa. Daj slová do [[dvojitých hranatých zátvoriek]], povedú tam, kam tlačidlo.');
    }
    // button
    const btns = M.ctas.length ? M.ctas : [M.cta], odkaz = jenOdkaz(M);
    if (btns.length > 1) {
      const n = btns.length, urls = new Set(btns.map(b => norm1(b.url)));
      if (urls.size > 1) add('cta', 'chyba', 'Mail má ' + n + ' ' + pl(n, 'tlačidlo', 'tlačidlá', 'tlačidiel') + ' a vedú na rôzne miesta. Jeden mail má jeden cieľ.');
      else add('cta', 'rada', 'Mail má ' + n + ' ' + pl(n, 'tlačidlo', 'tlačidlá', 'tlačidiel') + '. Stačí jedno, druhé má zmysel len v dlhom maili.');
    }
    btns.forEach((b, i) => {
      const kto = btns.length > 1 ? (i + 1) + '. tlačidlo' : 'Tlačidlo';
      if (!b.t) { if (!odkaz) add('cta', 'chyba', kto + ' nemá text.'); }
      else {
        const n = [...b.t].length;
        if (n > MAXC) add('cta', 'chyba', 'Text tlačidla má ' + n + ' znakov. Na menšom mobile sa nezmestí do riadku. Skráť ho na ' + MAXC + ' znakov.');
        if (SLABE.test(b.t)) add('cta', 'chyba', 'Tlačidlo má sľúbiť výsledok („Chcem svoj Renta plán“), nie akciu („' + b.t + '“).');
        dash('cta', b.t, 'V tlačidle');
      }
      if (!b.url || b.url === '#') add('cta', 'chyba', (odkaz ? 'Odkaz v texte' : kto) + ' nikam nevedie. Vyber, kam má viesť.');
      else if (!isUrl(b.url)) add('cta', 'chyba', (odkaz ? 'Odkaz' : 'Odkaz tlačidla') + (zla(b.url) ? ' nevyzerá ako adresa. Napíš ju celú, napríklad jsmentor.sk/kalendar.' : ' musí začínať „https://“.'));
    });
    // under the button
    if (M.pod) { dash('pod', M.pod, 'Pod tlačidlom'); holder('pod', M.pod, 'Pod tlačidlom'); }
    // P.S.
    if (!M.ps) add('ps', 'chyba', 'Chýba P.S. Po predmete je to najčítanejšia časť mailu.');
    else {
      if (DAKUJEM.test(M.ps)) add('ps', 'chyba', 'P.S. nie je na poďakovanie. Daj doň hlavnú myšlienku, dôvod konať a odkaz.');
      else if (!/\[\[.+?\]\]/.test(M.ps)) add('ps', 'rada', 'P.S. nemá odkaz. Slová v [[dvojitých hranatých zátvorkách]] povedú tam, kam tlačidlo.');
      dash('ps', M.ps, 'V P.S.');
      holder('ps', M.ps, 'V P.S.');
    }
    // the whole mail
    const allText = [M.text, M.pod, M.ps, btns.map(b => b.t).join(' ')].join('\n');
    if (VY.test(allText)) add('text', 'rada', 'V texte vykáš („' + VY.exec(allText)[2] + '“). Píš jednému človeku, na ty.');
    const vata = [...new Set([...allText.matchAll(VATA)].map(x => x[2].toLocaleLowerCase('sk')))];
    if (vata.length) add('text', 'rada', 'Škrtni výplň: ' + vata.map(x => '„' + x + '“').join(', ') + '.');
    const sup = SUPER.exec([M.pred, M.pre, allText].join('\n'));
    if (sup) add('text', 'rada', 'Superlatív bez dôkazu („' + sup[2] + '“) pôsobí ako reklama. Daj radšej číslo alebo príklad.');
    if ((allText.match(EMOJI) || []).length > 1) add('text', 'rada', 'V maili je viac emoji. Stačí jedno, pri tlačidle.');
    // banner
    if (M.obr) {
      if (!M.obrUrl) add('obr', 'chyba', 'Obrázok nemá adresu.');
      else if (/^(data|blob):/i.test(M.obrUrl)) add('obr', 'chyba', 'Obrázok je zatiaľ len v tomto počítači. Pred odoslaním ho treba nahrať na web.');
      else if (!isUrl(M.obrUrl)) add('obr', 'chyba', 'Adresa obrázka musí začínať „https://“, inak ho Ecomail nezobrazí.');
      if (!M.obrAlt) add('obr', 'chyba', 'Obrázok nemá popis. Napíš, čo je na ňom, ukáže sa namiesto neho.');
    }
    // footer
    if (!B.kontakt) add('paticka', 'chyba', 'V pätke chýba kontaktný e-mail. Zo zákona tam musí byť.');
    const order = ['pred', 'pre', 'osl', 'text', 'cta', 'pod', 'ps', 'obr', 'paticka'];
    return out.map((x, i) => [x, i]).sort((a, b) => (order.indexOf(a[0].pole) - order.indexOf(b[0].pole))
      || ((a[0].vaha === 'rada') - (b[0].vaha === 'rada')) || a[1] - b[1]).map(a => a[0]);
  }
  const check = (m, o) => issues(m, o).map(x => x.text);

  // kedy(den, predDen) → label on the rail between cards: 'hneď po prihlásení', 'o 1 deň', 'o 2 dni', 'o 5 dní', 'v ten istý deň', 'o 2 dni skôr'
  function kedy(den, pred) {
    den = Math.max(0, parseInt(den, 10) || 0);
    if (pred == null) return den ? 'o ' + den + ' ' + pl(den, 'deň', 'dni', 'dní') + ' po prihlásení' : 'hneď po prihlásení';
    const n = den - (parseInt(pred, 10) || 0), a = Math.abs(n);
    return !n ? 'v ten istý deň' : 'o ' + a + ' ' + pl(a, 'deň', 'dni', 'dní') + (n < 0 ? ' skôr' : '');   // deň menší ako nad ním: „o 2 dni skôr“
  }

  // ceruzka(m, n, predDen) → the same e-mail as an entry of kit.js MAILS, for the pencil look (mailDraw). One model, two looks.
  function ceruzka(m, n, pred) {
    const M = norm(m), flat = s => str(s).replace(/\*\*|\[\[|\]\]/g, '');
    return { n, when: kedy(M.den, pred), t: (m && m.nazov) || M.pred,
      full: { pred: M.pred, pre: M.pre, osl: (M.osl || 'Ahoj') + ' {meno},', R: bloky(M.text).map(b => (b.k === 'li' ? '• ' : '') + b.plain), cta: M.cta.t, ps: flat(M.ps) } };
  }

  // ---------- the e-mail as a card on the board, in real look (see board-look.md) ----------
  const KCSS = `
.wmk-b { margin:0; padding:0; background:transparent; }
.wmk { box-sizing:border-box; width:var(--w,640px); background:#fffdf9; border:1px solid rgba(63,46,36,.16); border-radius:18px; overflow:hidden;
  font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Arial,sans-serif; color:#2c241e; -webkit-font-smoothing:antialiased; }
.wmk-h { display:flex; gap:14px; align-items:flex-start; padding:18px 22px 16px; border-bottom:1px solid rgba(63,46,36,.12); }
.wmk-av { flex:none; width:46px; height:46px; border-radius:50%; background:#3f2e24; color:#f6ecdf; font-weight:600; font-size:16px; line-height:46px; text-align:center; letter-spacing:.3px; overflow:hidden; }
.wmk-av img { display:block; width:46px; height:46px; object-fit:cover; }
.wmk-m { flex:1; min-width:0; }
.wmk-r { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.wmk-od { font-weight:600; font-size:16px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.wmk-tg { display:flex; gap:6px; flex:none; }
.wmk-tg span { font-weight:600; font-size:12.5px; line-height:1; color:#5a4a3d; background:#f1e9dc; border-radius:8px; padding:6px 9px 5px; white-space:nowrap; }
.wmk-tg .uk { background:#e8c271; color:#3f2e24; }
.wmk-pred { margin-top:5px; font-weight:700; font-size:21px; line-height:1.25; }
.wmk-pre { margin-top:3px; font-size:16px; line-height:1.35; color:#8a7968; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.wmk-nic { color:#b0a08c; font-style:italic; font-weight:500; }
.wmk-mail { background:${C.bg}; }
`;
  // karta(m, {cislo, ukazka, w, foto, brand, meno, pata}) → standalone HTML of the board card: inbox header + the real e-mail.
  // pata:false leaves out the legal footer (only on the board, for a shorter column; html() always keeps it).
  function karta(m, o) {
    o = o || {};
    const p = parts(m, Object.assign({}, o, { nahlad: true, soft: true })), M = p.M, B = p.B;
    const ini = str(B.od).split(/\s+/).filter(Boolean).map(x => x[0]).join('').slice(0, 2).toUpperCase();
    const kedy = M.den ? 'deň ' + M.den : 'hneď po prihlásení';
    const tags = ((o.ukazka == null ? m && m.ukazka : o.ukazka) ? '<span class="uk">Ukážka</span>' : '')
      + '<span>' + (o.cislo ? 'E-mail ' + esc(o.cislo) + ' · ' : '') + esc(kedy) + '</span>';
    const av = o.foto ? '<img src="' + esc(o.foto) + '" alt="">' : esc(ini);
    return '<!DOCTYPE html>\n<html><head><meta charset="UTF-8"><title>' + p.title + '</title><style>\n' + CSS + '\n' + KCSS + '</style></head>\n'
      + '<body class="wmk-b"><div class="wmk" style="--w:' + (o.w || 640) + 'px">\n'
      + '<div class="wmk-h"><div class="wmk-av">' + av + '</div><div class="wmk-m">'
      + '<div class="wmk-r"><div class="wmk-od">' + esc(B.od) + '</div><div class="wmk-tg">' + tags + '</div></div>'
      + '<div class="wmk-pred">' + (M.pred ? p.mn(esc(M.pred)) : '<span class="wmk-nic">' + esc(M.nazov || 'Bez predmetu') + '</span>') + '</div>'   // bez predmetu: téma e-mailu ako v zozname vľavo
      + '<div class="wmk-pre">' + (M.pre ? p.mn(esc(M.pre)) : '<span class="wmk-nic">Bez náhľadu</span>') + '</div>'
      + '</div></div>\n'
      + '<div class="wmk-mail" style="' + BODY_STYLE + '">\n' + p.body + '</div>\n</div></body></html>';
  }

  // obrazok(m, o) → Promise<{ url, w, h, mime }>: the card as a PNG/WebP data URL for an Excalidraw image element.
  // Browser only. Renders karta() in a hidden iframe, inlines the pictures (same origin on jsmentor.sk), then draws
  // the DOM through SVG <foreignObject> onto a canvas. o.scale (default 2), o.mime ('image/png' | 'image/webp'), o.q.
  async function obrazok(m, o) {
    o = Object.assign({ scale: 2, mime: 'image/png', q: 0.92, w: 640 }, o || {});
    const d = document, fr = d.createElement('iframe');
    fr.setAttribute('aria-hidden', 'true');
    fr.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + (o.w + 40) + 'px;height:400px;border:0;opacity:0;pointer-events:none;';
    fr.srcdoc = karta(m, o);
    const loaded = new Promise(r => { fr.onload = r; });
    d.body.appendChild(fr);
    try {
      await loaded;
      const doc = fr.contentDocument;
      await Promise.all([...doc.images].map(async im => {
        const src = im.getAttribute('src') || '';
        if (/^data:/i.test(src)) return;
        try {   // čítať sa dá len obrázok z vlastného webu; inde by prehliadač zapísal chybu do konzoly, karta ukáže pokojný rámček s popisom
          let u = null; try { const q = new URL(src, location.href); if (q.origin === location.origin) u = q.href; else if (/^(www\.)?jsmentor\.sk$/i.test(q.hostname) && /(^|\.)jsmentor\.sk$/i.test(location.hostname)) u = location.origin + q.pathname + q.search; } catch (e) {}
          if (!u) throw new Error('cudzí obrázok');
          const r = await fetch(u, { credentials: 'omit' }); if (!r.ok) throw new Error(r.status); const blob = await r.blob();
          im.src = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
          await im.decode();
        } catch (e) {   // a picture we may not read: keep its box, show its description
          const ph = doc.createElement('div'), w = im.getAttribute('width') || 200, h = im.getAttribute('height') || 60;
          ph.style.cssText = 'width:' + w + 'px;max-width:100%;height:' + h + 'px;background:#e6e1d8;color:#6e6a5e;font:12px Arial,sans-serif;display:flex;align-items:center;justify-content:center;margin:0 auto;';
          ph.textContent = im.getAttribute('alt') || 'obrázok';
          im.replaceWith(ph);
        }
      }));
      if (doc.fonts && doc.fonts.ready) await doc.fonts.ready;
      const card = doc.querySelector('.wmk'), r = card.getBoundingClientRect(), W = Math.ceil(r.width), H = Math.ceil(r.height);
      const root2 = doc.documentElement.cloneNode(true), tw = doc.createTreeWalker(root2, NodeFilter.SHOW_COMMENT), dead = [];
      while (tw.nextNode()) dead.push(tw.currentNode);
      dead.forEach(n => n.remove());   // MSO conditional comments are not needed in a picture
      const xml = new XMLSerializer().serializeToString(root2);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><foreignObject x="0" y="0" width="100%" height="100%">' + xml + '</foreignObject></svg>';
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const cv = d.createElement('canvas'); cv.width = Math.round(W * o.scale); cv.height = Math.round(H * o.scale);
      const g = cv.getContext('2d'); g.scale(o.scale, o.scale); g.drawImage(img, 0, 0, W, H);
      return { url: cv.toDataURL(o.mime, o.q), w: W, h: H, mime: o.mime };
    } finally { fr.remove(); }
  }

  // ---------- examples: clearly marked as Ukážka. Built from the 9-mail plan titles, his thank-you video and live page strings. ----------
  const examples = [
    { nazov: 'Uvítací', ukazka: true, plan: '1 · Doručenie videa a prvá hodnota',
      pred: 'Tvoj kurz o rente je tu', pre: 'Pozri si ho ešte dnes', osl: 'Ahoj',
      text: 'tu je tvoj kurz o rente. Deväť kapitol a bonus, spolu dve hodiny.\n'
        + 'Budem k tebe úprimný. Väčšina ľudí nikdy nezačne.\n'
        + '# Stačí začať prvou kapitolou.\n'
        + 'Má 10 minút a poviem ti v nej, pre koho kurz je. **Pozri si ju ešte dnes, kým máš chuť začať.**',
      cta: { t: 'Pozrieť 1. kapitolu', url: KURZ, krok: 'kurz' },
      pod: 'Pozrieš si ho po častiach. Najdlhšia kapitola má 19 minút.',
      ps: 'Zajtra ti napíšem, prečo väčšina ľudí rentu mať nebude. Ak nechceš čakať, je to [[3. kapitola v kurze]].',
      den: 0, obr: false, obrUrl: '', obrAlt: '', obrKde: 'hore' },
    { nazov: 'Hodnota', ukazka: true, plan: '2 · Pochopenie problému a princípu riešenia',
      pred: 'Koľko potrebuješ na rentu 2 000 €?', pre: 'Spočítaš si to za minútu', osl: 'Ahoj',
      text: 'veľa ľudí chce rentu, ale nevie, koľko na ňu potrebuje.\n'
        + 'Renta je pravidelný príjem z tvojho majetku. Nie z práce, nie z tvojho času, ale z kapitálu, ktorý si si vybudoval, vybudovala.\n'
        + '# Na rentu 2 000 € mesačne treba majetok okolo 600 000 €.\n'
        + 'Je to modelový príklad podľa pravidla 4 %: mesačná renta krát 12 krát 25.\n'
        + '**Keď poznáš svoje číslo, vieš, koľko odkladať každý mesiac.** Kalkulačku nájdeš v kurze hneď pod kapitolami.',
      cta: { t: 'Zistiť svoje číslo', url: KURZ + '#renta-cislo', krok: 'cislo' },
      pod: '',
      ps: 'Kým nepoznáš svoje číslo, renta je len prianie. [[Zisti ho tu]]',
      den: 1, obr: false, obrUrl: '', obrAlt: '', obrKde: 'hore' },
    { nazov: 'Pozvánka na Renta plán', ukazka: true, plan: '3 · Renta plán ako ďalší krok',
      pred: 'Chceš na tejto ceste parťáka?', pre: 'Renta plán do 7 dní', osl: 'Ahoj',
      text: 'kurz ti povie, ako renta funguje. Nepovie ti, čo presne máš urobiť ty.\n'
        + 'Každý je v inej situácii. Iný príjem, iný majetok, iný cieľ.\n'
        + '# Preto ti spravím Renta plán na tvoje čísla.\n'
        + '• Krátky hovor, max 30 minút online.\n'
        + '• Do 7 dní máš odo mňa stratégiu.\n'
        + '• Ak si sadneme, ostávam pri tebe.\n'
        + '**Svoj Renta plán máš do 7 dní, úplne zadarmo.**',
      cta: { t: 'Chcem svoj Renta plán', url: KURZ + '#formular', krok: 'plan' },
      pod: 'Hovor aj stratégia sú zadarmo. Platíš až vtedy, keď začneš investovať.',
      ps: 'Formulár zaberie minútu. Potom sa ti ozvem a dohodneme hovor. [[Chcem svoj Renta plán]]',
      den: 3, obr: false, obrUrl: '', obrAlt: '', obrKde: 'hore' },
  ];

  root.WMAIL = { v: V, fields, blank, norm, html, text, check, issues, kedy, words, bold, bloky, examples, brand, ciele: CIELE, karta, obrazok, ceruzka, MAXW, MAXC };
})(typeof window !== 'undefined' ? window : globalThis);
