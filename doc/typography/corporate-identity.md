# Walter — Corporate Identity

Survey Mark system: topographic registration tick (`+`) paired with Helvetica Neue. Rendered directly from the repository SVG files.

- **System:** LV95 Tick / Helvetica Neue
- **Source:** `doc/typography/`
- **Palette:** Black `#0e0e0e` · Paper / White `#ffffff` · Blood red `#8a0f14` (the app's `--main`; the cross on black or green: `#e2696c`, its `--main-text` in the dark) · Dark green `#163826` · Camouflage `#163826` `#2f4a2c` `#40382a` `#0b1a12` · Pink camouflage `#b8477a` `#d0709b` `#8f3560` `#5e1f40` · Rainbow `#b3202a` `#d4601c` `#c99212` `#1f7a3d` `#1f5fae` `#6a2c91` (the last two only as animated wordmarks, for About, their cross white)

---

## 01 · App Icons (`doc/typography/icons/`)

| C · Black / Red + | D · Paper / Red + | A · Red / 4-tick | B · Red / Pure W+ | E · Green / Red + | F · Camo / Red + |
| :---: | :---: | :---: | :---: | :---: | :---: |
| ![Icon C Black](icons/walter-icon-c-black.svg) | ![Icon D Paper](icons/walter-icon-d-paper.svg) | ![Icon A Grid](icons/walter-icon-a-grid.svg) | ![Icon B Pure W+](icons/walter-icon-b-pure.svg) | ![Icon E Dark Green](icons/walter-icon-e-green.svg) | ![Icon F Camouflage](icons/walter-icon-f-camo.svg) |
| `walter-icon-c-black.svg` | `walter-icon-d-paper.svg` | `walter-icon-a-grid.svg` | `walter-icon-b-pure.svg` | `walter-icon-e-green.svg` | `walter-icon-f-camo.svg` |

## 02 · Full Lockups (`doc/typography/logos/walter-lockup-*.svg`)

| Black | Light | Red | Dark green | Camouflage |
| :---: | :---: | :---: | :---: | :---: |
| ![Walter lockup black](logos/walter-lockup-black.svg) | ![Walter lockup light](logos/walter-lockup-light.svg) | ![Walter lockup red](logos/walter-lockup-red.svg) | ![Walter lockup dark green](logos/walter-lockup-green.svg) | ![Walter lockup camouflage](logos/walter-lockup-camo.svg) |
| `walter-lockup-black.svg` | `walter-lockup-light.svg` | `walter-lockup-red.svg` | `walter-lockup-green.svg` | `walter-lockup-camo.svg` |

## 03 · Minimal Wordmarks — Text + Cross Only (`doc/typography/logos/walter-wordmark-*.svg`)

| Black | Light | Red | Dark green | Camouflage |
| :---: | :---: | :---: | :---: | :---: |
| ![Walter wordmark black](logos/walter-wordmark-black.svg) | ![Walter wordmark light](logos/walter-wordmark-light.svg) | ![Walter wordmark red](logos/walter-wordmark-red.svg) | ![Walter wordmark dark green](logos/walter-wordmark-green.svg) | ![Walter wordmark camouflage](logos/walter-wordmark-camo.svg) |
| `walter-wordmark-black.svg` | `walter-wordmark-light.svg` | `walter-wordmark-red.svg` | `walter-wordmark-green.svg` | `walter-wordmark-camo.svg` |

## 04 · Animated Wordmarks — 90° Cross (`doc/typography/logos/walter-wordmark-*-animated.svg`)

Each variant rotates its registration cross (`+`) by 90° around `(392, 52)` with a pause between turns, respecting `prefers-reduced-motion`.

| Black | Light | Red | Dark green | Camouflage |
| :---: | :---: | :---: | :---: | :---: |
| ![Walter wordmark black animated](logos/walter-wordmark-black-animated.svg) | ![Walter wordmark light animated](logos/walter-wordmark-light-animated.svg) | ![Walter wordmark red animated](logos/walter-wordmark-red-animated.svg) | ![Walter wordmark dark green animated](logos/walter-wordmark-green-animated.svg) | ![Walter wordmark camouflage animated](logos/walter-wordmark-camo-animated.svg) |
| `walter-wordmark-black-animated.svg` | `walter-wordmark-light-animated.svg` | `walter-wordmark-red-animated.svg` | `walter-wordmark-green-animated.svg` | `walter-wordmark-camo-animated.svg` |

| Pink camouflage | Rainbow |
| :---: | :---: |
| ![Walter wordmark pink camouflage animated](logos/walter-wordmark-camo-pink-animated.svg) | ![Walter wordmark rainbow animated](logos/walter-wordmark-rainbow-animated.svg) |
| `walter-wordmark-camo-pink-animated.svg` | `walter-wordmark-rainbow-animated.svg` |

## 05 · Scale Check (In Use: Icon C Black)

The site's icons (`web/public/favicon.svg`, `web/public/icons/`) are icon C, with the cross in `#e2696c`.

| 60px | 32px | 16px | On light (52px) | On dark (52px) |
| :---: | :---: | :---: | :---: | :---: |
| <img src="icons/walter-icon-a-grid.svg" width="60" height="60" alt="60px" /> | <img src="icons/walter-icon-a-grid.svg" width="32" height="32" alt="32px" /> | <img src="icons/walter-icon-a-grid.svg" width="16" height="16" alt="16px" /> | <img src="icons/walter-icon-a-grid.svg" width="52" height="52" alt="On light" /> | <img src="icons/walter-icon-c-black.svg" width="52" height="52" alt="On dark" /> |
| `60px` | `32px` | `16px` | `walter-icon-a-grid.svg` | `walter-icon-c-black.svg` |

## 06 · Colour Palette (`web/src/ui/index.css`)

The app's colours, for the light and the dark look.

![Walter colour palette, light and dark](palette.svg)

| Name | Light | Dark | For |
| --- | --- | --- | --- |
| `--bg` | `#f9f9f7` | `#0d0d0d` | Page background |
| `--surface` | `#fcfcfb` | `#1a1a19` | Raised surface |
| `--panel` | `rgba(252, 252, 251, 0.96)` | `rgba(26, 26, 25, 0.96)` | Panels, over the map |
| `--fg` | `#0b0b0b` | `#f0efec` | Text |
| `--fg-2` | `#52514e` | `#c3c2b7` | Secondary text |
| `--muted` | `#898781` | `#898781` | Muted text |
| `--grid` | `#e1e0d9` | `#2c2c2a` | Grid lines |
| `--axis` | `#c3c2b7` | `#383835` | Axis lines |
| `--border` | `rgba(11, 11, 11, 0.1)` | `rgba(255, 255, 255, 0.1)` | Borders |
| `--hover` | `rgba(11, 11, 11, 0.05)` | `rgba(255, 255, 255, 0.06)` | Pointed at |
| `--ok` | `#006300` | `#0ca30c` | Success |
| `--err` | `#d03b3b` | `#e66767` | Error |
| `--accent` | `#e5322d` | `#f0534e` | What's chosen (a connection, the day) |
| `--main` | `#8a0f14` | `#b92d32` | Blood red, filled: main buttons, what's switched on |
| `--main-text` | `#8a0f14` | `#e2696c` | Blood red as text or a thin line |
| `--selected` | `--main-text`, 20 % | the same | Behind what's switched on or picked |
| `--blue` | `#1f6fc9` | `#5aa2e6` | Public transport, rain |
| `--amber` | `#d9a21b` | `#f2c14e` | Lunch |
| `--warn` | `#b86e00` | `#f0a81e` | Text in amber: a detour |
