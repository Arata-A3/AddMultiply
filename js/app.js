// AddMultiply の画面
(function () {
    'use strict';
    const APP_VERSION = '2.17';
    const { D, LAYERS, UPGRADES, NUM_NAMES, NUM_COUNT } = AM;
    const $ = (id) => document.getElementById(id);
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // 狭い画面（式を 1 行にまとめ、タブを下に出す）
    const narrowMq = window.matchMedia('(max-width: 640px)');

    // ---- アイコン（SVG） ----
    const ICON_PATHS = {
        plus: '<path d="M12 5v14M5 12h14"/>',
        times: '<path d="M6 6l12 12M18 6L6 18"/>',
        power: '<path d="M5 15l7-8 7 8"/>',
        arrow: '<path d="M12 20V5M6 11l6-6 6 6"/><path d="M6 17l6-6 6 6" opacity=".5"/>',
        inf: '<path d="M7.5 8.5c-2 0-3.5 1.6-3.5 3.5s1.5 3.5 3.5 3.5c3.5 0 5.5-7 9-7 2 0 3.5 1.6 3.5 3.5s-1.5 3.5-3.5 3.5c-3.5 0-5.5-7-9-7z"/>',
        gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
        save: '<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
        download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
        upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
        copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
        history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
        reset: '<path d="M4 4v6h6"/><path d="M4.5 14a8 8 0 1 0 1.9-8.2L4 10"/>',
        lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        check: '<path d="M5 12l5 5 9-10"/>',
        max: '<path d="M6 17l6-6 6 6M6 11l6-6 6 6"/>',
        shard: '<path d="M9 3l8 5-2 13-9-6z"/><path d="M9 3l1 8 7-3M10 11l-4 4M10 11l5 10" opacity=".55"/>',
        crystal: '<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M10 3l-2 6 4 12 4-12-2-6" opacity=".55"/>',
        star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 16.9l-5.4 2.9 1-6.1-4.4-4.3 6.1-.8z"/>',
        galaxy: '<circle cx="12" cy="12" r="1.6"/><path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5M12 18.5A6.5 6.5 0 0 1 5.5 12M18.5 12a9 9 0 0 1-9 9M5.5 12a9 9 0 0 1 9-9M9 12a3 3 0 0 1 3-3M15 12a3 3 0 0 1-3 3"/>',
        right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        down: '<path d="M6 9l6 6 6-6"/>',
        up: '<path d="M6 15l6-6 6 6"/>',
        flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
        chart: '<path d="M4 4v16h16"/><path d="M7.5 15l4-4.5 3 3L20 7"/>',
        balance: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
        calc: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8.5h3.5M9.75 6.75v3.5M13.5 8.5H17M8.5 14.5l2.5 2.5M11 14.5l-2.5 2.5M13.5 15.75H17"/>',
        worlds: '<circle cx="7.5" cy="7.5" r="4"/><circle cx="16.5" cy="7.5" r="4"/><circle cx="7.5" cy="16.5" r="4"/><circle cx="16.5" cy="16.5" r="4"/>',
        tower: '<path d="M7 21V9l5-5 5 5v12"/><path d="M4 21h16M10 12h4M10 16h4"/>',
        planet: '<circle cx="12" cy="12" r="5.5"/><path d="M3.5 15.5c-1.5 2 .5 3 4 2s8.5-4 11-6.5 2.5-4.5-.5-4"/>',
        pin: '<path d="M9 3h6l-1 6 3 3H7l3-3z"/><path d="M12 12v9"/>',
        auto: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 8.5"/><path d="M4 4v4.5h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4.3L20 15.5"/><path d="M20 20v-4.5h-4.5"/>',
        hint: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
        hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
        medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10.2L6 3h4l2 5 2-5h4l-2.5 7.2"/><path d="M12 12.5v5"/>',
    };
    function icon(name) {
        return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
    }
    function applyIcons(rootEl = document) {
        rootEl.querySelectorAll('[data-icon]').forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });
    }

    // ---- 数の表し方 ----
    const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    function fmtExp(e) { return e < 1e6 ? String(e) : e.toExponential(2).replace('e+', 'e'); }
    // dec: 1000 未満のときの小数の桁
    function fmt(x, dec = 0) {
        const d = AM.toDec(x);
        if (d.lt(0)) return '-' + fmt(d.neg(), dec);
        if (d.lt(1000)) {
            const v = d.toNumber();
            if (!dec) return String(Math.floor(v + 1e-9));
            return v.toFixed(v < 100 ? dec : Math.max(0, dec - 1));
        }
        let m = d.mantissa, e = d.exponent;
        if (Number(m.toFixed(2)) >= 10) { m /= 10; e += 1; }
        if (s && s.notation === 'suffix') {
            const i = Math.floor(e / 3);
            if (i < SUFFIX.length) {
                const v = m * 10 ** (e - i * 3);
                const str = v.toFixed(2);
                if (Number(str) >= 1000) return i + 1 < SUFFIX.length ? (v / 1000).toFixed(2) + SUFFIX[i + 1] : `${(1).toFixed(2)}e${e + 1}`;
                return str + SUFFIX[i];
            }
        }
        if (e < 1e6) return `${m.toFixed(2)}e${e}`;
        return 'e' + fmtExp(e);
    }
    // log10 の値から（1e10 のような条件の表示）
    function fmtLog(l) { return l < 3 ? String(Math.round(10 ** l)) : fmt(D(10).pow(l)); }
    function fmtTime(sec) {
        sec = Math.floor(sec);
        const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, ss = sec % 60;
        if (h) return `${h}時間${m}分`;
        if (m) return `${m}分${ss}秒`;
        return `${ss}秒`;
    }

    // ---- 通知 ----
    let toastTimer = 0;
    function notify(text, ms = 2600) {
        const t = $('toast');
        t.textContent = text;
        try { if (t.hidePopover) { if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } } catch (e) { }
        t.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { t.classList.remove('show'); try { if (t.hidePopover && t.matches(':popover-open')) t.hidePopover(); } catch (e) { } }, ms);
    }

    // ---- ダイアログ（開いた直後のタップは受け付けない） ----
    const DIALOG_GUARD_MS = () => (typeof window.__amGuardMs === 'number' ? window.__amGuardMs : 400);
    function openDialog(dlg) {
        dlg.dataset.openedAt = String(performance.now());
        if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    }
    function closeDialog(dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
    document.querySelectorAll('dialog.dlg').forEach((dlg) => {
        const guard = (e) => {
            if (performance.now() - Number(dlg.dataset.openedAt || 0) < DIALOG_GUARD_MS()) { e.preventDefault(); e.stopPropagation(); }
        };
        ['pointerdown', 'pointerup', 'click'].forEach((t) => dlg.addEventListener(t, guard, true));
        dlg.addEventListener('click', (e) => { if (e.target === dlg && dlg.id !== 'dlg-goal' && dlg.id !== 'dlg-tab') closeDialog(dlg); });
    });
    let confirmResolve = null;
    function ask(title, body, yes = 'する') {
        $('confirm-title').textContent = title;
        $('confirm-body').textContent = body;
        $('confirm-yes').textContent = yes;
        openDialog($('dlg-confirm'));
        return new Promise((r) => { confirmResolve = r; });
    }
    $('confirm-yes').addEventListener('click', () => { closeDialog($('dlg-confirm')); if (confirmResolve) confirmResolve(true); confirmResolve = null; });
    $('confirm-no').addEventListener('click', () => closeDialog($('dlg-confirm')));
    $('dlg-confirm').addEventListener('close', () => { if (confirmResolve) confirmResolve(false); confirmResolve = null; });

    // ---- セーブ ----
    let s = null;
    let resetting = false;
    let inactive = false;   // 別のタブで開かれたら、このタブは保存も進めるのもやめる
    function serialize() {
        s.lastSeen = Date.now();
        s.appVersion = APP_VERSION;
        return JSON.stringify(s, (k, v) => (k === 'newAch' || k === 'migrated' || k === '_stall' ? undefined : v));
    }
    function saveGame(showNotify = false) {
        if (resetting || inactive || !s) return;
        if (!SaveStore.ownsTab()) { goInactive(); return; }
        const ok = SaveStore.write(serialize());
        if (showNotify) notify(ok ? '保存しました' : '保存できませんでした');
    }
    function goInactive() {
        if (inactive) return;
        inactive = true;
        document.querySelectorAll('dialog[open]').forEach((d) => closeDialog(d));
        openDialog($('dlg-tab'));
    }
    $('tab-here').addEventListener('click', () => location.reload());
    $('dlg-tab').addEventListener('cancel', (e) => e.preventDefault());
    // バックアップの一覧に出す、数と進んだ段のまとめ
    SaveStore.setSummary((p) => {
        const parts = [];
        try { parts.push(`エネルギー ${fmt(AM.D(p.n || 0))}`); } catch (e) { }
        if (Array.isArray(p.layers)) for (let k = LAYERS.length - 1; k >= 1; k--) {
            const c = p.layers[k] && Number(p.layers[k].count);
            if (c > 0) { parts.push(`${LAYERS[k].cur}に換えた ${c} 回`); break; }
        }
        return parts.join('・');
    });
    async function loadGame() {
        const r = await SaveStore.read();
        s = AM.fromSave(r.data);
        if (r.data && r.source !== 'main') {
            setTimeout(() => notify('バックアップから戻しました', 4000), 300);
            SaveStore.write(serialize());
        } else if (!r.data && r.corrupted) {
            setTimeout(() => notify('セーブが読めなかったので、はじめから始めます', 4000), 300);
        }
        return r.data;
    }


    // ---- 画面を組み立てる ----
    // 倍率: 倍率の並びと、レベルアップの候補
    const TAG_TEXT = ['よく出る', 'ときどき', 'めずらしい'];
    let balUi = null;
    function buildNums() {
        const list = $('num-list');
        let chips = '';
        for (let i = 0; i < NUM_COUNT; i++) {
            chips += `<span class="fchip-x" data-i="${i}">${icon('times')}</span><span class="fchip" data-i="${i}" style="--fc: var(--f${i})"><span class="fchip-b">${NUM_NAMES[i]}</span><span class="fchip-v num"></span></span>`;
        }
        list.innerHTML = `
          <div class="fchips">${chips}<span class="fchip-total"><span class="eq">=</span><span class="num" id="total-prod"></span></span></div>
          <div class="offer-head"><h3>レベルアップ</h3><span class="offer-cost">値段 <b class="num" id="grow-cost"></b><span id="cheap-left"></span></span></div>
          <div class="offers" id="offers">${'<button type="button" class="offer"><span class="o-big"></span><span class="o-sub"></span><span class="o-tag"></span></button>'.repeat(3)}</div>
          <div class="offer-btns">
            <button type="button" class="btn" id="reroll"><span>引き直す</span><small class="num" id="reroll-cost"></small></button>
            <button type="button" class="btn" id="pick-best"><span>おまかせで選ぶ</span><small>押し続けると続けて選ぶ</small></button>
          </div>`;
        list.querySelectorAll('.fchip-x[data-i="0"]').forEach((x) => x.remove());
        balUi = {
            chips: [...list.querySelectorAll('.fchip')], seps: [...list.querySelectorAll('.fchip-x')],
            offers: [...list.querySelectorAll('.offer')], reroll: $('reroll'), best: $('pick-best'), key: '',
        };
        const doPick = (j, btn, combo = 0) => {
            const before = totalRate();
            const kind = s.offers[j] && s.offers[j].t;
            const idx = AM.pick(s, j);
            if (idx === null) return;
            Sound.buy(Math.max(0, idx), combo);
            if (idx >= 0 && balUi.chips[idx]) flash(balUi.chips[idx], 'bump');
            else if (idx < 0 && !['cheap', 'dbl', 'grow', 'gift'].includes(kind)) balUi.chips.forEach((c) => flash(c, 'bump'));
            const ft = kind === 'dbl' ? `次は ${s.times} 回分` : kind === 'grow' ? '上げ幅アップ' : kind === 'cheap' ? '値段が半分' : kind === 'gift' ? 'エネルギーが戻った' : `毎秒 ×${ratioText(totalRate().div(before))}`;
            if (canFloat(btn)) floatText(btn, ft);
            render(true);
        };
        balUi.offers.forEach((b, j) => b.addEventListener('click', () => doPick(j, b)));
        holdable(balUi.best, (combo) => doPick(AM.bestOffer(s), balUi.best, combo));
        balUi.reroll.addEventListener('click', () => {
            if (!AM.reroll(s)) return;
            Sound.up(0);
            balUi.offers.forEach((b) => flash(b, 'bump'));
            render(true);
        });
    }
    // 上げる量は小数になることがあるので、そのときは小数 1 桁まで出す
    function fmtStep(x) { const d = AM.toDec(x); return d.lt(100) && !d.eq(d.floor()) ? fmt(d, 1) : fmt(d); }
    function offerText(o) {
        const st = AM.runStep(s), N = NUM_NAMES;
        switch (o.t) {
            case 'add': return [`${N[o.i]} +${fmtStep(st)}`, `倍率 ${N[o.i]} を上げる`, o.i];
            case 'add2': return [`${N[o.i]} +${fmtStep(st.mul(2))}`, `倍率 ${N[o.i]} を大きく上げる`, o.i];
            case 'low': { const i = AM.smallest(s); return [`${N[i]} +${fmtStep(st.mul(2))}`, 'いちばん小さい倍率を大きく上げる', i]; }
            case 'all': return [`全部 +${fmtStep(st)}`, '使える倍率を全部上げる', -1];
            case 'two': return [`${N[o.i]} と ${N[o.j]} +${fmtStep(st)}`, `倍率 ${N[o.i]} と ${N[o.j]} を両方上げる`, o.i];
            case 'luck': return [`どれか +${fmtStep(st.mul(3))}`, 'どの倍率が上がるかは、選ぶまで分からない', -1];
            case 'cheap': return ['値段が半分', `このあと ${AM.CHEAP_N} 回、レベルアップの値段が半分`, -1];
            case 'gift': return [`エネルギー +${fmt(AM.growCost(s).mul(2))}`, '払った値段の 2 倍のエネルギーが戻ってくる', -1];
            case 'dbl': return ['2 回分', '次に選ぶ候補が 2 回分効く。続けて選ぶと 4 回分、8 回分になる', -1];
            case 'echo': { const [b, , i] = s.last ? offerText(s.last) : ['', '', -1]; return ['もう一度', `さっき選んだ「${b}」をもう一度`, i]; }
            case 'grow': return ['上げ幅アップ', `星のかけらに換えるまで、上げる量が ${Math.round(AM.GROW_UP * 10)} 割増える`, -1];
            case 'open': return [`${N[s.open]} を追加`, `新しい倍率 ${N[s.open]} が加わり、掛ける数が 1 つ増える`, s.open];
        }
        return ['', '', -1];
    }

    // 演算
    const RESET_TEXT = '星のかけらに換えると、エネルギーと倍率が最初に戻ります。星のかけら・カード・式・ショップで買ったものはそのまま残ります。';
    const CALC_INTRO = '星のかけらで数字のカードを買い、カードと「+」「×」を並べて式を作ります。式は左から順に計算し、その答えが毎秒の生産に掛かります。';
    let calcUi = null;
    function buildCalc() {
        const pane = $('pane-calc');
        pane.innerHTML = `
          <div class="card layer-head" style="--lc: var(--l1)">
            <div class="lh-top">
              <div class="lh-cur"><span class="lh-ic">${icon('calc')}</span><div><div class="label">星のかけら</div><div class="value num" id="pt-amt"></div></div></div>
              <button type="button" class="btn btn-prestige" id="calc-go"><span class="p-name">星のかけらに換える</span><span class="p-gain num"></span></button>
            </div>
            <p class="hint">${esc(RESET_TEXT)}</p>
            <dl class="lh-stats">
              <div><dt>換えた回数</dt><dd class="num" id="calc-count"></dd></div>
              <div><dt>これまでの星のかけら</dt><dd class="num" id="calc-total"></dd></div>
            </dl>
            <div class="lh-autos" id="calc-autos"></div>
          </div>
          <div class="card expr-card">
            <div class="ex-head"><h2>式</h2><button type="button" class="btn btn-small" id="expr-clear">${icon('reset')}全部外す</button></div>
            <p class="hint">手元のカードを押すと式の右に置き、式のカードを押すと外します。カードの間の記号を押すと「+」と「×」が入れ替わります。式は左から順に計算します。カードを強くすると、その数字のカードがすべて元の数字の分だけ大きくなります。</p>
            <div class="expr" id="expr"></div>
            <div class="ex-result"><span>答え</span><b class="num" id="expr-val"></b><span class="ex-note">毎秒の生産に掛かります</span></div>
          </div>
          <div class="card">
            <h2>手元のカード</h2>
            <div class="hand" id="hand"></div>
          </div>
          <div class="shop-head"><h2>星のかけらのショップ</h2></div>
          <div class="cshop" id="cshop"></div>
          <div class="shop-sub" id="cup-head"><h3>カードを強くする</h3><p class="hint">強くするほど値段が上がり、ある所からさらに上がりやすくなります。惑星の核に換えると強さは最初に戻り、換えた回数が増えるほど上がりやすくなる所が先にずれます。</p></div>
          <div class="cshop" id="cupshop"></div>
          <div class="shop" id="calc-shop"></div>`;
        $('calc-go').addEventListener('click', () => doPrestige(1));
        $('expr-clear').addEventListener('click', () => { if (!s.expr.cards.length) return; AM.clearExpr(s); Sound.up(0); render(true); saveGame(); });
        // 式のカード・記号（作り直すので、まとめて受ける）
        $('expr').addEventListener('click', (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            if (b.dataset.rm !== undefined) { AM.removeCard(s, Number(b.dataset.rm)); Sound.buy(0); }
            else if (b.dataset.op !== undefined) { const before = AM.exprValue(s); AM.toggleOp(s, Number(b.dataset.op)); Sound.up(0); exprFloat(b, before); }
            render(true);
        });
        $('hand').addEventListener('click', (e) => {
            const b = e.target.closest('button[data-v]');
            if (!b) return;
            const before = AM.exprValue(s);
            if (!AM.placeCard(s, Number(b.dataset.v))) { if (s.expr.cards.length >= s.slots) notify('式がいっぱいです。式のカードを外すか、式を長くしてください'); return; }
            Sound.buy(Number(b.dataset.v) - 1);
            exprFloat(b, before);
            render(true);
        });
        // カードと枠の店
        const cshop = $('cshop');
        const cardBtns = AM.CARD_VALUES.map((v) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'cbuy';
            b.innerHTML = `<span class="ctile">${v}</span><span class="cb-text"><span class="cb-own num"></span><span class="cb-cost num"></span></span>`;
            holdable(b, (combo) => {
                if (!AM.buyCard(s, v)) return;
                Sound.up(combo);
                flash(b, 'bump');
                if (canFloat(b)) floatText(b, `カード ${v}`);
                render(true);
            });
            cshop.appendChild(b);
            return { v, b, own: b.querySelector('.cb-own'), cost: b.querySelector('.cb-cost') };
        });
        // カードを強くする
        const cupshop = $('cupshop');
        const cupBtns = AM.CARD_VALUES.map((v) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'cbuy';
            b.innerHTML = `<span class="ctile"></span><span class="cb-text"><span class="cb-own num"></span><span class="cb-cost num"></span></span>`;
            holdable(b, (combo) => {
                const before = AM.exprValue(s);
                if (!AM.buyCardUp(s, v)) return;
                Sound.up(combo);
                flash(b, 'bump');
                if (canFloat(b)) floatText(b, `${v} → ${AM.cardVal(s, v)}`);
                exprFloat(b, before);
                render(true);
            });
            cupshop.appendChild(b);
            return { v, b, tile: b.querySelector('.ctile'), own: b.querySelector('.cb-own'), cost: b.querySelector('.cb-cost') };
        });
        const slotB = document.createElement('button');
        slotB.type = 'button';
        slotB.className = 'cbuy';
        slotB.innerHTML = `<span class="ctile slot-ic">${icon('plus')}</span><span class="cb-text"><span class="cb-own num"></span><span class="cb-cost num"></span></span>`;
        slotB.addEventListener('click', () => {
            if (!AM.buySlot(s)) return;
            Sound.up(0);
            flash(slotB, 'bump');
            render(true);
        });
        cshop.appendChild(slotB);
        const ups = makeShop($('calc-shop'), 1);
        const autos = $('calc-autos');
        autoEls.push(makeSwitch(autos, 'buy', '自動レベルアップ', () => AM.lv(s, 'c_auto')), makeSwitch(autos, 'l1', '自動で星のかけらに換える', () => AM.lv(s, 'c_autoP')), makeSwitch(autos, 'calc', '自動でカードを買い、式を組む', () => AM.floorHas(s, 'f_calc')));
        calcUi = { cardBtns, cupBtns, slotB, slotOwn: slotB.querySelector('.cb-own'), slotCost: slotB.querySelector('.cb-cost'), ups };
    }
    // 分割: 世界
    const EFF_LABEL = { plain: '毎秒の生産', solo: '1 レベルで増える量', pair: '手に入る星のかけら', steep: '手に入る惑星の核' };
    let splitUi = null;
    function buildSplit() {
        const pane = $('pane-split');
        pane.innerHTML = `
          <div class="card layer-head" style="--lc: var(--l2)">
            <div class="lh-top">
              <div class="lh-cur"><span class="lh-ic">${icon('worlds')}</span><div><div class="label">惑星の核</div><div class="value num" id="sd-amt"></div></div></div>
              <button type="button" class="btn btn-prestige" id="split-go"><span class="p-name">惑星の核に換える</span><span class="p-gain num"></span></button>
            </div>
            <details class="more"><summary>惑星の核に換えると何が戻る？${icon('down')}</summary><p class="hint">惑星の核に換えると、エネルギーと倍率に加えて、星のかけら・カード・式・かけらのショップが最初に戻ります。「自動レベルアップ」「自動で星のかけらに換える」と、惑星の核・核のショップ・惑星は残ります。</p></details>
            <dl class="lh-stats">
              <div><dt>換えた回数</dt><dd class="num" id="split-count"></dd></div>
              <div><dt>これまでの惑星の核</dt><dd class="num" id="split-total"></dd></div>
            </dl>
            <div class="lh-autos" id="split-autos"></div>
          </div>
          <div class="card card-slim">
            <details class="more"><summary><h2>惑星</h2><span>しくみ</span>${icon('down')}</summary><p class="hint">惑星は、それぞれの環境の中でエネルギーを自動で育てます。惑星のエネルギーが大きいほど、環境ごとの効き目が強くなります。同じ環境の惑星が 2 つあると、大きいほうだけが効きます。環境を変えると、その惑星は最初からになります。惑星のエネルギーは、大きくなるほど伸びが鈍くなります。石に換えるほど、鈍くなり始める所が先にずれます。</p></details>
          </div>
          <div class="worlds" id="worlds"></div>
          <div class="shop-head"><h2>惑星の核のショップ</h2></div>
          <div class="shop" id="split-shop"></div>`;
        $('split-go').addEventListener('click', () => doPrestige(2));
        const list = $('worlds');
        const cards = [];
        for (let i = 0; i < AM.WORLD_MAX; i++) {
            const el = document.createElement('div');
            el.className = 'card world';
            el.innerHTML = `
              <div class="w-head"><span class="w-ic">${icon('worlds')}</span><b>惑星 ${i + 1}</b><span class="w-name"></span><button type="button" class="btn btn-small w-change">環境を変える</button></div>
              <div class="w-body">
                <div class="w-num"><small>惑星のエネルギー</small><b class="num"></b></div>
                <div class="w-eff"></div>
              </div>
              <p class="hint w-rule"></p>
              <div class="seg w-rules" role="group" aria-label="惑星 ${i + 1} の環境">
                ${AM.WORLD_RULES.map((r) => `<button type="button" data-r="${r.id}"><b>${esc(r.name)}</b><small>${esc(EFF_LABEL[r.id])}が増える</small></button>`).join('')}
              </div>
              <p class="hint w-lock">${icon('lock')}惑星の核のショップの「惑星を増やす」で使えるようになります。</p>`;
            el.querySelectorAll('.w-rules button').forEach((b) => b.addEventListener('click', () => chooseRule(i, b.dataset.r)));
            const chg = el.querySelector('.w-change');
            chg.addEventListener('click', () => { cards[i].open = !cards[i].open; render(true); });
            list.appendChild(el);
            cards.push({ el, chg, open: false, name: el.querySelector('.w-name'), num: el.querySelector('.w-num b'), eff: el.querySelector('.w-eff'), rule: el.querySelector('.w-rule'), btns: [...el.querySelectorAll('.w-rules button')], body: el.querySelector('.w-body'), seg: el.querySelector('.w-rules'), lock: el.querySelector('.w-lock') });
        }
        const ups = makeShop($('split-shop'), 2);
        autoEls.push(makeSwitch($('split-autos'), 'l2', '自動で惑星の核に換える', () => AM.floorHas(s, 'f_auto')));
        splitUi = { cards, ups };
    }
    async function chooseRule(i, rule) {
        const wd = s.worlds[i];
        if (wd && wd.rule === rule) return;
        if (wd && wd.rule && wd.grown > 0) {
            const ok = await ask('惑星の環境を変える', `惑星 ${i + 1} は最初からになります。今の惑星のエネルギー ${fmt(wd.n)} はなくなります。`, '変える');
            if (!ok) return;
        }
        if (!AM.setWorldRule(s, i, rule)) return;
        splitUi.cards[i].open = false;
        Sound.up(0);
        flash(splitUi.cards[i].el, 'bump');
        render(true);
        saveGame();
    }
    function renderSplit() {
        const st = s.layers[2];
        setNum($('sd-amt'), fmt(st.amt));
        const g = AM.pendingGain(s, 2);
        setNum($('split-go').querySelector('.p-gain'), g.gte(1) ? `惑星の核 +${fmt(g)}` : `エネルギーが ${fmtLog(LAYERS[2].req)} になると`);
        setDis($('split-go'), g.lt(1));
        setNum($('split-count'), `${st.count} 回`);
        setNum($('split-total'), fmt(st.total));
        const slots = AM.worldSlots(s);
        // 決まりごとに、いちばん大きい世界
        const best = {};
        for (let i = 0; i < slots; i++) {
            const wd = s.worlds[i];
            if (wd && wd.rule && (best[wd.rule] === undefined || AM.worldLog(wd) > AM.worldLog(s.worlds[best[wd.rule]]))) best[wd.rule] = i;
        }
        splitUi.cards.forEach((c, i) => {
            const locked = i >= slots;
            const hide = i > slots || (locked && slots >= AM.WORLD_MAX);
            if (c.el.hidden !== hide) c.el.hidden = hide;
            if (hide) return;
            c.el.classList.toggle('locked', locked);
            const wd = s.worlds[i];
            const R = !locked && wd && wd.rule ? AM.WR[wd.rule] : null;
            c.body.hidden = locked; c.rule.hidden = locked; c.lock.hidden = !locked;
            c.seg.hidden = locked || (!!R && !c.open);
            c.chg.hidden = !R;
            setText(c.chg, c.open ? 'やめる' : '環境を変える');
            if (locked) { setText(c.name, ''); return; }
            c.el.classList.toggle('empty', !R);
            c.el.style.setProperty('--wc', R ? `var(--w-${R.id})` : 'var(--line)');
            setText(c.name, R ? R.name : '環境を選んでください');
            setText(c.rule, R ? `${R.rule}。倍率を ${wd.open} つ使っています。` : '下から環境を選ぶと、この惑星が動き始めます。');
            setNum(c.num, R ? fmt(wd.n) : '-');
            let eff = '';
            if (R) eff = best[R.id] === i ? `${EFF_LABEL[R.id]} ×${fmt(D(10).pow(AM.worldEffectLog(s, R.id)), 2)}` : '同じ環境のもっと大きい惑星があるので、効いていません';
            setText(c.eff, eff);
            c.eff.classList.toggle('off', !!R && best[R.id] !== i);
            c.btns.forEach((b) => { const on = !!R && b.dataset.r === R.id; if (b.getAttribute('aria-pressed') !== String(on)) b.setAttribute('aria-pressed', String(on)); });
        });
        renderShop(splitUi.ups);
    }

    // 塔: 階
    let towerUi = null;
    function buildTower() {
        const pane = $('pane-tower');
        pane.innerHTML = `
          <div class="card layer-head" style="--lc: var(--l3)">
            <div class="lh-top">
              <div class="lh-cur"><span class="lh-ic">${icon('tower')}</span><div><div class="label">石</div><div class="value num" id="st-amt"></div></div></div>
              <button type="button" class="btn btn-prestige" id="tower-go"><span class="p-name">石に換える</span><span class="p-gain num"></span></button>
            </div>
            <details class="more"><summary>石に換えると何が戻る？${icon('down')}</summary><p class="hint">石に換えると、エネルギー・星のかけら・カード・式・惑星の核と、核のショップが最初に戻ります。石・建てた階・惑星は残ります。</p></details>
            <dl class="lh-stats">
              <div><dt>換えた回数</dt><dd class="num" id="tower-count"></dd></div>
              <div><dt>建てた階</dt><dd class="num" id="tower-floors"></dd></div>
              <div><dt>塔の力</dt><dd class="num" id="tower-mult"></dd></div>
            </dl>
          </div>
          <div class="card">
            <details class="more"><summary><h2>塔</h2><span>しくみ</span>${icon('down')}</summary><p class="hint">石で、下の階から順に建てます。建てた階は石に換えても残ります。階 1 つごとに毎秒の生産が ×${fmt(AM.FLOOR_MULT)} になり、それぞれの階の働きも加わります。階ごとに 2 つの働きから 1 つを選びます。選んだ働きは、次に石に換えたあと 1 回だけ選び直せます。上の階ほど値段が高く、石に換えた回数が増えると安くなります。</p></details>
            <div class="floors" id="floors"></div>
          </div>`;
        $('tower-go').addEventListener('click', () => doPrestige(3));
        const list = $('floors');
        // 階ごとのアイコン: 効く先の絵と、効き方のしるし（自動・倍・残す・増える・ゆるくなる）
        const FLOOR_IC = {
            f_calc: ['calc', 'auto'], f_seed: ['worlds', '×3'], f_auto: ['worlds', 'auto'], f_mem: ['worlds', 'pin'],
            f_world: ['planet', 'up'], f_base: ['max', 'down'], f_light: ['tower', 'up'], f_top: ['flag', ''],
            f_shard: ['calc', '×3'], f_step: ['balance', 'up'], f_power: ['star', 'up'], f_wide: ['tower', 'plus'], f_core: ['worlds', 'up'],
        };
        const floorIcon = (id) => {
            const [m, b] = FLOOR_IC[id] || ['tower', ''];
            const badge = !b ? '' : ICON_PATHS[b] ? `<span class="fl-badge">${icon(b)}</span>` : `<span class="fl-badge fl-badge-t">${b}</span>`;
            return `<span class="fl-ic">${icon(m)}${badge}</span>`;
        };
        const rows = AM.FLOORS.map((f, i) => {
            const el = document.createElement('div');
            el.className = 'floor';
            el.innerHTML = `<span class="fl-no num">${i + 1} 階</span><div class="fl-opts${f.opts.length > 1 ? '' : ' one'}">${f.opts.map((o, k) => `<button type="button" class="fl-opt" data-k="${k}">${floorIcon(o.id)}<span class="fl-text"><b>${esc(o.name)}</b><small>${esc(o.desc)}</small><span class="fl-act"></span></span></button>`).join('')}</div><span class="fl-state num"></span>`;
            const opts = [...el.querySelectorAll('.fl-opt')];
            opts.forEach((b, k) => b.addEventListener('click', async () => {
                const o = f.opts[k];
                if (s.floors === i) {
                    if (!AM.buildFloor(s, k)) return;
                    Sound.prestige(3);
                    burst(3, b);
                    notify(`${i + 1} 階「${o.name}」を建てました`);
                } else {
                    if (!AM.canSwitchFloor(s, i) || s.fpick[i] === k) return;
                    if (!(await ask(`${i + 1} 階を「${o.name}」に変えますか`, '変えると、次に石に換えるまで、この階はもう変えられません。', '変える'))) return;
                    if (!AM.switchFloor(s, i, k)) return;
                    Sound.up(0);
                    notify(`${i + 1} 階を「${o.name}」に変えました`);
                }
                flash(el, 'bump');
                syncSwitches();
                render(true);
                saveGame();
            }));
            list.appendChild(el);
            return { el, opts, state: el.querySelector('.fl-state') };
        });
        towerUi = { rows };
    }
    function renderTower() {
        const st = s.layers[3];
        setNum($('st-amt'), fmt(st.amt));
        const g = AM.pendingGain(s, 3);
        setNum($('tower-go').querySelector('.p-gain'), g.gte(1) ? `石 +${fmt(g)}` : `エネルギーが ${fmtLog(LAYERS[3].req)} になると`);
        setDis($('tower-go'), g.lt(1));
        setNum($('tower-count'), `${st.count} 回`);
        setNum($('tower-floors'), `${s.floors} / ${AM.FLOORS.length}`);
        setNum($('tower-mult'), `×${fmt(D(10).pow(AM.towerLog(s)), 2)}`);
        towerUi.rows.forEach((r, i) => {
            const built = i < s.floors, next = i === s.floors, f = AM.FLOORS[i];
            const sw = AM.canSwitchFloor(s, i);
            r.el.classList.toggle('built', built);
            r.el.classList.toggle('next', next);
            r.el.classList.toggle('future', i > s.floors);
            r.opts.forEach((b, k) => {
                const on = built && s.fpick[i] === k, id = f.opts[k].id;
                // ほかの階で同じ働きをもう選んでいるか
                const dup = AM.FLOORS.some((g, j) => j !== i && j < s.floors && AM.floorOpt(s, j).id === id);
                b.classList.toggle('on', on);
                b.classList.toggle('off', built && !on);
                setDis(b, next ? st.amt.lt(AM.floorCostAt(s, i)) : !(built && !on && sw));
                setText(b.querySelector('.fl-act'), next ? (f.opts.length > 1 ? 'これで建てる' : '建てる')
                    : on ? (dup ? 'ほかの階でも選んでいる' : '効いている')
                    : built ? (sw ? (dup ? 'こちらに変える。ほかの階で選んでいる' : 'こちらに変える') : '石に換えると選び直せる') : '');
            });
            setText(r.state, built ? '建てた' : `${fmtSmall(AM.floorCostAt(s, i))} 石`);
        });
    }

    // 強化の店（段 k の通貨で買う）
    function makeShop(shop, k) {
        return UPGRADES.filter((u) => u.layer === k).map((u) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'up';
            b.innerHTML = `<span class="up-name"></span><span class="up-desc"></span><span class="up-foot"><span class="up-lv num"></span><span class="up-cost num"></span></span>`;
            holdable(b, (combo) => {
                const before = totalRate();
                if (!AM.buyUp(s, u.id)) return;
                Sound.up(combo);
                flash(b, 'bump');
                if (!b._fb) b._fb = before;
                if (canFloat(b)) {
                    const r = b._fb.gt(0) ? totalRate().div(b._fb) : D(1);
                    b._fb = null;
                    floatText(b, r.gte(1.005) ? `毎秒 ×${ratioText(r)}` : u.max === 1 ? '' : `Lv ${AM.lv(s, u.id)}`);
                }
                syncSwitches();
                render(true);
            });
            shop.appendChild(b);
            return { u, b, name: b.querySelector('.up-name'), desc: b.querySelector('.up-desc'), lv: b.querySelector('.up-lv'), cost: b.querySelector('.up-cost') };
        });
    }
    function renderShop(ups) {
        ups.forEach((c) => {
            const lv = AM.lv(s, c.u.id);
            const mx = AM.upMaxed(s, c.u.id);
            setText(c.name, c.u.name);
            setText(c.desc, c.u.desc(lv));
            setText(c.lv, c.u.max === 1 ? (lv ? '済み' : '') : (mx ? `Lv ${lv} 最大` : `Lv ${lv}`));
            setText(c.cost, mx ? '' : `${fmt(AM.upCost(s, c.u.id))} ${LAYERS[c.u.layer].cur}`);
            c.b.classList.toggle('maxed', mx);
            setDis(c.b, mx || !AM.canBuyUp(s, c.u.id));
        });
    }
    // 式を変えたとき、答えが何倍になったかを浮かべる
    function exprFloat(from, before) {
        const after = AM.exprValue(s);
        if (after === before || !canFloat(from)) return;
        floatText(from, `答え ${fmtSmall(before)} から ${fmtSmall(after)}`);
    }
    const fmtSmall = (x) => (x < 1e6 ? String(Math.round(x)) : fmt(x));
    const autoEls = [];
    function makeSwitch(parent, key, label, has) {
        const w = document.createElement('label');
        w.className = 'switch';
        w.innerHTML = `<input type="checkbox"><span>${esc(label)}</span>`;
        const input = w.querySelector('input');
        input.addEventListener('change', () => { s.auto[key] = input.checked; syncSwitches(); saveGame(); });
        parent.appendChild(w);
        return { w, input, key, has };
    }
    function syncSwitches() {
        autoEls.forEach((a) => {
            a.input.checked = !!s.auto[a.key];
            a.w.hidden = !a.has();
        });
        $('auto-buy').checked = !!s.auto.buy;
        $('auto-buy-wrap').hidden = !AM.lv(s, 'c_auto');
        lastAutoSig = autoSig();
    }
    $('auto-buy').addEventListener('change', (e) => { s.auto.buy = e.target.checked; syncSwitches(); saveGame(); });

    // 段ごとの見た目と言葉
    const LUI = [null,
        { icon: 'calc', go: '星のかけらに換える', done: '星のかけらに換えた', tab: 'calc', lose: 'エネルギーと倍率', first: '星のかけらを手に入れました。星のかけらでカードを買い、式に置いてみよう' },
        { icon: 'worlds', go: '惑星の核に換える', done: '惑星の核に換えた', tab: 'split', lose: 'エネルギーと星のかけら、カード', first: '惑星の核を手に入れました。惑星のタブで、惑星の環境を選ぼう' },
        { icon: 'tower', go: '石に換える', done: '石に換えた', tab: 'tower', lose: 'エネルギーから惑星の核まで', first: '石を手に入れました。塔のタブで、1 階を建てよう' },
    ];
    // 上の「〜に換える」。狭い画面では通貨の名前だけの細いボタンになる
    const bars = [];
    const goTry = (k) => (narrowMq.matches ? `上の「${LAYERS[k].short}」のボタンで、${LUI[k].go.replace('換える', '換えてみよう')}` : `上の「${LUI[k].go}」を押してみよう`);
    const goRef = (k) => (narrowMq.matches ? `上の「${LAYERS[k].short}」のボタン` : `上の「${LUI[k].go}」ボタン`);
    function buildBar() {
        for (let k = 1; k < LAYERS.length; k++) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pb';
            b.style.setProperty('--lc', `var(--l${k})`);
            b.innerHTML = `<span class="pb-ic">${icon(LUI[k].icon)}</span><span class="pb-text"><span class="pb-name">${LUI[k].go}</span><span class="pb-gain num"></span><span class="pb-next num"></span></span><span class="pb-short num"></span>`;
            b.addEventListener('click', () => doPrestige(k));
            $('prestige-bar').appendChild(b);
            bars[k] = { b, gain: b.querySelector('.pb-gain'), next: b.querySelector('.pb-next'), short: b.querySelector('.pb-short') };
        }
    }

    async function doPrestige(k) {
        if (!AM.canPrestige(s, k)) return;
        const L = LAYERS[k], U = LUI[k];
        if (s.layers[k].count === 0) {
            const ok = await ask(U.go, `${U.lose}が最初に戻ります。代わりに${L.cur}を ${fmt(AM.pendingGain(s, k))} 手に入れます。`, '換える');
            if (!ok) return;
        }
        const first = s.layers[k].count === 0;
        const gain = AM.pendingGain(s, k);
        if (AM.prestige(s, k)) {
            resetNumWidths();
            const from = bars[k] && !bars[k].b.hidden ? bars[k].b : null;
            burst(k, from);
            Sound.prestige(k);
            if (from) { from._ft = 0; floatText(from, `+${fmt(gain)} ${L.cur}`); }
            if (first) { switchTab(U.tab); notify(U.first, 4500); }
            syncSwitches();
            render(true);
            saveGame();
        }
    }

    // 時の粒: 閉じていた時間でたまり、加速とショップに使う
    let restUi = null;
    function buildRest() {
        const pane = $('pane-rest');
        pane.innerHTML = `
          <div class="card layer-head" style="--lc: var(--accent)">
            <div class="lh-top">
              <div class="lh-cur"><span class="lh-ic">${icon('hourglass')}</span><div><div class="label">時の粒</div><div class="value num" id="rest-amt"></div></div></div>
            </div>
            <p class="hint">ゲームを閉じている間は進みません。代わりに、閉じていた 1 分ごとに時の粒が 1 つたまります。1 回にたまるのは 24 時間分までです。タブを裏に回している間は、今までどおり進みます。</p>
            <dl class="lh-stats">
              <div><dt>これまでにたまった数</dt><dd class="num" id="rest-total"></dd></div>
            </dl>
          </div>
          <div class="card">
            <h2>時間のたくわえ</h2>
            <p class="hint" id="rest-fast-hint"></p>
            <div class="lh-autos"><label class="switch" id="rest-fast-wrap"><input type="checkbox" id="rest-fast"><span>加速する</span></label><span class="num" id="rest-left"></span></div>
          </div>
          <div class="shop-head"><h2>時の粒のショップ</h2></div>
          <p class="hint">ここで買ったものは、どの段に換えてもずっと残ります。</p>
          <div class="shop" id="rest-shop"></div>`;
        $('rest-fast').addEventListener('change', (e) => {
            s.rest.fast = e.target.checked && s.rest.amt > 0;
            e.target.checked = s.rest.fast;
            if (s.rest.fast) Sound.up(0);
            render(true);
            saveGame();
        });
        const ups = AM.REST_UPS.map((u) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'up';
            b.innerHTML = `<span class="up-name"></span><span class="up-desc"></span><span class="up-foot"><span class="up-lv num"></span><span class="up-cost num"></span></span>`;
            holdable(b, (combo) => {
                if (!AM.buyRest(s, u.id)) return;
                Sound.up(combo);
                flash(b, 'bump');
                if (canFloat(b)) floatText(b, u.id === 't_free' ? `無料 残り ${s.rest.free} 回` : `Lv ${AM.restLv(s, u.id)}`);
                render(true);
            });
            $('rest-shop').appendChild(b);
            return { u, b, name: b.querySelector('.up-name'), desc: b.querySelector('.up-desc'), lv: b.querySelector('.up-lv'), cost: b.querySelector('.up-cost') };
        });
        restUi = { ups };
    }
    const restText = (x) => String(Math.floor(x + 1e-9));
    function renderRest() {
        const r = s.rest;
        setNum($('rest-amt'), restText(r.amt));
        setNum($('rest-total'), restText(r.total));
        const sp = AM.REST_SPEED + AM.restLv(s, 't_speed');
        setText($('rest-fast-hint'), `時の粒 1 つで 1 分の間、ゲームが ${sp} 倍の速さで進みます。加速は画面を開いている間だけ進み、時の粒がなくなると止まります。`);
        const inp = $('rest-fast');
        if (inp.checked !== r.fast) inp.checked = r.fast;
        inp.disabled = !r.fast && r.amt < 1 / 60;
        setText($('rest-left'), r.amt > 0 ? `残り ${fmtTime(r.amt * 60)}` : '');
        restUi.ups.forEach((c) => {
            const L = AM.restLv(s, c.u.id), mx = L >= c.u.max;
            setText(c.name, c.u.name);
            setText(c.desc, c.u.desc(L, s));
            setText(c.lv, c.u.use ? '' : mx ? `Lv ${L} 最大` : `Lv ${L}`);
            setText(c.cost, mx ? '' : `${fmt(AM.restCost(s, c.u.id))} 時の粒`);
            c.b.classList.toggle('maxed', mx);
            setDis(c.b, !AM.canBuyRest(s, c.u.id));
        });
    }

    // ---- タブ ----
    let currentTab = 'bal';
    function switchTab(name) {
        currentTab = name;
        if (name === 'settings' && s) renderSaveInfo();
        document.querySelectorAll('.tab').forEach((t) => {
            const on = t.dataset.tab === name;
            t.classList.toggle('on', on);
            t.setAttribute('aria-selected', on ? 'true' : 'false');
            if (on) { const bar = $('tabs'), l = t.offsetLeft - bar.offsetLeft; if (l < bar.scrollLeft || l + t.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = l - (bar.clientWidth - t.offsetWidth) / 2; }
        });
        document.querySelectorAll('.pane').forEach((p) => { p.hidden = p.id !== `pane-${name}`; });
        $('panes').scrollTop = 0;
        render(true);
    }
    document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.tab)));

    // ---- 演出 ----
    const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function flash(el, cls) {
        if (!el || reduced()) return;
        el.classList.remove(cls);
        void el.offsetWidth;   // 同じ演出をもう一度始めるため
        el.classList.add(cls);
    }
    function burst(k, from) {
        if (reduced()) return;
        const r = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
        const b = document.createElement('div');
        b.className = 'burst';
        b.style.setProperty('--lc', k ? `var(--l${k})` : 'var(--accent)');
        b.style.left = `${r.left + r.width / 2}px`;
        b.style.top = `${r.top + r.height / 2}px`;
        document.body.appendChild(b);
        setTimeout(() => b.remove(), 900);
    }
    // 押した所から、伸びた分の文字を浮かべる
    function canFloat(from) {
        const now = performance.now();
        if (now - (from._ft || 0) < 200) return false;
        from._ft = now;
        return true;
    }
    function floatText(from, text) {
        if (!text || !from || reduced() || document.hidden) return;
        const r = from.getBoundingClientRect();
        if (!r.width) return;
        const el = document.createElement('div');
        el.className = 'float num';
        el.textContent = text;
        el.style.left = `${r.left + r.width / 2}px`;
        el.style.top = `${r.top}px`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 950);
    }
    function ratioText(r) {
        const v = r.toNumber();
        if (v < 10) return v.toFixed(2);
        if (v < 1000) return v.toFixed(1);
        return fmt(r, 1);
    }
    const totalRate = () => AM.production(s);
    // 数が節目の桁に届いたとき
    function bigMoment() {
        flash($('n-val'), 'big');
        burst(0, $('n-val'));
    }

    // ---- 長押しで続けて買う ----
    // 押してすぐ離せば 1 回（click）。押し続けると少しあとから続けて買い、だんだん速くなる。
    // 指を動かしてスクロールになったとき（pointercancel）や、ボタンから外れたときは止める。
    const HOLD_DELAY = 400;
    let hold = null;
    function holdable(btn, buy) {
        btn.classList.add('holdable');
        btn.addEventListener('click', () => {
            if (btn._held) { btn._held = false; return; }   // 長押しのあとの click は数えない
            buy(0);
        });
        btn.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            stopHold();
            btn._held = false;
            const h = { btn, n: 0, timer: 0 };
            const run = () => {
                if (hold !== h) return;
                h.n++;
                btn._held = true;
                buy(h.n);
                h.timer = setTimeout(run, Math.max(45, 150 - h.n * 8));
            };
            h.timer = setTimeout(run, HOLD_DELAY);
            hold = h;
        });
        btn.addEventListener('pointerleave', stopHold);
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    function stopHold() {
        if (!hold) return;
        clearTimeout(hold.timer);
        const b = hold.btn;
        hold = null;
        setTimeout(() => { b._held = false; }, 60);
        render(true);
    }
    ['pointerup', 'pointercancel', 'blur'].forEach((t) => window.addEventListener(t, stopHold));
    window.addEventListener('pointermove', (e) => { if (hold && e.buttons === 0) stopHold(); });

    let lastExp = -1, lastPop = 0;
    function popNumber() {
        const e = s.n.gt(0) ? Math.floor(s.n.log10()) : 0;
        const now = performance.now();
        if (e > lastExp && lastExp >= 0 && now - lastPop > 900) { lastPop = now; flash($('n-val'), 'pop'); }
        lastExp = e;
    }

    // ---- 次にやることの案内 ----
    function eta(targetLog) {
        const rate = totalRate();
        if (!rate.gt(0)) return '';
        const sec = D(10).pow(targetLog).sub(s.n).div(rate).toNumber();
        if (!(sec >= 1)) return '';
        if (sec > 3 * 86400) return '。今の速さだと、まだかなり先です';
        return `。今の速さなら約 ${fmtTime(sec)}`;
    }
    // 掛ける数の差が大きいか（いちばん大きい数が、いちばん小さい数の 3 倍以上）
    function uneven() {
        let lo = null, hi = null;
        for (let i = 0; i < s.open; i++) { const v = s.nums[i].v; if (!lo || v.lt(lo)) lo = v; if (!hi || v.gt(hi)) hi = v; }
        return hi.gte(lo.mul(3)) && hi.gte(4);
    }
    function guideInfo() {
        const ln = AM.logN(s), L = LAYERS[1];
        if (s.layers[1].count === 0) {
            if (AM.canPrestige(s, 1)) return { text: `${goTry(1)}。エネルギーと倍率が最初に戻る代わりに、星のかけらが手に入ります`, prog: 1 };
            if (s.grown === 0 && s.n.gte(AM.growCost(s))) return { text: 'レベルアップの候補から 1 つ選ぼう。倍率を全部掛けた分だけ、エネルギーが毎秒増えます', prog: 1, tab: 'bal' };
            if (s.open < 6 && s.offers.some((o) => o.t === 'open')) return { text: `候補の「${NUM_NAMES[s.open]} を追加」を選ぶと、掛ける倍率が 1 つ増えて大きく伸びます`, prog: 1, tab: 'bal' };
            if (uneven() && !AM.lv(s, 'c_auto')) return { text: 'どの候補も値段は同じです。いちばん小さい倍率を上げる候補を選ぶと、合計の倍率が大きく伸びます', prog: Math.max(0, ln) / L.req, tab: 'bal' };
            if (s.open < 3) return { text: 'レベルアップを続けると、候補に「C を追加」が出てきます。掛ける倍率が 1 つ増えます', prog: Math.max(0, ln) / L.req };
            return { text: `エネルギーが ${fmtLog(L.req)} になると、星のかけらに換えられます${eta(L.req)}`, prog: Math.max(0, ln) / L.req };
        }
        // 演算に進んだあと
        const handAny = AM.CARD_VALUES.some((v) => AM.handCount(s, v) > 0);
        if (handAny && s.expr.cards.length < s.slots) return { text: '手元にカードがあります。カードのタブで式に置こう', prog: 1, tab: 'calc' };
        if (s.layers[1].count < 3 && !(AM.activeExpr(s).ops.includes('+')) && s.expr.cards.includes(1)) return { text: '1 は掛けても増えません。1 の右の記号を押して「+」にしてみよう', prog: 1, tab: 'calc' };
        const cheap = AM.CARD_VALUES.map((v) => AM.cardCost(s, v)).reduce((a, b) => (a.lt(b) ? a : b));
        if (s.layers[1].amt.gte(cheap) && s.layers[1].count < 5) return { text: '星のかけらでカードやショップの品を買えます。カードのタブを開こう', prog: 1, tab: 'calc' };
        // 分割・塔
        const slots = AM.worldSlots(s);
        for (let i = 0; i < slots; i++) if (!s.worlds[i] || !s.worlds[i].rule) return { text: '惑星のタブで、惑星の環境を選ぼう。惑星が自動で育ち始めます', prog: 1, tab: 'split' };
        const fc = AM.floorCost(s);
        if (s.seen >= 3 && fc && s.layers[3].amt.gte(fc)) return { text: `塔のタブで、${s.floors + 1} 階を建てよう`, prog: 1, tab: 'tower' };
        for (let k = LAYERS.length - 1; k >= 2; k--) {
            if (s.seen >= k && s.layers[k].count === 0) {
                if (AM.canPrestige(s, k)) return { text: `${goTry(k)}。${LUI[k].lose}が最初に戻る代わりに、${LAYERS[k].cur}が手に入ります`, prog: 1 };
                return { text: `エネルギーが ${fmtLog(LAYERS[k].req)} になると、${LAYERS[k].cur}に換えられます${eta(LAYERS[k].req)}`, prog: Math.max(0, ln) / LAYERS[k].req };
            }
        }
        // 演算に自動で進んでいるときは、次の段や階を目指す
        if (AM.lv(s, 'c_autoP') && s.auto.l1) {
            const nk = s.seen + 1;
            if (nk < LAYERS.length) return { text: `エネルギーが ${fmtLog(LAYERS[nk].req)} になると、${LAYERS[nk].cur}に換えられます${eta(LAYERS[nk].req)}`, prog: Math.max(0, ln) / LAYERS[nk].req };
            if (fc) return { text: `${s.floors + 1} 階まで 石 ${fmt(s.layers[3].amt)} / ${fmt(fc)}`, prog: s.layers[3].amt.div(fc).toNumber() };
        }
        if (AM.canPrestige(s, 1)) {
            const g = AM.pendingGain(s, 1);
            return { text: `今換えると星のかけらが ${fmt(g)} 手に入ります。エネルギー ${fmtLog(AM.nextGainLog(s, 1))} で 1 増えます`, prog: 1 };
        }
        return { text: `エネルギーが ${fmtLog(L.req)} になると、もう一度星のかけらに換えられます${eta(L.req)}`, prog: Math.max(0, ln) / L.req };
    }
    // 案内はヒントのボタンを押したときだけ文を見せる。次にすることが変わったら閉じる
    let guideTab = null, guideOpen = false, guideKey = '';
    function renderGuide() {
        const g = guideInfo();
        const el = $('guide');
        if (el.hidden !== !g) el.hidden = !g;
        if (!g) return;
        const key = g.text.replace(/[\d.e+約時間分秒]+/g, '');
        if (key !== guideKey) { guideKey = key; guideOpen = false; }
        el.classList.toggle('open', guideOpen);
        el.setAttribute('aria-expanded', String(guideOpen));
        setText($('guide-text'), g.text);
        $('guide-fill').style.width = `${(Math.min(1, Math.max(0, g.prog)) * 100).toFixed(1)}%`;
        guideTab = g.tab && g.tab !== currentTab ? g.tab : null;
        el.classList.toggle('link', guideOpen && !!guideTab);
    }
    $('guide').addEventListener('click', () => {
        if (!guideOpen) guideOpen = true;
        else { if (guideTab) switchTab(guideTab); guideOpen = false; }
        renderGuide();
    });
    $('guide').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('guide').click(); } });

    // ---- 段が開いたときの説明 ----
    const INTRO = [null,
        CALC_INTRO,
        '惑星の核で惑星を増やし、惑星ごとに環境を選びます。惑星はそれぞれの環境の中で自動で育ち、環境ごとに違うやり方でエネルギーを増やします。違う環境の惑星を並べるほど強くなります。',
        '石で塔の階を下から順に建てます。建てた階と惑星は石に換えても残り、階 1 つごとに毎秒の生産が大きく増えます。階には、カードや惑星の核を自動にする働きもあります。',
    ];
    const INTRO_LOSE = [null, 'エネルギーと倍率が最初に戻る', 'エネルギー・倍率・星のかけら・カード・式が最初に戻る', 'エネルギーから惑星の核までが最初に戻る'];
    function showLayerIntro(k) {
        $('layer-title').textContent = `${LAYERS[k].cur}に換えられるようになりました`;
        $('layer-lose').textContent = INTRO_LOSE[k];
        $('layer-ic').innerHTML = icon(LUI[k].icon);
        $('layer-get').textContent = `${LAYERS[k].cur}が手に入る`;
        $('layer-flow').style.setProperty('--lc', `var(--l${k})`);
        $('layer-body').textContent = `${INTRO[k]}${goRef(k)}から行えます。`;
        openDialog($('dlg-layer'));
    }
    $('layer-close').addEventListener('click', () => closeDialog($('dlg-layer')));

    // ---- 描画 ----
    const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    // 数の幅: これまでで一番広かった幅を取っておき、桁が変わっても周りが動かないようにする。
    // 演算に進む・読み込み・表し方の切り替えで数が大きく変わるときだけ、取っておいた幅を捨てる。
    let numGen = 0;
    const resetNumWidths = () => { numGen++; };
    const textW = (t) => { let w = 0; for (const c of t) w += c.charCodeAt(0) > 0x2000 ? 1.9 : c === '.' ? 0.5 : 1; return w; };
    function setNum(el, t) {
        setText(el, t);
        if (el._g !== numGen) { el._g = numGen; el._w = 0; el.style.minWidth = ''; }
        const w = textW(t);
        if (w > el._w) { el._w = w; el.style.minWidth = `${w}ch`; }
    }
    const fxW = {};
    let fxGen = -1;
    function fxNum(key, t) {
        if (fxGen !== numGen) { fxGen = numGen; for (const k in fxW) delete fxW[k]; }
        fxW[key] = Math.max(fxW[key] || 0, textW(t));
        return `<span class="num fw" style="min-width: ${fxW[key]}ch">${t}</span>`;
    }
    // 長押ししている間は、そのボタンを押せない形にしない（離したことが分からなくなるため）。見た目は cant で買えるかに合わせる
    const setDis = (el, v) => { el.classList.toggle('cant', v); if (hold && hold.btn === el) v = false; if (el.disabled !== v) el.disabled = v; };
    let lastRender = 0;
    function render(force = false) {
        const now = performance.now();
        if (!force && now - lastRender < 90) return;
        lastRender = now;

        setText($('n-val'), fmt(s.n));
        popNumber();
        renderGuide();
        setNum($('n-rate'), fmt(totalRate(), 1));
        renderFormula();

        document.querySelectorAll('.tab').forEach((t) => {
            const tb = t.dataset.tab;
            const hide = tb === 'calc' ? s.seen < 1 : tb === 'split' ? s.seen < 2 : tb === 'tower' ? s.seen < 3 : tb === 'ach' ? AM.achCount(s) === 0 : tb === 'rest' ? !(s.rest.total > 0) : false;
            if (t.hidden !== hide) t.hidden = hide;
        });

        for (let k = 1; k < LAYERS.length; k++) {
            const bar = bars[k];
            const show = s.seen >= k;
            if (bar.b.hidden === show) bar.b.hidden = !show;
            if (!show) continue;
            const g = AM.pendingGain(s, k);
            const can = g.gte(1);
            bar.b.classList.toggle('ready', can);
            setDis(bar.b, !can);
            setText(bar.gain, can ? `${LAYERS[k].cur} +${fmt(g)}` : `エネルギーが ${fmtLog(LAYERS[k].req)} になると`);
            setText(bar.next, can ? `エネルギー ${fmtLog(AM.nextGainLog(s, k))} で 1 増える` : '');
            setText(bar.short, can ? `${LAYERS[k].short} +${fmt(g)}` : `${LAYERS[k].short} ${fmtLog(LAYERS[k].req)} から`);
            const al = `${LUI[k].go}。${can ? `${LAYERS[k].cur} +${fmt(g)}` : `エネルギーが ${fmtLog(LAYERS[k].req)} になると換えられます`}`;
            if (bar.b.getAttribute('aria-label') !== al) bar.b.setAttribute('aria-label', al);
        }
        $('prestige-bar').hidden = s.seen < 1;

        if (currentTab === 'bal') renderNums();
        if (currentTab === 'calc') renderCalc();
        if (currentTab === 'split') renderSplit();
        if (currentTab === 'tower') renderTower();
        if (currentTab === 'rest') renderRest();
        if (currentTab === 'settings') renderSettings();
        if (currentTab === 'ach') renderAch();
        if (currentTab === 'graph') renderGraph(force);
        renderSpark();
        const sp = AM.restSpeed(s), fb = $('fast-badge');
        if (fb.hidden !== (sp <= 1)) fb.hidden = sp <= 1;
        if (sp > 1) setText(fb, `${sp} 倍の速さ`);
    }

    // 生産の式。狭い画面では掛ける数をまとめた 1 行にし、押すと全部を出す
    let fxOpen = false;
    function renderFormula() {
        const compact = narrowMq.matches && !fxOpen;
        const term = (key, label, val, color) => `<span class="fx-k"${color ? ` style="color: ${color}"` : ''}><small>${label}</small><b>${fxNum(key, val)}</b></span>`;
        const items = [];
        if (compact) {
            let p = D(1);
            for (let i = 0; i < s.open; i++) p = p.mul(s.nums[i].v);
            items.push(term('fp', s.open > 1 ? `${NUM_NAMES[0]}〜${NUM_NAMES[s.open - 1]}` : NUM_NAMES[0], fmt(p, 2)));
        } else {
            for (let i = 0; i < s.open; i++) items.push(term('f' + i, NUM_NAMES[i], fmt(s.nums[i].v), `var(--f${i})`));
        }
        const la = AM.achLog(s), lw = AM.worldEffectLog(s, 'plain'), lt = AM.towerLog(s);
        if (s.seen >= 1) items.push(term('ex', compact ? '式' : '式の答え', fmtSmall(AM.exprValue(s))));
        if (la > 0) items.push(term('la', '実績', fmt(D(10).pow(la), 2)));
        if (lw > 0) items.push(term('lw', '惑星', fmt(D(10).pow(lw), 2)));
        if (lt > 0) items.push(term('lt', '塔', fmt(D(10).pow(lt), 2)));
        let html = items.map((t, i) => (i ? `<span class="fx-item"><i>×</i>${t}</span>` : `<span class="fx-item">${t}</span>`)).join('');
        if (!compact) html += `<span class="fx-total"><i>=</i> 毎秒 <b>${fxNum('tot', fmt(totalRate(), 1))}</b></span>`;
        if (narrowMq.matches) html += `<span class="fx-more">${fxOpen ? 'たたむ' : '全部'}${icon(fxOpen ? 'up' : 'down')}</span>`;
        const f = $('formula');
        if (f.dataset.h !== html) { f.dataset.h = html; f.innerHTML = html; }
        f.classList.toggle('compact', compact);
        f.classList.toggle('tap', narrowMq.matches);
        if (narrowMq.matches) { f.setAttribute('role', 'button'); f.tabIndex = 0; f.setAttribute('aria-expanded', String(fxOpen)); }
        else { f.removeAttribute('role'); f.removeAttribute('tabindex'); f.removeAttribute('aria-expanded'); }
    }
    function toggleFormula() { if (!narrowMq.matches) return; fxOpen = !fxOpen; renderFormula(); }
    $('formula').addEventListener('click', toggleFormula);
    $('formula').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFormula(); } });
    narrowMq.addEventListener('change', () => render(true));

    function renderNums() {
        const cost = AM.growCost(s);
        const can = s.n.gte(cost);
        for (let i = 0; i < NUM_COUNT; i++) {
            const c = balUi.chips[i], hide = i >= s.open;
            if (c.hidden !== hide) { c.hidden = hide; if (i > 0) balUi.seps[i - 1].hidden = hide; }
            if (!hide) setNum(c.querySelector('.fchip-v'), fmt(s.nums[i].v));
        }
        const key = JSON.stringify(s.offers) + JSON.stringify(s.last) + s.open + fmt(AM.runStep(s)) + AM.smallest(s);
        if (key !== balUi.key) {
            balUi.key = key;
            balUi.offers.forEach((b, j) => {
                const o = s.offers[j];
                b.hidden = !o;
                if (!o) return;
                const [big, sub, i] = offerText(o), tag = AM.OFFER_KINDS[o.t].tag;
                setText(b.querySelector('.o-big'), big);
                setText(b.querySelector('.o-sub'), sub);
                setText(b.querySelector('.o-tag'), TAG_TEXT[tag]);
                b.dataset.tag = tag;
                b.style.setProperty('--fc', i >= 0 ? `var(--f${i})` : 'var(--accent)');
            });
        }
        balUi.offers.forEach((b) => setDis(b, !can));
        setDis(balUi.best, !can);
        const rc = AM.rerollCost(s);
        setNum($('reroll-cost'), s.rest.free > 0 ? `無料 残り ${s.rest.free} 回` : `値段 ${fmt(rc)}`);
        setDis(balUi.reroll, s.rest.free <= 0 && s.n.lt(rc));
        setNum($('total-prod'), fmt(D(10).pow(AM.logNumProduct(s)).round()));
        setNum($('grow-cost'), fmt(cost));
        const left = [];
        if (s.cheap > 0) left.push(`半分はあと ${s.cheap} 回`);
        if (s.times > 1) left.push(`次は ${s.times} 回分`);
        setText($('cheap-left'), left.length ? `、${left.join('、')}` : '');
    }

    // 強くしたカードは色を変え、桁が多いと字を小さくする
    function tileCls(v) {
        const n = String(AM.cardVal(s, v)).length;
        return 'ctile' + (AM.cardLv(s, v) ? ' up' : '') + (n >= 4 ? ' w4' : n === 3 ? ' w3' : '');
    }
    function renderCalc() {
        const st = s.layers[1];
        setNum($('pt-amt'), fmt(st.amt));
        const g = AM.pendingGain(s, 1);
        setNum($('calc-go').querySelector('.p-gain'), g.gte(1) ? `星のかけら +${fmt(g)}` : `エネルギーが ${fmtLog(LAYERS[1].req)} になると`);
        setDis($('calc-go'), g.lt(1));
        setNum($('calc-count'), `${st.count} 回`);
        setNum($('calc-total'), fmt(st.total));
        // 式
        const e = s.expr;
        let html = '';
        for (let i = 0; i < s.slots; i++) {
            if (i > 0) html += i < e.cards.length ? `<button type="button" class="op${e.ops[i - 1] === '+' ? ' plus' : ''}" data-op="${i - 1}" aria-label="記号を入れ替える">${e.ops[i - 1]}</button>` : '<span class="op-empty"></span>';
            html += i < e.cards.length ? `<button type="button" class="${tileCls(e.cards[i])}" data-rm="${i}" aria-label="${AM.cardVal(s, e.cards[i])} を外す">${AM.cardVal(s, e.cards[i])}</button>` : '<span class="ctile empty"></span>';
        }
        const ex = $('expr');
        if (ex.dataset.h !== html) { ex.dataset.h = html; ex.innerHTML = html; }
        setNum($('expr-val'), fmtSmall(AM.exprValue(s)));
        setDis($('expr-clear'), !e.cards.length);
        // 手元
        let hh = '';
        for (const v of AM.CARD_VALUES) {
            const n = AM.handCount(s, v);
            if (n > 0) hh += `<button type="button" class="hcard" data-v="${v}"><span class="${tileCls(v)}">${AM.cardVal(s, v)}</span>${n > 1 ? `<span class="hc-n num">${n} 枚</span>` : ''}</button>`;
        }
        if (!hh) hh = '<p class="hint">手元にカードはありません。下でカードを買えます。</p>';
        const hd = $('hand');
        if (hd.dataset.h !== hh) { hd.dataset.h = hh; hd.innerHTML = hh; }
        // カードの店（持っているいちばん大きいカードの 2 つ先まで出す）
        const top = Math.max(1, ...AM.CARD_VALUES.filter((v) => s.cards[v] > 0));
        calcUi.cardBtns.forEach((c) => {
            const vis = c.v <= Math.max(3, top + 2);
            if (c.b.hidden === vis) c.b.hidden = !vis;
            if (!vis) return;
            const cost = AM.cardCost(s, c.v);
            setText(c.own, `${s.cards[c.v] || 0} 枚持っている`);
            setText(c.cost, `${fmt(cost)} かけら`);
            setDis(c.b, st.amt.lt(cost));
        });
        let anyUp = false;
        calcUi.cupBtns.forEach((c) => {
            const vis = (s.cards[c.v] || 0) > 0;
            if (c.b.hidden === vis) c.b.hidden = !vis;
            if (!vis) return;
            anyUp = true;
            const cost = AM.cardUpCost(s, c.v), now = AM.cardVal(s, c.v);
            const cls = tileCls(c.v);
            if (c.tile.className !== cls) c.tile.className = cls;
            setText(c.tile, String(now));
            setText(c.own, `${c.v} のカード ${now} → ${now + c.v}`);
            setText(c.cost, `${fmt(cost)} かけら`);
            setDis(c.b, st.amt.lt(cost));
        });
        const ch = $('cup-head');
        if (ch.hidden === anyUp) ch.hidden = !anyUp;
        const maxed = s.slots >= AM.SLOT_MAX;
        setText(calcUi.slotOwn, `式の長さ ${s.slots}`);
        setText(calcUi.slotCost, maxed ? 'これ以上増やせません' : `式を長くする ${fmt(AM.slotCost(s.slots))} かけら`);
        setDis(calcUi.slotB, maxed || st.amt.lt(AM.slotCost(s.slots)));
        renderShop(calcUi.ups);
    }

    // ---- 実績 ----
    const achUi = {};
    function buildAch() {
        const list = $('ach-list');
        AM.ACHIEVEMENTS.forEach((a) => {
            const el = document.createElement('div');
            el.className = 'ach';
            el.innerHTML = `<span class="ach-ic">${icon('medal')}</span><span class="ach-text"><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></span>`;
            list.appendChild(el);
            achUi[a.id] = el;
        });
    }
    function renderAch() {
        const n = AM.achCount(s);
        setText($('ach-sum'), `${n} / ${AM.ACHIEVEMENTS.length} 個。実績 1 つごとに、毎秒の生産が ×${AM.ACH_MULT} になります。今は ×${fmt(D(10).pow(AM.achLog(s)), 2)}`);
        AM.ACHIEVEMENTS.forEach((a) => achUi[a.id].classList.toggle('got', !!s.ach[a.id]));
    }

    function renderSettings() {
        document.querySelectorAll('#seg-notation button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === s.notation)));
        document.querySelectorAll('#seg-appearance button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === s.appearance)));
        document.querySelectorAll('#seg-sound button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.v === 'on') === s.sound)));
        const vol = $('volume');
        if (document.activeElement !== vol && Number(vol.value) !== Math.round(s.volume * 100)) vol.value = String(Math.round(s.volume * 100));
        vol.disabled = !s.sound;
        setText($('volume-val'), `${Math.round(s.volume * 100)}`);
        const rows = [
            ['遊んだ時間', fmtTime(s.playTime)],
            ['これまでで最大のエネルギー', fmt(D(10).pow(s.bestLog))],
            ...(s.seen >= 1 ? [['星のかけらに換えた回数', `${s.layers[1].count} 回`], ['式の答え', fmtSmall(AM.exprValue(s))]] : []),
            ...(s.seen >= 2 ? [['惑星の核に換えた回数', `${s.layers[2].count} 回`]] : []),
            ...(s.seen >= 3 ? [['石に換えた回数', `${s.layers[3].count} 回`], ['建てた階', `${s.floors} / ${AM.FLOORS.length}`]] : []),
            ['実績', `${AM.achCount(s)} / ${AM.ACHIEVEMENTS.length} 個`],
        ];
        const html = rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd class="num">${esc(b)}</dd></div>`).join('');
        const st = $('stats');
        if (st.dataset.h !== html) { st.dataset.h = html; st.innerHTML = html; }
    }

    // ---- 設定 ----
    document.querySelectorAll('#seg-notation button').forEach((b) => b.addEventListener('click', () => { s.notation = b.dataset.v; resetNumWidths(); saveGame(); render(true); }));
    document.querySelectorAll('#seg-appearance button').forEach((b) => b.addEventListener('click', () => { s.appearance = b.dataset.v; applyAppearance(); saveGame(); render(true); }));
    document.querySelectorAll('#seg-sound button').forEach((b) => b.addEventListener('click', () => {
        s.sound = b.dataset.v === 'on';
        applySound();
        Sound.sample();
        saveGame();
        render(true);
    }));
    $('volume').addEventListener('input', (e) => { s.volume = Number(e.target.value) / 100; applySound(); Sound.sample(); render(true); });
    $('volume').addEventListener('change', () => saveGame());
    function applySound() { Sound.set(s.sound, s.volume); }
    function applyAppearance() {
        const a = s ? s.appearance : 'system';
        if (a === 'light' || a === 'dark') document.documentElement.dataset.theme = a;
        else delete document.documentElement.dataset.theme;
        const bg = getComputedStyle(document.body).getPropertyValue('--bg').trim();
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta && bg) meta.setAttribute('content', bg);
    }
    if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyAppearance);

    $('save-now').addEventListener('click', () => saveGame(true));
    // 書き出した日と、ブラウザが保存を消さないと約束しているか
    const EXPORT_STALE_MS = 3 * 86400e3;
    let persisted = false, remindedExport = false;
    function markExported() { SaveStore.setMeta({ exported: Date.now() }); renderSaveInfo(); }
    function exportStale() {
        const t = SaveStore.getMeta().exported;
        return s.playTime >= 1800 && (!t || Date.now() - t > EXPORT_STALE_MS);
    }
    function renderSaveInfo() {
        const t = SaveStore.getMeta().exported;
        $('save-exported').textContent = t ? `最後に書き出した日: ${fmtWhen(t)}` : 'まだ書き出していません';
        $('save-keep').textContent = persisted ? 'このブラウザは、セーブを勝手に消さないようにしています。' : 'ブラウザの都合でセーブが消えることがあります。ときどき書き出してください。';
        $('save-card').classList.toggle('stale', !!(s && exportStale()));
    }
    // しばらく書き出していなければ、1 回だけ勧める
    function remindExport() {
        if (remindedExport || inactive || !exportStale()) return;
        remindedExport = true;
        renderSaveInfo();
        notify('しばらく書き出していません。設定のセーブから書き出しておくと安心です', 6000);
    }
    $('export-file').addEventListener('click', () => {
        const blob = new Blob([SaveStore.toCode(serialize())], { type: 'text/plain' });
        const a = document.createElement('a');
        const d = new Date();
        a.href = URL.createObjectURL(blob);
        a.download = `AddMultiply-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.txt`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        markExported();
        notify('書き出しました');
    });
    $('copy-code').addEventListener('click', async () => {
        const code = SaveStore.toCode(serialize());
        try { await navigator.clipboard.writeText(code); markExported(); notify('セーブコードをコピーしました'); }
        catch (e) { $('import-text').value = code; openDialog($('dlg-import')); notify('コピーできなかったので、欄に出しました'); }
    });
    $('import-open').addEventListener('click', () => { $('import-text').value = ''; openDialog($('dlg-import')); });
    $('import-cancel').addEventListener('click', () => closeDialog($('dlg-import')));
    $('import-file').addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) $('import-text').value = await f.text();
        e.target.value = '';
    });
    $('import-go').addEventListener('click', async () => {
        const p = SaveStore.fromCode($('import-text').value);
        if (!p) { notify('読み込めませんでした。中身を確かめてください'); return; }
        closeDialog($('dlg-import'));
        const ok = await ask('読み込む', '今の進み具合を、読み込んだものに置き換えます。今の進み具合はバックアップに残します。', '置き換える');
        if (!ok) return;
        applySave(p, 'import', '読み込みました');
    });
    function applySave(p, kind, done) {
        const before = serialize();
        SaveStore.addSnap(kind, before);
        try {
            s = AM.fromSave(p);
            resetNumWidths();
            s.lastSeen = Date.now();
            saveGame();
            syncSwitches();
            applyAppearance();
            applySound();
            render(true);
            seedRecent();
            notify(done);
        } catch (err) {
            s = AM.fromSave(JSON.parse(before));
            notify('読み込めませんでした');
        }
    }
    // バックアップから戻す
    const SNAP_NAMES = { recent: '少し前', day: 'その日のバックアップ', layer: '換えたとき', reset: 'はじめからにする前', import: '読み込む前', restore: 'バックアップから戻す前', update: '更新の前' };
    let snapList = [];
    function fmtWhen(t) {
        const d = new Date(t);
        return `${d.getMonth() + 1}月${d.getDate()}日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    }
    $('snaps-open').addEventListener('click', async () => {
        snapList = await SaveStore.listSnaps();
        const box = $('snap-list');
        box.innerHTML = snapList.length ? snapList.map((x, i) => `<li><div><b>${fmtWhen(x.t)}</b><span>${x.label || SNAP_NAMES[x.kind] || ''}</span><small class="num">${x.sum || ''}</small></div><button type="button" class="btn btn-small" data-i="${i}">戻す</button></li>`).join('')
            : '<li class="empty">まだバックアップがありません</li>';
        openDialog($('dlg-snaps'));
    });
    $('snap-list').addEventListener('click', async (e) => {
        const b = e.target.closest('button[data-i]');
        if (!b) return;
        const x = snapList[Number(b.dataset.i)];
        const p = x && SaveStore.parse(x.json);
        if (!p) return;
        closeDialog($('dlg-snaps'));
        const ok = await ask('バックアップから戻す', `${fmtWhen(x.t)} の状態に戻します。今の進み具合はバックアップに残します。`, '戻す');
        if (ok) applySave(p, 'restore', 'バックアップから戻しました');
    });
    $('snaps-close').addEventListener('click', () => closeDialog($('dlg-snaps')));
    $('hard-reset').addEventListener('click', async () => {
        const ok = await ask('すべて消してやり直す', 'これまでの進み具合を消して、最初からやり直します。消す前の状態は、バックアップから戻せます。', '消す');
        if (!ok) return;
        SaveStore.addSnap('reset', serialize());
        resetting = true;
        await SaveStore.clearAll();
        location.reload();
    });

    // ---- グラフ ----
    // 最近の数（10 分ぶん、1 秒ごと）。ページを開いている間だけ持つ。
    const RECENT_SEC = 600;
    let recent = [];
    function seedRecent() {
        recent = s.hist.pts.filter((p) => p[0] >= s.playTime - RECENT_SEC).map((p) => p.slice());
    }
    function recordRecent() {
        const last = recent[recent.length - 1];
        if (last && s.playTime - last[0] < 1) return;
        const ln = AM.logN(s);
        recent.push([s.playTime, Math.max(0, ln)]);
        while (recent.length && recent[0][0] < s.playTime - RECENT_SEC) recent.shift();
    }
    const SVGNS = 'http://www.w3.org/2000/svg';
    const curLog = () => Math.max(0, AM.logN(s));
    // 数の桁を軸の文字に（1e50 の形）
    function axisNum(l) {
        if (l < 3) return String(Math.round(10 ** l));
        return `1e${l >= 1e6 ? fmtExp(l) : Math.round(l)}`;
    }
    function shortTime(sec) {
        sec = Math.max(0, Math.round(sec));
        if (sec < 60) return `${sec}秒`;
        if (sec < 3600) return `${Math.round(sec / 60)}分`;
        const h = sec / 3600;
        return `${h < 10 ? Math.round(h * 10) / 10 : Math.round(h)}時間`;
    }
    function niceStep(span, n) {
        const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
        return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
    }

    // 上の小さな線（最近 3 分）
    let sparkAt = 0;
    function renderSpark() {
        const now = performance.now();
        if (now - sparkAt < 500) return;
        sparkAt = now;
        const el = $('spark');
        const pts = recent.filter((p) => p[0] >= s.playTime - 180).concat([[s.playTime, curLog()]]);
        const W = 64, H = 18, pad = 2;
        if (pts.length < 3) { if (el.dataset.h !== '') { el.dataset.h = ''; el.innerHTML = ''; } return; }
        const t0 = Math.max(s.playTime - 180, Math.min(pts[0][0], s.playTime - 20)), span = s.playTime - t0, lo = Math.min(...pts.map((p) => p[1])), hi = Math.max(...pts.map((p) => p[1]));
        const sy = hi - lo > 1e-9 ? (H - pad * 2) / (hi - lo) : 0;
        const xy = (p) => [((p[0] - t0) / span) * (W - pad - 3) + pad, sy ? H - pad - (p[1] - lo) * sy : H / 2];
        const d = pts.map((p, i) => { const [x, y] = xy(p); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('');
        const [ex, ey] = xy(pts[pts.length - 1]);
        const html = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="2.2" fill="var(--accent)"/></svg>`;
        if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
    }
    $('spark').addEventListener('click', () => switchTab('graph'));

    // 数の伸びの折れ線
    let graphRange = 'all', graphAt = 0, graphData = null;
    document.querySelectorAll('#seg-range button').forEach((b) => b.addEventListener('click', () => { graphRange = b.dataset.v; renderGraph(true); }));
    function graphPoints() {
        const now = s.playTime;
        let pts, t0;
        if (graphRange === '10m') { t0 = now - RECENT_SEC; pts = recent.filter((p) => p[0] >= t0); }
        else if (graphRange === '1h') { t0 = now - 3600; pts = s.hist.pts.filter((p) => p[0] >= t0); }
        else { t0 = 0; pts = s.hist.pts.slice(); }
        pts = pts.concat([[now, curLog()]]);
        // 手前に記録がないときは、最初の点から始める
        if (graphRange !== 'all') t0 = Math.max(t0, Math.min(pts[0][0], now - 1));
        const ev = s.hist.ev.filter((e) => e[0] >= t0 && e[0] <= now);
        return { pts, ev, t0, t1: Math.max(now, t0 + 1) };
    }
    function renderGraph(force) {
        const now = performance.now();
        document.querySelectorAll('#seg-range button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === graphRange)));
        renderBars();
        if (!force && now - graphAt < 1000) return;
        graphAt = now;
        const box = $('g-line');
        const W = Math.max(240, box.clientWidth), H = W < 500 ? 200 : 240;
        const { pts, ev, t0, t1 } = graphPoints();
        const maxL = Math.max(1, ...pts.map((p) => p[1]));
        // 桁が 1000 を超えたら、桁の数を対数で取る（序盤も終盤も見えるように）
        const logY = maxL > 1000;
        const yv = (l) => (logY ? Math.log10(Math.max(1, l)) : l);
        let yTop, ticks = [];
        if (logY) {
            yTop = Math.ceil(Math.log10(maxL));
            const st = Math.max(1, Math.ceil(yTop / 4));
            for (let k = 0; k <= yTop; k += st) ticks.push([k, axisNum(10 ** k)]);
        } else {
            const st = niceStep(maxL, 4);
            yTop = Math.ceil(maxL / st) * st;
            for (let v = 0; v <= yTop + 1e-9; v += st) ticks.push([v, axisNum(v)]);
        }
        const padL = 8 + Math.max(...ticks.map((t) => textW(t[1]))) * 7, padR = 12, padT = 10, padB = 24;
        const pw = W - padL - padR, ph = H - padT - padB;
        const X = (t) => padL + ((t - t0) / (t1 - t0)) * pw;
        const Y = (l) => padT + ph - (yv(l) / yTop) * ph;
        let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="エネルギーの伸びのグラフ">`;
        for (const [v, lab] of ticks) {
            const y = padT + ph - (v / yTop) * ph;
            svg += `<line x1="${padL}" x2="${W - padR}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="g-grid"/><text x="${padL - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="g-ax">${esc(lab)}</text>`;
        }
        // 横軸: 全部は遊んだ時間、ほかは何分前
        const span = t1 - t0, want = span / (W < 500 ? 4 : 6);
        const xst = [10, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400].find((v) => v >= want) || niceStep(span, 5);
        for (let v = 0; v <= span + 1e-9; v += xst) {
            const t = graphRange === 'all' ? t0 + v : t1 - v;
            const x = X(t);
            const lab = graphRange === 'all' ? (v === 0 ? '0' : shortTime(v)) : (v === 0 ? '今' : `${shortTime(v)}前`);
            const anchor = x < padL + 10 ? 'start' : x > W - padR - 10 ? 'end' : 'middle';
            svg += `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="${anchor}" class="g-ax">${lab}</text>`;
        }
        // 上の段に変えた印（近すぎる印は、上の段のものだけ残す）
        const marks = new Map();
        for (const [t, k] of ev) { const b = Math.round(X(t) / 6); if (!marks.has(b) || marks.get(b)[1] < k) marks.set(b, [t, k]); }
        for (const [t, k] of [...marks.values()].sort((a, b) => a[1] - b[1])) {
            const x = X(t).toFixed(1);
            svg += `<line x1="${x}" x2="${x}" y1="${padT}" y2="${padT + ph}" stroke="var(--l${k})" class="g-mark"/>`;
        }
        const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('');
        svg += `<path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
        const last = pts[pts.length - 1];
        svg += `<circle cx="${X(last[0]).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="4" fill="var(--accent)" stroke="var(--panel)" stroke-width="2"/>`;
        svg += `<g class="g-hover" style="display: none"><line class="g-cross" y1="${padT}" y2="${padT + ph}"/><circle r="4.5" fill="var(--accent)" stroke="var(--panel)" stroke-width="2"/></g></svg>`;
        box.innerHTML = svg;
        graphData = { pts, X, Y, padL, W, padR };
        // 凡例
        const leg = [`<span class="lg"><i class="lg-line"></i>エネルギー</span>`];
        for (let k = 1; k <= s.seen; k++) leg.push(`<span class="lg"><i class="lg-mark" style="border-color: var(--l${k})"></i>${LUI[k].done}</span>`);
        const lh = leg.join('');
        const lgEl = $('g-legend');
        if (lgEl.dataset.h !== lh) { lgEl.dataset.h = lh; lgEl.innerHTML = lh; }
        setText($('g-note'), logY ? '桁がとても大きいので、縦は桁の数を 10 倍ずつの目盛りで表しています。' : '縦の目盛りは、エネルギーの桁です。');
    }
    // なぞると、その時の数を出す
    function graphHover(e) {
        if (!graphData) return;
        const box = $('g-line'), svg = box.querySelector('svg');
        if (!svg) return;
        const r = svg.getBoundingClientRect();
        const x = (e.clientX - r.left) * (graphData.W / r.width);
        const { pts, X, Y } = graphData;
        let best = pts[0], bd = Infinity;
        for (const p of pts) { const dd = Math.abs(X(p[0]) - x); if (dd < bd) { bd = dd; best = p; } }
        const g = svg.querySelector('.g-hover');
        g.style.display = '';
        const px = X(best[0]), py = Y(best[1]);
        g.querySelector('line').setAttribute('x1', px); g.querySelector('line').setAttribute('x2', px);
        g.querySelector('circle').setAttribute('cx', px); g.querySelector('circle').setAttribute('cy', py);
        const tip = $('g-tip');
        const ago = s.playTime - best[0];
        tip.innerHTML = `<b class="num">${esc(fmt(D(10).pow(best[1])))}</b><small>${ago < 1 ? '今' : graphRange === 'all' ? `遊んで ${esc(fmtTime(best[0]))}` : `${esc(fmtTime(ago))}前`}</small>`;
        tip.hidden = false;
        const sx = r.width / graphData.W;
        const tx = px * sx, tw = tip.offsetWidth;
        tip.style.left = `${Math.min(Math.max(0, tx - tw / 2), r.width - tw)}px`;
        tip.style.top = `${Math.max(0, py * sx - tip.offsetHeight - 12)}px`;
        graphAt = performance.now();   // なぞっている間は描き直さない
    }
    function graphLeave() {
        $('g-tip').hidden = true;
        const g = $('g-line').querySelector('.g-hover');
        if (g) g.style.display = 'none';
    }
    $('g-line').addEventListener('pointermove', graphHover);
    $('g-line').addEventListener('pointerdown', graphHover);
    $('g-line').addEventListener('pointerleave', graphLeave);
    window.addEventListener('resize', () => { if (currentTab === 'graph') renderGraph(true); });

    // 掛ける数の大きさの棒（桁の数で比べる）
    const barRows = [];
    function buildBars() {
        const list = $('g-bars');
        for (let i = 0; i < NUM_COUNT; i++) {
            const row = document.createElement('div');
            row.className = 'gb';
            row.innerHTML = `<span class="gb-name" style="color: var(--f${i})">${NUM_NAMES[i]}</span><span class="gb-track"><span class="gb-fill" style="background: var(--f${i})"></span></span><span class="gb-val num"></span>`;
            list.appendChild(row);
            barRows.push({ row, fill: row.querySelector('.gb-fill'), val: row.querySelector('.gb-val') });
        }
    }
    function renderBars() {
        let mx = D(1);
        for (let i = 0; i < s.open; i++) if (s.nums[i].v.gt(mx)) mx = s.nums[i].v;
        for (let i = 0; i < NUM_COUNT; i++) {
            const r = barRows[i];
            const on = i < s.open;
            if (r.row.hidden === on) r.row.hidden = !on;
            if (!on) continue;
            const w = `${Math.max(0.6, s.nums[i].v.div(mx).toNumber() * 100).toFixed(2)}%`;
            if (r.fill.style.width !== w) r.fill.style.width = w;
            setNum(r.val, fmt(s.nums[i].v));
        }
    }

    // ---- 留守の間のまとめ ----
    function snapshot() {
        return { n: s.n, rate: totalRate(), amt: s.layers.map((L) => L && L.amt), count: s.layers.map((L) => L && L.count), floors: s.floors };
    }
    // 閉じていた間は進めず、時の粒を渡す
    function showRest(sec, got, before) {
        const capped = sec > AM.REST_MAX_SEC;
        $('away-time').textContent = `閉じていた ${fmtTime(sec)} の間、ゲームは止まっていました。代わりに時の粒を ${restText(got)} 個手に入れました${capped ? '。1 回にたまるのは 24 時間分までです' : ''}。時の粒のタブで、加速やショップに使えます。`;
        $('away-rows').innerHTML = `<div><dt>時の粒</dt><dd class="num">${esc(`${restText(before)} から ${restText(s.rest.amt)}`)}</dd></div>`;
        openDialog($('dlg-away'));
    }
    function showAway(sec, before) {
        const rows = [];
        rows.push(['エネルギー', `${fmt(before.n)} から ${fmt(s.n)}`]);
        rows.push(['毎秒', `${fmt(before.rate, 1)} から ${fmt(totalRate(), 1)}`]);
        for (let k = 1; k <= s.seen; k++) {
            const dc = s.layers[k].count - before.count[k];
            if (dc > 0) rows.push([LUI[k].done, `${dc} 回`]);
            if (!s.layers[k].amt.eq(before.amt[k])) rows.push([`持っている${LAYERS[k].cur}`, `${fmt(before.amt[k])} から ${fmt(s.layers[k].amt)}`]);
        }
        if (s.floors > before.floors) rows.push(['建てた階', `${before.floors} から ${s.floors}`]);
        const got = (s.newAch || []).map((id) => AM.ACHIEVEMENTS.find((a) => a.id === id).name);
        s.newAch = [];
        if (got.length) rows.push(['実績', got.map((g) => `「${g}」`).join('')]);
        $('away-time').textContent = `離れていた ${fmtTime(sec)} の分だけ進みました。`;
        $('away-rows').innerHTML = rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd class="num">${esc(b)}</dd></div>`).join('');
        openDialog($('dlg-away'));
    }
    $('away-close').addEventListener('click', () => closeDialog($('dlg-away')));
    // 離れていた分を進める。1 分以上ならまとめを出す
    function catchUpAway(sec, maxSec) {
        const before = snapshot();
        const done = AM.catchUp(s, sec, maxSec);
        if (sec >= 60) showAway(done, before);
        return done;
    }
    // 新しい実績を知らせる
    function announce() {
        const a = s.newAch || [];
        if (!a.length) return;
        s.newAch = [];
        Sound.ach();
        // 数の桁の実績（n6・n25 など）は、数そのものを光らせる
        if (a.some((id) => /^n\d/.test(id))) bigMoment();
        notify(a.length > 2 ? `実績を ${a.length} 個手に入れました。実績のタブで見られます` : a.map((id) => `実績「${AM.ACHIEVEMENTS.find((x) => x.id === id).name}」を手に入れました`).join('。'), 4000);
        saveGame();
    }

    // ---- 時間を進める ----
    let lastTick = Date.now();
    let lastSeenSaved = 0, lastAutoSig = '';
    const autoSig = () => `${AM.lv(s, 'c_auto')}${AM.lv(s, 'c_autoP')}/${s.floors}`;
    let layerSeen = '';
    const layerSig = () => `${s.layers[2].count}/${s.layers[3].count}`;
    let sessionStart = Date.now();
    function step() {
        if (inactive) return;
        const now = Date.now();
        let dt = (now - lastTick) / 1000;
        lastTick = now;
        if (!(dt > 0)) return;
        if (dt > 2) catchUpAway(dt, 3600);   // 裏に回っていた分（タブの切り替え・最小化）
        else {
            const wasFast = s.rest.fast;
            AM.run(s, dt);
            if (wasFast && !s.rest.fast) notify('時の粒がなくなったので、加速を止めました');
        }
        recordRecent();
        announce();
        if (s.seen > lastSeenSaved) {
            lastSeenSaved = s.seen;
            if (s.layers[s.seen].count === 0) showLayerIntro(s.seen);
        }
        if (autoSig() !== lastAutoSig) syncSwitches();
        // 分割・塔に進んだら、長く残すバックアップに入れる
        if (layerSig() !== layerSeen) {
            if (layerSeen) {
                const k = s.layers[3].count !== Number(layerSeen.split('/')[1]) ? 3 : 2;
                SaveStore.addSnap('layer', serialize(), `${LAYERS[k].cur}に換えたとき`);
            }
            layerSeen = layerSig();
        }
        if (now - sessionStart > 120e3) remindExport();
    }
    function frame() {
        step();
        render();
        requestAnimationFrame(frame);
    }

    // ---- 起動 ----
    async function start() {
        applyIcons();
        buildNums();
        buildCalc();
        buildSplit();
        buildTower();
        buildRest();
        buildBar();
        buildAch();
        buildBars();
        SaveStore.claimTab();
        SaveStore.onOtherTab(goInactive);
        const raw = await loadGame();
        applyAppearance();
        applySound();
        SaveStore.persist().then((v) => { persisted = v; renderSaveInfo(); });
        // 版が上がって初めて開いたとき
        if (raw && s.appVersion && s.appVersion !== APP_VERSION) {
            SaveStore.keepPreUpdate(JSON.stringify(raw));
            showUpdateNotice();
        }
        // 閉じていた間は進めず、時の粒を渡す（最大 24 時間分）。前の作りのセーブからは渡さない
        if (s.lastSeen > 0 && !s.migrated) {
            const away = (Date.now() - s.lastSeen) / 1000;
            if (away > 5) {
                const before = s.rest.amt;
                const got = AM.addRest(s, away);
                if (got >= 1) showRest(away, got, before);
            }
        }
        delete s.migrated;
        seedRecent();
        AM.checkAch(s);
        announce();
        lastSeenSaved = s.seen;
        layerSeen = layerSig();
        lastTick = Date.now();
        renderSaveInfo();
        $('version').textContent = `v${APP_VERSION}`;
        if (window.VersionHistory) VersionHistory.attach($('version'), 'version.json');
        syncSwitches();
        switchTab('bal');
        saveGame();
        requestAnimationFrame(frame);
        setInterval(step, 1000);           // 裏に回っても進める
        setInterval(() => saveGame(), 10000);
        window.addEventListener('beforeunload', () => saveGame());
        window.addEventListener('pagehide', () => saveGame());
        document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); else step(); });
        registerSW();
        window.__am = { get s() { return s; }, set s(v) { s = v; }, AM, fmt, render, saveGame, step, APP_VERSION, switchTab, doPrestige, remindExport, get sessionStart() { return sessionStart; }, set sessionStart(v) { sessionStart = v; } };
    }
    async function showUpdateNotice() {
        try {
            const res = await fetch('version.json', { cache: 'no-cache' });
            const data = await res.json();
            const h = data.history && data.history[0];
            if (h) setTimeout(() => notify(`v${h.version} に更新しました。${h.changes.join('。')}`, 8000), 600);
        } catch (e) { }
    }
    function registerSW() {
        if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
        if (/[?&]nosw\b/.test(location.search)) return;
        navigator.serviceWorker.register('sw.js').catch(() => { });
    }

    start();
})();
