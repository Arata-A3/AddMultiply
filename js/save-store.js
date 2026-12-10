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
    async function idbClear() {
        const d = await db();
        if (!d) return;
        await new Promise((r) => {
            try {
                const tx = d.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).clear();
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
            idbPut(KEYS.backup(0), json);
        }
        return ok;
    }

    // 返り値: { data, source: 'main'|'idb'|'backup'|null, corrupted: bool }
    async function read() {
        const raw = lsGet(KEYS.main);
        const p = parse(raw);
        if (p) { lastBackup = Date.now(); return { data: p, source: 'main', corrupted: false }; }
        const corrupted = !!raw;
        if (corrupted) lsSet(KEYS.corrupted, raw);
        const fromIdb = parse(await idbGet(KEYS.main));
        if (fromIdb) return { data: fromIdb, source: 'idb', corrupted };
        for (let i = 0; i < BACKUPS; i++) {
            const b = parse(lsGet(KEYS.backup(i))) || (i === 0 ? parse(await idbGet(KEYS.backup(0))) : null);
            if (b) return { data: b, source: 'backup', corrupted };
        }
        return { data: null, source: null, corrupted };
    }

    function keepPreUpdate(raw) { if (raw) { lsSet(KEYS.preUpdate, raw); idbPut(KEYS.preUpdate, raw); } }

    async function clearAll() {
        try {
            const ks = [];
            for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(KEY)) ks.push(k); }
            ks.forEach((k) => localStorage.removeItem(k));
        } catch (e) { }
        await idbClear();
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

    function persist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { } }

    root.SaveStore = { KEY, KEYS, write, read, keepPreUpdate, clearAll, toCode, fromCode, persist, parse };
})(typeof self !== 'undefined' ? self : this);
