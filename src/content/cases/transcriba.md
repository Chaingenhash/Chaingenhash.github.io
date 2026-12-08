---
order: 2
name: transcriba
title: Audio in, readable document out, nothing leaves the machine
seal:
  glyph: 記
  caption: write down
stack:
  - Rust
  - Tauri
  - whisper.cpp
metric: 3.9× faster with Vulkan on a laptop's integrated GPU (5-min clip)
repo: https://github.com/Chaingenhash/transcriba
short:
  problem: Transcribing a meeting took a terminal, a hand-installed whisper.cpp, ffmpeg and a script. I wanted a one-click desktop app for non-technical users on Linux and Windows, with no audio leaving the machine.
  calls: Local only, with cloud rejected on privacy rather than cost. CPU is the contract and GPU a bonus, and the document names the backend that actually ran, read from whisper.cpp's own log rather than the build flag.
  wrong: Bundled fonts landed in the wrong folder inside the installer, which would have broken PDF output in every installed copy and could not happen in development. The review pass caught a release workflow that would have published empty releases.
  change: Move the pipeline out of the Tauri command into the core library, where the CLI and the app have already drifted apart, and stop copying the whole audio signal before resampling.
---

## Problem

Turning a meeting recording into something readable took a terminal, a hand-installed whisper.cpp, a downloaded model, an exact ffmpeg command and a Python script to turn subtitle cues into prose. That worked for one person on one laptop. The people who needed it were not technical, ran Linux and Windows, and wanted a document they could read and edit. The audio could not leave their machines.

## Calls I made

### Local only, and cost was not the reason

Cloud transcription was rejected, although a hosted service ran the same model for about four cents per hour of audio. The design spec gives the reason:

> The decision is about GDPR exposure once colleagues upload recordings we do not control.

### The document says which backend ran

whisper.cpp's Vulkan backend has documented ways of falling back to CPU silently, so the spec made CPU the contract and GPU a bonus, with backend reporting as "the substance of this feature". In the first build the caller hardcoded "CPU (N threads)". The fix reports GPU only when whisper.cpp's own log line says a device was used, never from the build flag.

### Measure the GPU first, with an exit set in advance

The plan predicted 1.5–2× on integrated graphics and set an off-ramp: under about 20%, leave the feature off. The measurement came back at 3.9×, so Vulkan went into the Linux releases. CUDA stayed opt-in and out of every installer: it needs the NVIDIA toolkit to build and only helps NVIDIA machines, which the target laptops are not.

### Change the Opus approach rather than force the plan

The plan's Opus decoder could not work: its library had only a pre-release and needed a separate Ogg parser. The agent escalated it to me, and I approved switching to an adapter that plugs libopus into the existing decoder.

| Comparison | Result | Conditions |
|---|---|---|
| CPU vs Vulkan | 431 s vs 110 s (3.9×), 638 vs 637 words | 5-minute Portuguese clip, production model, laptop integrated GPU, 12 threads, one run each |
| Windows CPU vs Vulkan | about 4 h vs about 5 min per hour of audio | desktop with a discrete NVIDIA GPU, default model; method not recorded |
| MSVC vs clang-cl | 439.9 s vs 405.2 s (8.6%) | 3-minute speech clip, 4 threads, one CI run; under the 1.3× needed to switch toolchain |

## What the first build got wrong

### Fonts in the wrong folder (caught by building the real bundle)

Tauri's list form of the resources setting turns each `..` in a path into a literal `_up_` folder, so the PDF fonts landed two levels deeper than the code looked. Every installed copy would have failed to write a PDF, and development mode could never show it, because it reads fonts from the source tree. Building the Linux AppImage surfaced it; extracting the bundle confirmed it. The fix was the map form, which names the destination. A hand run of the AppImage later produced both documents.

### Releases with nothing attached (caught by the review pass)

The release workflow looked for installers under the app folder, but cargo writes to the workspace root. With unmatched files allowed, it would have gone green while publishing a draft release with nothing attached. The whole-branch review found it and traced it to a code block in the plan. The carry-forward notes record the lesson:

> Paths and globs in plan snippets are unverified until something matches them.

### Installers built for one CPU (caught by CI)

ggml was compiled for the native CPU of whichever CI runner built it. A cached build restored onto a different runner aborted with an illegal-instruction error. Shipped installers would have crashed the same way on older machines. The fix pinned a portable instruction-set baseline and changed the cache key.

### Windows did not have to be CPU-only (caught on real hardware)

Windows shipped CPU-only on the spec's belief that Vulkan fails to register on MSVC static builds, a belief never retested. The retest build failed on Windows' 260-character path limit, not the expected bug. With a shorter build path it reported `GPU (Vulkan0)` on real hardware. CI could not settle this: its runners have no GPU.

## What I'd change

- Move the pipeline into the core library. The Tauri command is the pipeline today, and the CLI and app already differ on output naming, progress clamping, font lookup and thread control.
- Typed errors across the IPC boundary. Errors cross as plain strings, so the Portuguese interface shows failures in English.
- Stop copying the whole decoded signal before resampling. Peak memory is about twice the audio data, and one run was killed for running out of memory under other load.
- A settings screen. The spec promises a force-CPU option that does not exist, and the model-path override needs a terminal.
- Retest inherited premises earlier. The Windows GPU belief reached a tagged release before anyone built it to check.
