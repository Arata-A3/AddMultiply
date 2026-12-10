// バランスの確認: よくばりに遊ぶ人をまねて、各段に届く時間を出す。
// 使い方: node tests/sim.mjs [時間の上限(時)] [刻み(秒)]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const AM = require('../js/game.js');

const hours = Number(process.argv[2] || 12);
const dt = Number(process.argv[3] || 1);
const s = AM.makeDefault();
const first = {};
const log = [];
const fmtT = (t) => `${Math.floor(t / 3600)}h${String(Math.floor(t / 60) % 60).padStart(2, '0')}m${String(Math.floor(t) % 60).padStart(2, '0')}s`;

let t = 0, nextLog = 0, maxX = 0;
const ORDER = { 1: ['m_unlock', 'm_auto', 'm_power', 'm_grow', 'm_rate'], 2: ['p_auto', 'p_keep', 'p_unlock', 'p_grow', 'p_exp', 'p_gain'], 3: ['h_auto', 'h_keep', 'h_speed', 'h_exp', 'h_gain'], 4: ['x_auto', 'x_keep', 'x_all', 'x_exp', 'x_gain'] };
function shop() {
    for (let k = 1; k <= 4; k++) {
        let bought = true;
        while (bought) {
            bought = false;
            // 1 回きりのものを先に、残りは安いもの
            const ids = ORDER[k].filter((id) => !AM.upMaxed(s, id));
            const one = ids.filter((id) => AM.UP[id].max === 1 && AM.canBuyUp(s, id));
            if (one.length) { AM.buyUp(s, one[0]); bought = true; continue; }
            const rest = ids.filter((id) => AM.canBuyUp(s, id)).sort((a, b) => AM.upCost(s, a).cmp(AM.upCost(s, b)));
            if (rest.length) { AM.buyUp(s, rest[0]); bought = true; }
        }
    }
}
while (t < hours * 3600) {
    AM.tick(s, dt);
    t += dt;
    maxX = Math.max(maxX, AM.logN(s));
    AM.buyAllFactors(s);
    shop();
    for (let k = 4; k >= 1; k--) {
        const g = AM.pendingGain(s, k);
        if (g.gte(1) && g.gte(s.layers[k].total.mul(1.5).add(1).floor())) {
            if (!first[k]) { first[k] = t; console.log(`段${k}(${AM.LAYERS[k].name}) 初回: ${fmtT(t)}  gain=${g.toString()}`); }
            AM.prestige(s, k);
            shop();
            break;
        }
    }
    if (t >= nextLog) {
        log.push(`${fmtT(t)} 最大log10(数)=${maxX.toFixed(1)} 指数=${AM.exponent(s).toFixed(2)} 段=${[1, 2, 3, 4].map((k) => s.layers[k].amt.toExponential(1) + '/' + s.layers[k].count).join(' ')}`);
        maxX = 0;
        nextLog += Number(process.env.LOGSTEP || (t < 3600 ? 300 : 1800));
    }
    if (s.reached && !first.goal) { first.goal = t; console.log(`目標 到達: ${fmtT(t)}`); break; }
}
console.log(log.join('\n'));
console.log('強化:', JSON.stringify(s.up));
