# 0003 · One contract per boundary, types generated from schemas

Status: Accepted · Date: 2026-11-27

## Context
Firmware (C), inbox, vault and MCP server (TypeScript) all exchange the same records. Hand-written copies drift.

## Decision
`contracts/` holds a JSON Schema and examples for every record that crosses a boundary. TypeScript types and firmware C structs are generated from them. Every record carries `schemaVersion`.

## Consequences
- Change a format by changing the schema first; generated types make the breakage visible.
- Tests validate every example and every record written by `vault-core`.
- Readers must accept older `schemaVersion`s.
