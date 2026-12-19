# window.xCesta · API of the Cesta zákazníka core (`cesta.js`, v 1)

`cesta.js` turns a board in Štúdio obsahu (`/prispevky-7k2m`, Tabule) into a customer journey:
Odkiaľ prídu → Lead stránka → Ďakovná → E-maily → Kurz → Renta plán. Each page part and each e-mail is one
Excalidraw image element. Its file is an SVG with `<foreignObject>` that holds the real HTML of the part and its CSS,
frozen for a 1200 px wide window. Fonts and images are inlined as data URLs. The "Ceruzkou" look is the same element
type; its file is drawn by `cesta-pen.js` (`window.CPEN`, written by another agent).

This file is for whoever builds on the core, for example `cesta-ui.js` (the editor panels, see `build/UI.md`).

## 1. Loading

| What | Where |
|---|---|
| Core | `/assets/prispevky-7k2m/cesta/cesta.js?v=3`, loaded on demand by Štúdio's `xCestaLoad()`. The `?v=` is Štúdio's `XCESTA_V` (`'3'` since round 2) and every sibling file below gets the same one. |
| Part libraries | `parts-lead-kurz.js`, `parts-dakujem.js` (`window.WPARTS`), `mail.js` (`window.WMAIL`) |
| Pencil look | `cesta-pen.js` (`window.CPEN`). Optional. Without it the core draws a plain sketch fallback. |
| Photo catalog | `katalog.json` (`{v, fotky[22], videa[21], recenzie[24]}`) |
| Editor UI | `cesta-ui.js`. Optional. Loaded once after the first `mount`; a 404 is fine. |
| Images | `obrazky/dk-video.webp` (Ďakovná video poster) |

The core loads the sibling files itself with the same `?v=`. `xCesta.ready` is a promise that resolves when the
libraries and the catalog are in. Every API call below awaits it where needed.

Štúdio loads the core only when:
- the "Cesta zákazníka" tile is clicked;
- a board with cesta elements is opened;
- a thumbnail of such a board is drawn on the dashboard;
- a `x-ce…` action button is clicked.

Ordinary boards never request anything from `/cesta/`. This is checked in `test/results-baseline.json`.

Scale: `K = 0.5`, so 1200 px of a web page = 600 board units (`COLW`). An e-mail card is 640 px = 320 units (`MAILW`).

## 2. What is stored on the board

**Step** = a Štúdio section (`customData.k === 'sek'`). The card element carries:

```js
customData.cesta = {
  typ:  'web' | 'mail' | 'zdroj' | 'plan' | 'iny',
  stav: 'napad' | 'pisem' | 'claude' | 'web' | '',   // pečiatka: Nápad (dashed) · Píšem · U Clauda (gold) · Na webe (green)
  page: { adresa, viditelnost: 'skryta' | 'verejna', titulok, popis, obrazok }   // web
      | { nastroj: 'Ecomail', stitok: 'renta-kurz' }                              // e-maily
}
```

**Part** = one image element:

```js
customData = { k: 'cesta', part: {
  id, sid,                 // own id, step (section) id
  key,                     // WPARTS key, e.g. 'lead-hero', 'dk-form', 'kurz-plan'
  o: { layout, dark, bg }, // layout id from the part's layouts, dark background, optional bg tone
  p,                       // ONLY the fields that differ from the part's defaults
  form,                    // null | { akcia:'ecomail', stitok:'renta-kurz', dalej:<sid> } | { akcia:'formspree', formspree:'xykqednp', komu:'Ivanovi na e-mail' }
  note, look: 'web' | 'pen', w: 1200, hc   // hc = measured content height in px
} }
```

**E-mail** = one image element:
`customData = { k:'cesta', mail:{ id, sid, m, look, note, hc } }`.
`m` is a WMAIL model: `pred, pre, osl, text, cta{t,url}, pod, ps, den, obr, obrUrl, obrAlt, obrKde`, plus:
- examples: `nazov, ukazka, plan`;
- Námet cards: `namet:true, otazka, krok, den:null`.

The card of an e-mail without `den` says "deň doplníš" in its tag, like the pill above it (`WMAIL.karta` alone would say "hneď po prihlásení").

