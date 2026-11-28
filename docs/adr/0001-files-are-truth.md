# 0001 · Vault files are the truth, the index is a cache

Status: Accepted · Date: 2026-11-27

## Context
The vault must be the user's: portable, readable without Trace, and able to outlive any app or backend. It also needs fast search, embeddings and a graph.

## Decision
Each thought is a Markdown file with YAML front matter (the Thought record) and the transcript as its body, with its audio file next to it. Search, embeddings, links and layout live in `.trace/index.sqlite`, which can always be rebuilt from the files.

## Consequences
- The vault opens in Obsidian or any editor; backup is copying a folder.
- Never store anything only in the index. If it matters, it goes in the file.
- Rebuilding the index must be one command and must be tested.
