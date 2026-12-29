# Local TTS Interface

Local TTS Interface is a text-to-speech (TTS) application. The application
runs on your computer. The application does not use cloud services. You type
text. The application converts the text to speech. The application uses local
llama.cpp TTS models.

## Features

- Multiple models. You configure the models in one JSON file. The application
  supports Kokoro, Soprano, LFM3-Audio, chatterbox, and ZONOS3 models.
- Voice cloning. You upload a reference audio clip. The application speaks
  with that voice. Only some models support voice cloning.
- Audio library. The application stores all generated audio. You play the
  audio in the user interface (UI). You download audio in MP3 format. MP3
  download requires ffmpeg.
- Chat thread. The UI shows your prompts and the generated audio.

## Requirements

- Bun, version 1.2.3 or later
- A llama.cpp build that contains the `llama-tts` binary
- Model weights in GGUF format
- ffmpeg on the PATH variable (optional). You need ffmpeg only for MP3
  download.

## Quick start

1. Clone the repository.

    ```sh
    git clone <this-repo>
    ```

2. Open the repository directory.

    ```sh
    cd Local-TTS-Interface
    ```

3. Install the dependencies.

    ```sh
    bun install
    ```

4. Copy the example configuration file.

    ```sh
    cp backend/config/models.example.json backend/config/models.json
    ```

5. Edit `backend/config/models.json`. Set the path of the `llama-tts` binary
   and the paths of the model files.

6. Start the application.

    ```sh
    bun run dev
    ```

    This command starts the backend (http://localhost:3100) and the frontend
    (http://localhost:5173).

7. Open http://localhost:5173 in your browser.

8. Select a model. Type text. The application speaks the text.

## Configuration

The configuration file is `backend/config/models.json`. This file contains all
models, voices, and paths. See `models.example.json` for the configuration
template. The backend reports which model files are missing. The backend also
reports the download command for each missing file.

## Documentation

| Document                                   | Contents                                          |
| ------------------------------------------ | ------------------------------------------------- |
| [`backend/README.md`](backend/README.md)   | HTTP API reference, config schema, lifecycle      |
| [`frontend/README.md`](frontend/README.md) | Frontend stack and conventions                    |
| [`docs/`](docs/)                           | Architecture decisions, per-model notes, commands |

## License

MIT. See the [LICENSE](LICENSE) file.