**Derived elements** have `customData.k === 'cesta-d'` and are locked. The watcher recreates them from the scene, so
never edit them. Their `role` is one of:
- `stamp`: the state pill on the card's top right;
- `pill`: the delay between e-mails ("hneď po prihlásení", "o 1 deň", "deň doplníš");
- `bar`: the address bar of a page;
- `empty`: the placeholder of an empty page.

**Files** have ids `cp-<hash of the render description>`. Štúdio never saves them (`xSlim`). When a board opens, they
are drawn again by `window.xPartFill(els, F)`, which the patched `xIkFill` calls. The saved board record of the
default journey is about 76 KB.

**Uploaded photos** ("Nahrať z počítača" in `cesta-ui.js`): a field holds `'ceu:<x>'`; the photo itself is the file
`ceu-<x>` of a small image in the "Tvoje fotky" strip next to the page column (`customData.k === 'cesta-up'`, also its
label). These files are saved with the board. Renders resolve `ceu:` values through `upload()` and the board files;
`xPartFill` registers them before it draws.

## 3. Modes and camera

| Call | Meaning |
|---|---|
| `mode()` | `'mapa' \| 'web' \| 'mail'` |
| `setMode(m, { camera:false, instant:true, focus:id })` | Switch mode. It is remembered per board in `localStorage['pp-xcmode:<board>']`. `focus` scrolls to that item when it would be off screen. |
| `currentPage()`, `setCurrentPage(sid)` | The web page shown in Web mode. It is remembered per board in `localStorage['pp-xcpage:<board>']`, so a reload opens the same page. |
| `insets()`, `setInsets({l,r,t,b})` | Free screen area kept around the column in Web and E-maily. Default `{l:300, r:400, t:76, b:24}`, so the editor can put panels left and right. Phones (`#xb.mob`) use fixed phone insets. |

The user controls these in the Štúdio UI:
- the **Mapa · Web · E-maily** segment in the top bar; on a phone the same items are in the ⋮ menu;
- key **M** switches between Mapa and Web, key **W** opens Web; both are ignored in inputs, modals, client mode and with modifiers, and the segment's tooltips show them;
- **double click** on a part opens Web on that page and selects the part; on an e-mail it opens E-maily;
- in Web and E-maily the PDF button becomes **Poslať Claudovi** (`data-a="x-cesend"`);
- the ⋮ menu has "Časti ako na webe" and "Časti ceruzkou"; the current one shows a gold tick;
- resizing the window in Web or E-maily recentres the column and keeps the same spot at the top;
- in Web and E-maily the camera keeps the step header (badge, number, title, stamp) whole below the top bar; E-maily zooms to at most 100 %; on a phone the page stays clear of Štúdio's right tool strip; in Mapa the bottom margin leaves room for the hint pill;
- on a phone a **double tap** on a part or e-mail does what a double click does (a capturing `touchstart` on `#bw` stops Excalidraw from opening a text there);
- a click on the empty page placeholder ("+ Prvá časť") switches to that page in Web and emits `empty`; a double click there starts no text;
- a click on a thin part at a low zoom selects the part under the pointer (Excalidraw would pick the one below);
- after ⌘Z, ⌘⇧Z or the undo and redo buttons, the item that came back, changed or moved is selected (Excalidraw 0.17 would restore an old empty selection);
- when that item is a part of another web page, Web first switches to that page (`page` event), so the part is on screen;
- when Späť only brings back an older selection and no item changed (for example a part of another page after a page rename), the selection from just before Späť stays, so the panel keeps showing the current page.

## 4. Events

`on(name, cb)` returns an unsubscribe function. Handler errors are caught and logged.

| Event | Data | When |
|---|---|---|
| `mount` | `{ board, mode }` | A board with a journey is ready (after the `cesta-ui.js` load attempt) |
| `unmount` | none | The board was left |
| `mode` | `'mapa' \| 'web' \| 'mail'` | Mode changed |
| `sel` | `selection()` | Selection changed |
| `change` | none | The watcher processed a scene change, or an API update landed |
| `look` | `'web' \| 'pen'` | `setLook` finished |
| `page` | `sid` | Current web page changed (`setCurrentPage`, `addPage`) |
| `build` | `{ ms }` | Default journey built |
| `send` | `{ mode, sid }` | "Poslať Claudovi" was clicked. Return `true` to take over. Otherwise the fallback downloads "`<page>` (pre Clauda).png" and copies `exportText()` to the clipboard. |
| `empty` | `{ sid, typ }` | A click on the empty placeholder of a web page or e-mail column. The core has already switched to that page and mode. |
| `act` | `{ a, b, k }` | Any other `x-ce…` action. Give your own buttons `data-a="x-ce…"` and Štúdio routes the click here. |
| `taint` | none | An export or thumbnail was drawn with the pencil look, because the browser cannot read back a drawing of a web page (Safari, iPhone). Return `true` to show the note yourself (the editor puts it inside the Poslať Claudovi dialog); otherwise the core shows its toast. At most once in 20 s. |

