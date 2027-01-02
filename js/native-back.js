/**
 * Android Capacitor Back for every Zad document.
 * The native App plugin is injected by the Android bridge. The common
 * net-status script loads this only in the top-level Android WebView.
 * Do not wait for Cordova's deviceready event: Capacitor has its own bridge.
 */
(function () {
  "use strict";
  if (window.top !== window.self || window.ZadNativeBack) return;
  const cap = window.Capacitor;
  if (
    !cap ||
    (cap.getPlatform?.() || cap.platform) !== "android" ||
    (typeof cap.isNativePlatform === "function" && !cap.isNativePlatform())
  )
    return;

  let app;
  try {
    app = cap.Plugins?.App;
    if (!app?.addListener && cap.registerPlugin)
      app = cap.registerPlugin("App");
  } catch {
    return;
  }
  if (!app?.addListener) return;

  const home = new URL("../index.html", document.currentScript.src);
  const root = home.pathname.slice(0, -"index.html".length);
  let navigating = false;
  let timer = 0;

  function homePage(path = location.pathname) {
    return path === root || path === home.pathname;
  }

  function framedHome() {
    const page = window.ZadShell?.current?.();
    return !!page && homePage(new URL(page.url).pathname);
  }

  // Back on the home page, alone or over a playing recitation.
  function backAtHome(target) {
    const doc = target.document;
    if (doc.querySelector(".zad-glass-picker[open]")) {
      closeUntrackedOverlay(target);
      return;
    }
    if (target.closeSettingsPrayerPanel?.()) return;
    if (doc.getElementById("exitOverlay")?.classList.contains("active")) {
      target.closeExitModal?.(); // Back cancels; only the explicit exit button exits.
    } else if (
      doc.querySelector(".modal-overlay.active, .bottom-sheet.active")
    ) {
      target.closeAllSheets?.();
    } else target.openExitModal?.();
  }

  function internalReferrer() {
    try {
      const previous = new URL(document.referrer);
      return (
        previous.origin === home.origin && previous.pathname.startsWith(root)
      );
    } catch {
      return false;
    }
  }

  function unlock() {
    clearTimeout(timer);
    navigating = false;
  }

  function historyBack(target = window) {
    navigating = true;
    timer = setTimeout(unlock, 500);
    target.history.back();
  }

  // popstate is emitted by the history-owning document (including a
  // continuous-player child document). A brief lock prevents rapid native
  // events from popping past the intended entry before navigation settles.
  window.addEventListener("popstate", unlock);
  window.addEventListener("pageshow", unlock);

  function isVisible(el) {
    return (
      !!el &&
      el.getClientRects().length > 0 &&
      el.ownerDocument.defaultView.getComputedStyle(el).visibility !== "hidden"
    );
  }

  function closeLanguage(target) {
    const settings = target.document.getElementById("settingsLanguageDialog");
    if (settings?.open) {
      settings.close();
      return true;
    }
    const language = target.document.getElementById("i18nLangSheetWrap");
    if (language?.classList.contains("open")) {
      language.click(); // invoke the existing backdrop dismissal / first-run callback
      return true;
    }
    return false;
  }

  function closeUntrackedOverlay(target) {
    // Readers have their own controls rather than BackClose for some sheets.
    const doc = target.document;
    if (
      isVisible(doc.getElementById("tasmeeProPanel")) &&
      typeof target.closeTasmeePro === "function"
    ) {
      target.closeTasmeePro();
      return true;
    }
    const setup = doc.getElementById("tasmeeSetupSheet");
    if (
      setup?.classList.contains("visible") &&
      typeof target.closeTasmeeSetup === "function"
    ) {
      target.closeTasmeeSetup();
      return true;
    }
    if (
      isVisible(doc.getElementById("ayahMenuOverlay")) &&
      typeof target.closeAyahMenu === "function"
    ) {
      target.closeAyahMenu();
      return true;
    }
    if (
      doc.getElementById("searchOverlay")?.classList.contains("active") &&
      typeof target.toggleSearchOverlay === "function"
    ) {
      target.toggleSearchOverlay("close");
      return true;
    }
    const dialog = Array.from(doc.querySelectorAll("dialog[open]")).pop();
    if (dialog) {
      const cancel = new target.Event("cancel", { cancelable: true });
      if (dialog.dispatchEvent(cancel) && dialog.open) dialog.close();
      return true;
    }
    const overlays = Array.from(
      doc.querySelectorAll(".modal-overlay.active"),
    ).filter(isVisible);
    if (overlays.length && typeof target.closeModal === "function") {
      const overlay = overlays
        .sort(
          (a, b) =>
            (Number(target.getComputedStyle(a).zIndex) || 0) -
            (Number(target.getComputedStyle(b).zIndex) || 0),
        )
        .pop();
      if (overlay.id) {
        target.closeModal(overlay.id);
        return true;
      }
    }
    return false;
  }

  function handleBack(event = {}) {
    if (navigating) return;
    const framed =
      window.ZadShell?.isOpen?.() &&
      document.getElementById("zadFrame")?.contentWindow;
    if (framed) {
      try {
        if (closeLanguage(framed)) return;
        if (framed.BackClose?.busy?.()) {
          if (framed.history.state?.backClose) historyBack(framed);
          return;
        }
        if (framed.dismissQuranDialog?.()) return;
        if (closeUntrackedOverlay(framed)) return;
        if (typeof framed.requestQuranExit === "function") {
          framed.requestQuranExit();
          return;
        }
        if (framedHome()) {
          backAtHome(framed);
          return;
        }
      } catch {
        /* host history still owns the frame */
      }
      // Back already left the player for this page: go on to home, not round to the player.
      if (window.ZadShell.current?.()?.left) {
        window.ZadShell.replacePage(home.href);
        return;
      }
      if (event.canGoBack || Number(history.state?.zad) > 0) historyBack();
      else window.ZadShell.closeFrame();
      return;
    }

    if (closeLanguage(window)) return;
    const transfer = document.getElementById("zadTransferDialog"); // js/native-transfer.js, above everything
    if (transfer?.open) {
      transfer.close();
      return;
    }
    if (homePage()) {
      backAtHome(window);
      return;
    }

    // The existing modal history callbacks must still run; never skip them
    // by directly leaving the document or calling the native exit method.
    if (window.BackClose?.busy?.()) {
      if (history.state?.backClose) historyBack();
      return;
    }
    if (window.dismissQuranDialog?.()) return;
    if (closeUntrackedOverlay(window)) return;
    if (typeof window.requestQuranExit === "function") {
      window.requestQuranExit();
      return;
    }
    if (Number(history.state?.zad) > 0) {
      historyBack();
      return;
    }
    if (window.ZadShell?.leave?.()) return; // keep the audio, with the floating player
    if (event.canGoBack && internalReferrer()) {
      historyBack();
      return;
    }

    // A launcher widget or deep link can open a reader with no prior in-app
    // history. Back should return to Zad, not the Android launcher.
    navigating = true;
    location.replace(home.href);
  }

  // This method is called only from the existing explicit exit confirmation.
  window.ZadNativeBack = {
    navigateBack() {
      handleBack({ canGoBack: history.length > 1 });
      return true;
    },
    exit() {
      if (!(homePage() || framedHome()) || typeof app.exitApp !== "function")
        return false;
      try {
        Promise.resolve(app.exitApp()).catch(() => {});
        return true;
      } catch {
        return false;
      }
    },
  };

  // Capacitor drops every plugin listener when the WebView reports "page started",
  // and that report can arrive after this script has already subscribed. Subscribe
  // again once the page has settled; only the newest subscription may act.
  let generation = 0;
  let subscription = null;
  function listen() {
    const mine = ++generation;
    const previous = subscription;
    try {
      subscription = Promise.resolve(
        app.addListener("backButton", (event) => {
          if (mine === generation) handleBack(event);
        }),
      );
    } catch {
      delete window.ZadNativeBack;
      return;
    }
    subscription.catch(() => {
      delete window.ZadNativeBack;
    });
    previous?.then((handle) => handle?.remove?.()).catch(() => {});
  }
  listen();
  const settle = () =>
    [300, 1500].forEach((delay) => setTimeout(listen, delay));
  if (document.readyState === "complete") settle();
  else window.addEventListener("load", settle, { once: true });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) listen();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) listen();
  });
})();
