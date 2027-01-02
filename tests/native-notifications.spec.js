const { test, expect } = require("@playwright/test");
async function chooseAdhan(page, prayer, value) {
  await page.locator("#adhan-" + prayer + "-picker").click();
  await page.locator(`.adhan-picker-choice[data-value="${value}"]`).click();
}

// Inside the Android app (Capacitor) the phone schedules the alerts itself. The real plugin only
// exists on a phone, so a stand-in records what the app hands to Android.
async function installNativeApp(
  page,
  {
    permission = "granted",
    located = true,
    exact = "granted",
    customAdhan = true,
  } = {},
) {
  await page.addInitScript(
    ({ permission, located, exact, customAdhan }) => {
      const state = {
        pending: [],
        channels: [],
        cancelled: 0,
        requested: 0,
        perm: permission,
        listeners: {},
        exact,
        exactOpened: 0,
      };
      window.__native = state;
      window.Capacitor = {
        isNativePlatform: () => true,
        getPlatform: () => "android",
        isPluginAvailable: (name) => customAdhan && name === "ZadAdhanFiles",
        Plugins: {
          LocalNotifications: {
            checkPermissions: async () => ({ display: state.perm }),
            requestPermissions: async () => {
              state.requested++;
              state.perm = "granted";
              return { display: "granted" };
            },
            createChannel: async (c) => {
              state.channels.push(c);
            },
            getPending: async () => ({
              notifications: state.pending.map((n) => ({ id: n.id })),
            }),
            cancel: async ({ notifications }) => {
              const ids = new Set(notifications.map((n) => n.id));
              state.cancelled += notifications.length;
              state.pending = state.pending.filter((n) => !ids.has(n.id));
            },
            schedule: async ({ notifications }) => {
              state.pending.push(...notifications);
              return { notifications };
            },
            addListener: async (name, cb) => {
              state.listeners[name] = cb;
              return { remove() {} };
            },
            checkExactNotificationSetting: async () => ({
              exact_alarm: state.exact,
            }),
            changeExactNotificationSetting: async () => {
              state.exactOpened++;
              return { exact_alarm: state.exact };
            },
          },
        },
      };
      localStorage.setItem("app_lang", "ar");
      if (located) {
        localStorage.setItem("prayer_lat", "30.04");
        localStorage.setItem("prayer_lng", "31.24");
        localStorage.setItem("current_location_name", "Cairo");
      }
    },
    { permission, located, exact, customAdhan },
  );
}

const pending = (page) => page.evaluate(() => window.__native.pending);
async function open(page, url = "/pages/notifications.html") {
  await page.goto(url);
  await page.waitForFunction(
    () => typeof NotificationSystem !== "undefined" && window.__native,
  );
}

