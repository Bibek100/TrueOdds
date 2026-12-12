# TrueOdds

Stats, form and bookmaker odds in one place, turned into plain win chances.

Live site: https://bibek100.github.io/NFLBetingAssistant/

## What it does

- **Win chances from the odds.** Bookmaker prices become a percentage per outcome, with the bookmaker's margin removed.
- **Matches this week.** Every upcoming match in a soccer league with home, draw and away chances and the total goals line.
- **NFL game preview.** Win probability, pass and rush defence compared, offence and defence stats with league ranks.
- **Game-by-game detail.** A card per week or match: result, scorers and key stats.
- **Top scorers, form, head-to-head and league tables.**

Covers the NFL, the Champions League, Premier League, La Liga, Serie A, Bundesliga and Ligue 1.

## How it is built

A React single-page app hosted on GitHub Pages. It has no server: the browser reads ESPN's public feeds directly. The full design, its limits and the planned next steps are in [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md).

## Run it locally

This repository holds the app's `src` folder. Place it inside a Create React App project (React 19, MUI 7, axios), then:

```
npm install
npm start
npm test
```

## Disclaimer

Information only, not betting advice. Not affiliated with ESPN or any bookmaker.
