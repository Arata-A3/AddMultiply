// AddMultiply のゲームの仕組み（画面に頼らない部分）。ブラウザでも Node でも動く。
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('../lib/break_infinity.min.js'));
    else root.AM = factory(root.Decimal);
})(typeof self !== 'undefined' ? self : this, function (Decimal) {
    'use strict';

    const D = (x) => (x instanceof Decimal ? x : new Decimal(x));
    function toDec(v) {
        try {
            const d = D(v === undefined || v === null || v === '' ? 0 : v);
            return Number.isFinite(d.mantissa) && Number.isFinite(d.exponent) && !Number.isNaN(d.mantissa) ? d : D(0);
        } catch (e) { return D(0); }
    }

    // ---- 因子 ----
    const FACTOR_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const FACTOR_BASE = [5, 40, 1.5e3, 8e4, 1e7, 3e9, 1e13, 1e17];     // 最初の 1 レベルの値段
    const FACTOR_GROW = [1.35, 1.45, 1.6, 1.8, 2.0, 2.3, 2.6, 3.0];    // 1 レベルごとの値段の伸び
    const FACTOR_COUNT = 8;

    // ---- 転生の段 ----
    // gain = floor((log10(数) / req)^pow × 倍率)。数の桁に対して多項式なので、強化が暴走しない。
    const LAYERS = [
        null,
        { key: 'mul', name: 'かけら', cur: 'かけら', short: '×', req: 10, pow: 3 },
        { key: 'pow', name: '結晶', cur: '結晶', short: '^', req: 40, pow: 3 },
        { key: 'hyp', name: '星', cur: '星', short: '↑', req: 150, pow: 3 },
        { key: 'inf', name: '銀河', cur: '銀河', short: '∞', req: 1000, pow: 3 },
    ];
    const GOAL_LOG = 1e6;   // 数が 1e1000000 に届いたら到達

    // ---- 強化 ----
    // layer: その段の通貨で買う。max: 上限（Infinity は無し）。cost(L): 次のレベルの値段。
    const UPGRADES = [
        // 段1 かけら
        { id: 'm_rate', layer: 1, name: '足す量を増やす', max: Infinity, cost: (L) => D(2).pow(L), desc: (L) => `因子に毎秒足す量が ×2 になる。今は ×${fmtPlain(2 ** L)}` },
        { id: 'm_grow', layer: 1, name: '掛けて増やす', max: Infinity, cost: (L) => D(2).mul(D(3).pow(L)), desc: (L) => `因子が毎秒、自分の値の何 % かずつ増えるようになる。上げるほど割合が大きくなる。今は毎秒 +${fmtPct(growBase(L))}` },
        { id: 'm_unlock', layer: 1, name: '因子を増やす', max: 2, cost: (L) => D([5, 80][L] || 1e9), desc: (L) => (L < 2 ? `因子 ${FACTOR_NAMES[4 + L]} を使えるようにする。掛ける因子が 1 つ増える` : '因子 E・F を使える') },
        { id: 'm_auto', layer: 1, name: '自動で育てる', max: 1, cost: () => D(15), desc: () => '因子を自動で育てる' },
        { id: 'm_power', layer: 1, name: 'かけらの力', max: 1, cost: () => D(300), desc: () => 'これまでに手に入れたかけらの数 +1 を、毎秒の生産に掛ける' },
        // 段2 結晶
        { id: 'p_exp', layer: 2, name: 'べき乗を強くする', max: Infinity, cost: (L) => D(3).pow(L), desc: (L) => `因子を掛けた数を何乗するかが ×1.1 になる。今は ×${fmtPlain(1.1 ** L, 2)}` },
        { id: 'p_gain', layer: 2, name: 'かけらを多く', max: Infinity, cost: (L) => D(2).mul(D(4).pow(L)), desc: (L) => `手に入るかけらが ×2 になる。今は ×${fmtPlain(2 ** L)}` },
        { id: 'p_unlock', layer: 2, name: '因子をさらに増やす', max: 2, cost: (L) => D([3, 40][L] || 1e9), desc: (L) => (L < 2 ? `因子 ${FACTOR_NAMES[6 + L]} を使えるようにする。掛ける因子が 1 つ増える` : '因子 G・H を使える') },
        { id: 'p_auto', layer: 2, name: '自動でかけらに', max: 1, cost: () => D(5), desc: () => '手に入るかけらが今持っている数を超えたら、自動でかけらに変える' },
        { id: 'p_keep', layer: 2, name: 'かけらの強化を残す', max: 1, cost: () => D(10), desc: () => '結晶に変えても「因子を増やす」「自動で育てる」「かけらの力」が残る' },
        { id: 'p_grow', layer: 2, name: '掛けて増やすを強く', max: 12, cost: (L) => D(2).mul(D(3).pow(L)), desc: (L) => `「掛けて増やす」の割合が ×1.5 になる。今は ×${fmtPlain(1.5 ** L, 2)}` },
        // 段3 星
        { id: 'h_exp', layer: 3, name: 'べき乗をもっと強く', max: Infinity, cost: (L) => D(3).pow(L), desc: (L) => `因子を掛けた数を何乗するかが ×1.1 になる。今は ×${fmtPlain(1.1 ** L, 2)}` },
        { id: 'h_gain', layer: 3, name: '結晶を多く', max: Infinity, cost: (L) => D(2).mul(D(4).pow(L)), desc: (L) => `手に入る結晶が ×2 になる。今は ×${fmtPlain(2 ** L)}` },
        { id: 'h_auto', layer: 3, name: '自動で結晶に', max: 1, cost: () => D(4), desc: () => '手に入る結晶が今持っている数を超えたら、自動で結晶に変える' },
        { id: 'h_keep', layer: 3, name: '結晶の強化を残す', max: 1, cost: () => D(8), desc: () => '星に変えても、結晶とかけらの 1 回きりの強化が残る' },
        { id: 'h_speed', layer: 3, name: '時間を速める', max: 8, cost: (L) => D(2).mul(D(3).pow(L)), desc: (L) => `すべてが進む速さ +50%。今は ×${fmtPlain(1 + 0.5 * L, 1)}` },
        // 段4 銀河
        { id: 'x_exp', layer: 4, name: 'べき乗をさらに強く', max: Infinity, cost: (L) => D(3).pow(L), desc: (L) => `因子を掛けた数を何乗するかが ×1.1 になる。今は ×${fmtPlain(1.1 ** L, 2)}` },
        { id: 'x_gain', layer: 4, name: '星を多く', max: Infinity, cost: (L) => D(2).mul(D(4).pow(L)), desc: (L) => `手に入る星が ×2 になる。今は ×${fmtPlain(2 ** L)}` },
        { id: 'x_auto', layer: 4, name: '自動で星に', max: 1, cost: () => D(3), desc: () => '手に入る星が今持っている数を超えたら、自動で星に変える' },
        { id: 'x_keep', layer: 4, name: '星の強化を残す', max: 1, cost: () => D(6), desc: () => '銀河に変えても、星から下の 1 回きりの強化が残る' },
        { id: 'x_all', layer: 4, name: '銀河の恵み', max: Infinity, cost: (L) => D(5).mul(D(4).pow(L)), desc: (L) => `手に入るかけら・結晶・星がすべて ×2 になる。今は ×${fmtPlain(2 ** L)}` },
    ];
    const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
    // 1 回きりの強化（残す強化の対象）
    const ONE_TIME = { 1: ['m_unlock', 'm_auto', 'm_power'], 2: ['p_unlock', 'p_auto', 'p_keep'], 3: ['h_auto', 'h_keep'] };

    // ---- チャレンジ ----
    // 1 つのチャレンジは CHAL_MAX 回までクリアでき、回ごとに目標が上がり、ご褒美が重なる。
    // rule: 縛り。goals: 回ごとの目標の数（log10）。per: 1 回ごとのご褒美の倍率。
    const CHAL_MAX = 5;
    const CHALLENGES = [
        null,
        { id: 1, name: '因子は 4 つだけ', rule: '使える因子が A から D の 4 つだけになる', goals: [40, 80, 150, 300, 600], per: 4, reward: '因子に毎秒足す量' },
        { id: 2, name: '掛けて増やせない', rule: '「掛けて増やす」が効かず、因子は足し算だけで育つ', goals: [20, 30, 45, 70, 110], per: 1.15, reward: '「掛けて増やす」の割合' },
        { id: 3, name: 'べき乗なし', rule: '因子を掛けた数を何乗もできない', goals: [40, 80, 150, 300, 600], per: 1.03, reward: '因子を掛けた数を何乗するか' },
        { id: 4, name: '足す量が増えない', rule: '「足す量を増やす」が効かない', goals: [50, 100, 200, 400, 800], per: 1.15, reward: 'すべてが進む速さ' },
        { id: 5, name: 'すべての縛り', rule: 'ほかの 4 つの縛りがすべてかかる', goals: [15, 20, 30, 45, 70], per: 3, reward: '手に入るかけら・結晶・星' },
    ];
    const CHAL_RULES = { 1: ['four'], 2: ['nogrow'], 3: ['nopow'], 4: ['norate'], 5: ['four', 'nogrow', 'nopow', 'norate'] };
    function chalRule(s, r) { return !!s.chal && CHAL_RULES[s.chal].includes(r); }
    function chalDone(s, id) { return s.chalDone[id] || 0; }
    function chalGoal(s, id) { return CHALLENGES[id].goals[Math.min(chalDone(s, id), CHAL_MAX - 1)]; }
    function chalReward(s, id) { return CHALLENGES[id].per ** chalDone(s, id); }
    function chalUnlocked(s) { return s.layers[2].count > 0 || Object.keys(s.chalDone).length > 0; }

    // ---- 実績 ----
    const ACH_MULT = 1.1;   // 実績 1 つごとに毎秒の生産に掛ける
    const lg = (s) => (s.n.gt(0) ? s.n.log10() : -Infinity);
    const ACHIEVEMENTS = [
        { id: 'f_b', name: '2 つ目の因子', desc: '因子 B を育てる', test: (s) => s.factors[1].L > 0 },
        { id: 'f_d', name: '4 つを掛ける', desc: '因子 A から D をすべて育てる', test: (s) => s.factors[3].L > 0 },
        { id: 'n6', name: '百万', desc: '数を 1e6 にする', test: (s) => lg(s) >= 6 },
        { id: 'l1_1', name: 'はじめてのかけら', desc: 'かけらに変える', test: (s) => s.layers[1].count > 0 },
        { id: 'f_e', name: '5 つ目の因子', desc: '因子 E を使えるようにする', test: (s) => s.up.m_unlock > 0 },
        { id: 'auto', name: 'おまかせ', desc: '「自動で育てる」を手に入れる', test: (s) => s.up.m_auto > 0 },
        { id: 'a100', name: '育ての名人', desc: '因子 A を Lv 100 にする', test: (s) => s.factors[0].L >= 100 },
        { id: 'n25', name: '25 桁', desc: '数を 1e25 にする', test: (s) => lg(s) >= 25 },
        { id: 'l1_10', name: 'かけら集め', desc: 'かけらに 10 回変える', test: (s) => s.layers[1].count >= 10 },
        { id: 'l2_1', name: 'はじめての結晶', desc: '結晶に変える', test: (s) => s.layers[2].count > 0 },
        { id: 'f_h', name: '8 つを掛ける', desc: '因子 H を使えるようにする', test: (s) => s.up.p_unlock >= 2 },
        { id: 'n100', name: '100 桁', desc: '数を 1e100 にする', test: (s) => lg(s) >= 100 },
        { id: 'c1', name: 'はじめてのクリア', desc: 'チャレンジを 1 つクリアする', test: (s) => Object.keys(s.chalDone).length >= 1 },
        { id: 'l2_10', name: '結晶集め', desc: '結晶に 10 回変える', test: (s) => s.layers[2].count >= 10 },
        { id: 'l3_1', name: 'はじめての星', desc: '星に変える', test: (s) => s.layers[3].count > 0 },
        { id: 'n500', name: '500 桁', desc: '数を 1e500 にする', test: (s) => lg(s) >= 500 },
        { id: 'speed', name: '時を駆ける', desc: '「時間を速める」を最大にする', test: (s) => s.up.h_speed >= 8 },
        { id: 'c5', name: 'ひと通り', desc: '5 つのチャレンジをすべてクリアする', test: (s) => Object.keys(s.chalDone).length >= 5 },
        { id: 'c25', name: '縛りの達人', desc: 'すべてのチャレンジを 5 回ずつクリアする', test: (s) => CHALLENGES.slice(1).every((c) => chalDone(s, c.id) >= CHAL_MAX) },
        { id: 'l3_10', name: '星集め', desc: '星に 10 回変える', test: (s) => s.layers[3].count >= 10 },
        { id: 'l4_1', name: 'はじめての銀河', desc: '銀河に変える', test: (s) => s.layers[4].count > 0 },
        { id: 'n5000', name: '5000 桁', desc: '数を 1e5000 にする', test: (s) => lg(s) >= 5000 },
        { id: 'l4_5', name: '銀河をめぐる', desc: '銀河に 5 回変える', test: (s) => s.layers[4].count >= 5 },
        { id: 'n1e5', name: '10 万桁', desc: '数を 1e100000 にする', test: (s) => lg(s) >= 1e5 },
        { id: 'goal', name: '果てまで', desc: '数を 1e1000000 にする', test: (s) => s.reached },
    ];
    function achCount(s) { return ACHIEVEMENTS.reduce((n, a) => n + (s.ach[a.id] ? 1 : 0), 0); }
    function achLog(s) { return achCount(s) * Math.log10(ACH_MULT); }
    // 新しく手に入った実績を s.ach に入れ、s.newAch に積む（画面が知らせて空にする）
    function checkAch(s) {
        for (const a of ACHIEVEMENTS) {
            if (s.ach[a.id] || !a.test(s)) continue;
            s.ach[a.id] = 1;
            (s.newAch || (s.newAch = [])).push(a.id);
        }
    }

    function fmtPlain(x, digits = 0) {
        if (x >= 1e5) return x.toExponential(2).replace('e+', 'e');
        return digits ? x.toFixed(digits) : String(Math.round(x));
    }
    function growBase(L) { return L > 0 ? 0.05 * 1.2 ** (L - 1) : 0; }
    function fmtPct(x) { return (x * 100).toFixed(1) + '%'; }

    // ---- 状態 ----
    function makeDefault() {
        return {
            saveVersion: 1,
            appVersion: '',
            n: D(0),
            runTime: 0,          // この段（掛け算の転生から）の経過秒
            factors: Array.from({ length: FACTOR_COUNT }, (_, i) => ({ L: i === 0 ? 1 : 0, v: D(1) })),
            layers: [null, ...[1, 2, 3, 4].map(() => ({ amt: D(0), total: D(0), count: 0, time: 0 }))],
            up: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
            auto: { buy: true, l1: true, l2: true, l3: true },
            seen: 0,             // 見えるようになった段（0〜4）
            bestLog: 0,          // これまでの数の最大（log10）
            playTime: 0,
            reached: false,      // 目標に届いた
            goalShown: false,    // 届いたお知らせを出した
            notation: 'sci',
            appearance: 'system',
            sound: true,         // 効果音
            volume: 0.5,
            lastSeen: 0,
            ach: {},             // 手に入れた実績
            chal: 0,             // 挑んでいるチャレンジ（0 はなし）
            chalDone: {},        // クリアしたチャレンジ
            hist: { iv: HIST_IV, pts: [], ev: [] },   // 数の記録（グラフ用）
        };
    }

    // セーブの形から戻す（足りない項目は初期値）
    function fromSave(p) {
        const s = makeDefault();
        if (!p || typeof p !== 'object') return s;
        s.n = toDec(p.n);
        const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
        s.runTime = Math.max(0, num(p.runTime));
        if (Array.isArray(p.factors)) p.factors.slice(0, FACTOR_COUNT).forEach((f, i) => {
            if (!f) return;
            s.factors[i].L = Math.max(i === 0 ? 1 : 0, Math.floor(num(f.L, s.factors[i].L)));
            const v = toDec(f.v);
            s.factors[i].v = v.lt(1) ? D(1) : v;
        });
        if (Array.isArray(p.layers)) for (let k = 1; k <= 4; k++) {
            const l = p.layers[k];
            if (!l) continue;
            s.layers[k] = { amt: toDec(l.amt), total: toDec(l.total), count: Math.max(0, Math.floor(num(l.count))), time: Math.max(0, num(l.time)) };
        }
        if (p.up && typeof p.up === 'object') UPGRADES.forEach((u) => {
            const L = Math.max(0, Math.floor(num(p.up[u.id])));
            s.up[u.id] = Math.min(L, u.max);
        });
        if (p.auto && typeof p.auto === 'object') Object.keys(s.auto).forEach((k) => { if (typeof p.auto[k] === 'boolean') s.auto[k] = p.auto[k]; });
        s.seen = Math.min(4, Math.max(0, Math.floor(num(p.seen))));
        s.bestLog = Math.max(0, num(p.bestLog));
        s.playTime = Math.max(0, num(p.playTime));
        s.reached = !!p.reached;
        s.goalShown = !!p.goalShown;
        s.notation = p.notation === 'suffix' ? 'suffix' : 'sci';
        s.appearance = ['light', 'dark'].includes(p.appearance) ? p.appearance : 'system';
        if (typeof p.sound === 'boolean') s.sound = p.sound;
        if (p.volume !== undefined) s.volume = Math.min(1, Math.max(0, num(p.volume, 0.5)));
        s.lastSeen = Math.max(0, num(p.lastSeen));
        s.appVersion = typeof p.appVersion === 'string' ? p.appVersion : '';
        if (p.ach && typeof p.ach === 'object') ACHIEVEMENTS.forEach((a) => { if (p.ach[a.id]) s.ach[a.id] = 1; });
        if (p.chalDone && typeof p.chalDone === 'object') for (let i = 1; i < CHALLENGES.length; i++) { const c = Math.min(CHAL_MAX, Math.max(0, Math.floor(num(p.chalDone[i])))); if (c) s.chalDone[i] = c; }
        const ch = Math.floor(num(p.chal));
        s.chal = ch >= 1 && ch < CHALLENGES.length ? ch : 0;
        const h = p.hist;
        if (h && typeof h === 'object') {
            const pairs = (a) => (Array.isArray(a) ? a.filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1])).map((x) => [x[0], x[1]]) : []);
            s.hist.pts = pairs(h.pts).slice(-HIST_MAX);
            s.hist.ev = pairs(h.ev).filter((x) => x[1] >= 1 && x[1] <= 4).slice(-EV_MAX);
            s.hist.iv = Math.max(HIST_IV, num(h.iv, HIST_IV));
        }
        return s;
    }

    // ---- 計算 ----
    const lv = (s, id) => s.up[id] || 0;
    function factorCount(s) { return chalRule(s, 'four') ? 4 : 4 + lv(s, 'm_unlock') + lv(s, 'p_unlock'); }
    function addRateMul(s) { return D(2).pow(chalRule(s, 'norate') ? 0 : lv(s, 'm_rate')).mul(chalReward(s, 1)); }
    function addRate(s, i) { return addRateMul(s).mul(s.factors[i].L); }
    function growRate(s) { return chalRule(s, 'nogrow') ? 0 : growBase(lv(s, 'm_grow')) * 1.5 ** lv(s, 'p_grow') * chalReward(s, 2); }
    function exponent(s) { return chalRule(s, 'nopow') ? 1 : 1.1 ** (lv(s, 'p_exp') + lv(s, 'h_exp') + lv(s, 'x_exp')) * chalReward(s, 3); }
    function speed(s) { return (1 + 0.5 * lv(s, 'h_speed')) * chalReward(s, 4); }
    // かけらの力（log10）
    function logPowerMult(s) { return lv(s, 'm_power') ? s.layers[1].total.add(1).log10() : 0; }
    function logMult(s) { return logPowerMult(s) + achLog(s); }
    function logFactorProduct(s) {
        let l = 0;
        const c = factorCount(s);
        for (let i = 0; i < c; i++) l += s.factors[i].v.log10();
        return l;
    }
    // 数の桁の上限（これを超えると計算が壊れるので止める）
    const MAX_LOG = 1e15, MAX_V_LOG = 1e13;
    function logProduction(s) { return Math.min(MAX_LOG, logMult(s) + exponent(s) * logFactorProduct(s)); }
    function production(s) { return Decimal.pow(10, logProduction(s)); }
    function gainMult(s, k) {
        let all = D(2).pow(lv(s, 'x_all'));
        if (k < 4) all = all.mul(passiveMult(s, k));
        if (k < 4) all = all.mul(chalReward(s, 5));
        if (k === 1) return D(2).pow(lv(s, 'p_gain')).mul(all);
        if (k === 2) return D(2).pow(lv(s, 'h_gain')).mul(all);
        if (k === 3) return D(2).pow(lv(s, 'x_gain')).mul(all);
        return D(1);
    }
    // 1 つ上の段で手に入れた通貨の合計が、下の段の獲得を増やす
    const PASSIVE_POW = 0.5;
    function passiveMult(s, k) { return s.layers[k + 1].total.add(1).pow(PASSIVE_POW); }
    function logN(s) { return s.n.gt(0) ? s.n.log10() : -Infinity; }
    function pendingGain(s, k) {
        const L = LAYERS[k], ln = logN(s);
        if (!(ln >= L.req)) return D(0);
        return D(gainBase(ln / L.req, L.pow)).mul(gainMult(s, k)).floor();
    }
    // 条件の SOFTCAP 倍を超えた分は伸びを弱める（強化が暴走しないように）
    const SOFTCAP = 4, SOFT_DIV = 3;
    function gainBase(r, p) {
        if (r <= SOFTCAP) return Math.pow(r, p);
        return Math.pow(SOFTCAP, p) * Math.pow(r / SOFTCAP, p / SOFT_DIV);
    }
    function gainBaseInv(g, p) {   // gainBase の逆（log10(g) から r）
        const lg = g, cap = p * Math.log10(SOFTCAP);
        if (lg <= cap) return Math.pow(10, lg / p);
        return SOFTCAP * Math.pow(10, (lg - cap) * SOFT_DIV / p);
    }
    // 次の 1 つが手に入る数（log10）
    function nextGainLog(s, k) {
        const L = LAYERS[k];
        const g = pendingGain(s, k).add(1);
        return L.req * gainBaseInv(g.div(gainMult(s, k)).log10(), L.pow);
    }

    function factorCost(s, i) {
        const L = s.factors[i].L - (i === 0 ? 1 : 0);
        return D(FACTOR_BASE[i]).mul(D(FACTOR_GROW[i]).pow(L));
    }
    function factorAvailable(s, i) { return i < factorCount(s); }
    function buyFactor(s, i) {
        if (!factorAvailable(s, i)) return false;
        const c = factorCost(s, i);
        if (s.n.lt(c)) return false;
        s.n = s.n.sub(c);
        s.factors[i].L += 1;
        return true;
    }
    // 買えるだけ買う（値段は等比なので計算で出す）。買った数を返す。
    function buyFactorMax(s, i) {
        if (!factorAvailable(s, i)) return 0;
        const c = factorCost(s, i), g = FACTOR_GROW[i];
        if (s.n.lt(c)) return 0;
        // c × (g^k - 1)/(g - 1) ≤ n
        const k = Math.floor(s.n.mul(g - 1).div(c).add(1).log10() / Math.log10(g));
        if (!(k >= 1)) return buyFactor(s, i) ? 1 : 0;
        const total = c.mul(D(g).pow(k).sub(1)).div(g - 1);
        if (total.gt(s.n)) { // 丸めの誤差
            const k2 = k - 1;
            if (k2 < 1) return buyFactor(s, i) ? 1 : 0;
            s.n = s.n.sub(c.mul(D(g).pow(k2).sub(1)).div(g - 1)).max(0);
            s.factors[i].L += k2;
            return k2;
        }
        s.n = s.n.sub(total).max(0);
        s.factors[i].L += k;
        return k;
    }
    function buyAllFactors(s) {
        let n = 0;
        for (let r = 0; r < 3; r++) for (let i = factorCount(s) - 1; i >= 0; i--) n += buyFactorMax(s, i);
        return n;
    }

    function upCost(s, id) { return UP[id].cost(lv(s, id)); }
    function upMaxed(s, id) { return lv(s, id) >= UP[id].max; }
    function canBuyUp(s, id) {
        const u = UP[id];
        return !upMaxed(s, id) && s.layers[u.layer].amt.gte(upCost(s, id));
    }
    function buyUpMax(s, id, cap = 10000) {
        let n = 0;
        while (n < cap && buyUp(s, id)) n++;
        return n;
    }
    function buyUp(s, id) {
        if (!canBuyUp(s, id)) return false;
        const u = UP[id];
        s.layers[u.layer].amt = s.layers[u.layer].amt.sub(upCost(s, id));
        s.up[id] += 1;
        return true;
    }

    // ---- 数の記録（グラフ用） ----
    // pts: [遊んだ秒, 数の桁 log10]。多くなったら 1 つおきに間引いて、記録の間隔を倍にする。
    // ev: [遊んだ秒, 段]。上の段に変えたとき。
    const HIST_IV = 2, HIST_MAX = 480, EV_MAX = 240;
    const r1 = (x) => Math.round(x * 10) / 10, r3 = (x) => Math.round(x * 1000) / 1000;
    function histPush(s, l) {
        const h = s.hist;
        h.pts.push([r1(s.playTime), r3(Math.max(0, l))]);
        if (h.pts.length > HIST_MAX) {
            const last = h.pts[h.pts.length - 1];
            h.pts = h.pts.filter((_, i) => i % 2 === 0);
            if (h.pts[h.pts.length - 1] !== last) h.pts.push(last);
            h.iv *= 2;
        }
    }
    function histRecord(s) {
        const p = s.hist.pts, last = p[p.length - 1];
        if (!last || s.playTime - last[0] >= s.hist.iv) histPush(s, logN(s));
    }
    function histEvent(s, k) {
        const ev = s.hist.ev;
        ev.push([r1(s.playTime), k]);
        if (ev.length > EV_MAX) {
            // いちばん下の段の印を 1 つおきに減らす
            const lo = Math.min(...ev.map((e) => e[1]));
            let n = 0;
            s.hist.ev = ev.filter((e) => e[1] !== lo || n++ % 2 === 0);
        }
    }

    // ---- 時間を進める ----
    // dt: 実際の秒。返り値なし。自動の転生も行う。
    function tick(s, dt) {
        if (!(dt > 0)) return;
        s.playTime += dt;
        const gdt = dt * speed(s);
        s.runTime += gdt;
        for (let k = 1; k <= 4; k++) s.layers[k].time += gdt;
        // 生産（区間の始めの値で積む）
        const p = production(s);
        s.n = s.n.add(p.mul(gdt));
        if (s.n.exponent > MAX_LOG) s.n = Decimal.pow(10, MAX_LOG);
        // 因子の成長: dv/dt = a + k v
        const c = factorCount(s), k = growRate(s);
        for (let i = 0; i < c; i++) {
            const f = s.factors[i];
            const a = addRate(s, i);
            if (k > 0) {
                const le = k * gdt * Math.LOG10E;
                if (le + f.v.add(a.div(k)).log10() > MAX_V_LOG) { f.v = Decimal.pow(10, MAX_V_LOG); continue; }
                const e = Decimal.pow(10, le);
                const ak = a.div(k);
                f.v = f.v.add(ak).mul(e).sub(ak);
            } else {
                f.v = f.v.add(a.mul(gdt));
            }
        }
        const ln = logN(s);
        if (ln > s.bestLog) s.bestLog = ln;
        histRecord(s);
        updateSeen(s);
        if (!s.reached && ln >= GOAL_LOG) s.reached = true;
        if (s.chal && ln >= chalGoal(s, s.chal)) completeChallenge(s);
        runAutos(s);
        checkAch(s);
    }
    function updateSeen(s) {
        const ln = logN(s);
        for (let k = 4; k >= 1; k--) {
            if (s.seen >= k) break;
            if (ln >= LAYERS[k].req || s.layers[k].count > 0) { s.seen = k; break; }
        }
    }
    function runAutos(s) {
        if (lv(s, 'm_auto') && s.auto.buy) buyAllFactors(s);
        if (s.chal) return;   // チャレンジ中は自動で変えない（終わってしまうため）
        // 上の段から順に（上の段の転生で下は消えるため）
        if (lv(s, 'x_auto') && s.auto.l3) { const g = pendingGain(s, 3); if (g.gte(1) && g.gt(s.layers[3].amt)) prestige(s, 3); }
        if (lv(s, 'h_auto') && s.auto.l2) { const g = pendingGain(s, 2); if (g.gte(1) && g.gt(s.layers[2].amt)) prestige(s, 2); }
        if (lv(s, 'p_auto') && s.auto.l1) { const g = pendingGain(s, 1); if (g.gte(1) && g.gt(s.layers[1].amt)) prestige(s, 1); }
    }

    // ---- 転生 ----
    function canPrestige(s, k) { return pendingGain(s, k).gte(1); }
    function keptOneTime(s, j) {
        // 段 j の 1 回きりの強化が、上の段の転生で残るか
        if (j === 1) return lv(s, 'p_keep') || lv(s, 'h_keep') || lv(s, 'x_keep');
        if (j === 2) return lv(s, 'h_keep') || lv(s, 'x_keep');
        if (j === 3) return lv(s, 'x_keep');
        return false;
    }
    function prestige(s, k) {
        const g = pendingGain(s, k);
        if (g.lt(1)) return false;
        s.chal = 0;   // 上の段に変えるとチャレンジは終わる
        const L = s.layers[k];
        L.amt = L.amt.add(g);
        L.total = L.total.add(g);
        L.count += 1;
        L.time = 0;
        // 下の段を消す
        for (let j = 1; j < k; j++) {
            const keep = keptOneTime(s, j);
            s.layers[j].amt = D(0);
            s.layers[j].total = D(0);
            s.layers[j].time = 0;
            UPGRADES.filter((u) => u.layer === j).forEach((u) => {
                if (keep && ONE_TIME[j] && ONE_TIME[j].includes(u.id)) return;
                s.up[u.id] = 0;
            });
        }
        histEvent(s, k);
        resetRun(s);
        if (k > s.seen) s.seen = k;
        return true;
    }
    // ---- チャレンジの出入り ----
    function startChallenge(s, id) {
        if (!chalUnlocked(s) || !CHALLENGES[id] || chalDone(s, id) >= CHAL_MAX) return false;
        s.chal = id;
        resetRun(s);
        return true;
    }
    function leaveChallenge(s) {
        if (!s.chal) return false;
        s.chal = 0;
        resetRun(s);
        return true;
    }
    function completeChallenge(s) {
        const id = s.chal;
        s.chalDone[id] = chalDone(s, id) + 1;
        s.chal = 0;
        resetRun(s);
        (s.newChal || (s.newChal = [])).push(id);
    }
    function resetRun(s) {
        // 戻る前と後を記録して、グラフで落ちる所がはっきり見えるようにする
        histPush(s, logN(s));
        s.n = D(0);
        histPush(s, 0);
        s.runTime = 0;
        s.factors.forEach((f, i) => { f.L = i === 0 ? 1 : 0; f.v = D(1); });
    }

    // 裏に回っていた分をまとめて進める（自動の購入・転生も効くよう、いくつかに分ける）
    function catchUp(s, sec, maxSec = 24 * 3600) {
        sec = Math.min(Math.max(0, sec), maxSec);
        if (sec <= 0) return 0;
        const steps = Math.min(2000, Math.max(1, Math.ceil(sec / 0.5)));
        const dt = sec / steps;
        for (let i = 0; i < steps; i++) tick(s, dt);
        return sec;
    }

    return {
        Decimal, D, toDec, FACTOR_NAMES, FACTOR_COUNT, LAYERS, UPGRADES, UP, GOAL_LOG,
        CHALLENGES, CHAL_MAX, ACHIEVEMENTS, ACH_MULT, chalUnlocked, chalDone, chalGoal, chalReward, startChallenge, leaveChallenge, achCount, achLog, logPowerMult, checkAch,
        makeDefault, fromSave, lv, factorCount, addRate, addRateMul, growRate, exponent, speed, logMult,
        logFactorProduct, logProduction, production, gainMult, passiveMult, PASSIVE_POW, logN, pendingGain, nextGainLog,
        factorCost, factorAvailable, buyFactor, buyFactorMax, buyAllFactors,
        upCost, upMaxed, canBuyUp, buyUp, buyUpMax, tick, runAutos, canPrestige, prestige, catchUp, HIST_MAX,
    };
});
