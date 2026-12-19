/* Jednoduchá tabuľa: Mailing (pavúk) a Web (titulka + časti). Jeden súbor, bez závislostí.
   window.xEasy.mount(opts) / unmount(). opts: { id, name, data, save(model, thumb), rename(name), back(), toFree(), toast(text, undo) } */
(function () {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const $ = id => document.getElementById(id);
const dni = n => n === 1 ? '1 deň' : n < 5 ? n + ' dni' : n + ' dní';
const poDnoch = n => n === 1 ? 'po 1 dni' : 'po ' + n + ' dňoch';
const IC = {
  mail: '<svg viewBox="0 0 16 16"><rect x="1.5" y="3" width="13" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2 4.5l6 4.5 6-4.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  clock: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.6V8l2.3 1.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  q: '<svg viewBox="0 0 16 16"><path d="M5.6 6.1a2.5 2.5 0 114 2c-.9.6-1.5 1-1.5 2.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="12.6" r="1" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 16 16"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 16 16"><rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor"/></svg>',
  trash: '<svg viewBox="0 0 16 16"><path d="M3 4.5h10M6.2 4.5V3h3.6v1.5M4.4 4.5l.6 8.5h6l.6-8.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  undo: '<svg viewBox="0 0 16 16"><path d="M6 3.5L3 6.5l3 3M3.3 6.5h6a3.3 3.3 0 010 6.6H7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 16 16"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  down: '<svg viewBox="0 0 16 16"><path d="M8 3v10M4 9l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  dup: '<svg viewBox="0 0 16 16"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 10.5V4a1.5 1.5 0 011.5-1.5H10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  x: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  pen: '<svg viewBox="0 0 48 48"><path d="M10 38l3-11L31 9l8 8-18 18z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M27 13l8 8" stroke="currentColor" stroke-width="2.6"/></svg>'
};

/* ================= štýly ================= */
const CSS = `
.ez{position:fixed;inset:0;z-index:60;background:#f8f5ef;color:#3b2b20;font:500 14px/1.35 Matter,system-ui,sans-serif;overflow:hidden;-webkit-font-smoothing:antialiased;text-align:left}
.ez *,.ez *:before,.ez *:after{box-sizing:border-box;margin:0;padding:0}
.ez button,.ez input,.ez textarea{font:inherit;color:inherit;background:none;border:0;outline:0;-webkit-appearance:none;appearance:none;border-radius:0;box-shadow:none;letter-spacing:0;text-transform:none}
.ez [hidden]{display:none!important}
.ez button{cursor:pointer}.ez svg{display:block}.ez b,.ez i,.ez u,.ez em{font-style:normal;text-decoration:none}
.ez-sc{position:absolute;inset:0;overflow:auto;background-image:radial-gradient(#e6decf 1px,transparent 1px);background-size:24px 24px;background-attachment:local}
.ez-sc.ezpan{cursor:grabbing;user-select:none}
.ez-stage{position:relative;zoom:var(--z,1);min-width:calc(100%/var(--z,1));min-height:calc(100%/var(--z,1))}
.ez-bar{position:absolute;background:#fffdf8;border-radius:16px;box-shadow:0 1px 0 #e9e1d3,0 6px 20px rgba(59,43,32,.07);display:flex;align-items:center;z-index:5}
.ez-tl{left:18px;top:16px;height:50px;padding:0 10px 0 8px;gap:10px;font-weight:600;font-size:16px;max-width:calc(100% - 36px)}
.ez-tl>i{width:1px;height:26px;background:#e3dacb;flex:none}
.ez-ib{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:#6d5c4c;flex:none}.ez-ib svg{width:18px;height:18px}.ez-ib:hover{background:#f3ecdf}.ez-ib:disabled{opacity:.35;cursor:default;background:none}
.ez-name{width:190px;font-weight:600;font-size:16px;padding:7px 8px;border-radius:9px;text-overflow:ellipsis}.ez .ez-name:hover,.ez .ez-name:focus{background:#f3ecdf}
.ez-sw{display:flex;background:#efe7d8;border-radius:11px;padding:4px;font-size:14px;font-weight:600;flex:none}
.ez .ez-sw button{padding:7px 14px;border-radius:8px;color:#6d5c4c}.ez .ez-sw button.on{background:#2b211a;color:#fff}
.ez .ez-lnk{font-weight:600;font-size:14px;color:#8a6a1f;padding:8px 10px;border-radius:9px;white-space:nowrap}.ez .ez-lnk:hover{background:#f6edd6}
.ez-tr{right:18px;top:16px;height:50px;padding:0 7px 0 16px;gap:8px;color:#8a7a6a}
.ez .ez-btn{background:#2b211a;color:#fff;border-radius:11px;padding:10px 16px;font-weight:600;font-size:14px;white-space:nowrap}.ez .ez-btn:hover{background:#3f3026}
.ez .ez-btn.g{background:#c9a24d;color:#2b211a}.ez .ez-btn.o{background:transparent;color:#3b2b20;border:1.5px solid #e3dacb}.ez .ez-btn:disabled{opacity:.5}
.ez-zoom{right:18px;bottom:18px;height:42px;padding:0 4px;font-weight:600;font-size:13px;color:#6d5c4c}.ez-zoom span{min-width:46px;text-align:center}
.ez-hint{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);background:#2b211a;color:#f3e9dd;padding:11px 20px;border-radius:12px;font-weight:500;font-size:14.5px;white-space:nowrap;z-index:4;pointer-events:none;max-width:calc(100% - 200px);overflow:hidden;text-overflow:ellipsis}
.ez-hint k{background:#4a3a2e;border-radius:6px;padding:2px 8px;margin:0 3px;color:#f1d58c}
.ez-toast{position:absolute;left:50%;bottom:72px;transform:translateX(-50%);background:#2b211a;color:#f3e9dd;border-radius:12px;padding:10px 16px;font-weight:600;font-size:14px;z-index:10;display:flex;gap:14px;align-items:center;white-space:nowrap;box-shadow:0 10px 30px rgba(43,33,26,.25);max-width:calc(100% - 24px)}
.ez .ez-toast button{color:#f1d58c;font-weight:700;padding:2px 4px}
/* pavúk */
.ezl{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.ezn{position:absolute;width:214px;transform:translate(-50%,0);background:#fffdf8;border:1.6px solid #cfc3b0;border-radius:14px;padding:10px 12px 11px;box-shadow:0 2px 0 rgba(59,43,32,.05);cursor:pointer;transition:box-shadow .15s,border-color .15s}
.ezn:hover{border-color:#c9a24d;box-shadow:0 4px 14px rgba(59,43,32,.1)}
.ezn small{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:#8a7a6a;margin-bottom:3px}
.ezn small u{margin-left:auto;background:#f3e6c6;color:#6b5320;border-radius:6px;padding:1px 7px;white-space:nowrap}
.ezn p{font-weight:600;font-size:14px;line-height:1.25;overflow-wrap:anywhere}.ezn p.ph{color:#a89a88;font-weight:500}
.ezn em{display:block;font-size:11.5px;color:#8a7a6a;margin-top:4px;font-weight:500}
.ezn.start{background:#2b211a;border-color:#2b211a;color:#fff;text-align:center;border-radius:999px;padding:13px 16px}.ezn.start p{font-size:14.5px}.ezn.start p.ph{color:#cdbfae}
.ezn.q{background:#f3e6c6;border-color:#c9a24d;text-align:center;border-radius:999px;padding:10px 12px;width:184px}.ezn.q em{margin-top:1px;color:#8a6a1f}
.ezn.w{width:156px;text-align:center;border-style:dashed;background:#f8f5ef;padding:8px;box-shadow:none}.ezn.w p{font-weight:500;color:#6d5c4c;font-size:13.5px;display:flex;gap:6px;justify-content:center;align-items:center}.ezn.w svg{width:14px;height:14px}
.ezn.end{width:180px;text-align:center;background:#efe7d8;border-color:#d9cdb8}.ezn.end p{color:#6d5c4c}
.ezn.goal{width:196px;text-align:center;background:#c9a24d;border-color:#c9a24d}.ezn.goal p{display:flex;gap:6px;justify-content:center;align-items:center}.ezn.goal svg{width:14px;height:14px;flex:none}
.ezn.sel{outline:3px solid #c9a24d;outline-offset:3px}
.ez-ic{width:16px;height:16px;border-radius:4px;background:#2b211a;display:inline-grid;place-items:center;color:#fff;flex:none}.ez-ic svg{width:11px;height:11px}
.ez .ezp{position:absolute;width:26px;height:26px;border-radius:50%;background:#fffdf8;border:1.6px solid #c9a24d;color:#8a6a1f;display:grid;place-items:center;font-weight:700;font-size:17px;line-height:1;transform:translate(-50%,-50%);transition:transform .12s,background .12s;z-index:2}
.ez .ezp:hover,.ez .ezp.on{background:#c9a24d;color:#2b211a;transform:translate(-50%,-50%) scale(1.15)}
.ez .ezp.big{width:36px;height:36px;background:#c9a24d;color:#2b211a;font-size:22px}
.ez-lab{position:absolute;transform:translate(-50%,-50%);background:#f8f5ef;padding:1px 8px;font-size:12.5px;font-weight:700;border-radius:8px;pointer-events:none}.ez-lab.y{color:#8a6a1f}.ez-lab.zno{color:#8a7a6a}
/* okienka */
.ez-pop{position:fixed;background:#fffdf8;border-radius:16px;box-shadow:0 1px 0 #e9e1d3,0 18px 50px rgba(59,43,32,.2);padding:14px;z-index:20;max-height:calc(100% - 24px);overflow:auto;max-width:calc(100vw - 24px)}
.ez-pop h4{font-size:12px;color:#8a7a6a;font-weight:600;margin:2px 4px 8px}
.ez .ez-mi{display:flex;align-items:center;gap:11px;padding:7px 9px;border-radius:10px;font-weight:600;font-size:14px;width:100%;text-align:left}
.ez .ez-mi em{font-weight:500;color:#8a7a6a;font-size:12.5px;margin-left:auto;padding-left:14px;white-space:nowrap}
.ez .ez-mi:hover,.ez .ez-mi:focus-visible{background:#f3ecdf}
.ez-mi .d{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;background:#efe7d8;flex:none}.ez-mi .d svg{width:15px;height:15px}
.ez-mi .d.q{background:#f3e6c6;border:1.4px solid #c9a24d}.ez-mi .d.k{background:#2b211a;color:#fff}.ez-mi .d.g{background:#c9a24d}
.ez-card{width:372px;padding:18px}.ez-card.wide{width:480px}
.ez-f{margin-bottom:12px}.ez-f>label{display:block;font-size:12px;font-weight:600;color:#8a7a6a;margin-bottom:5px}
.ez .ez-inp{display:block;width:100%;border:1.5px solid #e3dacb;border-radius:10px;padding:9px 11px;font-weight:500;background:#fff;font-size:14px;line-height:1.35;resize:vertical}
.ez .ez-inp:focus{border-color:#c9a24d;box-shadow:0 0 0 3px #f3e6c6}.ez .ez-inp::placeholder{color:#b3a593}
.ez-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.ez .ez-chips button{border:1.5px solid #e3dacb;border-radius:999px;padding:6px 12px;font-weight:600;font-size:13px;background:#fff;white-space:nowrap}
.ez .ez-chips button:hover{border-color:#c9a24d}.ez .ez-chips button.on{background:#2b211a;color:#fff;border-color:#2b211a}
.ez .ez-chips .ez-num{width:64px;padding:6px 9px;border-radius:999px;text-align:center;display:inline-block}
.ez-ft{display:flex;align-items:center;gap:10px;margin-top:4px}.ez-ft .sp{margin-left:auto}
.ez .ez-del{display:flex;align-items:center;gap:6px;color:#a0552f;font-weight:600;font-size:13px;padding:8px 8px;border-radius:9px}.ez .ez-del:hover{background:#f7e9e0}.ez-del svg{width:15px;height:15px}
/* galérie */
.ez-ov{position:absolute;inset:0;background:rgba(43,33,26,.28);z-index:15;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);place-items:center;padding:12px}
.ez-modal{background:#fffdf8;border-radius:18px;box-shadow:0 24px 70px rgba(43,33,26,.3);width:min(1100px,100%);max-height:min(740px,100%);display:flex;flex-direction:column;padding:24px 26px 22px;position:relative;min-width:0}
.ez-modal h2{font:700 27px/1.15 Calvino,serif;white-space:nowrap}.ez-mh{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;padding-right:40px}.ez-mh span{color:#8a7a6a}
.ez .ez-mx{position:absolute;right:16px;top:16px}
.ez-mb{overflow:auto;margin:0 -8px -6px;padding:4px 8px 6px;flex:1;min-height:0}
.ez-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.ez .ez-t{display:block;width:100%;text-align:left;background:#fffdf8;border:1.6px solid #e3dacb;border-radius:14px;padding:8px 8px 10px;transition:border-color .12s,box-shadow .12s,transform .12s}
.ez .ez-t:hover,.ez .ez-t:focus-visible{border-color:#c9a24d;box-shadow:0 0 0 3px #f3e6c6;transform:translateY(-1px)}
.ez-t>b{display:block;font-size:13.5px;font-weight:600;margin:8px 3px 0}.ez-t>s{display:block;text-decoration:none;font-size:12px;color:#8a7a6a;margin:1px 3px 0;line-height:1.35}
.ez-tw{height:118px;border-radius:8px;overflow:hidden;background:#f6f0e4;position:relative}.ez-tw>svg{width:100%;height:100%}
.ez-lib{display:flex;gap:18px;flex:1;min-height:0;margin-top:14px}.ez-cats{width:204px;flex:none;overflow:auto}
.ez .ez-cat{padding:8px 11px;border-radius:9px;font-weight:600;font-size:13.5px;display:flex;width:100%;text-align:left}.ez-cat em{margin-left:auto;color:#8a7a6a;font-weight:500}
.ez .ez-cat:hover{background:#f3ecdf}.ez .ez-cat.on{background:#2b211a;color:#fff}.ez-cat.on em{color:#cdbfae}
.ez-tip{margin-top:14px;padding:10px 11px;border-radius:10px;background:#f3e6c6;font-size:12.5px;line-height:1.4}.ez-tip b{font-weight:700}
/* úvod */
.ez-start{width:min(880px,100% - 32px);margin:0 auto;padding:150px 0 110px;text-align:center}
.ez-start h2{font:700 34px/1.15 Calvino,serif}.ez-start>p{color:#8a7a6a;margin:8px 0 26px;font-size:15.5px}
.ez-s3{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.ez .ez-s3 .ez-t{padding:12px}.ez-s3 .ez-tw{height:150px}.ez-s3 .ez-t>b{font-size:17px;margin-top:12px}.ez-s3 .ez-t>s{font-size:13px;line-height:1.4}
.ez-s3 .pen{display:grid;place-items:center;color:#b9aa94}.ez-s3 .pen svg{width:48px;height:48px}
.ez-start>p.ez-or{margin:30px 0 12px;font-weight:600;font-size:13px}.ez-start .ez-chips{justify-content:center}
/* web */
.ez-web{padding:104px 24px 130px}.ez-page{width:620px;margin:0 auto;position:relative}
.ez-url{font-size:12px;font-weight:600;color:#8a7a6a;margin:0 0 12px 2px;display:flex;gap:6px}
.zw{position:relative}.zw.sel>.zs{outline:3px solid #c9a24d;outline-offset:3px}.zw.zfirst>.zs{border-radius:14px 14px 0 0}.zw.zlast>.zs{border-radius:0 0 14px 14px}.zw.zfirst.zlast>.zs{border-radius:14px}
.zs{background:#fffdf8;border:1.6px solid #e3dacb;padding:34px 36px;text-align:center;color:#3b2b20;cursor:default;--mu:#7a6a5a;--ln:#e3dacb;--cd:#f6f0e4;--fd:#fff}
.zs.dk{background:#2b211a;border-color:#2b211a;color:#f3e9dd;--mu:#cdbfae;--ln:#5a493b;--cd:#3a2d24;--fd:#3a2d24}
.zs>*+*,.zl>*+*{margin-top:14px}
.zh{font:700 27px/1.2 Calvino,serif}.zh2{font:700 21px/1.22 Calvino,serif}.zh3{font-weight:700;font-size:14.5px;line-height:1.3}
.zp{font-size:14.5px;line-height:1.5;color:var(--mu)}.zs2{font-size:12.5px;color:var(--mu);line-height:1.35}
.zl{text-align:left}.zbw{margin-top:18px!important}
.zb{display:inline-block;background:#c9a24d;color:#2b211a;border-radius:10px;padding:10px 18px;font-weight:700;font-size:14px}.zb.o{background:transparent;color:inherit;border:1.5px solid var(--ln)}
.zi{border-radius:12px;background:var(--cd);border:1.5px dashed var(--ln);display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;color:var(--mu);font-weight:600;font-size:13px;padding:12px;text-align:center}
.zplay{width:38px;height:38px;border-radius:50%;background:#c9a24d;position:relative;flex:none}.zplay:after{content:"";position:absolute;left:15px;top:11px;border:8px solid transparent;border-left:12px solid #2b211a;border-right:0}
.zfo{display:flex;flex-direction:column;gap:8px;margin-top:18px!important}.zfo.zrw{flex-direction:row;justify-content:center;align-items:stretch}.zfo.zrw .zf{width:150px}.zfo .zb{text-align:center;align-self:stretch;display:grid;place-items:center}
.zf{background:var(--fd);border:1px solid var(--ln);border-radius:9px;padding:9px 13px;text-align:left;color:var(--mu);font-size:13px}
.zg{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:12px;margin-top:20px!important;text-align:left}
.zc{background:var(--cd);border-radius:12px;padding:16px}.zc>*+*{margin-top:6px}.zs.dk .zc{border:1px solid var(--ln)}
.z2{display:grid;grid-template-columns:1fr 1fr;gap:26px;align-items:center;text-align:left}.z2.w{grid-template-columns:1.15fr .85fr}
.zst{text-align:center}.zn{font:700 30px/1.1 Calvino,serif;color:#c9a24d}.zn.xl{font-size:64px}
.zli{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.4;text-align:left}.zli>i{width:18px;height:18px;border-radius:50%;background:#c9a24d;flex:none;margin-top:1px;position:relative}.zli>i:after{content:"";position:absolute;left:5px;top:5px;width:7px;height:4px;border-left:2px solid #2b211a;border-bottom:2px solid #2b211a;transform:rotate(-45deg)}
.zli.zno>i{background:var(--ln)}.zli.zno>i:after{left:5px;top:8px;width:8px;height:0;border-left:0;transform:none}
.zdot{display:block;width:30px;height:30px;border-radius:9px;background:#c9a24d;margin-bottom:10px}
.znum{font:700 22px/1 Calvino,serif;color:#c9a24d;margin-bottom:8px}
.zq{font-size:14px;color:inherit}.zstp{text-align:center}.zstp>b{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#c9a24d;color:#2b211a;font-weight:700;margin:0 auto 10px}.zstp>*+*{margin-top:4px}
.zrow{display:flex;gap:14px;align-items:flex-start;text-align:left}.zrow>b{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#c9a24d;color:#2b211a;font-weight:700;flex:none}.zrow>div>*+*{margin-top:3px}
.zcol{display:flex;flex-direction:column;gap:14px;margin-top:20px!important}
.zfa{border-top:1px solid var(--ln);padding:13px 0 0;text-align:left}.zfa>*+*{margin-top:4px}
.zch{border-radius:12px;background:var(--cd);padding:16px 16px 12px;color:var(--mu);font-weight:600;font-size:13px;margin-top:18px!important}.zch svg{width:100%;height:120px;margin-bottom:8px}
.zcal{display:flex;flex-direction:column;gap:12px;margin-bottom:12px}.zcal u{display:block;height:6px;border-radius:3px;background:var(--ln);position:relative}.zcal u:after{content:"";position:absolute;left:55%;top:-5px;width:16px;height:16px;border-radius:50%;background:#c9a24d}.zcal u+u:after{left:30%}.zcal b{display:block;height:54px;border-radius:10px;background:#c9a24d;opacity:.9}
.zcalc{color:var(--mu);font-weight:600;font-size:13px}
.zcov{position:relative;margin:-34px -36px;min-height:300px;display:flex;align-items:center}.zcov>.zi{position:absolute;inset:0;border-radius:0;border:0;justify-content:flex-start;align-items:flex-end;padding:16px}.zcovt{position:relative;width:60%;padding:34px 0 34px 36px}
.ztb{width:100%;border-collapse:collapse;margin-top:18px!important;font-size:13.5px;text-align:left}.ztb td{border-top:1px solid var(--ln);padding:9px 10px}.ztb td+td{text-align:center}.ztb tr:first-child td{border:0;font-weight:700}.ztb .hi{background:rgba(201,162,77,.18)}
.ztl{display:flex;flex-direction:column;gap:0;margin-top:18px!important;text-align:left}.ztl>div{display:grid;grid-template-columns:92px 1fr;gap:14px;padding:10px 0;border-top:1px solid var(--ln)}.ztl>div>b{color:#c9a24d;font-weight:700}
.zsig{font:700 20px/1.2 Calvino,serif;margin-top:18px!important}
.zfoot{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;font-size:12.5px;color:var(--mu)}.zs.sm{padding:20px 36px}
.zstars{color:#c9a24d;font-size:22px;letter-spacing:3px}
.zhi{outline:2px solid #c9a24d}
.ztx{display:inline-block;min-width:1.5ch;outline:0;border-radius:4px;cursor:text;white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%}
.ztx:empty:before{content:attr(data-ph);opacity:.5}
.ztx[contenteditable]:hover{box-shadow:0 0 0 2px rgba(201,162,77,.35)}.ztx[contenteditable]:focus{box-shadow:0 0 0 2px #c9a24d}
.zplus{position:relative;height:40px}.zplus:before{content:"";position:absolute;left:0;right:0;top:19px;border-top:2px dashed transparent}.zplus:hover:before{border-color:#c9a24d}.zplus .ezp{left:50%;top:20px}
.zplus.end{height:64px}.zplus .ezp,.zplus.end .ezp{top:50%;zoom:calc(1/var(--z,1))}
.ez-tb{position:absolute;right:-12px;top:-46px;zoom:calc(1/var(--z,1));display:flex;gap:4px;background:#fffdf8;border-radius:11px;padding:5px;box-shadow:0 6px 20px rgba(59,43,32,.18);color:#3b2b20;font-weight:600;font-size:12.5px;z-index:3;white-space:nowrap}
.ez .ez-tb button{padding:5px 9px;border-radius:7px;display:flex;align-items:center}.ez .ez-tb button:hover{background:#efe7d8}.ez-tb svg{width:14px;height:14px}.ez .ez-tb .r{color:#a0552f}.ez .ez-tb button:disabled{opacity:.3}
.ez-empty{border:2px dashed #cfc3b0;border-radius:16px;padding:60px 30px;text-align:center}.ez-empty p{color:#8a7a6a;margin:6px 0 18px}.ez-empty h2{font:700 26px/1.2 Calvino,serif}
/* náhľad časti v galérii */
.zt{position:absolute;left:0;top:0;width:600px;transform-origin:0 0;pointer-events:none}.zt .zs{border:0;padding:30px 32px;border-radius:0!important}
.zt .ztx{color:transparent!important;background:#cfc3b0;border-radius:5px;line-height:1.15}.zt .dk .ztx{background:#6a594a}
.zt .zh .ztx,.zt .zh2 .ztx,.zt .zh3 .ztx{background:#3b2b20}.zt .dk .zh .ztx,.zt .dk .zh2 .ztx,.zt .dk .zh3 .ztx{background:#f3e9dd}
.zt .zb,.zt .zb .ztx,.zt .zn .ztx{background:#c9a24d}.zt .zi .ztx{background:transparent}
/* export */
.ez.ezx{position:relative;inset:auto;overflow:visible;width:max-content;height:auto;padding:36px;background:#f8f5ef}
.ezx-row{display:flex;gap:70px;align-items:flex-start}.ezx-t{font:700 26px/1.2 Calvino,serif;margin-bottom:18px}
.ezx .ez-stage{min-width:0;min-height:0}.ezx .ezp,.ezx .ez-tb,.ezx .zplus .ezp{display:none}.ezx .zplus{height:0}.ezx .zplus.end{display:none}
@media(max-width:760px){.ez-tl{left:8px;top:8px;max-width:calc(100% - 16px);overflow-x:auto}.ez-tl[data-m] .ez-name,.ez-tl[data-m]>i{display:none}.ez-tr{left:8px;right:auto;top:auto;bottom:8px}.ez-zoom{right:8px;bottom:8px}.ez-hint{display:none}
 .ez-s3{grid-template-columns:1fr}.ez-start{padding-top:90px}.ez-lib{flex-direction:column}.ez-cats{width:auto;display:flex;gap:6px;flex:none;overflow-x:auto}.ez .ez-cat{width:auto;white-space:nowrap;gap:8px}.ez-tip{display:none}
 .ez-tb{position:fixed;left:8px;right:8px;top:auto;bottom:62px;justify-content:center}.ez-modal{padding:18px 14px}.ez-modal h2{font-size:22px;white-space:normal}.ez-web{padding:76px 8px 120px}.ez-pop{left:8px!important;right:8px;top:auto!important;bottom:8px;width:auto!important}}
`;

/* ================= mailing: dáta ================= */
const QS = { 'q-otv': 'Otvoril?', 'q-klik': 'Klikol?', 'q-form': 'Vyplnil formulár?', 'q-hovor': 'Objednal si hovor?', 'q-kup': 'Kúpil?' };
const STARTS = ['Prihlásil sa na kurz', 'Vyplnil formulár', 'Prihlásil sa na odber', 'Objednal si hovor', 'Kúpil', 'Pridal som ho ručne'];
const GOALS = ['Renta plán', 'Hovor', 'Kúpa', 'Komunita'];
const ENDS = ['Koniec, už nepísať', 'Presunúť do newslettera', 'Skúsiť znova o mesiac'];
const CTAS = ['Kurz', 'Renta plán', 'Web'];
const kidsOf = n => n.t === 'q' ? [['yes', n.yes], ['no', n.no]] : (n.t === 'goal' || n.t === 'end') ? [] : [['next', n.next]];
function layoutTree(mail, hOf, COL, gl, gq) {
  const N = mail.n, W = {}, pos = {}, open = [], edges = [], seen = new Set(); let maxY = 0;
  const meas = id => { const n = N[id]; if (!n || seen.has(id)) return COL; seen.add(id); const ks = kidsOf(n); let w = 0; for (const k of ks) w += k[1] && N[k[1]] && !seen.has(k[1]) ? meas(k[1]) : COL; return (W[id] = Math.max(COL, w)); };
  const place = (id, x0, y) => { const n = N[id], h = hOf(id, n), ks = kidsOf(n), cy = y + h + (n.t === 'q' ? gq : gl); let cx; pos[id] = { x: 0, y, h };
    if (!ks.length) cx = x0 + W[id] / 2; else { let x = x0; const xs = []; for (const [s, c] of ks) { const ok = c && N[c] && W[c] != null && !pos[c], cw = ok ? W[c] : COL; let ccx; if (ok) { ccx = place(c, x, cy); edges.push({ p: id, s, c }); } else { ccx = x + cw / 2; open.push({ p: id, s, x: ccx, y: cy }); } xs.push(ccx); x += cw; } cx = (xs[0] + xs[xs.length - 1]) / 2; }
    pos[id].x = cx; maxY = Math.max(maxY, y + h, ks.length ? cy : 0); return cx; };
  meas(mail.root); place(mail.root, 0, 0); return { pos, open, edges, w: W[mail.root] || COL, h: maxY };
}
/* hotové pavúky: m = e-mail, w = čakať, q = otázka s vetvami, g = cieľ, x = koniec */
const m = (subj, when, cta, about) => ({ t: 'mail', subj, when: when || 0, cta: cta || '', about: about || '', body: '' });
const w = d => ({ t: 'wait', days: d }), g = t => ({ t: 'goal', text: t }), x = t => ({ t: 'end', text: t || '' });
const q = (text, days, yes, no) => ({ t: 'q', q: text, days, yes, no });
const TPL = [
  { k: 'uvit', f: 'prih', n: 'Uvítacia séria', d: 'E-maily idú za sebou, bez vetiev', s: 'Prihlásil sa na odber', seq: [m('Vitaj, toto ti budem posielať', 0, 'Web'), m('Môj príbeh a prečo to robím', 1), m('Najčastejšia chyba, ktorú vídam', 2), m('Ako ti viem pomôcť', 2, 'Renta plán'), g('Renta plán')] },
  { k: 'otv', f: 'prih', n: 'Otvoril / neotvoril', d: 'Kto neotvorí, dostane pripomienku', s: 'Vyplnil formulár', seq: [m('Tu je to, o čo si žiadal', 0), q('Otvoril?', 2, [m('Ako sa ti to páčilo?', 2), g('Hovor')], [m('Videl si už môj e-mail?', 0), x('Koniec, už nepísať')])] },
  { k: 'kurz', f: 'kurz', n: 'Kurz zadarmo', d: 'Otvoril? Klikol? Až po Renta plán', s: 'Prihlásil sa na kurz', seq: [m('Vitaj, tu je tvoj kurz', 0, 'Kurz'), q('Otvoril?', 1, [m('Ako si kurz prejsť za týždeň', 1, 'Kurz'), q('Klikol?', 2, [m('Pozvánka na Renta plán', 2, 'Renta plán'), g('Renta plán')], [m('Pripomienka: kurz čaká', 2, 'Kurz'), x('Koniec, už nepísať')])], [m('Videl si už svoj kurz?', 0, 'Kurz'), x('Presunúť do newslettera')])] },
  { k: 'kurz7', f: 'kurz', n: 'Kurz po dňoch', d: 'Každý deň jedna kapitola', s: 'Prihlásil sa na kurz', seq: [m('Kapitola 1 je tu', 0, 'Kurz'), m('Kapitola 2: pokračujeme', 1, 'Kurz'), m('Kapitola 3: najdôležitejšia', 1, 'Kurz'), m('Čo ďalej po kurze', 2, 'Renta plán'), g('Renta plán')] },
  { k: 'hovor', f: 'hovor', n: 'Pozvánka na hovor', d: 'Kto sa neobjedná, dostane druhú šancu', s: 'Dopozeral kurz', seq: [m('Chceš to prejsť na svojich číslach?', 0, 'Renta plán'), q('Objednal si hovor?', 3, [g('Hovor')], [m('Čo ťa brzdí? Odpovedám na otázky', 0, 'Renta plán'), m('Posledná pripomienka', 3, 'Renta plán'), x('Presunúť do newslettera')])] },
  { k: 'predhov', f: 'hovor', n: 'Pred hovorom', d: 'Potvrdenie a pripomienka termínu', s: 'Objednal si hovor', seq: [m('Termín máš potvrdený', 0), m('Čo si pripraviť pred hovorom', 1), m('Zajtra sa počujeme', 1), g('Hovor')] },
  { k: 'predaj', f: 'predaj', n: 'Predajná séria', d: 'Dva e-maily, otázka, ponuka', s: 'Pridal som ho ručne', seq: [m('Problém, ktorý rieši väčšina ľudí', 0), m('Ako to riešim s klientmi', 2), q('Klikol?', 2, [m('Ponuka pre teba', 0, 'Web'), g('Kúpa')], [m('Príbeh klienta', 0), m('Ponuka pre teba', 2, 'Web'), x('Koniec, už nepísať')])] },
  { k: 'komun', f: 'predaj', n: 'Pozvánka do komunity', d: 'Ukážka, skúsenosť, pozvanie', s: 'Prihlásil sa na odber', seq: [m('Čo nájdeš v komunite', 0, 'Web'), m('Ukážka z posledného mesiaca', 2, 'Web'), q('Kúpil?', 3, [g('Komunita')], [m('Odpovede na časté otázky', 0, 'Web'), x('Presunúť do newslettera')])] },
  { k: 'oziv', f: 'oziv', n: 'Oživenie spiacich', d: 'Kto dlho neotvára, dostane otázku', s: 'Dlho neotvoril žiadny e-mail', seq: [m('Mám ti ešte písať?', 0), q('Otvoril?', 5, [m('Toto ti mohlo ujsť', 1, 'Web'), x('Presunúť do newslettera')], [m('Posledný e-mail odo mňa', 0), x('Koniec, už nepísať')])] },
  { k: 'opust', f: 'oziv', n: 'Opustený formulár', d: 'Začal vypĺňať a nedokončil', s: 'Začal vypĺňať formulár', seq: [w(1), m('Ostalo ti to nedokončené', 0, 'Web'), q('Vyplnil formulár?', 2, [g('Hovor')], [m('Stačia dve minúty', 0, 'Web'), x('Koniec, už nepísať')])] },
  { k: 'pohov', f: 'poh', n: 'Po hovore', d: 'Zhrnutie, potom pripomenutie', s: 'Mali sme hovor', seq: [m('Zhrnutie nášho hovoru', 0), m('Tvoj plán je pripravený', 3), q('Otvoril?', 2, [m('Ako sa rozhodneš?', 2), g('Kúpa')], [m('Posielam plán ešte raz', 0), x('Skúsiť znova o mesiac')])] },
  { k: 'novy', f: 'poh', n: 'Nový klient', d: 'Privítanie a prvé kroky', s: 'Stal sa klientom', seq: [m('Vitaj, toto bude nasledovať', 0), m('Prvý krok: čo spraviť tento týždeň', 2), m('Ako sa ti darí?', 7), g('Odporúčanie')] }
];
const TF = [['', 'Všetky'], ['prih', 'Po prihlásení'], ['kurz', 'Kurz'], ['hovor', 'Pozvanie na hovor'], ['predaj', 'Predaj'], ['oziv', 'Oživenie'], ['poh', 'Po hovore']];
function buildTpl(T) {
  const n = {}, mk = seq => { let first = null, prev = null; for (const st of seq) { const id = uid(), o = Object.assign({}, st); n[id] = o; if (o.t === 'q') { o.yes = mk(st.yes || []); o.no = mk(st.no || []); } else if (o.t !== 'goal' && o.t !== 'end') o.next = null; if (prev) prev.next = id; else first = id; prev = o; } return first; };
  const root = uid(); n[root] = { t: 'start', text: T.s, next: mk(T.seq) }; return { root, n };
}
function miniSvg(mail, vw, vh) {
  const L = layoutTree(mail, () => 12, 46, 10, 10), N = mail.n, col = { start: ['#2b211a', '#2b211a', 6], mail: ['#fffdf8', '#bfb19b', 3], q: ['#f3e6c6', '#c9a24d', 6], goal: ['#c9a24d', '#c9a24d', 3], end: ['#e7ddcb', '#bfb19b', 3], wait: ['#f8f5ef', '#bfb19b', 3] }; let o = '';
  for (const e of L.edges) { const A = L.pos[e.p], B = L.pos[e.c]; o += `<path d="M${A.x} ${A.y + 12} V${(A.y + 12 + B.y) / 2} H${B.x} V${B.y}" fill="none" stroke="#b9aa94" stroke-width="1.3"/>`; }
  for (const id in L.pos) { const p = L.pos[id], c = col[N[id].t] || col.mail, ww = N[id].t === 'q' ? 26 : N[id].t === 'wait' ? 22 : 32; o += `<rect x="${p.x - ww / 2}" y="${p.y}" width="${ww}" height="12" rx="${c[2]}" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.2"${N[id].t === 'wait' ? ' stroke-dasharray="3 2"' : ''}/>`; }
  const W = Math.max(L.w, 60), H = L.h + 2, pad = 8, s = Math.min(1.25, (vw - 2 * pad) / W, (vh - 2 * pad) / H);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}"><g transform="translate(${(vw - W * s) / 2} ${(vh - H * s) / 2}) scale(${s})">${o}</g></svg>`;
}

/* ================= web: stavebnice ================= */
const SEC = {}, add = (k, cat, n, h, o) => { SEC[k] = Object.assign({ k, cat, n, h }, o || {}); };
const R = n => Array.from({ length: n }, (_, i) => i + 1);
const H = (c, ph, k) => `<div class="zh">${c.t(k || 'h', ph || 'Hlavný nadpis: čo človek získa', 1)}</div>`;
const H2 = (c, ph, k) => `<div class="zh2">${c.t(k || 'h', ph || 'Nadpis tejto časti', 1)}</div>`;
const P = (c, ph, k) => `<div class="zp">${c.t(k || 'p', ph || 'Jedna, dve vety, ktoré nadpis doplnia.', 1)}</div>`;
const B = (c, ph, k, o) => `<div class="zbw"><span class="zb${o ? ' o' : ''}">${c.t(k || 'b', ph || 'Text tlačidla')}</span></div>`;
const IM = (c, k, ph, h) => `<div class="zi" style="min-height:${h || 190}px">${c.t(k || 'f', ph || 'Fotka: ktorá?')}</div>`;
const VI = (c, k, h) => `<div class="zi" style="min-height:${h || 210}px"><i class="zplay"></i>${c.t(k || 'v', 'Video: odkaz alebo názov')}</div>`;
const FO = (c, f, row) => `<div class="zfo${row ? ' zrw' : ''}">${f.map(z => `<div class="zf">${z}</div>`).join('')}<span class="zb">${c.t('b', 'Text tlačidla')}</span></div>`;
const G = (n, a) => `<div class="zg" style="--n:${n}">${a.join('')}</div>`;
const C = (s, cls) => `<div class="zc ${cls || ''}">${s}</div>`;
const L = s => `<div class="zl">${s}</div>`;
const TWO = (a, b, cls) => `<div class="z2 ${cls || ''}"><div>${a}</div><div>${b}</div></div>`;
const ST = (c, i, xl) => `<div class="zst"><div class="zn${xl ? ' xl' : ''}">${c.t('n' + i, '00')}</div><div class="zs2">${c.t('l' + i, 'čo to číslo hovorí', 1)}</div></div>`;
const CH = (c, i, pre) => C((pre || '') + `<div class="zh3">${c.t('c' + i + 'h', 'Názov')}</div><div class="zp">${c.t('c' + i + 'p', 'Krátky popis.', 1)}</div>`);
const LI = (c, i, ph, no) => `<div class="zli${no ? ' zno' : ''}"><i></i><div>${c.t((no ? 'x' : 'i') + i, ph || 'Jeden bod zoznamu', 1)}</div></div>`;
const LIS = (c, n, ph) => `<div class="zcol">${R(n).map(i => LI(c, i, ph)).join('')}</div>`;
const QU = (c, i) => C(`<div class="zp zq">${c.t('q' + i, 'Čo ti človek napísal.', 1)}</div><div class="zs2">${c.t('a' + i, 'Meno, kto to je')}</div>`);
const FAQ = (c, i) => `<div class="zfa"><div class="zh3">${c.t('q' + i, 'Otázka, ktorú ľudia mávajú', 1)}</div><div class="zp">${c.t('a' + i, 'Krátka odpoveď.', 1)}</div></div>`;
const STEP = (c, i) => `<div class="zstp"><b>${i}</b><div class="zh3">${c.t('s' + i + 'h', 'Krok ' + i)}</div><div class="zp">${c.t('s' + i + 'p', 'Čo sa v ňom stane.', 1)}</div></div>`;
const ROW = (c, i, lab) => `<div class="zrow"><b>${lab || i}</b><div><div class="zh3">${c.t('s' + i + 'h', 'Krok ' + i)}</div><div class="zp">${c.t('s' + i + 'p', 'Čo sa v ňom stane.', 1)}</div></div></div>`;
const CHART = (c, line) => `<div class="zch"><svg viewBox="0 0 200 70" preserveAspectRatio="none">${line ? '<path d="M4 64C50 62 70 50 100 34S150 8 196 6" fill="none" stroke="#c9a24d" stroke-width="2.4" vector-effect="non-scaling-stroke"/><path d="M4 66H196" stroke="currentColor" stroke-width="1" opacity=".3" vector-effect="non-scaling-stroke"/>' : [14, 22, 31, 41, 52, 64].map((h, i) => `<rect x="${12 + i * 31}" y="${68 - h}" width="20" height="${h}" rx="2" fill="#c9a24d"/>`).join('')}</svg>${c.t('g', 'Graf: čo ukazuje')}</div>`;
const CALC = c => C(`<div class="zcal"><u></u><u></u><b></b></div>${c.t('k', 'Kalkulačka: čo si človek vypočíta')}`, 'zcalc');
const TB = (c, cols, rows, hi) => `<table class="ztb">${R(rows + 1).map(r => `<tr>${R(cols).map(k => `<td${hi === k ? ' class="hi"' : ''}>${c.t('t' + r + '_' + k, r === 1 ? (k === 1 ? ' ' : 'Stĺpec ' + (k - 1)) : k === 1 ? 'Riadok ' + (r - 1) : '—')}</td>`).join('')}</tr>`).join('')}</table>`;
/* titulky */
add('videoForm', 'hero', 'Video + formulár', c => H(c) + P(c) + VI(c, 'v', 230) + FO(c, ['Meno', 'E-mail'], 1), { d: 'Nadpis, video a hneď formulár', tags: ['lead', 'kurz'], dk: 1 });
add('fotoForm', 'hero', 'Fotka + formulár', c => TWO(L(H(c) + P(c) + FO(c, ['Meno', 'E-mail'])), IM(c, 'f', 'Tvoja fotka: ktorá?', 300)), { d: 'Ty vpravo, formulár vľavo', tags: ['lead'], dk: 1 });
add('nadpis', 'hero', 'Veľký nadpis', c => H(c) + P(c) + B(c), { d: 'Len veta a tlačidlo', tags: ['lead', 'dak', 'kurz', 'pred', 'omne'] });
add('dokazy', 'hero', 'Nadpis + 3 dôkazy', c => H(c) + P(c) + B(c) + G(3, R(3).map(i => C(ST(c, i)))), { d: 'Čísla hneď pod tlačidlom', tags: ['lead', 'pred'] });
add('videoCele', 'hero', 'Video cez celú šírku', c => VI(c, 'v', 290) + H2(c, 'Nadpis pod videom') + B(c), { d: 'Najprv pozri, potom klikni', tags: ['lead', 'dak', 'kurz'], dk: 1 });
add('kalk', 'hero', 'Kalkulačka v titulke', c => TWO(L(H(c) + P(c) + B(c)), CALC(c)), { d: 'Človek si hneď niečo vyskúša', tags: ['lead', 'pred'] });
add('kviz', 'hero', 'Otázka s odpoveďami', c => H(c, 'Otázka na úvod') + `<div class="zcol">${R(3).map(i => `<div class="zf">${c.t('o' + i, 'Odpoveď ' + i)}</div>`).join('')}</div>` + B(c), { d: 'Kvíz ako vstup', tags: ['lead'] });
add('fotoCele', 'hero', 'Fotka cez celú plochu', c => `<div class="zcov">${IM(c, 'f', 'Fotka na pozadí: ktorá?', 300)}<div class="zcovt zl">${H(c) + P(c) + B(c)}</div></div>`, { d: 'Text položený vľavo', tags: ['lead', 'omne'], dk: 1 });
add('fotoText', 'hero', 'Fotka vľavo, text vpravo', c => TWO(IM(c, 'f', 'Tvoja fotka: ktorá?', 280), L(H(c) + P(c) + B(c))), { d: 'Osobný úvod', tags: ['omne', 'pred', 'lead'] });
add('formular', 'hero', 'Text + veľký formulár', c => TWO(L(H(c) + P(c) + LIS(c, 3, 'Čo človek dostane')), C(FO(c, ['Meno', 'E-mail', 'Telefón']))), { d: 'Na objednanie hovoru', tags: ['dak', 'lead'], dk: 1 });
add('graf', 'hero', 'Nadpis + graf', c => H(c) + P(c) + CHART(c), { d: 'Keď hovorí číslo', tags: ['pred', 'lead'] });
add('videa', 'hero', 'Nadpis + 3 videá', c => H(c) + P(c) + G(3, R(3).map(i => `<div>${VI(c, 'v' + i, 96)}<div class="zh3" style="margin-top:8px">${c.t('c' + i + 'h', 'Názov videa')}</div></div>`)), { d: 'Úvod stránky kurzu', tags: ['kurz'] });
add('dakHero', 'hero', 'Hotovo + čo ďalej', c => H(c, 'Hotovo, je to u teba') + P(c) + G(3, R(3).map(i => STEP(c, i))), { d: 'Ďakovná s tromi krokmi', tags: ['dak'] });
add('kurzHero', 'hero', 'Video + zoznam kapitol', c => TWO(VI(c, 'v', 230), L(H2(c, 'Názov kurzu') + LIS(c, 4, 'Kapitola')), 'w'), { d: 'Prehrávač a obsah vedľa', tags: ['kurz'], dk: 1 });
/* dôkaz a čísla */
add('d4', 'dokaz', '4 čísla v rade', c => G(4, R(4).map(i => ST(c, i))));
add('d3', 'dokaz', '3 čísla v rade', c => G(3, R(3).map(i => ST(c, i))));
add('d3k', 'dokaz', 'Čísla s popisom', c => H2(c) + G(3, R(3).map(i => C(ST(c, i)))));
add('d1', 'dokaz', 'Jedno veľké číslo', c => ST(c, 1, 1) + P(c));
add('dlogo', 'dokaz', 'Kde som bol', c => `<div class="zs2">${c.t('h', 'Kde o mne písali alebo kde som vystupoval')}</div>` + G(5, R(5).map(i => `<div class="zf" style="text-align:center">${c.t('g' + i, 'Logo')}</div>`)));
add('dveta', 'dokaz', 'Jedna silná veta', c => H(c, 'Veta, ktorú si človek zapamätá') + `<div class="zs2">${c.t('a1', 'Kto to povedal')}</div>`, { dk: 1 });
add('dlic', 'dokaz', 'Licencia a dohľad', c => G(3, R(3).map(i => CH(c, i, '<i class="zdot"></i>'))));
add('dfoto', 'dokaz', 'Číslo + fotka', c => TWO(L(ST(c, 1, 1) + P(c)), IM(c)));
add('d2t', 'dokaz', '2 čísla vedľa textu', c => TWO(L(H2(c) + P(c)), G(2, R(2).map(i => C(ST(c, i))))));
/* video */
add('v1', 'video', 'Video s nadpisom', c => H2(c) + VI(c, 'v', 270));
add('vlt', 'video', 'Video vľavo, text vpravo', c => TWO(VI(c, 'v', 200), L(H2(c) + P(c) + B(c)), 'w'));
add('vtl', 'video', 'Text vľavo, video vpravo', c => TWO(L(H2(c) + P(c) + B(c)), VI(c, 'v', 200)));
add('v3', 'video', '3 videá v rade', c => H2(c) + G(3, R(3).map(i => `<div>${VI(c, 'v' + i, 100)}<div class="zh3" style="margin-top:8px">${c.t('c' + i + 'h', 'Názov videa')}</div><div class="zs2">${c.t('c' + i + 'p', 'dĺžka')}</div></div>`)));
add('vzoz', 'video', 'Video + čo sa dozvieš', c => TWO(VI(c, 'v', 220), L(H2(c, 'Čo sa vo videu dozvieš') + LIS(c, 3)), 'w'), { dk: 1 });
add('v2', 'video', '2 videá vedľa seba', c => H2(c) + G(2, R(2).map(i => `<div>${VI(c, 'v' + i, 150)}<div class="zh3" style="margin-top:8px">${c.t('c' + i + 'h', 'Názov videa')}</div></div>`)));
add('vkap', 'video', 'Kapitoly pod sebou', c => H2(c, 'Obsah kurzu') + `<div class="zcol">${R(4).map(i => `<div class="zrow"><b>${i}</b><div><div class="zh3">${c.t('s' + i + 'h', 'Názov kapitoly')}</div><div class="zp">${c.t('s' + i + 'p', 'dĺžka a o čom je')}</div></div></div>`).join('')}</div>`);
/* výhody a karty */
add('k3', 'vyhody', '3 karty s ikonou', c => H2(c) + G(3, R(3).map(i => CH(c, i, '<i class="zdot"></i>'))));
add('k4', 'vyhody', '4 karty 2 × 2', c => H2(c) + G(2, R(4).map(i => CH(c, i, '<i class="zdot"></i>'))));
add('k2', 'vyhody', '2 veľké karty', c => H2(c) + G(2, R(2).map(i => CH(c, i))));
add('k6', 'vyhody', '6 kariet 3 × 2', c => H2(c) + G(3, R(6).map(i => CH(c, i))));
add('kn3', 'vyhody', 'Karty s číslom', c => H2(c) + G(3, R(3).map(i => CH(c, i, `<div class="znum">0${i}</div>`))));
add('kzoz', 'vyhody', 'Zoznam s fajkami', c => H2(c) + `<div style="max-width:400px;margin-left:auto;margin-right:auto">${LIS(c, 4)}</div>`);
add('kzf', 'vyhody', 'Zoznam + fotka', c => TWO(L(H2(c) + LIS(c, 4)), IM(c, 'f', null, 260)));
add('kfz', 'vyhody', 'Fotka + zoznam', c => TWO(IM(c, 'f', null, 260), L(H2(c) + LIS(c, 4))));
add('k1', 'vyhody', 'Jedna veľká karta', c => C(H2(c) + P(c) + B(c)));
add('kpre', 'vyhody', 'Pre koho je a pre koho nie', c => H2(c, 'Pre koho to je') + G(2, [C(`<div class="zh3">${c.t('c1h', 'Je to pre teba, ak')}</div><div class="zcol" style="margin-top:12px!important">${R(3).map(i => LI(c, i)).join('')}</div>`), C(`<div class="zh3">${c.t('c2h', 'Nie je to pre teba, ak')}</div><div class="zcol" style="margin-top:12px!important">${R(3).map(i => LI(c, i, 'Jeden bod zoznamu', 1)).join('')}</div>`)]));
add('kdost', 'vyhody', 'Čo dostaneš', c => H2(c, 'Čo dostaneš') + G(2, R(6).map(i => LI(c, i))));
/* môj príbeh */
add('pft', 'pribeh', 'Fotka a text', c => TWO(IM(c, 'f', 'Tvoja fotka: ktorá?', 270), L(H2(c, 'Kto som') + P(c, 'Pár viet o tebe: odkiaľ ideš a prečo to robíš.') + B(c, null, null, 1))));
add('ptf', 'pribeh', 'Text a fotka', c => TWO(L(H2(c, 'Kto som') + P(c, 'Pár viet o tebe: odkiaľ ideš a prečo to robíš.') + B(c, null, null, 1)), IM(c, 'f', 'Tvoja fotka: ktorá?', 270)));
add('pos', 'pribeh', 'Časová os', c => H2(c, 'Moja cesta') + `<div class="ztl">${R(4).map(i => `<div><b>${c.t('y' + i, 'rok')}</b><div class="zp">${c.t('e' + i, 'Čo sa vtedy stalo.', 1)}</div></div>`).join('')}</div>`);
add('pcit', 'pribeh', 'Citát s fotkou', c => TWO(IM(c, 'f', 'Tvoja fotka: ktorá?', 220), L(H2(c, 'Veta, ktorou sa riadiš') + `<div class="zsig">${c.t('a1', 'Tvoje meno')}</div>`), 'w'), { dk: 1 });
add('plist', 'pribeh', 'List čitateľovi', c => L(H2(c, 'Oslovenie') + P(c, 'Dlhší osobný text, ako keby si písal jednému človeku.') + P(c, 'Druhý odsek.', 'p2') + `<div class="zsig">${c.t('a1', 'Tvoje meno')}</div>`));
add('pfc', 'pribeh', 'Fotka cez šírku + text', c => IM(c, 'f', 'Fotka: ktorá?', 240) + H2(c, 'Kto som') + P(c));
add('pcis', 'pribeh', 'Príbeh + čísla', c => TWO(L(H2(c, 'Kto som') + P(c)), `<div class="zcol">${R(3).map(i => C(ST(c, i))).join('')}</div>`, 'w'));
/* ako to funguje */
add('a3', 'ako', '3 kroky', c => H2(c, 'Ako to funguje') + G(3, R(3).map(i => STEP(c, i))));
add('a4', 'ako', '4 kroky', c => H2(c, 'Ako to funguje') + G(4, R(4).map(i => STEP(c, i))));
add('a2', 'ako', '2 kroky', c => H2(c, 'Ako to funguje') + G(2, R(2).map(i => C(STEP(c, i)))));
add('apod', 'ako', 'Kroky pod sebou', c => H2(c, 'Ako to funguje') + `<div class="zcol">${R(4).map(i => ROW(c, i)).join('')}</div>`);
add('afot', 'ako', 'Kroky + fotka', c => TWO(L(H2(c, 'Ako to funguje') + `<div class="zcol">${R(3).map(i => ROW(c, i)).join('')}</div>`), IM(c, 'f', null, 280)));
add('adni', 'ako', 'Čo príde po dňoch', c => H2(c, 'Čo ťa čaká') + `<div class="ztl">${R(4).map(i => `<div><b>${c.t('y' + i, 'Deň ' + i)}</b><div class="zp">${c.t('e' + i, 'Čo v ten deň dostaneš.', 1)}</div></div>`).join('')}</div>`);
add('apo', 'ako', 'Čo sa stane po odoslaní', c => H2(c, 'Čo sa stane, keď to odošleš') + G(3, R(3).map(i => CH(c, i, `<div class="znum">${i}.</div>`))), { dk: 1 });
add('avid', 'ako', 'Kroky + video', c => TWO(VI(c, 'v', 210), L(H2(c, 'Ako to funguje') + `<div class="zcol">${R(3).map(i => ROW(c, i)).join('')}</div>`), 'w'));
/* skúsenosti ľudí */
add('s3', 'skus', '3 správy od ľudí', c => H2(c, 'Čo hovoria ľudia') + G(3, R(3).map(i => QU(c, i))));
add('s2', 'skus', '2 správy', c => H2(c, 'Čo hovoria ľudia') + G(2, R(2).map(i => QU(c, i))));
add('s1', 'skus', 'Jedna veľká správa', c => H(c, 'Najsilnejšia veta, ktorú ti niekto napísal', 'q1') + `<div class="zs2">${c.t('a1', 'Meno, kto to je')}</div>`, { dk: 1 });
add('s6', 'skus', 'Stena správ', c => H2(c, 'Čo hovoria ľudia') + G(3, R(6).map(i => QU(c, i))));
add('sscr', 'skus', 'Screenshoty správ', c => H2(c, 'Správy, ktoré mi chodia') + G(3, R(3).map(i => IM(c, 'f' + i, 'Screenshot správy', 190))));
add('svid', 'skus', 'Video skúsenosti', c => H2(c, 'Ľudia vlastnými slovami') + G(3, R(3).map(i => `<div>${VI(c, 'v' + i, 110)}<div class="zs2" style="margin-top:8px">${c.t('a' + i, 'Meno, kto to je')}</div></div>`)));
add('svys', 'skus', 'Správa + výsledok', c => TWO(L(`<div class="zh2">${c.t('q1', 'Čo ti človek napísal.', 1)}</div><div class="zs2">${c.t('a1', 'Meno, kto to je')}</div>`), C(ST(c, 1, 1)), 'w'));
add('spri', 'skus', 'Príbeh klienta', c => TWO(IM(c, 'f', 'Fotka klienta (so súhlasom)', 240), L(H2(c, 'Meno a kto to je') + P(c, 'Kde bol predtým, čo spravil a kde je dnes.') + B(c, null, null, 1))));
add('shv', 'skus', 'Hviezdy + veta', c => `<div class="zstars">★★★★★</div>` + H2(c, 'Veta z hodnotenia', 'q1') + `<div class="zs2">${c.t('a1', 'Meno, kto to je')}</div>`);
add('spp', 'skus', 'Klient pred a po', c => H2(c, 'Meno a kto to je') + G(2, [C(`<div class="zs2">${c.t('c1h', 'Predtým')}</div><div class="zp zq">${c.t('c1p', 'Ako to mal predtým.', 1)}</div>`), C(`<div class="zs2">${c.t('c2h', 'Dnes')}</div><div class="zp zq">${c.t('c2p', 'Ako to má dnes.', 1)}</div>`, 'zhi')]));
/* graf a kalkulačka */
add('g1', 'graf', 'Graf s číslom', c => TWO(L(ST(c, 1, 1) + P(c)), CHART(c)));
add('gkal', 'graf', 'Kalkulačka', c => H2(c, 'Vypočítaj si to') + `<div style="max-width:380px;margin:18px auto 0">${CALC(c)}</div>`);
add('ggt', 'graf', 'Graf + text vedľa', c => TWO(CHART(c), L(H2(c) + P(c) + B(c)), 'w'));
add('g2', 'graf', 'Dva scenáre', c => H2(c, 'Dva scenáre') + G(2, R(2).map(i => `<div><div class="zh3">${c.t('c' + i + 'h', 'Scenár ' + i)}</div>${CHART({ t: (k, ph, ml) => c.t(k + i, ph, ml), dark: c.dark }, i === 2)}</div>`)));
add('gtab', 'graf', 'Tabuľka', c => H2(c) + TB(c, 3, 4));
add('gkr', 'graf', 'Krivka v čase', c => H2(c) + P(c) + CHART(c, 1));
/* porovnanie */
add('p2', 'porov', 'Pred a po', c => H2(c, 'Predtým a potom') + G(2, [C(`<div class="zh3">${c.t('c1h', 'Predtým')}</div><div class="zcol" style="margin-top:12px!important">${R(3).map(i => LI(c, i, 'Ako to bolo', 1)).join('')}</div>`), C(`<div class="zh3">${c.t('c2h', 'Potom')}</div><div class="zcol" style="margin-top:12px!important">${R(3).map(i => LI(c, i, 'Ako to je')).join('')}</div>`, 'zhi')]));
add('pmy', 'porov', 'Bežný postup a môj postup', c => H2(c) + TB(c, 3, 4, 3));
add('p3', 'porov', '3 možnosti', c => H2(c, 'Tri cesty') + G(3, R(3).map(i => `<div class="zc${i === 2 ? ' zhi' : ''}"><div class="zh3">${c.t('c' + i + 'h', 'Možnosť ' + i)}</div><div class="zp">${c.t('c' + i + 'p', 'Čo to znamená.', 1)}</div></div>`)));
add('pbez', 'porov', 'Bez plánu a s plánom', c => TWO(L(`<div class="zh3">${c.t('c1h', 'Bez plánu')}</div>` + `<div class="zcol">${R(3).map(i => LI(c, i, 'Čo sa deje', 1)).join('')}</div>`), L(`<div class="zh3">${c.t('c2h', 'S plánom')}</div>` + `<div class="zcol">${R(3).map(i => LI(c, i, 'Čo sa zmení')).join('')}</div>`)), { dk: 1 });
add('ptab', 'porov', 'Veľká tabuľka', c => H2(c) + TB(c, 4, 5, 4));
/* otázky */
add('o4', 'otazky', '4 otázky pod sebou', c => H2(c, 'Časté otázky') + `<div class="zcol">${R(4).map(i => FAQ(c, i)).join('')}</div>`);
add('o6', 'otazky', 'Otázky v dvoch stĺpcoch', c => H2(c, 'Časté otázky') + G(2, R(6).map(i => FAQ(c, i))));
add('of', 'otazky', 'Otázky + fotka', c => TWO(L(H2(c, 'Časté otázky') + `<div class="zcol">${R(3).map(i => FAQ(c, i)).join('')}</div>`), IM(c, 'f', null, 280)));
add('o1', 'otazky', 'Jedna námietka veľkým', c => H(c, 'Námietka, ktorú počúvaš najčastejšie', 'q1') + P(c, 'Tvoja odpoveď na ňu.', 'a1'));
/* formulár */
add('f2', 'form', 'Meno + e-mail v rade', c => H2(c) + FO(c, ['Meno', 'E-mail'], 1));
add('ftf', 'form', 'Text + veľký formulár', c => TWO(L(H2(c) + P(c)), C(FO(c, ['Meno', 'E-mail', 'Telefón']))));
add('fk', 'form', 'Formulár v karte', c => `<div style="max-width:380px;margin:0 auto">${C(H2(c) + FO(c, ['Meno', 'E-mail']))}</div>`);
add('fco', 'form', 'Formulár + čo dostaneš', c => TWO(L(H2(c, 'Čo dostaneš') + LIS(c, 3)), C(FO(c, ['Meno', 'E-mail']))), { dk: 1 });
add('f1', 'form', 'Len e-mail', c => H2(c) + FO(c, ['E-mail'], 1));
add('fhov', 'form', 'Formulár na hovor', c => H2(c, 'Objednaj si hovor') + `<div style="max-width:420px;margin:0 auto">${FO(c, ['Meno', 'E-mail', 'Telefón', 'S čím ti mám pomôcť'])}</div>`);
add('fkal', 'form', 'Výber termínu', c => TWO(L(H2(c, 'Vyber si termín') + P(c)), C(G(4, R(8).map(i => `<div class="zf" style="text-align:center">${c.t('d' + i, 'termín')}</div>`)))));
/* výzva */
add('y1', 'vyzva', 'Výzva s tlačidlom', c => H(c, 'Posledná veta, ktorá človeka pohne') + P(c) + B(c), { dk: 1 });
add('yf', 'vyzva', 'Výzva + fotka', c => TWO(L(H2(c) + P(c) + B(c)), IM(c, 'f', 'Tvoja fotka: ktorá?', 230)), { dk: 1 });
add('y2', 'vyzva', 'Dve tlačidlá', c => H2(c) + P(c) + `<div class="zbw" style="display:flex;gap:10px;justify-content:center"><span class="zb">${c.t('b', 'Hlavné tlačidlo')}</span><span class="zb o">${c.t('b2', 'Druhé tlačidlo')}</span></div>`);
add('yz', 'vyzva', 'Výzva s poznámkou', c => H2(c) + B(c) + `<div class="zs2">${c.t('s', 'Malá poznámka pod tlačidlom')}</div>`, { dk: 1 });
add('yfo', 'vyzva', 'Výzva + formulár', c => H2(c) + P(c) + FO(c, ['Meno', 'E-mail'], 1), { dk: 1 });
add('yps', 'vyzva', 'P. S.', c => L(`<div class="zh3">P. S.</div>` + P(c, 'Jedna osobná veta na záver.') + B(c)));
add('y3', 'vyzva', 'Výzva + 3 fajky', c => H2(c) + B(c) + `<div class="zfoot" style="margin-top:16px">${R(3).map(i => `<div class="zli" style="align-items:center"><i></i><div>${c.t('i' + i, 'Krátky bod')}</div></div>`).join('')}</div>`);
add('ylis', 'vyzva', 'Lišta dole', c => `<div style="display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap"><div class="zh3">${c.t('h', 'Krátka veta v lište')}</div><span class="zb">${c.t('b', 'Text tlačidla')}</span></div>`, { dk: 1, sm: 1 });
/* pätička */
add('z1', 'pata', 'Jednoduchá', c => `<div class="zs2">${c.t('p', '© JS Mentor')}</div>`, { sm: 1 });
add('z2', 'pata', 'S odkazmi', c => `<div class="zfoot">${R(4).map(i => `<span>${c.t('o' + i, 'Odkaz ' + i)}</span>`).join('')}</div>`, { sm: 1 });
add('z3', 'pata', 'S upozornením', c => `<div class="zs2" style="max-width:480px;margin:0 auto">${c.t('p', 'Upozornenie: text o riziku a o tom, že nejde o investičné odporúčanie.', 1)}</div><div class="zfoot">${R(3).map(i => `<span>${c.t('o' + i, 'Odkaz ' + i)}</span>`).join('')}</div>`, { sm: 1, dk: 1 });
const CATS = [['dokaz', 'Dôkaz a čísla'], ['video', 'Video'], ['vyhody', 'Výhody a karty'], ['pribeh', 'Môj príbeh'], ['ako', 'Ako to funguje'], ['skus', 'Skúsenosti ľudí'], ['graf', 'Graf a kalkulačka'], ['porov', 'Porovnanie'], ['otazky', 'Otázky a odpovede'], ['form', 'Formulár'], ['vyzva', 'Výzva na záver'], ['pata', 'Pätička']];
const CATN = Object.fromEntries(CATS);
const NEXT = { hero: ['dokaz', 'prečo ti má veriť'], dokaz: ['vyhody', 'čo z toho bude mať'], video: ['vyhody', 'čo z toho bude mať'], vyhody: ['pribeh', 'kto mu to hovorí'], pribeh: ['ako', 'čo sa stane, keď klikne'], ako: ['skus', 'že to funguje aj iným'], skus: ['otazky', 'čo ho ešte brzdí'], graf: ['porov', 'ako je na tom oproti iným'], porov: ['skus', 'že to funguje aj iným'], otazky: ['vyzva', 'aby vedel, čo spraviť'], form: ['pata', 'stránku treba uzavrieť'], vyzva: ['pata', 'stránku treba uzavrieť'] };
const HF = [['', 'Všetky'], ['lead', 'Zbiera kontakty'], ['dak', 'Ďakovná'], ['kurz', 'Stránka kurzu'], ['pred', 'Predajná'], ['omne', 'O mne']];
const WPRE = [['Lead stránka', ['videoForm', 'd4', 'k3', 'pft', 's3', 'o4', 'yfo', 'z3']], ['Ďakovná', ['dakHero', 'v1', 'fhov', 'z1']], ['Stránka kurzu', ['kurzHero', 'vkap', 'y1', 'z1']]];
const isDark = p => p.dark != null ? !!p.dark : !!(SEC[p.k] && SEC[p.k].dk);
const thumbCtx = { t: (k, ph) => `<span class="ztx">${esc(ph)}</span>` };
const secThumb = (k, dark) => { const s = SEC[k]; return `<div class="ez-tw zth"><div class="zt"><div class="zs${dark ? ' dk' : ''}${s.sm ? ' sm' : ''}">${s.h(thumbCtx)}</div></div></div>`; };

/* ================= stav ================= */
let S = null;
const blank = () => ({ v: 1, mode: null, mail: null, web: null });
const newMail = () => { const r = uid(); return { root: r, n: { [r]: { t: 'start', text: '', next: null } } }; };
function clean(d) {
  const M = d && typeof d === 'object' && d.v === 1 ? JSON.parse(JSON.stringify(d)) : blank();
  if (M.mail && !(M.mail.n && M.mail.n[M.mail.root])) M.mail = null;
  if (M.web) { M.web.parts = (M.web.parts || []).filter(p => p && SEC[p.k]); M.web.parts.forEach(p => { p.t = p.t || {}; p.id = p.id || uid(); }); }
  if (M.mode !== 'mail' && M.mode !== 'web') M.mode = null; if (M.mode === 'mail' && !M.mail) M.mail = newMail(); if (M.mode === 'web' && !M.web) M.web = { url: '', parts: [] };
  return M;
}
function changed() { S.dirty = true; stat('Ukladám…'); clearTimeout(S.saveT); S.saveT = setTimeout(flush, 350); }
function flush() { if (!S || !S.dirty) return; clearTimeout(S.saveT); S.dirty = false; const s = S; Promise.resolve().then(() => s.o.save(JSON.parse(JSON.stringify(s.m)), thumb(s.m))).then(() => { if (S === s && !s.dirty) stat('Uložené'); }, () => { if (S === s) stat('Neuložené'); }); }
function toastE(text, un) { const t = $('eztoast'); if (!t) return; t.innerHTML = esc(text) + (un ? '<button data-e="tundo">Späť</button>' : ''); t.hidden = false; clearTimeout(S.tT); const s = S; S.tT = setTimeout(() => { if (S === s) t.hidden = true; }, un ? 7000 : 3600); }
const stat = t => { const e = $('ezstat'); if (e) e.textContent = t; };
function snap() { S.undo.push(JSON.stringify(S.m)); if (S.undo.length > 80) S.undo.shift(); const b = $('ezundo'); if (b) b.disabled = false; }
function undo() { if (!S.undo.length) return; S.m = JSON.parse(S.undo.pop()); S.sel = null; closePop(); closeModal(); draw(); changed(); }
function thumb(M) {
  let inner = '';
  if (M.mode === 'web' && M.web && M.web.parts.length || (!M.mail || Object.keys(M.mail.n).length < 2) && M.web && M.web.parts.length) { let y = 12; inner = M.web.parts.slice(0, 7).map(p => { const h = SEC[p.k].sm ? 10 : p === M.web.parts[0] ? 52 : 28, r = `<rect x="110" y="${y}" width="100" height="${h}" fill="${isDark(p) ? '#2b211a' : '#fffdf8'}" stroke="#cfc3b0"/>`; y += h + 3; return y < 196 ? r : ''; }).join(''); inner = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">${inner}</svg>`; }
  else if (M.mail && Object.keys(M.mail.n).length > 1) inner = miniSvg(M.mail, 320, 200);
  else return '';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(inner.replace('<svg ', '<svg style="background:#f8f5ef" '));
}

/* ================= kostra ================= */
function draw() {
  const M = S.m, r = S.root, sc = $('ezsc'); bars();
  sc.style.setProperty('--z', M.mode === 'web' && innerWidth <= 760 ? Math.min(S.zoom, (innerWidth - 4) / 640) : S.zoom); $('ezpct').textContent = Math.round(S.zoom * 100) + ' %';
  if (!M.mode) drawStart(); else if (M.mode === 'mail') drawMail(); else drawWeb();
  hint(); r.dataset.mode = M.mode || '';
}
function bars() {
  const M = S.m, tl = $('eztl'), nm = $('ezname'), val = nm ? nm.value : S.o.name || ''; if (M.mode) tl.dataset.m = M.mode; else delete tl.dataset.m;
  tl.innerHTML = `<button class="ez-ib" data-e="back" title="Späť na tabule" aria-label="Späť na tabule">${IC.back}</button><i></i><input class="ez-name" id="ezname" data-f="name" maxlength="80" placeholder="Názov tabule" aria-label="Názov tabule" spellcheck="false" autocomplete="off" value="${esc(val)}">` +
    (M.mode ? `<i></i><div class="ez-sw"><button data-e="mode" data-k="mail" class="${M.mode === 'mail' ? 'on' : ''}">Mailing</button><button data-e="mode" data-k="web" class="${M.mode === 'web' ? 'on' : ''}">Web</button></div>` + (M.mode === 'mail' ? `<button class="ez-lnk" data-e="tpls">Hotové pavúky</button>` : '') : '');
  $('ezundo').disabled = !S.undo.length; $('ezsend').hidden = !M.mode; $('ezzoom').hidden = !M.mode;
}
function hint() {
  const M = S.m, h = $('ezhint'); let t = '';
  if (!M.mode) t = 'Mailing aj web môžeš mať <k>na jednej tabuli</k> vedľa seba';
  else if (M.mode === 'mail') { const n = Object.keys(M.mail.n).length; if (n < 4) t = 'Klikni na <k>+</k> a vyber, čo príde ďalej. Otázka sama spraví vetvy <k>Áno</k> a <k>Nie</k>'; else if (n < 7) t = 'Klik na e-mail otvorí <k>jednu kartičku</k> priamo pri ňom'; }
  else if (M.web.parts.length && M.web.parts.length < 4) t = 'Text píšeš <k>priamo na stránke</k>. Časť pridáš cez <k>+</k>, presunieš šípkami';
  h.innerHTML = t; h.hidden = !t || !!S.modal;
}
function drawStart() {
  const st = $('ezstage'); st.className = 'ez-stage'; st.style.cssText = '';
  st.innerHTML = `<div class="ez-start"><h2>Čo ideš robiť?</h2><p>Vyber si a tabuľa ti dá správne kocky. Všetko ostatné skladáš sám.</p>
  <div class="ez-s3"><button class="ez-t" data-e="pick" data-k="mail"><div class="ez-tw">${miniSvg(buildTpl(TPL[2]), 260, 150)}</div><b>Mailing</b><s>Kreslíš pavúka: čo príde, keď otvoril, a čo, keď nie.</s></button>
  <button class="ez-t" data-e="pick" data-k="web">${secThumb('videoForm', 1)}<b>Web</b><s>Zvolíš titulku a pod ňu skladáš ďalšie časti.</s></button>
  <button class="ez-t" data-e="pick" data-k="free"><div class="ez-tw pen">${IC.pen}</div><b>Voľná tabuľa</b><s>Prázdny papier a ceruzka, ako doteraz.</s></button></div>
  <p class="ez-or">alebo začni z hotovej štruktúry</p>
  <div class="ez-chips">${[2, 0, 1, 4].map(i => `<button data-e="tpl" data-k="${TPL[i].k}">${TPL[i].n}</button>`).join('')}${WPRE.map((p, i) => `<button data-e="wpre" data-k="${i}">${p[0]}</button>`).join('')}</div></div>`;
  fitThumbs(st);
}
function fitThumbs(el) { el.querySelectorAll('.zth').forEach(b => { const t = b.firstElementChild, s = b.clientWidth / 600, h = t.offsetHeight * s; t.style.transform = `translateY(${Math.max(0, (b.clientHeight - h) / 2)}px) scale(${s})`; }); }

/* ================= mailing ================= */
function mailNums(mail) { const num = {}, go = (id, k) => { const n = mail.n[id]; if (!n || num[id] != null) return; if (n.t === 'mail') k++; num[id] = k; for (const kk of kidsOf(n)) if (kk[1]) go(kk[1], k); }; go(mail.root, 0); return num; }
const whenTxt = d => d ? '+' + dni(d) : 'hneď';
function nodeHtml(id, n, num, sel) {
  const a = `data-e="node" data-id="${id}" id="ezn-${id}" tabindex="0" role="button"`, s = sel === id ? ' sel' : '';
  if (n.t === 'start') return `<div class="ezn start${s}" ${a}><p class="${n.text ? '' : 'ph'}">${esc(n.text || 'Čím to začína?')}</p></div>`;
  if (n.t === 'mail') return `<div class="ezn${s}" ${a}><small><span class="ez-ic">${IC.mail}</span>E-mail ${num[id]}<u>${whenTxt(n.when)}</u></small><p class="${n.subj ? '' : 'ph'}">${esc(n.subj || 'Predmet e-mailu')}</p>${n.cta ? `<em>tlačidlo: ${esc(n.cta)}</em>` : ''}</div>`;
  if (n.t === 'wait') return `<div class="ezn w${s}" ${a}><p>${IC.clock}čakať ${dni(n.days || 1)}</p></div>`;
  if (n.t === 'q') return `<div class="ezn q${s}" ${a}><p>${esc(n.q || 'Otázka?')}</p><em>pozrieť ${poDnoch(n.days || 1)}</em></div>`;
  if (n.t === 'goal') return `<div class="ezn goal${s}" ${a}><p>${IC.star}<span>Cieľ: ${esc(n.text || 'aký?')}</span></p></div>`;
  return `<div class="ezn end${s}" ${a}><p>${esc(n.text || 'Koniec, už nepísať')}</p></div>`;
}
function renderMail(st, mail, o) {   // vykreslí pavúka do st, vráti rozmery
  const N = mail.n, num = mailNums(mail); st.innerHTML = '<svg class="ezl"></svg>' + Object.keys(N).filter(id => num[id] != null).map(id => nodeHtml(id, N[id], num, o.sel)).join('');
  const hh = {}; st.querySelectorAll('.ezn').forEach(e => { hh[e.dataset.id] = e.offsetHeight; });
  const T = layoutTree(mail, id => hh[id] || 44, 250, 58, 82), W = Math.max(T.w + (o.exp ? 40 : 240), o.minW || 0), ox = (W - T.w) / 2, oy = o.exp ? 10 : 120, Hh = Math.max(T.h + oy + (o.exp ? 20 : 260), o.minH || 0);
  st.style.width = W + 'px'; st.style.height = Hh + 'px'; let svg = '', ex = '';
  for (const id in T.pos) { const e = $('ezn-' + id) && st.querySelector('#ezn-' + id); if (e) { e.style.left = ox + T.pos[id].x + 'px'; e.style.top = oy + T.pos[id].y + 'px'; } }
  const elbow = (ax, y1, bx, y2, my, dash) => `<path d="M${ax} ${y1} V${my - 10} Q${ax} ${my} ${ax + (bx > ax ? 10 : -10)} ${my} H${bx + (bx > ax ? -10 : 10)} Q${bx} ${my} ${bx} ${my + 10} V${y2}" fill="none" stroke="#b9aa94" stroke-width="1.8"${dash ? ' stroke-dasharray="5 5"' : ''}/>`;
  const lab = (s, x, y) => `<span class="ez-lab ${s === 'yes' ? 'y' : 'zno'}" style="left:${x}px;top:${y}px">${s === 'yes' ? 'Áno' : 'Nie'}</span>`;
  for (const e of T.edges) { const A = T.pos[e.p], Bp = T.pos[e.c], ax = ox + A.x, bx = ox + Bp.x, y1 = oy + A.y + A.h, y2 = oy + Bp.y - 2, isq = N[e.p].t === 'q', my = y1 + 26;
    if (isq && Math.abs(ax - bx) > 1) { svg += elbow(ax, y1, bx, y2, my); ex += lab(e.s, (ax + bx) / 2, my); if (!o.exp) ex += `<button class="ezp" data-e="add" data-p="${e.p}" data-s="${e.s}" style="left:${bx}px;top:${(my + 10 + y2) / 2 - 1}px" aria-label="Vložiť krok">+</button>`; }
    else { svg += `<path d="M${ax} ${y1} V${y2}" fill="none" stroke="#b9aa94" stroke-width="1.8"/>`; if (!o.exp) ex += `<button class="ezp" data-e="add" data-p="${e.p}" data-s="${e.s}" style="left:${ax}px;top:${(y1 + y2) / 2 - 2}px" aria-label="Vložiť krok">+</button>`; }
    svg += `<path d="M${bx - 5} ${y2 - 6} L${bx} ${y2 + 1} L${bx + 5} ${y2 - 6}" fill="none" stroke="#b9aa94" stroke-width="1.8"/>`; }
  if (!o.exp) for (const p of T.open) { const A = T.pos[p.p], ax = ox + A.x, bx = ox + p.x, y1 = oy + A.y + A.h, isq = N[p.p].t === 'q', my = y1 + 26, py = oy + p.y + (isq ? 6 : -2);
    if (isq) { svg += elbow(ax, y1, bx, py - 16, my, 1); ex += lab(p.s, (ax + bx) / 2, my); } else svg += `<path d="M${ax} ${y1} V${py - 16}" fill="none" stroke="#b9aa94" stroke-width="1.8" stroke-dasharray="5 5"/>`;
    ex += `<button class="ezp big" data-e="add" data-p="${p.p}" data-s="${p.s}" style="left:${bx}px;top:${py}px" aria-label="Pridať, čo príde ďalej">+</button>`; }
  else for (const p of T.open) if (N[p.p].t === 'q') { const A = T.pos[p.p], ax = ox + A.x, bx = ox + p.x, y1 = oy + A.y + A.h, my = y1 + 26; svg += elbow(ax, y1, bx, my + 34, my, 1); ex += lab(p.s, (ax + bx) / 2, my); }
  const sv = st.querySelector('.ezl'); sv.setAttribute('width', W); sv.setAttribute('height', Hh); sv.innerHTML = svg; st.insertAdjacentHTML('beforeend', ex);
  return { w: W, h: Hh };
}
function drawMail(anchorId) {
  const st = $('ezstage'), sc = $('ezsc'), M = S.m, first = !st.classList.contains('ez-mail'); let a0 = null;
  if (!first && anchorId) { const e = $('ezn-' + anchorId); if (e) a0 = e.getBoundingClientRect(); }
  st.className = 'ez-stage ez-mail'; renderMail(st, M.mail, { sel: S.pop && S.pop.node, minW: sc.clientWidth / S.zoom, minH: sc.clientHeight / S.zoom });
  if (first) { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; sc.scrollTop = 0; }
  else if (a0) { const e = $('ezn-' + anchorId); if (e) { const b = e.getBoundingClientRect(); sc.scrollLeft += b.left - a0.left; sc.scrollTop += b.top - a0.top; } }
}
function parentOf(id) { const N = S.m.mail.n; for (const p in N) for (const k of kidsOf(N[p])) if (k[1] === id) return [p, k[0]]; return null; }
function openMenu(btn) {
  const p = btn.dataset.p, s = btn.dataset.s, N = S.m.mail.n, has = !!(N[p] && N[p][s] && N[N[p][s]]);
  const it = (k, d, cls, n, e) => `<button class="ez-mi" data-e="ins" data-k="${k}"><span class="d ${cls}">${d}</span>${n}<em>${e}</em></button>`;
  popup(`<h4>${has ? 'Čo sem vložiť?' : 'Čo má prísť ďalej?'}</h4>` + it('mail', IC.mail, 'k', 'E-mail', 'ďalší v poradí') + it('wait', IC.clock, '', 'Čakať', '1 deň, 2 dni…') + Object.keys(QS).map(k => it(k, IC.q, 'q', QS[k], 'Áno / Nie')).join('') + (has ? '' : it('goal', IC.star, 'g', 'Cieľ', 'hovor, Renta plán') + it('end', IC.stop, '', 'Koniec', 'už nepísať')), btn, { cls: 'ez-menu', w: 300, add: { p, s } });
  btn.classList.add('on');
}
function ins(kind) {
  const A = S.pop && S.pop.add; if (!A) return; const N = S.m.mail.n, Pn = N[A.p]; if (!Pn) return closePop(); snap();
  const c = Pn[A.s] && N[Pn[A.s]] ? Pn[A.s] : null, id = uid(); let n;
  if (kind === 'mail') n = { t: 'mail', subj: '', when: Pn.t === 'mail' ? 1 : 0, about: '', cta: '', body: '', next: c };
  else if (kind === 'wait') n = { t: 'wait', days: 1, next: c };
  else if (QS[kind]) n = { t: 'q', q: QS[kind], days: 2, yes: c, no: null };
  else if (kind === 'goal') n = { t: 'goal', text: '' }; else n = { t: 'end', text: '' };
  N[id] = n; Pn[A.s] = id; closePop(); changed(); drawMail(A.p); hint();
  const e = $('ezn-' + id); if (e) { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (kind === 'mail' || kind === 'goal') openCard(id, true); }
}
function delNode(id) {
  const N = S.m.mail.n, n = N[id], pr = parentOf(id); if (!n || !pr) return; snap(); const Pn = N[pr[0]];
  if (n.t === 'q') { const rm = i => { const z = N[i]; if (!z) return; delete N[i]; for (const k of kidsOf(z)) if (k[1]) rm(k[1]); }; rm(id); Pn[pr[1]] = null; } else { Pn[pr[1]] = n.next && N[n.next] ? n.next : null; delete N[id]; }
  closePop(); changed(); drawMail(pr[0]); hint(); toastE(n.t === 'q' ? 'Otázka aj jej vetvy sú zmazané' : 'Zmazané', undo);
}
function chips(f, opts, cur, own) { return `<div class="ez-chips">${opts.map(o => `<button data-e="set" data-f="${f}" data-v="${esc(o[0])}" class="${String(cur) === String(o[0]) && !own ? 'on' : ''}">${esc(o[1])}</button>`).join('')}<button data-e="own" data-f="${f}" class="${own ? 'on' : ''}">iné</button></div>`; }
function cardHtml(id) {
  const n = S.m.mail.n[id], own = (S.pop && S.pop.own) || {}, ft = del => `<div class="ez-ft">${del ? `<button class="ez-del" data-e="del">${IC.trash}${del}</button>` : ''}<span class="sp"></span><button class="ez-btn" data-e="done">Hotovo</button></div>`;
  const F = (lab, inner) => `<div class="ez-f"><label>${lab}</label>${inner}</div>`, D = [1, 2, 3, 7].map(d => [d, d === 7 ? 'týždeň' : dni(d)]);
  const txt = (f, ph) => `<input class="ez-inp" data-f="${f}" value="${esc(n[f] || '')}" placeholder="${ph}" spellcheck="false" autocomplete="off">`;
  const num = f => `<div class="ez-chips" style="margin-top:8px"><input class="ez-inp ez-num" type="number" min="0" max="365" data-f="${f}" value="${+n[f] || 0}" aria-label="Počet dní"><span>dní</span></div>`;
  if (n.t === 'start') return F('Čím to začína', txt('text', 'napr. Prihlásil sa na kurz')) + `<div class="ez-chips" style="margin:-4px 0 14px">${STARTS.map(s => `<button data-e="set" data-f="text" data-v="${esc(s)}" class="${n.text === s ? 'on' : ''}">${s}</button>`).join('')}</div>` + ft('');
  if (n.t === 'wait') { const o = own.days || ![1, 2, 3, 7].includes(n.days); return F('Ako dlho čakať', chips('days', D, n.days, o) + (o ? num('days') : '')) + ft('Zmazať'); }
  if (n.t === 'q') { const oq = own.q || !Object.values(QS).includes(n.q), od = own.days || ![1, 2, 3, 7].includes(n.days);
    return F('Na čo sa pýtame', chips('q', Object.values(QS).map(v => [v, v]), n.q, oq) + (oq ? `<div style="margin-top:8px">${txt('q', 'Vlastná otázka?')}</div>` : '')) + F('Kedy sa pozrieť', chips('days', D.map(d => [d[0], 'po ' + (d[0] === 7 ? 'týždni' : d[0] === 1 ? '1 dni' : d[0] + ' dňoch')]), n.days, od) + (od ? num('days') : '')) + ft('Zmazať otázku aj vetvy'); }
  if (n.t === 'goal') { const o = own.text || (n.text && !GOALS.includes(n.text)); return F('Aký je cieľ', chips('text', GOALS.map(v => [v, v]), n.text, o) + (o ? `<div style="margin-top:8px">${txt('text', 'Vlastný cieľ')}</div>` : '')) + ft('Zmazať'); }
  if (n.t === 'end') { const o = own.text || (n.text && !ENDS.includes(n.text)); return F('Čo sa stane na konci', chips('text', ENDS.map(v => [v, v]), n.text || ENDS[0], o) + (o ? `<div style="margin-top:8px">${txt('text', 'Vlastný koniec')}</div>` : '')) + ft('Zmazať'); }
  const ow = own.when || ![0, 1, 2, 3].includes(n.when), oc = own.cta || (n.cta && !CTAS.includes(n.cta)), body = S.pop && S.pop.body || !!n.body;
  return F('Predmet e-mailu', txt('subj', 'Čo uvidí v schránke')) + F('Kedy príde', chips('when', [[0, 'hneď'], [1, 'o 1 deň'], [2, 'o 2 dni'], [3, 'o 3 dni']], n.when, ow) + (ow ? num('when') : '')) +
    F('O čom je (stačí pár slov)', `<textarea class="ez-inp" data-f="about" rows="2" placeholder="Hlavná myšlienka e-mailu">${esc(n.about || '')}</textarea>`) +
    F('Tlačidlo vedie na', `<div class="ez-chips">${CTAS.map(v => `<button data-e="set" data-f="cta" data-v="${v}" class="${n.cta === v && !oc ? 'on' : ''}">${v}</button>`).join('')}<button data-e="own" data-f="cta" class="${oc ? 'on' : ''}">vlastný odkaz</button><button data-e="set" data-f="cta" data-v="" class="${!n.cta && !oc ? 'on' : ''}">bez tlačidla</button></div>` + (oc ? `<div style="margin-top:8px">${txt('cta', 'Kam má tlačidlo viesť')}</div>` : '')) +
    (body ? F('Celý text e-mailu', `<textarea class="ez-inp" data-f="body" rows="9" placeholder="Napíš e-mail tak, ako ho pošleš.">${esc(n.body || '')}</textarea>`) : '') +
    `<div class="ez-ft"><button class="ez-del" data-e="del">${IC.trash}Zmazať</button>${body ? '' : '<button class="ez-lnk" data-e="body">Napísať celý text →</button>'}<span class="sp"></span><button class="ez-btn" data-e="done">Hotovo</button></div>`;
}
function openCard(id, focus) {
  const e = $('ezn-' + id), n = S.m.mail.n[id]; if (!e || !n) return;
  popup('', e, { cls: 'ez-card' + (n.body ? ' wide' : ''), node: id }); S.pop.el.innerHTML = cardHtml(id); placePop();
  S.root.querySelectorAll('.ezn.sel').forEach(z => z.classList.remove('sel')); e.classList.add('sel');
  if (focus) { const i = S.pop.el.querySelector('input.ez-inp'); if (i) i.focus(); }
}
function reCard(focusF) { const Pp = S.pop; if (!Pp || !Pp.node) return; Pp.el.classList.toggle('wide', !!(Pp.body || S.m.mail.n[Pp.node].body)); Pp.el.innerHTML = cardHtml(Pp.node); placePop(); if (focusF) { const i = Pp.el.querySelector(`.ez-inp[data-f="${focusF}"]`); if (i) { i.focus(); if (i.select && i.type !== 'number') i.setSelectionRange(i.value.length, i.value.length); } } }
function applyTpl(k) { const T = TPL.find(z => z.k === k); if (!T) return; snap(); const had = S.m.mail && Object.keys(S.m.mail.n).length > 1; S.m.mail = buildTpl(T); S.m.mode = 'mail'; closeModal(); closePop(); const st = $('ezstage'); st.className = 'ez-stage'; changed(); draw(); if (had) toastE('Pavúk „' + T.n + '“ nahradil pôvodný', undo); }
function openTpls(f) {
  f = f || ''; modal(`<div class="ez-mh"><h2>Hotové pavúky</h2><span>Klikni a celý sa položí na tabuľu. Potom ho meníš, ako chceš.</span></div>
  <div class="ez-chips" style="margin:16px 0 18px">${TF.map(z => `<button data-e="tf" data-k="${z[0]}" class="${f === z[0] ? 'on' : ''}">${z[1]}</button>`).join('')}</div>
  <div class="ez-mb"><div class="ez-grid">${TPL.filter(T => !f || T.f === f).map(T => `<button class="ez-t" data-e="tpl" data-k="${T.k}"><div class="ez-tw">${miniSvg(buildTpl(T), 230, 118)}</div><b>${T.n}</b><s>${T.d}</s></button>`).join('')}</div></div>`, 'tpls');
}

/* ================= web ================= */
function partHtml(p, i, n) {
  const s = SEC[p.k], c = { dark: isDark(p), t: (k, ph, ml) => `<span class="ztx" data-t="${k}" data-ml="${ml ? 1 : ''}" data-ph="${esc(ph)}" contenteditable="plaintext-only" spellcheck="false">${esc(p.t[k] || '')}</span>` };
  return `<div class="zw${i ? '' : ' zfirst'}${i === n - 1 ? ' zlast' : ''}${S.sel === p.id ? ' sel' : ''}" data-id="${p.id}"><div class="zs${c.dark ? ' dk' : ''}${s.sm ? ' sm' : ''}">${s.h(c)}</div></div>`;
}
function drawWeb(keepScroll) {
  const st = $('ezstage'), sc = $('ezsc'), Wb = S.m.web, first = !st.classList.contains('ez-web'), y = sc.scrollTop; st.className = 'ez-stage ez-web'; st.style.cssText = '';
  const plus = (i, end) => `<div class="zplus${end ? ' end' : ''}"><button class="ezp${end ? ' big' : ''}" data-e="wadd" data-i="${i}" aria-label="Pridať časť">+</button></div>`;
  st.innerHTML = `<div class="ez-page" id="ezpage">` + (Wb.parts.length ? `<div class="ez-url"><span class="ztx" data-t="@url" data-ph="adresa stránky, napr. jsmentor.sk/…" contenteditable="plaintext-only" spellcheck="false">${esc(Wb.url || '')}</span></div>` + Wb.parts.map((p, i) => partHtml(p, i, Wb.parts.length) + plus(i + 1, i === Wb.parts.length - 1)).join('')
    : `<div class="ez-empty"><h2>Začni titulkou</h2><p>To prvé, čo človek na stránke uvidí. Ostatné časti pridáš pod ňu.</p><button class="ez-btn g" data-e="hero">Vybrať titulku</button></div>`) + `</div>`;
  if (first && !keepScroll) { sc.scrollTop = 0; sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2; } else sc.scrollTop = y; toolbar();
}
function toolbar() {
  S.root.querySelectorAll('.ez-tb').forEach(e => e.remove()); const Wb = S.m.web; if (!Wb || !S.sel) return; const i = Wb.parts.findIndex(p => p.id === S.sel), w = i >= 0 && S.root.querySelector(`.zw[data-id="${S.sel}"]`); if (!w) return;
  const p = Wb.parts[i], hero = i === 0;
  w.insertAdjacentHTML('beforeend', `<div class="ez-tb"><button data-e="w-alt" style="background:#efe7d8">${hero ? 'Iná titulka' : 'Rozloženie'}</button><button data-e="w-dark">${isDark(p) ? 'Svetlá' : 'Tmavá'}</button>` + (hero ? '' : `<button data-e="w-up" ${i < 2 ? 'disabled' : ''} title="Posunúť vyššie" aria-label="Posunúť vyššie">${IC.up}</button><button data-e="w-down" ${i === Wb.parts.length - 1 ? 'disabled' : ''} title="Posunúť nižšie" aria-label="Posunúť nižšie">${IC.down}</button><button data-e="w-dup" title="Zdvojiť" aria-label="Zdvojiť">${IC.dup}</button><button class="r" data-e="w-del" title="Zmazať" aria-label="Zmazať">${IC.x}</button>`) + `</div>`);
}
function selPart(id) { if (S.sel === id) return; S.sel = id; S.root.querySelectorAll('.zw.sel').forEach(e => e.classList.remove('sel')); const w = id && S.root.querySelector(`.zw[data-id="${id}"]`); if (w) w.classList.add('sel'); toolbar(); }
function openHero(f, dark, replace) {
  S.g = { type: 'hero', f: f || '', dark: dark == null ? null : dark, replace: !!replace }; const G0 = S.g;
  modal(`<div class="ez-mh"><h2>Vyber si titulku</h2><span>To prvé, čo človek uvidí. Texty a fotky doplníš priamo na stránke.</span></div>
  <div class="ez-chips" style="margin:16px 0 18px">${HF.map(z => `<button data-e="hf" data-k="${z[0]}" class="${G0.f === z[0] ? 'on' : ''}">${z[1]}</button>`).join('')}<span style="margin-left:auto"></span><button data-e="hd" data-k="1" class="${G0.dark === true ? 'on' : ''}">Tmavá</button><button data-e="hd" data-k="0" class="${G0.dark === false ? 'on' : ''}">Svetlá</button></div>
  <div class="ez-mb"><div class="ez-grid">${Object.values(SEC).filter(s => s.cat === 'hero' && (!G0.f || s.tags.includes(G0.f))).map(s => `<button class="ez-t" data-e="usehero" data-k="${s.k}">${secThumb(s.k, G0.dark == null ? s.dk : G0.dark)}<b>${s.n}</b><s>${s.d}</s></button>`).join('')}</div></div>`, 'hero');
}
function openLib(at, cat, replaceId) {
  const Wb = S.m.web, prev = replaceId ? null : Wb.parts[at - 1], pc = prev && SEC[prev.k].cat, nx = pc && NEXT[pc]; cat = cat || (nx && nx[0]) || 'dokaz'; S.g = { type: 'lib', at, cat, replaceId };
  const cnt = k => Object.values(SEC).filter(s => s.cat === k).length;
  modal(`<div class="ez-mh"><h2>${replaceId ? 'Vyber iné rozloženie' : 'Čo pridať?'}</h2><span>${replaceId ? 'Texty, ktoré si už napísal, ostanú.' : 'Klikni na časť a položí sa na stránku.'}</span></div>
  <div class="ez-lib"><div class="ez-cats">${CATS.map(z => `<button class="ez-cat${z[0] === cat ? ' on' : ''}" data-e="cat" data-k="${z[0]}">${z[1]}<em>${cnt(z[0])}</em></button>`).join('')}${nx && !replaceId ? `<div class="ez-tip">Ďalšia v poradí býva <b>${CATN[nx[0]]}</b>: ${nx[1]}.</div>` : ''}</div>
  <div class="ez-mb" style="margin-top:0"><div class="ez-grid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px">${Object.values(SEC).filter(s => s.cat === cat).map(s => `<button class="ez-t" data-e="usesec" data-k="${s.k}">${secThumb(s.k, s.dk)}<b>${s.n}</b></button>`).join('')}</div></div></div>`, 'lib');
}
function useHero(k) { const Wb = S.m.web, G0 = S.g || {}; snap(); const d = G0.dark == null ? undefined : G0.dark; if (Wb.parts.length) { Wb.parts[0].k = k; if (d !== undefined) Wb.parts[0].dark = d; else delete Wb.parts[0].dark; S.sel = Wb.parts[0].id; } else { const p = { id: uid(), k, t: {} }; if (d !== undefined) p.dark = d; Wb.parts.push(p); S.sel = p.id; } closeModal(); changed(); drawWeb(); hint(); $('ezsc').scrollTop = 0; }
function useSec(k) { const Wb = S.m.web, G0 = S.g; if (!G0) return; snap(); let id; if (G0.replaceId) { const p = Wb.parts.find(z => z.id === G0.replaceId); if (p) { p.k = k; delete p.dark; id = p.id; } } else { const p = { id: uid(), k, t: {} }; Wb.parts.splice(Math.min(G0.at, Wb.parts.length), 0, p); id = p.id; } S.sel = id; closeModal(); changed(); drawWeb(true); hint(); const w = S.root.querySelector(`.zw[data-id="${id}"]`); if (w) w.scrollIntoView({ block: 'center' }); }
function wAct(a) {
  const Wb = S.m.web, i = Wb.parts.findIndex(p => p.id === S.sel); if (i < 0) return; const p = Wb.parts[i];
  if (a === 'w-alt') return i === 0 ? openHero('', p.dark == null ? null : !!p.dark, true) : openLib(i, SEC[p.k].cat, p.id);
  snap();
  if (a === 'w-dark') p.dark = !isDark(p);
  else if (a === 'w-up' && i > 1) { Wb.parts.splice(i, 1); Wb.parts.splice(i - 1, 0, p); }
  else if (a === 'w-down' && i > 0 && i < Wb.parts.length - 1) { Wb.parts.splice(i, 1); Wb.parts.splice(i + 1, 0, p); }
  else if (a === 'w-dup' && i > 0) { const c = JSON.parse(JSON.stringify(p)); c.id = uid(); Wb.parts.splice(i + 1, 0, c); S.sel = c.id; }
  else if (a === 'w-del' && i > 0) { Wb.parts.splice(i, 1); S.sel = null; toastE('Časť „' + SEC[p.k].n + '“ zmazaná', undo); }
  changed(); drawWeb(true); hint(); const w = S.sel && S.root.querySelector(`.zw[data-id="${S.sel}"]`); if (w && a !== 'w-dark') w.scrollIntoView({ block: 'nearest' });
}
function applyWpre(i) { const p = WPRE[i]; if (!p) return; snap(); S.m.web = { url: '', parts: p[1].map(k => ({ id: uid(), k, t: {} })) }; S.m.mode = 'web'; S.sel = null; closeModal(); $('ezstage').className = 'ez-stage'; changed(); draw(); }

/* ================= okienka ================= */
function popup(html, anchor, o) { closePop(); const el = document.createElement('div'); el.className = 'ez-pop ' + (o.cls || ''); if (o.w) el.style.width = o.w + 'px'; el.innerHTML = html; S.root.appendChild(el); S.pop = Object.assign({ el, anchor }, o); placePop(); }
function placePop() {
  const Pp = S.pop; if (!Pp) return; let a = Pp.anchor; if (Pp.node) a = $('ezn-' + Pp.node) || a; if (!a || !a.isConnected) return; if (innerWidth <= 760) { Pp.el.style.left = Pp.el.style.top = ''; return; }
  const r = a.getBoundingClientRect(), pw = Pp.el.offsetWidth, ph = Pp.el.offsetHeight; let xx = r.right + 16, yy = r.top - 12;
  if (xx + pw > innerWidth - 12) xx = r.left - 16 - pw; if (xx < 12) { xx = Math.max(12, Math.min(innerWidth - pw - 12, r.left + r.width / 2 - pw / 2)); yy = r.bottom + 12; }
  yy = Math.max(12, Math.min(yy, innerHeight - ph - 12)); Pp.el.style.left = xx + 'px'; Pp.el.style.top = yy + 'px';
}
function closePop() { if (!S || !S.pop) return; S.pop.el.remove(); S.pop = null; S.root.querySelectorAll('.ezp.on,.ezn.sel').forEach(e => e.classList.remove('on', 'sel')); }
function modal(html, kind) { closePop(); closeModal(true); const el = document.createElement('div'); el.className = 'ez-ov'; el.dataset.e = 'ov'; el.innerHTML = `<div class="ez-modal" role="dialog" aria-modal="true">${html}<button class="ez-ib ez-mx" data-e="mclose" aria-label="Zavrieť">${IC.x}</button></div>`; S.root.appendChild(el); S.modal = { el, kind }; fitThumbs(el); $('ezhint').hidden = true; }
function closeModal(keepG) { if (!S || !S.modal) return; S.modal.el.remove(); S.modal = null; if (!keepG) S.g = null; hint(); }

/* ================= udalosti ================= */
function onClick(ev) {
  const b = ev.target.closest('[data-e]'), M = S.m; if (!b || !S.root.contains(b)) { if (M.mode === 'web') { const w = ev.target.closest('.zw'); selPart(w ? w.dataset.id : ev.target.closest('.ez-tb') ? S.sel : null); } return; }
  const a = b.dataset.e, k = b.dataset.k;
  if (a === 'ov') { if (ev.target === b) closeModal(); return; }
  if (a === 'mclose') return closeModal();
  if (a === 'back') return S.o.back();
  if (a === 'undo') return undo();
  if (a === 'tundo') { $('eztoast').hidden = true; return undo(); }
  if (a === 'send') return void send();
  if (a === 'zin' || a === 'zout' || a === 'z100') return setZoom(a === 'z100' ? 1 : S.zoom * (a === 'zin' ? 1.2 : 1 / 1.2));
  if (a === 'pick') { if (k === 'free') return S.o.toFree(); snap(); setMode(k); return; }
  if (a === 'mode') { if (M.mode !== k) setMode(k); return; }
  if (a === 'tpls') return openTpls('');
  if (a === 'tf') return openTpls(k);
  if (a === 'tpl') return applyTpl(k);
  if (a === 'wpre') return applyWpre(+k);
  if (a === 'add') { if (S.pop && S.pop.anchor === b) return closePop(); return openMenu(b); }
  if (a === 'ins') return ins(k);
  if (a === 'node') { if (S.pop && S.pop.node === b.dataset.id) return closePop(); return openCard(b.dataset.id, true); }
  if (a === 'done') return closePop();
  if (a === 'del') return delNode(S.pop.node);
  if (a === 'body') { S.pop.body = true; reCard('body'); return; }
  if (a === 'set' || a === 'own') { const Pp = S.pop; if (!Pp || !Pp.node) return; const n = M.mail.n[Pp.node], f = b.dataset.f; snap(); Pp.own = Pp.own || {};
    if (a === 'own') { Pp.own[f] = true; if (f === 'q' || f === 'text' || f === 'cta') n[f] = (f === 'q' ? Object.values(QS) : f === 'cta' ? CTAS : n.t === 'goal' ? GOALS : ENDS).includes(n[f]) ? '' : n[f]; }
    else { Pp.own[f] = false; const v = b.dataset.v; n[f] = f === 'days' || f === 'when' ? +v : v; }
    changed(); drawMail(Pp.node); reCard(a === 'own' ? f : null); return; }
  if (a === 'hero') return openHero('', null);
  if (a === 'hf') return openHero(k, S.g && S.g.dark, S.g && S.g.replace);
  if (a === 'hd') { const d = k === '1'; return openHero(S.g && S.g.f, S.g && S.g.dark === d ? null : d, S.g && S.g.replace); }
  if (a === 'usehero') return useHero(k);
  if (a === 'wadd') return openLib(+b.dataset.i);
  if (a === 'cat') return openLib(S.g.at, k, S.g.replaceId);
  if (a === 'usesec') return useSec(k);
  if (a.startsWith('w-')) return wAct(a);
}
function setMode(k) { const M = S.m; M.mode = k; if (k === 'mail' && !M.mail) M.mail = newMail(); if (k === 'web' && !M.web) M.web = { url: '', parts: [] }; S.sel = null; closePop(); closeModal(); $('ezstage').className = 'ez-stage'; changed(); draw(); if (k === 'web' && !M.web.parts.length) openHero('', null); }
function onInput(ev) {
  const t = ev.target, M = S.m;
  if (t.classList.contains('ztx') && t.dataset.t) { const w = t.closest('.zw'), v = t.innerText.replace(/\n+$/, ''); if (!v.trim() && t.innerHTML) t.innerHTML = ''; if (S.snapEl !== t) { S.snapEl = t; snap(); }
    if (t.dataset.t === '@url') M.web.url = v.trim(); else if (w) { const p = M.web.parts.find(z => z.id === w.dataset.id); if (p) { if (v.trim()) p.t[t.dataset.t] = v; else delete p.t[t.dataset.t]; } } return changed(); }
  const f = t.dataset.f; if (!f) return;
  if (f === 'name') { clearTimeout(S.nameT); S.nameT = setTimeout(() => S && S.o.rename($('ezname').value.trim()), 300); return; }
  const Pp = S.pop; if (!Pp || !Pp.node) return; const n = M.mail.n[Pp.node]; if (!n) return; if (S.snapEl !== t) { S.snapEl = t; snap(); }
  n[f] = t.type === 'number' ? Math.max(0, Math.min(365, Math.round(+t.value || 0))) : t.value; changed(); drawMail(Pp.node); placePop();
}
function onKey(ev) {
  if (!S) return; const t = ev.target, wr = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  if (ev.key === 'Escape') { if (S.pop) { closePop(); ev.preventDefault(); } else if (S.modal) { closeModal(); ev.preventDefault(); } else if (wr) t.blur(); else if (S.sel) selPart(null); return; }
  if (ev.key === 'Enter' && wr) { if (t.classList.contains('ztx') && !t.dataset.ml) { ev.preventDefault(); t.blur(); } else if (t.tagName === 'INPUT' && t.classList.contains('ez-inp')) { ev.preventDefault(); closePop(); } else if (t.id === 'ezname') t.blur(); return; }
  if ((ev.key === 'Enter' || ev.key === ' ') && t.classList && t.classList.contains('ezn')) { ev.preventDefault(); openCard(t.dataset.id, true); return; }
  if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z' && !wr) { ev.preventDefault(); undo(); }
}
function setZoom(z, cx, cy) { const sc = $('ezsc'), z0 = S.zoom; z = Math.max(.4, Math.min(1.6, z)); if (Math.abs(z - 1) < .04) z = 1; if (z === z0) return; const r = sc.getBoundingClientRect(); cx = cx == null ? r.width / 2 : cx - r.left; cy = cy == null ? r.height / 2 : cy - r.top; const px = (sc.scrollLeft + cx) / z0, py = (sc.scrollTop + cy) / z0; S.zoom = z; closePop(); draw(); sc.scrollLeft = px * z - cx; sc.scrollTop = py * z - cy; }

/* ================= Poslať Claudovi: PNG s tabuľou vnútri ================= */
function outline(M) {
  let o = ''; if (M.mail && Object.keys(M.mail.n).length > 1) { o += 'MAILING\n'; const N = M.mail.n, num = mailNums(M.mail), go = (id, d, pre) => { const n = N[id]; if (!n) return; const pad = '  '.repeat(d) + (pre || '');
      if (n.t === 'start') o += pad + 'ŠTART: ' + (n.text || '?') + '\n'; else if (n.t === 'mail') o += pad + 'E-mail ' + num[id] + ' (' + whenTxt(n.when) + '): ' + (n.subj || 'bez predmetu') + (n.about ? ' | o čom: ' + n.about : '') + (n.cta ? ' | tlačidlo: ' + n.cta : '') + (n.body ? '\n' + '  '.repeat(d + 1) + 'TEXT: ' + n.body.replace(/\n/g, '\n' + '  '.repeat(d + 2)) : '') + '\n';
      else if (n.t === 'wait') o += pad + 'čakať ' + dni(n.days || 1) + '\n'; else if (n.t === 'q') { o += pad + 'OTÁZKA: ' + n.q + ' (pozrieť ' + poDnoch(n.days || 1) + ')\n'; if (n.yes) go(n.yes, d + 1, 'ÁNO → '); else o += '  '.repeat(d + 1) + 'ÁNO → (nič)\n'; if (n.no) go(n.no, d + 1, 'NIE → '); else o += '  '.repeat(d + 1) + 'NIE → (nič)\n'; return; }
      else if (n.t === 'goal') o += pad + 'CIEĽ: ' + (n.text || '?') + '\n'; else o += pad + 'KONIEC: ' + (n.text || 'už nepísať') + '\n'; if (n.next) go(n.next, d + (pre ? 1 : 0)); }; go(M.mail.root, 0); }
  if (M.web && M.web.parts.length) { o += (o ? '\n' : '') + 'WEB' + (M.web.url ? ' (' + M.web.url + ')' : '') + '\n'; M.web.parts.forEach((p, i) => { const s = SEC[p.k]; o += (i + 1) + '. ' + (i ? CATN[s.cat] + ': ' : 'Titulka: ') + s.n + ' [' + (isDark(p) ? 'tmavá' : 'svetlá') + ']\n'; for (const k in p.t) o += '     ' + k + ': ' + String(p.t[k]).replace(/\n/g, ' / ') + '\n'; }); }
  return o;
}
let fontCss = null;
async function fonts() { if (fontCss != null) return fontCss; const F = [['Matter', 500, '/assets/fonts/matter/Matter-Medium.ttf', 'truetype'], ['Matter', 600, '/assets/fonts/matter/Matter-SemiBold.ttf', 'truetype'], ['Matter', 700, '/assets/fonts/matter/Matter-Bold.ttf', 'truetype'], ['Calvino', 700, '/assets/fonts/calvino/Calvino-Bold.otf', 'opentype']]; let css = '';
  for (const f of F) { try { const b = await (await fetch(f[2])).blob(), u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); css += `@font-face{font-family:${f[0]};font-weight:${f[1]};src:url(${u}) format("${f[3]}")}`; } catch (e) {} } return (fontCss = css); }
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function pngText(u, key, text) { const enc = new TextEncoder(), body = enc.encode(key + '\0' + text.replace(/[^\x20-\x7e]/g, ch => '\\u' + ('000' + ch.charCodeAt(0).toString(16)).slice(-4))), ch = new Uint8Array(12 + body.length), dv = new DataView(ch.buffer); dv.setUint32(0, body.length); ch.set(enc.encode('tEXt'), 4); ch.set(body, 8); let c = 0xffffffff; for (let i = 4; i < 8 + body.length; i++) c = crcT[(c ^ ch[i]) & 255] ^ (c >>> 8); dv.setUint32(8 + body.length, (c ^ 0xffffffff) >>> 0); const end = u.length - 12, o = new Uint8Array(u.length + ch.length); o.set(u.subarray(0, end), 0); o.set(ch, end); o.set(u.subarray(end), end + ch.length); return o; }
async function send() {
  const M = S.m, hasM = M.mail && Object.keys(M.mail.n).length > 1, hasW = M.web && M.web.parts.length; if (!hasM && !hasW) return toastE('Tabuľa je zatiaľ prázdna, nie je čo poslať');
  const btn = $('ezsend'); btn.disabled = true; btn.textContent = 'Pripravujem…'; flush(); let hold = null;
  try {
    const name = ($('ezname').value || S.o.name || 'Tabuľa').trim() || 'Tabuľa', fc = await fonts(); hold = document.createElement('div'); hold.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden'; S.root.appendChild(hold);
    hold.innerHTML = `<div class="ez ezx"><div class="ezx-row">${hasM ? '<div><div class="ezx-t">Mailing</div><div class="ez-stage ez-mail" id="ezxm"></div></div>' : ''}${hasW ? `<div><div class="ezx-t">Web${M.web.url ? ' · ' + esc(M.web.url) : ''}</div><div class="ez-page">${M.web.parts.map((p, i) => partHtml(p, i, M.web.parts.length)).join('')}</div></div>` : ''}</div></div>`;
    const X = hold.firstElementChild; X.querySelectorAll('.zw.sel').forEach(e => e.classList.remove('sel')); X.querySelectorAll('[contenteditable]').forEach(e => e.removeAttribute('contenteditable'));
    if (hasM) { const st = X.querySelector('#ezxm'); const ids = []; renderMail(st, M.mail, { exp: true }); st.querySelectorAll('[id]').forEach(e => { ids.push(e); }); ids.forEach(e => e.removeAttribute('id')); st.removeAttribute('id'); }
    const w = Math.ceil(X.offsetWidth), h = Math.ceil(X.offsetHeight), stl = document.createElement('style'); stl.textContent = fc + CSS; X.insertBefore(stl, X.firstChild); X.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); X.style.cssText = 'width:' + w + 'px;height:' + h + 'px';
    const xml = new XMLSerializer().serializeToString(X), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">${xml}</foreignObject></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode(); await new Promise(r => setTimeout(r, 350));
    const sc = Math.min(2, 7600 / w, 7600 / h, Math.sqrt(36e6 / (w * h))), cv = document.createElement('canvas'); cv.width = Math.round(w * sc); cv.height = Math.round(h * sc); const cx = cv.getContext('2d'); cx.fillStyle = '#f8f5ef'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('png')), 'image/png')), u = new Uint8Array(await blob.arrayBuffer());
    const out = pngText(u, 'jsmentor-easy', JSON.stringify({ v: 1, name, outline: outline(M), model: M })), a = document.createElement('a'), url = URL.createObjectURL(new Blob([out], { type: 'image/png' }));
    a.href = url; a.download = name.replace(/[\\/:*?"<>|]+/g, ' ').trim() + ' pre Clauda.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    toastE('Stiahnuté do Stiahnutých. Napíš Claudovi „hotovo“.');
  } catch (e) { console.error(e); toastE('Obrázok sa nepodarilo pripraviť, skús to znova'); }
  if (hold) hold.remove(); if (S) { btn.disabled = false; btn.textContent = 'Poslať Claudovi'; }
}

