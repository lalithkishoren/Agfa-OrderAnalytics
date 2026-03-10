# AGFA DPS Analytics — AI Assistant Instructions

## Project Overview

Single-dashboard React prototype for AGFA-Gevaert DPS (Digital Print & Chemicals) division.
Working directory: `D:\LalithAI\finAna\agfa-demo`
Key file: `src/agfa_dps_analytics.jsx` (~1,380 lines, contains all 7 tabs)

## Architecture

This is a simpler single-dashboard project (not a multi-dashboard app like finana-demo).

- `src/main.jsx` — Entry point. Renders `<AgfaDpsAnalytics/>` wrapped in `ThemeContext.Provider`.
- `src/theme.js` — Exports a single LIGHT theme object, `ThemeContext`, and `useTheme()`.
- `src/agfa_dps_analytics.jsx` — The entire dashboard: data constants, shared UI components, 7 tab components, and the main `AgfaDpsAnalytics` shell.

## Theme System

- `src/theme.js` exports a LIGHT theme as default (no dark/navy modes).
- `ThemeContext` created via `createContext(LIGHT)`.
- `useTheme()` returns the current theme object inside components.
- **`C = useTheme()` is ONLY valid inside React component function bodies.** Never reference `C.*` at module level.
- Module-level data must use literal hex values.

### Theme Tokens
```js
C.bg, C.panel, C.panelAlt, C.border
C.gold, C.teal, C.blue, C.rose, C.purple, C.orange, C.cyan, C.green
C.textPri, C.textSec, C.textMut
```

### Chart Palette (module-level constant `P`)
```js
P.blue    "#6366f1"
P.sky     "#38bdf8"
P.teal    "#14b8a6"
P.amber   "#f59e0b"
P.rose    "#f43f5e"
P.violet  "#8b5cf6"
P.orange  "#f97316"
P.emerald "#10b981"
P.slate   "#64748b"
P.pink    "#ec4899"
```

## Data Patterns

All data is sourced from real AGFA DPS Excel reports (not synthetic/generated). Key module-level constants:

| Constant | Description |
|----------|-------------|
| `REV_BY_CATEGORY` | Revenue by product category (Equipment, Inks, Service, Software, Others) — FY2024/LV2025/BT2026 |
| `REV_BY_REGION` | Revenue by geography (Europe, N.America, LATAM, ASPAC, Direct Export) |
| `REV_BY_SEGMENT` | Revenue by business segment (Sign & Display 86%, Industrial 9%, Packaging 5%) |
| `MARGIN_BY_PRODUCT` | AMSP margin by product family (Jeti, Anapurna, Onset, OEM Inks) |
| `MARGIN_BY_DIVISION` | Margin by division (Sign & Display, Industrial Inkjet) |
| `ORDER_INTAKE` | Monthly equipment orders (Jan–Feb 2026 only) |
| `EQUIP_UNITS` | Annual equipment unit volumes FY2023–BT2026 |
| `SERVICE_REV_EU` | EU service revenue trend FY2023–BT2026 |
| `MONTHLY_REV` | 36-month revenue series (2024–2026) built from seasonality |
| `MONTHLY_MARGIN` | Monthly margin profile showing December compression |
| `REVENUE_BRIDGE` | Waterfall data: FY2024 → FY2026 revenue bridge |
| `INSTALLED_BASE` | Derived aftermarket economics (~1,010 active machines) |
| `REV_QUALITY` | Composite revenue quality score (5 dimensions) |

### Key Business Numbers
```
FY2024 Revenue:  €197.1M
FY2025 Latest:   €191.2M
FY2026 Budget:   €206.5M
Blended AMSP:    61.3%
Installed base:  ~1,010 machines
Aftermarket/yr:  €116K per machine (€67K ink + €49K service)
Seasonality:     [0.65, 0.72, 0.95, 0.82, 0.88, 1.20, 0.90, 0.78, 1.05, 0.92, 0.85, 1.45]
```

## Component Structure

### Shared Components (in agfa_dps_analytics.jsx)
- `KpiCard` — Metric card with accent border, delta indicator, optional subtitle
- `SectionTitle` — Section header with optional subtitle
- `Panel` — Bordered container with shadow
- `BlockedPanel` — Red-bordered panel for "data not available" sections
- `CustomTooltip` — Recharts tooltip with EUR formatting
- `WaterfallBar` — Reusable waterfall chart (stacked BarChart pattern)

### Tab Components
- `TabExecutivePulse` — Morning brief, KPIs, revenue bridge, landing zone, quality radar, risks
- `TabRevenueProjections` — Revenue trends, projections, cumulative tracking
- `TabAftermarketEconomics` — Installed base, per-machine economics
- `TabMarginIntel` — Product/division margins, margin bridge waterfall
- `TabWhatIf` — Interactive sliders for scenario modeling
- `TabOrderPipeline` — Equipment order intake analysis
- `TabDataAssessment` — Data availability audit, blocked panels

### Waterfall Chart Pattern
```
Stacked BarChart:
  Bar 1: dataKey="base"  fill="transparent"  (invisible spacer)
  Bar 2: dataKey="bar"   fill={cell color}   (visible bar)
Positive: base = running total before, bar = positive amount
Negative: base = running total after, bar = |negative amount|
Totals:   base = 0, bar = total value
```

## Typography
```js
const FONT = { fontFamily: "'Sora','sans-serif'" };
const MONO = { fontFamily: "'DM Mono','monospace'" };
```
Fonts loaded via Google Fonts `@import` in the main component render.

## Currency
All values in EUR (€). AGFA-Gevaert is headquartered in Belgium.

## Build & Dev
```bash
npm run dev      # Vite dev server
npm run build    # Production build → dist/
npm run preview  # Preview production build
firebase deploy  # Deploy to Firebase hosting
```
