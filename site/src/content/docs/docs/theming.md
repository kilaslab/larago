---
title: Theming and components
description: Colour presets, Loopo tokens and the dashboard components.
---

The UI uses the [Loopo](https://github.com/jubayer910/Loopo) design system by Ingot UI, ported to Svelte 5 and React 19.

## Colour presets

| Preset | Accent |
| --- | --- |
| `loopo` | orange `#fd4b23` |
| `ocean` | blue `#2563eb` |
| `forest` | green `#16a34a` |
| `grape` | purple `#7c3aed` |
| `mono` | black and white |

The preset is one line in `resources/css/app.css`. Every preset file stays in `resources/css/themes/`, so switching later is changing that line:

```css
@import './themes/forest.css';
```

To make your own, copy a preset and change the `--fu-accent*` values. Each preset has a light and a `.dark` block.

## Tokens

`resources/css/loopo/tokens.css` holds the neutrals, lines, text, status and chart colours as `--fu-*` variables. Tailwind gets them as utilities: `bg-fu-surface`, `text-fu-muted`, `border-fu-line`, `rounded-fu-lg`, `shadow-fu-card`. The shadcn-svelte or shadcn/ui components read the same tokens, so both match.

## Components

Import from `@/components/loopo`:

| Component | Use |
| --- | --- |
| `KpiCard`, `DeltaChip` | A metric with its change |
| `LineChart` | A series with an optional comparison and an event marker |
| `CapsuleBars`, `PillMeter`, `Donut` | Bars, a progress meter, a share chart |
| `RankedList` | Top items with bars |
| `CohortHeatmap` | Retention by cohort |
| `StatusBadge`, `SegmentedControl`, `SearchField`, `EmptyState` | Small UI pieces |

The charts are plain SVG with no chart library.
