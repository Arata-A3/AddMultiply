// AddMultiply の画面
(function () {
    'use strict';
    const APP_VERSION = '2.1';
    const { D, LAYERS, UPGRADES, NUM_NAMES, NUM_COUNT } = AM;
    const $ = (id) => document.getElementById(id);
    const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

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
        reset: '<path d="M4 4v6h6"/><path d="M4.5 14a8 8 0 1 0 1.9-8.2L4 10"/>',
        lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
        check: '<path d="M5 12l5 5 9-10"/>',
        max: '<path d="M6 17l6-6 6 6M6 11l6-6 6 6"/>',
        shard: '<path d="M9 3l8 5-2 13-9-6z"/><path d="M9 3l1 8 7-3M10 11l-4 4M10 11l5 10" opacity=".55"/>',
        crystal: '<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M10 3l-2 6 4 12 4-12-2-6" opacity=".55"/>',
        star: '<path d="M12 3l2.7 5.6 6.1.8-4.4 4.3 1 6.1L12 16.9l-5.4 2.9 1-6.1-4.4-4.3 6.1-.8z"/>',
        galaxy: '<circle cx="12" cy="12" r="1.6"/><path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5M12 18.5A6.5 6.5 0 0 1 5.5 12M18.5 12a9 9 0 0 1-9 9M5.5 12a9 9 0 0 1 9-9M9 12a3 3 0 0 1 3-3M15 12a3 3 0 0 1-3 3"/>',
        right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
        chart: '<path d="M4 4v16h16"/><path d="M7.5 15l4-4.5 3 3L20 7"/>',
        balance: '<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
        calc: '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8.5h3.5M9.75 6.75v3.5M13.5 8.5H17M8.5 14.5l2.5 2.5M11 14.5l-2.5 2.5M13.5 15.75H17"/>',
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
        dlg.addEventListener('click', (e) => { if (e.target === dlg && dlg.id !== 'dlg-goal') closeDialog(dlg); });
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
    function serialize() {
        s.lastSeen = Date.now();
        s.appVersion = APP_VERSION;
        return JSON.stringify(s, (k, v) => (k === 'newAch' || k === 'migrated' ? undefined : v));
    }
    function saveGame(showNotify = false) {
        if (resetting || !s) return;
        const ok = SaveStore.write(serialize());
        if (showNotify) notify(ok ? '保存しました' : '保存できませんでした');
    }
    async function loadGame() {
        const r = await SaveStore.read();
        s = AM.fromSave(r.data);
        if (r.data && r.source !== 'main') {
            setTimeout(() => notify('予備のセーブから戻しました', 4000), 300);
            SaveStore.write(serialize());
        } else if (!r.data && r.corrupted) {
            setTimeout(() => notify('セーブが読めなかったので、はじめから始めます', 4000), 300);
        }
        return r.data;
    }


    // ---- 画面を組み立てる ----
    // 均衡: 掛ける数の行
    const numRows = [];
    function buildNums() {
        const list = $('num-list');
        list.innerHTML = '';
        for (let i = 0; i < NUM_COUNT; i++) {
            if (i > 0) {
                const x = document.createElement('div');
                x.className = 'times-sep';
                x.dataset.i = i;
                x.innerHTML = icon('times');
                list.appendChild(x);
            }
            const row = document.createElement('div');
            row.className = 'factor';
            row.style.setProperty('--fc', `var(--f${i})`);
            row.innerHTML = `
              <div class="f-badge">${NUM_NAMES[i]}</div>
              <div class="f-main">
                <div class="f-val num"></div>
                <div class="f-grow"><span class="f-mul num"></span></div>
              </div>
              <div class="f-lv"><small>育てた</small><span class="num"></span></div>
              <div class="f-buy">
                <button type="button" class="btn buy1"><span class="b-top">育てる</span><span class="b-cost num"></span></button>
                <button type="button" class="btn buymax" aria-label="買えるだけ育てる">${icon('max')}</button>
              </div>
              <div class="f-lock">${icon('lock')}<span></span><button type="button" class="btn btn-small f-open"></button></div>`;
            const b1 = row.querySelector('.buy1'), bm = row.querySelector('.buymax');
            holdable(b1, (combo) => {
                const before = totalRate();
                if (!AM.grow(s, i)) return;
                Sound.buy(i, combo);
                flash(row, 'bump');
                if (!b1._fb) b1._fb = before;
                if (canFloat(b1)) { floatText(b1, `毎秒 ×${ratioText(totalRate().div(b1._fb))}`); b1._fb = null; }
                render(true);
            });
            bm.addEventListener('click', () => {
                const before = totalRate();
                const n = AM.growMax(s, i);
                if (!n) return;
                Sound.buyMax(i);
                flash(row, 'bump');
                if (canFloat(bm)) floatText(bm, `毎秒 ×${ratioText(totalRate().div(before))}`);
                render(true);
            });
            const ob = row.querySelector('.f-open');
            ob.addEventListener('click', () => {
                if (!AM.openNext(s)) return;
                Sound.up(0);
                flash(row, 'bump');
                render(true);
            });
            list.appendChild(row);
            numRows.push({
                row, sep: list.querySelector(`.times-sep[data-i="${i}"]`),
                val: row.querySelector('.f-val'), mul: row.querySelector('.f-mul'),
                lv: row.querySelector('.f-lv .num'), cost: row.querySelector('.b-cost'),
                b1, bm, lock: row.querySelector('.f-lock span'), ob,
            });
        }
        const total = document.createElement('div');
        total.className = 'factor-total';
        total.innerHTML = '<span class="eq">=</span><span>掛けた数</span><span class="num" id="total-prod"></span>';
        list.appendChild(total);
    }

    // 演算
    const RESET_TEXT = '演算に進むと、数と掛ける数が最初に戻ります。点・カード・式・強化はそのまま残ります。';
    const CALC_INTRO = '点で数のカードを買い、カードと「+」「×」を並べて式を作ります。式は左から順に計算し、その答えが毎秒の生産に掛かります。';
    let calcUi = null;
    function buildCalc() {
        const pane = $('pane-calc');
        pane.innerHTML = `
          <div class="card layer-head" style="--lc: var(--l1)">
            <div class="lh-top">
              <div class="lh-cur"><span class="lh-ic">${icon('calc')}</span><div><div class="label">点</div><div class="value num" id="pt-amt"></div></div></div>
              <button type="button" class="btn btn-prestige" id="calc-go"><span class="p-name">演算に進む</span><span class="p-gain num"></span></button>
            </div>
            <p class="hint">${esc(RESET_TEXT)}</p>
            <dl class="lh-stats">
              <div><dt>進んだ回数</dt><dd class="num" id="calc-count"></dd></div>
              <div><dt>これまでの点</dt><dd class="num" id="calc-total"></dd></div>
            </dl>
            <div class="lh-autos" id="calc-autos"></div>
          </div>
          <div class="card expr-card">
            <div class="ex-head"><h2>式</h2><button type="button" class="btn btn-small" id="expr-clear">${icon('reset')}全部外す</button></div>
            <p class="hint">手元のカードを押すと式の右に置き、式のカードを押すと外します。カードの間の記号を押すと「+」と「×」が入れ替わります。式は左から順に計算します。</p>
            <div class="expr" id="expr"></div>
            <div class="ex-result"><span>答え</span><b class="num" id="expr-val"></b><span class="ex-note">毎秒の生産に掛かります</span></div>
          </div>
          <div class="card">
            <h2>手元のカード</h2>
            <div class="hand" id="hand"></div>
          </div>
          <div class="shop-head"><h2>点で買う</h2></div>
          <div class="cshop" id="cshop"></div>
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
            if (!AM.placeCard(s, Number(b.dataset.v))) { if (s.expr.cards.length >= s.slots) notify('式の枠がいっぱいです。式のカードを外すか、枠を増やしてください'); return; }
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
        // 強化
        const shop = $('calc-shop');
        const ups = UPGRADES.filter((u) => u.layer === 1).map((u) => {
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
        const autos = $('calc-autos');
        const autoEls = [makeSwitch(autos, 'buy', '自動で育てる', 'c_auto'), makeSwitch(autos, 'l1', '自動で演算に進む', 'c_autoP')];
        calcUi = { cardBtns, slotB, slotOwn: slotB.querySelector('.cb-own'), slotCost: slotB.querySelector('.cb-cost'), ups, autoEls };
    }
    // 式を変えたとき、答えが何倍になったかを浮かべる
    function exprFloat(from, before) {
        const after = AM.exprValue(s);
        if (after === before || !canFloat(from)) return;
        floatText(from, `答え ${fmtSmall(before)} から ${fmtSmall(after)}`);
    }
    const fmtSmall = (x) => (x < 1e6 ? String(Math.round(x)) : fmt(x));
    function makeSwitch(parent, key, label, upId) {
        const w = document.createElement('label');
        w.className = 'switch';
        w.innerHTML = `<input type="checkbox"><span>${esc(label)}</span>`;
        const input = w.querySelector('input');
        input.addEventListener('change', () => { s.auto[key] = input.checked; syncSwitches(); saveGame(); });
        parent.appendChild(w);
        return { w, input, key, upId };
    }
    function syncSwitches() {
        calcUi.autoEls.forEach((a) => {
            a.input.checked = !!s.auto[a.key];
            a.w.hidden = !AM.lv(s, a.upId);
        });
        $('auto-buy').checked = !!s.auto.buy;
        $('auto-buy-wrap').hidden = !AM.lv(s, 'c_auto');
        lastAutoSig = autoSig();
    }
    $('auto-buy').addEventListener('change', (e) => { s.auto.buy = e.target.checked; syncSwitches(); saveGame(); });

    // 上の「演算に進む」
    let bar = null;
    function buildBar() {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'pb';
        b.style.setProperty('--lc', 'var(--l1)');
        b.innerHTML = `<span class="pb-ic">${icon('calc')}</span><span class="pb-text"><span class="pb-name">演算に進む</span><span class="pb-gain num"></span><span class="pb-next num"></span></span>`;
        b.addEventListener('click', () => doPrestige(1));
        $('prestige-bar').appendChild(b);
        bar = { b, gain: b.querySelector('.pb-gain'), next: b.querySelector('.pb-next') };
    }

    async function doPrestige(k) {
        if (!AM.canPrestige(s, k)) return;
        const L = LAYERS[k];
        if (s.layers[k].count === 0) {
            const ok = await ask('演算に進む', `数と掛ける数が最初に戻ります。代わりに点を ${fmt(AM.pendingGain(s, k))} 手に入れます。`, '進む');
            if (!ok) return;
        }
        const first = s.layers[k].count === 0;
        const gain = AM.pendingGain(s, k);
        if (AM.prestige(s, k)) {
            resetNumWidths();
            const from = bar && !bar.b.hidden ? bar.b : null;
            burst(k, from);
            Sound.prestige(k);
            if (from) { from._ft = 0; floatText(from, `+${fmt(gain)} ${L.cur}`); }
            if (first) { switchTab('calc'); notify('点を手に入れました。点でカードを買い、式に置いてみよう', 4500); }
            syncSwitches();
            render(true);
            saveGame();
        }
    }

    // ---- タブ ----
    let currentTab = 'bal';
    function switchTab(name) {
        currentTab = name;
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
            if (AM.canPrestige(s, 1)) return { text: '上の「演算に進む」を押してみよう。数と掛ける数が最初に戻る代わりに、点が手に入ります', prog: 1 };
            if (s.grown === 0 && s.n.gte(AM.growCost(s))) return { text: '「育てる」を押して、掛ける数を大きくしよう。掛けた数だけ、数が毎秒増えます', prog: 1, tab: 'bal' };
            const oc = AM.openCost(s);
            if (oc && s.n.gte(oc)) return { text: `掛ける数 ${NUM_NAMES[s.open]} を使えるようにしよう。掛ける数が 1 つ増えます`, prog: 1, tab: 'bal' };
            if (uneven() && !AM.lv(s, 'c_auto')) return { text: '育てる値段はどの数も同じです。いちばん小さい数を育てると、掛けた数が大きく伸びます', prog: Math.max(0, ln) / L.req, tab: 'bal' };
            if (oc && s.open < 4) return { text: `数が ${fmt(oc)} になったら、掛ける数 ${NUM_NAMES[s.open]} を使えます${eta(oc.log10())}`, prog: Math.max(0, ln) / oc.log10() };
            return { text: `数が ${fmtLog(L.req)} になると、演算に進めます${eta(L.req)}`, prog: Math.max(0, ln) / L.req };
        }
        // 演算に進んだあと
        const handAny = AM.CARD_VALUES.some((v) => AM.handCount(s, v) > 0);
        if (handAny && s.expr.cards.length < s.slots) return { text: '手元にカードがあります。演算のタブで式に置こう', prog: 1, tab: 'calc' };
        if (s.layers[1].count < 3 && !(AM.activeExpr(s).ops.includes('+')) && s.expr.cards.includes(1)) return { text: '1 は掛けても増えません。1 の右の記号を押して「+」にしてみよう', prog: 1, tab: 'calc' };
        const cheap = AM.CARD_VALUES.map((v) => AM.cardCost(s, v)).reduce((a, b) => (a.lt(b) ? a : b));
        if (s.layers[1].amt.gte(cheap) && s.layers[1].count < 5) return { text: '点でカードや強化を買えます。演算のタブを開こう', prog: 1, tab: 'calc' };
        if (AM.canPrestige(s, 1)) {
            const g = AM.pendingGain(s, 1);
            return { text: `今進むと点が ${fmt(g)} 手に入ります。数 ${fmtLog(AM.nextGainLog(s, 1))} で 1 増えます`, prog: 1 };
        }
        return { text: `数が ${fmtLog(L.req)} になると、もう一度演算に進めます${eta(L.req)}`, prog: Math.max(0, ln) / L.req };
    }
    let guideTab = null;
    function renderGuide() {
        const g = guideInfo();
        const el = $('guide');
        if (el.hidden !== !g) el.hidden = !g;
        if (!g) return;
        setText($('guide-text'), g.text);
        $('guide-fill').style.width = `${(Math.min(1, Math.max(0, g.prog)) * 100).toFixed(1)}%`;
        guideTab = g.tab && g.tab !== currentTab ? g.tab : null;
        el.classList.toggle('link', !!guideTab);
    }
    $('guide').addEventListener('click', () => { if (guideTab) switchTab(guideTab); });

    // ---- 段が開いたときの説明 ----
    function showLayerIntro() {
        $('layer-title').textContent = '演算に進めるようになりました';
        $('layer-lose').textContent = '数と掛ける数が最初に戻る';
        $('layer-ic').innerHTML = icon('calc');
        $('layer-get').textContent = '点が手に入る';
        $('layer-flow').style.setProperty('--lc', 'var(--l1)');
        $('layer-body').textContent = `${CALC_INTRO}上の「演算に進む」ボタンから行えます。`;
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
            const hide = t.dataset.tab === 'calc' ? s.seen < 1 : t.dataset.tab === 'ach' ? AM.achCount(s) === 0 : false;
            if (t.hidden !== hide) t.hidden = hide;
        });

        const show = s.seen >= 1;
        if (bar.b.hidden === show) bar.b.hidden = !show;
        if (show) {
            const g = AM.pendingGain(s, 1);
            const can = g.gte(1);
            bar.b.classList.toggle('ready', can);
            setDis(bar.b, !can);
            setText(bar.gain, can ? `点 +${fmt(g)}` : `数が ${fmtLog(LAYERS[1].req)} になると`);
            setText(bar.next, can ? `数 ${fmtLog(AM.nextGainLog(s, 1))} で 1 増える` : '');
        }
        $('prestige-bar').hidden = !show;

        if (currentTab === 'bal') renderNums();
        if (currentTab === 'calc') renderCalc();
        if (currentTab === 'settings') renderSettings();
        if (currentTab === 'ach') renderAch();
        if (currentTab === 'graph') renderGraph(force);
        renderSpark();
    }

    function renderFormula() {
        const vals = [];
        for (let i = 0; i < s.open; i++) vals.push(`<span class="fx-f" style="color: var(--f${i})"><small>${NUM_NAMES[i]}</small><b>${fxNum('f' + i, fmt(s.nums[i].v))}</b></span>`);
        let html = vals.join('<i>×</i>');
        const ev = AM.exprValue(s), la = AM.achLog(s);
        if (s.seen >= 1) html += `<i>×</i>${fxNum('ex', fmtSmall(ev))}<small>式の答え</small>`;
        if (la > 0) html += `<i>×</i>${fxNum('la', fmt(D(10).pow(la), 2))}<small>実績</small>`;
        html += `<span class="fx-total"><i>=</i> 毎秒 <b>${fxNum('tot', fmt(totalRate(), 1))}</b></span>`;
        const f = $('formula');
        if (f.dataset.h !== html) { f.dataset.h = html; f.innerHTML = html; }
    }

    function ratioPlain(r) {
        const v = r.toNumber();
        return v < 1.1 ? v.toFixed(3) : v < 10 ? v.toFixed(2) : v.toFixed(1);
    }
    function renderNums() {
        const cost = AM.growCost(s);
        const can = s.n.gte(cost);
        const oc = AM.openCost(s);
        for (let i = 0; i < NUM_COUNT; i++) {
            const r = numRows[i];
            const avail = i < s.open;
            const next = i === s.open;
            r.row.classList.toggle('locked', !avail);
            if (r.sep) r.sep.classList.toggle('locked', !avail);
            // 使えない数は、次の 1 つだけ出す
            const hide = !avail && !next;
            if (r.row.hidden !== hide) { r.row.hidden = hide; if (r.sep) r.sep.hidden = hide; }
            if (!avail) {
                if (!next) continue;
                if (oc) {
                    setText(r.lock, `数 ${fmt(oc)} で使えるようになります`);
                    r.ob.hidden = false;
                    setText(r.ob, '使う');
                    setDis(r.ob, s.n.lt(oc));
                } else {
                    setText(r.lock, '点の強化「掛ける数を増やす」で使えるようになります');
                    r.ob.hidden = true;
                }
                continue;
            }
            const x = s.nums[i];
            setText(r.val, fmt(x.v));
            setNum(r.mul, `育てると +${fmt(AM.step(s))}、掛けた数が ×${ratioPlain(AM.growRatio(s, i))}`);
            setNum(r.lv, `${x.b} 回`);
            setNum(r.cost, fmt(cost));
            setDis(r.b1, !can);
            setDis(r.bm, !can);
        }
        setNum($('total-prod'), fmt(D(10).pow(AM.logNumProduct(s)).round()));
        setText($('grow-cost'), fmt(cost));
    }

    function renderCalc() {
        const st = s.layers[1];
        setNum($('pt-amt'), fmt(st.amt));
        const g = AM.pendingGain(s, 1);
        setNum($('calc-go').querySelector('.p-gain'), g.gte(1) ? `点 +${fmt(g)}` : `数が ${fmtLog(LAYERS[1].req)} になると`);
        setDis($('calc-go'), g.lt(1));
        setNum($('calc-count'), `${st.count} 回`);
        setNum($('calc-total'), fmt(st.total));
        // 式
        const e = s.expr;
        let html = '';
        for (let i = 0; i < s.slots; i++) {
            if (i > 0) html += i < e.cards.length ? `<button type="button" class="op${e.ops[i - 1] === '+' ? ' plus' : ''}" data-op="${i - 1}" aria-label="記号を入れ替える">${e.ops[i - 1]}</button>` : '<span class="op-empty"></span>';
            html += i < e.cards.length ? `<button type="button" class="ctile" data-rm="${i}" aria-label="${e.cards[i]} を外す">${e.cards[i]}</button>` : '<span class="ctile empty"></span>';
        }
        const ex = $('expr');
        if (ex.dataset.h !== html) { ex.dataset.h = html; ex.innerHTML = html; }
        setNum($('expr-val'), fmtSmall(AM.exprValue(s)));
        setDis($('expr-clear'), !e.cards.length);
        // 手元
        let hh = '';
        for (const v of AM.CARD_VALUES) {
            const n = AM.handCount(s, v);
            if (n > 0) hh += `<button type="button" class="hcard" data-v="${v}"><span class="ctile">${v}</span>${n > 1 ? `<span class="hc-n num">${n} 枚</span>` : ''}</button>`;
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
            setText(c.cost, `${fmt(cost)} 点`);
            const dis = st.amt.lt(cost);
            c.b.classList.toggle('cant', dis);
            setDis(c.b, dis);
        });
        const maxed = s.slots >= AM.SLOT_MAX;
        setText(calcUi.slotOwn, `式の枠 ${s.slots} 個`);
        setText(calcUi.slotCost, maxed ? 'これ以上増やせません' : `枠を増やす ${fmt(AM.slotCost(s.slots))} 点`);
        const sd = maxed || st.amt.lt(AM.slotCost(s.slots));
        calcUi.slotB.classList.toggle('cant', sd);
        setDis(calcUi.slotB, sd);
        // 強化
        calcUi.ups.forEach((c) => {
            const lv = AM.lv(s, c.u.id);
            const mx = AM.upMaxed(s, c.u.id);
            setText(c.name, c.u.name);
            setText(c.desc, c.u.desc(lv));
            setText(c.lv, c.u.max === 1 ? (lv ? '済み' : '') : (mx ? `Lv ${lv} 最大` : `Lv ${lv}`));
            setText(c.cost, mx ? '' : `${fmt(AM.upCost(s, c.u.id))} 点`);
            c.b.classList.toggle('maxed', mx);
            const dis = mx || !AM.canBuyUp(s, c.u.id);
            c.b.classList.toggle('cant', dis);
            setDis(c.b, dis);
        });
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
            ['これまでで最大の数', fmt(D(10).pow(s.bestLog))],
            ...(s.seen >= 1 ? [['演算に進んだ回数', `${s.layers[1].count} 回`], ['式の答え', fmtSmall(AM.exprValue(s))]] : []),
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
    $('export-file').addEventListener('click', () => {
        const blob = new Blob([SaveStore.toCode(serialize())], { type: 'text/plain' });
        const a = document.createElement('a');
        const d = new Date();
        a.href = URL.createObjectURL(blob);
        a.download = `AddMultiply-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.txt`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        notify('書き出しました');
    });
    $('copy-code').addEventListener('click', async () => {
        const code = SaveStore.toCode(serialize());
        try { await navigator.clipboard.writeText(code); notify('セーブコードをコピーしました'); }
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
        const ok = await ask('読み込む', '今の進み具合を、読み込んだものに置き換えます。', '置き換える');
        if (!ok) return;
        const before = serialize();
        try {
            s = AM.fromSave(p);
            resetNumWidths();
            s.lastSeen = Date.now();
            saveGame();
            syncSwitches();
            applyAppearance();
            applySound();
            render(true);
            notify('読み込みました');
        } catch (err) {
            s = AM.fromSave(JSON.parse(before));
            notify('読み込めませんでした');
        }
    });
    $('hard-reset').addEventListener('click', async () => {
        const ok = await ask('すべて消してやり直す', 'これまでの進み具合と予備のセーブをすべて消します。元に戻せません。', '消す');
        if (!ok) return;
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
        let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="数の伸びのグラフ">`;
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
        const leg = [`<span class="lg"><i class="lg-line"></i>数</span>`];
        if (s.seen >= 1) leg.push('<span class="lg"><i class="lg-mark" style="border-color: var(--l1)"></i>演算に進んだ</span>');
        const lh = leg.join('');
        const lgEl = $('g-legend');
        if (lgEl.dataset.h !== lh) { lgEl.dataset.h = lh; lgEl.innerHTML = lh; }
        setText($('g-note'), logY ? '桁がとても大きいので、縦は桁の数を 10 倍ずつの目盛りで表しています。' : '縦の目盛りは、数の桁です。');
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
        return { n: s.n, rate: totalRate(), amt: s.layers[1].amt, count: s.layers[1].count };
    }
    function showAway(sec, before) {
        const rows = [];
        rows.push(['数', `${fmt(before.n)} から ${fmt(s.n)}`]);
        rows.push(['毎秒', `${fmt(before.rate, 1)} から ${fmt(totalRate(), 1)}`]);
        const dc = s.layers[1].count - before.count;
        if (dc > 0) rows.push(['演算に進んだ', `${dc} 回`]);
        if (s.seen >= 1 && !s.layers[1].amt.eq(before.amt)) rows.push(['持っている点', `${fmt(before.amt)} から ${fmt(s.layers[1].amt)}`]);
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
    const autoSig = () => ['c_auto', 'c_autoP'].map((id) => AM.lv(s, id)).join('');
    function step() {
        const now = Date.now();
        let dt = (now - lastTick) / 1000;
        lastTick = now;
        if (!(dt > 0)) return;
        if (dt > 2) catchUpAway(dt, 3600);   // 裏に回っていた分（タブの切り替え・最小化）
        else AM.tick(s, dt);
        recordRecent();
        announce();
        if (s.seen > lastSeenSaved) {
            lastSeenSaved = s.seen;
            if (s.layers[s.seen].count === 0) showLayerIntro();
        }
        if (autoSig() !== lastAutoSig) syncSwitches();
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
        buildBar();
        buildAch();
        buildBars();
        const raw = await loadGame();
        applyAppearance();
        applySound();
        SaveStore.persist();
        // 版が上がって初めて開いたとき
        if (raw && s.appVersion && s.appVersion !== APP_VERSION) {
            SaveStore.keepPreUpdate(JSON.stringify(raw));
            showUpdateNotice();
        }
        // 離れていた分を進める（最大 24 時間）。前の作りのセーブからは進めない
        if (s.lastSeen > 0 && !s.migrated) {
            const away = (Date.now() - s.lastSeen) / 1000;
            if (away > 5) catchUpAway(away);
        }
        delete s.migrated;
        seedRecent();
        AM.checkAch(s);
        announce();
        lastSeenSaved = s.seen;
        lastTick = Date.now();
        $('version').textContent = `v${APP_VERSION}`;
        if (window.VersionHistory) VersionHistory.attach($('version'), 'version.json');
        syncSwitches();
        switchTab('bal');
        saveGame();
        requestAnimationFrame(frame);
        setInterval(step, 1000);           // 裏に回っても進める
        setInterval(() => saveGame(), 10000);
        window.addEventListener('beforeunload', () => saveGame());
        document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); else step(); });
        registerSW();
        window.__am = { get s() { return s; }, set s(v) { s = v; }, AM, fmt, render, saveGame, step, APP_VERSION, switchTab, doPrestige };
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
