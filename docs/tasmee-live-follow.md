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

These numbers are from the simulator, not from a phone with the real model.
