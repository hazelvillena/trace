# 0012 · Local Whisper for speech, Claude for understanding

Status: Accepted, amended by 0013 (Ollama is the MVP default) · Date: 2026-11-28

## Context
Voice must become a categorised thought. Training our own speech model is not realistic. Audio is the most personal part of a thought, while categorisation quality shapes the whole map and Rascal's reactions.

## Decision
`packages/brain` splits the work behind two interfaces, `Transcriber` and `Understander`:
- Speech to text: whisper.cpp on the inbox's machine (`base.en` model for the pilot). Audio never leaves it.
- Understanding: Claude (`claude-opus-5-5`, low effort) with structured outputs, so the answer always has the right shape. Only the transcript is sent. Server-side fallbacks retry a refused request on another model.
- Every result is normalised to the contract's limits and validated before it becomes a Thought; provenance records the engine and prompt version.

## Consequences
- Each step can be swapped alone (`TRACE_STT`, `TRACE_LLM`), including offline stand-ins for tests and demos.
- Scaling means moving Whisper to a GPU server or a cloud speech API; only one provider file changes.
- A fully local option (e.g. Ollama) can replace Claude behind the same interface if transcripts must not leave the machine.
- Bump `PROMPT_VERSION` whenever the prompt or schema changes, so old thoughts can be reprocessed.
