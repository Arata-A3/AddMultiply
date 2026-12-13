// 動作確認: 小さな HTTP サーバーとヘッドレス Chrome（DevTools プロトコル）で画面を動かす。
// 使い方: node tests/run.mjs   画面写真は tests/out/ に出る。
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tests', 'out');
mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = join(ROOT, p);
    if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;
const URL0 = BASE + 'index.html?nosw';

const port = 9300 + Math.floor(Math.random() * 500);
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'am-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 60; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (targets.length) break; } catch { }
    await sleep(200);
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const waits = new Map(); const errors = [];
ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; waits.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
async function ev(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error');
    return r.result.result.value;
}
async function size(w, h) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 800 }); }
async function open(url = URL0, wait = 1200) { await send('Page.navigate', { url }); await sleep(wait); }
async function blank() { await send('Page.navigate', { url: 'about:blank' }); await sleep(200); }
// ページのスクリプトより先に入れておく処理（セーブを仕込む・消す）
let preId = null;
async function pre(code) {
    if (preId) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: preId });
    preId = code ? (await send('Page.addScriptToEvaluateOnNewDocument', { source: code })).result.identifier : null;
}
const clearCode = `if (location.href.startsWith('${BASE}') && !sessionStorage.getItem('cleared')) { sessionStorage.setItem('cleared', '1'); localStorage.clear(); indexedDB.deleteDatabase('addmultiply'); }`;
async function fresh() { await blank(); await send('Network.clearBrowserCookies'); await pre(null); await open(BASE + 'version.json', 200); await ev(`localStorage.clear(); sessionStorage.clear(); new Promise(r => { const q = indexedDB.deleteDatabase('addmultiply'); q.onsuccess = q.onerror = q.onblocked = () => r(1); })`); await blank(); }
async function click(sel) {
    const p = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({block:'center'}); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    if (!p) throw new Error('見つからない: ' + sel);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
    await sleep(60);
}
async function shot(name) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64'));
}

let pass = 0, fail = 0;
function check(name, ok, detail = '') { if (ok) { pass++; console.log('  ok  ' + name); } else { fail++; console.log('  NG  ' + name + ' ' + detail); } }

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
await size(390, 844);

// 1. 初めて開く
console.log('初めて開く');
await fresh();
await open();
check('エラーが出ない', errors.length === 0, errors.join(' | '));
check('版の表示', (await ev(`document.getElementById('version').textContent`)) === 'v' + /APP_VERSION\s*=\s*'([^']+)'/.exec(readFileSync(join(ROOT, 'js/app.js'), 'utf8'))[1]);
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const appVer = /APP_VERSION\s*=\s*'([^']+)'/.exec(readFileSync(join(ROOT, 'js/app.js'), 'utf8'))[1];
const vers = [...html.matchAll(/\?v=([\d.]+)/g)].map((m) => m[1]);
check('読み込みの ?v= が APP_VERSION と同じ', vers.length >= 6 && vers.every((v) => v === appVer), vers.join(','));
const vj = JSON.parse(readFileSync(join(ROOT, 'version.json'), 'utf8'));
check('version.json と APP_VERSION が同じ', vj.version === appVer && vj.history[0].version === appVer);
const swCache = /CACHE = '([^']+)'/.exec(readFileSync(join(ROOT, 'sw.js'), 'utf8'))[1];
check('sw.js の保存名が版と同じ', swCache === 'addmultiply-v' + appVer, swCache);
check('はじめは演算のタブが出ていない', await ev(`document.querySelector('[data-tab=calc]').hidden`));
check('案内が出る', (await ev(`document.getElementById('guide-text').textContent`)).length > 5);
check('案内ははじめ閉じている', await ev(`!document.getElementById('guide').classList.contains('open') && getComputedStyle(document.getElementById('guide-text')).display === 'none'`));
await click('#guide');
check('ヒントを押すと案内が開く', await ev(`document.getElementById('guide').classList.contains('open') && getComputedStyle(document.getElementById('guide-text')).display !== 'none'`));
await shot('390x844-hint');
// 数が 1e9 に届くと、演算の説明が開く
await ev(`__am.s.n = AM.D('2e9'); __am.step()`);
await sleep(300);
check('段が開いたら説明を出す', await ev(`document.getElementById('dlg-layer').open && /星のかけら/.test(document.getElementById('layer-title').textContent)`));
await sleep(450);
await shot('390x844-layer');
await click('#layer-close');
check('説明を閉じられる', !(await ev(`document.getElementById('dlg-layer').open`)));
check('案内が演算に進むのを勧める', /星のかけらに換え/.test(await ev(`document.getElementById('guide-text').textContent`)));
await ev(`__am.s = AM.fromSave(JSON.parse(JSON.stringify(AM.makeDefault()))); __am.render(true)`);

