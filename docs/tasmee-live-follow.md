# Live tasmee: following the reciter

How the live tasmee panel (`pages/quran.html?tasmee=1`, `js/quran/tasmee-pro-v2.js`) follows the words while the reciter recites, and why it changed.

## What went wrong before

- **Slow:** the page sent the last 12 s of audio every 1.5 s and the worker transcribed the last 7 s. A tick that landed while the model was still busy was dropped, so on a phone a new result came every 3 s or more, and each one re-listened to 7 s of audio.
- **Lost its place:** matching went word by word from the pointer. One misheard word, or two short words heard as one, stopped it; it then waited for a "relocate" that needed four clean words in a row.
- **False mistakes:** a word the recogniser dropped once was counted as skipped at once.

## What it does now

- **Back-to-back windows** (`_v2StreamNext`): the next window is sent as soon as the worker returns the last one (with at least 0.3 s of new audio), and it holds the last 3.5 s. Each 1,024-sample audio callback (64 ms at 16 kHz) also checks for a ready window. The first window needs one second of audio. A 250 ms timer remains as a watchdog for a missing reply (8 s timeout). Pausing still scores the available rolling buffer of up to 12 s.
- A completed page turns after 250 ms only if recording is still active and the pointer is still at the end.
- **Letter-level alignment** (`TasmeeAlign.follow` in `js/quran/tasmee-align.js`): the heard letters are aligned (Smith-Waterman, local) against the page letters around the pointer (12 words behind, 28 ahead). Long vowels ا و ي are cheap to drop or add, and letters recognisers confuse (ت/ط, س/ص/ث, ذ/ز/ظ/ض/د, ق/ك, ح/ه/خ, ع/ا, غ/ع) cost little. Spaces are ignored, so split and fused words match.
- Each page word in the window is graded heard, unclear or skipped. The pointer moves past heard and unclear words.
- **A skip is a mistake** only when it has three letters or more, two heard words follow it, and a second window agrees. Words heard in an earlier window that slid out of this one are not skips.
- **Jumps:** a window that starts ahead of the pointer is a jump only when it has three heard words and the next window carries on from it. A phrase that occurs more than once on the page (a refrain) does not move the place.
- **Starting mid-page:** the first place found is taken once a second window confirms it; the words before it are shown as context, not mistakes.

## Historical measurements with 5 s windows

`node scripts/tasmee-follow-sim.cjs` plays a simulated reciter (pauses at ayah ends, 2 % skipped words) and a simulated recogniser (dropped, split, fused, misheard words; clipped edge words) over 16 mushaf pages, 6 runs each, through both pipelines. No audio or model runs: inference time is modelled as 0.08 s + IPS × window length.

| IPS (s per s of audio) | followed old → new | false mistakes old → new | median lag old → new |
| ---------------------- | ------------------ | ------------------------ | -------------------- |
| 0.10 (fast phone)      | 93.0 % → 99.6 %    | 7.0 % → 0.4 %            | 1.48 s → 0.54 s      |
| 0.18 (mid phone)       | 93.0 % → 99.2 %    | 7.0 % → 0.8 %            | 2.03 s → 1.16 s      |
| 0.35 (slow phone)      | 91.0 % → 98.7 %    | 8.8 % → 1.3 %            | 4.05 s → 2.52 s      |

Real skips caught: old 154/160, new 135/160. The old pipeline caught more because it counted almost every gap as a skip, which is also where its false mistakes came from.

These numbers are from the simulator.

## Real model replay

