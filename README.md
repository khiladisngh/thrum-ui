# Thrum UI (Open Source · MIT)

Free, MIT-licensed animated React UI components, charts, tunable Frosted and Liquid Glass foundations, optional Web Audio sound tokens, and 1,067 stroke icons from Thrum.

Everything in this repository is plain TypeScript and SVG source code built for React 19, Tailwind CSS v4, Motion, and shadcn/ui projects.

## What is included

- **82 free React UI and chart components** (`registry/thrum/ui/`)
- **5 shared foundations** (`registry/thrum/lib/`): motion tokens, Web Audio sound synthesis, chart geometry, theme tokens, and 60 fps Frosted/Liquid Glass materials
- **1,067 MIT icons** as both raw 24x24 stroke SVGs (`icons/`) and typed React components (`registry/thrum/icons/`)
- **87 registry manifests** (`registry/items/`)

## Shared foundations

- `thrum-chart`: Scales, ticks, smooth paths, colour slots, number formatting, and the size and keyboard-cursor hooks every Thrum chart draws through. No dependencies beyond React.
- `thrum-material`: Frosted and liquid glass for every surface in the library. Set data-material on the page and menus, dialogs and cards turn translucent, with a real refracting rim on liquid glass and solid fallbacks.
- `thrum-motion`: Shared durations, easings and springs, plus a reduced-motion hook. Data marks settle without overshoot; only chrome may spring.
- `thrum-sound`: Sixteen short interface sounds in one key, synthesised in the browser with no audio files, levelled and limited. Off until the visitor turns it on.
- `thrum-theme`: The Bench palette as a shadcn theme: warm greys, one amber signal colour and six chart colours checked for colour-blind readers, in light and dark.

## Free components by group

- **Blocks (2):** `app-shell`, `sign-in-form`
- **Charts (4):** `bar-chart`, `chart-legend`, `chart-tooltip`, `sparkline`
- **Controls (8):** `button-group`, `button`, `copy-button`, `icon-button`, `segmented-control`, `sound-toggle`, `toggle-group`, `toggle`
- **Display (14):** `avatar-group`, `avatar`, `badge`, `card`, `data-table`, `kbd`, `link`, `separator`, `skeleton`, `spinner`, `status-dot`, `table`, `tag`, `typography`
- **Effects (1):** `text-shimmer`
- **Feedback (3):** `alert`, `banner`, `empty-state`
- **Inputs (24):** `calendar`, `checkbox-group`, `checkbox`, `combobox`, `date-input`, `date-picker`, `date-range-picker`, `field`, `fieldset`, `form`, `input-group`, `input-otp`, `input`, `label`, `native-select`, `number-input`, `password-input`, `radio-group`, `search-field`, `select`, `slider`, `switch`, `textarea`, `theme-switcher`
- **Layout (7):** `accordion`, `aspect-ratio`, `carousel`, `collapsible`, `list`, `resizable-panels`, `scroll-area`
- **Navigation (4):** `breadcrumb`, `pagination`, `sidebar`, `tabs`
- **Numbers (1):** `animated-number`
- **Overlays (13):** `alert-dialog`, `command-palette`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `hover-card`, `menubar`, `navigation-menu`, `popover`, `sheet`, `toast`, `tooltip`
- **Progress (1):** `progress-bar`

## Thrum Pro

This public repository contains the complete MIT-licensed free library and icon set. Thrum Pro adds 86 additional advanced charts, data blocks, and ready-made dashboards under a one-time commercial licence.

## Licence

All code, components, manifests, and icons in this repository are released under the [MIT License](./LICENSE).
