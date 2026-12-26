/**
 * Reciter order and favourite reciters, shared by pages/audio.html and
 * pages/audio-new.html so both versions of the audio page list reciters the
 * same way and read the same stars.
 */
(function () {
  // These reciters sit right after «محمود علي البنا», in this order (ids from
  // json/audio-0*.json); everything else keeps its place. An id that no longer
  // exists is skipped.
  var TOP = ['immas-of-al-masjed-al-haram', "imams-of-the-prophet's-masjid", 'ahmed-nasr', 'muhammad-abadh', '76', 'abu-bakr-al-shatri', 'ahmed-al-nafis', '254', 'ahmed-bin-talib-hamid', '21136', '21181', '21188', '217', '219', '67', '64', '81', 'ghamdi', 'dosari', '221_alt', '240', 'mansour-al-salmi', '264', '286', '46'];

  // Reorders the array in place.
  function placeTop(list) {
    var byId = new Map(list.map(function (r) { return [String(r.id), r]; }));
    var top = TOP.map(function (id) { return byId.get(id); }).filter(Boolean);
    var inTop = new Set(top);
    var rest = list.filter(function (r) { return !inTop.has(r); });
    var at = rest.findIndex(function (r) { return r.id === 'banna_murattal'; });
    if (at < 0 || !top.length) return list;
    list.splice.apply(list, [0, list.length].concat(rest.slice(0, at + 1), top, rest.slice(at + 1)));
    return list;
  }

  // Reciters removed as duplicates of another entry (the same recordings). What a listener
  // kept under the removed id (stars, saved downloads) moves to the entry that stays.
  var MERGED = { '92': 'dosari', '220': '9', '245': 'mansour-al-salmi' };
  // Removed entries that played from another address: [old prefix, new prefix]. The file
  // names are the same (NNN.mp3), so a saved address moves to the same surah of the kept one.
  var MOVED = [['https://server14.mp3quran.net/mansor/', 'https://media.way2quran.com/mansour-al-salmi/hafs-an-asim/']];
  function movedUrl(u) {
    if (!u) return null;
    for (var i = 0; i < MOVED.length; i++) {
      var from = MOVED[i][0];
      if (u.indexOf(from) === 0 && /^\d{3}\.mp3$/.test(u.slice(from.length))) return MOVED[i][1] + u.slice(from.length);
    }
    return null;
  }
  function keptId(id) { var k = String(id); return MERGED[k] || k; }

  // Favourite reciters (the star) come first. Until the listener changes
  // something, these are the favourites; the stored list then replaces them.
  var KEY = 'favReciters';
  var DEFAULT_FAV = ['minshawi_new', 'ahmed-kaseb', 'haitham-al-dukhin', 'muhammad-abadh', 'ahmed-al-nafis', '219', 'islam-sobhi', 'abdul-rahman-musaad', '231'];

  function readFav() {
    try {
      var raw = localStorage.getItem(KEY);
      var a = raw === null ? null : JSON.parse(raw);
      if (Array.isArray(a)) return new Set(a.map(keptId));
    } catch (e) { /* storage blocked or bad JSON: defaults */ }
    return new Set(DEFAULT_FAV);
  }

  function toggleFav(id) {
    var set = readFav(), k = String(id);
    if (set.has(k)) set.delete(k); else set.add(k);
    try { localStorage.setItem(KEY, JSON.stringify(Array.from(set))); } catch (e) { /* ignore */ }
    return set.has(k);
  }

  window.ReciterPrefs = { TOP: TOP, DEFAULT_FAV: DEFAULT_FAV, KEY: KEY, placeTop: placeTop, readFav: readFav, toggleFav: toggleFav,
    MERGED: MERGED, MOVED: MOVED, movedUrl: movedUrl, keptId: keptId };
})();
