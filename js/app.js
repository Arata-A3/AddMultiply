// AddMultiply の画面
(function () {
    'use strict';
    const APP_VERSION = '1.7';
    const { D, LAYERS, UPGRADES, FACTOR_NAMES, FACTOR_COUNT } = AM;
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
        medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10.2L6 3h4l2 5 2-5h4l-2.5 7.2"/><path d="M12 12.5v5"/>',
    };
    function icon(name) {
        return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ''}</svg>`;
    }
    function applyIcons(rootEl = document) {
        rootEl.querySelectorAll('[data-icon]').forEach((el) => { if (!el.firstChild) el.innerHTML = icon(el.dataset.icon); });
    }
    const LAYER_ICON = [null, 'shard', 'crystal', 'star', 'galaxy'];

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
        return JSON.stringify(s, (k, v) => (k === 'newAch' || k === 'newChal' ? undefined : v));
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
    const factorRows = [];
    function buildFactors() {
        const list = $('factor-list');
        list.innerHTML = '';
        for (let i = 0; i < FACTOR_COUNT; i++) {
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
              <div class="f-badge">${FACTOR_NAMES[i]}</div>
              <div class="f-main">
                <div class="f-val num"></div>
                <div class="f-grow"><span class="f-add num"></span><span class="f-mul num"></span></div>
              </div>
              <div class="f-lv"><small>Lv</small><span class="num"></span></div>
              <div class="f-buy">
                <button type="button" class="btn buy1"><span class="b-top">育てる</span><span class="b-cost num"></span></button>
                <button type="button" class="btn buymax" aria-label="買えるだけ">${icon('max')}</button>
              </div>
              <div class="f-lock">${icon('lock')}<span></span></div>`;
            const b1 = row.querySelector('.buy1'), bm = row.querySelector('.buymax');
            holdable(b1, (combo) => {
                const before = AM.addRate(s, i);
                if (!AM.buyFactor(s, i)) return;
                Sound.buy(i, combo);
                flash(row, 'bump');
                if (canFloat(b1)) floatText(b1, `+${fmt(AM.addRate(s, i).sub(before).mul(AM.speed(s)), 1)}/秒`);
                render(true);
            });
            bm.addEventListener('click', () => {
                const n = AM.buyFactorMax(s, i);
                if (!n) return;
                Sound.buyMax(i);
                flash(row, 'bump');
                if (canFloat(bm)) floatText(bm, `Lv +${n}`);
                render(true);
            });
            list.appendChild(row);
            factorRows.push({
                row, sep: list.querySelector(`.times-sep[data-i="${i}"]`),
                val: row.querySelector('.f-val'), add: row.querySelector('.f-add'), mul: row.querySelector('.f-mul'),
                lv: row.querySelector('.f-lv .num'), cost: row.querySelector('.b-cost'), top: row.querySelector('.b-top'),
                b1: row.querySelector('.buy1'), bm: row.querySelector('.buymax'), lock: row.querySelector('.f-lock span'),
            });
        }
        const total = document.createElement('div');
        total.className = 'factor-total';
        total.innerHTML = '<span class="eq">=</span><span>毎秒の生産</span><span class="num" id="total-rate"></span>';
        list.appendChild(total);
    }

    const RESET_TEXT = [
        null,
        '変えると、数と因子が最初に戻ります。',
        '変えると、数・因子・かけらと、かけらで買った強化が最初に戻ります。',
        '変えると、数・因子・かけら・結晶と、それで買った強化が最初に戻ります。',
        '変えると、数・因子・かけら・結晶・星と、それで買った強化が最初に戻ります。',
    ];
    const LAYER_INTRO = [
        null,
        '大きくした数を、かけらに変えられます。かけらで因子の育ち方を強くすると、次は前より速く数が大きくなります。',
        'かけらを集めた先で、結晶に変えられます。結晶で、因子を掛けた数を何乗するかを大きくできます。',
        '結晶を集めた先で、星に変えられます。星で、何乗するかをさらに大きくし、すべてが進む速さを上げられます。',
        '最後の段です。銀河で、かけら・結晶・星の手に入る数を増やします。数を 1e1000000 まで届かせましょう。',
    ];
    const AUTO_KEY = [null, 'l1', 'l2', 'l3'];
    const AUTO_UP = [null, 'p_auto', 'h_auto', 'x_auto'];
    const layerUi = [];
    function buildLayers() {
        for (let k = 1; k <= 4; k++) {
            const L = LAYERS[k];
            const pane = $(`pane-l${k}`);
            pane.innerHTML = `
              <div class="card layer-head" style="--lc: var(--l${k})">
                <div class="lh-top">
                  <div class="lh-cur"><span class="lh-ic">${icon(LAYER_ICON[k])}</span><div><div class="label">${esc(L.cur)}</div><div class="value num lh-amt"></div></div></div>
                  <button type="button" class="btn btn-prestige" data-k="${k}"><span class="p-name">${esc(L.name)}に変える</span><span class="p-gain num"></span></button>
                </div>
                <p class="hint">${esc(LAYER_INTRO[k])}</p>
                <p class="hint lh-reset">${esc(RESET_TEXT[k])}</p>
                <dl class="lh-stats">
                  <div><dt>変えた回数</dt><dd class="num lh-count"></dd></div>
                  <div><dt>これまでの合計</dt><dd class="num lh-total"></dd></div>
                  <div class="lh-passive-wrap"><dt class="lh-passive-name"></dt><dd class="num lh-passive"></dd></div>
                </dl>
                <div class="lh-autos"></div>
              </div>
              <div class="shop-head"><h2>${esc(L.cur)}で強くする</h2><button type="button" class="btn btn-small shop-max">${icon('max')}買えるだけ</button></div>
              <div class="shop"></div>`;
            const shop = pane.querySelector('.shop');
            const cards = UPGRADES.filter((u) => u.layer === k).map((u) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'up';
                b.innerHTML = `<span class="up-name"></span><span class="up-desc"></span><span class="up-foot"><span class="up-lv num"></span><span class="up-cost num"></span></span>`;
                holdable(b, (combo) => {
                    const before = totalRate();
                    if (!AM.buyUp(s, u.id)) return;
                    Sound.up(combo);
                    flash(b, 'bump');
                    // 続けて買っている間は、まとめて伸びた分を出す
                    if (!b._fb) b._fb = before;
                    if (canFloat(b)) {
                        const r = b._fb.gt(0) ? totalRate().div(b._fb) : D(1);
                        b._fb = null;
                        const lv = AM.lv(s, u.id);
                        floatText(b, r.gte(1.005) ? `毎秒 ×${ratioText(r)}` : u.max === 1 ? '' : `Lv ${lv}`);
                    }
                    render(true);
                });
                shop.appendChild(b);
                return { u, b, name: b.querySelector('.up-name'), desc: b.querySelector('.up-desc'), lv: b.querySelector('.up-lv'), cost: b.querySelector('.up-cost') };
            });
            pane.querySelector('.shop-max').addEventListener('click', () => {
                let n = 0, bought = true;
                while (bought && n < 5000) {
                    bought = false;
                    const ok = cards.map((c) => c.u).filter((u) => AM.canBuyUp(s, u.id)).sort((a, b) => AM.upCost(s, a.id).cmp(AM.upCost(s, b.id)));
                    if (ok.length) { AM.buyUp(s, ok[0].id); bought = true; n++; }
                }
                if (n) { Sound.up(0); render(true); }
            });
            pane.querySelector('.btn-prestige').addEventListener('click', () => doPrestige(k));
            // 自動の切り替え
            const autos = pane.querySelector('.lh-autos');
            const autoEls = [];
            if (k === 1) autoEls.push(makeSwitch(autos, 'buy', '因子を自動で育てる', 'm_auto'));
            if (k >= 2) autoEls.push(makeSwitch(autos, AUTO_KEY[k - 1], `自動で${LAYERS[k - 1].name}に変える`, AUTO_UP[k - 1]));
            layerUi[k] = {
                pane, cards, autoEls,
                amt: pane.querySelector('.lh-amt'), gain: pane.querySelector('.p-gain'), btn: pane.querySelector('.btn-prestige'),
                count: pane.querySelector('.lh-count'), total: pane.querySelector('.lh-total'),
                passiveWrap: pane.querySelector('.lh-passive-wrap'), passiveName: pane.querySelector('.lh-passive-name'), passive: pane.querySelector('.lh-passive'),
            };
        }
    }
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
        for (let k = 1; k <= 4; k++) (layerUi[k] ? layerUi[k].autoEls : []).forEach((a) => {
            a.input.checked = !!s.auto[a.key];
            a.w.hidden = !AM.lv(s, a.upId);
        });
        $('auto-buy').checked = !!s.auto.buy;
        $('auto-buy-wrap').hidden = !AM.lv(s, 'm_auto');
        lastAutoSig = autoSig();
    }
    $('auto-buy').addEventListener('change', (e) => { s.auto.buy = e.target.checked; syncSwitches(); saveGame(); });

    // 転生のバー
    const barItems = [];
    function buildBar() {
        const bar = $('prestige-bar');
        for (let k = 1; k <= 4; k++) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pb';
            b.style.setProperty('--lc', `var(--l${k})`);
            b.innerHTML = `<span class="pb-ic">${icon(LAYER_ICON[k])}</span><span class="pb-text"><span class="pb-name">${esc(LAYERS[k].name)}に変える</span><span class="pb-gain num"></span><span class="pb-next num"></span></span>`;
            b.addEventListener('click', () => doPrestige(k));
            bar.appendChild(b);
            barItems[k] = { b, gain: b.querySelector('.pb-gain'), next: b.querySelector('.pb-next') };
        }
    }

    async function doPrestige(k) {
        if (!AM.canPrestige(s, k)) return;
        const L = LAYERS[k];
        if (s.chal) {
            const ok = await ask(`${L.name}に変える`, `チャレンジ「${AM.CHALLENGES[s.chal].name}」の途中です。変えると、クリアしないままチャレンジが終わります。`, '変える');
            if (!ok) return;
        } else if (s.layers[k].count === 0) {
            const ok = await ask(`${L.name}に変える`, `${RESET_TEXT[k]}代わりに${L.cur}を ${fmt(AM.pendingGain(s, k))} 個手に入れます。`, '変える');
            if (!ok) return;
        }
        const first = s.layers[k].count === 0;
        const gain = AM.pendingGain(s, k);
        if (AM.prestige(s, k)) {
            resetNumWidths();
            const from = barItems[k] && !barItems[k].b.hidden ? barItems[k].b : null;
            burst(k, from);
            Sound.prestige(k);
            if (from) { from._ft = 0; floatText(from, `+${fmt(gain)} ${L.cur}`); }
            if (first) { switchTab(`l${k}`); notify(`${L.cur}を手に入れました。${L.name}のタブで強化を買えます`, 4000); }
            syncSwitches();
            render(true);
            saveGame();
        }
    }

    // ---- タブ ----
    let currentTab = 'factors';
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
    const totalRate = () => AM.production(s).mul(AM.speed(s));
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
        const rate = AM.production(s).mul(AM.speed(s));
        if (!rate.gt(0)) return '';
        const sec = D(10).pow(targetLog).sub(s.n).div(rate).toNumber();
        if (!(sec >= 1)) return '';
        if (sec > 3 * 86400) return '。今の速さだと、まだかなり先です';
        return `。今の速さなら約 ${fmtTime(sec)}`;
    }
    function guideInfo() {
        const ln = AM.logN(s);
        if (s.chal) {
            const c = AM.CHALLENGES[s.chal], g = AM.chalGoal(s, s.chal);
            return { text: `チャレンジ「${c.name}」の途中です。数 ${fmtLog(g)} でクリア${eta(g)}`, prog: Math.max(0, ln) / g, tab: 'chal' };
        }
        const c = AM.factorCount(s);
        if (s.layers[1].count === 0 && !AM.canPrestige(s, 1)) {
            for (let i = 1; i < c; i++) {
                if (s.factors[i].L > 0) continue;
                const cost = AM.factorCost(s, i);
                if (s.n.gte(cost)) return { text: `因子 ${FACTOR_NAMES[i]} を育てよう。掛ける数が増えて、毎秒の生産が大きく伸びます`, prog: 1, tab: 'factors' };
                return { text: `数が ${fmt(cost)} になったら、因子 ${FACTOR_NAMES[i]} を育てよう${eta(cost.log10())}`, prog: Math.max(0, ln) / cost.log10() };
            }
        }
        for (let k = 1; k <= 4; k++) {
            if (s.layers[k].count > 0) continue;
            const L = LAYERS[k];
            if (AM.canPrestige(s, k)) return { text: `上の「${L.name}に変える」を押してみよう。数と因子が最初に戻る代わりに、${L.name}が手に入ります`, prog: 1 };
            for (let j = 1; j < k; j++) {
                const ups = UPGRADES.filter((u) => u.layer === j);
                if (ups.some((u) => AM.lv(s, u.id) > 0) && !(j === k - 1 && s.layers[j].count < 2)) continue;
                if (ups.some((u) => AM.canBuyUp(s, u.id))) return { text: `${LAYERS[j].name}で強化を買えます。「${LAYERS[j].name}」のタブを開いて買おう`, prog: 1, tab: `l${j}` };
            }
            return { text: `数が ${fmtLog(L.req)} になると、${L.name}に変えられます${eta(L.req)}`, prog: Math.max(0, ln) / L.req };
        }
        if (!s.reached) return { text: `数 1e1000000 を目指そう${eta(AM.GOAL_LOG)}`, prog: Math.max(0, ln) / AM.GOAL_LOG };
        return null;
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
    const LOSE_TEXT = [null, '数・因子', '数・因子・かけら', '数・因子・かけら・結晶', '数・因子・かけら・結晶・星'];
    function showLayerIntro(k) {
        const L = LAYERS[k];
        $('layer-title').textContent = `数を${L.name}に変えられるようになりました`;
        $('layer-lose').textContent = `${LOSE_TEXT[k]}が最初に戻る`;
        $('layer-ic').innerHTML = icon(LAYER_ICON[k]);
        $('layer-get').textContent = `${L.name}が手に入る`;
        $('layer-flow').style.setProperty('--lc', `var(--l${k})`);
        $('layer-body').textContent = `${LAYER_INTRO[k]}上の「${L.name}に変える」ボタンから行えます。`;
        openDialog($('dlg-layer'));
    }
    $('layer-close').addEventListener('click', () => closeDialog($('dlg-layer')));

    // ---- 描画 ----
    const setText = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    // 数の幅: これまでで一番広かった幅を取っておき、桁が変わっても周りが動かないようにする。
    // 転生・読み込み・表し方の切り替えで数が大きく変わるときだけ、取っておいた幅を捨てる。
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
    // 長押ししている間は、そのボタンを押せない形にしない（離したことが分からなくなるため）
    const setDis = (el, v) => { if (hold && hold.btn === el) v = false; if (el.disabled !== v) el.disabled = v; };
    let lastRender = 0;
    function render(force = false) {
        const now = performance.now();
        if (!force && now - lastRender < 90) return;
        lastRender = now;

        setText($('n-val'), fmt(s.n));
        popNumber();
        renderGuide();
        const prod = AM.production(s).mul(AM.speed(s));
        setNum($('n-rate'), fmt(prod, 1));
        renderFormula();

        // タブの表示
        document.querySelectorAll('.tab').forEach((t) => {
            const m = /^l(\d)$/.exec(t.dataset.tab);
            const hide = m ? s.seen < Number(m[1]) : t.dataset.tab === 'chal' ? !AM.chalUnlocked(s) : t.dataset.tab === 'ach' ? AM.achCount(s) === 0 : false;
            if (t.hidden !== hide) t.hidden = hide;
        });

        // 転生のバー
        let anyBar = false;
        for (let k = 1; k <= 4; k++) {
            const it = barItems[k];
            const show = s.seen >= k;
            if (it.b.hidden === show) it.b.hidden = !show;
            if (!show) continue;
            anyBar = true;
            const g = AM.pendingGain(s, k);
            const can = g.gte(1);
            it.b.classList.toggle('ready', can);
            setDis(it.b, !can);
            setText(it.gain, can ? `+${fmt(g)} 個` : `数が ${fmtLog(LAYERS[k].req)} になると`);
            setText(it.next, can ? `数 ${fmtLog(AM.nextGainLog(s, k))} で 1 個増える` : '');
        }
        $('prestige-bar').hidden = !anyBar;

        if (currentTab === 'factors') renderFactors();
        const m = /^l(\d)$/.exec(currentTab);
        if (m) renderLayer(Number(m[1]));
        if (currentTab === 'settings') renderSettings();
        if (currentTab === 'chal') renderChal();
        if (currentTab === 'ach') renderAch();
        if (currentTab === 'graph') renderGraph(force);
        renderSpark();
        document.getElementById('app').classList.toggle('in-chal', !!s.chal);
    }

    function renderFormula() {
        const c = AM.factorCount(s);
        const ex = AM.exponent(s), lm = AM.logPowerMult(s), la = AM.achLog(s), sp = AM.speed(s);
        const vals = [];
        for (let i = 0; i < c; i++) vals.push(`<span class="fx-f" style="color: var(--f${i})"><small>${FACTOR_NAMES[i]}</small><b>${fxNum('f' + i, fmt(s.factors[i].v, 2))}</b></span>`);
        const pw = ex > 1.0001;
        // 括弧と「何乗」は最後の因子とくっつけて、行の頭に来ないようにする
        if (pw) {
            vals[0] = `<span class="fx-nb">(${vals[0]}</span>`;
            vals[c - 1] = `<span class="fx-nb">${vals[c - 1]})<sup>${fxNum('ex', ex < 1000 ? ex.toFixed(2) : fmt(ex))}</sup><small>乗</small></span>`;
        }
        let html = vals.join('<i>×</i>');
        if (lm > 0.0001) html += `<i>×</i>${fxNum('lm', fmt(D(10).pow(lm), 1))}<small>かけらの力</small>`;
        if (la > 0) html += `<i>×</i>${fxNum('la', fmt(D(10).pow(la), 2))}<small>実績</small>`;
        if (sp > 1.0001) html += `<i>×</i><span class="num">${sp.toFixed(2)}</span><small>速さ</small>`;
        html += `<span class="fx-total"><i>=</i> 毎秒 <b>${fxNum('tot', fmt(AM.production(s).mul(sp), 1))}</b></span>`;
        const f = $('formula');
        if (f.dataset.h !== html) { f.dataset.h = html; f.innerHTML = html; }
    }

    function renderFactors() {
        const c = AM.factorCount(s);
        const k = AM.growRate(s);
        for (let i = 0; i < FACTOR_COUNT; i++) {
            const r = factorRows[i];
            const f = s.factors[i];
            const avail = i < c;
            r.row.classList.toggle('locked', !avail);
            if (r.sep) r.sep.classList.toggle('locked', !avail);
            if (!avail) {
                setText(r.lock, i < 6 ? 'かけらの強化「因子を増やす」で使えます' : '結晶の強化「因子をさらに増やす」で使えます');
                continue;
            }
            setText(r.val, fmt(f.v, 2));
            const a = AM.addRate(s, i).mul(AM.speed(s));
            setNum(r.add, f.L > 0 ? `毎秒 +${fmt(a, 1)}` : '育てると毎秒増えていく');
            setNum(r.mul, k > 0 && f.L > 0 ? `毎秒 ×${(1 + k).toFixed(k < 0.1 ? 3 : 2)}` : '');
            setNum(r.top, `育てると +${fmt(AM.addRateMul(s).mul(AM.speed(s)), 1)}/秒`);
            setNum(r.lv, String(f.L));
            const cost = AM.factorCost(s, i);
            setNum(r.cost, fmt(cost));
            const can = s.n.gte(cost);
            setDis(r.b1, !can);
            setDis(r.bm, !can);
        }
        setNum($('total-rate'), fmt(AM.production(s).mul(AM.speed(s)), 1));
        let any = false;
        for (let i = 0; i < c; i++) if (s.n.gte(AM.factorCost(s, i))) { any = true; break; }
        setDis($('buy-all'), !any);
    }

    function renderLayer(k) {
        const ui = layerUi[k], L = LAYERS[k], st = s.layers[k];
        setNum(ui.amt, fmt(st.amt));
        const g = AM.pendingGain(s, k);
        setNum(ui.gain, g.gte(1) ? `+${fmt(g)} 個` : `数が ${fmtLog(L.req)} になると`);
        setDis(ui.btn, g.lt(1));
        setNum(ui.count, String(st.count));
        setNum(ui.total, fmt(st.total));
        if (k < 4 && s.seen >= k + 1) {
            ui.passiveWrap.hidden = false;
            setText(ui.passiveName, `${LAYERS[k + 1].cur}による上乗せ`);
            setNum(ui.passive, `×${fmt(AM.passiveMult(s, k), 2)}`);
        } else ui.passiveWrap.hidden = true;
        ui.cards.forEach((c) => {
            const lv = AM.lv(s, c.u.id);
            const maxed = AM.upMaxed(s, c.u.id);
            setText(c.name, c.u.name);
            setText(c.desc, c.u.desc(lv));
            setText(c.lv, c.u.max === 1 ? (lv ? '済み' : '') : (maxed ? `Lv ${lv} 最大` : `Lv ${lv}`));
            setText(c.cost, maxed ? '' : `${fmt(AM.upCost(s, c.u.id))} ${L.cur}`);
            c.b.classList.toggle('maxed', maxed);
            const dis = maxed || !AM.canBuyUp(s, c.u.id);
            c.b.classList.toggle('cant', dis);
            setDis(c.b, dis);
        });
    }

    // ---- チャレンジ ----
    const chalUi = [];
    function buildChal() {
        const list = $('chal-list');
        for (let id = 1; id < AM.CHALLENGES.length; id++) {
            const c = AM.CHALLENGES[id];
            const el = document.createElement('div');
            el.className = 'card chal';
            el.innerHTML = `
              <div class="chal-top"><h2>${esc(c.name)}</h2><span class="chal-count num"></span></div>
              <p class="chal-rule">${esc(c.rule)}</p>
              <dl class="lh-stats">
                <div><dt>目標</dt><dd class="num chal-goal"></dd></div>
                <div><dt>ご褒美</dt><dd class="chal-reward"></dd></div>
              </dl>
              <div class="chal-pips"></div>
              <div class="btn-row end"><button type="button" class="btn chal-btn"></button></div>`;
            const pips = el.querySelector('.chal-pips');
            for (let i = 0; i < AM.CHAL_MAX; i++) pips.appendChild(document.createElement('span'));
            el.querySelector('.chal-btn').addEventListener('click', () => chalAction(id));
            list.appendChild(el);
            chalUi[id] = { el, count: el.querySelector('.chal-count'), goal: el.querySelector('.chal-goal'), reward: el.querySelector('.chal-reward'), pips: [...pips.children], btn: el.querySelector('.chal-btn') };
        }
    }
    async function chalAction(id) {
        const c = AM.CHALLENGES[id];
        if (s.chal === id) {
            const ok = await ask('チャレンジをやめる', `「${c.name}」をやめて、数と因子を最初に戻します。`, 'やめる');
            if (!ok || s.chal !== id) return;
            AM.leaveChallenge(s);
        } else {
            const body = `数と因子が最初に戻ります。${c.rule}中で、数を ${fmtLog(AM.chalGoal(s, id))} にするとクリアです。` + (s.chal ? `今の「${AM.CHALLENGES[s.chal].name}」は終わります。` : '');
            const ok = await ask(`「${c.name}」を始める`, body, '始める');
            if (!ok) return;
            if (!AM.startChallenge(s, id)) return;
        }
        resetNumWidths();
        syncSwitches();
        render(true);
        saveGame();
    }
    function chalRewardText(id) {
        const c = AM.CHALLENGES[id], done = AM.chalDone(s, id);
        const per = c.per < 2 ? c.per.toFixed(2) : String(c.per);
        const cur = c.per ** done;
        const curT = Number.isInteger(cur) ? (cur < 1e5 ? String(cur) : fmt(cur)) : cur.toFixed(2);
        return `クリアするたびに${c.reward}が ×${per}。今は ×${curT}`;
    }
    function renderChal() {
        for (let id = 1; id < AM.CHALLENGES.length; id++) {
            const u = chalUi[id], done = AM.chalDone(s, id), maxed = done >= AM.CHAL_MAX, on = s.chal === id;
            u.el.classList.toggle('on', on);
            u.el.classList.toggle('maxed', maxed);
            setText(u.count, `${done} / ${AM.CHAL_MAX} 回`);
            setText(u.goal, maxed ? 'すべてクリア' : `数 ${fmtLog(AM.chalGoal(s, id))}`);
            setText(u.reward, chalRewardText(id));
            u.pips.forEach((p, i) => p.classList.toggle('on', i < done));
            setText(u.btn, on ? 'やめる' : maxed ? 'クリア済み' : '始める');
            u.btn.classList.toggle('btn-primary', !on && !maxed);
            setDis(u.btn, maxed && !on);
        }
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
            ...[1, 2, 3, 4].filter((k) => s.seen >= k).map((k) => [`${LAYERS[k].name}に変えた回数`, `${s.layers[k].count} 回`]),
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
    $('buy-all').addEventListener('click', () => { if (AM.buyAllFactors(s)) { Sound.buyMax(0); render(true); } });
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
        for (let k = 1; k <= 4; k++) if (s.seen >= k) leg.push(`<span class="lg"><i class="lg-mark" style="border-color: var(--l${k})"></i>${LAYERS[k].name}に変えた</span>`);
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

    // 因子の大きさの棒（桁の数で比べる）
    const barRows = [];
    function buildBars() {
        const list = $('g-bars');
        for (let i = 0; i < FACTOR_COUNT; i++) {
            const row = document.createElement('div');
            row.className = 'gb';
            row.innerHTML = `<span class="gb-name" style="color: var(--f${i})">${FACTOR_NAMES[i]}</span><span class="gb-track"><span class="gb-fill" style="background: var(--f${i})"></span></span><span class="gb-val num"></span>`;
            list.appendChild(row);
            barRows.push({ row, fill: row.querySelector('.gb-fill'), val: row.querySelector('.gb-val') });
        }
    }
    function renderBars() {
        const c = AM.factorCount(s);
        const logs = s.factors.map((f) => f.v.log10());
        let mx = 1;
        for (let i = 0; i < c; i++) mx = Math.max(mx, logs[i]);
        for (let i = 0; i < FACTOR_COUNT; i++) {
            const r = barRows[i];
            const on = i < c;
            if (r.row.hidden === on) r.row.hidden = !on;
            if (!on) continue;
            const w = `${Math.max(0.6, (logs[i] / mx) * 100).toFixed(2)}%`;
            if (r.fill.style.width !== w) r.fill.style.width = w;
            setNum(r.val, fmt(s.factors[i].v, 2));
            r.row.title = `${FACTOR_NAMES[i]} ${fmt(s.factors[i].v, 2)}。${Math.floor(logs[i]) + 1} 桁`;
        }
    }

    // ---- 留守の間のまとめ ----
    function snapshot() {
        return { n: s.n, rate: AM.production(s).mul(AM.speed(s)), amt: [1, 2, 3, 4].map((k) => s.layers[k].amt), count: [1, 2, 3, 4].map((k) => s.layers[k].count), chal: { ...s.chalDone } };
    }
    function showAway(sec, before) {
        const rows = [];
        rows.push(['数', `${fmt(before.n)} から ${fmt(s.n)}`]);
        rows.push(['毎秒', `${fmt(before.rate, 1)} から ${fmt(AM.production(s).mul(AM.speed(s)), 1)}`]);
        for (let k = 1; k <= 4; k++) {
            const dc = s.layers[k].count - before.count[k - 1];
            if (dc > 0) rows.push([`${LAYERS[k].name}に変えた`, `${dc} 回`]);
            if (s.seen >= k && !s.layers[k].amt.eq(before.amt[k - 1])) rows.push([`持っている${LAYERS[k].cur}`, `${fmt(before.amt[k - 1])} から ${fmt(s.layers[k].amt)}`]);
        }
        for (let id = 1; id < AM.CHALLENGES.length; id++) {
            const d = AM.chalDone(s, id) - (before.chal[id] || 0);
            if (d > 0) rows.push(['チャレンジ', `「${AM.CHALLENGES[id].name}」をクリア`]);
        }
        const got = (s.newAch || []).map((id) => AM.ACHIEVEMENTS.find((a) => a.id === id).name);
        s.newAch = [];
        s.newChal = [];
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
    // 新しい実績とクリアを知らせる
    function announce() {
        const a = s.newAch || [], c = s.newChal || [];
        if (!a.length && !c.length) return;
        s.newAch = []; s.newChal = [];
        const parts = [];
        c.forEach((id) => parts.push(`チャレンジ「${AM.CHALLENGES[id].name}」をクリアしました。${AM.CHALLENGES[id].reward}が上がります`));
        a.forEach((id) => parts.push(`実績「${AM.ACHIEVEMENTS.find((x) => x.id === id).name}」を手に入れました`));
        if (c.length) { resetNumWidths(); burst(2, null); Sound.fanfare(); }
        else Sound.ach();
        // 数の桁の実績（n6・n25 など）は、数そのものを光らせる
        if (a.some((id) => /^n\d/.test(id))) bigMoment();
        notify(parts.join('。'), 4000);
        saveGame();
    }

    $('goal-close').addEventListener('click', () => closeDialog($('dlg-goal')));
    function checkGoal() {
        if (s.reached && !s.goalShown) {
            s.goalShown = true;
            Sound.fanfare();
            $('goal-body').textContent = `遊んだ時間 ${fmtTime(s.playTime)}。ここから先も、数はまだ大きくなります。`;
            openDialog($('dlg-goal'));
            saveGame();
        }
    }

    // ---- 時間を進める ----
    let lastTick = Date.now();
    let lastSeenSaved = 0, lastAutoSig = '', chalWasUnlocked = true;
    const autoSig = () => ['m_auto', 'p_auto', 'h_auto', 'x_auto'].map((id) => AM.lv(s, id)).join('');
    function step() {
        const now = Date.now();
        let dt = (now - lastTick) / 1000;
        lastTick = now;
        if (!(dt > 0)) return;
        if (dt > 2) catchUpAway(dt, 3600);   // 裏に回っていた分（タブの切り替え・最小化）
        else AM.tick(s, dt);
        recordRecent();
        const unlocked = AM.chalUnlocked(s);
        if (unlocked && !chalWasUnlocked) { chalWasUnlocked = true; setTimeout(() => notify('チャレンジが開きました。縛りのある中で目標を目指すと、ずっと続くご褒美がもらえます', 5000), 1200); }
        announce();
        if (s.seen > lastSeenSaved) {
            lastSeenSaved = s.seen;
            if (s.layers[s.seen].count === 0) showLayerIntro(s.seen);
        }
        if (autoSig() !== lastAutoSig) syncSwitches();
        checkGoal();
    }
    function frame() {
        step();
        render();
        requestAnimationFrame(frame);
    }

    // ---- 起動 ----
    async function start() {
        applyIcons();
        buildFactors();
        buildLayers();
        buildBar();
        buildChal();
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
        // 離れていた分を進める（最大 24 時間）
        if (s.lastSeen > 0) {
            const away = (Date.now() - s.lastSeen) / 1000;
            if (away > 5) catchUpAway(away);
        }
        seedRecent();
        AM.checkAch(s);   // 前の版で届いていた実績も数える
        chalWasUnlocked = AM.chalUnlocked(s);
        announce();
        lastSeenSaved = s.seen;
        lastTick = Date.now();
        $('version').textContent = `v${APP_VERSION}`;
        if (window.VersionHistory) VersionHistory.attach($('version'), 'version.json');
        syncSwitches();
        switchTab('factors');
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
            if (h) setTimeout(() => notify(`v${h.version} に更新しました。${h.changes.join('。')}`, 6000), 600);
        } catch (e) { }
    }
    function registerSW() {
        if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
        if (/[?&]nosw\b/.test(location.search)) return;
        navigator.serviceWorker.register('sw.js').catch(() => { });
    }

    start();
})();
