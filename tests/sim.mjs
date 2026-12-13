// バランスの確認: 考えて遊ぶ人と、力押しで遊ぶ人をまねて、節目に届く時間を比べる。
// 使い方: node tests/sim.mjs [時間の上限(分)] [smart,lazy,brute]
//   smart: おまかせと同じ候補を選ぶ。カードは足し算・掛け算を使い分ける
//   lazy: 5 秒ごとに、いちばん左の候補を買えるだけ選ぶ。カードは全部 × でつなぐ
//   brute: A を上げる候補があれば選び、なければいちばん左を選ぶ。カードは全部 × でつなぐ
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const AM = require('../js/game.js');

const mins = Number(process.argv[2] || 120);
const fmtT = (t) => `${Math.floor(t / 60)}m${String(Math.floor(t) % 60).padStart(2, '0')}s`;

// 世界の決まりの選び方（枠の順に置く）。環境変数 RULES=plain,pair,solo,steep で変えられる
const RULES = (process.env.RULES || 'plain,pair,solo,steep').split(',');
// 塔の階ごとに選ぶ働き（0 か 1）。環境変数 PICK=0,1,0,... で変えられる
const PICK = (process.env.PICK || '').split(',').map(Number);

function run(kind) {
    const s = AM.makeDefault();
    const first = {};
    const mark = (k, t) => { if (!(k in first)) first[k] = t; };
    let t = 0, splitRun = 0, towerRun = 0;
    while (t < mins * 60) {
        // 育てる
        if (!(AM.lv(s, 'c_auto') && s.auto.buy)) {
            if (kind === 'smart') AM.autoGrow(s);
            else if (kind === 'lazy') { if (Math.floor(t) % 5 === 0) for (let n = 0; n < 200 && AM.pick(s, 0) !== null; n++); }
            else for (let n = 0; n < 200; n++) { const j = s.offers.findIndex((o) => o.t === 'add' && o.i === 0); if (AM.pick(s, j >= 0 ? j : 0) === null) break; }
        }
        // 点を使う（演算の階があれば任せる）
        if (s.seen >= 1 && !AM.floorHas(s, 'f_calc')) {
            const ids = ['c_auto', 'c_step', 'c_more', 'c_head', 'c_autoP'];
            let bought = true;
            while (bought) {
                bought = false;
                for (const id of ids) if (AM.canBuyUp(s, id)) { AM.buyUp(s, id); bought = true; }
                const opts = [];
                if (s.slots < AM.SLOT_MAX) opts.push(['slot', AM.slotCost(s.slots)]);
                const total = Object.values(s.cards).reduce((a, b) => a + b, 0);
                if (total < s.slots) for (const v of (kind === 'smart' ? [2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9])) opts.push([v, AM.cardCost(s, v)]);
                const can = opts.filter((o) => s.layers[1].amt.gte(o[1]));
                if (can.length) {
                    const pick = kind === 'smart' ? can.sort((a, b) => (a[0] === 'slot' ? -1 : b[0] === 'slot' ? 1 : b[0] - a[0]))[0] : can.sort((a, b) => a[1].cmp(b[1]))[0];
                    if (pick[0] === 'slot') AM.buySlot(s); else AM.buyCard(s, pick[0]);
                    bought = true;
                }
                // カードを強くする: smart は式に多く使っている数字、それ以外はいちばん安い数字
                const vs = Object.keys(s.cards).map(Number).filter((v) => s.cards[v] > 0);
                const up = kind === 'smart' ? AM.bestCardUp(s) : vs.sort((a, b) => AM.cardUpCost(s, a).cmp(AM.cardUpCost(s, b)))[0];
                if (process.env.NOUP !== '1' && up && AM.buyCardUp(s, up)) bought = true;
            }
            const all = [];
            for (const [v, c] of Object.entries(s.cards)) for (let i = 0; i < c; i++) all.push(Number(v));
            const use = all.sort((a, b) => AM.cardVal(s, b) - AM.cardVal(s, a)).slice(0, s.slots);
            if (kind === 'smart') { const b = AM.bestHand(s); s.expr = { cards: b.cards, ops: b.ops }; }
            else s.expr = { cards: use, ops: use.slice(1).map(() => '×') };
        }
        // 世界と種
        if (s.seen >= 2) {
            for (let i = 0; i < AM.worldSlots(s); i++) if (!s.worlds[i] || !s.worlds[i].rule) AM.setWorldRule(s, i, RULES[i % RULES.length]);
            for (const id of ['s_slot', 's_keepC', 's_keepU', 's_wstep']) while (AM.canBuyUp(s, id)) AM.buyUp(s, id);
        }
        if (s.seen >= 3) while (AM.buildFloor(s, PICK[s.floors] || 0)) mark('f' + s.floors, t);
        // 塔: 手に入る石が持っている石以上、またはこの回が長くなったら
        const gT = AM.pendingGain(s, 3);
        if (gT.gte(1) && (gT.gte(s.layers[3].total.max(1)) || t - towerRun > 1800)) { mark('t' + (s.layers[3].count + 1), t); AM.prestige(s, 3); towerRun = t; splitRun = t; }
        // 分割: 手に入る種が持っている種の合計以上、またはこの回が長くなったら
        const gS = AM.pendingGain(s, 2);
        if (!AM.floorHas(s, 'f_auto') && gS.gte(1) && (gS.gte(s.layers[2].total.max(1)) || t - splitRun > 900)) { mark('s' + (s.layers[2].count + 1), t); AM.prestige(s, 2); splitRun = t; }
        // 演算に進む
        const g = AM.pendingGain(s, 1);
        if (!(AM.lv(s, 'c_autoP') && s.auto.l1) && g.gte(1) && (g.gte(s.layers[1].total.max(1)) || s.runTime > 240)) { mark('c' + (s.layers[1].count + 1), t); AM.prestige(s, 1); }
        AM.tick(s, 1); t += 1;
        const ln = AM.logN(s);
        for (const L of [9, 15, 25, 30, 50, 100, 120, 200, 500, 1000, 2000]) if (ln >= L) mark('1e' + L, t);
    }
    return { first, s };
}
const kinds = process.argv[3] ? process.argv[3].split(',') : ['smart', 'lazy', 'brute'];
for (const kind of kinds) {
    const { first, s } = run(kind);
    console.log(`== ${kind}  演算 ${s.layers[1].count} 回, 分割 ${s.layers[2].count} 回, 塔 ${s.layers[3].count} 回 ${s.floors} 階, 最高 1e${s.bestLog.toFixed(1)}, 実績 ${AM.achCount(s)}`);
    console.log('   世界 ' + s.worlds.map((w) => w && w.rule ? `${w.rule}:1e${AM.worldLog(w).toFixed(1)}` : '-').join('  ') + `  効き目 plain ${AM.worldEffectLog(s, 'plain').toFixed(1)} solo ${AM.worldEffectLog(s, 'solo').toFixed(2)} pair ${AM.worldEffectLog(s, 'pair').toFixed(2)} steep ${AM.worldEffectLog(s, 'steep').toFixed(2)}`);
    console.log('   ' + Object.entries(first).filter(([k]) => !/^[cst]\d/.test(k) || ['c1', 's1', 's2', 's5', 's10', 't1', 't2', 't5'].includes(k)).map(([k, v]) => `${k}:${fmtT(v)}`).join('  '));
}