test.describe("Android app: native notifications", () => {
  test("hands the next two weeks of alerts to Android, prayers on the adhan channel", async ({
    page,
  }) => {
    await installNativeApp(page);
    await open(page);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);

    const list = await pending(page);
    const ids = list.map((n) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
    const now = Date.now();
    for (const n of list) {
      const at = new Date(n.schedule.at).getTime();
      expect(at).toBeGreaterThan(now);
      expect(at).toBeLessThan(now + 14 * 86400000 + 60000);
      expect(n.schedule.allowWhileIdle).toBe(true);
    }
    const prayers = list.filter((n) => /^prayer-/.test(n.extra.tag));
    expect(prayers.length).toBeGreaterThan(20);
    expect(prayers.every((n) => n.channelId === "adhan_v2")).toBe(true);
    expect(
      list
        .filter((n) => /^pre-/.test(n.extra.tag))
        .every((n) => n.channelId === "prayer_v1"),
    ).toBe(true);
    expect(
      list
        .filter((n) => /^azkar-/.test(n.extra.tag))
        .every((n) => n.channelId === "reminders_v1"),
    ).toBe(true);

    const channels = await page.evaluate(() => window.__native.channels);
    expect(channels.find((c) => c.id === "adhan_v2").sound).toBe("azan.mp3");
  });

  test("reschedules Android alarms with the adjusted prayer and chosen lead time", async ({
    page,
  }) => {
    await installNativeApp(page);
    await open(page);
    const last = (list, tag) =>
      Date.parse(list.filter((n) => n.extra.tag === tag).at(-1)?.schedule.at);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
    expect(
      (await pending(page)).some((n) => n.extra.tag.startsWith("post-")),
    ).toBe(false);
    const original = last(await pending(page), "prayer-dhuhr");
    await page.evaluate(() => {
      localStorage.setItem("prayerAdjustments", JSON.stringify({ dhuhr: -4 }));
      NotificationSystem.settings.quietHours = false;
    });
    await page.locator(".post-panel summary").click();
    await page.selectOption("#post-dhuhr", "13");
    await page.selectOption("#preReminderMinutes", "17");
    await expect
      .poll(async () => last(await pending(page), "prayer-dhuhr"))
      .toBe(original - 4 * 60000);
    expect(last(await pending(page), "pre-dhuhr")).toBe(original - 21 * 60000);
    await expect
      .poll(async () => last(await pending(page), "post-dhuhr"))
      .toBe(original + 9 * 60000);
    const posts = (await pending(page)).filter((n) =>
      n.extra.tag.startsWith("post-"),
    );
    expect(
      posts.every(
        (n) =>
          n.channelId === "post_prayer_v1" &&
          !n.sound &&
          n.extra.tag === "post-dhuhr",
      ),
    ).toBe(true);
    await page.reload();
    await expect(page.locator("#post-dhuhr")).toHaveValue("13");
    await page.locator(".post-panel summary").click();
    await page.selectOption("#post-dhuhr", "0");
    await expect
      .poll(async () =>
        (await pending(page)).filter((n) => n.extra.tag.startsWith("post-")),
      )
      .toEqual([]);
  });

  test("without exact-alarm access alerts are scheduled inexact, so Android settings never open by themselves", async ({
    page,
  }) => {
    await installNativeApp(page, { exact: "denied" });
    await open(page);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
    expect(
      (await pending(page)).every((n) => n.isExactNotification === false),
    ).toBe(true);
    await page.evaluate(() => {
      window.__native.exact = "granted";
      return NotificationSystem.syncNative();
    });
    expect(
      (await pending(page)).every((n) => n.isExactNotification === true),
    ).toBe(true);
  });

  test("the page stands down: no Web Push, no page timers for prayers, no second adhan", async ({
    page,
  }) => {
    await installNativeApp(page);
    await open(page);
    const r = await page.evaluate(() => ({
      native: NotificationSystem.isNative,
      play: NotificationSystem.isPlayApp,
      permission: Notification.permission,
      hasAdhanFromTap: typeof NotificationSystem.adhanFromNotification,
    }));
    expect(r).toMatchObject({
      native: true,
      play: true,
      permission: "granted",
    });
    // a prayer that is due right now would normally make the page play the adhan; it must not
    const played = await page.evaluate(() => {
      let calls = 0;
      const orig = NotificationSystem.playAdhan;
      NotificationSystem.playAdhan = () => {
        calls++;
      };
      const d = new Date();
      NotificationSystem.settings.adhan = true;
      NotificationSystem.settings.prayerTimes = true;
      NotificationSystem.prayerTimes = {
        fajr: { hour: d.getHours(), minute: d.getMinutes() },
      };
      NotificationSystem.checkAdhan && NotificationSystem.checkAndNotify();
      NotificationSystem.playAdhan = orig;
      return calls;
    });
    expect(played).toBe(0);
  });

  test("the permission prompt is Android's, and allowing it schedules the alerts", async ({
    page,
  }) => {
    await installNativeApp(page, { permission: "prompt" });
    await open(page);
    expect(await page.evaluate(() => Notification.permission)).toBe("default");
    expect(await pending(page)).toHaveLength(0);

    const result = await page.evaluate(() =>
      NotificationSystem.enableNotifications(),
    );
    expect(result).toBe("granted");
    expect(await page.evaluate(() => window.__native.requested)).toBe(1);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
  });

  test("turning notifications off, or having no location, clears what Android holds", async ({
    page,
  }) => {
    await installNativeApp(page);
    await open(page);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
    await page.evaluate(() =>
      NotificationSystem.toggleSetting("enabled", false),
    );
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBe(0);

    await page.evaluate(() => {
      NotificationSystem.toggleSetting("enabled", true);
    });
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
    await page.evaluate(() => {
      localStorage.removeItem("prayer_lat");
      localStorage.removeItem("prayer_lng");
      localStorage.removeItem("userCity");
      localStorage.removeItem("current_location_name");
      NotificationSystem.toggleSetting("prayerTimes", true);
    });
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBe(0);
  });

  test("with the adhan switch off, prayers use the normal-sound channel", async ({
    page,
  }) => {
    await installNativeApp(page);
    await open(page);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
    await page.evaluate(() => NotificationSystem.toggleSetting("adhan", false));
    await expect
      .poll(
        async () =>
          (await pending(page))
            .filter((n) => /^prayer-/.test(n.extra.tag))
            .every((n) => n.channelId === "prayer_v1"),
        { timeout: 8000 },
      )
      .toBe(true);
    expect((await pending(page)).some((n) => n.sound)).toBe(false);
  });

  test("a test alert is shown at once through Android", async ({ page }) => {
    await installNativeApp(page);
    await open(page);
    await expect
      .poll(async () => (await pending(page)).length, { timeout: 8000 })
      .toBeGreaterThan(30);
    const before = (await pending(page)).length;
    const ok = await page.evaluate(() =>
      NotificationSystem.showNotification("اختبار", {
        body: "نص",
        forceEnable: true,
        data: { url: "./index.html" },
      }),
    );
    expect(ok).toBe(true);
    const list = await pending(page);
    const shown = list.find((n) => n.title === "اختبار");
    expect(list.length).toBe(before + 1);
    expect(shown.schedule).toBeUndefined(); // no schedule means: show now
    expect(shown.id).toBeGreaterThanOrEqual(100000);
  });

  test("tapping an alert opens the page it names", async ({ page }) => {
    await installNativeApp(page);
    await open(page);
    await page.waitForFunction(
      () => window.__native.listeners.localNotificationActionPerformed,
    );
    await Promise.all([
      page.waitForURL("**/pages/azkar.html*"),
      page.evaluate(() =>
        window.__native.listeners.localNotificationActionPerformed({
          notification: { extra: { url: "./pages/azkar.html?type=morning" } },
        }),
      ),
    ]);
    expect(page.url()).toContain("/pages/azkar.html?type=morning");
  });

  test.describe("Android «Alarms & reminders»", () => {
    const card = (page) => page.locator("#exactAlarmCard");

    test("the card shows while Android has not allowed exact alarms, and its button opens the setting", async ({
      page,
    }) => {
      await installNativeApp(page, { exact: "denied" });
      await open(page);
      await expect(card(page)).toBeVisible();
      await card(page).getByRole("button").click();
      expect(await page.evaluate(() => window.__native.exactOpened)).toBe(1);
    });

    test("no card once it is allowed", async ({ page }) => {
      await installNativeApp(page, { exact: "granted" });
      await open(page);
      await expect
        .poll(async () => (await pending(page)).length, { timeout: 8000 })
        .toBeGreaterThan(30);
      await expect(card(page)).toBeHidden();
    });

    test("no card before notifications are allowed (that comes first)", async ({
      page,
    }) => {
      await installNativeApp(page, { permission: "prompt", exact: "denied" });
      await open(page);
      await expect(card(page)).toBeHidden();
    });

    test("back from Android's setting with it allowed, the card goes and the alarms are sent again", async ({
      page,
    }) => {
      await installNativeApp(page, { exact: "denied" });
      await open(page);
      await expect(card(page)).toBeVisible();
      await expect
        .poll(async () => (await pending(page)).length, { timeout: 8000 })
        .toBeGreaterThan(30);
      const cancelledBefore = await page.evaluate(
        () => window.__native.cancelled,
      );

      await page.evaluate(() => {
        window.__native.exact = "granted";
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect(card(page)).toBeHidden();
      await expect
        .poll(() => page.evaluate(() => window.__native.cancelled), {
          timeout: 8000,
        })
        .toBeGreaterThan(cancelledBefore);
      await expect
        .poll(async () => (await pending(page)).length, { timeout: 8000 })
        .toBeGreaterThan(30);
    });
  });

  test("in a plain browser nothing changes", async ({ page }) => {
    await page.goto("/pages/notifications.html");
    await page.waitForFunction(() => typeof NotificationSystem !== "undefined");
    const r = await page.evaluate(() => ({
      nn: typeof window.NativeNotifications,
      native: NotificationSystem.isNative,
      ctor: String(window.Notification).includes("[native code]"),
    }));
    expect(r).toEqual({ nn: "undefined", native: false, ctor: true });
    await expect(page.locator("#exactAlarmCard")).toBeHidden();
  });
});

test("Android schedules the selected Adhan and Dua recording only for prayers", async ({
  page,
}) => {
  await installNativeApp(page);
  await open(page);
  for (const voice of ["mishary", "shaarawi", "off"]) {
    await page.selectOption("#duaVoice", voice);
    const id = voice === "off" ? "adhan_v2" : "adhan_" + voice + "_v1";
    const sound = voice === "off" ? "azan.mp3" : "azan_" + voice + ".mp3";
    await expect
      .poll(
        async () =>
          (await pending(page)).find((n) => n.extra.tag === "prayer-asr")
            ?.channelId,
      )
      .toBe(id);
    const list = await pending(page);
    expect(
      list
        .filter((n) => n.extra.tag.startsWith("prayer-"))
        .every((n) => n.sound === sound),
    ).toBe(true);
    expect(
      list
        .filter((n) => !n.extra.tag.startsWith("prayer-"))
        .every((n) => !n.sound),
    ).toBe(true);
    expect(
      await page.evaluate(
        (id) => window.__native.channels.find((c) => c.id === id).sound,
        id,
      ),
    ).toBe(sound);
  }
});

test("Featured Adhans use the correct Android channels with or without a Dua", async ({
  page,
}) => {
  await installNativeApp(page);
  await open(page);
  await chooseAdhan(page, "all", "a123");
  await page.locator("#prayerVoices summary").click();
  await chooseAdhan(page, "fajr", "a133");
  await chooseAdhan(page, "isha", "original");
  const sounds = async () => {
    const list = await pending(page);
    return ["fajr", "dhuhr", "isha"].map(
      (key) => list.find((n) => n.extra.tag === "prayer-" + key)?.sound,
    );
  };
  await expect
    .poll(sounds)
    .toEqual(["azan_a133.mp3", "azan_a123.mp3", "azan.mp3"]);
  await page.selectOption("#duaVoice", "shaarawi");
  await expect
    .poll(sounds)
    .toEqual([
      "azan_a133_shaarawi.mp3",
      "azan_a123_shaarawi.mp3",
      "azan_shaarawi.mp3",
    ]);
  expect(
    await page.evaluate(() =>
      window.__native.pending.every((n) => {
        if (!n.extra.tag.startsWith("prayer-")) return !n.sound;
        return window.__native.channels.some(
          (c) => c.id === n.channelId && c.sound === n.sound,
        );
      }),
    ),
  ).toBe(true);
});

test("Imported Adhan supplies Android PCM, Dua and channel fallback on deletion", async ({
  page,
}) => {
  await installNativeApp(page);
  await page.addInitScript(() => {
    const cap = window.Capacitor;
    cap.getPlatform = () => "android";
    cap.isPluginAvailable = (name) => name === "ZadAdhanFiles";
    const sizes = (window.importedSizes = {});
    cap.Plugins.ZadAdhanFiles = {
      supported: async () => ({ available: true }),
      begin: async ({ key }) => {
        sizes[key] = 0;
      },
      append: async ({ key, data }) => {
        sizes[key] += atob(data).length;
      },
      finish: async () => {},
      channel: async ({ key }) => ({ available: !!sizes[key] }),
      remove: async ({ id }) => {
        for (const key of Object.keys(sizes))
          if (key.startsWith("zad_" + id)) delete sizes[key];
      },
    };
  });
  await open(page);
  await expect(page.locator("#pickAdhan")).toBeEnabled();
  await page
    .locator("#adhanFile")
    .setInputFiles(
      require("node:path").resolve(__dirname, "../assets/adhan/qetami.mp3"),
    );
  const option = page.locator('#adhan-all option[value^="local_"]');
  await expect(option).toHaveCount(1, { timeout: 15000 });
  const id = await option.getAttribute("value");
  await chooseAdhan(page, "all", id);
  const channel = async () =>
    (await pending(page)).find((n) => n.extra.tag === "prayer-dhuhr")
      ?.channelId;
  const key = "zad_" + id;
  await expect.poll(channel, { timeout: 10000 }).toBe(key + "_off");
  await page.selectOption("#duaVoice", "mishary");
  await expect.poll(channel, { timeout: 15000 }).toBe(key + "_mishary");
  const sizes = await page.evaluate(() => window.importedSizes);
  expect(Math.floor(sizes[key + "_off"] / 48000)).toBe(133);
  expect((sizes[key + "_mishary"] - sizes[key + "_off"]) / 48000).toBeCloseTo(
    18,
    0,
  );
  await page.locator("#importedList .btn-secondary").click();
  await page.locator(".app-dlg-ok").click();
  await expect.poll(channel).toBe("adhan_mishary_v1");
  expect(await page.evaluate(() => window.importedSizes)).toEqual({});
});

test("lock screen display is opt-in, private and independent of prayer alerts", async ({
  page,
}) => {
  await installNativeApp(page);
  await page.addInitScript(() => {
    window.Capacitor.getPlatform = () => "android";
    window.Capacitor.isPluginAvailable = (name) => name === "ZadPrayerDisplay";
    window.Capacitor.Plugins.ZadPrayerDisplay = {
      update: async ({ options }) => {
        window.displayOptions = options;
      },
    };
  });
  await open(page);
  const options = () => page.evaluate(() => window.displayOptions);
  await expect.poll(options).toEqual({ enabled: false });
  await expect(page.locator("#lockOptions")).toBeHidden();
  const toggle = (id) =>
    page.locator("#" + id).evaluate((input) => input.click());
  await toggle("lockDisplay");
  await expect.poll(options).toMatchObject({
    enabled: true,
    countdown: true,
    highlight: true,
    city: false,
    schedule: { city: "", rtl: true },
  });
  const schedule = (await options()).schedule;
  expect(schedule.days).toHaveLength(14);
  expect(schedule.days[0].times).toHaveLength(6);
  await toggle("lockCity");
  await toggle("lockCountdown");
  await page.reload();
  await expect.poll(options).toMatchObject({
    countdown: false,
    city: true,
    schedule: { city: "Cairo" },
  });
  await toggle("toggleEnabled");
  await expect.poll(options).toEqual({ enabled: false });
});

test("older Android wrappers hide the lock screen settings", async ({
  page,
}) => {
  await installNativeApp(page);
  await open(page);
  await expect(page.locator("#lockCard")).toBeHidden();
});

test("Old Android wrappers keep original audible alarms with new web-only previews", async ({
  page,
}) => {
  await installNativeApp(page, { customAdhan: false });
  await open(page);
  await expect(page.locator("#nativeAdhanHint")).toBeVisible();
  await chooseAdhan(page, "all", "a123");
  await page.selectOption("#duaVoice", "mishary");
  await page.evaluate(() => NotificationSystem.syncNative());
  const prayers = (await pending(page)).filter((n) =>
    n.extra.tag.startsWith("prayer-"),
  );
  expect(prayers.length).toBeGreaterThan(20);
  expect(
    prayers.every((n) => n.channelId === "adhan_v2" && n.sound === "azan.mp3"),
  ).toBe(true);
  expect(
    await page.evaluate(() => NotificationSystem.adhanSource("fajr")),
  ).toContain("a123.mp3");
  expect(
    await page.evaluate(() =>
      window.__native.channels.some((c) => c.id.startsWith("azan_a123")),
    ),
  ).toBe(false);
});

test("Two unavailable imports with Dua off preserve the original prayer alarms", async ({
  page,
}) => {
  await installNativeApp(page);
  await open(page);
  const result = await page.evaluate(async () => {
    const a = "local_" + "a".repeat(32),
      b = "local_" + "b".repeat(32);
    ZadAdhans.tracks.push(
      { id: a, ar: "A", local: true },
      { id: b, ar: "B", local: true },
    );
    ZadImports.channel = async () => {
      throw new Error("Storage unavailable");
    };
    NotificationSystem.settings.adhanVoices = { all: a, isha: b };
    NotificationSystem.settings.duaVoice = "off";
    return NotificationSystem.syncNative();
  });
  expect(result.ok).toBe(true);
  const prayers = (await pending(page)).filter((n) =>
    n.extra.tag.startsWith("prayer-"),
  );
  expect(prayers.length).toBeGreaterThan(20);
  expect(
    prayers.every((n) => n.channelId === "adhan_v2" && n.sound === "azan.mp3"),
  ).toBe(true);
});
