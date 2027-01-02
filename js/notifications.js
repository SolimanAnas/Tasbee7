// js/notifications.js - FIXED v4.1
// Islamic Notification System — Local Mode with Push Support

// Verbose logging only when the user opts in: localStorage.setItem('debug', '1').
// warn/error always pass through.
const dlog = (() => {
  let on = false;
  try { on = localStorage.getItem('debug') === '1'; } catch (e) {}
  return on ? console.log.bind(console) : () => {};
})();

// The app's own folder (…/Tasbee7/ on GitHub Pages, …/<commit>/ on a test
// build), taken from this script's address so it is right on every page.
// It is the scope of the app's service worker (sw.js sits in this folder).
const _APP_ROOT = (() => {
  try {
    const src = document.currentScript && document.currentScript.src;
    if (src) return new URL('../', src).href;
  } catch (e) { /* fall through */ }
  return new URL('./', window.location.href).href;
})();

// Short, stable fingerprint of a string (djb2) — used to skip re-uploading an
// unchanged schedule.
function _hash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

// Resolve asset paths relative to the site root regardless of page depth
// (handles both root-level index.html and pages/ subdirectory).
function _assetUrl(path) {
  if (path.startsWith('/') || path.startsWith('http')) return path;
  const p = window.location.pathname;
  if (p.startsWith('/Tasbee7/')) return '/Tasbee7/' + path;
  if (p.includes('/pages/')) return '../' + path;
  return './' + path;
}

