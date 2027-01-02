/* Shared, progressively enhanced choice sheets. Native selects remain the
 * source of truth for settings, validation, localization and change handlers. */
(() => {
  "use strict";
  if (
    typeof HTMLDialogElement === "undefined" ||
    !HTMLDialogElement.prototype.showModal
  )
    return;

  // Register before page scripts install their own navigation and keyboard traps.
  let interceptPop, interceptKey;
  window.addEventListener("popstate", (event) => interceptPop?.(event), true);
  window.addEventListener("keydown", (event) => interceptKey?.(event), true);
  function init() {
    const titles = {
      reciterSelect: "qt_reciter",
      repeatSelect: "qt_repeat",
      speedSelect: "qt_speed",
      tafsirSelect: "qt_tafsir",
      tasmeeRangeSelect: "qt_range_type",
      fontFamilySelect: "qt_font_type",
      textColorSelect: "qt_text_color",
      translationSelect: "qt_translation_choice",
      playbackSpeed: "qt_speed",
      tafsirBookSelect: "qt_tafsir",
      calcMethod: "",
      asrMadhab: "",
      preReminderMinutes: "notif_toggle_preremind_desc",
      duaVoice: "adhan_dua",
      fSurah: "th_f_from",
      "unit-select": "qibla_unit_label",
      vmStWith: "vm_st_when",
      vmStUntil: "vm_st_until",
    };
    const selector = Object.keys(titles)
      .map((id) => "select#" + id)
      .concat('select[id^="offset-"]', 'select[id^="post-"]')
      .join(",");
    if (document.getElementById("playbackSpeed"))
      document.body.dataset.glassReader = "image";
    if (document.getElementById("reciterSelect"))
      document.body.dataset.glassReader = "text";
    const records = new WeakMap();
    const historyKey = "zadGlassPicker";
    let active = null,
      returning = false,
      queued = null;
    const el = (tag, cls, content) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (content != null) node.textContent = content;
      return node;
    };
    const translate = (key, fallback) => {
      const value = window.t?.(key);
      return value && value !== key ? value : fallback;
    };
    const titleFor = (select) => {
      const isPrayer = /^(offset|post)-/.test(select.id);
      const key = isPrayer
        ? "prayer_" + select.id.split("-")[1]
        : titles[select.id];
      const label = select
        .getAttribute("aria-labelledby")
        ?.split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent.trim())
        .filter(Boolean)
        .join(" ");
      if (isPrayer) {
        const names = {
          fajr: "الفجر",
          sunrise: "الشروق",
          dhuhr: "الظهر",
          asr: "العصر",
          maghrib: "المغرب",
          isha: "العشاء",
        };
        return translate(key, names[select.id.split("-")[1]] || "");
      }
      return (
        (key && translate(key, "")) ||
        label ||
        select.getAttribute("aria-label") ||
        select.labels?.[0]?.querySelector("span")?.textContent.trim() ||
        select.labels?.[0]?.textContent.trim() ||
        select.previousElementSibling?.textContent.trim() ||
        select.selectedOptions[0]?.text ||
        ""
      );
    };
    const svg = (path) => {
      const node = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      node.setAttribute("viewBox", "0 0 24 24");
      node.setAttribute("aria-hidden", "true");
      node.setAttribute("fill", "none");
      node.setAttribute("stroke", "currentColor");
      node.setAttribute("stroke-width", "2");
      node.setAttribute("stroke-linecap", "round");
      node.setAttribute("stroke-linejoin", "round");
      const p = document.createElementNS(node.namespaceURI, "path");
      p.setAttribute("d", path);
      node.append(p);
      return node;
    };
    const normalize = (str) =>
      str
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .toLocaleLowerCase()
        .trim()
        .replace(/[أإآٱ]/g, "ا")
        .replace(/ـ/g, "");

    const dialog = el("dialog", "zad-glass-picker");
    dialog.setAttribute("aria-labelledby", "zad-glass-title");
    const header = el("header", "zad-glass-head");
    header.append(el("span", "zad-glass-handle"));
    const titlebar = el("div", "zad-glass-titlebar");
    const emblem = el("span", "zad-glass-emblem");
    emblem.append(svg("M7 6h14M7 12h14M7 18h14M3 6h.01M3 12h.01M3 18h.01"));
    const heading = el("h2", "", "");
    heading.id = "zad-glass-title";
    const close = el("button", "zad-glass-close");
    close.type = "button";
    close.append(svg("M6 6l12 12M18 6L6 18"));
    titlebar.append(emblem, heading, close);
    const search = el("input", "zad-glass-search");
    search.type = "search";
    search.autocomplete = "off";
    // Name controls even before their first opening or locale load.
    function labelControls() {
      const arabic = (document.documentElement.lang || "ar") === "ar";
      close.setAttribute(
        "aria-label",
        translate("close", arabic ? "إغلاق" : "Close"),
      );
      search.placeholder = translate("search", arabic ? "بحث" : "Search");
      search.setAttribute("aria-label", search.placeholder);
    }
    labelControls();
    const list = el("div", "zad-glass-options");
    header.append(titlebar, search);
    dialog.append(header, list);
    document.body.append(dialog);

    function sync(select) {
      const record = records.get(select);
      if (!record) return;
      const option = select.selectedOptions[0];
      const value = option?.label || "";
      if (record.value.textContent !== value) record.value.textContent = value;
      record.button.disabled = select.disabled || !select.options.length;
      record.button.hidden = select.hidden;
      record.button.setAttribute(
        "aria-label",
        [titleFor(select), value].filter(Boolean).join(": "),
      );
      if (record.option !== option || record.label !== value) {
        record.option = option;
        record.label = value;
        record.value.style.fontFamily = option?.style.fontFamily || "";
      }
    }

    function render() {
      if (!active) return;
      const select = active.select;
      const query = normalize(search.value);
      const fragment = document.createDocumentFragment();
      for (const option of select.options) {
        if (option.hidden || option.parentElement?.hidden) continue;
        if (query && !normalize(option.label).includes(query)) continue;
        const row = el("button", "zad-glass-option");
        row.type = "button";
        row.dataset.index = option.index;
        row.disabled =
          option.disabled || !!option.closest("optgroup")?.disabled;
        row.setAttribute("aria-pressed", String(option.selected));
        const text = el("span", "zad-glass-option-label", option.label);
        text.dir = "auto";
        text.style.fontFamily = option.style.fontFamily;
        if (
          select.id === "textColorSelect" &&
          /^#[0-9a-f]{6}$/i.test(option.value)
        ) {
          const swatch = el("span", "zad-glass-swatch");
          swatch.style.backgroundColor = option.value;
          row.append(swatch);
        }
        row.append(text);
        if (option.selected) {
          const mark = el("span", "zad-glass-check");
          mark.append(svg("m5 12 4 4L19 6"));
          row.append(mark);
        }
        row.addEventListener("click", () => {
          if (
            !active ||
            active.select !== select ||
            row.disabled ||
            !option.isConnected
          )
            return;
          const changed = select.selectedIndex !== option.index;
          // Dismiss first: change handlers may synchronously replace the select,
          // refresh the parent sheet, or start audio.
          dismiss(false);
          if (changed) {
            select.selectedIndex = option.index;
            select.dispatchEvent(new Event("input", { bubbles: true }));
            select.dispatchEvent(new Event("change", { bubbles: true }));
          }
          const replacement = document.getElementById(select.id);
          if (replacement) {
            enhance(replacement);
            records.get(replacement)?.button.focus({ preventScroll: true });
          }
        });
        fragment.append(row);
      }
      if (!fragment.childNodes.length)
        fragment.append(
          el(
            "p",
            "zad-glass-empty",
            translate("qt_no_results", "لا توجد نتائج"),
          ),
        );
      list.replaceChildren(fragment);
    }

    function dismiss(restore = true, pop = false) {
      if (!active) return;
      const { button } = active;
      active = null;
      button.setAttribute("aria-expanded", "false");
      dialog.close();
      if (restore && button.isConnected) button.focus({ preventScroll: true });
      if (!pop && history.state?.[historyKey]) {
        returning = true;
        history.back();
      }
    }
    // Capture before page-level BackClose / Qur'an / home exit traps. Consume
    // only our own history entries, never the containing page's modal.
    interceptPop = (event) => {
      if (returning) {
        returning = false;
        event.stopImmediatePropagation();
        if (queued) {
          const next = queued;
          queued = null;
          if (next.isConnected) open(next);
        }
        return;
      }
      if (active) {
        event.stopImmediatePropagation();
        dismiss(true, true);
      } else if (event.state?.[historyKey]) {
        // Forward to a previously dismissed picker must not add a dead entry.
        event.stopImmediatePropagation();
        returning = true;
        history.back();
      }
    };
    interceptKey = (event) => {
      if (active && event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        dismiss();
      }
    };
    if (history.state?.[historyKey]) {
      returning = true;
      history.back();
    }

    function open(select) {
      const record = records.get(select);
      if (!record || record.button.disabled || active) return;
      if (returning) {
        queued = select;
        return;
      }
      sync(select);
      active = { select, button: record.button };
      heading.textContent = titleFor(select);
      labelControls();
      search.value = "";
      const searchable = select.options.length >= 9;
      search.hidden = !searchable;
      dialog.dir = document.documentElement.dir || "rtl";
      record.button.setAttribute("aria-expanded", "true");
      render();
      try {
        dialog.showModal();
      } catch {
        active = null;
        record.button.setAttribute("aria-expanded", "false");
        return;
      }
      try {
        history.pushState({ ...history.state, [historyKey]: true }, "");
      } catch {
        /* Escape still works */
      }
      const selected = list.querySelector('[aria-pressed="true"]');
      if (selected) selected.scrollIntoView({ block: "nearest" });
      close.focus({ preventScroll: true });
    }
    close.addEventListener("click", () => dismiss());
    search.addEventListener("input", render);
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      dismiss();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        )
          dismiss();
      }
    });
    dialog.addEventListener("keydown", (event) => {
      if (
        !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) ||
        event.target === search
      )
        return;
      const buttons = [...list.querySelectorAll("button:not(:disabled)")];
      if (!buttons.length) return;
      event.preventDefault();
      let i = buttons.indexOf(document.activeElement);
      if (event.key === "Home") i = 0;
      else if (event.key === "End") i = buttons.length - 1;
      else if (event.key === "ArrowDown") i = (i + 1) % buttons.length;
      else
        i =
          i < 0
            ? buttons.length - 1
            : (i - 1 + buttons.length) % buttons.length;
      buttons[i].focus();
    });
    window.addEventListener("pagehide", () => {
      if (active) dismiss(false, true);
    });

    function enhance(select) {
      if (
        !(select instanceof HTMLSelectElement) ||
        records.has(select) ||
        !select.matches(selector) ||
        select.multiple ||
        select.size > 1
      )
        return;
      const button = el("button", "zad-glass-trigger " + select.className);
      button.type = "button";
      button.dataset.glassFor = select.id;
      button.setAttribute("aria-haspopup", "dialog");
      if (select.hasAttribute("aria-describedby"))
        button.setAttribute(
          "aria-describedby",
          select.getAttribute("aria-describedby"),
        );
      button.setAttribute("aria-expanded", "false");
      const value = el("span", "zad-glass-value");
      value.dir = "auto";
      button.append(value, svg("m6 9 6 6 6-6"));
      button.style.cssText = select.style.cssText;
      records.set(select, { button, value });
      select.after(button);
      select.classList.add("zad-glass-native");
      select.tabIndex = -1;
      select.setAttribute("aria-hidden", "true");
      // Keep .value / .selectedIndex assignments synchronized without polling
      // or rewriting the many existing application handlers.
      for (const prop of ["value", "selectedIndex"]) {
        const descriptor = Object.getOwnPropertyDescriptor(
          HTMLSelectElement.prototype,
          prop,
        );
        Object.defineProperty(select, prop, {
          configurable: true,
          get() {
            return descriptor.get.call(this);
          },
          set(next) {
            descriptor.set.call(this, next);
            sync(this);
          },
        });
      }
      select.focus = (options) => button.focus(options);
      select.addEventListener("focus", () =>
        button.focus({ preventScroll: true }),
      );
      select.addEventListener("click", (event) => {
        event.preventDefault();
        open(select);
      });
      select.addEventListener("change", () => sync(select));
      select.addEventListener("input", () => sync(select));
      button.addEventListener("click", (event) => {
        event.preventDefault();
        open(select);
      });
      const observer = new MutationObserver(() => {
        sync(select);
        if (active?.select === select) {
          if (select.disabled || select.hidden) dismiss();
          else render();
        }
      });
      observer.observe(select, {
        attributes: true,
        childList: true,
        subtree: true,
        characterData: true,
      });
      sync(select);
    }
    const scan = (root) => {
      if (root instanceof Element && root.matches(selector)) enhance(root);
      root.querySelectorAll?.(selector).forEach(enhance);
    };
    scan(document);
    new MutationObserver((changes) => {
      for (const change of changes)
        for (const node of change.addedNodes) {
          if (node instanceof Element && !dialog.contains(node)) scan(node);
        }
      if (active && !active.select.isConnected) {
        const replacement = document.getElementById(active.select.id);
        if (
          replacement instanceof HTMLSelectElement &&
          replacement.matches(selector)
        ) {
          enhance(replacement);
          const button = records.get(replacement)?.button;
          if (button && !button.disabled) {
            active = { select: replacement, button };
            button.setAttribute("aria-expanded", "true");
            heading.textContent = titleFor(replacement);
            render();
            return;
          }
        }
        dismiss(false);
      }
    }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("langchange", () => {
      labelControls();
      document.querySelectorAll(selector).forEach(sync);
      if (active) {
        heading.textContent = titleFor(active.select);
        render();
      }
    });
    window.ZadGlassPicker = { enhance };
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
