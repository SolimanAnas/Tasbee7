# «الأكثر استماعاً» — most-listened stats on the audio page

Status: idea, not started. Parked on purpose; pick it up when there are enough users for the numbers to mean something.

## Goal

Show a «الأكثر استماعاً» list on `pages/audio.html` like the one on way2quran: the top reciters / surahs of the last 7 days, with a play count for each, and (optionally) how many people are listening now.

## Why it needs a backend

The app is static and has no accounts or analytics. A phone only knows its own listening, so a shared count has to be collected on a server. Nothing can be computed in the app alone.

## Proposed design

1. **Event.** After a track has really played for about 30 s, the page sends one tiny anonymous event: `reciterId`, `surah`, and the riwaya. No user id, no IP kept, no device info.
2. **Collector.** A Cloudflare Worker (the repo already ships Workers in `worker/` and `server/`) writes each event to D1 or KV. Supabase would also work but adds a second service.
3. **Read endpoint.** The same Worker returns the top 10 of the last 7 days as small JSON, cached for a few minutes.
4. **UI.** A list on the audio page built from that JSON, reusing the reciter names and photos from `json/audio-0*.json`.

## Decisions to make first

- **Few plays at the start.** Hide the list until it passes a minimum number of plays, or it will look empty.
- **Fake events.** Anyone can post events. A simple limit per device per hour is enough for v1.
- **Privacy.** Keep it fully anonymous and say so in the privacy note. Events must queue while offline and be dropped if they can't be sent.
- **Live listeners.** Needs a heartbeat every 30–60 s from every open player. Leave it out of v1.
- **Surahs as well as reciters?** The way2quran screenshot lists a reciter with a surah per row.
- **Cost.** A Cloudflare Worker with a small database should stay in the free tier at the expected volume.

## First version

Event counter + Worker with the top-10 endpoint + the list on the audio page. No live listeners.
