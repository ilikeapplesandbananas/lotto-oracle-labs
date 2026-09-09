# SA Lotto Picks

SA Lotto Picks is a South African lottery companion app for generating cryptographically secure quick picks, recording past draw results, and tracking lottery spending versus winnings.

## Features

- Generate ticket lines for:
  - **LOTTO** — 6 numbers from 1–52 plus a Bonus Ball.
  - **PowerBall** — 5 numbers from 1–50 plus a PowerBall from 1–16.
  - **Daily LOTTO** — 5 numbers from 1–36.
- Generate between 1 and 20 ticket lines at a time.
- Use Web Crypto’s cryptographically secure random number generator with rejection sampling to avoid modulo bias.
- Apply optional ticket filters for reduced jackpot-split risk, avoiding consecutive runs, odd/even balance, typical sum ranges, and high/low distribution.
- View each ticket’s number sum, bonus number, and generation details.
- Record past results and view a per-number frequency heatmap.
- Track money spent and winnings by date and game, including net result and percentage return.
- Keep tracker and draw-history data locally in the browser using `localStorage`.
- Use the responsive web interface on desktop and mobile devices.

## Important limitation

The app reproduces the official game formats and uses an unbiased random source, but it cannot predict future lottery results. Every draw is independent, and no algorithm, historical pattern, or filter can improve the mathematical odds of winning. Filters only select tickets matching the chosen preferences and may affect the likelihood of sharing a jackpot if a ticket happens to win.

## Technology

- React and TypeScript
- Vite
- TanStack Router
- Tailwind CSS and shadcn/ui-style components
- Web Crypto API
- Web Worker support for ticket generation
- Vitest for tests

## Development

Requirements: Node.js and npm.

```sh
npm install
npm run dev
```

The development server will print the local URL in the terminal.

Useful commands:

```sh
npm run build
npm run test
npm run lint
```

## Project pages

- `/` — Quick Pick generator
- `/stats` — Past-draw frequency heatmap
- `/tracker` — Spent-versus-won tracker

## Responsible play

This project is for entertainment and personal record keeping. Lottery play is for adults only. Set a budget and play responsibly.
