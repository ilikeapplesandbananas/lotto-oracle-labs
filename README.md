# SA Lotto Picks (`lotto-oracle-labs`)

> A fast, minimalist South African lottery companion web app powered by a cryptographically secure **Smart Pick Engine**, past-draw frequency heatmap, and private on-device spend tracker.

**Live Site:** https://ilikeapplesandbananas.github.io/lotto-oracle-labs/

---

## Overview

**SA Lotto Picks** generates quick picks for South Africa's three flagship National Lottery games—**LOTTO**, **PowerBall**, and **Daily LOTTO**—using Web Crypto (`crypto.getRandomValues`) rejection sampling paired with an off-thread multi-objective optimizer. Instead of cluttering the screen with manual toggles, it automatically evaluates candidate pools to reduce jackpot-split risk and maximize number coverage across multiple lines.

All draw logs and spend records stay 100% local in your browser (`localStorage`) with no accounts, no tracking, and no backend server required.

---

## Supported South African Games

| Game | Format | Price / Line | Draw Schedule | Jackpot Odds |
| :--- | :--- | :--- | :--- | :--- |
| **LOTTO** | 6 from 1–52 + Bonus Ball (same pool) | R5 | Wed & Sat · closes 20:40 | 1 in 20,358,520 |
| **PowerBall** | 5 from 1–50 + PowerBall (1–16) | R10 | Tue & Fri · closes 20:40 | 1 in 33,900,160 |
| **Daily LOTTO** | 5 from 1–36 (no bonus, rolldown) | R3 | Daily · closes 20:40 | 1 in 376,992 |

---

## How the Smart Pick Engine Works

Every fair lottery draw is independent, so no algorithm can predict winning numbers or improve the raw mathematical odds of a single line. Instead, the engine runs in a Web Worker and optimizes the two factors mathematics **can** genuinely improve:

1. **Jackpot-Split Avoidance (Game Theory — Henze & Ziemba):**
   Players heavily cluster on calendar dates (`1–31`, especially months `1–12`), culturally salient numbers (`3, 7, 11, 13, 21`), multiples of `5` or `7`, arithmetic progressions, consecutive runs, and playslip grid rows/columns/diagonals. Scoring against these biases reduces the probability of sharing a pari-mutuel prize if a ticket wins.
2. **Combinatorial Balance:**
   Evaluates each candidate's sum centrality against the exact hypergeometric mean and standard deviation for that game, along with odd/even parity, low/high distribution, and decade spread.
3. **Multi-Line Covering Diversity:**
   When generating 2–10 lines, the optimizer greedily maximizes unique pool coverage, penalizes repeated number pairs across lines, and diversifies Bonus/PowerBall selections—while randomly tie-breaking among top elites via CSPRNG so every generation stays fresh.
4. **Past-Draw Echo Avoidance:**
   Any past draws logged on the **Draws** page are automatically checked so generated picks avoid echoing recent winning combinations.

---

## Features

- **Smart Generator (`/`):** Pick a game, choose `1 / 2 / 3 / 5 / 10` lines with live ZAR cost, generate picks off-thread, inspect each line's 0–100 strength breakdown (`Split-safe`, `Pattern-free`, `Balance`, `Sum / >31`), and copy individual lines or the full batch in one click.
- **Draws & Frequency Heatmap (`/stats`):** Log past results per game to view a per-number frequency heatmap and top drawn numbers. Logged draws feed directly into the Smart Engine.
- **Spend Tracker (`/tracker`):** Record ticket spend versus winnings by date and game to see total spent, total won, net result, and percentage return.

---

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 8** & **Tailwind CSS v4**
- **TanStack Router** (file-based client-side routing)
- **Web Crypto API** & **Web Workers**
- **Vitest** for unit testing
- **GitHub Actions + GitHub Pages** for automated static deployment

---

## Local Development

Requires **Node.js 20+** and **npm**.

```sh
npm install
npm run dev
```

### Useful Scripts

```sh
npm run test     # Run Vitest unit tests
npm run lint     # Lint with ESLint + Prettier
npm run build    # Build production static bundle to dist/
npm run preview  # Preview the production build locally
```

---

## Deployment (GitHub Pages)

This repository includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which automatically tests, builds, and deploys the static site to **GitHub Pages** on every push to `main`.

1. In your GitHub repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main` (or trigger **Deploy to GitHub Pages** manually from the **Actions** tab).

---

## Responsible Play

This project is for entertainment and personal record-keeping. Lottery play is strictly for adults (**18+**). Set a budget and play responsibly.