## 5. Reading

| Call | Returns |
|---|---|
| `steps()` | `[{ sid, n, title, typ, stav, page, box:[x,y,w,h] }]` in route order |
| `page(sid)` | `{ sid, n, title, typ, stav, settings, parts:[part] }`. A part is `{ id, sid, key, name, o, p (all fields), changed (stored keys), form, note, look, hc, el }`. |
| `mails(sid?)` | `[{ id, sid, n, kedy, m, namet, ukazka, look, note, el }]`. `kedy` is the pill text. |
| `selection()` | `[{ kind:'part'\|'mail', id, sid, key, el }]` |
| `pageSettings(sid)` | the step's `cesta.page` |
| `catalog()` | `{ parts:{key:{key,n,d,src,layouts,dark,tones,fields,form}}, groups:{lead,kurz,dakujem}, pages:{lead,dakujem,kurz,plan,kratka,prazdna}, mail:{fields,examples,ciele,blank} }` |
| `fotky()`, `videa()`, `recenzie()` | entries from `katalog.json` |
| `look(kind?)` | `'web' \| 'pen' \| 'mix'`; `kind` `'part'` or `'mail'` looks only at parts or only at e-mails |
| `isCesta(els?)`, `isItem(el)`, `derived(el)` | tests |
| `busy()`, `cached()` | renders running plus queued; finished renders kept in memory |
| `T` | timings of the last build or open: `{ render, build, fill, open }` in ms |
| `v`, `K`, `COLW`, `MAILW` | version and scale |

The 33 part keys are:
- lead: `lead-hero, lead-cisla, lead-prekoho, lead-foto-veta, lead-graf, lead-program, lead-kniha, lead-referencie, lead-spravy, lead-otazky, lead-zaver, lead-pata`;
- kurz: `kurz-hero, kurz-kapitoly, kurz-okno, kurz-cislo, kurz-plan, kurz-skore, kurz-pata`;
- Ďakovná: `dk-uvod, dk-text, dk-text-btn, dk-foto, dk-foto-vpravo, dk-video, dk-karty, dk-spravy, dk-refs, dk-cisla, dk-tri-cisla, dk-ano-nie, dk-veta, dk-form`.

Parts with a form: `lead-hero, lead-zaver, dk-form, kurz-plan`. A new lead form sends to Ecomail with the tag
`renta-kurz` and continues to the next web page. Every other form goes to Formspree.

## 6. Writing

Every call draws first and then writes **one** history entry, so one ⌘Z undoes it. The watcher never writes history.

| Call | What it does |
|---|---|
| `addPart(sid, key, { after:id \| index:n, o, p, form, note, look, select:false })` | Adds a part and selects it. Resolves to the new id. |
| `updatePart(id, { key, p, o, form, note, look }, { live:true })` | Merges `p` into the fields and stores it as a diff. Merges `o`. A new `key` resets `p` and `o`. Only the last of overlapping calls for the same id lands. `live:true` writes no history; use it while typing, then call once without it. |
| `movePart(id, n)` | Moves the part n places up (negative) or down |
| `movePart(id, { toSid, toIndex })` | Moves the part to another web page |
| `dupPart(id)` | Copy right below the original, selected, new id |
| `removePart(id)` | Removes the part; the column closes up |
| `select(id)` | Selects the item. In Web and E-maily it scrolls the item into view. |
| `addMail(m, { sid, after, index, look })` | Same as `addPart` for e-mails |
| `updateMail(id, { m, note, look }, { live })` | Same as `updatePart` for e-mails |
| `moveMail(id, to)`, `dupMail(id)`, `removeMail(id)` | Same as the part calls |
| `setPageSettings(sid, { adresa, viditelnost, titulok, popis, obrazok, title })` | `title` renames the step |
| `setStav(sid \| [sid, …], 'napad'\|'pisem'\|'claude'\|'web'\|'')` | Sets the state stamp; a list sets several steps in one undo step |
| `renameStep(sid, text)` | Renames the step as its own undo step. The new title text gets a fresh `versionNonce`: Excalidraw 0.17 keys its undo history by id and `versionNonce`, and a text made by `convertToExcalidrawElements` has nonce 0 like the old title, so Späť would bring back the old name. |
| `addPage(tpl, { title, page, x, y })` | New step to the right with state Nápad. `tpl` is `lead \| dakujem \| kurz \| plan \| kratka \| prazdna`. Resolves to the sid. |
| `setLook('web' \| 'pen', kind?)` | Redraws every part and e-mail, or only parts (`'part'`) or only e-mails (`'mail'`). One undo step. |
| `build()` | Puts the default journey on the current empty board and clears the board's history, so the first ⌘Z cannot empty it. The tile calls it. |
| `prewarm()` | Draws the default journey in the background; the tile calls it before the board opens |
| `mount()`, `watch(force)`, `act(a, b, k)` | Plumbing that Štúdio calls |
| `refresh()` | Runs the watcher again from scratch, for example after the editor changed elements directly |