const NotificationSystem = {

  // ========== CONFIG ==========
  config: {
    serverUrl: 'https://zad-push-server.solimananas2012.workers.dev',
    // Offline fallback only — the authoritative key is fetched from
    // GET /vapidPublicKey at subscribe time and validated (see getVapidKey).
    vapidPublicKey: 'BFBoJ96GEU6t_hIBX_MaWHQRTSdChk2yA78dDNcQuNyXfiL2gFVnyRsrZW5d1kO5aEY2oCkafBQHX7kRU3tS1Y',
    quietHoursStart: 23,
    quietHoursEnd: 5,
    // Days of notifications uploaded to the push server. The Play Store (TWA)
    // build gets no periodic background sync to renew the schedule while the
    // app is closed, so a long horizon keeps it notifying for a month after
    // the last open (it was 7 days).
    scheduleDays: 30
  },

  // ========== SUPPORT CHECK ==========
  get isSupported() {
    return this.isNative || (('Notification' in window) && ('serviceWorker' in navigator));
  },

  // True inside the Android app (js/native-notifications.js): the phone schedules and fires the
  // alerts itself, so this page's timers, Web Push and adhan player stay out of the way.
  get isNative() {
    return !!(window.NativeNotifications && window.NativeNotifications.active);
  },

  // True inside the Google Play app (TWA). Android passes this referrer only
  // on the launch navigation, so remember it for the other pages. There the
  // notification switch is the Android app's, not Chrome's site setting.
  get isPlayApp() {
    if (this.isNative) return true;
    try {
      if ((document.referrer || '').startsWith('android-app://io.github.solimananas.twa')) {
        localStorage.setItem('zad_play_app', '1');
      }
      return localStorage.getItem('zad_play_app') === '1';
    } catch (e) { return false; }
  },

  // i18n key for "notifications are blocked" — points Play users to the
  // Android app settings instead of browser settings.
  blockedMessageKey(kind) {
    return this.isPlayApp ? 'notif_blocked_app' : kind;
  },

  // ========== SETTINGS ==========
  settings: {
    enabled: true,
    prayerTimes: true,
    azkarMorning: true,
    azkarEvening: true,
    fridayKahf: true,
    preReminderMinutes: 10,
    postMinutes: {},
    preReminders: true,
    quietHours: true,
    autoLocation: true,
    streakReminders: true, // FIX: was missing — caused toggle in notifications.html to break
    adhanVoices: { all: "original" },
    duaVoice: "off",
    lockDisplay: false,
    lockCountdown: true,
    lockHighlight: true,
    lockCity: false,
    adhan: true, // play assets/azan.mp3 at prayer time while the app is open
    pushEnabled: false,
  },

  // ========== STATE ==========
  state: {
    userId: null,
    subscribed: false,
    triggers: {},
    streak: 0,
    lastActive: null,
    lastScheduleUpload: 0,  // last successful /subscribe upload (epoch ms)
    lastScheduleCount: 0,   // events the server holds from that upload
    lastScheduleSig: '',    // fingerprint of what was uploaded (skip unchanged re-uploads)
    lastUploadError: '',    // why the last upload failed ('' when it succeeded)
    offerCount: 0,          // times the home page offered to turn notifications on
    lastOffer: 0            // when it last offered (epoch ms)
  },

  // Scopes of other apps' service workers on this origin (diagnostics only).
  otherWorkerScopes: [],

  // Default prayer times (fallback when no location available)
  defaultTimes: {
    fajr:    { hour: 5,  minute: 0,  name: 'الفجر'  },
    dhuhr:   { hour: 12, minute: 30, name: 'الظهر'  },
    asr:     { hour: 15, minute: 30, name: 'العصر'  },
    maghrib: { hour: 18, minute: 30, name: 'المغرب' },
    isha:    { hour: 20, minute: 0,  name: 'العشاء' }
  },

  // FIX: DO NOT spread defaultTimes here — 'this' is undefined in object literals.
  // prayerTimes is initialized inside init() instead.
  prayerTimes: null,
  swRegistration: null,
  checkInterval: null,

  // ========== INIT ==========
  // Local-first: the device computes prayer times (adhan.js) and shows
  // notifications via the Service Worker on a schedule. This works offline and
  // needs no server. Web-push is layered on top as a *best-effort* subscription
  // so the server can deliver admin/broadcast messages — it never replaces the
  // local scheduler and never fires per-event self-broadcasts.
  async init() {
    dlog("🔔 Initializing Notification System v4.2 (local-first)...");

    // FIX: Initialize prayerTimes here where 'this' is valid
    if (!this.prayerTimes) {
      this.prayerTimes = { ...this.defaultTimes };
    }

    // Android app: wait until the real permission is known, so the first render is right.
    if (this.isNative) await window.NativeNotifications.ready;

    // Load device-only recordings before validating saved prayer selections.
    await window.ZadImports.ready;
    this.generateUserId();
    this.loadState();
    this._displayReady = true;
    window.addEventListener("langchange", () => this.syncPrayerDisplay());
    window.dispatchEvent(new Event("adhan:ready"));
    if (!this.isSupported) return;
    void this.isPlayApp; // record the Play-app launch referrer while it is present

    // Before any await: finding the location or the worker can take a while,
    // and the adhan from a tapped prayer notification should start at once.
    this.adhanFromNotification();

    // FIX: Attach to existing SW instead of re-registering (index.html already registers)
    // Android schedules locally, even if the web worker is still installing.
    if (!this.isNative) await this.attachServiceWorker();

    // Local scheduling is the source of truth — always compute times + run checks.
    await this.initLocalMode();

    // Android app: hand the next two weeks of alerts to the phone's alarm clock.
    this.syncNative();

    // Best-effort push subscription (additive; for server/admin broadcasts only).
    if (
      !this.isNative &&
      this.config.serverUrl &&
      this.swRegistration &&
      Notification.permission === "granted"
    ) {
      this.subscribeToPush().catch((err) =>
        console.warn("⚠️ Push subscribe skipped:", err.message),
      );
    }

    this.updateStreak();
    dlog("✅ Notification System ready");

    // Let UI pages (notifications.html) re-render once async init has real
    // data — they run their first render before prayer times are computed.
    try {
      window.dispatchEvent(new CustomEvent("notifications:ready"));
    } catch (e) {}

    // On the home page, offer to turn notifications on (see offerOnFirstUse).
    if (new URL("./", window.location.href).href === _APP_ROOT) {
      setTimeout(() => this.offerOnFirstUse(), this.OFFER_DELAY_MS);
    }
  },

  // Notifications are on by default in the app's settings, but the device
  // only shows them once the user allows it, and that takes their own tap on
  // a permission prompt (Android 13+ and every browser). On Android 12 and
  // older the Play app is usually allowed already and this never shows.
  // So, on the home page, ask once with the app's own window; «Allow» opens
  // the device's prompt. «Later» asks again after a week, two asks at most.
  OFFER_DELAY_MS: 5000,
  OFFER_AGAIN_MS: 7 * 24 * 3600 * 1000,
  OFFER_MAX: 2,
  async offerOnFirstUse() {
    try {
      if (!this.isSupported || Notification.permission !== 'default') return;
      if (!this.settings.enabled || typeof AppDialog === 'undefined') return;
      const count = this.state.offerCount || 0;
      if (count >= this.OFFER_MAX) return;
      if (Date.now() - (this.state.lastOffer || 0) < this.OFFER_AGAIN_MS) return;
      // Not over another window or sheet the user is busy with, such as the
      // language picker and the location window on a first visit: look again
      // a little later.
      const busy = 'dialog[open], .app-dlg-back, #i18nLangSheetWrap, ' +
        '.modal-overlay.active, .bottom-sheet.active, #sheetOverlay.active, #exitOverlay.active, ' +
        '#install-prompt.ip-open, .sc-overlay:not([hidden])';
      if (document.hidden || document.querySelector(busy)) {
        if ((this._offerTries = (this._offerTries || 0) + 1) < 12) {
          setTimeout(() => this.offerOnFirstUse(), this.OFFER_DELAY_MS);
        }
        return;
      }
      const tr = (k) => {
        const v = (typeof t === 'function') ? t(k) : k;
        return (v && v !== k) ? String(v).replace(/<[^>]*>/g, '').trim() : '';
      };
      const body = tr('notif_offer_body');
      if (!body) return; // dictionary not loaded: try on a later visit
      this.state.offerCount = count + 1;
      this.state.lastOffer = Date.now();
      this.saveState();
      const yes = await AppDialog.confirm(body, {
        title: tr('notif_offer_title'),
        ok: tr('notif_offer_allow'),
        cancel: tr('notif_offer_later'),
        icon: 'question'
      });
      if (yes) await this.enableNotifications();
    } catch (e) {
      console.warn('⚠️ Notification offer skipped:', e.message);
    }
  },

  // ========== SERVICE WORKER ==========
  // Attach to this app's own service worker (the one index.html registers).
  //
  // The origin (solimananas.github.io) also serves other apps, each with its
  // own service worker, and the Play app shares Chrome's storage with them.
  // The old code took getRegistrations()[0], which could be another app's
  // worker: the push subscription then belonged to that worker, so pushes
  // from our server reached a worker with no handler for them and were never
  // shown. It also registered '../sw.js' from the home page, a path outside
  // the app on a fresh install. Look the registration up by the app's scope.
  async attachServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    try {
      let reg = await navigator.serviceWorker.getRegistration(_APP_ROOT);
      if (!reg || reg.scope !== _APP_ROOT) {
        // Same script URL and scope index.html uses, so this never makes a second worker.
        reg = await navigator.serviceWorker.register(_APP_ROOT + 'sw.js', { scope: _APP_ROOT });
      }
      this.swRegistration = reg;

      try {
        const all = await navigator.serviceWorker.getRegistrations();
        this.otherWorkerScopes = all.map(r => r.scope).filter(s => s !== _APP_ROOT);
      } catch (e) { this.otherWorkerScopes = []; }

      // Wait for SW to be active and controlling
      await navigator.serviceWorker.ready;

      // Authoritative subscription state (clears a stale `true` if the user revoked it,
      // which would otherwise make the local scheduler wrongly defer to the server).
      // (The Android app's web view has no Push API: alerts there come from the phone itself.)
      const existingSub = this.swRegistration.pushManager
        ? await this.swRegistration.pushManager.getSubscription() : null;
      this.state.subscribed = !!existingSub;

      dlog('✅ SW attached, scope:', this.swRegistration.scope);
    } catch (err) {
      console.error('❌ SW attachment failed:', err);
      this.swRegistration = null;
    }
  },

  // ========== PUSH SUBSCRIPTION + SERVER SCHEDULE ==========
  // Subscribes this device and uploads a precomputed ~30-day notification schedule
  // so the server's cron can deliver prayer/azkar notifications even when the app
  // is fully closed. The server does no prayer-time math — it just fires what we
  // send it at the right moment (see server/cloudflare.js dispatchDue).
  async subscribeToPush(uploadOpts = {}) {
    if (!this.swRegistration) throw new Error('no service worker');

    const vapidKey = await this.getVapidKey();
    if (!vapidKey) throw new Error('no usable VAPID key (server unreachable, bundled fallback invalid)');
    const vapidKeyBytes = this.urlBase64ToUint8Array(vapidKey);

    let subscription = await this.swRegistration.pushManager.getSubscription();

    // A subscription bound to a different VAPID key is dead weight: the push
    // service rejects everything the server signs (403). Resubscribe cleanly.
    if (subscription && subscription.options && subscription.options.applicationServerKey) {
      const current = new Uint8Array(subscription.options.applicationServerKey);
      const matches = current.length === vapidKeyBytes.length &&
        current.every((b, i) => b === vapidKeyBytes[i]);
      if (!matches) {
        console.warn('⚠️ Existing push subscription uses a stale VAPID key — resubscribing');
        await subscription.unsubscribe().catch(() => {});
        subscription = null;
      }
    }

    if (!subscription) {
      subscription = await this.swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKeyBytes
      });
    }

    this.state.subscribed = true;
    this.settings.pushEnabled = true;
    this.saveState();
    return this.uploadSchedule(subscription, uploadOpts);
  },

  // Server key first (authoritative — it's the one the worker signs with),
  // bundled key as offline fallback. Either way the key must be a valid
  // uncompressed P-256 point (65 bytes, 0x04 prefix) or subscribe() throws.
  async getVapidKey() {
    try {
      const res = await fetch(`${this.config.serverUrl}/vapidPublicKey`);
      const data = await res.json();
      if (data && this.isValidVapidKey(data.key)) return data.key;
    } catch (e) { /* offline / server down — try the bundled key */ }
    return this.isValidVapidKey(this.config.vapidPublicKey) ? this.config.vapidPublicKey : null;
  },

  isValidVapidKey(key) {
    if (typeof key !== 'string' || !key) return false;
    try {
      const bytes = this.urlBase64ToUint8Array(key);
      return bytes.length === 65 && bytes[0] === 0x04;
    } catch (e) {
      return false;
    }
  },

  // How long an unchanged schedule is trusted before it is sent again. Every
  // upload is a write to the server's store, and this used to run on every
  // page load — a free storage plan allows only so many writes a day.
  RESEND_AFTER_MS: 20 * 3600 * 1000,

  // Push the current device's subscription + freshly built schedule to the server.
  // Safe to call anytime: no-op when there's no server / SW / active subscription.
  // opts.force sends even when nothing changed; opts.extraEvents are added to
  // the schedule (the background test). Returns { ok, events, skipped, error }.
  async uploadSchedule(subscription, opts = {}) {
    if (this.isNative) {
      this._syncNativeSoon();
      return { ok: true, native: true };
    }
    if (!this.config.serverUrl || !this.swRegistration)
      return { ok: false, error: "no_worker" };
    subscription =
      subscription || (await this.swRegistration.pushManager.getSubscription());
    if (!subscription) return { ok: false, error: "no_subscription" };

    const extra = Array.isArray(opts.extraEvents) ? opts.extraEvents : [];
    const schedule = this.buildSchedule().concat(extra);
    const sig = _hash(
      subscription.endpoint + "|" + JSON.stringify(this.scheduleContext()),
    );
    const fresh =
      Date.now() - (this.state.lastScheduleUpload || 0) < this.RESEND_AFTER_MS;
    if (
      !opts.force &&
      !extra.length &&
      sig === this.state.lastScheduleSig &&
      fresh
    ) {
      return { ok: true, events: this.state.lastScheduleCount, skipped: true };
    }

    try {
      const res = await fetch(`${this.config.serverUrl}/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription,
          userId: this.state.userId,
          tzOffset: new Date().getTimezoneOffset(),
          schedule,
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (result.success) {
        // Record what the server now holds — checkAndNotify only defers to the
        // server while this is fresh and non-empty (see serverScheduleActive).
        this.state.lastScheduleUpload = Date.now();
        this.state.lastScheduleCount = schedule.length - extra.length;
        this.state.lastScheduleSig = sig;
        this.state.lastUploadError = "";
        this.saveState();
        // Let the SW refresh this schedule from periodicsync while the app is closed.
        await this.persistScheduleContext();
        await this.registerPeriodicSync();
        dlog(`✅ Schedule uploaded to server (${schedule.length} events)`);
        return { ok: true, events: schedule.length };
      }
      this.state.lastUploadError = `HTTP ${res.status}${result.error ? " — " + result.error : ""}`;
      this.saveState();
      return { ok: false, error: this.state.lastUploadError };
    } catch (e) {
      console.warn("⚠️ Schedule upload failed:", e.message);
      this.state.lastUploadError = e.message || "network error";
      this.saveState();
      return { ok: false, error: this.state.lastUploadError };
    }
  },

  // End-to-end check of background delivery: sends the schedule with one
  // extra test event a minute ahead. The server's cron pushes it like any
  // prayer alert, so it arrives with the app closed only if every link works
  // (permission, this app's worker, the push subscription, the server).
  async testBackgroundPush(delaySeconds = 60) {
    if (!this.isSupported) return { ok: false, error: 'unsupported' };
    if (Notification.permission !== 'granted') return { ok: false, error: 'permission_' + Notification.permission };
    if (!this.swRegistration) await this.attachServiceWorker();
    if (!this.swRegistration) return { ok: false, error: 'no_worker' };
    const tr = (k, fb) => {
      const s = (typeof t === 'function') ? t(k) : k;
      return (s && s !== k) ? s.replace(/<[^>]*>/g, '').trim() : fb;
    };
    const at = Date.now() + delaySeconds * 1000;
    try {
      const res = await this.subscribeToPush({
        force: true,
        extraEvents: [{
          ts: at,
          tag: 'test-background',
          // Same form as the other alerts: an emoji, then the title.
          title: '✅ ' + tr('notif_bg_test_title', 'Zad Al-Muslim'),
          body: tr('notif_bg_test_body', 'Background notifications work ✅'),
          url: './pages/notifications.html'
        }]
      });
      return Object.assign({ at }, res);
    } catch (e) {
      return { ok: false, error: e.message || String(e) };
    }
  },

  // Everything that decides whether notifications can arrive on this device,
  // for the check card on the notifications page.
  async diagnose() {
    const r = {
      mode: this.isPlayApp ? 'play' :
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches ? 'pwa' : 'browser'),
      permission: ('Notification' in window) ? Notification.permission : 'unsupported',
      workerOk: false, workerScope: '', otherWorkers: this.otherWorkerScopes.slice(),
      subscription: false, pushHost: '',
      serverOk: false,
      lastUpload: this.state.lastScheduleUpload || 0,
      lastCount: this.state.lastScheduleCount || 0,
      lastError: this.state.lastUploadError || '',
      location: !!(localStorage.getItem('prayer_lat') && localStorage.getItem('prayer_lng')),
      enabled: !!this.settings.enabled,
      browser: ((navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] ? 'Chrome ' + navigator.userAgent.match(/Chrome\/(\d+)/)[1] : '') +
        ((navigator.userAgent.match(/Android (\d+)/) || [])[1] ? ' · Android ' + navigator.userAgent.match(/Android (\d+)/)[1] : '')
    };
    const reg = this.swRegistration;
    if (reg) {
      r.workerScope = reg.scope;
      r.workerOk = reg.scope === _APP_ROOT && !!reg.active;
      try {
        const sub = await reg.pushManager.getSubscription();
        r.subscription = !!sub;
        if (sub) r.pushHost = new URL(sub.endpoint).hostname;
      } catch (e) { /* push unsupported */ }
    }
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 6000);
      const res = await fetch(`${this.config.serverUrl}/vapidPublicKey`, { signal: ctl.signal, cache: 'no-store' });
      clearTimeout(timer);
      const data = await res.json().catch(() => null);
      r.serverOk = !!(data && this.isValidVapidKey(data.key));
    } catch (e) { r.serverOk = false; }
    return r;
  },

  // True while the server holds a usable schedule for this device: the last
  // upload succeeded, contained events, and hasn't outlived its horizon.
  // If this is false the local scheduler must keep firing — otherwise a failed
  // or empty upload silences notifications entirely.
  serverScheduleActive() {
    const SCHEDULE_HORIZON_MS = this.config.scheduleDays * 24 * 3600 * 1000;
    return (this.state.lastScheduleCount || 0) > 0 &&
           (Date.now() - (this.state.lastScheduleUpload || 0)) < SCHEDULE_HORIZON_MS;
  },

  // Snapshot of everything the schedule builder needs. Also persisted to the
  // push-ctx cache so the service worker can rebuild the schedule from
  // periodicsync while the app is closed (localStorage is page-only).
  scheduleContext() {
    const city = localStorage.getItem("userCity");
    const known =
      city && typeof cityCoordinatesMap !== "undefined"
        ? cityCoordinatesMap[city]
        : null;
    return {
      settings: this.settings,
      lat: localStorage.getItem("prayer_lat") || known?.lat,
      lng: localStorage.getItem("prayer_lng") || known?.lng,
      calcMethod: localStorage.getItem("calcMethod") || "UAE",
      prayerAdjustments:
        typeof PrayerService !== "undefined" ? PrayerService.adjustments() : {},
      asrMadhab:
        typeof PrayerService !== "undefined"
          ? PrayerService.asrName()
          : "shafi",
      quietHoursStart: this.config.quietHoursStart,
      quietHoursEnd: this.config.quietHoursEnd,
      preReminderMinutes: this.settings.preReminderMinutes,
      serverUrl: this.config.serverUrl,
      scheduleDays: this.config.scheduleDays,
      userId: this.state.userId,
    };
  },

  // Android app: give the phone's alarm clock the next two weeks of alerts (replacing the old
  // ones), so they arrive with the app closed. Nothing to do in a browser.
  _syncNativeSoon() {
    if (!this.isNative) return;
    clearTimeout(this._nativeSyncTimer);
    this._nativeSyncTimer = setTimeout(() => this.syncNative(), 600);
  },
  get displayPlugin() {
    const cap = window.Capacitor;
    return this.isNative &&
      cap?.getPlatform?.() === "android" &&
      cap.isPluginAvailable?.("ZadPrayerDisplay")
      ? cap.Plugins.ZadPrayerDisplay
      : null;
  },

  async syncPrayerDisplay() {
    if (!this._displayReady || !this.displayPlugin) return;
    try {
      const s = this.settings;
      const { lat, lng } = this.scheduleContext();
      const enabled = !!(
        s.enabled &&
        s.lockDisplay === true &&
        lat &&
        lng &&
        Notification.permission === "granted"
      );
      if (!enabled)
        return await this.displayPlugin.update({ options: { enabled: false } });
      const launcher = window.ZadLauncherPrayer;
      if (!launcher || !window.I18n || I18n.t("prayer_fajr") === "prayer_fajr")
        return;
      const labels = launcher.keys.map((key) => I18n.t("prayer_" + key));
      const schedule = launcher.snapshot({
        now: new Date(),
        lat: Number(lat),
        lng: Number(lng),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        lang: I18n.getLang(),
        city:
          s.lockCity === true
            ? localStorage.getItem("current_location_name")
            : "",
        labels,
        upcoming: labels,
        calculate: PrayerService.times,
        formatTime: (day) => day.toTimeString().slice(0, 5),
        formatHijri: () => "",
      });
      await this.displayPlugin.update({
        options: {
          enabled,
          title: I18n.t("lock_title"),
          countdown: s.lockCountdown !== false,
          highlight: s.lockHighlight !== false,
          city: s.lockCity === true,
          schedule,
        },
      });
    } catch (error) {
      console.warn("Prayer display update failed", error);
    }
  },

  async syncNative() {
    if (!this.isNative) return { ok: false, reason: "not_native" };
    const nn = window.NativeNotifications;
    this.syncPrayerDisplay();
    const events =
      this.settings.enabled && this.hasLocation()
        ? this.buildSchedule(nn.horizonDays)
        : [];
    return nn.sync(events, {
      adhan: !!this.settings.adhan,
      duaVoice: this.settings.duaVoice,
      adhanVoices: this.settings.adhanVoices,
    });
  },

  // Build absolute-time notification events for the next `days` days.
  // Delegates to the shared builder (js/schedule-builder.js) — the same code
  // the service worker runs on periodicsync. Returns [] if we can't compute
  // prayers (no location / adhan.js missing) — the server then has nothing to fire.
  buildSchedule(days = this.config.scheduleDays) {
    if (typeof buildNotificationSchedule !== 'function') return [];
    return buildNotificationSchedule(this.scheduleContext(), days);
  },

  // Persist the schedule context where the SW can read it (Cache API is the
  // only storage both contexts share without IDB ceremony).
  async persistScheduleContext() {
    try {
      const cache = await caches.open("push-ctx-v1");
      await cache.put(
        new URL("__push-ctx", _APP_ROOT).href,
        new Response(JSON.stringify(this.scheduleContext()), {
          headers: { "Content-Type": "application/json" },
        }),
      );
    } catch (e) {
      /* cache unavailable — periodicsync refresh just won't run */
    }
  },

  // Ask the browser to wake the SW ~daily so it can re-upload a fresh
  // schedule even if the user never opens the app (closes the "pushes stop
  // after 7 days" gap). Chromium-only; silently unsupported elsewhere.
  async registerPeriodicSync() {
    try {
      if (!this.swRegistration || !('periodicSync' in this.swRegistration)) return;
      const status = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (status.state !== 'granted') return;
      await this.swRegistration.periodicSync.register('refresh-push-schedule', {
        minInterval: 24 * 60 * 60 * 1000
      });
      dlog('🔄 Periodic schedule refresh registered');
    } catch (e) { /* permission API or registration unsupported — fine */ }
  },

  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const output = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) output[i] = rawData.charCodeAt(i);
    return output;
  },

  // ========== LOCAL MODE ==========
  async initLocalMode() {
    dlog('📱 Local notification mode active');

    // Do NOT request permission here — this runs on every page load (e.g. the
    // home page) with no user gesture, and browsers auto-suppress /
    // permanently embargo non-gesture prompts. showNotification() below
    // already no-ops until permission is 'granted', so it's safe to skip the
    // prompt entirely; call NotificationSystem.enableNotifications() from a
    // real button click (see pages/notifications.html) to ask for it.

    await this.initAutoPrayerTimes();
    this._timesDate = new Date().toDateString(); // times are fresh for today; skip the first-tick recompute
    this.scheduleChecks();
  },

  // Gesture-gated permission request — call this ONLY from a click/tap
  // handler (e.g. the "enable notifications" toggle). Returns the resulting
  // Notification.permission value.
  async enableNotifications() {
    if (!this.isSupported) return 'unsupported';
    if (Notification.permission === 'default') {
      await Notification.requestPermission();
    }
    if (Notification.permission === 'granted') {
      // Allowing is the user's way of turning notifications on, so the
      // schedule sent below already counts them as enabled.
      if (!this.settings.enabled) {
        this.settings.enabled = true;
        this.saveState();
      }
      // Android app: schedule at once (the web view holds its timers while Android's own
      // permission window is open, so a short delay here could slip).
      if (this.isNative) this.syncNative();
      // Mirror init()'s best-effort push subscribe now that we're allowed to.
      if (!this.isNative && this.config.serverUrl && this.swRegistration) {
        this.subscribeToPush().catch(err => console.warn('⚠️ Push subscribe skipped:', err.message));
      }
    }
    return Notification.permission;
  },

  // ========== PRAYER TIMES ==========
  async initAutoPrayerTimes() {
    // Android app: the first version's data may bring the location with it (js/native-transfer.js).
    if (window.ZadTransfer) await window.ZadTransfer.settled;
    // FIX: First try lat/lng already stored by index.html (prayer_lat, prayer_lng)
    const storedLat = localStorage.getItem('prayer_lat');
    const storedLng = localStorage.getItem('prayer_lng');

    if (storedLat && storedLng) {
      await this.fetchPrayerTimesByCoords(parseFloat(storedLat), parseFloat(storedLng));
      return;
    }

    // Try geolocation if autoLocation is enabled
    if (this.settings.autoLocation && navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 6000 })
        );
        // Round to ~1 km: plenty for prayer times, much less of a fingerprint
        const lat = +pos.coords.latitude.toFixed(2);
        const lon = +pos.coords.longitude.toFixed(2);
        localStorage.setItem('prayer_lat', lat);
        localStorage.setItem('prayer_lng', lon);
        await this.fetchPrayerTimesByCoords(lat, lon);
        return;
      } catch (e) {
        console.warn('⚠️ Geolocation failed:', e.message);
      }
    }

    // Final fallback: cached city, or Cairo/Egypt
    const city = localStorage.getItem('userCity') || 'Cairo';
    const country = localStorage.getItem('userCountry') || 'Egypt';
    await this.fetchPrayerTimesByCity(city, country);
  },

  // Use adhan.js library (same as index.html) for consistent prayer times
  // Single source of truth for the calculation method: js/prayer-service.js
  // (madhab already set there).
  getAdhanMethod() {
    if (typeof adhan === 'undefined' || typeof PrayerService === 'undefined') return null;
    return PrayerService.method();
  },

  async fetchPrayerTimesByCoords(lat, lng) {
    try {
      const calcMethod = this.getAdhanMethod();
      if (!calcMethod) throw new Error("adhan.js not loaded");
      const now = new Date();
      const pt = PrayerService.times(lat, lng, now);
      this.parseAdhanTimes(pt);
      dlog("✅ Prayer times calculated via adhan.js (coords)");
    } catch (err) {
      console.warn("⚠️ fetchPrayerTimesByCoords failed:", err.message);
      const saved = localStorage.getItem("prayerTimes");
      if (saved) {
        try {
          this.prayerTimes = { ...this.defaultTimes, ...JSON.parse(saved) };
        } catch (e) {}
      }
    }
  },

  async fetchPrayerTimesByCity(city, country) {
    try {
      const calcMethod = this.getAdhanMethod();
      if (!calcMethod) throw new Error("adhan.js not loaded");
      // Look the city up in the bundled cities database when available;
      // otherwise fall back to Cairo (matches the declared default city).
      const known =
        (typeof cityCoordinatesMap !== "undefined" &&
          cityCoordinatesMap[city]) ||
        null;
      const coords = known
        ? new adhan.Coordinates(known.lat, known.lng)
        : new adhan.Coordinates(30.0444, 31.2357);
      const now = new Date();
      const pt = PrayerService.times(coords.latitude, coords.longitude, now);
      this.parseAdhanTimes(pt);
      dlog(
        `✅ Prayer times calculated via adhan.js (${known ? "city: " + city : "Cairo fallback"})`,
      );
    } catch (err) {
      console.warn("⚠️ fetchPrayerTimesByCity failed:", err.message);
    }
  },

  async fetchPrayerTimes(city, country) {
    await this.fetchPrayerTimesByCity(city, country);
  },

  parseAdhanTimes(pt) {
    this.prayerTimes = {
      fajr:    { hour: pt.fajr.getHours(),    minute: pt.fajr.getMinutes(),    name: 'الفجر' },
      dhuhr:   { hour: pt.dhuhr.getHours(),   minute: pt.dhuhr.getMinutes(),   name: 'الظهر' },
      asr:     { hour: pt.asr.getHours(),     minute: pt.asr.getMinutes(),     name: 'العصر' },
      maghrib: { hour: pt.maghrib.getHours(), minute: pt.maghrib.getMinutes(), name: 'المغرب' },
      isha:    { hour: pt.isha.getHours(),    minute: pt.isha.getMinutes(),    name: 'العشاء' }
    };
    localStorage.setItem('prayerTimes', JSON.stringify(this.prayerTimes));
  },

  // ========== STATE ==========
  // Settings schema version — bumped to auto-fix corrupted localStorage from older buggy versions
  SETTINGS_VERSION: 2,

  generateUserId() {
    let id = localStorage.getItem('notificationUserId');
    if (!id) {
      id = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      localStorage.setItem('notificationUserId', id);
    }
    this.state.userId = id;
  },

  loadState() {
    try {
      const savedSettings = localStorage.getItem("notificationSettings");
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        // Version 1 (no _version field) may have corrupted enabled=false
        // Reset to true so scheduled notifications work again
        if (!parsed._version) {
          parsed.enabled = true;
          parsed._version = this.SETTINGS_VERSION;
        }
        const minutes = parsed.preReminderMinutes;
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 60)
          delete parsed.preReminderMinutes;
        if (!["shaarawi", "mishary"].includes(parsed.duaVoice))
          parsed.duaVoice = "off";
        parsed.adhanVoices = window.ZadAdhans.clean(parsed.adhanVoices);
        const post = {};
        for (const key of ["fajr", "dhuhr", "asr", "maghrib", "isha"]) {
          const delay = parsed.postMinutes?.[key];
          if (Number.isInteger(delay) && delay > 0 && delay <= 60)
            post[key] = delay;
        }
        this.settings = { ...this.settings, ...parsed, postMinutes: post };
      }

      const savedTimes = localStorage.getItem("prayerTimes");
      if (savedTimes) {
        this.prayerTimes = { ...this.defaultTimes, ...JSON.parse(savedTimes) };
      }

      const savedState = localStorage.getItem("notificationState");
      if (savedState) {
        this.state = { ...this.state, ...JSON.parse(savedState) };
      }
    } catch (e) {
      console.warn("⚠️ Failed to load state, starting fresh:", e);
    }
  },

  saveState() {
    const settingsToSave = { ...this.settings, _version: this.SETTINGS_VERSION };
    localStorage.setItem('notificationSettings', JSON.stringify(settingsToSave));
    localStorage.setItem('notificationState', JSON.stringify(this.state));
  },

  // ========== SHOW NOTIFICATION ==========
  async showNotification(title, options = {}) {
    this._lastError = null;

    if (options.forceEnable) {
      if (Notification.permission !== 'granted') { dlog('🔕 Notification permission not granted'); this._lastError = 'permission_denied'; return false; }
    } else {
      if (!this.settings.enabled) { dlog('🔇 Notifications disabled in settings'); this._lastError = 'settings_disabled'; return false; }
      if (this.isQuietHours() && !options.forceQuiet) { dlog('🌙 Quiet hours active, notification blocked'); this._lastError = 'quiet_hours'; return false; }
      if (Notification.permission !== 'granted') { dlog('🔕 Notification permission not granted'); this._lastError = 'permission_denied'; return false; }
    }

    if (this.isNative) {
      try { await window.NativeNotifications.showNow(title, options); return true; }
      catch (e) { this._lastError = e && e.message; return false; }
    }

    // Only use fields supported by both SW showNotification and Notification constructor
    const notifOptions = {
      body: options.body || '',
      icon: options.icon || _assetUrl('icons/icon-192.png'),
      badge: options.badge || _assetUrl('icons/badge-96.png'),
      tag: options.tag || 'zad-muslim',
      data: options.data || { url: _assetUrl('index.html') },
      vibrate: options.vibrate || [200, 100, 200],
    };

    let swError = null;

    try {
      const reg = this.swRegistration || await navigator.serviceWorker.ready;
      if (!reg) throw new Error('لا يوجد Service Worker مسجل');
      this.swRegistration = reg;

      // Wait for an active, activated worker. `navigator.serviceWorker.ready`
      // guarantees this eventually, but there can be a brief race where the
      // registration exists with no active worker yet. Retry a few times
      // before giving up.
      for (let attempt = 0; attempt < 30; attempt++) {
        if (reg.active && reg.active.state === 'activated') break;
        await new Promise(r => setTimeout(r, 100));
      }

      if (reg.active) {
        await reg.showNotification(title, notifOptions);
        dlog('🔔 Notification sent via SW:', title);
        return true;
      }
      throw new Error('لا يوجد Service Worker نشط');
    } catch (err) {
      swError = err.message;
      console.warn('⚠️ SW notification failed:', err.message);

      // Fallback: use the Notification constructor with only the subset of
      // properties it actually supports.  Properties like badge, renotify,
      // actions, and vibrate are SW-only — passing them to new Notification()
      // throws "Illegal constructor" in some browser contexts.
      try {
        const safeOptions = { body: notifOptions.body, icon: notifOptions.icon };
        const n = new Notification(title, safeOptions);
        dlog('🔔 Notification sent via Notification API:', title);
        setTimeout(() => n.close(), 5000);
        return true;
      } catch (e2) {
        console.error('❌ All notification methods failed:', e2);
        this._lastError = swError;
        return false;
      }
    }
  },

  // ========== QUIET HOURS ==========
  isQuietHours() {
    if (!this.settings.quietHours) return false;
    const h = new Date().getHours();
    return h >= this.config.quietHoursStart || h < this.config.quietHoursEnd;
  },

  // ========== CONTEXT HELPERS ==========
  getContext() {
    const now = new Date();
    const h = now.getHours();
    return {
      isFriday:  now.getDay() === 5,
      isRamadan: now.getMonth() === 3 || now.getMonth() === 4,
      isMorning: h >= 4 && h < 8,
      isEvening: h >= 15 && h < 18
    };
  },

  // ========== TRIGGER ENGINE ==========
  shouldTrigger(key) {
    return this.state.triggers[key] !== new Date().toDateString();
  },

  markTriggered(key) {
    this.state.triggers[key] = new Date().toDateString();
    this.saveState();
  },

  shouldTriggerOccurrence(key, ts) {
    const previous = this.state.triggers[key];
    return previous !== ts && previous !== new Date(ts).toDateString();
  },

  markTriggeredOccurrence(key, ts) {
    this.state.triggers[key] = ts;
    this.saveState();
  },

  // ========== SCHEDULING ==========
  // How many minutes after a scheduled moment we'll still fire it. The check
  // runs every 30s, so a small grace window absorbs ticks that land slightly
  // late or brief device sleeps — without re-firing prayers from earlier today.
  GRACE_MINUTES: 2,

  scheduleChecks() {
    if (this.checkInterval) clearInterval(this.checkInterval);
    this.checkInterval = setInterval(() => this.checkAndNotify(), 30000); // every 30s
    this.checkAndNotify(); // run immediately on init
  },

  // True when the user has chosen a location (saved coordinates, or a saved
  // city the bundled database knows). Without one the times are only a Cairo
  // placeholder, so prayer alerts and the adhan must not fire from them.
  hasLocation() {
    try {
      if (localStorage.getItem('prayer_lat') && localStorage.getItem('prayer_lng')) return true;
      const city = localStorage.getItem('userCity');
      return !!(city && typeof cityCoordinatesMap !== 'undefined' && cityCoordinatesMap[city]);
    } catch (e) { return false; }
  },

  // True when `currentTime` is within [start, start + GRACE] minutes.
  _withinWindow(currentTime, start) {
    return currentTime >= start && currentTime <= start + this.GRACE_MINUTES;
  },

  async checkAndNotify() {
    if (!this.settings.enabled) return;

    const now = new Date();
    const today = now.toDateString();

    // Recompute prayer times when the day rolls over (e.g. app left open overnight).
    if (this._timesDate !== today) {
      this._timesDate = today;
      await this.refreshPrayerTimes();
    }

    const currentTime = now.getHours() * 60 + now.getMinutes();
    const ctx = this.getContext();

    // When subscribed to push AND the server actually holds a fresh schedule,
    // the server's cron owns prayer/azkar/Kahf delivery (it works in the
    // background too) — skip them locally to avoid duplicates. If the upload
    // failed or expired, local delivery takes over. Streak reminders always
    // stay local: the server can't know today's activity.
    const pushActive =
      this.isNative ||
      (this.state.subscribed &&
        this.settings.pushEnabled &&
        this.serverScheduleActive());

    // Prayer time notifications (only for a chosen location, never for the
    // Cairo placeholder times)
    const located = this.hasLocation();
    if (located && !this.isNative && this.settings.prayerTimes) {
      const since = now.getTime() - (this.GRACE_MINUTES + 1) * 60000;
      const events = buildNotificationSchedule(
        this.scheduleContext(),
        1,
        since,
        now.getTime(),
      );
      if (!pushActive) this.checkPrayerTimes(events, now);
      // The open web page owns playback even when Web Push owns alert delivery.
      // Android's alarm sound already plays the Adhan.
      this.checkAdhan(events);
    }

    // Morning azkar reminder (4–8 AM)
    if (
      !pushActive &&
      this.settings.azkarMorning &&
      ctx.isMorning &&
      this.shouldTrigger("azkar-morning")
    ) {
      this.showNotification("🌅 أذكار الصباح", {
        body: "اللهم بك أصبحنا — ابدأ يومك بالأذكار",
        tag: "azkar-morning",
        data: {
          url: _assetUrl("pages/azkar.html?type=morning"),
          type: "azkar",
        },
      });
      this.markTriggered("azkar-morning");
    }

    // Evening azkar reminder (3–6 PM)
    if (
      !pushActive &&
      this.settings.azkarEvening &&
      ctx.isEvening &&
      this.shouldTrigger("azkar-evening")
    ) {
      this.showNotification("🌙 أذكار المساء", {
        body: "اللهم بك أمسينا — اختتم يومك بالأذكار",
        tag: "azkar-evening",
        data: { url: _assetUrl("pages/azkar.html?type=night"), type: "azkar" },
      });
      this.markTriggered("azkar-evening");
    }

    // Friday Kahf reminder (6–10 AM on Friday)
    if (
      !pushActive &&
      this.settings.fridayKahf &&
      ctx.isFriday &&
      now.getHours() >= 6 &&
      now.getHours() < 10 &&
      this.shouldTrigger("friday-kahf")
    ) {
      this.showNotification("🕋 يوم الجمعة المبارك", {
        body: "لا تنسَ قراءة سورة الكهف اليوم",
        tag: "friday-kahf",
        data: { url: _assetUrl("pages/quran.html?surah=18"), type: "kahf" },
      });
      this.markTriggered("friday-kahf");
    }

    // Streak reminder (after 8 PM if not active today)
    if (
      this.settings.streakReminders &&
      now.getHours() >= 20 &&
      this.state.lastActive !== today &&
      this.shouldTrigger("streak-reminder")
    ) {
      this.showNotification("🔥 حافظ على استمراريتك!", {
        body: `لديك ${this.state.streak} يوم متتالي — لا تكسر السلسلة`,
        tag: "streak-reminder",
        data: { url: _assetUrl("index.html"), type: "default" },
      });
      this.markTriggered("streak-reminder");
    }
  },

  checkPrayerTimes(events, now) {
    for (let e of events) {
      if (!/^(prayer|pre|post)-/.test(e.tag)) continue;
      const prayer = e.tag.startsWith("prayer-");
      const key = prayer ? e.tag.slice(7) : e.tag;
      if (!this.shouldTriggerOccurrence(key, e.ts)) continue;
      // Never deliver a late pre-reminder after the corresponding prayer.
      if (e.tag.startsWith("pre-")) {
        const prayerTs = e.ts + this.settings.preReminderMinutes * 60000;
        if (prayerTs <= now.getTime()) continue;
        const remaining = Math.ceil((prayerTs - now.getTime()) / 60000);
        e = {
          ...e,
          body: e.body.replace(/بعد \d+ د$/, "بعد " + remaining + " د"),
        };
      }
      this.showNotification(e.title, {
        body: e.body,
        tag: e.tag,
        forceQuiet: prayer,
        data: { url: _assetUrl("index.html"), type: e.tag },
      });
      this.markTriggeredOccurrence(key, e.ts);
    }
  },

  // ========== ADHAN ==========
  // assets/azan.mp3 plays at prayer time while the app is open, and when a
  // prayer notification is tapped soon after the prayer (the service worker
  // adds ?adhan=<prayer>&at=<when shown> to the link). A web notification
  // can't carry its own sound, so with the app closed only the notification
  // shows. A bar at the bottom stops it; if the browser won't start sound
  // without a tap, the same bar offers a play button.
  ADHAN_SRC: 'assets/azan.mp3',
  ADHAN_TAP_WINDOW_MS: 10 * 60 * 1000,   // a tap later than this opens the app quietly

  checkAdhan(events) {
    if (!this.settings.adhan || !this.settings.prayerTimes) return;
    for (const e of events) {
      if (!e.tag.startsWith("prayer-")) continue;
      const key = e.tag.slice(7);
      if (!this.shouldTriggerOccurrence("adhan-" + key, e.ts)) continue;
      this.markTriggeredOccurrence("adhan-" + key, e.ts);
      this.playAdhan(key);
    }
  },

  // Called once on load: plays the adhan when the page was opened from a
  // prayer notification shown less than ADHAN_TAP_WINDOW_MS ago.
  adhanFromNotification() {
    if (this.isNative) return;
    let url;
    try {
      url = new URL(window.location.href);
    } catch (e) {
      return;
    }
    const key = url.searchParams.get("adhan");
    if (!key) return;
    const at = Number(url.searchParams.get("at")) || 0;
    url.searchParams.delete("adhan");
    url.searchParams.delete("at");
    try {
      history.replaceState(
        history.state,
        "",
        url.pathname + url.search + url.hash,
      );
    } catch (e) {}
    if (
      !this.settings.adhan ||
      !this.hasLocation() ||
      !this.prayerTimes ||
      !this.prayerTimes[key]
    )
      return;
    if (!at || Date.now() - at > this.ADHAN_TAP_WINDOW_MS) return;
    const events = buildNotificationSchedule(
      this.scheduleContext(),
      1,
      at - this.ADHAN_TAP_WINDOW_MS,
      Date.now(),
    );
    const event = events.filter((e) => e.tag === "prayer-" + key).at(-1);
    if (!event || !this.shouldTriggerOccurrence("adhan-" + key, event.ts))
      return;
    this.markTriggeredOccurrence("adhan-" + key, event.ts);
    this.playAdhan(key);
  },

  _adhanText(k, params) {
    if (typeof t !== 'function') return '';
    const v = t(k, params || {});
    return (v && v !== k) ? String(v).replace(/<[^>]*>/g, '').trim() : '';
  },

  _prayerLabel(key) {
    return this._adhanText(`prayer_${key}`) ||
      (this.prayerTimes && this.prayerTimes[key] && this.prayerTimes[key].name) || '';
  },

  duaSource() {
    const voice = this.settings.duaVoice;
    return this.settings.adhan && ["shaarawi", "mishary"].includes(voice)
      ? _assetUrl("assets/dua_" + voice + ".mp3")
      : "";
  },

  adhanSource(key) {
    const track = window.ZadAdhans.resolve(this.settings.adhanVoices, key);
    return track?.local ? track.src : _assetUrl(track?.src || this.ADHAN_SRC);
  },

  async playAdhan(key) {
    window.ZadAdhanPicker?.stop();
    this.stopAdhan();
    document.getElementById("duaPreview")?.pause();
    document.getElementById("adhanPreview")?.pause();
    document.querySelectorAll("#importedList audio").forEach((a) => a.pause());
    const source = this.adhanSource(key);
    let canFallback = source !== _assetUrl(this.ADHAN_SRC);
    const audio = new Audio(source);
    audio.preload = "auto";
    // Reuse the authorized media element. A stop, error or replacement never
    // starts the Dua, even if an old ended event arrives after cancellation.
    let voice = "";
    audio.addEventListener("ended", () => {
      if (this._adhanAudio !== audio) return;
      const src = this.duaSource();
      if (voice || !src || !this.settings.enabled) return this.stopAdhan();
      voice = this.settings.duaVoice;
      audio.src = src;
      this._playAdhanPart(audio, key, voice);
    });
    audio.addEventListener("error", () => {
      if (this._adhanAudio !== audio) return;
      if (!canFallback || voice) return this.stopAdhan();
      canFallback = false;
      audio.src = _assetUrl(this.ADHAN_SRC);
      this._playAdhanPart(audio, key, "");
    });
    this._adhanAudio = audio;
    return this._playAdhanPart(audio, key, "");
  },

  async _playAdhanPart(audio, key, voice) {
    this._showAdhanBar(key, false, voice);
    try {
      await audio.play();
      if (this._adhanAudio !== audio) return;
      if ("mediaSession" in navigator && typeof MediaMetadata === "function") {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: voice
            ? this._adhanText("adhan_dua")
            : this._adhanText("adhan_bar_title", {
                prayer: this._prayerLabel(key),
              }) || "الأذان",
          artist: voice
            ? this._adhanText("dua_" + voice)
            : this._adhanText("app_name") || "زاد المسلم",
          artwork: [
            {
              src: _assetUrl("icons/icon-192.png"),
              sizes: "192x192",
              type: "image/png",
            },
          ],
        });
      }
    } catch (err) {
      // Sound needs a tap first (autoplay rules): the bar now offers a play button.
      dlog("🔇 Adhan autoplay blocked:", err && err.message);
      if (this._adhanAudio === audio) this._showAdhanBar(key, true, voice);
    }
  },

  stopAdhan() {
    const audio = this._adhanAudio;
    this._adhanAudio = null;
    if (audio) {
      try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {}
    }
    const bar = document.getElementById('adhanBar');
    if (bar) bar.remove();
  },

  _showAdhanBar(key, needsTap, voice) {
    if (!document.body) return;
    if (!document.getElementById("adhanBarStyle")) {
      const st = document.createElement("style");
      st.id = "adhanBarStyle";
      st.textContent =
        "#adhanBar{position:fixed;left:50%;transform:translateX(-50%);" +
        "bottom:calc(84px + var(--zad-safe-bottom, env(safe-area-inset-bottom,0px)));z-index:100000;" +
        "display:flex;align-items:center;gap:clamp(6px,2vw,12px);" +
        "box-sizing:border-box;width:min(calc(100vw - 24px),400px);" +
        "padding:10px 10px 10px 16px;border-radius:18px;font-family:inherit;" +
        "background:rgba(15,23,42,.92);color:#fff;border:1px solid rgba(212,175,55,.55);" +
        "box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}" +
        "#adhanBar .ab-text{flex:1;min-width:0;font-size:15px;font-weight:700;line-height:1.35}" +
        "#adhanBar .ab-sub{display:block;font-size:12px;font-weight:400;opacity:.8}" +
        "#adhanBar button{flex-shrink:0;min-height:44px;min-width:44px;padding:0 12px;border-radius:14px;border:0;" +
        "font:inherit;font-weight:700;font-size:14px;cursor:pointer}" +
        "#adhanBar .ab-main{background:#d4af37;color:#1a1a1a}" +
        "#adhanBar .ab-close{background:rgba(255,255,255,.14);color:#fff;padding:0 12px}" +
        '[data-theme="light"] #adhanBar,[data-theme="sepia"] #adhanBar{background:rgba(255,255,255,.96);color:#1f2937}' +
        '[data-theme="light"] #adhanBar .ab-close,[data-theme="sepia"] #adhanBar .ab-close{background:rgba(0,0,0,.08);color:#1f2937}';
      document.head.appendChild(st);
    }
    let bar = document.getElementById("adhanBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "adhanBar";
      bar.setAttribute("role", "status");
      document.body.appendChild(bar);
    }
    bar.textContent = "";
    const prayer = this._prayerLabel(key);
    const text = document.createElement("div");
    text.className = "ab-text";
    text.textContent = voice
      ? this._adhanText("adhan_dua") || "دعاء الوسيلة بعد الأذان"
      : "🕌 " +
        (this._adhanText("adhan_bar_title", { prayer }) || `أذان ${prayer}`);
    if (voice || needsTap) {
      const sub = document.createElement("span");
      sub.className = "ab-sub";
      sub.textContent = voice
        ? this._adhanText("dua_" + voice)
        : this._adhanText("adhan_bar_tap") || "اضغط للاستماع إلى الأذان";
      text.appendChild(sub);
    }
    const main = document.createElement("button");
    main.type = "button";
    main.className = "ab-main";
    bar.appendChild(text);
    bar.appendChild(main);
    if (needsTap) {
      main.textContent = "▶ " + (this._adhanText("adhan_bar_play") || "استماع");
      main.addEventListener("click", () => {
        const a = this._adhanAudio;
        if (!a) return;
        this._playAdhanPart(a, key, voice);
      });
      const close = document.createElement("button");
      close.type = "button";
      close.className = "ab-close";
      close.textContent = "✕";
      close.setAttribute(
        "aria-label",
        this._adhanText("adhan_bar_stop") || "إيقاف",
      );
      close.addEventListener("click", () => this.stopAdhan());
      bar.appendChild(close);
    } else {
      main.textContent = "■ " + (this._adhanText("adhan_bar_stop") || "إيقاف");
      main.addEventListener("click", () => this.stopAdhan());
    }
  },

  // ========== STREAK ==========
  updateStreak() {
    const today = new Date().toDateString();
    if (this.state.lastActive === today) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (this.state.lastActive === yesterday.toDateString()) {
      this.state.streak = (this.state.streak || 0) + 1;
    } else {
      this.state.streak = this.state.lastActive ? 1 : (this.state.streak || 1);
    }

    this.state.lastActive = today;
    this.saveState();
  },

  // ========== PUBLIC API ==========
  toggleSetting(key, value) {
    if (key in this.settings) {
      if (
        this._adhanAudio &&
        (key === "duaVoice" || (["enabled", "adhan"].includes(key) && !value))
      ) {
        this.stopAdhan();
      }
      this.settings[key] = value;
      this.saveState();
      if (key.startsWith("lock")) {
        this.syncPrayerDisplay();
        return;
      }
      if (key === "enabled") this.syncPrayerDisplay();
      dlog(`🔧 Setting '${key}' → ${value}`);
      // Settings change what should be pushed — refresh the server's schedule.
      this.uploadSchedule();
    }
  },

  // FIX: Prefer prayer_lat/prayer_lng (index.html coords) over city names
  async refreshPrayerTimes() {
    const lat = localStorage.getItem('prayer_lat');
    const lng = localStorage.getItem('prayer_lng');

    if (lat && lng) {
      await this.fetchPrayerTimesByCoords(parseFloat(lat), parseFloat(lng));
    } else {
      const city = localStorage.getItem('userCity') || 'Cairo';
      const country = localStorage.getItem('userCountry') || 'Egypt';
      await this.fetchPrayerTimesByCity(city, country);
    }
    // New times/location → re-upload the schedule so background push stays accurate.
    this.uploadSchedule();
  },

  // ========== DEBUG ==========
  async checkStatus() {
    const status = {
      supported:    this.isSupported,
      permission:   Notification.permission,
      swRegistered: !!this.swRegistration,
      subscribed:   this.state.subscribed,
      pushEnabled:  this.settings.pushEnabled,
      prayerTimes:  this.prayerTimes,
      settings:     this.settings,
      streak:       this.state.streak,
      coords:       {
        lat: localStorage.getItem('prayer_lat'),
        lng: localStorage.getItem('prayer_lng')
      }
    };
    console.table(status);
    return status;
  },

  // Local test only — never hits the server's broadcast endpoint (which would
  // notify every subscribed device, not just this one).
  testPush() {
    return this.showNotification('🧪 اختبار الإشعارات', {
      body: 'نظام الإشعارات يعمل بكفاءة! ✅',
      tag: 'test',
      forceEnable: true,
      forceQuiet: true,
      data: { url: _assetUrl('index.html'), type: 'test' }
    });
  }
};

// ========== AUTO INIT ==========
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => NotificationSystem.init());
} else {
  NotificationSystem.init();
}

// ========== DEBUG CONSOLE API ==========
window.NotificationDebug = {
  status:   () => NotificationSystem.checkStatus(),
  test:     () => NotificationSystem.testPush(),
  times:    () => NotificationSystem.prayerTimes,
  settings: () => NotificationSystem.settings,
  state:    () => NotificationSystem.state
};