`node scripts/tasmee-replay.cjs` runs the real Quran model (the worker's own mel and CTC code on onnxruntime-node, one thread) over real recitations from quran.com with word timings: 8 pages (3, 50, 250, 300, 377, 450, 529, 582) by Alafasy, Husary and Minshawi. Each page is played as it would be heard live, window by window, through both pipelines; the model's time per window is multiplied by `PHONE_FACTOR` to stand for a phone. A second pass adds noise and a thin, phone-like sound. Lag is the time from the reciter finishing a word to the word showing.

Slow phone (`PHONE_FACTOR=10`, about 0.2 to 0.3 s of model time per second of audio):

| Reciter, sound      | followed old → new | false mistakes old → new | median lag old → new |
| ------------------- | ------------------ | ------------------------ | -------------------- |
| Alafasy, studio     | 99.5 % → 100 %     | 5 → 0                    | 3.86 s → 2.22 s      |
| Alafasy, phone-like | 99.1 % → 100 %     | 9 → 0                    | 3.88 s → 2.19 s      |
| Husary, studio      | 98.5 % → 99.9 %    | 15 → 1                   | 3.04 s → 1.27 s      |
| Husary, phone-like  | 98.6 % → 100 %     | 14 → 0                   | 3.09 s → 1.31 s      |
| Minshawi, studio    | 98.0 % → 99.2 %    | 13 → 1                   | 3.58 s → 1.86 s      |

With `PHONE_FACTOR=3` (a fast phone) the old pipeline already followed 99 % or more; the new one made no false mistakes for any reciter and showed words about 1 s sooner (median lag 0.1 to 0.3 s against 1.0 to 1.4 s). On Minshawi page 250 both pipelines miss a few words the same way, which points at the word timings for that page rather than the follow.

Not covered: a real phone's own speed and microphone, and a reciter who is not a trained qari.

## Continuous replay across pages 17 and 18

Compared the image reader at 53444bf with the 3.5 s window through Home → image Mushaf in Chromium. Used the replay script's Alafasy recording (reciter 7), word timings and local ONNX worker decoder. Joined the two clips on the original surah timeline and fed each timed transcript to the panel's stream handler. Modelled inference at 80 ms plus 350 ms per second of audio, with 256 ms capture blocks before and 64 ms after. Measured from word end to pointer advance, excluding paint.

| Segment | Timed words | Median lag before → after | P90 before → after |
| --- | ---: | ---: | ---: |
| Page 17 | 139 | 2.74 → 1.87 s | 4.31 → 3.50 s |
| Start of page 18 | 20 | 2.76 → 1.61 s | 4.45 → 3.17 s |

Both runs reached all 159 timed positions without a flagged mistake. The first word on page 18 took 4.91 s before and 2.12 s after. These figures cover one studio recording with simulated device timing. Android microphone latency and sustained on-device inference remain unverified.

## Rejecting unrelated recitation on the open page

Tasmee needs agreement on both sides of a transcript window before it follows
the text. At the start it also needs a whole word at the current pointer, or
two whole words in the proposed region. A few similar letters elsewhere in
the transcript are not evidence of the selected ayah. On pause, a final
verse candidate cannot reveal a whole ayah, switch pages or add a wrong-passage
entry unless the transcript supports that complete verse.

A regression plays Al-Fatiha transcripts while Al-Imran page 50 is selected.
Before the guard, even `بسم الله الرحمن الرحيم الحمد` could reveal the first
two ayahs of Al-Imran without an error. With the guard, all 245 contiguous
one-to-ten-word Al-Fatiha windows leave the pointer unchanged. A correct
Al-Imran opening still advances through ayah 2. The separate final check also
rejects an artificially high-scoring page-50 candidate against an Al-Fatiha
transcript.

In a 159-word Alafasy transcript replay across pages 17–18 with simulated
inference time, both builds reached every timed word and turned the page
with no mistakes. Page 17 median lag was 1.93 → 1.97 s (p90 unchanged at
3.50 s); page 18 remained at 1.89 s median. This measures browser transcript
handling, not physical microphone performance.

A deterministic 34-page transcript sample found no wrong advances after the
guard (baseline: 35/1,020 unrelated windows at startup, 62/1,226 windows from
confusable page pairs, and 93/1,020 unrelated windows after following had
started). It followed 269/272 correct windows immediately, versus 272/272
before. The three delayed cases all started with three short words; adding
two next correct words started each one. This is a sample, not a
whole-corpus accuracy guarantee: identical wording across different passages
cannot necessarily be distinguished from speech alone.

During live recording, a short non-scoring notice asks the reciter to check
the page after three informative, distinct unmatched windows. Each must add
new words beyond the audio already considered. Brief fragments and repeated
overlapping windows cannot trigger it; it never names a surah or adds a
mistake. Confident progress or restarting, pausing, or turning the page
clears the pending notice state. This changes no audio windows or inference
scheduling.
