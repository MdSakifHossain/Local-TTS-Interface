# Local TTS Interface

A local-first text-to-speech manager: a chat-style web interface for
synthesizing speech with local [llama.cpp](https://github.com/ggml-org/llama.cpp)
TTS models. Everything runs on your machine — no cloud APIs, no accounts.

- **Multiple models** — configure any `llama-tts`-compatible GGUF model
  (Kokoro, Soprano, LFM3-Audio, chatterbox, ZONOS3, …) in one JSON file.
- **Voice cloning** — upload a reference clip and speak in that voice with
  supported models.
- **Audio library** — every generation is saved and playable from the UI,
  with on-demand MP3 download.
- **Chat thread** — prompts and generated audio in a conversation view.

## Requirements

- [Bun](https://bun.sh) ≥ 1.2.3
- A [llama.cpp](https://github.com/ggml-org/llama.cpp) build with the
  `llama-tts` binary
- Model weights in GGUF format (the UI shows a copy-pasteable download
  command for each configured model)
- `ffmpeg` on `PATH` (optional — only for MP3 downloads)

## Quick start

```sh
git clone https://github.com/<your-handle>/Local-TTS-Interface.git
cd Local-TTS-Interface
bun install

# Point the backend at your llama-tts binary and model files:
cp backend/config/models.example.json backend/config/models.json
$EDITOR backend/config/models.json

bun run dev   # starts backend (127.0.0.1:3100) + frontend (http://localhost:5173)
```

Open http://localhost:5173, pick a model, and type something to speak.

## Configuration

All models, voices, and paths live in `backend/config/models.json` (see
`models.example.json` for a documented template). The backend reports which
configured models are missing their files and what command would fetch them.

## Documentation

| Document | Contents |
| --- | --- |
| [`backend/README.md`](backend/README.md) | HTTP API reference, config schema, lifecycle |
| [`frontend/README.md`](frontend/README.md) | Frontend stack and conventions |
| [`docs/`](docs/) | Architecture decisions, per-model notes, commands |

## License

[MIT](LICENSE)