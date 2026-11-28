# brain

Turns a Capture and its audio into a ready Thought and the ack Rascal reacts to (ADR 0012).

```
src/
  types.ts          Transcriber, Understander, Brain
  pipeline.ts       processCapture(): transcribe → understand → normalise → validated Thought + CaptureAck
  normalise.ts      fits any model's answer to the contract (slugs, lengths, mood ranges)
  providers/
    whisper-cpp.ts  local speech to text (audio never leaves the machine)
    prompt.ts       the shared instructions and JSON schema; bump PROMPT_VERSION when they change
    ollama.ts       understanding with a local model (default, ADR 0013)
    claude.ts       understanding with Claude, when there is an API key
    fake.ts         offline stand-ins for tests and demos
```

Add a provider by implementing `Transcriber` or `Understander` in one file under `providers/`. Nothing else changes.

Tests never call an AI service. The Whisper and Ollama tests run the real local engines when they are installed and running, and are skipped otherwise.