// 2. 倍率: レベルアップの候補を選ぶ
console.log('倍率');
await ev(`__am.s.n = AM.D(1000); __am.s.offers = [{ t: 'add', i: 1 }, { t: 'cheap' }, { t: 'all' }]; __am.render(true)`);
check('候補が 3 つ出る', (await ev(`[...document.querySelectorAll('#offers .offer')].filter(e => !e.hidden).length`)) === 3);
check('候補に中身と出やすさが出る', /B \+1/.test(await ev(`document.querySelector('#offers .offer').textContent`)) && /よく出る/.test(await ev(`document.querySelector('#offers .offer').textContent`)));
check('候補に効き目の数字は出ない', !/×/.test(await ev(`document.getElementById('offers').textContent`)));
await click('#offers .offer:nth-child(1)');
check('候補を選ぶと B が上がる', (await ev(`__am.s.nums[1].v.toNumber()`)) === 2 && (await ev(`__am.s.grown`)) === 1);
check('選ぶと新しい候補が出る', (await ev(`__am.s.offers.length`)) === 3);
await sleep(150);
await shot('390x844-float');
check('選ぶと伸びた分が浮かぶ', /毎秒 ×/.test(await ev(`[...document.querySelectorAll('.float')].map(e => e.textContent).join(' ')`)));
check('値段はどの候補も同じで、選ぶたびに上がる', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); const c0 = AM.growCost(s); s.offers = [{ t: 'add', i: 0 }, { t: 'add', i: 1 }, { t: 'all' }]; AM.pick(s, 0); const c1 = AM.growCost(s); s.offers = [{ t: 'all' }, { t: 'add', i: 1 }, { t: 'add', i: 0 }]; AM.pick(s, 0); return c1.gt(c0) && AM.growCost(s).gt(c1); })()`));
check('値段が半分の候補で、3 回だけ値段が半分になる', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e9); s.offers = [{ t: 'cheap' }, { t: 'add', i: 0 }, { t: 'add', i: 1 }]; AM.pick(s, 0); const full = AM.D(5).mul(AM.D(AM.growRate(s)).pow(s.grown)); const ok = AM.growCost(s).eq(full.mul(0.5)); for (let i = 0; i < 3; i++) { s.offers[0] = { t: 'add', i: 0 }; AM.pick(s, 0); } return ok && s.cheap === 0 && AM.growCost(s).eq(AM.D(5).mul(AM.D(AM.growRate(s)).pow(s.grown))); })()`));
check('いちばん小さい倍率の候補は、小さいものを上げる', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); s.nums[0].v = AM.D(5); s.offers = [{ t: 'low' }, { t: 'add', i: 0 }, { t: 'all' }]; AM.pick(s, 0); return s.nums[1].v.eq(3) && s.nums[0].v.eq(5); })()`));
check('おまかせは小さい倍率を上げる候補を選ぶ', await ev(`(() => { const s = AM.makeDefault(); s.nums[0].v = AM.D(5); s.offers = [{ t: 'add', i: 0 }, { t: 'add', i: 1 }, { t: 'cheap' }]; return AM.bestOffer(s) === 1; })()`));
check('C〜F は決まった回数まで候補に出ない', await ev(`(() => { const s = AM.makeDefault(); for (let i = 0; i < 300; i++) { AM.rollOffers(s); if (s.offers.some(o => o.t === 'open')) return false; } return true; })()`));
check('出始めてしばらくすると、C を追加の候補が必ず出る', await ev(`(() => { const s = AM.makeDefault(); s.grown = 40; AM.rollOffers(s); return s.offers.some(o => o.t === 'open'); })()`));
check('2 つを上げる候補は両方を上げる', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); s.offers = [{ t: 'two', i: 0, j: 1 }, { t: 'add', i: 0 }, { t: 'all' }]; AM.pick(s, 0); return s.nums[0].v.eq(2) && s.nums[1].v.eq(2); })()`));
check('どれかの候補は、どれか 1 つを +3 する', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); s.offers = [{ t: 'luck' }, { t: 'add', i: 0 }, { t: 'all' }]; AM.pick(s, 0); return s.nums[0].v.add(s.nums[1].v).eq(5); })()`));
check('エネルギーの候補は払った 2 倍が戻る', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(100); s.offers = [{ t: 'gift' }, { t: 'add', i: 0 }, { t: 'all' }]; const c = AM.growCost(s); AM.pick(s, 0); return s.n.eq(AM.D(100).add(c)); })()`));
check('2 回分の候補で、次の候補が 2 回効き、重ねると 4 回', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); s.offers = [{ t: 'dbl' }, { t: 'add', i: 0 }, { t: 'all' }]; AM.pick(s, 0); const t2 = s.times; s.offers = [{ t: 'dbl' }, { t: 'add', i: 0 }, { t: 'all' }]; AM.pick(s, 0); const t4 = s.times; const a0 = s.nums[0].v.toNumber(); s.offers = [{ t: 'add', i: 0 }, { t: 'all' }, { t: 'cheap' }]; AM.pick(s, 0); return t2 === 2 && t4 === 4 && s.nums[0].v.toNumber() === a0 + 4 && s.times === 1; })()`));
check('もう一度の候補で、さっきの候補がもう一度効く', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); s.offers = [{ t: 'add', i: 1 }, { t: 'all' }, { t: 'cheap' }]; AM.pick(s, 0); const b = s.nums[1].v.toNumber(); s.offers = [{ t: 'echo' }, { t: 'all' }, { t: 'cheap' }]; AM.pick(s, 0); return s.nums[1].v.toNumber() === b + 1 && s.last.t === 'add'; })()`));
check('もう一度は、さっきの候補が無いと出ない', await ev(`(() => { for (let k = 0; k < 200; k++) { const s = AM.makeDefault(); if (s.offers.some((o) => o.t === 'echo')) return false; } return true; })()`));
check('上げ幅アップで上げる量が増え、最初に戻すと消える', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(1e6); const st0 = AM.runStep(s).toNumber(); s.offers = [{ t: 'grow' }, { t: 'all' }, { t: 'cheap' }]; AM.pick(s, 0); const st1 = AM.runStep(s).toNumber(); const r = AM.fromSave(JSON.parse(JSON.stringify(s))); const kept = r ? Math.abs(AM.runStep(r).toNumber() - st1) < 1e-9 : true; s.n = AM.D('1e30'); AM.prestige(s, 1); return Math.abs(st1 - st0 * (1 + AM.GROW_UP)) < 1e-9 && kept && AM.runStep(s).toNumber() === st0; })()`));
check('段 1: レベルアップを重ねると値段がさらに上がり、換えた回数で先にずれる', await ev(`(() => { const s = AM.makeDefault(); const at = AM.HEAVY1.steps[0]; s.grown = at; const c0 = AM.growCost(s); s.grown = at + 2; const c2 = AM.growCost(s); const r = c2.div(c0).toNumber() / AM.growRate(s) ** 2; s.layers[1].count = 1; const c3 = AM.growCost(s); s.grown = at; const c4 = AM.growCost(s); const r2 = c3.div(c4).toNumber() / AM.growRate(s) ** 2; return Math.abs(r - AM.HEAVY1.rate ** 2) < 1e-6 && Math.abs(r2 - 1) < 1e-6; })()`));
check('重くなる所は何段かあり、重なるほど重い', await ev(`AM.heavy(25, [20, 40], 0) === 5 && AM.heavy(45, [20, 40], 0) === 30 && AM.heavy(45, [20, 40], 20) === 5`));
check('段 4: 上の階は値段が重く、石に換えた回数で軽くなる', await ev(`(() => { const s = AM.makeDefault(); const i = AM.HEAVY4.steps[0] + 1; const a = AM.floorCostAt(s, i).toNumber(); s.layers[3].count = AM.HEAVY4.every; const b = AM.floorCostAt(s, i).toNumber(); return a === AM.FLOORS[i].cost * AM.HEAVY4.rate && b === AM.FLOORS[i].cost; })()`));
check('引き直すと候補が変わり、値段の半分を払う', await ev(`(() => { const s = AM.makeDefault(); s.n = AM.D(100); s.offers = [{ t: 'add', i: 0 }, { t: 'add', i: 0 }, { t: 'add', i: 0 }]; const c = AM.rerollCost(s); AM.reroll(s); return s.n.eq(AM.D(100).sub(c)) && c.eq(2.5) && s.grown === 0 && JSON.stringify(s.offers) !== JSON.stringify([{ t: 'add', i: 0 }, { t: 'add', i: 0 }, { t: 'add', i: 0 }]); })()`));
check('候補はセーブから戻る', await ev(`(() => { const s = AM.makeDefault(); s.offers = [{ t: 'add2', i: 1 }, { t: 'low' }, { t: 'all' }]; s.cheap = 2; const r = AM.fromSave(JSON.parse(JSON.stringify(s))); return JSON.stringify(r.offers) === JSON.stringify(s.offers) && r.cheap === 2; })()`));
check('壊れた候補のセーブは作り直す', await ev(`(() => { const r = AM.fromSave(Object.assign(JSON.parse(JSON.stringify(AM.makeDefault())), { offers: [{ t: 'add', i: 7 }, null, { t: 'x' }] })); return r.offers.length === 3 && r.offers.every(o => o.t !== 'x' && (o.i === undefined || o.i < r.open)); })()`));
// おまかせは押し続けると続けて選べる。離したあとの click で余分に選ばない
await ev(`__am.s.n = AM.D('5e8'); __am.render(true)`);
{
    const p = await ev(`(() => { const r = document.getElementById('pick-best').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    const l1 = await ev(`__am.s.grown`);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p[0], y: p[1], button: 'left', buttons: 1, clickCount: 1 });
    await sleep(1200);
    const mid = await ev(`__am.s.grown`);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p[0], y: p[1], button: 'left', buttons: 0, clickCount: 1 });
    await sleep(300);
    const l2 = await ev(`__am.s.grown`);
    check('押し続けると続けて選べる', mid - l1 >= 5, `${l1} -> ${mid}`);
    check('離すと止まり、余分に選ばない', l2 === mid, `${mid} -> ${l2}`);
    await sleep(400);
    check('止まったあとも続けて選ばない', (await ev(`__am.s.grown`)) === l2);
}
await ev(`__am.s.n = AM.D(500); __am.s.offers = [{ t: 'add', i: 0 }, { t: 'open' }, { t: 'all' }]; __am.render(true)`);
await click('#offers .offer:nth-child(2)');
check('C を使えるようにできる', (await ev(`__am.s.open`)) === 3);
check('C で実績が手に入る', await ev(`__am.step(), !!__am.s.ach.k3`));
await shot('390x844-bal');
const n1 = await ev(`__am.s.n.toNumber()`);
await sleep(2200);
check('時間とともに数が増える', (await ev(`__am.s.n.toNumber()`)) > n1);

