# 0009 · One web app for desktop and phone

Status: Accepted · Date: 2026-11-27

## Context
The vault must look beautiful and feel the same on desktop and phone. Its look depends on custom shaders (halftone, grain, soft fields).

## Decision
`apps/vault` is one web app: Vite, TypeScript and WebGL. It is wrapped with Tauri for desktop and installed as a web app on the phone (Tauri mobile later if needed). Layout and graph logic live in `vault-core`, not in the UI.

## Consequences
- One codebase, one design system.
- Phone performance must be checked early with a large seed vault.
- The Charmers Flutter app is not reused.
