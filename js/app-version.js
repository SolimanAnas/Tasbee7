/* Web/PWA build. Keep this in sync with the shell version in sw.js. */
(() => {
  const APP_BUILD = "v308";
  document.querySelectorAll("[data-app-build]").forEach((label) => {
    label.textContent = APP_BUILD;
  });
})();