// 演算
console.log('演算');
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __am.s.n = AM.D('1e12'); __am.s.seen = 1; __am.render(true)`);
await click('#prestige-bar .pb');
await sleep(450);
await click('#confirm-yes');
await sleep(200);
check('演算に進むと点が手に入り、数が戻る', await ev(`__am.s.layers[1].amt.gte(2) && __am.s.n.lt(10) && __am.s.nums[1].v.eq(1)`));
check('演算のタブが開く', await ev(`!document.getElementById('pane-calc').hidden`));
check('はじめの式は 1 × 1', (await ev(`AM.exprValue(__am.s)`)) === 1);
await click('#expr .op');
check('記号を押すと + になり答えが変わる', (await ev(`__am.s.expr.ops[0] === '+' && AM.exprValue(__am.s)`)) === 2);
await ev(`__am.s.layers[1].amt = AM.D(100); __am.render(true)`);
await click('#cshop .cbuy:nth-of-type(3)');
check('点でカードを買える', await ev(`__am.s.cards[3] === 1 && __am.s.layers[1].amt.lt(100)`));
await click('#hand .hcard');
check('手元のカードを式に置ける', await ev(`__am.s.expr.cards.length === 3 && AM.exprValue(__am.s) === 6`));
await ev(`__am.step()`);
check('+ と × で 6 にすると実績', await ev(`!!__am.s.ach.add`));
await shot('390x844-calc');
await click('#expr .ctile[data-rm="2"]');
check('式のカードを押すと外せる', await ev(`__am.s.expr.cards.length === 2`));
check('式の枠より多くは置けない', await ev(`(() => { const s = AM.makeDefault(); s.seen = 1; s.cards = { 2: 9 }; s.expr = { cards: [], ops: [] }; let n = 0; while (AM.placeCard(s, 2)) n++; return n === s.slots; })()`));
check('いちばん大きい並べ方', await ev(`AM.bestExpr([3, 1, 2, 1]).value === 12`));
check('式の答えが生産に掛かる', await ev(`(() => { const s = AM.makeDefault(); s.seen = 1; s.cards = { 3: 2 }; s.expr = { cards: [3, 3], ops: ['×'] }; return Math.abs(AM.logProduction(s) - Math.log10(9)) < 1e-9; })()`));
check('前の作りのセーブからは、はじめから', await ev(`(() => { const s = AM.fromSave({ saveVersion: 1, n: '1e50', ach: { n6: 1, f_b: 1 }, sound: false, notation: 'suffix' }); return s.n.eq(5) && s.ach.n6 === 1 && !s.ach.f_b && s.sound === false && s.notation === 'suffix'; })()`));
await ev(`__am.switchTab('ach')`);
await sleep(100);
await shot('390x844-ach');
check('実績の一覧に手に入れたものが出る', (await ev(`document.querySelectorAll('#ach-list .ach.got').length`)) >= 2);
await ev(`__am.s = AM.fromSave(JSON.parse(JSON.stringify(AM.makeDefault()))); __am.s.n = AM.D(1000); __am.switchTab('bal')`);

// グラフ
console.log('グラフ');
// 記録が増えても上限を超えず、間引いて間隔を広げる
check('数を記録する', await ev(`(() => { const s = AM.makeDefault(); s.up.c_auto = 1; for (let i = 0; i < 3000; i++) { s.n = AM.D(10).pow(i / 10); AM.tick(s, 1); } return s.hist.pts.length <= AM.HIST_MAX && s.hist.pts.length > 100 && s.hist.iv > 2; })()`));
check('演算に進むと印と落ちた点が付く', await ev(`(() => { const s = AM.makeDefault(); s.playTime = 50; s.n = AM.D('1e12'); AM.prestige(s, 1); const p = s.hist.pts; return s.hist.ev.length === 1 && s.hist.ev[0][1] === 1 && p[p.length - 2][1] === 12 && Math.abs(p[p.length - 1][1] - Math.log10(5)) < 0.01; })()`));
check('記録が保存から戻る', await ev(`(() => { const s = AM.makeDefault(); s.hist.pts = [[1, 2], [3, 4]]; s.hist.ev = [[2, 1], [2, 9]]; const t = AM.fromSave(JSON.parse(JSON.stringify(s))); return t.hist.pts.length === 2 && t.hist.ev.length === 1; })()`));
check('グラフのタブが出る', !(await ev(`document.querySelector('[data-tab=graph]').hidden`)));
await ev(`(() => { const s = __am.s; s.seen = 1; s.playTime = 1800; s.hist.pts = []; s.hist.ev = [];
  for (let t = 0; t <= 1800; t += 10) { const r = t % 300; s.hist.pts.push([t, Math.round(r * 0.08 * (1 + t / 900) * 1000) / 1000]); if (r === 290) s.hist.ev.push([t + 5, 1]); }
  s.n = AM.D('1e25'); s.open = 6; s.nums.forEach((x, i) => { x.v = AM.D(10 * (i + 1)); }); })()`);
for (let i = 0; i < 4; i++) await ev(`__am.s.playTime += 1.2; __am.step()`);
await ev(`__am.render(true)`);
await sleep(600);
check('上に小さな線が出る', await ev(`!!document.querySelector('#spark svg path')`));
await click('#spark');
check('小さな線を押すとグラフのタブが開く', await ev(`!document.getElementById('pane-graph').hidden`));
await click('#seg-range [data-v=all]');
await sleep(100);
check('折れ線を描く', await ev(`document.querySelectorAll('#g-line svg path').length === 1`));
check('上の段に変えた印を描く', (await ev(`document.querySelectorAll('#g-line .g-mark').length`)) >= 5);
check('凡例に数と段が出る', (await ev(`document.querySelectorAll('#g-legend .lg').length`)) === 2);
check('掛ける数の棒が数の個数だけ出る', (await ev(`[...document.querySelectorAll('#g-bars .gb')].filter(e => !e.hidden).length`)) === 6);
check('棒の長さが数に比例する', await ev(`(() => { const f = [...document.querySelectorAll('#g-bars .gb-fill')]; return f[5].offsetWidth > f[0].offsetWidth * 4; })()`));
const gp = await ev(`(() => { const r = document.querySelector('#g-line svg').getBoundingClientRect(); return [r.x + r.width * 0.5, r.y + r.height * 0.4]; })()`);
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: gp[0], y: gp[1] });
await sleep(80);
check('なぞるとその時の数を出す', await ev(`!document.getElementById('g-tip').hidden && /遊んで/.test(document.getElementById('g-tip').textContent)`));
check('グラフは横にはみ出さない', !(await ev(`document.documentElement.scrollWidth > innerWidth`)));
await shot('390x844-graph');
await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
await click('#seg-range [data-v="10m"]');
await sleep(100);
check('10 分に切り替えられる', await ev(`document.querySelector('#seg-range [data-v="10m"]').getAttribute('aria-pressed') === 'true' && !!document.querySelector('#g-line svg path')`));
await ev(`__am.s.hist.pts.push([1900, 5000]); __am.s.playTime = 1900; __am.s.n = AM.D('1e5000'); __am.step()`);
await sleep(100);
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
await click('#seg-range [data-v=all]');
check('桁がとても大きいと縦の目盛りを変える', /10 倍ずつ/.test(await ev(`document.getElementById('g-note').textContent`)));
await size(1366, 768);
await ev(`__am.render(true); __am.switchTab('graph')`);
await sleep(150);
await shot('1366x768-graph');
await size(390, 844);
await ev(`__am.s = AM.fromSave(JSON.parse(JSON.stringify(AM.makeDefault()))); __am.s.n = AM.D(1000); __am.switchTab('bal')`);

// 3. 保存して開き直す
console.log('セーブ');
await ev(`__am.s.n = AM.D('1e5'); __am.s.nums[0].v = AM.D(100); __am.s.nums[1].v = AM.D(100); __am.saveGame()`);
await blank(); await open();
const nr = await ev(`__am.s.n.toNumber()`);
check('開き直しても数が残る', nr >= 1e5 && nr < 1e7, String(nr));
// 壊れたセーブ → IndexedDB から戻す
await blank();
await pre(`if (!sessionStorage.getItem('broke')) { sessionStorage.setItem('broke', '1'); localStorage.setItem('addmultiply_save', '{broken'); }`);
await open(URL0, 1500);
await pre(null);
check('壊れたセーブを予備から戻す', (await ev(`__am.s.n.toNumber()`)) >= 1e5);
check('壊れたものを別に残す', (await ev(`localStorage.getItem('addmultiply_save_corrupted')`)) === '{broken');
// 古い版のセーブ → 更新前の記録
await blank();
await pre(`if (!sessionStorage.getItem('old')) { sessionStorage.setItem('old', '1'); const d = JSON.parse(localStorage.getItem('addmultiply_save')); d.appVersion = '0.9'; localStorage.setItem('addmultiply_save', JSON.stringify(d)); }`);
await open(URL0, 1800);
await pre(null);
check('版が上がったら更新前の記録を残す', !!(await ev(`localStorage.getItem('addmultiply_save_preupdate')`)));
check('更新のお知らせを出す', /v[\d.]+ に更新しました/.test(await ev(`document.getElementById('toast').textContent`)));
// 離れていた分
const before = await ev(`__am.s.n.toNumber()`);
await blank();
await pre(`if (!sessionStorage.getItem('away')) { sessionStorage.setItem('away', '1'); const d = JSON.parse(localStorage.getItem('addmultiply_save')); d.lastSeen = Date.now() - 3600e3; localStorage.setItem('addmultiply_save', JSON.stringify(d)); }`);
await open(URL0, 1500);
await pre(null);
check('閉じていた間は進まない', (await ev(`__am.s.n.toNumber()`)) < before * 10);
check('閉じていた 1 時間で時の粒が 60 個たまる', await ev(`Math.abs(__am.s.rest.amt - 60) < 0.5`));
check('時の粒のお知らせを出す', await ev(`document.getElementById('dlg-away').open && /時の粒/.test(document.getElementById('away-rows').textContent)`));
await sleep(450);
await shot('390x844-away');
await click('#away-close');
check('まとめを閉じられる', !(await ev(`document.getElementById('dlg-away').open`)));
// 時の粒: タブ・ショップ・加速・無料の引き直し
check('時の粒のタブが出る', await ev(`!document.querySelector('.tab[data-tab=rest]').hidden`));
await ev(`__am.switchTab('rest')`);
await sleep(200);
await shot('390x844-rest');
check('時の恵みを買うと生産が 2 倍', await ev(`(() => { const s = __am.s, r = __am.AM.logMult(s); document.querySelector('#rest-shop .up').click(); return Math.abs(__am.AM.logMult(s) - r - Math.log10(2)) < 1e-9 && __am.s.rest.lv.t_prod === 1; })()`));
check('引き直し券で引き直しが無料になる', await ev(`(() => { const s = __am.s, A = __am.AM; s.rest.amt += 5; if (!A.buyRest(s, 't_free')) return false; s.n = A.D(0); return A.reroll(s) && s.rest.free === A.REST_FREE_N - 1 && s.n.eq(0); })()`));
check('加速すると速く進み、時の粒を使う', await ev(`(() => { const A = __am.AM, s = A.makeDefault(); s.rest.amt = 2; s.rest.fast = true; A.run(s, 60); const ok1 = Math.abs(s.playTime - 120) < 1e-6 && Math.abs(s.rest.amt - 1) < 1e-9; A.run(s, 90); return ok1 && !s.rest.fast && s.rest.amt === 0 && A.restSpeed(s) === 1; })()`));
check('時の粒は星のかけらに換えても残る', await ev(`(() => { const A = __am.AM, s = A.makeDefault(); s.rest.amt = 7; s.rest.lv.t_prod = 2; s.n = A.D(1e12); A.prestige(s, 1); return s.rest.amt === 7 && s.rest.lv.t_prod === 2; })()`));
await ev(`__am.s.rest.amt = 30; __am.s.rest.fast = true; __am.render(true)`);
await sleep(150);
check('加速中は上にしるしが出て、横にはみ出さない', await ev(`!document.getElementById('fast-badge').hidden && document.documentElement.scrollWidth <= innerWidth`));
await shot('390x844-fast');
await ev(`__am.s.rest.fast = false; __am.render(true)`);
check('時の粒が保存される', await ev(`(() => { __am.saveGame(); const r = JSON.parse(localStorage.getItem('addmultiply_save')).rest; return r && r.lv.t_prod === 1; })()`));
// 効果音の設定
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __am.switchTab('settings')`);
await sleep(200);
check('効果音ははじめ鳴らす', await ev(`__am.s.sound === true && document.querySelector('#seg-sound [data-v=on]').getAttribute('aria-pressed') === 'true'`));
await click('#seg-sound [data-v=off]');
check('効果音を止められる', await ev(`__am.s.sound === false && document.getElementById('volume').disabled`));
check('効果音の設定が保存される', await ev(`JSON.parse(localStorage.getItem('addmultiply_save')).sound === false`));
await shot('390x844-settings');
await click('#seg-sound [data-v=on]');
await ev(`(() => { const v = document.getElementById('volume'); v.value = '80'; v.dispatchEvent(new Event('input')); v.dispatchEvent(new Event('change')); })()`);
check('音の大きさを変えられる', await ev(`__am.s.volume === 0.8 && JSON.parse(localStorage.getItem('addmultiply_save')).volume === 0.8`));
check('音の大きさが保存から戻る', await ev(`AM.fromSave({ sound: false, volume: 3 }).volume === 1 && AM.fromSave({}).sound === true`));
// 書き出しと読み込み
const code = await ev(`SaveStore.toCode(JSON.stringify(Object.assign(JSON.parse(JSON.stringify(__am.s)), { n: '1e42' })))`);
check('セーブコードの形', code.startsWith('AM1:'));
await ev(`__am.switchTab('settings')`);
await click('#import-open');
await sleep(450);
await ev(`document.getElementById('import-text').value = ${JSON.stringify(code)}`);
await click('#import-go');
await sleep(450);
await click('#confirm-yes');
await sleep(200);
check('セーブコードを読み込める', Math.abs((await ev(`__am.s.n.log10()`)) - 42) < 0.5);
// 予備の一覧から、読み込む前に戻す
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
await click('#snaps-open');
await sleep(450);
check('予備の一覧に読み込む前がある', await ev(`document.getElementById('dlg-snaps').open && /読み込む前/.test(document.getElementById('snap-list').textContent) && /エネルギー /.test(document.getElementById('snap-list').textContent)`));
await shot('390x844-snaps');
await ev(`[...document.querySelectorAll('#snap-list li')].find(li => /読み込む前/.test(li.textContent)).querySelector('button').click()`);
await sleep(450);
await click('#confirm-yes');
await sleep(200);
check('予備から戻せる', (await ev(`__am.s.n.log10()`)) < 30);
check('戻す前の状態も予備に残る', await ev(`JSON.parse(localStorage.getItem('addmultiply_snaps')).some(x => x.kind === 'restore' && AM.D(JSON.parse(x.json).n).log10() > 40)`));
// 書き出しの記録
check('まだ書き出していないと出す', await ev(`/まだ書き出していません/.test(document.getElementById('save-exported').textContent)`));
await ev(`__am.s.playTime = 4000; __am.remindExport()`);
check('しばらく書き出していなければ勧める', /書き出しておくと安心/.test(await ev(`document.getElementById('toast').textContent`)));
await click('#copy-code');
await sleep(200);
check('書き出した日を出す', await ev(`/最後に書き出した日/.test(document.getElementById('save-exported').textContent) && !document.getElementById('save-card').classList.contains('stale')`));
// すべて消す。段の説明が開いていれば閉じる
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close())`);
await click('#hard-reset');
await sleep(450);
await click('#confirm-yes');
await sleep(1500);
check('すべて消すと最初から', (await ev(`__am.s.n.toNumber()`)) < 100);
check('消す前の状態は予備に残る', await ev(`JSON.parse(localStorage.getItem('addmultiply_snaps')).some(x => x.kind === 'reset')`));
// 別のタブで開いたら、このタブは保存をやめる
await ev(`__am.s.n = AM.D(12345); localStorage.setItem('addmultiply_tab', 'other'); window.dispatchEvent(new StorageEvent('storage', { key: 'addmultiply_tab', newValue: 'other' }))`);
await sleep(450);
check('別のタブで開いたと出す', await ev(`document.getElementById('dlg-tab').open`));
await ev(`__am.saveGame()`);
check('別のタブで開いたら保存しない', !/12345/.test(await ev(`localStorage.getItem('addmultiply_save')`)));
await shot('390x844-tab');
await click('#tab-here');
await sleep(1500);
check('このタブで続けられる', await ev(`!document.getElementById('dlg-tab').open && localStorage.getItem('addmultiply_tab') !== 'other'`));


// 4. 先まで進んだ状態
console.log('先まで進む');
const AM = createRequire(import.meta.url)(join(ROOT, 'js/game.js'));
const late = AM.makeDefault();
late.open = 8;
for (let i = 0; i < 8; i++) { late.nums[i].v = AM.D('1e6').mul(i + 1); late.nums[i].b = 5000; }
late.layers[1].amt = AM.D('1e20'); late.layers[1].total = late.layers[1].amt; late.layers[1].count = 50;
for (const id of Object.keys(AM.UP)) late.up[id] = AM.UP[id].max === 1 ? 1 : Math.min(20, AM.UP[id].max);
late.cards = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2, 9: 4 };
late.slots = AM.SLOT_MAX;
{ const all = []; for (const [v, c] of Object.entries(late.cards)) for (let i = 0; i < c; i++) all.push(Number(v)); const b = AM.bestExpr(all.sort((a, b) => b - a).slice(0, AM.SLOT_MAX)); late.expr = { cards: b.cards, ops: b.ops }; }
late.layers[2].amt = AM.D('1e8'); late.layers[2].total = late.layers[2].amt; late.layers[2].count = 20;
late.layers[3].amt = AM.D('2e3'); late.layers[3].total = late.layers[3].amt; late.layers[3].count = 6;
late.floors = 6;
late.worlds = ['plain', 'solo', 'pair', 'plain'].map((r, i) => { const w = AM.makeWorld(r); w.n = AM.D(10).pow(40 + i * 30); w.open = AM.WR[r].open; w.grown = 500; return w; });
late.seen = 3; late.n = AM.D('1e5000'); late.bestLog = 5000;
const lateJson = JSON.stringify(late);
await blank();
await pre(`if (!sessionStorage.getItem('late')) { sessionStorage.setItem('late', '1'); localStorage.setItem('addmultiply_save', ${JSON.stringify(lateJson)}); }`);
await open(URL0, 1500);
await pre(null);
errors.length = 0;
for (const t of ['bal', 'calc', 'split', 'tower', 'ach', 'graph', 'settings']) { await ev(`__am.switchTab('${t}'); __am.render(true)`); await sleep(100); }
await ev(`AM.catchUp(__am.s, 86400 * 30); __am.render(true)`);
const txt = await ev(`document.body.innerText`);
check('NaN や Infinity が出ない', !/NaN|Infinity|undefined/.test(txt));
check('先の状態でもエラーが出ない', errors.length === 0, errors.join(' | '));
// 画面の文に絵文字と括弧がない
const all = await ev(`(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { if (!w.currentNode.parentElement.closest('#formula, script')) out.push(w.currentNode.textContent); } document.querySelectorAll('[aria-label],[title],[placeholder]').forEach(e => out.push(e.getAttribute('aria-label') || '', e.getAttribute('title') || '', e.getAttribute('placeholder') || '')); return out.join(' '); })()`);
check('絵文字がない', !/\p{Extended_Pictographic}/u.test(all.replace(/[©®™↔←↑→↓]/g, '')));
check('括弧がない', !/[（(]/.test(all), (all.match(/.{0,15}[（(].{0,15}/) || [''])[0]);
check('画面の文に前の言葉が残っていない', !/均衡|演算|分割|掛ける数|掛けた数|決まり|予備|世界|因子|結晶|銀河/.test(all + readFileSync(join(ROOT, 'js/game.js'), 'utf8').replace(/\/\/.*$/gm, '')), (all.match(/.{0,10}(均衡|演算|分割|掛ける数|掛けた数|決まり|予備|世界|因子|結晶|銀河).{0,10}/) || [''])[0]);
// 数の桁が増えても枠が動かない
await ev(`__am.switchTab('bal')`);
const w = [];
for (const v of ['1', '123456', '1.23e15', '1.23e123456']) { await ev(`__am.s.n = AM.D('${v}'); __am.render(true)`); w.push(await ev(`document.getElementById('n-val').offsetWidth`)); }
check('数の枠の幅が変わらない', new Set(w).size === 1, w.join(','));

// 桁が行ったり来たりしても、式や掛ける数の並びが動かない
await ev(`Object.keys(__am.s.auto).forEach(k => __am.s.auto[k] = false); __am.switchTab('bal')`);
const pos = [];
for (const v of ['9', '12', '9', '1234', '9', '1234']) {
    await ev(`__am.s.nums[0].v = AM.D('${v}'); __am.s.nums[0].b = Number('${v}') > 100 ? 1234 : 9; __am.render(true)`);
    pos.push(await ev(`JSON.stringify([...document.querySelectorAll('#formula .fx-total, #formula .fx-item:nth-child(2), #offers .offer, #reroll')].slice(0, 6).map(e => Math.round(e.getBoundingClientRect().x)))`));
}
check('桁が戻っても並びが動かない', pos[3] === pos[4] && pos[4] === pos[5], pos.join(' / '));

// 分割と塔
console.log('分割と塔');
await ev(`document.querySelectorAll('dialog[open]').forEach(d => d.close()); __am.s = AM.fromSave(JSON.parse(${JSON.stringify(lateJson)})); Object.keys(__am.s.auto).forEach(k => __am.s.auto[k] = false); __am.switchTab('split')`);
await sleep(150);
check('分割と塔のタブが出る', await ev(`!document.querySelector('[data-tab=split]').hidden && !document.querySelector('[data-tab=tower]').hidden`));
check('上に 3 つの段のボタンが出る', (await ev(`[...document.querySelectorAll('#prestige-bar .pb')].filter(e => !e.hidden).length`)) === 3);
check('世界が 4 つ出る', (await ev(`[...document.querySelectorAll('#worlds .world')].filter(e => !e.hidden && !e.classList.contains('locked')).length`)) === 4);
check('同じ決まりの小さい世界は効かないと出る', (await ev(`document.querySelectorAll('#worlds .w-eff.off').length`)) === 1);
check('式の上に世界と塔の掛け算が出る', await ev(`/惑星/.test(document.getElementById('formula').textContent) && /塔/.test(document.getElementById('formula').textContent)`));
await shot('390x844-split');
check('決まりのある世界は、選ぶボタンを畳む', await ev(`document.querySelector('#worlds .world:nth-child(1) .w-rules').hidden`));
await click('#worlds .world:nth-child(1) .w-change');
await click('#worlds .world:nth-child(1) .w-rules [data-r="steep"]');
await sleep(450);
check('育った世界の決まりを変える前に確かめる', await ev(`!!document.querySelector('#dlg-confirm[open]')`));
await click('#confirm-yes');
await sleep(150);
check('決まりを変えると世界が最初からになる', await ev(`__am.s.worlds[0].rule === 'steep' && __am.s.worlds[0].t < 5`));
check('種の強化が出る', (await ev(`document.querySelectorAll('#split-shop .up').length`)) === 4);
check('分割の自動のスイッチが出る', await ev(`!document.querySelector('#split-autos .switch').hidden`));
await ev(`__am.switchTab('tower')`);
await sleep(150);
check('塔の階が 8 つ出る', (await ev(`document.querySelectorAll('#floors .floor').length`)) === 8);
check('建てた階が分かる', (await ev(`document.querySelectorAll('#floors .floor.built').length`)) === 6);
await shot('390x844-tower');
check('階ごとに 2 つの働きが出る', (await ev(`document.querySelectorAll('#floors .floor:nth-child(1) .fl-opt').length`)) === 2 && (await ev(`document.querySelectorAll('#floors .floor:nth-child(8) .fl-opt').length`)) === 1);
await click('#floors .floor.next .fl-opt[data-k="1"]');
await sleep(150);
check('石で次の階を、選んだ働きで建てる', await ev(`__am.s.floors === 7 && __am.s.layers[3].amt.eq(1000) && __am.s.fpick[6] === 1 && AM.floorHas(__am.s, 'f_core') && !AM.floorHas(__am.s, 'f_light')`));
check('建てたばかりの階は選び直せない', await ev(`!AM.canSwitchFloor(__am.s, 6) && document.querySelector('#floors .floor:nth-child(7) .fl-opt[data-k="0"]').disabled`));
check('石に換えると選び直せる', await ev(`(() => { const s = AM.fromSave(JSON.parse(JSON.stringify(__am.s))); s.n = AM.D('1e200'); AM.prestige(s, 3); const ok1 = AM.canSwitchFloor(s, 6) && AM.switchFloor(s, 6, 0); return ok1 && AM.floorHas(s, 'f_light') && !AM.canSwitchFloor(s, 6) && !AM.switchFloor(s, 6, 1); })()`));
check('選んだ働きはセーブから戻る', await ev(`(() => { const r = AM.fromSave(JSON.parse(JSON.stringify(__am.s))); return r.fpick[6] === 1 && r.flock[6] === true; })()`));
check('前のセーブは今までと同じ働きになる', await ev(`(() => { const p = JSON.parse(JSON.stringify(__am.s)); delete p.fpick; delete p.flock; const r = AM.fromSave(p); return ['f_calc', 'f_seed', 'f_auto', 'f_mem', 'f_world', 'f_base', 'f_light'].every((id) => AM.floorHas(r, id)) && AM.canSwitchFloor(r, 0); })()`));
check('働きの強さ', await ev(`(() => { const s = AM.makeDefault(); s.floors = 7; const a = AM.towerLog(s); s.fpick = [0, 1, 0, 1, 1, 1, 0, 0]; return AM.towerLog(s) > a && Math.abs(AM.gainMult(s, 1).toNumber() - 3 * AM.gainMult(AM.makeDefault(), 1).toNumber()) < 1e-9 && AM.growRate(s) === 1.23 && AM.step(s).toNumber() === 10; })()`));
check('建てたあと次の階のボタンが動く', await ev(`!!document.querySelector('#floors .floor:nth-child(8).next')`));
// 分割に進めるようになったばかり
await ev(`(() => { const s = AM.makeDefault(); s.seen = 2; s.layers[1].count = 3; s.n = AM.D('1e31'); __am.s = s; __am.switchTab('split'); })()`);
await sleep(150);
check('世界の決まりを選ぶよう案内する', await ev(`/惑星の環境/.test(document.getElementById('guide-text').textContent)`));
await click('#worlds .world:nth-child(1) .w-rules [data-r="plain"]');
check('決まりを選ぶと世界が動き出す', await ev(`__am.s.worlds[0] && __am.s.worlds[0].rule === 'plain'`));
await click('#prestige-bar .pb:nth-child(2)');
await sleep(450);
await click('#confirm-yes');
await sleep(200);
check('分割に進むと種が手に入る', await ev(`__am.s.layers[2].amt.gte(1) && __am.s.layers[2].count === 1 && __am.s.n.lt(1e3)`));
check('世界は分割しても残る', await ev(`__am.s.worlds[0].rule === 'plain'`));

// スマホの形: 式は 1 行にまとまり、押すと全部出る。タブは下
console.log('スマホの形');
await ev(`__am.switchTab('bal')`);
await sleep(150);
check('式がまとまって出る', await ev(`document.getElementById('formula').classList.contains('compact') && /A〜/.test(document.getElementById('formula').textContent) && !document.querySelector('#formula .fx-total')`));
await click('#formula');
check('式を押すと全部出る', await ev(`!!document.querySelector('#formula .fx-total') && /たたむ/.test(document.getElementById('formula').textContent)`));
await click('#formula');
check('もう一度押すとたたむ', await ev(`document.getElementById('formula').classList.contains('compact')`));
check('タブが画面の下にある', await ev(`(() => { const r = document.getElementById('tabs').getBoundingClientRect(); return r.bottom >= innerHeight - 2 && r.bottom <= innerHeight + 1; })()`));
check('進むボタンが 1 行に収まる', await ev(`(() => { const bs = [...document.querySelectorAll('.pb:not([hidden])')]; return bs.length >= 2 && new Set(bs.map(b => Math.round(b.getBoundingClientRect().top))).size === 1 && bs.every(b => b.offsetHeight <= 34); })()`));
await size(1366, 768);
await sleep(100);
check('広い画面では式を全部出す', await ev(`__am.render(true), !!document.querySelector('#formula .fx-total') && !document.querySelector('#formula .fx-more')`));
await size(390, 844);

// 5. 画面の写真
console.log('画面の写真');
for (const [name, ww, hh] of [['390x844', 390, 844], ['360x640', 360, 640], ['844x390', 844, 390], ['1366x768', 1366, 768]]) {
    await size(ww, hh);
    for (const t of ['bal', 'calc', 'split', 'tower']) {
        await ev(`__am.s.n = AM.D('1.23e4567'); __am.switchTab('${t}'); __am.render(true); document.getElementById('panes').scrollTop = 0`);
        await sleep(150);
        const over = await ev(`document.documentElement.scrollWidth > innerWidth`);
        check(`${name} ${t} 横にはみ出さない`, !over);
        await shot(`${name}-${t}`);
    }
}
await size(390, 844);
await fresh();
await open();
await shot('390x844-start');

console.log(`\n${pass} ok / ${fail} NG`);
ws.close(); chrome.kill(); server.close();
process.exit(fail ? 1 : 0);

