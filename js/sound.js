// 効果音。音のファイルは使わず、その場で鳴らす。
// 鳴らせるのは、画面を一度押したあと（ブラウザの決まり）。
(function () {
    'use strict';
    let ctx = null, master = null;
    let enabled = true, volume = 0.5;
    const lastAt = {};

    function unlock() {
        try {
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                ctx = new AC();
                master = ctx.createGain();
                master.connect(ctx.destination);
                applyVolume();
            }
            if (ctx.state === 'suspended') ctx.resume();
        } catch (e) { }
    }
    ['pointerdown', 'keydown'].forEach((t) => window.addEventListener(t, unlock, true));

    function applyVolume() { if (master) master.gain.value = enabled ? 0.25 * volume * volume : 0; }

    // 1 つの音。f: 高さ、t: 始まり（秒後）、d: 長さ、v: 大きさ、to: 最後に変わる高さ
    function tone(f, t, d, { type = 'triangle', v = 1, to = 0 } = {}) {
        const t0 = ctx.currentTime + t;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f, t0);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.connect(g).connect(master);
        o.start(t0);
        o.stop(t0 + d + 0.02);
    }
    const semi = (base, n) => base * 2 ** (n / 12);

    // 同じ音を短い間に重ねて鳴らさない
    function ready(kind, gapMs) {
        if (!enabled || !ctx || ctx.state !== 'running' || document.hidden) return false;
        const now = performance.now();
        if (now - (lastAt[kind] || 0) < gapMs) return false;
        lastAt[kind] = now;
        return true;
    }

    const SOUNDS = {
        // 掛ける数を育てる。i: 数の番号、combo: 長押しで続けて買った回数（音が少しずつ上がる）
        buy(i = 0, combo = 0) {
            if (!ready('buy', 45)) return;
            const f = semi(392, i * 2 + Math.min(combo, 14));
            tone(f, 0, 0.08, { v: 0.5 });
        },
        buyMax(i = 0) {
            if (!ready('buy', 45)) return;
            const f = semi(392, i * 2);
            tone(f, 0, 0.07, { v: 0.45 });
            tone(semi(f, 7), 0.06, 0.1, { v: 0.45 });
        },
        up(combo = 0) {
            if (!ready('up', 50)) return;
            const f = semi(660, Math.min(combo, 12));
            tone(f, 0, 0.09, { type: 'sine', v: 0.55 });
            tone(semi(f, 5), 0.05, 0.14, { type: 'sine', v: 0.4 });
        },
        // 上の段に変える。段が上がるほど音が多く、低く広がる
        prestige(k = 1) {
            if (!ready('prestige', 200)) return;
            const base = [0, 523, 440, 392, 330][k] || 523;
            const steps = [0, 4, 7, 12, 16, 19].slice(0, 2 + k);
            steps.forEach((n, j) => tone(semi(base, n), j * 0.06, 0.22, { v: 0.4 }));
            tone(semi(base, -12), 0, 0.5, { type: 'sine', v: 0.35 });
        },
        ach() {
            if (!ready('ach', 300)) return;
            [0, 7, 12, 19].forEach((n, j) => tone(semi(1047, n), j * 0.05, 0.18, { type: 'sine', v: 0.3 }));
        },
        fanfare() {
            if (!ready('fanfare', 500)) return;
            [[0, 0], [4, 0.1], [7, 0.2], [12, 0.3]].forEach(([n, t]) => tone(semi(523, n), t, 0.3, { v: 0.4 }));
            [0, 4, 7].forEach((n) => tone(semi(523, n + 12), 0.42, 0.6, { type: 'sine', v: 0.25 }));
        },
        // 設定で音の大きさを変えたときの見本
        sample() {
            if (!ready('sample', 80)) return;
            tone(660, 0, 0.12, { type: 'sine', v: 0.6 });
        },
    };

    window.Sound = {
        ...SOUNDS,
        set(on, vol) { enabled = !!on; volume = Math.min(1, Math.max(0, Number(vol))); applyVolume(); },
        unlock,
    };
})();
