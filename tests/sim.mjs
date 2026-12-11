// バランスの確認: 考えて遊ぶ人と、力押しで遊ぶ人をまねて、節目に届く時間を比べる。
// 使い方: node tests/sim.mjs [時間の上限(分)]
//   smart: いちばん小さい数を育てる。カードは足し算・掛け算を使い分ける
//   lazy: 5 秒ごとに順番に 1 つの数を買えるだけ育てる。カードは全部 × でつなぐ
//   brute: いつも A だけ育てる。カードは全部 × でつなぐ
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const AM = require('../js/game.js');

const mins = Number(process.argv[2] || 120);
const fmtT = (t) => `${Math.floor(t / 60)}m${String(Math.floor(t) % 60).padStart(2, '0')}s`;

function run(kind) {
    const s = AM.makeDefault();
    const first = {};
    const mark = (k, t) => { if (!(k in first)) first[k] = t; };
    let t = 0;
    while (t < mins * 60) {
        // 育てる
        while (AM.openNext(s));
        if (!(AM.lv(s, 'c_auto') && s.auto.buy)) {
            for (let n = 0; n < 200; n++) {
                if (kind === 'smart') { if (!AM.grow(s, AM.smallest(s))) break; }
                else if (kind === 'lazy') { AM.growMax(s, Math.floor(t / 5) % s.open); break; }
                else if (!AM.grow(s, 0)) break;
            }
        }
        // 点を使う
        if (s.seen >= 1) {
            const ids = ['c_auto', 'c_step', 'c_more', 'c_head', 'c_autoP'];
            let bought = true;
            while (bought) {
                bought = false;
                for (const id of ids) if (AM.canBuyUp(s, id)) { AM.buyUp(s, id); bought = true; }
                // カードと枠: 一番安いもの
                const opts = [];
                if (s.slots < AM.SLOT_MAX) opts.push(['slot', AM.slotCost(s.slots)]);
                const total = Object.values(s.cards).reduce((a, b) => a + b, 0);
                if (total < s.slots) for (const v of (kind === 'smart' ? [2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9])) opts.push([v, AM.cardCost(s, v)]);
                // smart は値打ちで選ぶ: 大きい数ほど良い。いちばん高価だが買えるもの
                const can = opts.filter((o) => s.layers[1].amt.gte(o[1]));
                if (can.length) {
                    const pick = kind === 'smart' ? can.sort((a, b) => (a[0] === 'slot' ? -1 : b[0] === 'slot' ? 1 : b[0] - a[0]))[0] : can.sort((a, b) => a[1].cmp(b[1]))[0];
                    if (pick[0] === 'slot') AM.buySlot(s); else AM.buyCard(s, pick[0]);
                    bought = true;
                }
            }
            // 並べる
            const all = [];
            for (const [v, c] of Object.entries(s.cards)) for (let i = 0; i < c; i++) all.push(Number(v));
            const use = all.sort((a, b) => b - a).slice(0, s.slots);
            if (kind === 'smart') { const b = AM.bestExpr(use); s.expr = { cards: b.cards, ops: b.ops }; }
            else s.expr = { cards: use, ops: use.slice(1).map(() => '×') };
        }
        // 演算に進む: 手に入る点が持っている点の合計くらいになったら
        const g = AM.pendingGain(s, 1);
        if (g.gte(1) && (g.gte(s.layers[1].total.max(1)) || s.runTime > 240)) { mark('c' + (s.layers[1].count + 1), t); AM.prestige(s, 1); }
        AM.tick(s, 1); t += 1;
        const ln = AM.logN(s);
        for (const L of [6, 9, 15, 25, 50, 100]) if (ln >= L) mark('1e' + L, t);
        if (s.open >= 6) mark('F', t);
    }
    return { first, s };
}
for (const kind of ['smart', 'lazy', 'brute']) {
    const { first, s } = run(kind);
    console.log(`== ${kind}  演算 ${s.layers[1].count} 回, 点合計 ${s.layers[1].total.toString()}, 式 ${s.expr.cards.map((c, i) => (i ? s.expr.ops[i - 1] : '') + c).join('')} = ${AM.exprValue(s)}, 最高 1e${s.bestLog.toFixed(1)}, 実績 ${AM.achCount(s)}`);
    console.log('   ' + Object.entries(first).filter(([k]) => !/^c\d/.test(k) || ['c1', 'c2', 'c5', 'c10', 'c20'].includes(k)).map(([k, v]) => `${k}:${fmtT(v)}`).join('  '));
}
