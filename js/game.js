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
        { key: 'mul', name: '掛け算', cur: '乗数', short: '×', req: 10, pow: 3 },
        { key: 'pow', name: '累乗', cur: '冪数', short: '^', req: 40, pow: 3 },
        { key: 'hyp', name: '超越', cur: '超数', short: '↑', req: 150, pow: 3 },
        { key: 'inf', name: '無量', cur: '無量数', short: '∞', req: 1000, pow: 3 },
    ];
    const GOAL_LOG = 1e6;   // 数が 1e1000000 に届いたら到達

    // ---- 強化 ----
    // layer: その段の通貨で買う。max: 上限（Infinity は無し）。cost(L): 次のレベルの値段。
    const UPGRADES = [
        // 掛け算（乗数）
        { id: 'm_rate', layer: 1, name: '倍速', max: Infinity, cost: (L) => D(2).pow(L), desc: (L) => `すべての因子の足し算の成長 ×2。今は ×${fmtPlain(2 ** L)}` },
        { id: 'm_grow', layer: 1, name: '掛け算の成長', max: Infinity, cost: (L) => D(2).mul(D(3).pow(L)), desc: (L) => `因子が毎秒、自分の値の何割かずつ増える。1 つ目は +5%、そのあと ×1.2 ずつ。今は +${fmtPct(growBase(L))}` },
        { id: 'm_unlock', layer: 1, name: '因子を増やす', max: 2, cost: (L) => D([5, 80][L] || 1e9), desc: (L) => (L < 2 ? `因子 ${FACTOR_NAMES[4 + L]} を使えるようにする` : '因子 E・F を使える') },
        { id: 'm_auto', layer: 1, name: '自動で買う', max: 1, cost: () => D(15), desc: () => '因子のレベルを自動で買う' },
        { id: 'm_power', layer: 1, name: '乗数の力', max: 1, cost: () => D(300), desc: () => 'この段で手に入れた乗数の合計 +1 を、生産に掛ける' },
        // 累乗（冪数）
        { id: 'p_exp', layer: 2, name: '指数', max: Infinity, cost: (L) => D(3).pow(L), desc: (L) => `因子の積を累乗する指数 ×1.1。今は ×${fmtPlain(1.1 ** L, 2)}` },
        { id: 'p_gain', layer: 2, name: '乗数を増やす', max: Infinity, cost: (L) => D(2).mul(D(4).pow(L)), desc: (L) => `手に入る乗数 ×2。今は ×${fmtPlain(2 ** L)}` },
        { id: 'p_unlock', layer: 2, name: '因子をさらに増やす', max: 2, cost: (L) => D([3, 40][L] || 1e9), desc: (L) => (L < 2 ? `因子 ${FACTOR_NAMES[6 + L]} を使えるようにする` : '因子 G・H を使える') },
        { id: 'p_auto', layer: 2, name: '自動で掛け算', max: 1, cost: () => D(5), desc: () => '手に入る乗数が今の量を超えたら、自動で掛け算の転生をする' },
        { id: 'p_keep', layer: 2, name: '掛け算の強化を残す', max: 1, cost: () => D(10), desc: () => '累乗の転生をしても「因子を増やす」「自動で買う」「乗数の力」が残る' },
        { id: 'p_grow', layer: 2, name: '成長の加速', max: 12, cost: (L) => D(2).mul(D(3).pow(L)), desc: (L) => `掛け算の成長 ×1.5。今は ×${fmtPlain(1.5 ** L, 2)}` },
        // 超越（超数）
        { id: 'h_exp', layer: 3, name: '大きな指数', max: Infinity, cost: (L) => D(3).pow(L), desc: (L) => `指数 ×1.1。今は ×${fmtPlain(1.1 ** L, 2)}` },
        { id: 'h_gain', layer: 3, name: '冪数を増やす', max: Infinity, cost: (L) => D(2).mul(D(4).pow(L)), desc: (L) => `手に入る冪数 ×2。今は ×${fmtPlain(2 ** L)}` },
        { id: 'h_auto', layer: 3, name: '自動で累乗', max: 1, cost: () => D(4), desc: () => '手に入る冪数が今の量を超えたら、自動で累乗の転生をする' },
        { id: 'h_keep', layer: 3, name: '累乗の強化を残す', max: 1, cost: () => D(8), desc: () => '超越の転生をしても、累乗と掛け算の 1 回きりの強化が残る' },
        { id: 'h_speed', layer: 3, name: '時の加速', max: 8, cost: (L) => D(2).mul(D(3).pow(L)), desc: (L) => `時間の進み +50%。今は ×${fmtPlain(1 + 0.5 * L, 1)}` },
        // 無量（無量数）
        { id: 'x_exp', layer: 4, name: '果てしない指数', max: Infinity, cost: (L) => D(3).pow(L), desc: (L) => `指数 ×1.1。今は ×${fmtPlain(1.1 ** L, 2)}` },
        { id: 'x_gain', layer: 4, name: '超数を増やす', max: Infinity, cost: (L) => D(2).mul(D(4).pow(L)), desc: (L) => `手に入る超数 ×2。今は ×${fmtPlain(2 ** L)}` },
        { id: 'x_auto', layer: 4, name: '自動で超越', max: 1, cost: () => D(3), desc: () => '手に入る超数が今の量を超えたら、自動で超越の転生をする' },
        { id: 'x_keep', layer: 4, name: '超越の強化を残す', max: 1, cost: () => D(6), desc: () => '無量の転生をしても、超越から下の 1 回きりの強化が残る' },
        { id: 'x_all', layer: 4, name: '無量の恵み', max: Infinity, cost: (L) => D(5).mul(D(4).pow(L)), desc: (L) => `乗数・冪数・超数がすべて ×2。今は ×${fmtPlain(2 ** L)}` },
    ];
    const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
    // 1 回きりの強化（残す強化の対象）
    const ONE_TIME = { 1: ['m_unlock', 'm_auto', 'm_power'], 2: ['p_unlock', 'p_auto', 'p_keep'], 3: ['h_auto', 'h_keep'] };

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
            lastSeen: 0,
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
        s.lastSeen = Math.max(0, num(p.lastSeen));
        s.appVersion = typeof p.appVersion === 'string' ? p.appVersion : '';
        return s;
    }

    // ---- 計算 ----
    const lv = (s, id) => s.up[id] || 0;
    function factorCount(s) { return 4 + lv(s, 'm_unlock') + lv(s, 'p_unlock'); }
    function addRateMul(s) { return D(2).pow(lv(s, 'm_rate')); }
    function addRate(s, i) { return addRateMul(s).mul(s.factors[i].L); }
    function growRate(s) { return growBase(lv(s, 'm_grow')) * 1.5 ** lv(s, 'p_grow'); }
    function exponent(s) { return 1.1 ** (lv(s, 'p_exp') + lv(s, 'h_exp') + lv(s, 'x_exp')); }
    function speed(s) { return 1 + 0.5 * lv(s, 'h_speed'); }
    function logMult(s) {
        let l = 0;
        if (lv(s, 'm_power')) l += s.layers[1].total.add(1).log10();
        return l;
    }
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
        updateSeen(s);
        if (!s.reached && ln >= GOAL_LOG) s.reached = true;
        runAutos(s);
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
        resetRun(s);
        if (k > s.seen) s.seen = k;
        return true;
    }
    function resetRun(s) {
        s.n = D(0);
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
        makeDefault, fromSave, lv, factorCount, addRate, addRateMul, growRate, exponent, speed, logMult,
        logFactorProduct, logProduction, production, gainMult, passiveMult, PASSIVE_POW, logN, pendingGain, nextGainLog,
        factorCost, factorAvailable, buyFactor, buyFactorMax, buyAllFactors,
        upCost, upMaxed, canBuyUp, buyUp, buyUpMax, tick, runAutos, canPrestige, prestige, catchUp,
    };
});
