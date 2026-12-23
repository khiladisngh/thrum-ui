<div align="center">

# Thrum UI

**Free, MIT-licensed animated React UI components, charts, tunable Frosted and Liquid Glass foundations, synthesised browser sound, and 1,067 stroke icons.**

[![License: MIT](https://img.shields.io/github/license/khiladisngh/thrum-ui?style=flat-square&color=FFB200&labelColor=14171A)](./LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/khiladisngh/thrum-ui/ci.yml?branch=main&style=flat-square&label=CI&labelColor=14171A)](https://github.com/khiladisngh/thrum-ui/actions/workflows/ci.yml)
[![Free Components](https://img.shields.io/badge/Free%20Components-84-FFB200?style=flat-square&labelColor=14171A)](#free-components-by-group)
[![MIT Icons](https://img.shields.io/badge/MIT%20Icons-1,067-FFB200?style=flat-square&labelColor=14171A)](./icons)
[![Foundations](https://img.shields.io/badge/Foundations-6-FFB200?style=flat-square&labelColor=14171A)](#shared-foundations)
[![React 19](https://img.shields.io/badge/React-19-14171A?style=flat-square&labelColor=272D33)](#what-is-included)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4-14171A?style=flat-square&labelColor=272D33)](#what-is-included)
[![GitHub Stars](https://img.shields.io/github/stars/khiladisngh/thrum-ui?style=flat-square&color=FFB200&labelColor=14171A)](https://github.com/khiladisngh/thrum-ui/stargazers)

</div>

---

Every component, chart, foundation, and icon in this repository is plain, copyable TypeScript and SVG source code built for **React 19**, **Tailwind CSS v4**, **Motion**, and **shadcn/ui** projects. No opaque runtime package, no lock-in, and zero account required.

## Highlights

| Pillar | What you get |
|---|---|
| **Instrument motion** | Numbers roll cleanly, bars and lines animate without overshoot, and ambient effects stop immediately under `prefers-reduced-motion`. |
| **60 fps Frosted Glass** | Set `data-material="frosted"` to turn panels, dialogs, and controls translucent with tunable transparency and fog blur. |
| **Liquid Glass** | Set `data-material="liquid"` for clear glass with a rim that bends the page behind it, with tunable refraction, rim width, colour split, glare and tint. Chromium bends; Safari and Firefox show clear glass with a lit edge. |
| **Synthesised Web Audio sound** | 16 subtle interface sounds synthesised directly in the browser with zero audio files. Silent by default until opted in. |
| **Accessible by default** | Single-tab-stop keyboard chart cursors (Arrow, Home, End, Escape), visually hidden data tables for screen readers, and verified light/dark contrast. |
| **1,067 MIT stroke icons** | Drawn on a unified 24x24 grid and shipped both as clean raw SVGs (`icons/`) and typed React components (`registry/thrum/icons/`). |
| **Web & hardware ready** | Runs smoothly inside standard web apps as well as embedded Chromium, Electron, and Tauri hardware displays. |

## Repository layout

```text
.
├── icons/                  # 1,067 raw 24x24 MIT stroke SVGs organized by category
├── registry/
│   ├── items/              # 90 shadcn-compatible JSON manifests (tier: free)
│   └── thrum/
│       ├── icons/          # 1,067 typed React icon components
│       ├── lib/            # 6 shared foundations (motion, sound, chart, theme, glass)
│       └── ui/             # 84 free animated UI & chart components
├── LICENSE                 # MIT License
└── README.md
```

## Shared foundations

| Foundation | What it provides |
|---|---|
| `icon` | Zero-dependency 24px SVG icon base with opt-in CSP-safe CSS motion. |
| `thrum-chart` | Scales, ticks, smooth paths, colour slots, number formatting, and the size and keyboard-cursor hooks every Thrum chart draws through. No dependencies beyond React. |
| `thrum-material` | Frosted and liquid glass for every surface in the library. Set data-material on the page and menus, dialogs and cards turn translucent, with a real refracting rim on liquid glass and solid fallbacks. |
| `thrum-motion` | Shared durations, easings and springs, plus a reduced-motion hook. Data marks settle without overshoot; only chrome may spring. |
| `thrum-sound` | Procedural Web Audio sound engine with four sonic profiles and 46 semantic UI cues. Synthesised in the browser with zero audio files, levelled and soft-limited. |
| `thrum-theme` | The Bench palette as a shadcn theme: warm greys, one amber signal colour and six chart colours checked for colour-blind readers, in light and dark. |

## Free components by group

| Group | Count | Components |
|---|---:|---|
| **Blocks** | 2 | `app-shell`, `sign-in-form` |
| **Charts** | 4 | `bar-chart`, `chart-legend`, `chart-tooltip`, `sparkline` |
| **Controls** | 8 | `button-group`, `button`, `copy-button`, `icon-button`, `segmented-control`, `sound-toggle`, `toggle-group`, `toggle` |
| **Display** | 15 | `avatar-group`, `avatar`, `badge`, `card`, `data-table`, `icon-surface`, `kbd`, `link`, `separator`, `skeleton`, `spinner`, `status-dot`, `table`, `tag`, `typography` |
| **Effects** | 1 | `text-shimmer` |
| **Feedback** | 3 | `alert`, `banner`, `empty-state` |
| **Inputs** | 24 | `calendar`, `checkbox-group`, `checkbox`, `combobox`, `date-input`, `date-picker`, `date-range-picker`, `field`, `fieldset`, `form`, `input-group`, `input-otp`, `input`, `label`, `native-select`, `number-input`, `password-input`, `radio-group`, `search-field`, `select`, `slider`, `switch`, `textarea`, `theme-switcher` |
| **Layout** | 7 | `accordion`, `aspect-ratio`, `carousel`, `collapsible`, `list`, `resizable-panels`, `scroll-area` |
| **Navigation** | 4 | `breadcrumb`, `pagination`, `sidebar`, `tabs` |
| **Numbers** | 1 | `animated-number` |
| **Overlays** | 14 | `alert-dialog`, `command-palette`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `floating-action-bar`, `hover-card`, `menubar`, `navigation-menu`, `popover`, `sheet`, `toast`, `tooltip` |
| **Progress** | 1 | `progress-bar` |

## Free (MIT) vs Thrum Pro

| Included | Thrum UI (MIT, this repo) | Thrum Pro (one-time licence) |
|---|---|---|
| React UI & chart components | **84** free components | All **170** components (+86 Pro) |
| Ready-made multi-chart dashboards | Included primitives | **7 complete dashboards** wired to live sample data |
| MIT SVG & React icons | **1,067** icons | **1,067** icons |
| Tunable Frosted and Liquid Glass & sound foundations | Included | Included |
| Plain TypeScript source ownership | MIT License | Yours to keep forever, no subscription |

## Licence

All components, shared foundations, manifests, and icons in this repository are released under the [MIT License](./LICENSE).
