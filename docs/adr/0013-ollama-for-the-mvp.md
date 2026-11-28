# 0013 · A local model through Ollama for understanding in the MVP

Status: Accepted · Amends 0012 · Date: 2026-11-28

## Context
The pilot has no Claude API access (a Pro plan does not include the API). Understanding must still run automatically, for free, and private.

## Decision
The inbox files thoughts with a local model through Ollama by default (`qwen3:4b`, ~2.5 GB, thinking off). It uses the same prompt and JSON schema as Claude (`providers/prompt.ts`), and Ollama constrains the answer to that schema. Claude stays available with `TRACE_LLM=claude` once there is an API key.

## Consequences
- Everything runs on the inbox's machine: audio and transcripts never leave it.
- Quality is a little rougher than Claude; about 10 seconds per note on an Apple Silicon laptop.
- Ollama must be running (`brew services start ollama`, or `ollama serve`).
- On a server later, Ollama runs on Linux too; or switch to Claude without other changes.