The board keeps itself in order after **every** change, whether it comes from the API or from the mouse:
- the parts of a page stay one gapless column inside the card;
- e-mails stay a column with day pills in the gaps;
- a part dropped on another web page moves there;
- a part dropped anywhere else goes back;
- a resized part snaps back to its size;
- ⌘D and copy and paste get new ids;
- cards grow and shrink to fit;
- on the first pass after a board opens, an item that sits outside its own page (moved there by an older Štúdio tab, which cannot draw the parts) goes back to its page instead of moving;
- `cp-*` files and render caches that nothing uses any more are dropped a few seconds after a change (not while a dialog is open or a text is being edited), so memory stays flat while typing.

## 7. Drawing helpers for an editor

| Call | Returns |
|---|---|
| `renderPart(key, p, o, { w: 1200 \| 390 })` | `{ dataURL, w, h }`, an SVG data URL. 390 is the phone width. |
| `partDoc(key, p, o)` | The full HTML document of the part, with `ceu:` photos resolved and `fixHl` applied, so it matches the board |
| `fixHl(p, key?)` | A copy of `p` where `hl` is found in `h` even when the spaces differ (typed text has plain spaces, the defaults have NBSP). With `key`, every text and area field of the part, list items included, also gets non-breaking spaces in digit groups and before `€`, `%` and `EUR` ("3 500 000 €", "5 %", "2 000 EUR" never break). The board render and `partDoc` pass the key. |
| `upload(id, dataURL)` | Registers an uploaded photo `ceu-<x>` so renders resolve `ceu:<x>` before its file is on the board |
| `uploadData(x)` | The data URL of an uploaded photo (`ceu:<x>`, `ceu-<x>` or `<x>`) |
| `renderMail(m, { look, n, kedy })` | `{ dataURL, w, h }` |

Renders read pictures only from the own site (a `jsmentor.sk` address is read from the current origin) and Vimeo
thumbnails. Any other address becomes a neutral box on the board, so no CORS error reaches the console; exports keep
the address as it was typed. The height of a part image is the bottom of its last section, rounded down, so the last
pixel row is never transparent and two dark parts join without a light line.

**Safari and iPhone:** these browsers taint a canvas that drew an SVG with `foreignObject`. The core probes this once
(`ready` waits for it). When it happens, every read-back (thumbnails, Obrázok pre klienta, both PDFs, the PNG for
Claude, the layout pictures) is drawn again with the pencil look, which is pure SVG, and the `taint` event or a toast
says so. No export fails silently.

The pencil swap works by replacing `window.ExcalidrawLib` with a wrapper (`wrapLib`); Štúdio always reads
`window.ExcalidrawLib.…` at call time. On a cold first open the probe can finish before Štúdio has loaded Excalidraw,
so the core wraps the library as soon as it appears: it checks again at every mount, build, prewarm, fill and export,
and polls every 50 ms for up to 5 minutes (`libWrap`, `libWait`). The wrapper is marked `__cestaOrig`, so it is never
applied twice.

## 8. Export for Claude

`exportData(scope)` returns the journey as JSON:

