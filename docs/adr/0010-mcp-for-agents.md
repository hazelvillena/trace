# 0010 · MCP is how agents reach the vault

Status: Accepted · Date: 2026-11-27

## Context
Claude, Codex and other agents should read and add to the vault easily, without a custom integration for each.

## Decision
`apps/mcp` is an MCP server built on `vault-core`. It runs locally against the vault folder. First tools: `search`, `get`, `recent`, `themes`, `related`, `places`, `add_thought`.

## Consequences
- Agents see the same structure as the map: themes, clusters, links.
- Thoughts added by agents carry `source.kind: agent` and show as such on the map.
- Write tools stay few and explicit; agents never edit raw data (ADR 0002).
