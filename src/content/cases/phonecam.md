---
order: 1
name: phonecam
title: A spare phone as a low-latency webcam
seal:
  glyph: 写
  caption: to film
stack:
  - Rust
  - Android
  - H.264 over RTP
metric: "p50 ~95 ms, capture to virtual camera, 720p30 over Wi-Fi"
repo: https://github.com/Chaingenhash/phonecam
short:
  problem: "I wanted a spare Android phone to work as a webcam for my Linux laptop with latency that feels like a USB camera, and with an app and receiver I own end to end."
  calls: "A native app sending plain RTP to a Rust receiver instead of WebRTC; Device Owner dropped for a boot trampoline so any phone works; USB transport parked; bitrate kept at 4 Mbps after the agent's A/B showed no visible gain."
  wrong: "A review pass found that the first pairing design let a rogue client on the LAN pair with no human involved. Hardware runs exposed an impossible latency reading from a clock mismatch, a waxy picture I noticed in a call, and a boot start that Android 14+ refused."
  change: "I would build the adaptive bitrate and keyframe requests the spec promised, close the parked pairing gap, and repeat the latency numbers under fixed lighting and over a full hour."
---

## Problem

I wanted a spare Android phone to be the webcam for my Linux laptop. Existing apps already do this; I wanted to own the whole stack, with no third-party apps, ads or accounts. The priorities, in order: latency that feels like a USB webcam, picture quality within that budget, and no fiddling: open a call in Firefox and the camera is there. The target was p50 under 100 ms and p95 under 150 ms, from capture to the frame written to the virtual camera.

## Calls I made

### A native pipeline, not WebRTC

The spec weighed three approaches: a native app sending RTP over UDP to a Rust receiver, WebRTC on both ends, or a page in the phone's browser. I picked the native app. WebRTC is a heavy dependency with a jitter buffer I would not control. The browser page must stay in the foreground and cannot start by itself. The recorded cost: loss handling and rate adaptation became ours to build.

### Drop Device Owner, after choosing it

The first spec made the app a Device Owner, which needs a factory reset. I reversed that to keep an APK that works on any phone. A spike on the phone showed that a camera service started at boot was refused, but one started through an invisible activity could open the camera. I chose that trampoline over Device Owner and over a manual open after reboot.

### Park the USB transport

The first spec had USB as an automatic fallback, which I had asked for. Once Wi-Fi was measured at p50 around 95 ms, I parked it: I rarely connect the phone by USB, so it was low value. The spec records the cheapest way back if Wi-Fi turns unreliable: USB tethering, so the existing UDP path runs unchanged.

### Tune the camera from the PC, keep the bitrate at 4 Mbps

For the picture fix below I chose phone defaults overridable from the PC's config file, rather than hard-coded values needing a reinstall for every tweak. The plan's rule: keep 4 Mbps unless 8 Mbps is visibly sharper, since less Wi-Fi load means fewer freezes. With the phone propped and a static scene, the agent compared 1:1 crops and saw no visible difference; I decided to stay at 4 Mbps.

### Keep a grace period before stopping the camera

The camera runs only while an app uses it. The first hardware test logged Teams taking and releasing the camera repeatedly while joining (seven usage events in about 23 seconds), so the 10-second grace before `stop` stayed.

## What the first build got wrong

### Pairing that needed no human (caught by the review pass)

In the first pairing design the phone showed a code and the PC compared it; the phone itself checked only a MAC that any client running the protocol can produce. The Plan 2 final review found that a rogue client on the LAN could pair during the pairing window with no human involved. From the Plan 2 design doc:

> The phone is the device that ends up trusting a PC, so the phone must be the one checking the human-carried code.

I chose to reverse the direction: the PC shows the code, the user types it on the phone, the phone compares. The crypto did not change.

### An impossible latency reading (exposed by the first hardware run)

During the first hardware run with clock sync, the latency the agent measured came out impossible: about −2.2 hours, according to the project's findings. That exposed a clock mismatch. The camera reported realtime timestamps but the encoder used the monotonic clock, so samples were off by the phone's accumulated deep sleep. The fix: the phone checks the first encoded frame against both clocks, and the PC drops samples below 0 or above 10 s.

### A soft, waxy picture (noticed by me, in a real call)

The Meet self-view looked soft and waxy next to a photo from the same camera. The first build used Android's recording template unchanged; a spike found ISO 1200–3200 indoors, with fast noise reduction smearing the noise. High-quality edges, minimal noise reduction and sharpness 4 became the defaults. Low light is still the main limit.

### Boot start refused on Android 14+ (my reboot test, second phone)

The boot start that worked on the Android 13 phone failed when I ran the reboot test on an Android 17 phone with the overlay permission off. The run showed the camera service type refused, the process killed after 17 s, and the PC still searching. The fix shows a "phonecam is not running" notification that opens the app.

### Measured latency

A mid-range Android 13 phone on 5 GHz Wi-Fi, laptop on Wi-Fi through the same access point, Firefox 152, 1280×720 at 30 fps.

| Measurement | Result | Conditions |
|---|---|---|
| Glass-to-glass, Teams call | p50 ≈ 125 ms, max ≈ 165 ms (±30 ms) | phone films a millisecond clock; 5 screenshots; includes browser and Teams |
| Capture → virtual camera | p50 107, p95 120 ms | clock sync over the control channel; one-minute Meet call |
| Same, after tuning, 4 Mbps | p50 94–97, p95 99–104 ms | 10 s windows; brighter room |

The findings note that part of the last improvement was lighting, not code.

## What I'd change

- **Build the rate adaptation the spec promised.** Adaptive bitrate and keyframe requests were spec goals, deferred plan after plan. The phone still ignores `set_bitrate`; recovery from loss waits for the next periodic keyframe.
- **Close the parked pairing gap.** An attacker who spoofs mDNS can restart pairing before the code is entered, and restarts do not count toward the three-attempt limit. The findings name the cheap fix: count every reveal.
- **Measure under fixed conditions.** The best number is muddied by lighting, and the spec's one-hour no-growth test and suspend/resume mid-call have no recorded hardware result. I would rerun the latency measurements under fixed light and over a full hour before quoting the number widely.
