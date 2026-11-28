# inbox

The thin mailbox between Rascal and the vault (ADR 0005, 0015). It keeps a capture the moment it lands and answers `received`, files it into a thought with `@trace/brain` in the background, and holds the thought only until the app collects it.

## HTTP

| Route | |
|---|---|
| `POST /v1/captures` | body: audio bytes; header `Trace-Capture`: base64url Capture JSON → 202 `received` |
| `GET /v1/captures/:id` | the ack: `received` until `ready` or `failed` |
| `GET /v1/thoughts` | filed thoughts waiting to be collected, oldest first |
| `GET /v1/thoughts/:id/audio` | the audio |
| `DELETE /v1/thoughts/:id` | let go of it once the vault has it |
| `GET /v1/health` | no auth |

Everything except health needs `Authorization: Bearer $TRACE_INBOX_TOKEN`. Resending a capture is safe: the inbox answers with what it already knows. Captures received before a restart are filed when it starts again. `InboxClient` (`src/client.ts`) is the typed client.

## Run

```bash
brew install ffmpeg whisper-cpp ollama
mkdir -p .models && curl -L -o .models/ggml-base.en.bin \
  https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin
brew services start ollama && ollama pull qwen3:4b
cp .env.example .env          # set TRACE_INBOX_TOKEN (openssl rand -hex 24)
npm run inbox
```

Held thoughts live in `.inbox-data/` (never committed). Understanding uses Ollama by default (ADR 0013); `TRACE_LLM=claude` uses Claude with an `ANTHROPIC_API_KEY`. `TRACE_STT=fake` / `TRACE_LLM=fake` run without Whisper or a model.
