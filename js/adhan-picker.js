(function () {
  const icons = {
    sound:
      '<path d="M3 9v6h4l5 4V5L7 9H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="m5 12 4 4 10-10"/>',
    play: '<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M9 5v14M15 5v14" stroke-width="3"/>',
  };
  function icon(name) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      icons[name] +
      "</svg>"
    );
  }
  const ar = () => document.documentElement.dir === "rtl";
  function details(value, option) {
    const track = ZadAdhans.tracks.find((item) => item.id === value);
    if (value === "original")
      return {
        name: t("adhan_original"),
        note: "",
        duration: "",
        src: "../assets/azan.mp3",
      };
    if (!track)
      return { name: option.textContent, note: "", duration: "", src: "" };
    return {
      name: ar() ? track.ar : track.en,
      note:
        (track.mosqueKey ? t(track.mosqueKey) : "") ||
        (track.fajrOnly ? t("prayer_fajr") : ""),
      duration: track.duration,
      src: track.local ? track.src : "../" + track.src,
    };
  }
  let dialog, activeSelect, activeTrigger, player, playingButton;
  let returning = false;
  const historyKey = "zadAdhanPicker";
  function releaseHistory() {
    if (history.state?.[historyKey] && !returning) {
      returning = true;
      history.back();
    }
  }
  window.addEventListener("popstate", () => {
    returning = false;
    if (history.state?.[historyKey]) {
      // Forward into a previously closed picker must not trap navigation.
      if (!dialog?.open) releaseHistory();
    } else if (dialog?.open) {
      stop();
      dialog.close();
    }
  });
  if (history.state?.[historyKey]) releaseHistory();
  function stop() {
    if (player) {
      const old = player;
      player = null;
      old.pause();
      old.removeAttribute("src");
      old.load();
    }
    if (playingButton) {
      playingButton.setAttribute("aria-pressed", "false");
      playingButton.innerHTML = icon("play");
      playingButton = null;
    }
  }
  function build() {
    dialog = document.createElement("dialog");
    dialog.className = "adhan-picker";
    dialog.setAttribute("aria-labelledby", "adhanPickerTitle");
    dialog.innerHTML =
      '<header class="adhan-picker-header"><i class="adhan-picker-handle" aria-hidden="true"></i><div class="adhan-picker-titlebar"><span class="adhan-picker-emblem">' +
      icon("sound") +
      '</span><div class="adhan-picker-headings"><h2 id="adhanPickerTitle"></h2><p></p></div><button type="button" class="adhan-picker-close">' +
      icon("close") +
      '</button></div></header><div class="adhan-picker-list"></div><p class="adhan-picker-status" role="status" hidden></p>';
    dialog.querySelector(".adhan-picker-close").onclick = dismiss;
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      dismiss();
    });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dismiss();
    });
    dialog.addEventListener("close", () => {
      if (!dialog.open) {
        stop();
        releaseHistory();
        activeSelect = null;
        activeTrigger?.setAttribute("aria-expanded", "false");
        activeTrigger?.focus({ preventScroll: true });
      }
    });
    document.body.append(dialog);
  }
  function open(select, trigger, label) {
    if (dialog?.open) return;
    if (returning) {
      window.addEventListener("popstate", () => open(select, trigger, label), {
        once: true,
      });
      return;
    }
    if (select.disabled || !trigger.isConnected) return;
    if (!dialog) build();
    stop();
    activeSelect = select;
    activeTrigger = trigger;
    trigger.setAttribute("aria-expanded", "true");
    dialog.querySelector("h2").textContent = t("adhan_picker_title");
    const status = dialog.querySelector(".adhan-picker-status");
    status.hidden = true;
    status.textContent = "";
    dialog.querySelector("p").textContent = label;
    dialog
      .querySelector(".adhan-picker-close")
      .setAttribute("aria-label", t("close"));
    const list = dialog.querySelector(".adhan-picker-list");
    list.replaceChildren();
    for (const option of select.options) {
      const value = option.value;
      const d = details(value, option);
      const entry = document.createElement("div");
      entry.className = "adhan-picker-entry";
      const chosen = select.value === value;
      entry.dataset.selected = String(chosen);
      const choice = document.createElement("button");
      choice.type = "button";
      choice.dataset.value = value;
      choice.className = "adhan-picker-choice";
      choice.setAttribute("aria-pressed", String(chosen));
      choice.innerHTML =
        '<span class="adhan-picker-check">' +
        icon("check") +
        '</span><span class="adhan-picker-name"><strong></strong><small></small></span><span class="adhan-picker-duration" dir="ltr"></span>';
      choice.querySelector("strong").textContent = d.name;
      choice.querySelector("small").textContent = d.note;
      choice.querySelector("small").hidden = !d.note;
      choice.querySelector(".adhan-picker-duration").textContent = d.duration;
      choice.onclick = () => {
        dismiss();
        if (select.value === value) return;
        select.value = value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      };
      entry.append(choice);
      if (d.src) {
        const play = document.createElement("button");
        play.type = "button";
        play.className = "adhan-picker-listen";
        play.setAttribute("aria-label", t("adhan_bar_play") + " · " + d.name);
        play.setAttribute("aria-pressed", "false");
        play.innerHTML = icon("play");
        play.onclick = () => {
          const same = playingButton === play;
          stop();
          status.hidden = true;
          status.textContent = "";
          if (same) return;
          stopAdhanPreview();
          document.getElementById("duaPreview").pause();
          NotificationSystem.stopAdhan();
          const audio = new Audio(d.src);
          player = audio;
          playingButton = play;
          play.setAttribute("aria-pressed", "true");
          play.innerHTML = icon("pause");
          const finished = () => {
            if (player === audio) stop();
          };
          const failed = () => {
            if (player !== audio) return;
            stop();
            status.textContent = t("audio_play_error");
            status.hidden = false;
          };
          audio.addEventListener("ended", finished, { once: true });
          audio.addEventListener("error", failed, { once: true });
          audio.play().catch(failed);
        };
        entry.append(play);
      }
      list.append(entry);
    }
    dialog.showModal();
    try {
      history.pushState({ ...history.state, [historyKey]: true }, "");
    } catch {
      /* Native dialog dismissal is still available. */
    }
    list.scrollTop = 0;
    dialog.querySelector(".adhan-picker-close").focus({ preventScroll: true });
  }
  function dismiss() {
    stop();
    if (dialog?.open) {
      releaseHistory();
      dialog.close();
    }
  }
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  window.ZadAdhanPicker = {
    stop,
    dismiss,
    update(select, label) {
      if (
        typeof HTMLDialogElement === "undefined" ||
        !HTMLDialogElement.prototype.showModal
      )
        return;
      let trigger = select.parentElement.querySelector(".adhan-picker-trigger");
      if (!trigger) {
        trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "adhan-picker-trigger";
        trigger.id = select.id + "-picker";
        trigger.setAttribute("aria-expanded", "false");
        trigger.innerHTML = "<span></span>" + icon("chevron");
        trigger.setAttribute("aria-haspopup", "dialog");
        select.before(trigger);
        select.hidden = true;
        label.htmlFor = trigger.id;
      }
      const option = select.selectedOptions[0];
      if (option) {
        const d = details(option.value, option);
        trigger.querySelector("span").textContent =
          d.name +
          (d.note ? " · " + d.note : "") +
          (d.duration ? " · " + d.duration : "");
      }
      trigger.disabled = select.disabled;
      if (select.disabled && activeSelect === select) dismiss();
      trigger.setAttribute(
        "aria-label",
        label.textContent + " · " + trigger.textContent,
      );
      trigger.onclick = () => open(select, trigger, label.textContent);
    },
  };
})();
