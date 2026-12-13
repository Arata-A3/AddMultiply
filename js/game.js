// AddMultiply のゲームの仕組み（画面に頼らない部分）。ブラウザでも Node でも動く。
// 段ごとにすることが変わる。
//   1. 均衡: 掛ける数 A・B・C… を育てる。全部を掛けた数が毎秒の生産。育てる値段は全部で共通なので、
//      数がそろっているほど掛け算は大きくなる（いちばん小さい数から育てるのが速い）。
//   2. 演算: 数のカードと「+」「×」を並べて式を作る。左から順に計算した答えが、毎秒の生産に掛かる。
//      1 のような小さい数は、掛けるより先に足したほうが大きい。
//   3. 分割: 種で世界を作り、世界ごとに決まりを選ぶ。世界は裏で自動で育ち、決まりごとに違う効き目を本体に返す。
//   4. 塔: 石で階を順に建てる。階ごとに、下の段の作業を自動にしたり強めたりする。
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
    const SAVE_VERSION = 2;

    // ---- 均衡: 掛ける数 ----
    const NUM_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const NUM_COUNT = 8;
    const NUM_START = 2;                       // はじめから使える数
    const NUM_OPEN_COST = [0, 0, 100, 3e3, 1e5, 5e6];   // 惑星の中で C〜F を使えるようにする値段
    const GROW_BASE = 5, GROW_RATE = 1.23;     // レベルアップの値段 = GROW_BASE × GROW_RATE^(この回のレベルアップの回数)
    // レベルアップの候補。w: 出やすさ。tag: 0 よく出る、1 ときどき、2 めずらしい
    const OFFER_KINDS = {
        add: { w: 42, tag: 0 },     // 1 つを +1
        add2: { w: 10, tag: 1 },    // 1 つを +2
        low: { w: 7, tag: 1 },      // いちばん小さい倍率を +2
        two: { w: 8, tag: 1 },      // 2 つを +1 ずつ
        luck: { w: 5, tag: 1 },     // どれか 1 つを +3（選ぶまで分からない）
        cheap: { w: 6, tag: 1 },    // このあと 3 回、値段が半分
        gift: { w: 5, tag: 1 },     // 払った値段の 2 倍のエネルギーをもらう
        open: { w: 6, tag: 1 },     // 倍率を 1 つ増やす（C〜F）
        dbl: { w: 4, tag: 1 },      // 次に選ぶ候補が 2 回分効く（重ねると 4 回、8 回）
        echo: { w: 5, tag: 1 },     // さっき選んだ候補をもう一度
        all: { w: 2, tag: 2 },      // 全部を +1
        grow: { w: 3, tag: 2 },     // この回の間、上げる量が 1 割増える
    };
    const OFFER_N = 3, CHEAP_N = 3;
    const GROW_UP = 0.1;   // 上げ幅アップ 1 回で、上げる量が何割増えるか
    const OPEN_AT = [0, 0, 18, 40, 62, 88];   // C〜F が候補に出始めるレベルアップの回数
    const OPEN_PITY = 6;                      // 出始めてからこの回数たっても出ていなければ、必ず出す
    const START_N = 5;                         // 最初に持っている数

    // ---- 演算: カード ----
    const CARD_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const CARD_BASE = { 1: 1, 2: 3, 3: 5, 4: 8, 5: 11, 6: 15, 7: 19, 8: 23, 9: 27 };   // 1 枚目の値段（点）
    const CARD_RATE = 1.6;                     // 同じカードを持つほど値段が上がる
    const SLOT_START = 3, SLOT_MAX = 12;
    const CARD_UP_RATE = 3;                    // カードを強くするたびに、次の値段がこの倍になる
    // 段ごとの重さ: level が steps の所を越えるたびに、1 つ越えるごとに 1 回分ずつ重くなる。
    // shift だけ後ろにずれる（下の段を何周したかで増える）。越えた分の合計を返す
    function heavy(level, steps, shift) { let e = 0; for (const t of steps) e += Math.max(0, level - (t + shift)); return e; }
    // 段 1: レベルアップの回数がこの所を越えると、値段がさらに重くなる。星のかけらに換えるたびに後ろにずれる
    const HEAVY1 = { steps: [50, 65, 80, 95], shift: 15, rate: 1.06 };
    // 段 2: カードを強くした回数がこの所を越えると、値段がさらに重くなる。惑星の核に換えるたびに後ろにずれる
    const HEAVY2 = { steps: [8, 14, 20], shift: 4, rate: 2 };
    // 段 3: 惑星の生産（桁）がこの所を越えると、越えた分の伸びが鈍る。石に換えるたびに後ろにずれる
    const HEAVY3 = { steps: [10, 30, 50], shift: 10, rate: 0.35 };
    // 段 4: この階より上は、建てる値段がさらに重くなる。石に換えた回数（every 回ごとに 1 階）で後ろにずれる
    const HEAVY4 = { steps: [4, 6], every: 3, rate: 5 };
    // 枠を n から n+1 にする値段
    const slotCost = (n) => D(2).mul(D(2.5).pow(n - SLOT_START));
    const OPS = ['+', '×'];

    // ---- 段 ----
    // 手に入る量 = floor((数の桁 / req)^pow)。exp があるときは floor(10^((数の桁 - req) / exp))（桁が増えるほど倍々に増える）。
    const LAYERS = [
        null,
        { key: 'calc', name: 'カード', sub: '式を組む', cur: '星のかけら', short: 'かけら', req: 9, pow: 3 },
        { key: 'split', name: '惑星', sub: '惑星を育てる', cur: '惑星の核', short: '核', req: 30, pow: 3 },
        { key: 'tower', name: '塔', sub: '階を建てる', cur: '石', short: '石', req: 120, exp: 60 },
    ];
    const LAYER0 = { name: '倍率', sub: '倍率をそろえる' };

    // ---- 強化（点で買う） ----
    const UPGRADES = [
        { id: 'c_step', layer: 1, name: 'レベルアップで増える量', max: Infinity, cost: (L) => D(2).pow(L), desc: (L) => `1 レベルで増える量が ×2 になる。今は 1 レベルで +${fmtPlain(2 ** L)}` },
        { id: 'c_auto', layer: 1, name: '自動レベルアップ', max: 1, cost: () => D(6), desc: () => 'いちばん小さい倍率から、自動でレベルアップし続ける。使える倍率も自動で増やす' },
        { id: 'c_more', layer: 1, name: '倍率を増やす', max: 2, cost: (L) => D([12, 60][L] || 1e9), desc: (L) => (L < 2 ? `F の次に、倍率 ${NUM_NAMES[6 + L]} がただで使えるようになる` : 'G と H を使える') },
        { id: 'c_head', layer: 1, name: '最初のエネルギー', max: 5, cost: (L) => D(4).mul(D(3).pow(L)), desc: (L) => `星のかけらに換えたあと、最初からエネルギーを持って始める。今は ${fmtPlain(headStart(L))}` },
        { id: 'c_autoP', layer: 1, name: '自動で星のかけらに換える', max: 1, cost: () => D(40), desc: () => '手に入る星のかけらが今持っている数を超えたとき、または手に入る量がしばらく増えなくなったとき、自動で換える' },
        { id: 's_slot', layer: 2, name: '惑星を増やす', max: 3, cost: (L) => D([2, 8, 40][L] || 1e9), desc: (L) => (L < 3 ? `惑星を ${L + 2} つまで持てる` : '惑星は 4 つまで') },
        { id: 's_wstep', layer: 2, name: '惑星の育つ量', max: Infinity, cost: (L) => D(2).pow(L), desc: () => '惑星の中で 1 レベルで増える量が ×2 になる。星のかけらのショップの「レベルアップで増える量」も惑星に効く' },
        { id: 's_keepC', layer: 2, name: 'カードを残す', max: 1, cost: () => D(5), desc: () => '惑星の核に換えても、カードと式の長さと式が残る。カードの強さは最初に戻る' },
        { id: 's_keepU', layer: 2, name: 'かけらのショップを残す', max: 1, cost: () => D(15), desc: () => '惑星の核に換えても、星のかけらのショップで買ったものがすべて残る' },
    ];
    const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
    function headStart(L) { return L ? 10 ** (2 * L) : START_N; }

    // ---- 時の粒: 閉じている間は進まず、閉じていた 1 分ごとに 1 つたまる ----
    const REST_MAX_SEC = 24 * 3600;   // 1 回に数える閉じていた時間の上限
    const REST_SPEED = 2;             // 加速の速さ（「加速を強く」1 回で +1）
    const REST_FREE_N = 10;           // 引き直し券 1 回で、無料になる引き直しの回数
    const REST_UPS = [
        { id: 't_prod', name: '時の恵み', max: Infinity, cost: (L) => 10 * 2 ** L, desc: (L) => `エネルギーの毎秒の生産が ×2 になる。今は ×${fmtPlain(2 ** L)}` },
        { id: 't_speed', name: '加速を強く', max: 3, cost: (L) => [60, 240, 960][L] || Infinity, desc: (L) => (L < 3 ? `加速の速さが ${REST_SPEED + L} 倍から ${REST_SPEED + L + 1} 倍になる` : `加速の速さは ${REST_SPEED + L} 倍`) },
        { id: 't_free', name: '引き直し券', max: Infinity, use: true, cost: () => 5, desc: (L, s) => `レベルアップの引き直しが ${REST_FREE_N} 回無料になる。今は残り ${s.rest.free} 回` },
    ];
    const RUP = Object.fromEntries(REST_UPS.map((u) => [u.id, u]));
    const restLv = (s, id) => s.rest.lv[id] || 0;
    function restCost(s, id) { return RUP[id].cost(restLv(s, id)); }
    function canBuyRest(s, id) { return restLv(s, id) < RUP[id].max && s.rest.amt >= restCost(s, id); }
    function buyRest(s, id) {
        if (!canBuyRest(s, id)) return false;
        s.rest.amt -= restCost(s, id);
        if (id === 't_free') s.rest.free += REST_FREE_N;
        else s.rest.lv[id] = restLv(s, id) + 1;
        return true;
    }
    // 閉じていた秒数から、時の粒を足す。足した数を返す
    function addRest(s, sec) {
        const g = Math.min(Math.max(0, sec), REST_MAX_SEC) / 60;
        s.rest.amt += g;
        s.rest.total += g;
        return g;
    }
    function restSpeed(s) { return s.rest.fast && s.rest.amt > 0 ? REST_SPEED + restLv(s, 't_speed') : 1; }
    // 画面を開いている間の進み。加速中は速く進め、1 分ごとに時の粒を 1 つ使う
    function run(s, dt) {
        if (!(dt > 0)) return;
        const sp = restSpeed(s);
        tick(s, dt * sp);
        if (sp > 1) {
            s.rest.amt = Math.max(0, s.rest.amt - dt / 60);
            if (s.rest.amt <= 0) s.rest.fast = false;
        }
    }

    // ---- 分割: 世界 ----
    // 世界は小さな均衡の段を、いちばん小さい数から自動で育てて進む。決まりで使える数や値段が変わる。
    // w = 世界の数の桁（log10）。効き目は w から決まる。
    const WORLD_MAX = 4;
    const WORLD_RULES = [
        { id: 'plain', name: '穏やかな星', rule: 'ふつうの環境。倍率は A〜F を使う', open: 6, rate: 1.18, gives: 'エネルギーの毎秒の生産が増える' },
        { id: 'solo', name: 'A の星', rule: '倍率は A だけ', open: 1, rate: 1.18, gives: '倍率の 1 レベルで増える量が増える' },
        { id: 'pair', name: '双子の星', rule: '倍率は A と B だけ', open: 2, rate: 1.18, gives: '手に入る星のかけらが増える' },
        { id: 'steep', name: '荒れた星', rule: 'レベルアップの値段が 1 回ごとに ×1.6 になる', open: 6, rate: 1.6, gives: '手に入る惑星の核が増える' },
    ];
    const WR = Object.fromEntries(WORLD_RULES.map((r) => [r.id, r]));
    function makeWorld(rule = null) {
        return { rule, n: D(START_N), nums: Array.from({ length: 6 }, () => D(1)), open: rule ? Math.min(NUM_START, WR[rule].open) : 0, grown: 0, t: 0 };
    }
    // 決まりごとの効き目（log10 で返す）。同じ決まりの世界が 2 つあっても、いちばん大きい世界だけが効く
    const WORLD_EFFECT = {
        plain: (w) => w / 2,       // 本体の生産 ×10^(w/2)
        solo: (w) => w / 4,        // 本体の育てる量 ×10^(w/4)
        pair: (w) => w / 8,        // 点 ×10^(w/8)
        steep: (w) => w / 20,      // 種 ×10^(w/20)
    };
    function worldLog(wd) { return wd.n.gt(1) ? wd.n.log10() : 0; }
    function worldEffectLog(s, id) {
        let w = -1;
        for (let i = 0; i < worldSlots(s); i++) { const wd = s.worlds[i]; if (wd && wd.rule === id) w = Math.max(w, worldLog(wd)); }
        return w < 0 ? 0 : WORLD_EFFECT[id](w);
    }
    function worldSlots(s) { return s.seen >= 2 ? 1 + lv(s, 's_slot') : 0; }
    function worldStep(s) { return D(2).pow(lv(s, 's_wstep') + lv(s, 'c_step')).mul(floorHas(s, 'f_world') ? 1000 : 1); }
    function worldCost(wd) { return D(GROW_BASE).mul(D(WR[wd.rule].rate).pow(wd.grown)); }
    function setWorldRule(s, i, rule) {
        if (i < 0 || i >= worldSlots(s) || (rule !== null && !WR[rule])) return false;
        if (s.worlds[i] && s.worlds[i].rule === rule) return false;
        s.worlds[i] = makeWorld(rule);
        return true;
    }
    function tickWorld(s, wd, dt) {
        if (!wd.rule) return;
        const R = WR[wd.rule];
        wd.t += dt;
        let l = 0;
        for (let i = 0; i < wd.open; i++) l += wd.nums[i].log10();
        l -= HEAVY3.rate * heavy(l, HEAVY3.steps, HEAVY3.shift * s.layers[3].count);
        wd.n = wd.n.add(Decimal.pow(10, Math.min(MAX_LOG, l)).mul(dt));
        // 使える数を増やす
        while (wd.open < R.open && wd.n.gte(NUM_OPEN_COST[wd.open] || Infinity)) { wd.n = wd.n.sub(NUM_OPEN_COST[wd.open]); wd.open += 1; }
        // いちばん小さい数から育てる
        const st = worldStep(s);
        for (let k = 0; k < 300; k++) {
            const c = worldCost(wd);
            if (wd.n.lt(c)) break;
            let m = 0;
            for (let i = 1; i < wd.open; i++) if (wd.nums[i].lt(wd.nums[m])) m = i;
            wd.n = wd.n.sub(c);
            wd.nums[m] = wd.nums[m].add(st);
            wd.grown += 1;
        }
    }

    // ---- 塔: 階 ----
    // 階は下から順に建てる。建てた階 1 つごとに毎秒の生産 ×FLOOR_MULT。
    // 階ごとに、伸ばす所の違う 2 つの働きから 1 つを選ぶ。選んだ働きは、次に石に換えるまで変えられない
    const FLOOR_MULT = 1e10, FLOOR_MULT_WIDE = 1e11;
    const FLOORS = [
        { cost: 1, opts: [
            { id: 'f_calc', name: 'カードを自動で組む', desc: '自動でカード・式の長さ・星のかけらのショップを買い、いちばん大きくなる式に並べる' },
            { id: 'f_auto', name: '自動で惑星の核に換える', desc: '手に入る惑星の核が今持っている数を超えたとき、または手に入る量がしばらく増えなくなったとき、自動で惑星の核に換える' },
        ] },
        { cost: 3, opts: [
            { id: 'f_seed', name: '惑星の核が 3 倍', desc: '手に入る惑星の核が ×3 になる' },
            { id: 'f_shard', name: '星のかけらが 3 倍', desc: '手に入る星のかけらが ×3 になる' },
        ] },
        { cost: 10, opts: [
            { id: 'f_auto', name: '自動で惑星の核に換える', desc: '手に入る惑星の核が今持っている数を超えたとき、または手に入る量がしばらく増えなくなったとき、自動で惑星の核に換える' },
            { id: 'f_calc', name: 'カードを自動で組む', desc: '自動でカード・式の長さ・星のかけらのショップを買い、いちばん大きくなる式に並べる' },
        ] },
        { cost: 30, opts: [
            { id: 'f_mem', name: '核のショップを残す', desc: '石に換えても、惑星の核のショップで買ったものが残る' },
            { id: 'f_step', name: '上げる量が 10 倍', desc: '倍率の 1 レベルで増える量が ×10 になる' },
        ] },
        { cost: 50, opts: [
            { id: 'f_world', name: '惑星が 1000 倍育つ', desc: '惑星の中で育つ量が ×1000 になる' },
            { id: 'f_power', name: '生産が 1e50 倍', desc: '毎秒の生産が ×1e50 になる' },
        ] },
        { cost: 300, opts: [
            { id: 'f_base', name: '値上がりがゆるくなる', desc: 'レベルアップの値段の上がり方が、1 回ごとに ×1.23 から ×1.16 になる' },
            { id: 'f_wide', name: '階の力が強くなる', desc: '階 1 つごとの生産が ×1e10 から ×1e11 になる' },
        ] },
        { cost: 1000, opts: [
            { id: 'f_light', name: '石の数で生産が増える', desc: '毎秒の生産が、持っている石の数の 10 乗倍になる' },
            { id: 'f_core', name: '核の数で生産が増える', desc: '毎秒の生産が、持っている惑星の核の数の 3 乗倍になる' },
        ] },
        { cost: 20000, opts: [
            { id: 'f_top', name: 'てっぺん', desc: '塔のいちばん上。毎秒の生産が 1e100 倍になる' },
        ] },
    ];
    // 階 i で今選んでいる働き
    function floorOpt(s, i) { const f = FLOORS[i]; return f.opts[Math.min(f.opts.length - 1, s.fpick[i] || 0)]; }
    function floorHas(s, id) { for (let i = 0; i < s.floors; i++) if (floorOpt(s, i).id === id) return true; return false; }
    function floorCostAt(s, i) { return D(FLOORS[i].cost).mul(D(HEAVY4.rate).pow(heavy(i, HEAVY4.steps, Math.floor(s.layers[3].count / HEAVY4.every)))).floor(); }
    function floorCost(s) { return s.floors < FLOORS.length ? floorCostAt(s, s.floors) : null; }
    // 次の階を、働き k で建てる
    function buildFloor(s, k = 0) {
        const c = floorCost(s);
        if (!c || s.layers[3].amt.lt(c)) return false;
        const i = s.floors;
        s.layers[3].amt = s.layers[3].amt.sub(c);
        s.fpick[i] = Math.min(FLOORS[i].opts.length - 1, Math.max(0, k));
        s.flock[i] = true;
        s.floors += 1;
        return true;
    }
    // 建てた階の働きを選び直せるか（石に換えたあと、まだ選び直していない階だけ）
    function canSwitchFloor(s, i) { return i < s.floors && FLOORS[i].opts.length > 1 && !s.flock[i]; }
    function switchFloor(s, i, k) {
        if (!canSwitchFloor(s, i) || k === s.fpick[i] || !FLOORS[i].opts[k]) return false;
        s.fpick[i] = k;
        s.flock[i] = true;
        return true;
    }
    function towerLog(s) {
        let l = s.floors * Math.log10(floorHas(s, 'f_wide') ? FLOOR_MULT_WIDE : FLOOR_MULT);
        if (floorHas(s, 'f_light')) l += 10 * s.layers[3].amt.max(1).log10();
        if (floorHas(s, 'f_core')) l += 3 * s.layers[2].amt.max(1).log10();
        if (floorHas(s, 'f_power')) l += 50;
        if (floorHas(s, 'f_top')) l += 100;
        return l;
    }

    // ---- 実績 ----
    const ACH_MULT = 1.1;   // 実績 1 つごとに毎秒の生産に掛ける
    const lg = (s) => (s.n.gt(0) ? s.n.log10() : -Infinity);
    const ACHIEVEMENTS = [
        { id: 'k3', name: '3 つを掛ける', desc: '倍率 C を使えるようにする', test: (s) => s.open >= 3 },
        { id: 'even', name: '釣り合い', desc: '3 つ以上の倍率を、すべて同じ値にする', test: (s) => s.open >= 3 && s.nums.slice(0, s.open).every((x) => x.v.eq(s.nums[0].v)) && s.nums[0].v.gt(1) },
        { id: 'n6', name: '百万', desc: 'エネルギーを 1e6 にする', test: (s) => lg(s) >= 6 },
        { id: 'k6', name: '6 つを掛ける', desc: '倍率 F を使えるようにする', test: (s) => s.open >= 6 },
        { id: 'c1', name: 'はじめての星のかけら', desc: '星のかけらに換える', test: (s) => s.layers[1].count > 0 },
        { id: 'add', name: '足してから掛ける', desc: '式に + と × の両方を使い、答えを 6 以上にする', test: (s) => { const e = activeExpr(s); return e.ops.includes('+') && e.ops.includes('×') && exprValue(s) >= 6; } },
        { id: 'auto', name: 'おまかせ', desc: '「自動レベルアップ」を手に入れる', test: (s) => s.up.c_auto > 0 },
        { id: 'r100', name: '答えは 100', desc: '式の答えを 100 以上にする', test: (s) => exprValue(s) >= 100 },
        { id: 'n25', name: '25 桁', desc: 'エネルギーを 1e25 にする', test: (s) => lg(s) >= 25 },
        { id: 'k8', name: '8 つを掛ける', desc: '倍率 H を使えるようにする', test: (s) => s.open >= 8 },
        { id: 'c10', name: 'かけら集め', desc: '星のかけらに 10 回換える', test: (s) => s.layers[1].count >= 10 },
        { id: 'r1e4', name: '答えは 1 万', desc: '式の答えを 1e4 以上にする', test: (s) => exprValue(s) >= 1e4 },
        { id: 'n50', name: '50 桁', desc: 'エネルギーを 1e50 にする', test: (s) => lg(s) >= 50 },
        { id: 'r1e6', name: '答えは百万', desc: '式の答えを 1e6 以上にする', test: (s) => exprValue(s) >= 1e6 },
        { id: 'n100', name: '100 桁', desc: 'エネルギーを 1e100 にする', test: (s) => lg(s) >= 100 },
        { id: 's1', name: 'はじめての惑星の核', desc: '惑星の核に換える', test: (s) => s.layers[2].count > 0 },
        { id: 'wfull', name: '4 つの惑星', desc: '惑星を 4 つすべて動かす', test: (s) => worldSlots(s) >= 4 && s.worlds.slice(0, 4).every((w) => w && w.rule) },
        { id: 'w20', name: '大きな惑星', desc: 'どれかの惑星のエネルギーを 1e20 にする', test: (s) => s.worlds.some((w) => w && worldLog(w) >= 20) },
        { id: 'n200', name: '200 桁', desc: 'エネルギーを 1e200 にする', test: (s) => lg(s) >= 200 },
        { id: 't1', name: '1 階', desc: '塔の 1 階を建てる', test: (s) => s.floors >= 1 },
        { id: 't4', name: '4 階', desc: '塔を 4 階まで建てる', test: (s) => s.floors >= 4 },
        { id: 'n400', name: '400 桁', desc: 'エネルギーを 1e400 にする', test: (s) => lg(s) >= 400 },
        { id: 'top', name: 'てっぺん', desc: '塔のてっぺんを建てる', test: (s) => s.floors >= FLOORS.length },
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

    // ---- 状態 ----
    function makeDefault() {
        const s = {
            saveVersion: SAVE_VERSION,
            appVersion: '',
            n: D(START_N),
            runTime: 0,          // この回（演算に進んでから）の経過秒
            nums: Array.from({ length: NUM_COUNT }, () => ({ v: D(1), b: 0 })),   // v: 値、b: この回に育てた回数
            open: NUM_START,     // 使える掛ける数の個数
            grown: 0,            // この回のレベルアップの回数（値段が決まる）
            offers: [],          // レベルアップの候補
            cheap: 0,            // 値段が半分になる残りの回数
            times: 1,            // 次に選ぶ候補が効く回数
            bonus: 0,            // この回の間、上げる量に足す分（step の何倍か）
            last: null,          // さっき選んだ候補（もう一度、のため）
            layers: [null, ...LAYERS.slice(1).map(() => ({ amt: D(0), total: D(0), count: 0, time: 0 }))],
            up: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
            cards: { 1: 2 },     // 持っているカード（値: 枚数）
            cardLv: {},          // カードの強さ（値: 強くした回数）
            slots: SLOT_START,   // 式の枠の数
            expr: { cards: [1, 1], ops: ['×'] },   // 式。cards は左から詰める。ops[i] は cards[i] と cards[i+1] の間
            worlds: [],          // 分割の世界（決まりと育ち具合）
            floors: 0,           // 建てた塔の階
            fpick: FLOORS.map(() => 0),     // 階ごとに選んだ働き
            flock: FLOORS.map(() => false), // この回でもう選んだ階（石に換えると外れる）
            auto: { buy: true, l1: true, calc: true, l2: true },
            seen: 0,             // 見えるようになった段（0〜3）
            bestLog: 0,          // これまでの数の最大（log10）
            playTime: 0,
            notation: 'sci',
            appearance: 'system',
            sound: true,
            volume: 0.5,
            lastSeen: 0,
            ach: {},
            hist: { iv: HIST_IV, pts: [], ev: [] },   // 数の記録（グラフ用）
            rest: { amt: 0, total: 0, lv: {}, free: 0, fast: false },   // 時の粒（どの段に換えても残る）
        };
        rollOffers(s);
        return s;
    }

    // セーブの形から戻す（足りない項目は初期値）
    function fromSave(p) {
        const s = makeDefault();
        if (!p || typeof p !== 'object') return s;
        const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
        // 設定は、前の作りのセーブからも引き継ぐ
        s.notation = p.notation === 'suffix' ? 'suffix' : 'sci';
        s.appearance = ['light', 'dark'].includes(p.appearance) ? p.appearance : 'system';
        if (typeof p.sound === 'boolean') s.sound = p.sound;
        if (p.volume !== undefined) s.volume = Math.min(1, Math.max(0, num(p.volume, 0.5)));
        s.lastSeen = Math.max(0, num(p.lastSeen));
        s.appVersion = typeof p.appVersion === 'string' ? p.appVersion : '';
        if (num(p.saveVersion, 1) < SAVE_VERSION) {
            // 前の作り（v1）は仕組みが違うので、進み具合ははじめから。数の桁の実績だけ残す
            if (p.ach && typeof p.ach === 'object') ['n6', 'n25', 'n100'].forEach((id) => { if (p.ach[id]) s.ach[id] = 1; });
            s.migrated = true;
            return s;
        }
        s.n = toDec(p.n);
        s.runTime = Math.max(0, num(p.runTime));
        if (Array.isArray(p.nums)) p.nums.slice(0, NUM_COUNT).forEach((x, i) => {
            if (!x) return;
            const v = toDec(x.v);
            s.nums[i] = { v: v.lt(1) ? D(1) : v, b: Math.max(0, Math.floor(num(x.b))) };
        });
        s.open = Math.min(NUM_COUNT, Math.max(NUM_START, Math.floor(num(p.open, NUM_START))));
        s.grown = Math.max(0, Math.floor(num(p.grown)));
        s.cheap = Math.max(0, Math.floor(num(p.cheap)));
        s.times = Math.max(1, Math.floor(num(p.times, 1)));
        s.bonus = Math.max(0, num(p.bonus));
        s.last = p.last && typeof p.last === 'object' && OFFER_KINDS[p.last.t] && p.last.t !== 'echo' && p.last.t !== 'dbl' ? { ...p.last } : null;
        s.offers = Array.isArray(p.offers) ? p.offers.slice(0, OFFER_N).map((o) => (o && typeof o === 'object' ? { t: o.t, ...(o.i !== undefined ? { i: Math.floor(num(o.i, -1)) } : {}), ...(o.j !== undefined ? { j: Math.floor(num(o.j, -1)) } : {}) } : null)) : [];
        if (s.offers.length !== OFFER_N || !s.offers.every((o) => offerValid(s, o))) rollOffers(s);
        if (Array.isArray(p.layers)) for (let k = 1; k < LAYERS.length; k++) {
            const l = p.layers[k];
            if (!l) continue;
            s.layers[k] = { amt: toDec(l.amt), total: toDec(l.total), count: Math.max(0, Math.floor(num(l.count))), time: Math.max(0, num(l.time)) };
        }
        if (p.up && typeof p.up === 'object') UPGRADES.forEach((u) => { s.up[u.id] = Math.min(Math.max(0, Math.floor(num(p.up[u.id]))), u.max); });
        if (p.cards && typeof p.cards === 'object') {
            s.cards = {};
            CARD_VALUES.forEach((v) => { const c = Math.max(0, Math.floor(num(p.cards[v]))); if (c) s.cards[v] = c; });
        }
        s.cardLv = {};
        if (p.cardLv && typeof p.cardLv === 'object') CARD_VALUES.forEach((v) => { const c = Math.min(200, Math.max(0, Math.floor(num(p.cardLv[v])))); if (c && s.cards[v]) s.cardLv[v] = c; });
        s.slots = Math.min(SLOT_MAX, Math.max(SLOT_START, Math.floor(num(p.slots, SLOT_START))));
        s.expr = { cards: [], ops: [] };
        if (p.expr && Array.isArray(p.expr.cards)) {
            const left = { ...s.cards };
            p.expr.cards.forEach((v, i) => {
                v = Math.floor(num(v));
                if (s.expr.cards.length >= s.slots || !(left[v] > 0)) return;
                left[v]--;
                if (s.expr.cards.length) s.expr.ops.push(OPS.includes(p.expr.ops && p.expr.ops[i - 1]) ? p.expr.ops[i - 1] : '×');
                s.expr.cards.push(v);
            });
        }
        if (Array.isArray(p.worlds)) s.worlds = p.worlds.slice(0, WORLD_MAX).map((x) => {
            if (!x || !WR[x.rule]) return makeWorld(null);
            const wd = makeWorld(x.rule);
            wd.n = toDec(x.n);
            if (Array.isArray(x.nums)) x.nums.slice(0, 6).forEach((v, i) => { const d = toDec(v); wd.nums[i] = d.lt(1) ? D(1) : d; });
            wd.open = Math.min(WR[x.rule].open, Math.max(1, Math.floor(num(x.open, 1))));
            wd.grown = Math.max(0, Math.floor(num(x.grown)));
            wd.t = Math.max(0, num(x.t));
            return wd;
        });
        s.floors = Math.min(FLOORS.length, Math.max(0, Math.floor(num(p.floors))));
        s.fpick = FLOORS.map((f, i) => { const k = Math.floor(num(Array.isArray(p.fpick) ? p.fpick[i] : 0)); return k >= 0 && k < f.opts.length ? k : 0; });
        s.flock = FLOORS.map((f, i) => Array.isArray(p.flock) && p.flock[i] === true);
        if (p.auto && typeof p.auto === 'object') Object.keys(s.auto).forEach((k) => { if (typeof p.auto[k] === 'boolean') s.auto[k] = p.auto[k]; });
        s.seen = Math.min(LAYERS.length - 1, Math.max(0, Math.floor(num(p.seen))));
        s.bestLog = Math.max(0, num(p.bestLog));
        s.playTime = Math.max(0, num(p.playTime));
        if (p.ach && typeof p.ach === 'object') ACHIEVEMENTS.forEach((a) => { if (p.ach[a.id]) s.ach[a.id] = 1; });
        const r = p.rest;
        if (r && typeof r === 'object') {
            s.rest.amt = Math.max(0, num(r.amt));
            s.rest.total = Math.max(s.rest.amt, num(r.total));
            s.rest.free = Math.max(0, Math.floor(num(r.free)));
            s.rest.fast = r.fast === true && s.rest.amt > 0;
            if (r.lv && typeof r.lv === 'object') REST_UPS.forEach((u) => { if (!u.use) { const L = Math.min(u.max, Math.max(0, Math.floor(num(r.lv[u.id])))); if (L) s.rest.lv[u.id] = L; } });
        }
        const h = p.hist;
        if (h && typeof h === 'object') {
            const pairs = (a) => (Array.isArray(a) ? a.filter((x) => Array.isArray(x) && Number.isFinite(x[0]) && Number.isFinite(x[1])).map((x) => [x[0], x[1]]) : []);
            s.hist.pts = pairs(h.pts).slice(-HIST_MAX);
            s.hist.ev = pairs(h.ev).filter((x) => x[1] >= 1 && x[1] < LAYERS.length).slice(-EV_MAX);
            s.hist.iv = Math.max(HIST_IV, num(h.iv, HIST_IV));
        }
        return s;
    }

    // ---- 計算 ----
    const lv = (s, id) => s.up[id] || 0;
    function step(s) { return D(2).pow(lv(s, 'c_step')).mul(Decimal.pow(10, worldEffectLog(s, 'solo'))).mul(floorHas(s, 'f_step') ? 10 : 1); }
    function growRate(s) { return floorHas(s, 'f_base') ? 1.16 : GROW_RATE; }
    function heavyMul1(s) { return D(HEAVY1.rate).pow(heavy(s.grown, HEAVY1.steps, HEAVY1.shift * s.layers[1].count)); }
    function growCost(s) { return D(GROW_BASE).mul(D(growRate(s)).pow(s.grown)).mul(heavyMul1(s)).mul(s.cheap > 0 ? 0.5 : 1); }
    // この回で倍率を上げる 1 つ分の量
    function runStep(s) { return step(s).mul(1 + s.bonus); }
    function rerollCost(s) { return D(GROW_BASE).mul(D(growRate(s)).pow(s.grown)).mul(heavyMul1(s)).mul(0.5); }
    function logNumProduct(s) {
        let l = 0;
        for (let i = 0; i < s.open; i++) l += s.nums[i].v.log10();
        return l;
    }
    // 式（演算の段が開くまでは効かない）
    function activeExpr(s) { return s.seen >= 1 ? s.expr : { cards: [], ops: [] }; }
    // 左から順に計算する
    function evalExpr(cards, ops) {
        if (!cards.length) return 1;
        let r = cards[0];
        for (let i = 1; i < cards.length; i++) r = ops[i - 1] === '+' ? r + cards[i] : r * cards[i];
        return r;
    }
    // カードの強さ: 強くするたびに、その数字のカードがすべて元の数字の分だけ増える（7 なら 7 → 14 → 21）
    function cardLv(s, v) { return (s.cardLv && s.cardLv[v]) || 0; }
    function cardVal(s, v) { return v * (1 + cardLv(s, v)); }
    function exprValue(s) { const e = activeExpr(s); return Math.min(1e300, Math.max(1, evalExpr(e.cards.map((v) => cardVal(s, v)), e.ops))); }
    function logMult(s) { return Math.log10(exprValue(s)) + achLog(s) + worldEffectLog(s, 'plain') + towerLog(s) + restLv(s, 't_prod') * Math.LOG10E * Math.LN2; }
    const MAX_LOG = 1e15;
    function logProduction(s) { return Math.min(MAX_LOG, logMult(s) + logNumProduct(s)); }
    function production(s) { return Decimal.pow(10, logProduction(s)); }
    // ある数を 1 回育てたら、毎秒の生産が何倍になるか
    function growRatio(s, i) { const v = s.nums[i].v; return v.add(runStep(s)).div(v); }
    function logN(s) { return s.n.gt(0) ? s.n.log10() : -Infinity; }

    // ---- レベルアップ: 3 つの候補から 1 つ選ぶ ----
    function smallest(s) {
        let m = 0;
        for (let i = 1; i < s.open; i++) if (s.nums[i].v.lt(s.nums[m].v)) m = i;
        return m;
    }
    function openReady(s) { return s.open < 6 && s.grown >= OPEN_AT[s.open]; }
    function rollOffers(s) {
        const kinds = Object.keys(OFFER_KINDS).filter((t) => !(t === 'open' && !openReady(s)) && !(t === 'cheap' && s.cheap > 0));
        const total = kinds.reduce((a, t) => a + OFFER_KINDS[t].w, 0);
        const out = [];
        for (let guard = 0; out.length < OFFER_N && guard < 60; guard++) {
            let r = Math.random() * total, t = kinds[0];
            for (const k of kinds) { r -= OFFER_KINDS[k].w; if (r < 0) { t = k; break; } }
            const o = { t };
            if (t === 'add' || t === 'add2' || t === 'two') o.i = Math.floor(Math.random() * s.open);
            if (t === 'two') { o.j = (o.i + 1 + Math.floor(Math.random() * (s.open - 1))) % s.open; if (o.j < o.i) [o.i, o.j] = [o.j, o.i]; }
            if (t === 'echo' && !(s.last && offerValid(s, s.last))) continue;
            // 同じ候補は並べない（1 つの倍率への +1 と +2 は別の候補）
            if (guard < 40 && out.some((x) => x.t === o.t && x.i === o.i && x.j === o.j)) continue;
            out.push(o);
        }
        if (openReady(s) && s.grown >= OPEN_AT[s.open] + OPEN_PITY && !out.some((o) => o.t === 'open')) out[OFFER_N - 1] = { t: 'open' };
        s.offers = out;
    }
    function offerValid(s, o) {
        if (!o || !OFFER_KINDS[o.t]) return false;
        const ok = (i) => Number.isInteger(i) && i >= 0 && i < s.open;
        if (o.t === 'add' || o.t === 'add2') return ok(o.i);
        if (o.t === 'two') return ok(o.i) && ok(o.j) && o.i !== o.j;
        if (o.t === 'open') return s.open < 6;
        return true;
    }
    // 候補を選んだら、合計の倍率が何倍になるか（log10）の目安。おまかせと自動で使う。
    // その場の得だけを見るので、「2 回分」や「上げ幅」で先に備えることはしない
    function offerScore(s, o) {
        const st = runStep(s), lg = (v, add) => v.add(add).div(v).log10();
        switch (o.t) {
            case 'add': return lg(s.nums[o.i].v, st);
            case 'add2': return lg(s.nums[o.i].v, st.mul(2));
            case 'low': return lg(s.nums[smallest(s)].v, st.mul(2));
            case 'two': return lg(s.nums[o.i].v, st) + lg(s.nums[o.j].v, st);
            case 'luck': { let l = 0; for (let i = 0; i < s.open; i++) l += lg(s.nums[i].v, st.mul(3)); return l / s.open; }
            case 'all': { let l = 0; for (let i = 0; i < s.open; i++) l += lg(s.nums[i].v, st); return l; }
            case 'cheap': return 0.9 * lg(s.nums[smallest(s)].v, st);
            case 'gift': return 0.8 * lg(s.nums[smallest(s)].v, st);
            case 'echo': return s.last && offerValid(s, s.last) ? offerScore(s, s.last) : 0;
            case 'grow': return 0.3 * lg(s.nums[smallest(s)].v, st);
            case 'dbl': return 0;
            case 'open': return Infinity;
        }
        return 0;
    }
    function bestOffer(s) {
        let b = 0;
        for (let j = 1; j < s.offers.length; j++) if (offerScore(s, s.offers[j]) > offerScore(s, s.offers[b])) b = j;
        return b;
    }
    // 候補を 1 回効かせる。上がった倍率の番号（1 つでないときは -1）を返す
    function applyOffer(s, o, c) {
        const up = (i, k) => { s.nums[i].v = s.nums[i].v.add(runStep(s).mul(k)); s.nums[i].b += 1; };
        switch (o.t) {
            case 'add': up(o.i, 1); return o.i;
            case 'add2': up(o.i, 2); return o.i;
            case 'low': { const i = smallest(s); up(i, 2); return i; }
            case 'two': up(o.i, 1); up(o.j, 1); return -1;
            case 'luck': { const i = Math.floor(Math.random() * s.open); up(i, 3); return i; }
            case 'all': for (let i = 0; i < s.open; i++) up(i, 1); return -1;
            case 'cheap': s.cheap += CHEAP_N; return -1;
            case 'gift': s.n = s.n.add(c.mul(2)); return -1;
            case 'grow': s.bonus += GROW_UP; return -1;
            case 'open': { if (s.open >= 6) return -1; const i = s.open; s.open += 1; openNextFree(s); return i; }
        }
        return -1;
    }
    // 選んだ候補で上がった倍率の番号（1 つでないときは -1）を返す。買えなければ null
    function pick(s, j) {
        const o = s.offers[j];
        if (!o) return null;
        const c = growCost(s);
        if (s.n.lt(c)) return null;
        s.n = s.n.sub(c);
        if (s.cheap > 0) s.cheap -= 1;
        s.grown += 1;
        const times = s.times;
        s.times = 1;
        let idx = -1;
        if (o.t === 'dbl') s.times = times * 2;
        else {
            const real = o.t === 'echo' ? s.last : o;
            if (real && offerValid(s, real) || (real && real.t === 'open')) {
                for (let k = 0; k < times; k++) { const r = applyOffer(s, real, c); idx = k === 0 ? r : (r === idx ? idx : -1); }
                if (o.t !== 'echo') s.last = { ...o };
            }
        }
        rollOffers(s);
        return idx;
    }
    function reroll(s) {
        if (s.rest.free > 0) { s.rest.free -= 1; rollOffers(s); return true; }
        const c = rerollCost(s);
        if (s.n.lt(c)) return false;
        s.n = s.n.sub(c);
        rollOffers(s);
        return true;
    }
    // 自動: いちばん得な候補を選び続ける
    function autoGrow(s) {
        // 値段が等比で上がるので、回数はそう多くならない
        for (let n = 0; n < 400 && pick(s, bestOffer(s)) !== null; n++);
    }

    function cardCost(s, v) { return D(CARD_BASE[v]).mul(D(CARD_RATE).pow(s.cards[v] || 0)).floor(); }
    function buyCard(s, v) {
        if (!CARD_BASE[v] || s.seen < 1) return false;
        const c = cardCost(s, v);
        if (s.layers[1].amt.lt(c)) return false;
        s.layers[1].amt = s.layers[1].amt.sub(c);
        s.cards[v] = (s.cards[v] || 0) + 1;
        return true;
    }
    function cardUpCost(s, v) {
        const L = cardLv(s, v);
        return D(CARD_BASE[v]).mul(2).mul(D(CARD_UP_RATE).pow(L)).mul(D(HEAVY2.rate).pow(heavy(L, HEAVY2.steps, HEAVY2.shift * s.layers[2].count))).floor();
    }
    function buyCardUp(s, v) {
        if (!CARD_BASE[v] || s.seen < 1 || !(s.cards[v] > 0)) return false;
        const c = cardUpCost(s, v);
        if (s.layers[1].amt.lt(c)) return false;
        s.layers[1].amt = s.layers[1].amt.sub(c);
        s.cardLv[v] = cardLv(s, v) + 1;
        return true;
    }
    function buySlot(s) {
        if (s.slots >= SLOT_MAX) return false;
        const c = slotCost(s.slots);
        if (s.layers[1].amt.lt(c)) return false;
        s.layers[1].amt = s.layers[1].amt.sub(c);
        s.slots += 1;
        return true;
    }
    // 手元に残っているカード（式に置いていない分）
    function handCount(s, v) { return (s.cards[v] || 0) - s.expr.cards.filter((x) => x === v).length; }
    function placeCard(s, v) {
        if (handCount(s, v) <= 0 || s.expr.cards.length >= s.slots) return false;
        if (s.expr.cards.length) s.expr.ops.push('×');
        s.expr.cards.push(v);
        return true;
    }
    function removeCard(s, i) {
        const e = s.expr;
        if (i < 0 || i >= e.cards.length) return false;
        e.cards.splice(i, 1);
        // 消したカードの左の記号を消す（先頭なら右の記号）
        if (e.ops.length) e.ops.splice(Math.max(0, i - 1), 1);
        return true;
    }
    function toggleOp(s, i) {
        const e = s.expr;
        if (i < 0 || i >= e.ops.length) return false;
        e.ops[i] = e.ops[i] === '+' ? '×' : '+';
        return true;
    }
    function clearExpr(s) { s.expr = { cards: [], ops: [] }; }
    // いちばん大きくなる並べ方（左から順に計算）。小さい順に並べ、足したほうが大きいときだけ足す
    // val を渡すと、カードの数字をその値として計算する（強くしたカード）
    function bestExpr(cards, val = (v) => v) {
        const a = cards.slice().sort((x, y) => val(x) - val(y));
        const ops = [];
        let r = a.length ? val(a[0]) : 1;
        for (let i = 1; i < a.length; i++) {
            const x = val(a[i]);
            if (r + x >= r * x) { ops.push('+'); r += x; } else { ops.push('×'); r *= x; }
        }
        return { cards: a, ops, value: r };
    }
    // 式に使うカード: 強さを込めて大きい順に、枠の数まで
    function bestHand(s) {
        const all = [];
        for (const v of CARD_VALUES) for (let i = 0; i < (s.cards[v] || 0); i++) all.push(v);
        return bestExpr(all.sort((a, b) => cardVal(s, b) - cardVal(s, a)).slice(0, s.slots), (v) => cardVal(s, v));
    }

    // ---- 段に進む ----
    const POINT_MULT = 1.5;   // 点はいつもこの倍率で手に入る
    function gainMult(s, k) {
        if (k === 1) return Decimal.pow(10, worldEffectLog(s, 'pair')).mul(POINT_MULT).mul(floorHas(s, 'f_shard') ? 3 : 1);
        if (k === 2) return Decimal.pow(10, worldEffectLog(s, 'steep')).mul(floorHas(s, 'f_seed') ? 3 : 1);
        return D(1);
    }
    const SOFTCAP = 4, SOFT_DIV = 3;
    function gainBase(r, p) {
        if (r <= SOFTCAP) return Math.pow(r, p);
        return Math.pow(SOFTCAP, p) * Math.pow(r / SOFTCAP, p / SOFT_DIV);
    }
    function gainBaseInv(lgG, p) {
        const cap = p * Math.log10(SOFTCAP);
        if (lgG <= cap) return Math.pow(10, lgG / p);
        return SOFTCAP * Math.pow(10, (lgG - cap) * SOFT_DIV / p);
    }
    function pendingGain(s, k) {
        const L = LAYERS[k], ln = logN(s);
        if (!(ln >= L.req)) return D(0);
        const base = L.exp ? Decimal.pow(10, (ln - L.req) / L.exp) : D(gainBase(ln / L.req, L.pow));
        return base.mul(gainMult(s, k)).floor();
    }
    // 次の 1 つが手に入る数（log10）
    function nextGainLog(s, k) {
        const L = LAYERS[k];
        const g = pendingGain(s, k).add(1);
        const lb = g.div(gainMult(s, k)).log10();
        return L.exp ? L.req + lb * L.exp : L.req * gainBaseInv(lb, L.pow);
    }
    function canPrestige(s, k) { return pendingGain(s, k).gte(1); }
    function prestige(s, k) {
        const g = pendingGain(s, k);
        if (g.lt(1)) return false;
        const L = s.layers[k];
        L.amt = L.amt.add(g);
        L.total = L.total.add(g);
        L.count += 1;
        L.time = 0;
        histEvent(s, k);
        if (k >= 3) { resetSplit(s); s.flock = FLOORS.map(() => false); }
        if (k >= 2) resetCalc(s);
        resetRun(s);
        if (k > s.seen) s.seen = k;
        if (k === 2) for (let i = 0; i < worldSlots(s); i++) if (!s.worlds[i]) s.worlds[i] = makeWorld(null);
        return true;
    }
    // 分割: 点・カード・式・点の強化が戻る（自動の 2 つは残す）
    function resetCalc(s) {
        const L = s.layers[1];
        L.amt = D(0); L.total = D(0); L.time = 0;
        s.cardLv = {};
        if (!lv(s, 's_keepC')) { s.cards = { 1: 2 }; s.slots = SLOT_START; s.expr = { cards: [1, 1], ops: ['×'] }; }
        if (!lv(s, 's_keepU')) UPGRADES.forEach((u) => { if (u.layer === 1 && u.id !== 'c_auto' && u.id !== 'c_autoP') s.up[u.id] = 0; });
    }
    // 塔: 種と種の強化が戻る（記憶の階があれば強化は残る）。世界の育ち具合は残り、枠が減った分の世界は休む
    function resetSplit(s) {
        const L = s.layers[2];
        L.amt = D(0); L.total = D(0); L.time = 0;
        if (!floorHas(s, 'f_mem')) UPGRADES.forEach((u) => { if (u.layer === 2) s.up[u.id] = 0; });
    }
    function resetRun(s) {
        // 戻る前と後を記録して、グラフで落ちる所がはっきり見えるようにする
        histPush(s, logN(s));
        s.n = D(headStart(lv(s, 'c_head')));
        histPush(s, logN(s));
        s.runTime = 0;
        s.nums.forEach((x) => { x.v = D(1); x.b = 0; });
        s.grown = 0;
        s.cheap = 0;
        s.times = 1;
        s.bonus = 0;
        s.last = null;
        s.open = NUM_START;   // G・H は C〜F を開けたあとに続けて開く
        rollOffers(s);
    }
    // G・H は「掛ける数を増やす」の強化で、F の次に続けて開く
    function openLimit(s) { return 6 + lv(s, 'c_more'); }
    function openNextFree(s) {
        // F まで開いていて、強化で開ける分がまだあれば、ただで開く
        while (s.open >= 6 && s.open < openLimit(s)) s.open += 1;
    }

    // ---- 数の記録（グラフ用） ----
    // pts: [遊んだ秒, 数の桁 log10]。多くなったら 1 つおきに間引いて、記録の間隔を倍にする。
    // ev: [遊んだ秒, 段]。上の段に進んだとき。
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
        if (ev.length > EV_MAX) { let n = 0; s.hist.ev = ev.filter(() => n++ % 2 === 0); }
    }

    // ---- 時間を進める ----
    function tick(s, dt) {
        if (!(dt > 0)) return;
        s.playTime += dt;
        s.runTime += dt;
        for (let k = 1; k < LAYERS.length; k++) s.layers[k].time += dt;
        s.n = s.n.add(production(s).mul(dt));
        for (let i = 0; i < worldSlots(s); i++) if (s.worlds[i]) tickWorld(s, s.worlds[i], dt);
        if (s.n.exponent > MAX_LOG) s.n = Decimal.pow(10, MAX_LOG);
        openNextFree(s);
        runAutos(s);
        const ln = logN(s);
        if (ln > s.bestLog) s.bestLog = ln;
        histRecord(s);
        updateSeen(s);
        checkAch(s);
    }
    function updateSeen(s) {
        const ln = logN(s);
        for (let k = LAYERS.length - 1; k >= 1; k--) {
            if (s.seen >= k) break;
            if (ln >= LAYERS[k].req || s.layers[k].count > 0) { s.seen = k; break; }
        }
    }
    // 自動で進むか: 手に入る量が持っている量を超えたとき、または手に入る量が AUTO_STALL 秒増えていないとき
    const AUTO_STALL = 30;
    function autoReady(s, k) {
        const g = pendingGain(s, k);
        if (g.lt(1)) return false;
        if (g.gt(s.layers[k].amt)) return true;
        const m = s._stall || (s._stall = {});
        const t = s.layers[k].time;
        if (!m[k] || g.gt(m[k].g) || t < m[k].t) m[k] = { g, t };
        return t - m[k].t >= AUTO_STALL;
    }
    function runAutos(s) {
        if (lv(s, 'c_auto') && s.auto.buy) autoGrow(s);
        if (floorHas(s, 'f_calc') && s.auto.calc) autoCalc(s);
        if (floorHas(s, 'f_auto') && s.auto.l2 && autoReady(s, 2)) { prestige(s, 2); return; }
        if (lv(s, 'c_autoP') && s.auto.l1 && autoReady(s, 1)) prestige(s, 1);
    }
    // 強くすると得な数字: 式に使っている枚数あたりの値段がいちばん安いもの
    function bestCardUp(s) {
        let best = 0, bc = null;
        const use = bestHand(s).cards;
        for (const v of CARD_VALUES) {
            const n = use.filter((x) => x === v).length;
            if (!n) continue;
            const c = cardUpCost(s, v).div(n);
            if (!bc || c.lt(bc)) { bc = c; best = v; }
        }
        return best;
    }
    // 演算の階: 点の強化 → 枠 → 大きいカードの順に買い、いちばん大きくなる式に並べる
    function autoCalc(s) {
        if (s.seen < 1) return;
        let changed = false;
        for (let g = 0; g < 60; g++) {
            let b = false;
            for (const u of UPGRADES) if (u.layer === 1 && buyUp(s, u.id)) b = true;
            if (buySlot(s)) b = true;
            const total = CARD_VALUES.reduce((a, v) => a + (s.cards[v] || 0), 0);
            if (total < s.slots) { for (let v = 9; v >= 1; v--) if (buyCard(s, v)) { b = true; break; } }
            else {
                // 枠がいっぱいなら、いちばん小さいカードより大きいものを足す（式には大きい順に使う）
                const lo = CARD_VALUES.find((v) => s.cards[v] > 0) || 1;
                for (let v = 9; v > lo; v--) if (buyCard(s, v)) { b = true; break; }
            }
            // 式に多く使っている数字ほど、強くすると伸びる
            const up = bestCardUp(s);
            if (up && buyCardUp(s, up)) b = true;
            if (!b) break;
            changed = true;
        }
        if (changed || s.expr.cards.length < Math.min(s.slots, CARD_VALUES.reduce((a, v) => a + (s.cards[v] || 0), 0))) {
            const best = bestHand(s);
            s.expr = { cards: best.cards, ops: best.ops };
        }
    }

    // 裏に回っていた分をまとめて進める（自動の購入・演算も効くよう、いくつかに分ける）
    function catchUp(s, sec, maxSec = 24 * 3600) {
        sec = Math.min(Math.max(0, sec), maxSec);
        if (sec <= 0) return 0;
        const steps = Math.min(2000, Math.max(1, Math.ceil(sec / 0.5)));
        const dt = sec / steps;
        for (let i = 0; i < steps; i++) tick(s, dt);
        return sec;
    }

    // ---- 点の強化 ----
    function upCost(s, id) { return UP[id].cost(lv(s, id)); }
    function upMaxed(s, id) { return lv(s, id) >= UP[id].max; }
    function canBuyUp(s, id) { return !upMaxed(s, id) && s.layers[UP[id].layer].amt.gte(upCost(s, id)); }
    function buyUp(s, id) {
        if (!canBuyUp(s, id)) return false;
        const u = UP[id];
        s.layers[u.layer].amt = s.layers[u.layer].amt.sub(upCost(s, id));
        s.up[id] += 1;
        openNextFree(s);
        if (id === 's_slot') while (s.worlds.length < worldSlots(s)) s.worlds.push(makeWorld(null));
        return true;
    }

    return {
        Decimal, D, toDec, SAVE_VERSION, NUM_NAMES, NUM_COUNT, NUM_START, LAYERS, LAYER0, UPGRADES, UP,
        CARD_VALUES, SLOT_MAX, OPS, ACHIEVEMENTS, ACH_MULT, HIST_MAX, WORLD_RULES, WR, WORLD_MAX, FLOORS, FLOOR_MULT,
        worldLog, worldEffectLog, worldSlots, worldStep, setWorldRule, makeWorld, floorHas, floorOpt, floorCost, floorCostAt, buildFloor, canSwitchFloor, switchFloor, towerLog, growRate, gainMult, autoCalc,
        makeDefault, fromSave, lv, step, growCost, rerollCost, openLimit, OFFER_KINDS, CHEAP_N, GROW_UP, HEAVY1, HEAVY3, HEAVY4, heavy, runStep, rollOffers, offerScore, bestOffer, pick, reroll, logNumProduct, evalExpr, exprValue, activeExpr, bestExpr, bestHand, bestCardUp, cardLv, cardVal, cardUpCost, buyCardUp, CARD_UP_RATE, HEAVY2,
        logMult, logProduction, production, growRatio, logN, smallest, autoGrow,
        cardCost, buyCard, slotCost, buySlot, handCount, placeCard, removeCard, toggleOp, clearExpr,
        pendingGain, nextGainLog, canPrestige, prestige, tick, runAutos, catchUp,
        REST_UPS, RUP, REST_MAX_SEC, REST_SPEED, REST_FREE_N, restLv, restCost, canBuyRest, buyRest, addRest, restSpeed, run,
        upCost, upMaxed, canBuyUp, buyUp, achCount, achLog, checkAch, headStart,
    };
});
