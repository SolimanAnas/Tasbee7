/* Home-only, optional review invitation. No review is collected in the app. */
(() => {
  "use strict";
  const KEY = "zad.review-invitation.v1";
  const DAY = 86400000;
  const COOLDOWN = 30 * DAY;
  const SESSION_GAP = 30 * 60 * 1000;
  const FOREGROUND_MS = 45000;
  const PLAY_URL =
    "https://play.google.com/store/apps/details?id=io.github.solimananas.twa";

  // Title, description, official store action, later, close. The stars are
  // decorative: actual rating and review happen exclusively in Google Play.
  const COPY = {
    ar: [
      "قيّم زاد المسلم",
      "شارك تجربتك على Google Play",
      "قيّم التطبيق",
      "لاحقًا",
      "إغلاق",
    ],
    en: [
      "Rate Zad Al-Muslim",
      "Share your experience on Google Play",
      "Rate on Google Play",
      "Later",
      "Close",
    ],
    ckb: [
      "هەڵسەنگاندنی زاد المسلم",
      "ئەزموونی خۆت لە Google Play هاوبەش بکە",
      "هەڵسەنگاندن",
      "دواتر",
      "داخستن",
    ],
    tr: [
      "Zad Al-Muslim’i puanla",
      "Deneyimini Google Play’de paylaş",
      "Google Play’de puanla",
      "Daha sonra",
      "Kapat",
    ],
    ur: [
      "زاد المسلم کی درجہ بندی کریں",
      "Google Play پر اپنا تجربہ شیئر کریں",
      "درجہ بندی کریں",
      "بعد میں",
      "بند کریں",
    ],
    hi: [
      "ज़ाद अल-मुस्लिम को रेट करें",
      "Google Play पर अपना अनुभव साझा करें",
      "ऐप को रेट करें",
      "बाद में",
      "बंद करें",
    ],
    bn: [
      "জাদ আল-মুসলিমকে রেটিং দিন",
      "Google Play-তে আপনার অভিজ্ঞতা জানান",
      "অ্যাপকে রেটিং দিন",
      "পরে",
      "বন্ধ করুন",
    ],
    id: [
      "Beri nilai Zad Al-Muslim",
      "Bagikan pengalaman Anda di Google Play",
      "Beri nilai aplikasi",
      "Nanti",
      "Tutup",
    ],
    fr: [
      "Évaluez Zad Al-Muslim",
      "Partagez votre expérience sur Google Play",
      "Évaluer sur Google Play",
      "Plus tard",
      "Fermer",
    ],
    es: [
      "Valora Zad Al-Muslim",
      "Comparte tu experiencia en Google Play",
      "Valorar en Google Play",
      "Más tarde",
      "Cerrar",
    ],
    ml: [
      "സാദ് അൽ മുസ്‌ലിമിനെ വിലയിരുത്തുക",
      "Google Play-ൽ നിങ്ങളുടെ അനുഭവം പങ്കിടുക",
      "ആപ്പിനെ വിലയിരുത്തുക",
      "പിന്നീട്",
      "അടയ്ക്കുക",
    ],
    fa: [
      "به زاد المسلم امتیاز دهید",
      "تجربهٔ خود را در Google Play به اشتراک بگذارید",
      "امتیاز دادن",
      "بعداً",
      "بستن",
    ],
  };

  function readState(storage) {
    try {
      const raw = JSON.parse(storage.getItem(KEY) || "{}") || {};
      return {
        days: Array.isArray(raw.days)
          ? [
              ...new Set(
                raw.days.filter(
                  (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d),
                ),
              ),
            ].slice(-3)
          : [],
        sessions: Math.min(3, Math.max(0, Number(raw.sessions) || 0)),
        lastSession: Math.max(0, Number(raw.lastSession) || 0),
        lastShown: Math.max(0, Number(raw.lastShown) || 0),
        optedOut: raw.optedOut === true,
      };
    } catch {
      return null;
    }
  }

  function localDay(ms) {
    const date = new Date(ms);
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  function qualify(state, now) {
    if (
      !state ||
      state.optedOut ||
      (state.lastSession && now - state.lastSession < SESSION_GAP)
    )
      return state;
    const day = localDay(now);
    return {
      ...state,
      days: [...new Set([...state.days, day])].slice(-3),
      sessions: Math.min(3, state.sessions + 1),
      lastSession: now,
    };
  }

  function eligible(state, now) {
    return (
      !!state &&
      !state.optedOut &&
      state.days.length >= 3 &&
      state.sessions >= 3 &&
      (!state.lastShown || now - state.lastShown >= COOLDOWN)
    );
  }

  if (typeof module === "object" && module.exports) {
    module.exports = {
      KEY,
      COOLDOWN,
      SESSION_GAP,
      FOREGROUND_MS,
      PLAY_URL,
      COPY,
      readState,
      qualify,
      eligible,
      localDay,
    };
    return;
  }

  if (window.top !== window || !document.getElementById("bottomNav")) return;
  let storage;
  try {
    storage = window.localStorage;
  } catch {
    return;
  }
  let state = readState(storage);
  if (!state || state.optedOut) return;
  const persist = (next) => {
    try {
      storage.setItem(KEY, JSON.stringify(next));
      state = next;
      return true;
    } catch {
      return false;
    }
  };

  const blockedSelector = [
    "#sheetOverlay.active",
    ".modal-overlay.active",
    ".bottom-sheet.active",
    "#exitOverlay.active",
    ".app-dlg-back",
    "#i18nLangSheetWrap",
    "dialog[open]",
    "#sw-update-banner",
    "#install-prompt.ip-open",
    ".sc-overlay:not([hidden])",
    ".continuous-player",
    "#continuous-player",
    ".audio-island",
    "#audio-island",
  ].join(", ");
  function blocked() {
    return (
      document.hidden ||
      !navigator.onLine ||
      innerHeight < 460 ||
      !!document.querySelector(blockedSelector) ||
      [...document.querySelectorAll("audio, video")].some(
        (media) => !media.paused && !media.ended,
      )
    );
  }

  const playIcon =
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="google-play-logo"><path fill="#0c9066" d="M3 2.4v19.2l10-10z"/><path fill="#42a5f5" d="M3 2.4l13 7-3 2.6z"/><path fill="#fbc02d" d="M16 9.4l5 2.6-5 2.6-3-2.6z"/><path fill="#e94d46" d="M3 21.6l13-7-3-2.6z"/></svg>';
  const star = (i) =>
    '<svg viewBox="0 0 32 32" aria-hidden="true" class="review-star" style="--i:' +
    i +
    '"><path d="m16 2.8 4.16 8.6 9.48 1.35-6.87 6.69 1.64 9.43L16 24.4l-8.41 4.47 1.64-9.43-6.87-6.69 9.48-1.35Z" stroke-linejoin="round"/></svg>';

  let toast,
    shown = false,
    closing = false,
    active = false,
    interacted = false;
  let observer;
  let foreground = 0,
    lastTick = performance.now();
  const nav = document.getElementById("bottomNav");
  function position() {
    if (!toast) return;
    const top = nav.getBoundingClientRect().top;
    toast.style.setProperty(
      "--review-toast-bottom",
      Math.max(12, innerHeight - top + 12) + "px",
    );
  }
  function close(animate = true) {
    if (!toast || closing) return;
    closing = true;
    observer?.disconnect();
    const node = toast;
    toast = null;
    // Don't retain focus on a disappearing control.
    if (node.contains(document.activeElement)) document.activeElement.blur();
    if (!animate || matchMedia("(prefers-reduced-motion: reduce)").matches)
      node.remove();
    else {
      node.classList.add("is-closing");
      node.setAttribute("aria-hidden", "true");
      node.inert = true;
      setTimeout(() => node.remove(), 155);
    }
  }

  function updateCopy() {
    if (!toast) return;
    const c = COPY[document.documentElement.lang] || COPY.en;
    toast.querySelector("#review-title").textContent = c[0];
    toast.querySelector(".review-sub").textContent = c[1];
    toast.querySelector(".review-action-text").textContent = c[2];
    toast.querySelector(".review-secondary").textContent = c[3];
    toast.querySelector(".review-close").setAttribute("aria-label", c[4]);
  }

  function show() {
    if (shown || closing || blocked()) return;
    // Persist BEFORE display: closing the page/starting another app cannot
    // reset the cooldown. A disabled/unavailable storage never nags.
    const now = Date.now();
    state = readState(storage);
    if (!eligible(state, now) || !persist({ ...state, lastShown: now })) return;
    shown = true;
    toast = document.createElement("aside");
    toast.className = "zad-review-toast";
    toast.setAttribute("role", "region");
    toast.setAttribute("aria-labelledby", "review-title");
    toast.innerHTML =
      '<button type="button" class="review-close"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div class="review-top"><img class="review-icon" src="icons/icon-192.png" alt=""><div><h2 id="review-title" class="review-title"></h2><p class="review-sub"></p></div></div><div class="review-stars" aria-hidden="true">' +
      Array.from({ length: 5 }, (_, i) => star(i)).join("") +
      '</div><div class="review-actions"><a class="review-btn review-primary" href="' +
      PLAY_URL +
      '" target="_blank" rel="noopener noreferrer">' +
      playIcon +
      '<span class="review-action-text"></span></a><button type="button" class="review-btn review-secondary"></button></div>';
    updateCopy();
    toast
      .querySelector(".review-close")
      .addEventListener("click", () => close());
    toast
      .querySelector(".review-secondary")
      .addEventListener("click", () => close());
    toast.querySelector(".review-primary").addEventListener("click", () => {
      // This records only that the invitation was accepted, not a review.
      persist({ ...state, optedOut: true });
      setTimeout(() => close(), 0);
    });
    position();
    document.body.append(toast);
    observer = new MutationObserver(() => {
      if (toast && blocked()) close(false);
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "open", "hidden"],
    });
  }

  function tick() {
    const now = performance.now();
    // Capped deltas prevent background/suspended tabs counting as foreground.
    const delta = Math.min(1000, Math.max(0, now - lastTick));
    lastTick = now;
    if (blocked()) {
      if (toast) close(false);
      return;
    }
    if (!interacted || shown) return;
    foreground += delta;
    if (foreground < FOREGROUND_MS) return;
    if (!active) {
      active = true;
      const latest = readState(storage);
      if (!latest || !persist(qualify(latest, Date.now()))) return;
    }
    if (eligible(state, Date.now())) show();
  }
  // User interaction must be real: automated/scripted clicks never qualify.
  function interact(event) {
    if (event.isTrusted) interacted = true;
  }
  window.addEventListener("pointerdown", interact, { passive: true });
  window.addEventListener("keydown", interact);
  window.addEventListener("resize", position);
  window.addEventListener("langchange", updateCopy);
  document.addEventListener("visibilitychange", () => {
    lastTick = performance.now();
    if (document.hidden) close(false);
  });
  window.addEventListener("pagehide", () => close(false));
  document.addEventListener(
    "play",
    () => {
      if (toast) close(false);
    },
    true,
  );
  setInterval(tick, 1000);
})();
