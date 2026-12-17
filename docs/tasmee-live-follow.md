# Live tasmee: following the reciter

How the live tasmee panel (`pages/quran.html?tasmee=1`, `js/quran/tasmee-pro-v2.js`) follows the words while the reciter recites, and why it changed.

## What went wrong before

- **Slow:** the page sent the last 12 s of audio every 1.5 s and the worker transcribed the last 7 s. A tick that landed while the model was still busy was dropped, so on a phone a new result came every 3 s or more, and each one re-listened to 7 s of audio.
- **Lost its place:** matching went word by word from the pointer. One misheard word, or two short words heard as one, stopped it; it then waited for a "relocate" that needed four clean words in a row.
- **False mistakes:** a word the recogniser dropped once was counted as skipped at once.

## What it does now

- **Back-to-back windows** (`_v2StreamNext`): the next window is sent as soon as the worker returns the last one (with at least 0.3 s of new audio), and it holds the last 5 s. A 250 ms timer starts the first window and recovers if a result never comes (8 s).
- **Letter-level alignment** (`TasmeeAlign.follow` in `js/quran/tasmee-align.js`): the heard letters are aligned (Smith-Waterman, local) against the page letters around the pointer (12 words behind, 28 ahead). Long vowels ا و ي are cheap to drop or add, and letters recognisers confuse (ت/ط, س/ص/ث, ذ/ز/ظ/ض/د, ق/ك, ح/ه/خ, ع/ا, غ/ع) cost little. Spaces are ignored, so split and fused words match.
- Each page word in the window is graded heard, unclear or skipped. The pointer moves past heard and unclear words.
- **A skip is a mistake** only when it has three letters or more, two heard words follow it, and a second window agrees. Words heard in an earlier window that slid out of this one are not skips.
- **Jumps:** a window that starts ahead of the pointer is a jump only when it has three heard words and the next window carries on from it. A phrase that occurs more than once on the page (a refrain) does not move the place.
- **Starting mid-page:** the first place found is taken once a second window confirms it; the words before it are shown as context, not mistakes.

## Measured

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

## Full-page Tasmee preview against d45a1fd

Home's image choice opens pages/quran.html (Pro v2). The alternate
pages/quran_v2.html uses Pro v3 and is unchanged. Check the controlling
service worker and reload after activation to distinguish cached code
(v234 or earlier) from this revision (v235). No device cache was inspected.

The browser now checks the original matching text against the local QPC
Hafs display text with QuranTextSource. The latter is paired with plain
UthmanicHafs V20 so CSS can mask and highlight it. The existing coloured
marker font still draws the ayah digits. Attached stops and six differences
in compound spacing are mapped back onto the original word slots. The
fallback is the existing text in Amiri. The header, live row and control
dock share a flex column with the 15-line page. ResizeObserver refits the
text when the available space changes.

The 16 kHz microphone sends 1024-sample blocks (64 ms, previously 256 ms)
into the same 12 s rolling buffer. Each block can start a ready window.
The worker decodes up to 3.5 s per live request (previously 5 s), returns
CTC text and immediately gets the next eligible window. The unchanged
letter aligner confirms skips and jumps before updating the DOM. The turn
delay fell from 900 to 250 ms. Final scoring still uses the rolling buffer.

### Continuous replay

Used scripts/tasmee-replay.cjs clip and worker code, Alafasy (7), studio
recording with Quran.com word timings. Joined clips 17 and 18 on their
original timeline. Compared main and preview through the Home image
reader's _tpHandleStreamResult with real ONNX transcripts. A simulated
slow device took 80 ms plus 350 ms per second of window audio. Quantized
the input to each version's block size, advanced the page timer between
results and measured word end to pointer advance, excluding paint time.

| Segment | Words | Median seconds, main → preview | P90 seconds, main → preview |
| --- | ---: | ---: | ---: |
| Al-Baqarah page 17 | 139 | 2.75 → 1.93 | 4.31 → 3.50 |
| Start of page 18 | 20 | 2.76 → 1.89 | 4.45 → 3.17 |

Both runs reached all 159 timed positions without a flagged mistake.
First word on page 18 took 4.91 → 2.12 s. This did not reproduce the
reported multi-ayah lag. The model ran locally on CPU, not on Android.
Check the actual microphone, model choice, thermal throttling and cache
on a phone. Recite continuously through 17 → 18 and across the Al-Qamar
boundary. Check a deliberate skip and a repeated phrase separately.
