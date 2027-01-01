/* Native notifications for the Android app (the Capacitor wrapper).
 *
 * In a browser, an installed web app or the old Play wrapper this file does nothing.
 * Inside the Android app it makes the phone itself own the alerts:
 *   - the permission prompt is Android's own, not Chrome's per-site setting;
 *   - prayer times, pre-reminders and azkar are handed to Android's alarm clock for the next
 *     two weeks (js/notifications.js builds the list), so they arrive with the app closed;
 *   - prayer alerts use a channel whose sound is the adhan clip bundled in the app.
 * `window.Notification` is replaced by a small stand-in so the rest of the app keeps using the
 * same calls (`Notification.permission`, `requestPermission()`, `new Notification()`).
 * Load it before js/notifications.js. */
(function () {
  "use strict";
  var C = window.Capacitor;
  var LN =
    C &&
    typeof C.isNativePlatform === "function" &&
    C.isNativePlatform() &&
    C.Plugins &&
    C.Plugins.LocalNotifications;
  if (!LN) return;

  // Where the app lives, so a tapped alert's relative link opens the right page.
  var ROOT =
    document.currentScript && document.currentScript.src
      ? new URL("../", document.currentScript.src).href
      : new URL("./", location.href).href;

  var CH_ADHAN = "adhan_v2"; // sound: res/raw/azan.mp3 in the app, the whole 4-minute adhan
  var CH_ADHAN_OLD = "adhan_v1"; // 30-second clip of the first wrapper builds; dropped so Settings shows one adhan channel
  var CH_PRAYER = "prayer_v1"; // pre-reminders: the phone's normal sound
  var CH_POST = "post_prayer_v1";
  var CH_REMIND = "reminders_v1"; // azkar, Kahf, streak, tests
  var ADHAN_SOUND = "azan.mp3";
  // Android owns playback while the app is closed. Each channel has one
  // immutable sound containing the full adhan followed by the selected Dua.
  var duaChannels = {
    shaarawi: {
      id: "adhan_shaarawi_v1",
      name: "الأذان ودعاء الشيخ الشعراوي",
      sound: "azan_shaarawi.mp3",
    },
    mishary: {
      id: "adhan_mishary_v1",
      name: "الأذان ودعاء الشيخ مشاري العفاسي",
      sound: "azan_mishary.mp3",
    },
  };

  var NN = (window.NativeNotifications = {
    active: true,
    horizonDays: 14,
    lastSync: null,
    customAdhanAvailable:
      C.getPlatform?.() === "android" &&
      C.isPluginAvailable?.("ZadAdhanFiles") === true,
  });

  function toPermission(display) {
    return display === "granted"
      ? "granted"
      : display === "denied"
        ? "denied"
        : "default";
  }

  // Stand-in for the browser's Notification, so the existing code keeps working.
  function NativeNotification(title, options) {
    NN.showNow(title, options);
  }
  NativeNotification.permission = "default";
  NativeNotification.requestPermission = function (callback) {
    return NN.request().then(function (result) {
      if (callback) callback(result);
      return result;
    });
  };
  try {
    Object.defineProperty(window, "Notification", {
      value: NativeNotification,
      configurable: true,
      writable: true,
    });
  } catch (e) {
    window.Notification = NativeNotification;
  }

  function createChannels() {
    // A channel's sound cannot change once it exists, so the full adhan is a new channel.
    Promise.resolve(
      LN.deleteChannel && LN.deleteChannel({ id: CH_ADHAN_OLD }),
    ).catch(function () {});
    return Promise.all([
      LN.createChannel({
        id: CH_ADHAN,
        name: "الأذان",
        description: "تنبيه وقت الصلاة بصوت الأذان",
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: ADHAN_SOUND,
      }),
      LN.createChannel({
        id: CH_PRAYER,
        name: "تذكير قبل الصلاة",
        description: "تنبيه قبل دخول وقت الصلاة",
        importance: 4,
        visibility: 1,
        vibration: true,
      }),
      LN.createChannel({
        id: CH_POST,
        name: "تذكير بعد الأذان",
        importance: 4,
        visibility: 1,
        vibration: true,
      }),
      LN.createChannel({
        id: CH_REMIND,
        name: "الأذكار والتذكيرات",
        description: "أذكار الصباح والمساء وسورة الكهف",
        importance: 4,
        visibility: 1,
        vibration: true,
      }),
    ]);
  }

  // Resolves once the real permission and the channels are known.
  NN.ready = LN.checkPermissions()
    .then(function (r) {
      NativeNotification.permission = toPermission(r.display);
      return createChannels();
    })
    .catch(function (e) {
      console.warn("Native notifications are not ready:", e && e.message);
    });

  NN.request = function () {
    return NN.ready
      .then(function () {
        return LN.requestPermissions();
      })
      .then(function (r) {
        NativeNotification.permission = toPermission(r.display);
        return NativeNotification.permission;
      });
  };

  // One alert now (a test, or something the page wants shown immediately).
  var immediateId = 0;
  NN.showNow = function (title, options) {
    options = options || {};
    var url = options.data && options.data.url;
    return NN.ready.then(function () {
      return LN.schedule({
        notifications: [
          {
            id: 100000 + (immediateId++ % 100000),
            title: String(title || ""),
            body: options.body || "",
            channelId: CH_REMIND,
            isExactNotification: false,
            extra: { url: url || "", tag: options.tag || "" },
          },
        ],
      });
    });
  };

  // Replace everything Android is holding with `events` ({ts, title, body, tag, url}).
  // Calls are queued, so two quick syncs never interleave.
  var queue = Promise.resolve();
  NN.sync = function (events, options) {
    var adhan = !!(options && options.adhan);
    var voice = adhan && options.duaVoice;
    var dua =
      voice === "shaarawi" || voice === "mishary" ? duaChannels[voice] : null;
    var choices = window.ZadAdhans.clean(options && options.adhanVoices);
    queue = queue
      .then(function () {
        return doSync(events || [], adhan, choices, dua ? voice : null);
      })
      .catch(function (e) {
        console.warn("Native notification sync failed:", e && e.message);
        return { ok: false, error: e && e.message };
      });
    return queue;
  };

  function channelFor(tag, adhan) {
    if (/^prayer-/.test(tag)) return adhan ? CH_ADHAN : CH_PRAYER;
    if (/^post-/.test(tag)) return CH_POST;
    if (/^pre-/.test(tag)) return CH_PRAYER;
    return CH_REMIND;
  }

  // Create only the channels used by the current prayer selections. Each
  // immutable sound holds the selected call and, optionally, the chosen Dua.
  function selectedChannels(choices, voice) {
    const dua = duaChannels[voice];
    const channels = new Map();
    for (const key of window.ZadAdhans.prayers) {
      const track = window.ZadAdhans.resolve(choices, key);
      if (!track) {
        if (dua) channels.set("prayer-" + key, dua);
        continue;
      }
      if (track.local) {
        channels.set("prayer-" + key, {
          id: "zad_" + track.id + "_" + (voice || "off"),
          track,
          voice,
          name: track.ar + (dua ? " · " + dua.name : ""),
        });
        continue;
      }
      const sound = "azan_" + track.id + (dua ? "_" + voice : "");
      channels.set("prayer-" + key, {
        id: sound + "_v1",
        sound: sound + ".mp3",
        name: track.ar + " · " + track.duration + (dua ? " · " + dua.name : ""),
      });
    }
    return channels;
  }

  function doSync(events, adhan, choices, voice) {
    return NN.ready.then(function () {
      if (NativeNotification.permission !== "granted")
        return { ok: false, reason: "permission" };
      // Asking for exact alarms while they are not allowed makes the plugin open Android's settings
      // on every sync. Only the card on the notifications page may do that.
      var exact = false;
      const selected =
        adhan && NN.customAdhanAvailable
          ? selectedChannels(choices, voice)
          : new Map();
      const unique = new Map(Array.from(selected.values(), (c) => [c.id, c]));
      // Prepare variants sequentially so five large imports never decode at once.
      const ready = (async () => {
        for (const c of unique.values()) {
          if (!c.track) {
            await LN.createChannel({
              importance: 5,
              visibility: 1,
              vibration: true,
              ...c,
            });
            continue;
          }
          try {
            await window.ZadImports.channel(c);
          } catch (error) {
            // Never cancel all alarms because a single recording went missing.
            console.warn("Custom Adhan unavailable, using original", error);
            const fallback = duaChannels[voice];
            if (fallback)
              await LN.createChannel({
                importance: 5,
                visibility: 1,
                vibration: true,
                ...fallback,
              });
            for (const [tag, choice] of selected) {
              if (choice?.id !== c.id) continue;
              if (fallback) selected.set(tag, fallback);
              else selected.delete(tag);
            }
          }
        }
      })();
      return ready
        .then(function () {
          return NN.exactAlarmAllowed();
        })
        .then(function (allowed) {
          exact = allowed;
          return LN.getPending();
        })
        .then(function (p) {
          var old = (p && p.notifications) || [];
          return old.length ? LN.cancel({ notifications: old }) : null;
        })
        .then(function () {
          var now = Date.now(),
            end = now + NN.horizonDays * 86400000;
          var items = events
            .filter(function (e) {
              return e.ts > now + 5000 && e.ts < end;
            })
            .slice(0, 400)
            .map(function (e, i) {
              var item = {
                id: 1000 + i,
                title: e.title,
                body: e.body || "",
                channelId: channelFor(e.tag, adhan),
                isExactNotification: exact,
                schedule: { at: new Date(e.ts), allowWhileIdle: true },
                extra: { url: e.url || "", tag: e.tag || "" },
              };
              if (adhan && /^prayer-/.test(e.tag)) {
                const channel = selected.get(e.tag);
                if (channel) item.channelId = channel.id;
                if (!channel?.track)
                  item.sound = channel ? channel.sound : ADHAN_SOUND; // Android 7 and older
              }
              return item;
            });
          var chain = Promise.resolve();
          for (var k = 0; k < items.length; k += 100) {
            (function (part) {
              chain = chain.then(function () {
                return LN.schedule({ notifications: part });
              });
            })(items.slice(k, k + 100));
          }
          return chain.then(function () {
            NN.lastSync = { at: now, count: items.length };
            return { ok: true, count: items.length };
          });
        });
    });
  }

  // Android only keeps exact alarms for apps the user has allowed to; without it alerts can slip by minutes.
  NN.exactAlarmAllowed = function () {
    return LN.checkExactNotificationSetting
      ? LN.checkExactNotificationSetting().then(
          function (r) {
            return r.exact_alarm === "granted";
          },
          function () {
            return true;
          },
        )
      : Promise.resolve(true);
  };

  // Opens Android's "Alarms & reminders" screen for this app. (Android restarts the app when the
  // switch changes, and the page then schedules everything again.)
  NN.openExactAlarmSettings = function () {
    return LN.changeExactNotificationSetting
      ? LN.changeExactNotificationSetting()
      : Promise.resolve();
  };

  // A tapped alert opens the page it names.
  LN.addListener("localNotificationActionPerformed", function (event) {
    var url =
      event &&
      event.notification &&
      event.notification.extra &&
      event.notification.extra.url;
    if (!url) return;
    try {
      var target = new URL(url, ROOT);
      if (target.origin === location.origin && target.href !== location.href)
        location.href = target.href;
    } catch (e) {
      /* ignore a bad link */
    }
  });
})();