/* ================= pripojenie ================= */
function mount(o) {
  unmount(); if (!$('ez-css')) { const s = document.createElement('style'); s.id = 'ez-css'; s.textContent = CSS; document.head.appendChild(s); }
  const root = document.createElement('div'); root.className = 'ez'; root.id = 'ez';
  root.innerHTML = `<div class="ez-sc" id="ezsc"><div class="ez-stage" id="ezstage"></div></div><div class="ez-bar ez-tl" id="eztl"></div>
  <div class="ez-bar ez-tr"><span id="ezstat">Uložené</span><button class="ez-ib" id="ezundo" data-e="undo" title="Späť o krok  ⌘Z" aria-label="Späť o krok" disabled>${IC.undo}</button><button class="ez-btn" id="ezsend" data-e="send">Poslať Claudovi</button></div>
  <div class="ez-bar ez-zoom" id="ezzoom"><button class="ez-ib" data-e="zout" aria-label="Oddialiť">−</button><button data-e="z100" aria-label="Priblíženie 100 %"><span id="ezpct">100 %</span></button><button class="ez-ib" data-e="zin" aria-label="Priblížiť">+</button></div><div class="ez-hint" id="ezhint"></div><div class="ez-toast" id="eztoast" role="status" hidden></div>`;
  document.body.appendChild(root); S = { o, m: clean(o.data), root, undo: [], zoom: 1, sel: null, pop: null, modal: null, g: null, dirty: false };
  const sc = $('ezsc'); root.addEventListener('click', onClick); root.addEventListener('input', onInput);
  root.addEventListener('focusin', e => { const t = e.target; if (t.classList && t.classList.contains('ztx')) { const w = t.closest('.zw'); if (w) selPart(w.dataset.id); } });
  root.addEventListener('focusout', e => { if (S && S.snapEl === e.target) S.snapEl = null; });
  root.addEventListener('paste', e => { const t = e.target; if (t.classList && t.classList.contains('ztx')) { e.preventDefault(); let s = (e.clipboardData || window.clipboardData).getData('text') || ''; if (!t.dataset.ml) s = s.replace(/\s*\n\s*/g, ' '); document.execCommand('insertText', false, s); } });
  root.addEventListener('pointerdown', e => { if (S.pop && !S.pop.el.contains(e.target) && !(e.target.closest && e.target.closest('[data-e="add"],[data-e="node"]'))) closePop();
    if (e.button === 0 && (e.target === sc || e.target.id === 'ezstage') && e.pointerType === 'mouse') { const p = { x: e.clientX, y: e.clientY, l: sc.scrollLeft, t: sc.scrollTop }; const mv = z => { sc.scrollLeft = p.l - (z.clientX - p.x); sc.scrollTop = p.t - (z.clientY - p.y); sc.classList.add('ezpan'); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); sc.classList.remove('ezpan'); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); } });
  sc.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(S.zoom * Math.exp(-e.deltaY * .006), e.clientX, e.clientY); } }, { passive: false });
  sc.addEventListener('scroll', () => { if (S && S.pop) placePop(); }, { passive: true });
  S.onKey = onKey; S.onRs = () => { if (!S) return; if (S.m.mode === 'mail') drawMail(); else if (S.m.mode === 'web') $('ezsc').style.setProperty('--z', innerWidth <= 760 ? Math.min(S.zoom, (innerWidth - 4) / 640) : S.zoom); placePop(); if (S.modal) fitThumbs(S.modal.el); }; S.onHide = () => flush();
  addEventListener('keydown', S.onKey); addEventListener('resize', S.onRs); addEventListener('pagehide', S.onHide); document.addEventListener('visibilitychange', S.onHide);
  draw(); if (S.m.mode === 'web' && !S.m.web.parts.length) openHero('', null);
}
function unmount() { if (!S) return; flush(); removeEventListener('keydown', S.onKey); removeEventListener('resize', S.onRs); removeEventListener('pagehide', S.onHide); document.removeEventListener('visibilitychange', S.onHide); clearTimeout(S.nameT); clearTimeout(S.tT); S.root.remove(); S = null; }
window.xEasy = { mount, unmount, _dbg: () => S, counts: () => ({ heroes: Object.values(SEC).filter(s => s.cat === 'hero').length, parts: Object.values(SEC).filter(s => s.cat !== 'hero').length, spiders: TPL.length }) };
})();
