# AGFA DPS Analytics — Commercial Intelligence Dashboard

A single-dashboard prototype for **AGFA-Gevaert's DPS (Digital Print & Chemicals) division**, providing commercial intelligence and forward-looking analytics built from real Excel data files extracted from SAP BW/BEx and CO-PA.

## Overview

This dashboard consolidates AGFA DPS division financials (FY2024 actuals through FY2026 budget) into seven analytical tabs:

| Tab | Focus |
|-----|-------|
| **Executive Pulse** | Morning intelligence brief, KPI strip, revenue bridge waterfall, landing zone projection, revenue quality radar, risk watch list |
| **Revenue & Projections** | Monthly revenue trends (3-year), budget variance, FY2026 projection with confidence bands, cumulative tracking |
| **Aftermarket Economics** | Installed base analysis (~1,010 machines), per-machine ink + service economics, product-level aftermarket revenue |
| **Margin Intelligence** | AMSP margin by product family (Jeti/Anapurna/Onset/OEM), margin bridge waterfall, division-level contribution analysis |
| **What-If Simulator** | Interactive scenario modeling — adjust equipment units, ink price, service attach rate to see revenue/margin impact |
| **Order Intake** | Equipment order pipeline (units, deal size, product mix, regional split), order-to-revenue conversion tracking |
| **Data Assessment** | Data availability audit with "blocked" panel indicators showing which analyses require additional data feeds |

## Key Numbers (from real data)

- **FY2024 Revenue:** EUR 197.1M | **FY2026 Budget:** EUR 206.5M (+4.8%)
- **Product families:** Jeti Tauro, Anapurna, Onset, Oberon/OEM
- **Segments:** Sign & Display (86%), Industrial (9%), Packaging (5%)
- **Regions:** Europe (48%), North America (31%), LATAM (8%), ASPAC (5%)
- **Blended AMSP Margin:** 61.3% | **Aftermarket per machine:** EUR 116K/year

## Data Sources

All data is sourced from real AGFA DPS Excel reports, including:
- Revenue by category (Equipment, Inks, Service, Software)
- Revenue by region and business segment
- Contribution margin by product family and division
- Equipment unit volumes and order intake
- Service revenue trends (EU)
- Monthly seasonality patterns

**Note:** Some panels in the Data Assessment tab are marked as "blocked" where additional data feeds (e.g., customer-level detail, pipeline CRM data, warranty costs) are not yet available.

## Tech Stack

- **React 19** — UI framework
- **Vite 7** — Build tool and dev server
- **Recharts 3** — Charting library (bar, area, composed, radar, pie, scatter)
- **Sora + DM Mono** — Typography (Google Fonts, loaded at runtime)

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
agfa-demo/
  src/
    agfa_dps_analytics.jsx   # Single dashboard component (all 7 tabs)
    main.jsx                 # React entry point with theme provider
    theme.js                 # Light theme definition + ThemeContext
  index.html                 # HTML shell
  vite.config.js             # Vite configuration
  package.json
  firebase.json              # Firebase hosting config
```

## Deployment

The project includes Firebase hosting configuration. After building:

```bash
firebase deploy
```

## Notes

- This is a **single-dashboard prototype** — all analytics live in one file (`agfa_dps_analytics.jsx`)
- The theme uses a light palette by default (no dark/navy toggle in this prototype)
- Currency is EUR throughout (AGFA-Gevaert is a Belgian company)
- Seasonality patterns are derived from actual historical data, showing strong December concentration (1.45x average)
