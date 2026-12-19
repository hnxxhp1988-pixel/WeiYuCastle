window.Castle = window.Castle || {};

window.Castle.DB = (function() {
  const DB_NAME = "WeiYuCastleDB_v5";
  const DB_VER = 1;
  const LS_KEY = "weiyu_castle_state_v5";
  const OLD_LS_KEY = "magic_english_castle_pro_v2";
  let _db = null;

  function open() {
    return new Promise((resolve) => {
      if (_db) { resolve(_db); return; }
      if (!window.indexedDB) { resolve(null); return; }
      try {
        const req = indexedDB.open(DB_NAME, DB_VER);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
          if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
        };
        req.onsuccess = (e) => { _db = e.target.result; resolve(_db); };
        req.onerror = () => resolve(null);
      } catch(e) { resolve(null); }
    });
  }

  async function getKV(key) {
    const db = await open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("kv", "readonly");
        const req = tx.objectStore("kv").get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch(e) { resolve(null); }
    });
  }

  async function setKV(key, val) {
    const db = await open();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(val, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch(e) { resolve(); }
    });
  }

  async function getAudio(key) {
    const db = await open();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("audio", "readonly");
        const req = tx.objectStore("audio").get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch(e) { resolve(null); }
    });
  }

  async function setAudio(key, blob) {
    const db = await open();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction("audio", "readwrite");
        tx.objectStore("audio").put(blob, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch(e) { resolve(); }
    });
  }

  async function loadState(defaults) {
    let saved = await getKV("app_state");
    if (!saved) {
      try {
        const raw = localStorage.getItem(LS_KEY) || localStorage.getItem(OLD_LS_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch(e) {}
    }
    return Object.assign({}, defaults, saved || {});
  }

  async function saveState(st) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(st)); } catch(e) {}
    await setKV("app_state", st);
  }

  // Ebbinghaus SRS intervals (days): 1, 2, 4, 7, 15
  const SRS_DAYS = [1, 2, 4, 7, 15];
  function nextReviewDate(stage) {
    const days = SRS_DAYS[Math.min(stage, SRS_DAYS.length - 1)];
    return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  }

  return { open, getAudio, setAudio, loadState, saveState, nextReviewDate };
})();
