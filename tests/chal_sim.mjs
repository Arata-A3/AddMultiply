// チャレンジの目標の確かめ: 普通に遊んで各時点の状態を取り、チャレンジで目標に届く時間を出す。
// 使い方: node tests/chal_sim.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const AM = require('../js/game.js');
const ORDER = { 1: ['m_unlock', 'm_auto', 'm_power', 'm_grow', 'm_rate'], 2: ['p_auto', 'p_keep', 'p_unlock', 'p_grow', 'p_exp', 'p_gain'], 3: ['h_auto', 'h_keep', 'h_speed', 'h_exp', 'h_gain'], 4: ['x_auto', 'x_keep', 'x_all', 'x_exp', 'x_gain'] };
function shop(s) {
    for (let k = 1; k <= 4; k++) {
        let bought = true;
        while (bought) {
            bought = false;
            const ids = ORDER[k].filter((id) => !AM.upMaxed(s, id));
            const one = ids.filter((id) => AM.UP[id].max === 1 && AM.canBuyUp(s, id));
            if (one.length) { AM.buyUp(s, one[0]); bought = true; continue; }
            const rest = ids.filter((id) => AM.canBuyUp(s, id)).sort((a, b) => AM.upCost(s, a).cmp(AM.upCost(s, b)));
            if (rest.length) { AM.buyUp(s, rest[0]); bought = true; }
        }
    }
}
// 10 分以内に届く回を順にクリアしていき、クリアした回と最後の回にかかった時間を返す
function tryChal(base, id, limit = 600) {
    const s = AM.fromSave(JSON.parse(JSON.stringify(base)));
    s.auto.buy = true;
    const times = [];
    while (AM.chalDone(s, id) < AM.CHAL_MAX) {
        AM.startChallenge(s, id);
        let ok = 0;
        for (let t = 1; t <= limit; t++) { AM.tick(s, 1); AM.buyAllFactors(s); if (!s.chal) { ok = t; break; } }
        if (!ok) break;
        times.push(Math.round(ok / 60 * 10) / 10);
    }
    return times.length ? times.join('/') + '分' : 'なし';
}
const s = AM.makeDefault();
const marks = [['結晶 +5分', () => s.layers[2].count > 0, 300], ['結晶 +20分', () => s.layers[2].count > 0, 1200], ['星 +10分', () => s.layers[3].count > 0, 600], ['星 +60分', () => s.layers[3].count > 0, 3600], ['銀河 +10分', () => s.layers[4].count > 0, 600], ['銀河 +60分', () => s.layers[4].count > 0, 3600]];
let t = 0, mi = 0, since = null;
while (mi < marks.length && t < 6 * 3600) {
    AM.tick(s, 1); t++;
    AM.buyAllFactors(s); shop(s);
    for (let k = 4; k >= 1; k--) {
        const g = AM.pendingGain(s, k);
        if (g.gte(1) && g.gte(s.layers[k].total.mul(1.5).add(1).floor())) { AM.prestige(s, k); shop(s); break; }
    }
    const [name, cond, after] = marks[mi];
    if (cond()) {
        if (since === null) since = t;
        if (t - since >= after) {
            console.log(`${name} (${Math.floor(t / 60)}分):`, AM.CHALLENGES.slice(1).map((c) => `${c.id}:${tryChal(s, c.id)}`).join(' '));
            mi++; since = null;
        }
    }
}
