const assert = require("node:assert/strict");
const {
  KEY,
  COOLDOWN,
  SESSION_GAP,
  PLAY_URL,
  COPY,
  readState,
  qualify,
  eligible,
  localDay,
} = require("../../js/review-toast.js");
const day = 86400000;
const now = new Date(2027, 0, 2, 12).getTime();
const storage = (value) => ({
  getItem: (key) => {
    assert.equal(key, KEY);
    return value;
  },
});
let state = readState(storage(null));
assert.equal(eligible(state, now), false);
state = qualify(state, now);
assert.equal(state.sessions, 1);
assert.equal(qualify(state, now + SESSION_GAP - 1), state);
state = qualify(state, now + SESSION_GAP);
assert.equal(state.days.length, 1);
state = qualify(state, now + day);
assert.equal(eligible(state, now + day), false);
state = qualify(state, now + 2 * day);
assert.equal(eligible(state, now + 2 * day), true);
const shown = { ...state, lastShown: now + 2 * day };
assert.equal(eligible(shown, shown.lastShown + COOLDOWN - 1), false);
assert.equal(eligible(shown, shown.lastShown + COOLDOWN), true);
assert.equal(
  eligible({ ...shown, optedOut: true }, shown.lastShown + 4 * COOLDOWN),
  false,
);
assert.equal(readState(storage("{")), null);
assert.equal(
  readState({
    getItem: () => {
      throw Error("blocked");
    },
  }),
  null,
);
assert.equal(
  readState(
    storage(JSON.stringify({ days: ["invalid", "2027-01-01", "2027-01-01"] })),
  ).days.length,
  1,
);
assert.equal(localDay(now), "2027-01-02");
assert.deepEqual(
  Object.keys(COPY).sort(),
  [
    "ar",
    "en",
    "ckb",
    "tr",
    "ur",
    "hi",
    "bn",
    "id",
    "fr",
    "es",
    "ml",
    "fa",
  ].sort(),
);
for (const strings of Object.values(COPY)) assert.equal(strings.length, 5);
assert.equal(
  PLAY_URL,
  "https://play.google.com/store/apps/details?id=io.github.solimananas.twa",
);
console.log(
  "Review invitation: eligibility, distinct days, session gap, storage, cooldown, opt-out, all locales and official URL passed.",
);
