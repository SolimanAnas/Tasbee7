// The audio and display names stay on this device. Only opaque IDs enter settings.
(function (root) {
  "use strict";
  const catalog = root.ZadAdhans;
  const cap = root.Capacitor;
  const android = cap?.getPlatform?.() === "android";
  const bridge =
    android && cap.isPluginAvailable?.("ZadAdhanFiles")
      ? cap.Plugins.ZadAdhanFiles
      : null;
  const store = "recordings";
  const rate = 24000;
  const limit = 25 * 1024 * 1024;
  const maxSeconds = 600;
  const assetRoot = new URL("../assets/", document.currentScript.src);
  let db;
  function transaction(mode, request) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const operation = request(tx.objectStore(store));
      tx.oncomplete = () => resolve(operation.result);
      tx.onabort = () => reject(tx.error);
    });
  }
  function attach(record) {
    const { id, name, duration, blob } = record;
    catalog.tracks.push({
      id,
      ar: name,
      en: name,
      duration,
      local: true,
      src: URL.createObjectURL(blob),
    });
  }
  async function load() {
    if (android && (!bridge || !(await bridge.supported()).available))
      return false;
    db = await new Promise((resolve, reject) => {
      const req = indexedDB.open("zad-adhan-files", 1);
      req.onupgradeneeded = () =>
        req.result.createObjectStore(store, { keyPath: "id" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const rows = await transaction("readonly", (s) => s.getAll());
    for (const record of rows) {
      if (/^local_[a-f0-9]{32}$/.test(record.id) && record.blob instanceof Blob)
        attach(record);
    }
    return true;
  }
  const ready = load().catch(() => false);

  async function decode(blob) {
    if (!blob.size || blob.size > limit) throw new Error("Invalid audio size");
    // Inspect media metadata before allocating decoded PCM. Compressed files
    // smaller than 25 MB can still contain hours of sound.
    const url = URL.createObjectURL(blob);
    const probe = new root.Audio();
    probe.preload = "metadata";
    try {
      const duration = await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error("Audio metadata unavailable")),
          10000,
        );
        probe.onloadedmetadata = () => {
          clearTimeout(timer);
          resolve(probe.duration);
        };
        probe.onerror = () => {
          clearTimeout(timer);
          reject(new Error("Invalid audio"));
        };
        probe.src = url;
      });
      if (!Number.isFinite(duration) || duration <= 0 || duration > maxSeconds)
        throw new Error("Invalid duration");
    } finally {
      probe.onloadedmetadata = probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
      URL.revokeObjectURL(url);
    }
    const context = new root.OfflineAudioContext(1, 1, rate);
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    if (
      !audio.length ||
      !Number.isFinite(audio.duration) ||
      audio.duration > maxSeconds ||
      audio.numberOfChannels < 1 ||
      audio.numberOfChannels > 8
    )
      throw new Error("Invalid duration");
    return audio;
  }

  // Stream mono PCM in small chunks. Android wraps the result in a seekable WAV
  // so a notification can finish without the WebView or original SD card.
  async function writeAudio(key, audio) {
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) =>
      audio.getChannelData(i),
    );
    for (let start = 0; start < audio.length; start += 48000) {
      const count = Math.min(48000, audio.length - start);
      const bytes = new Uint8Array(count * 2);
      const view = new DataView(bytes.buffer);
      for (let i = 0; i < count; i++) {
        let sample = 0;
        for (const data of channels) sample += data[start + i];
        view.setInt16(
          i * 2,
          32767 * Math.max(-1, Math.min(1, sample / channels.length)),
          true,
        );
      }
      let binary = "";
      for (let i = 0; i < bytes.length; i += 8192)
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      await bridge.append({ key, data: btoa(binary) });
    }
  }

  async function prepare(key, audio, voice) {
    await bridge.begin({ key });
    try {
      await writeAudio(key, audio);
      if (voice) {
        const res = await fetch(new URL("dua_" + voice + ".mp3", assetRoot));
        if (!res.ok) throw new Error("Dua unavailable");
        await bridge.append({ key, data: btoa("\0".repeat(28800)) });
        await writeAudio(key, await decode(await res.blob()));
      }
      await bridge.finish({ key });
    } catch (error) {
      await bridge.abort({ key }).catch(() => {});
      throw error;
    }
  }
  async function channel({ id, track, voice, name }) {
    if (!bridge) throw new Error("Android bridge unavailable");
    const args = { key: id, name };
    if ((await bridge.channel(args)).available) return;
    const row = await transaction("readonly", (s) => s.get(track.id));
    await prepare(id, await decode(row.blob), voice);
    if (!(await bridge.channel(args)).available)
      throw new Error("Channel unavailable");
  }

  async function add(file) {
    if (!(await ready) || !file.size || file.size > limit)
      throw new Error("Cannot import");
    // Copy bytes instead of saving a reference to a removable file.
    const blob = new Blob([await file.arrayBuffer()], {
      type: file.type.startsWith("audio/") ? file.type : "audio/mpeg",
    });
    const audio = await decode(blob);
    const seconds = Math.floor(audio.duration);
    const id =
      "local_" +
      Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
    const name =
      file.name
        .replace(/\.[^.]+$/, "")
        .trim()
        .slice(0, 80) || file.name.slice(0, 80);
    const row = {
      id,
      name,
      duration:
        Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"),
      blob,
    };
    if (bridge) await prepare("zad_" + id + "_off", audio, null);
    try {
      await transaction("readwrite", (s) => s.add(row));
    } catch (error) {
      if (bridge) await bridge.remove({ id });
      throw error;
    }
    attach(row);
    return id;
  }

  async function rename(track, value) {
    const name = value.trim().slice(0, 80);
    if (!track.local || !name) throw new Error("Missing name");
    const row = await transaction("readonly", (s) => s.get(track.id));
    if (!row) throw new Error("Missing file");
    await transaction("readwrite", (s) => s.put({ ...row, name }));
    track.ar = track.en = name;
  }

  async function remove(track) {
    if (!track.local || !catalog.tracks.includes(track)) return;
    if (bridge) await bridge.remove({ id: track.id });
    await transaction("readwrite", (s) => s.delete(track.id));
    catalog.tracks.splice(catalog.tracks.indexOf(track), 1);
    URL.revokeObjectURL(track.src);
  }
  root.ZadImports = { ready, add, rename, remove, channel };
})(window);
