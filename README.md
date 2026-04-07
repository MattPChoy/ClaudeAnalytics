# Claude Analytics

A local web dashboard for visualising your [Claude Code](https://claude.ai/code) token usage, costs, and tool activity — powered by the JSONL logs in `~/.claude`.

![Dashboard](https://img.shields.io/badge/Vue_3-Vite-41b883?style=flat&logo=vuedotjs)

## Features

- **Token breakdown** — input, output, cache read, and cache creation tokens as a pie chart
- **Usage over time** — stacked line chart with configurable timespan (3h → 1 year) and resolution (hourly, daily, weekly); auto-refresh up to every 30s
- **Model breakdown** — donut chart showing token share by Claude model variant
- **Cost by project** — horizontal bar chart with estimated USD cost per project, including full path on hover
- **Tool usage** — horizontal bar chart of your most-used Claude Code tools
- **Stat cards** — total tokens, estimated cost, and top model at a glance
- **URL state** — timespan, resolution, and refresh interval are encoded in the URL for bookmarking

## Requirements

- Node.js 18+
- Claude Code with data in `~/.claude/projects/`

## Getting Started

```bash
git clone https://github.com/MattPChoy/ClaudeAnalytics.git
cd ClaudeAnalytics
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser.

## Scripts

| Command          | Description                                    |
| ---------------- | ---------------------------------------------- |
| `npm run dev`    | Start Vite dev server + Express API (with HMR) |
| `npm run build`  | Build frontend for production                  |
| `npm start`      | Serve production build on port 3000            |
| `npm run lint`   | Run ESLint with auto-fix                       |
| `npm run format` | Run Prettier                                   |

## How it works

The Express server (`server.js`) reads all `*.jsonl` files under `~/.claude/projects/` recursively. It extracts assistant messages that contain token usage data, computes costs using per-model pricing, and exposes a set of REST API endpoints consumed by the Vue frontend.

### Pricing

| Model             | Input      | Output   | Cache Write | Cache Read |
| ----------------- | ---------- | -------- | ----------- | ---------- |
| claude-opus-4-6   | $15/MTok   | $75/MTok | $18.75/MTok | $1.50/MTok |
| claude-sonnet-4-6 | $3/MTok    | $15/MTok | $3.75/MTok  | $0.30/MTok |
| claude-haiku-4-5  | $0.80/MTok | $4/MTok  | $1/MTok     | $0.08/MTok |

Unknown models fall back to Sonnet rates.

## Cross-platform

Works on macOS and Windows — all file paths use `path.join` and `os.homedir()`.
