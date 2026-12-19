# Riad

When would a family have to cover its biggest bill? I built Riad for the Vercel hackathon to help employees compare two benefits plans month by month. After a voice or text interview, employees can move an event on a timeline and see which month gets more expensive.

[Try the demo](https://v0-riad.vercel.app/companion) · [Explore the comparison logic](lib/companion/year-ahead-utils.ts) · [Inspect the benefits tools](mcp/benefits-knowledge/tools.ts)

## Try Maya's year

Use the fictional demo profile and plans. Keep personal health and financial details out of the prototype.

1. Choose **Load profile**, then **Continue to Year-Ahead**.
2. Compare August under Argan PPO and Atlas HDHP + HSA. The plan cards show the year's largest monthly expense alongside the annual total.
3. In **Scenario rewind**, move the baby's arrival to June. Both plans peak two months earlier. Annual totals stay at $5,714 for Argan and $8,452 for Atlas. The family would need the money sooner.

## How I built it

| Part | What it does |
| --- | --- |
| [Interview](components/companion/phases/life-interview.tsx) | Accepts voice, text or the sample profile. The [companion agent](lib/agent/companion-agent.ts) can extract a structured profile and narrate results through the Vercel AI SDK. |
| [Plan comparison](lib/companion/year-ahead-utils.ts) | TypeScript adds monthly premiums and estimated event costs, then finds the most expensive month. The plan cards work without a language model. |
| [Benefits server](mcp/benefits-knowledge/server.ts) | Exposes plan lookup, comparison, projections and sample provider search through the Model Context Protocol (MCP). The agent tries HTTP first and can run the same tools in process. |
| [Check-in](workflows/companion-session.ts) | A Vercel Workflow timer schedules a follow-up. The [session API](app/api/companion/) streams updates to the Next.js interface using server-sent events. |

## Run locally

With Node.js 20.9 or later and pnpm, start Next.js and the local MCP server together.

```bash
pnpm install --frozen-lockfile
pnpm dev:all
```

Open [the companion](http://localhost:3000/companion). For a simpler setup, `pnpm dev` starts the app alone and exercises the in-process fallback. Without a gateway key, the demo uses a sample profile and scripted narration.

Run `pnpm test` offline to compare the plan cards with both benefits tools for Maya's base year and all three scenarios. They [apply the same rules](lib/companion/projection.ts) to each event. A shift changes the month and keeps the cost. A complete event in `adds` replaces any event with the same ID, including a shifted one. A new ID adds a separate event.

### Optional configuration

Copy [.env.local.example](.env.local.example) to `.env.local` to override these settings.

| Variable | Purpose |
| --- | --- |
| `AI_GATEWAY_API_KEY` | Enables model calls for profile extraction and narration. |
| `COMPANION_MODEL` | Defaults to `openai/gpt-4o-mini`. |
| `BENEFITS_MCP_URL` | Defaults to `http://localhost:8787/mcp`. |
| `BENEFITS_MCP_PORT` | Local server port, default `8787`. |
| `COMPANION_CHECKIN_DELAY_MS` | Demo timer delay, default `30000` milliseconds. |

To deploy your own copy on Vercel, import it as a Next.js project and configure any optional keys in project settings. [next.config.mjs](next.config.mjs) enables the Workflow runtime. Leave the MCP URL unset to use the local fallback when no server is available.

## Prototype limits

- The [sample plans](mcp/benefits-knowledge/data/plans.json) use illustrative costs. Riad has no carrier connection, enrollment action, authentication or persistent database.
- [Sessions](lib/agent/session-store.ts) live in memory. A timer that resumes on a different server can lose the session. Use **Simulate check-in** on the plan-year screen to preview the follow-up.
- The interface includes Spanish prompts. Most testing has been in English.
