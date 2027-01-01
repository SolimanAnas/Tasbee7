/**
 * sw-update.js — tells the user when a new app version has finished
 * installing in the background, since sw.js applies updates via
 * skipWaiting()/clients.claim() with no other signal to the page.
 *
 * Works no matter which page/script actually called
 * navigator.serviceWorker.register() — it looks up the existing
 * registration for the current scope rather than registering itself.
 *
 * Classic script, no dependencies (safe to load before or without i18n.js).
 */
(function () {
  'use strict';
  const sw = navigator.serviceWorker;

  function t(key, fallback) {
    try {
      const value = window.I18n?.t?.(key);
      return value && value !== key ? value : fallback;
    } catch {
      return fallback;
    }
  }

  function showBanner() {
    if (document.getElementById('sw-update-banner')) return;

    const style = document.createElement('style');
    style.textContent =
      '#sw-update-banner{position:fixed;left:12px;right:12px;' +
      'bottom:calc(12px + var(--zad-safe-bottom, env(safe-area-inset-bottom)));z-index:100000;' +
      'display:flex;align-items:center;gap:12px;justify-content:space-between;' +
      "font-family:'Tajawal',sans-serif;font-size:14px;color:#f8fafc;" +
      'background:rgba(15,23,42,.97);border:1px solid rgba(255,255,255,.12);' +
      'border-radius:14px;padding:12px 14px;box-shadow:0 8px 30px rgba(0,0,0,.4);' +
      'max-width:480px;margin:0 auto;transform:translateY(120%);' +
      'transition:transform .3s cubic-bezier(.22,1,.36,1);}' +
      '#sw-update-banner.open{transform:translateY(0);}' +
      '#sw-update-banner button{flex:0 0 auto;border:none;border-radius:10px;' +
      'padding:8px 14px;font-family:inherit;font-size:13px;font-weight:700;' +
      'cursor:pointer;}' +
      '#sw-update-reload{background:#10b981;color:#04231a;}' +
      '#sw-update-dismiss{background:transparent;color:#cbd5e1;}';
    document.head.appendChild(style);

    const el = document.createElement('div');
    el.id = 'sw-update-banner';
    el.setAttribute('dir', document.documentElement.dir || 'rtl');
    el.innerHTML =
      '<span>' +
      escapeHTML(t('sw_update_available', 'نسخة جديدة متاحة')) +
      '</span>' +
      '<span style="display:flex;gap:8px;">' +
      '<button id="sw-update-dismiss" type="button">' +
      escapeHTML(t('sw_update_dismiss', 'لاحقاً')) +
      '</button>' +
      '<button id="sw-update-reload" type="button">' +
      escapeHTML(t('sw_update_reload', 'تحديث')) +
      '</button>' +
      '</span>';
    const settings = document.getElementById('settingsSheet');
    const host = document.getElementById('settingsUpdateBannerHost');
    function placeBanner() {
      const parent =
        settings?.classList.contains('active') && host ? host : document.body;
      if (el.parentElement !== parent) parent.appendChild(el);
    }
    placeBanner();
    const observer =
      settings && host ? new MutationObserver(placeBanner) : null;
    observer?.observe(settings, {
      attributes: true,
      attributeFilter: ['class'],
    });
    const translateBanner = () => {
      el.dir = document.documentElement.dir || 'rtl';
      el.firstElementChild.textContent = t(
        'sw_update_available',
        'نسخة جديدة متاحة',
      );
      el.querySelector('#sw-update-dismiss').textContent = t(
        'sw_update_dismiss',
        'لاحقاً',
      );
      el.querySelector('#sw-update-reload').textContent = t(
        'sw_update_reload',
        'تحديث',
      );
    };
    window.addEventListener('langchange', translateBanner);
    requestAnimationFrame(() => el.classList.add('open'));

    document
      .getElementById('sw-update-reload')
      .addEventListener('click', () => window.location.reload());
    document
      .getElementById('sw-update-dismiss')
      .addEventListener('click', () => {
        observer?.disconnect();
        window.removeEventListener('langchange', translateBanner);
        el.classList.remove('open');
        setTimeout(() => el.remove(), 320);
      });
  }

  function escapeHTML(s) {
    return String(s ?? '').replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );
  }

  // Only announce once the new worker can actually serve the new shell.
  function watch(reg) {
    if (!reg || !sw) return;
    let hadController = Boolean(sw.controller);
    sw.addEventListener('controllerchange', () => {
      if (hadController && sw.controller) showBanner();
      hadController = Boolean(sw.controller);
    });
    if (reg.waiting && hadController) {
      // Existing builds auto-activate; this also handles a queued older worker.
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }

  // The active worker knows its own build. This catches a stale open page
  // even when the worker updated before the user opened Settings.
  function workerVersion(worker) {
    if (!worker || typeof MessageChannel !== 'function')
      return Promise.resolve(null);
    return new Promise((resolve) => {
      const channel = new MessageChannel();
      const finish = (value) => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(value);
      };
      const timer = setTimeout(() => finish(null), 900);
      channel.port1.onmessage = (event) =>
        finish(
          event.data?.type === 'ZAD_BUILD_VERSION' ? event.data.version : null,
        );
      try {
        worker.postMessage({ type: 'ZAD_GET_BUILD_VERSION' }, [channel.port2]);
      } catch {
        finish(null);
      }
    });
  }

  function waitForWorker(worker) {
    return new Promise((resolve) => {
      const done = (outcome) => {
        clearTimeout(timer);
        worker.removeEventListener('statechange', onState);
        resolve(outcome);
      };
      function onState() {
        if (worker.state === 'activated') done('ready');
        else if (worker.state === 'redundant') done('failed');
        else if (worker.state === 'installed')
          worker.postMessage({ type: 'SKIP_WAITING' });
      }
      const timer = setTimeout(() => done('pending'), 25000);
      worker.addEventListener('statechange', onState);
      onState();
    });
  }

  const button = document.getElementById('settingsCheckUpdate');
  const status = document.getElementById('settingsUpdateStatus');
  function report(key, fallback) {
    if (status) {
      status.textContent = t(key, fallback);
      status.dataset.i18n = key;
    }
  }

  async function checkForUpdates() {
    if (button?.disabled) return;
    if (!navigator.onLine) {
      report(
        'sw_check_offline',
        'لا يوجد اتصال بالإنترنت. حاول مجددًا عند الاتصال.',
      );
      return;
    }
    // Bundled Capacitor copies follow their Android/iOS release, not Pages.
    if (
      window.Capacitor?.isNativePlatform?.() &&
      ['localhost', '127.0.0.1'].includes(location.hostname)
    ) {
      report('sw_check_native', 'تحقق من تحديث التطبيق من المتجر.');
      return;
    }
    if (!sw) {
      report(
        'sw_check_unavailable',
        'تعذّر التحقق من تحديثات الويب على هذا الجهاز.',
      );
      return;
    }
    button.disabled = true;
    report('sw_check_checking', 'جارٍ التحقق من التحديثات…');
    try {
      const reg = await sw.getRegistration();
      if (!reg || !sw.controller) {
        report(
          'sw_check_unavailable',
          'تعذّر التحقق من تحديثات الويب على هذا الجهاز.',
        );
        return;
      }
      const previous = sw.controller;
      let candidate = reg.installing || reg.waiting;
      const capture = () => {
        candidate = reg.installing || reg.waiting || candidate;
      };
      reg.addEventListener('updatefound', capture);
      try {
        await reg.update();
        capture();
      } finally {
        reg.removeEventListener('updatefound', capture);
      }
      if (candidate) {
        const outcome = await waitForWorker(candidate);
        if (outcome === 'failed') throw new Error('Update installation failed');
        if (outcome === 'pending') {
          report(
            'sw_check_pending',
            'جارٍ تنزيل التحديث. سيظهر إشعار عندما يصبح جاهزًا.',
          );
          return;
        }
      }
      const current = document
        .querySelector('[data-app-build]')
        ?.textContent.trim();
      const active = await workerVersion(reg.active || sw.controller);
      if (
        candidate ||
        sw.controller !== previous ||
        (active && current && active !== current)
      ) {
        report('sw_check_ready', 'تحديث جاهز. اضغط تحديث لإعادة فتح التطبيق.');
        showBanner();
      } else if (active && current && active === current) {
        report('sw_check_current', 'أنت تستخدم أحدث إصدار.');
      } else {
        report('sw_check_no_update', 'لم يُعثر على تحديث جديد.');
      }
    } catch {
      report('sw_check_error', 'تعذّر التحقق من التحديثات. حاول مجددًا.');
    } finally {
      button.disabled = false;
    }
  }

  if (button) button.addEventListener('click', checkForUpdates);
  if (sw) sw.ready.then(watch).catch(() => {});
})();
