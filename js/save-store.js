// セーブを消えにくくする部品: localStorage（主）と IndexedDB（副）に同じものを書き、予備も残す。
(function (root) {
    'use strict';
    const KEY = 'addmultiply_save';
    const KEYS = {
        main: KEY,
        corrupted: KEY + '_corrupted',
        preUpdate: KEY + '_preupdate',
        backup: (i) => `${KEY}_backup${i}`,
    };
    const BACKUPS = 3;
    const BACKUP_EVERY_MS = 5 * 60 * 1000;
    const DB_NAME = 'addmultiply';
    const STORE = 'saves';
    const CODE_PREFIX = 'AM1:';
    // 長く残す予備の一覧。「はじめから」でも消さない
    const SNAP_KEY = 'addmultiply_snaps';
    const SNAP_MAX = { day: 7, layer: 4, reset: 2, import: 2, restore: 2, update: 2 };
    const META_KEY = 'addmultiply_meta';

    let dbPromise = null;
    function db() {
        if (!root.indexedDB) return Promise.resolve(null);
        if (!dbPromise) dbPromise = new Promise((resolve) => {
            try {
                const req = indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = () => req.result.createObjectStore(STORE);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch (e) { resolve(null); }
        });
        return dbPromise;
    }
    async function idbPut(key, value) {
        const d = await db();
        if (!d) return;
        await new Promise((r) => {
            try {
                const tx = d.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).put(value, key);
                tx.oncomplete = r; tx.onerror = r; tx.onabort = r;
            } catch (e) { r(); }
        });
    }
    async function idbGet(key) {
        const d = await db();
        if (!d) return null;
        return new Promise((r) => {
            try {
                const req = d.transaction(STORE, 'readonly').objectStore(STORE).get(key);
                req.onsuccess = () => r(req.result ?? null);
                req.onerror = () => r(null);
            } catch (e) { r(null); }
        });
    }

    async function idbDel(keys) {
        const d = await db();
        if (!d) return;
        await new Promise((r) => {
            try {
                const tx = d.transaction(STORE, 'readwrite');
                keys.forEach((k) => tx.objectStore(STORE).delete(k));
                tx.oncomplete = r; tx.onerror = r; tx.onabort = r;
            } catch (e) { r(); }
        });
    }

    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

    // 読めるか: JSON で、数の目印（n か factors）があること
    function parse(raw) {
        if (!raw || typeof raw !== 'string') return null;
        try {
            const p = JSON.parse(raw);
            if (!p || typeof p !== 'object' || (!('n' in p) && !Array.isArray(p.factors))) return null;
            return p;
        } catch (e) { return null; }
    }

    let lastBackup = 0;
    function write(json) {
        const ok = lsSet(KEYS.main, json);
        idbPut(KEYS.main, json);
        const now = Date.now();
        if (now - lastBackup >= BACKUP_EVERY_MS) {
            lastBackup = now;
            for (let i = BACKUPS - 1; i >= 1; i--) {
                const prev = lsGet(KEYS.backup(i - 1));
                if (prev) lsSet(KEYS.backup(i), prev);
            }
            lsSet(KEYS.backup(0), json);
            for (let i = 0; i < BACKUPS; i++) { const b = lsGet(KEYS.backup(i)); if (b) idbPut(KEYS.backup(i), b); }
            // 1 日ごとの予備: その日に初めて予備を残したとき
            const day = dayOf(now);
            if (!snapCache.some((x) => x.kind === 'day' && dayOf(x.t) === day)) addSnap('day', json);
        }
        return ok;
    }

    const dayOf = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
    let snapCache = [];
    let snapSum = () => '';
    function setSummary(fn) { snapSum = fn; }
    function snapsFromLs() { try { const a = JSON.parse(lsGet(SNAP_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && parse(x.json)) : []; } catch (e) { return []; } }
    function mergeSnaps(a, b) {
        const m = new Map();
        [...a, ...b].forEach((x) => { if (x && typeof x.t === 'number' && x.kind) m.set(`${x.t}/${x.kind}`, x); });
        return [...m.values()].sort((x, y) => y.t - x.t);
    }
    function prune(list) {
        const left = {};
        return list.filter((x) => { left[x.kind] = (left[x.kind] || 0) + 1; return left[x.kind] <= (SNAP_MAX[x.kind] || 2); });
    }
    function storeSnaps() {
        idbPut(SNAP_KEY, JSON.stringify(snapCache));
        // localStorage に入りきらなければ、古いものから外して入れる
        const list = snapCache.slice();
        while (list.length && !lsSet(SNAP_KEY, JSON.stringify(list))) list.pop();
    }
    async function loadSnaps() {
        let fromIdb = [];
        try { const a = JSON.parse((await idbGet(SNAP_KEY)) || '[]'); if (Array.isArray(a)) fromIdb = a.filter((x) => x && parse(x.json)); } catch (e) { }
        snapCache = prune(mergeSnaps(snapsFromLs(), fromIdb));
    }
    // kind: day / layer / reset / import / restore / update。label は一覧に出す言葉
    function addSnap(kind, json, label = '') {
        const p = parse(json);
        if (!p) return;
        let sum = '';
        try { sum = snapSum(p) || ''; } catch (e) { }
        snapCache = prune(mergeSnaps(snapCache, [{ t: Date.now(), kind, label, sum, json }]));
        storeSnaps();
    }
    // 戻せる予備の一覧（新しい順）。少し前の予備も入れる
    async function listSnaps() {
        await loadSnaps();
        const out = snapCache.map((x) => ({ ...x }));
        for (let i = 0; i < BACKUPS; i++) {
            const raw = lsGet(KEYS.backup(i)) || (await idbGet(KEYS.backup(i)));
            const p = parse(raw);
            if (!p) continue;
            let sum = '';
            try { sum = snapSum(p) || ''; } catch (e) { }
            out.push({ t: Number(p.lastSeen) || 0, kind: 'recent', label: '', sum, json: raw });
        }
        return out.sort((x, y) => y.t - x.t);
    }

    function getMeta() { try { const m = JSON.parse(lsGet(META_KEY) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
    function setMeta(patch) { const m = Object.assign(getMeta(), patch); lsSet(META_KEY, JSON.stringify(m)); idbPut(META_KEY, JSON.stringify(m)); }
    async function loadMeta() {
        if (lsGet(META_KEY)) return;
        try { const m = JSON.parse((await idbGet(META_KEY)) || 'null'); if (m) lsSet(META_KEY, JSON.stringify(m)); } catch (e) { }
    }

    // 返り値: { data, source: 'main'|'idb'|'backup'|null, corrupted: bool }
    async function read() {
        await loadSnaps();
        await loadMeta();
        const raw = lsGet(KEYS.main);
        const p = parse(raw);
        if (p) { lastBackup = Date.now(); return { data: p, source: 'main', corrupted: false }; }
        const corrupted = !!raw;
        if (corrupted) lsSet(KEYS.corrupted, raw);
        const fromIdb = parse(await idbGet(KEYS.main));
        if (fromIdb) return { data: fromIdb, source: 'idb', corrupted };
        for (let i = 0; i < BACKUPS; i++) {
            const b = parse(lsGet(KEYS.backup(i))) || parse(await idbGet(KEYS.backup(i)));
            if (b) return { data: b, source: 'backup', corrupted };
        }
        return { data: null, source: null, corrupted };
    }

    function keepPreUpdate(raw) { if (raw) { lsSet(KEYS.preUpdate, raw); idbPut(KEYS.preUpdate, raw); addSnap('update', raw); } }

    // 進み具合と少し前の予備を消す。長く残す予備の一覧は消さない
    async function clearAll() {
        try {
            const ks = [];
            for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(KEY)) ks.push(k); }
            ks.forEach((k) => localStorage.removeItem(k));
        } catch (e) { }
        await idbDel([KEYS.main, KEYS.corrupted, KEYS.preUpdate, ...Array.from({ length: BACKUPS }, (_, i) => KEYS.backup(i))]);
    }

    function toCode(json) {
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        bytes.forEach((b) => { bin += String.fromCharCode(b); });
        return CODE_PREFIX + btoa(bin);
    }
    function fromCode(text) {
        const t = String(text || '').trim();
        if (t.startsWith('{')) return parse(t);
        if (!t.startsWith(CODE_PREFIX)) return null;
        try {
            const bin = atob(t.slice(CODE_PREFIX.length).replace(/\s+/g, ''));
            const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
            return parse(new TextDecoder().decode(bytes));
        } catch (e) { return null; }
    }

    // ブラウザに消さないよう頼む。返り値: 消さないと約束されたか
    async function persist() {
        try {
            if (!navigator.storage || !navigator.storage.persist) return false;
            if (navigator.storage.persisted && await navigator.storage.persisted()) return true;
            return !!(await navigator.storage.persist());
        } catch (e) { return false; }
    }

    // 同じセーブを開いているタブを 1 つにする。最後に開いたタブだけが保存する
    const TAB_KEY = 'addmultiply_tab';
    const tabId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    function claimTab() { lsSet(TAB_KEY, tabId); }
    function ownsTab() { const v = lsGet(TAB_KEY); return !v || v === tabId; }
    function onOtherTab(fn) {
        root.addEventListener('storage', (e) => { if (e.key === TAB_KEY && e.newValue && e.newValue !== tabId) fn(); });
    }

    root.SaveStore = { KEY, KEYS, write, read, keepPreUpdate, clearAll, toCode, fromCode, persist, parse, addSnap, listSnaps, setSummary, getMeta, setMeta, claimTab, ownsTab, onOtherTab };
})(typeof self !== 'undefined' ? self : this);
