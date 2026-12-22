/* Android app only: offers readers of the first public version their saved data back.
   That version ran inside the browser, whose storage this app cannot read, so the ZadTransfer
   plugin opens pages/transfer.html in that browser and receives the data it sends back. */
(function () {
  'use strict';
  const cap = window.Capacitor;
  const plugin = cap?.getPlatform?.() === 'android' ? cap.Plugins?.ZadTransfer : null;
  if (!plugin) return;

  const base = new URL('.', document.currentScript.src).href;
  const LATER = 'zad_transfer_later';
  const APPLIED = 'zad_transfer_id';

  function script(name, global) {
    if (window[global]) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = base + name;
      el.onload = resolve;
      el.onerror = () => reject(new Error('Could not load ' + name));
      document.head.appendChild(el);
    });
  }
  function words() {
    const lang = window.ZadTransferText.pick(localStorage.getItem('zad_lang'), navigator.language);
    return { lang, rtl: window.ZadTransferText.rtl(lang), ...window.ZadTransferText.TEXT[lang] };
  }

  function sheet(message, buttons) {
    document.getElementById('zadTransferDialog')?.remove();
    const w = words();
    const dialog = document.createElement('dialog');
    dialog.id = 'zadTransferDialog';
    dialog.lang = w.lang;
    dialog.dir = w.rtl ? 'rtl' : 'ltr';
    dialog.setAttribute('aria-labelledby', 'zadTransferTitle');
    const style = document.createElement('style');
    style.textContent = `
#zadTransferDialog{width:min(460px,100%);max-width:100%;margin:auto auto 0;box-sizing:border-box;border:1px solid rgba(175,140,85,.3);
  border-bottom:0;border-radius:28px 28px 0 0;padding:26px 22px calc(22px + env(safe-area-inset-bottom));
  background:#fbf6ea;color:#1a1208;font-family:'Tajawal',sans-serif;text-align:start}
#zadTransferDialog:focus{outline:0}
#zadTransferDialog::backdrop{background:rgba(20,12,4,.5)}
#zadTransferDialog h2{margin:0 0 8px;font:700 1.45rem/1.3 'Amiri',serif}
#zadTransferDialog p{margin:0 0 20px;font-size:1rem;line-height:1.75;color:#4d3d27}
#zadTransferDialog div{display:flex;flex-direction:column;gap:8px}
#zadTransferDialog button{min-height:50px;border-radius:15px;border:0;font:700 1rem 'Tajawal',sans-serif;cursor:pointer;background:transparent;color:#4d3d27}
#zadTransferDialog button.main{background:#1a7040;color:#fff}
#zadTransferDialog button:focus-visible{outline:3px solid #b8880c;outline-offset:2px}`;
    const title = document.createElement('h2');
    title.id = 'zadTransferTitle';
    title.textContent = w.title;
    const text = document.createElement('p');
    text.setAttribute('role', 'status');
    text.textContent = message;
    const row = document.createElement('div');
    for (const { label, main, run } of buttons) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (main) button.className = 'main';
      button.addEventListener('click', () => run(dialog, text));
      row.appendChild(button);
    }
    dialog.append(style, title, text, row);
    dialog.addEventListener('close', () => dialog.remove());
    document.body.appendChild(dialog);
    dialog.tabIndex = -1;
    dialog.showModal();
    dialog.focus(); // no focus ring on the button until the keyboard is used
    return dialog;
  }

  function offer(onSkip) {
    const w = words();
    const dialog = sheet(w.body, [
      { label: w.start, main: true, run: async (_, text) => {
        try { await plugin.start({ lang: w.lang }); }
        catch (error) { text.textContent = error?.code === 'NO_BROWSER' ? w.noBrowser : w.failed; }
      } },
      { label: w.later, run: d => d.close() }
    ]);
    // Also reached by Android Back, which closes an open <dialog>.
    dialog.addEventListener('close', () => {
      localStorage.setItem(LATER, '1');
      onSkip?.();
    });
  }

  function request(r) {
    return new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  }

  // The memorisation history lives in IndexedDB. Rows already present are skipped, so running
  // this twice (the app closed half-way) adds nothing.
  async function applyRows(db) {
    if (!db || !['sessions', 'mistakes', 'revisions'].some(name => Array.isArray(db[name]) && db[name].length)) return;
    if (typeof TasmeeStore === 'undefined') await script('tasmee-store.js', 'TasmeeStore');
    await window.TasmeeStore.getAllSessions(); // creates the database on a first run
    const open = await request(indexedDB.open('tasmeePro'));
    try {
      const names = ['sessions', 'mistakes', 'revisions'];
      const now = {};
      for (const name of names) now[name] = await request(open.transaction(name).objectStore(name).getAll());
      const tx = open.transaction(names, 'readwrite');
      const finished = new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onabort = tx.onerror = () => reject(tx.error);
      });
      for (const name of ['sessions', 'mistakes']) {
        for (const row of window.ZadTransferCore.mergeRows(now[name], db[name] || [])) tx.objectStore(name).add(row);
      }
      const known = new Set(now.revisions.map(r => r.key));
      for (const row of db.revisions || []) if (row?.key && !known.has(row.key)) tx.objectStore('revisions').put(row);
      await finished;
    } finally { open.close(); }
  }

  async function apply(packed) {
    await script('data-transfer-core.js', 'ZadTransferCore');
    const core = window.ZadTransferCore;
    const data = await core.unpack(packed);
    // One id per copy: counters are added together, so the same copy must never count twice.
    if (localStorage.getItem(APPLIED) !== data.id) {
      await applyRows(data.db);
      const writes = core.merge(core.collect(localStorage), data.ls || {});
      const before = Object.keys(writes).map(key => [key, localStorage.getItem(key)]);
      try {
        for (const [key, value] of Object.entries(writes)) localStorage.setItem(key, value);
        localStorage.setItem(APPLIED, data.id);
      } catch (error) { // storage full: leave everything as it was
        for (const [key, value] of before) value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value);
        throw error;
      }
    }
    await plugin.finish();
    sessionStorage.setItem('zad_transfer_result', data.dropped?.length ? 'partial' : 'done');
    location.reload();
  }

  // Other start-up questions (the phone's location) wait for this one.
  let settle;
  const settled = new Promise(resolve => { settle = resolve; });

  async function begin(next) {
    const onSkip = () => { settle(); next?.(); };
    try {
      const state = await plugin.status();
      const result = sessionStorage.getItem('zad_transfer_result');
      if (!state.data && !result && (!state.legacy || state.done)) { onSkip(); return; }
      await script('data-transfer-text.js', 'ZadTransferText');
      if (state.data) {
        try { await apply(state.data); }
        catch (error) {
          console.error('Data transfer failed', error);
          await plugin.discard();
          const w = words();
          sheet(w.failed, [{ label: w.close, main: true, run: d => d.close() }]).addEventListener('close', onSkip);
          showSetting();
        }
        return;
      }
      if (result) {
        sessionStorage.removeItem('zad_transfer_result');
        const w = words();
        sheet(w[result] || w.done, [{ label: w.close, main: true, run: d => d.close() }]).addEventListener('close', onSkip);
        return;
      }
      showSetting();
      if (localStorage.getItem(LATER)) onSkip();
      else offer(onSkip);
    } catch (error) {
      console.error('Data transfer unavailable', error);
      onSkip();
    }
  }

  // Settings row, for readers who chose "later".
  function showSetting() {
    const row = document.getElementById('transferDataRow');
    if (!row) return;
    const fill = () => {
      const w = words();
      row.querySelector('.s-title').textContent = w.title;
      row.querySelector('.s-desc').textContent = w.settingDesc;
    };
    fill();
    window.addEventListener('langchange', fill);
    row.hidden = false;
    row.onclick = () => { window.closeAllSheets?.(); offer(); };
  }

  window.ZadTransfer = { begin, settled };
})();
