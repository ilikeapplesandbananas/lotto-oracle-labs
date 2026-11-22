# SA Lotto Picks (`lotto-oracle-labs`)

**Live Website:** [https://ilikeapplesandbananas.github.io/lotto-oracle-labs/](https://ilikeapplesandbananas.github.io/lotto-oracle-labs/)

## Description

**SA Lotto Picks** is a clean, lightweight web app built specifically for South Africa's National Lottery games (**LOTTO**, **PowerBall**, and **Daily LOTTO**). It combines a cryptographically secure **Smart Pick Engine**, a **Past Draws & Frequency Heatmap**, and a private **Spend vs. Won Tracker** in one fast, minimalist interface.

Everything runs directly in your browser—no accounts, no tracking, no backend server—and your logged draws and ticket budget stay stored privately on your own device (`localStorage`).

---

## Why This Project Exists

Most lottery number generators either dump dozens of confusing switches on screen or make false "AI prediction" claims. Because every fair lottery draw is mathematically independent, **no algorithm can predict future winning numbers**.

Instead, SA Lotto Picks focuses on the two areas where probability, combinatorics, and game theory actually make a difference:

1. **Reducing Jackpot-Split Risk:** Empirical lottery studies (Henze; Ziemba & MacLean) show that human players heavily cluster on calendar dates (`1–31`, especially months `1–12`), lucky numbers (`3, 7, 11, 13, 21`), multiples of `5` or `7`, arithmetic progressions, consecutive runs, and playslip grid lines (rows, columns, and diagonals). Avoiding these crowded patterns reduces the chance of sharing a pari-mutuel prize if your numbers win.
2. **Maximizing Multi-Line Coverage:** When playing `2–10` lines at once, independent random picks often repeat the same numbers and pairs across lines. This engine uses greedy covering-design diversity to maximize unique pool coverage and diversify Bonus/PowerBall selections across your batch.

---

## Supported South African Games

| Game | Format | Ticket Price | Draw Days | Jackpot Odds |
| :--- | :--- | :--- | :--- | :--- |
| **LOTTO** | 6 numbers from 1–52 + Bonus Ball (from same pool) | R5 / line | Wed & Sat (closes 20:40) | 1 in 20,358,520 |
| **PowerBall** | 5 numbers from 1–50 + PowerBall (1–16) | R10 / line | Tue & Fri (closes 20:40) | 1 in 33,900,160 |
| **Daily LOTTO** | 5 numbers from 1–36 (no bonus, rolldown jackpot) | R3 / line | Daily (closes 20:40) | 1 in 376,992 |

---

## Key Features

### 1. Smart Number Generator (`/`)
- **Zero-clutter controls:** Pick your game, select `1`, `2`, `3`, `5`, or `10` lines (matching the 10-board SA playslip limit) with live ZAR cost, and click **Generate smart picks**.
- **Web Crypto + Web Worker engine:** Draws unbiased candidates with `crypto.getRandomValues` rejection sampling off the main thread, evaluates 72 candidates per line, and randomly tie-breaks among top-scoring elites so every click stays fresh.
- **Transparent scoring:** Each ticket shows a `0–100` strength badge that expands on click to display `Split-safe`, `Pattern-free`, `Balance` (hypergeometric sum centrality, parity, high/low split, decade spread), and `Sum / >31` count.
- **Batch coverage & copy:** Displays average batch strength and pool coverage percentage across multiple lines, with 1-click **Copy** for individual lines or **Copy all**.

### 2. Past Draws & Frequency Heatmap (`/stats`)
- Log real draw results per game and view a color-scaled heatmap showing how frequently each ball has appeared, along with the most drawn numbers.
- Logged draws automatically feed into the Smart Pick Engine so generated tickets avoid echoing recent winning combinations.

### 3. Spend vs. Won Tracker (`/tracker`)
- Track ticket spend and winnings by date and game.
- View real-time **Total Spent**, **Total Won**, **Net Result**, **Return %**, and a per-game breakdown—saved locally on your device only.

---

## Project Structure

```text
src/
├── main.tsx                        # React SPA entry point
├── router.tsx                      # TanStack Router setup (GitHub Pages basepath aware)
├── styles.css                      # Design tokens (oklch), ball & card utilities
├── components/
│   ├── SiteHeader.tsx              # Top navigation (Generator, Draws, Tracker)
│   ├── TicketGenerator.tsx         # Unified game/line controls & batch summary
│   ├── TicketRow.tsx               # Ticket display, copy action & score breakdown
│   └── LottoBall.tsx               # Ceramic main ball & gold bonus ball UI
├── hooks/
│   └── use-ticket-batch.ts         # Off-thread worker hook + local draw sync
├── lib/
│   ├── lotto.ts                    # CSPRNG, anti-split scorer & multi-line optimizer
│   ├── lotto.worker.ts             # Web Worker batch runner
│   ├── lotto.test.ts               # Vitest unit test suite (17 tests)
│   └── store.ts                    # localStorage state & ZAR formatter
└── routes/
    ├── __root.tsx                  # App shell & dynamic page title sync
    ├── index.tsx                   # Generator page (/)
    ├── stats.tsx                   # Past Draws & Heatmap page (/stats)
    └── tracker.tsx                 # Spend Tracker page (/tracker)
```

---

## Tech Stack

- **React 19** & **TypeScript**
- **Vite 8** & **Tailwind CSS v4**
- **TanStack Router** (file-based client-side routing)
- **Web Crypto API** & **Web Workers**
- **Vitest** for unit testing
- **GitHub Actions & GitHub Pages** for automated static deployment

---

## Local Development

Requires **Node.js 20+** and **npm**.

```sh
git clone https://github.com/ilikeapplesandbananas/lotto-oracle-labs.git
cd lotto-oracle-labs
npm install
npm run dev
```

### Available Commands

```sh
npm run dev      # Start local dev server
npm run test     # Run unit tests with Vitest
npm run lint     # Run ESLint + Prettier checks
npm run build    # Build production static site into dist/
npm run preview  # Preview the production build locally
```

---

## Deployment

Every push to `main` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which runs the test suite, builds the static site (`dist/` with `404.html` SPA fallback), and publishes it to **GitHub Pages** at:

**https://ilikeapplesandbananas.github.io/lotto-oracle-labs/**

---

## Responsible Play

This project is for entertainment and personal record-keeping only. No software can guarantee or improve the mathematical odds of winning a lottery draw. Lottery play is strictly for adults (**18+**). Set a budget and play responsibly.
