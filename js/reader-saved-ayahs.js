/* Verse bookmarks are shared by both readers on this device. Page bookmarks are untouched. */
const ReaderSavedAyahs = (() => {
  const key = "zad:quran:saved-ayahs:v1";
  const copy = {
    save: ["حفظ الآية", "Save verse"],
    remove: ["إزالة الآية المحفوظة", "Remove saved verse"],
    empty: ["لا توجد آيات محفوظة. اضغط مطولًا على آية لحفظها.", "No saved verses. Press and hold a verse to save it."],
    error: ["تعذّر حفظ التغيير", "Could not save the change"],
    unavailable: ["تعذّر فتح الآية", "Could not open the verse"],
  };

  // languages with their own words; the others read the English
  const translated = {
    hi: {
      save: "आयत सेव करें",
      remove: "सेव की हुई आयत हटाएँ",
      empty: "कोई आयत सेव नहीं है। सेव करने के लिए किसी आयत को देर तक दबाएँ।",
      error: "बदलाव सेव नहीं हो सका",
      unavailable: "आयत नहीं खुल सकी",
    },
    bn: {
      save: "আয়াত সেভ করুন",
      remove: "সেভ করা আয়াত সরান",
      empty: "কোনো আয়াত সেভ করা নেই। সেভ করতে আয়াতে চেপে ধরে রাখুন।",
      error: "পরিবর্তন সেভ করা যায়নি",
      unavailable: "আয়াতটি খোলা যায়নি",
    },
    id: {
      save: "Simpan ayat",
      remove: "Hapus ayat tersimpan",
      empty: "Belum ada ayat tersimpan. Tekan lama sebuah ayat untuk menyimpannya.",
      error: "Perubahan tidak dapat disimpan",
      unavailable: "Ayat tidak dapat dibuka",
    },
    fr: {
      save: "Enregistrer le verset",
      remove: "Retirer le verset enregistré",
      empty: "Aucun verset enregistré. Maintenez le doigt sur un verset pour l'enregistrer.",
      error: "Impossible d'enregistrer la modification",
      unavailable: "Impossible d'ouvrir le verset",
    },
    es: {
      save: "Guardar aleya",
      remove: "Quitar la aleya guardada",
      empty: "No hay aleyas guardadas. Mantén pulsada una aleya para guardarla.",
      error: "No se pudo guardar el cambio",
      unavailable: "No se pudo abrir la aleya",
    },
    ml: {
      save: "ആയത്ത് സേവ് ചെയ്യുക",
      remove: "സേവ് ചെയ്ത ആയത്ത് നീക്കുക",
      empty: "സേവ് ചെയ്ത ആയത്തുകളില്ല. സേവ് ചെയ്യാൻ ആയത്തിൽ അമർത്തിപ്പിടിക്കുക.",
      error: "മാറ്റം സേവ് ചെയ്യാനായില്ല",
      unavailable: "ആയത്ത് തുറക്കാനായില്ല",
    },
    fa: {
      save: "ذخیرهٔ آیه",
      remove: "برداشتن آیهٔ ذخیره‌شده",
      empty: "آیهٔ ذخیره‌شده‌ای نیست. برای ذخیره، آیه را لمس کنید و نگه دارید.",
      error: "تغییر ذخیره نشد",
      unavailable: "آیه باز نشد",
    },
  };

  function label(name) {
    const language = window.I18n?.getLang?.() || document.documentElement.lang || "ar";
    return translated[language]?.[name] || copy[name][language === "ar" ? 0 : 1];
  }

  function valid(ref) {
    return ref && Number.isInteger(ref.surah) && ref.surah >= 1 && ref.surah <= 114
      && Number.isInteger(ref.ayah) && ref.ayah >= 1 && ref.ayah <= 286
      && Number.isInteger(ref.page) && ref.page >= 1 && ref.page <= 604;
  }

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(data) ? data.filter(valid) : [];
    } catch {
      return [];
    }
  }

  function same(a, b) {
    return a.surah === b.surah && a.ayah === b.ayah;
  }

  function write(records) {
    try {
      localStorage.setItem(key, JSON.stringify(records));
      return true;
    } catch {
      showCustomToast(label("error"));
      return false;
    }
  }

  function refresh(button, ref) {
    if (!valid(ref)) {
      button.hidden = true;
      return;
    }
    const saved = read().some((entry) => same(entry, ref));
    button.hidden = false;
    button.setAttribute("aria-pressed", String(saved));
    button.querySelector("[data-ayah-save-label]").textContent = label(saved ? "remove" : "save");
  }

  function toggle(button, ref) {
    if (!valid(ref)) return;
    const list = read();
    const next = list.some((entry) => same(entry, ref)) ? list.filter((entry) => !same(entry, ref)) : [ref, ...list];
    if (write(next)) refresh(button, ref);
  }

  function open(goTo) {
    closeModal("settingsModal");
    const list = document.getElementById("savedAyahList");
    function render(focusIndex) {
      const records = read();
      list.replaceChildren();
      if (!records.length) {
        const empty = document.createElement("p");
        empty.className = "saved-ayah-empty";
        empty.textContent = label("empty");
        list.append(empty);
      }
      for (const ref of records) {
        const row = document.createElement("div");
        row.className = "saved-ayah-row";
        const open = document.createElement("button");
        open.type = "button";
        open.className = "saved-ayah-open";
        const surah = SURAH_MAP.find((entry) => entry.number === ref.surah);
        const name = window.I18n?.name?.("surahs", ref.surah, surah?.name) || surah?.name || String(ref.surah);
        const n = new Intl.NumberFormat(/^(bn|fa)$/.test(document.documentElement.lang) ? document.documentElement.lang + "-u-nu-latn" : document.documentElement.lang || "ar").format(ref.ayah);
        open.textContent = window.I18n
          ? I18n.t("qt_surah_ayah", { name, n })
          : `سورة ${name} · الآية ${n}`;
        open.onclick = async () => {
          try {
            await goTo(ref);
            closeModal("savedAyahsModal");
          } catch {
            showCustomToast(label("unavailable"));
          }
        };
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "saved-ayah-remove";
        remove.setAttribute("aria-label", `${label("remove")}: ${open.textContent}`);
        remove.textContent = "×";
        remove.onclick = () => {
          if (write(read().filter((entry) => !same(entry, ref)))) render(records.indexOf(ref));
        };
        row.append(open, remove);
        list.append(row);
      }
      if (focusIndex !== undefined) {
        const buttons = list.querySelectorAll(".saved-ayah-remove");
        (buttons[Math.min(focusIndex, buttons.length - 1)] || document.querySelector("#savedAyahsModal .close-btn")).focus();
      }
    }
    render();
    document.getElementById("savedAyahsModal").classList.add("active");
    document.querySelector("#savedAyahsModal .close-btn").focus();
  }

  return { refresh, toggle, open };
})();
