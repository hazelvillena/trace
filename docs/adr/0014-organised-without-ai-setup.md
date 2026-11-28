# 0014 · Organised without any AI setup

Status: Accepted · Date: 2026-11-28

## Context
Many people want their thoughts organised but have no AI agent, account or key.

## Decision
Agents are an extra, never a requirement. Three layers:
1. **Trace organises for you.** The inbox understands every thought with our model. Nothing to set up.
2. **Useful with no AI at all.** Thoughts are always organised by time, place, who was near and kind; topics fall back to keywords and tapping to tag.
3. **Agents as a power-up.** Claude, Codex or any MCP client can ask, re-file and dig deeper (ADR 0010).

## Consequences
- The app never depends on the user having an agent or a key.
- Hosting understanding for others is a product cost, part of pricing.
- Features must degrade gracefully when understanding is missing.