```js
{ format: 'jsmentor-cesta', v: 1, board, date, steps: [{
  n, sid, title, type, state, stateName, settings, notes,     // notes = free texts written on the card
  parts: [{ key, name, layout, background, o, fields, changed, form /* + dalejNazov */, note, look }],
  mails: [{ n, when, day, kind: 'ukážka' | 'námet' | 'e-mail', model, note, html /* WMAIL.html, null for Námet */ }]
}] }
```

`scope` is one of:
- `'all'`, the default;
- `'web'`, the current page;
- `'mail'`, the e-mail steps;
- a step sid.

`exportText(scope)` returns the same as a short Slovak plain-text summary.

`exportPng(scope)` resolves to a PNG Blob of the scope:
- at most 7000 px on the long side;
- with the Excalidraw scene embedded, so "Nahrať tabuľu" opens it again as a board;
- with a `tEXt` chunk `jsmentor-cesta` that holds `base64(UTF-8 JSON of exportData(scope))`.

To read the chunk back:

```js
const buf = fs.readFileSync(png), i = buf.indexOf('jsmentor-cesta\0');
const len = buf.readUInt32BE(i - 8), txt = buf.slice(i + 15, i + len).toString('latin1');   // chunk data = keyword \0 text
const data = JSON.parse(Buffer.from(txt, 'base64').toString('utf8'));
```

`pdfRest(rest, G)` is called by Štúdio's "PDF po stranách". On a journey board, a free element just right of a step
goes onto that step's page instead of a page of its own. This covers the Klient bubble with its arrow, and notes.
It also splits a web or e-mail step taller than 840 board units at part or e-mail boundaries into pieces of at most
700 units. Each piece gets a copy of the step card at its own height; the step header goes with the first piece. So a
long page fills several readable PDF pages instead of one tiny one. Ordinary boards are not touched.

Štúdio's "Nahrať tabuľu" also opens the editor's "pre Clauda" PNG: `xPngScena` reads its `zTXt 'jsmentor-scena'`
chunk (the board without `cp-*` files), and the pages and e-mails are drawn again on open.

`window.xPartFill(els, F)` draws the missing `cp-*` files for `els` into `F`. Štúdio calls it, including for
dashboard thumbnails.

## Kolo 4

Addresses have one rule now, so the panel, the checks and every export agree.

`adresa(v)` returns `{ k, v, abs, ok }`:
- `v` is what the field stores and shows;
- `abs` is what goes out (Claude, Ecomail);
- `ok: false` means the value does not look like an address.

| Typed | `k` | `v` | `abs` |
|---|---|---|---|
| empty | `prazdna` | `''` | `''` |
| `step:<sid>` | `krok` | as typed | as typed |
| `#kapitoly` | `kotva` | as typed | as typed |
| `https://…`, `http://…`, `mailto:…`, `tel:…` | `adresa` | as typed | as typed |
| `jsmentor.sk/…`, `www.jsmentor.sk/…` (any case) | `web` | `https://www.jsmentor.sk/…` | the same |
| `/renta` | `web` | `/renta` | `https://www.jsmentor.sk/renta` |
| `youtube.com/@js_mentor` (anything with a domain) | `adresa` | `https://youtube.com/@js_mentor` | the same |
| `kalendar Ivana`, a word without a dot, `subor.pdf` | `zla` | as typed, `ok: false` | as typed |

Where it is used:
- `partInfo` normalizes old stored values when they are read: the button targets of the part, list items included,
  and the form's `dalej`.
- `partDoc` and `exportData` carry the full address (`abs`).
- `mails()` and `exportData` give the CTA of an e-mail its full address. A CTA linked to a step still takes that
  step's current address.

The pencil look: `readable()` also accepts stylesheets from `https://unpkg.com/@excalidraw/excalidraw@0.17.6/dist/`.
That is the Excalidraw package Štúdio already loads the board from, so the Virgil face is embedded again. Before this,
pencil cards were drawn in Times, also in every Safari export. If a pencil face cannot be embedded, the console shows
`xCesta: písmo <family> sa do obrázka Ceruzkou nevložilo`.

## Kolo 5

`{meno}` follows the greeting rule everywhere in an e-mail now (`WMAIL.html`, `WMAIL.text`, `WMAIL.karta`, helper
`menoV()` in `mail.js`):
- In the file for Ecomail (no `nahlad`), `{meno}` outside the greeting becomes `*|NAME|*`. This covers the body (text,
  bold, links, list items, P.S.), the hidden preview line and the `<title>`. Ecomail puts the name there; a
  subscriber without a name gets an empty spot. The check "Meno nechaj len v oslovení. Kto ho nemá, uvidí v texte
  prázdne miesto." now says what really happens. Before, `{meno}` stayed in the file as typed.
- In previews (`nahlad: true`) and on the board card, `{meno}` and `*|NAME|*` show the sample name (`o.meno`, default
  `Matúš`). The subject and preview line of the card do the same.
- The greeting is unchanged: `*|IF:NAME|*Ahoj *|NAME|*,*|ELSE:|*Ahoj,*|END:IF|*`.
- The pencil look (`ceruzka()`) still shows `{meno}` as typed.
- A name with `$&` or `$1` is inserted as typed: the replacement is a function, not a string pattern.

## Kolo 6

No function, event or stored format changed. What changed is the HTML and CSS that the parts produce, plus one
thing in the dialogs:
- `WPARTS.doc('dk-tri-cisla', …)`: the big number `<b>` can now have `--cl` (the length of the whole value) as well
  as `--cw` (the length of its longest word). `--cl` is written only when the value has a space and more than 5
  characters, for example the range „10 000 - 20 000“. In „Pod sebou“ on a computer (from 861 px), such a value gets
  smaller so it fits on one line. It never goes below 32 px (the size of the unit), so a longer text wraps instead.
  The number, the unit and the sentence each have their own column (`grid-column` 1, 2 and 3), also in a row with no
  number or no unit. The sentence column is at least 10rem wide.
- A long sentence next to a heading (`wp-el1`) keeps at least `min(40%, 20em)` of the row, and the heading wraps.
  This applies in Program kurzu (`.c-now`, from 701 px) and in the chart caption of Pre koho and the chart
  (`.gr-h`, from 1001 px).
- `cesta-ui.js`: when any Cesta dialog opens (`modal()`), it hides the Štúdio message (`#toast`). The next message
  shows as usual.

Default parts draw exactly as before (CORE.md, Kolo 6). `XCESTA_V` is `'6'`.

## Kolo 7

No function, event or stored format changed.
- `cesta.js` draws the board picture of a part (`webSvg`) and of an e-mail card (`cardSvg`) with every SVG `<image href>`
  embedded as a data URL, not only `<img>`. Before, the gold phase icons of the chart in Pre koho and Graf
  (`ik-rast`, `ik-bankovky`) were missing on the board, in the board exports and in the Poslať Claudovi PNG, because
  an SVG drawn as a picture cannot load outside files. An icon that cannot be read is left out, as before.
- The chart caption and the sentence under the trailer (`wp-el1`) keep at least `min(40%, 8.5em)` of the row, not
  `min(40%, 20em)`. A heading that fits on one line stays on one line, and only a heading that would squeeze the
  caption into a column of letters wraps.
- Dlhodobý proces s fotkou: a tile number longer than 8 characters gets `wp-fit` (other numbers: longer than 11), and in
  the tiles it may get as small as 16 px. „3 500 000 €“ or „12 500 000 €“ stays whole in its tile at 320–1440 px.
- Tri veľké čísla: a number of 3 characters also gets `--cw`, and the size rule uses `150cqi` instead of `160cqi`,
  because Calvino digits are wide. „100“, „500“ or „300 - 500“ never break inside a number at any width.
- Poslať Claudovi, Celú cestu: the picture beside „Claude dostane“ shows the whole journey (`background-size:
  contain`, class `fit`); a page or the e-mails still fill the box from the top.

Default parts draw exactly as before. `XCESTA_V` is `'7'`.

Kolo 7b: jednopísmenové slová (a, v, s, z, k, o, u, i) nesmú ostať na konci riadku. V `cesta-ui.js` je pomocník `nb1(html)` (za `esc`): pevná medzera za takým slovom; používa sa na názvy a popisy častí v knižnici a na zoznamy v okne „Poslať Claudovi“ (čo Claude dostane, čo doplniť). Pevné texty okna majú `&nbsp;` priamo (`U&nbsp;Clauda`, `a&nbsp;e-maily`, `a&nbsp;pošle`). Skúška `test/t-fix7/visiace.mjs` (4 šírky, mapa, web, e-maily, všetky rozsahy okna): 0 nálezov. Verzia ostáva `'7'` (súbory cesty sa posielajú s `max-age=0`).
