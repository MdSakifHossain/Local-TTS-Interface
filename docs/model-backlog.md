# Candidate TTS models (backlog)

Ranked easiest → hardest to integrate into the API. Top rows should be
config-only per `docs/constraints.md`; anything below Kokoro may need real
work (verify each against llama.cpp's TTS support before promising
config-only).

| Rank | Model                    | Quants (main .gguf)    | GGUF (mmproj)  | Variations | Implemented |
| ---- | ------------------------ | ---------------------- | -------------- | :--------: | :---------: |
| 1    | Kokoro-82M               | 1 (F32)                | 1 (F16)        |     1      |      y      |
| 2    | chatterbox               | 2 (BF16, Q8_0)         | 1 (F16)        |     2      |      n      |
| 3    | Soprano-1.1-80M          | 3 (F32, Q8_0, F16)     | 1 (F16)        |     3      |      n      |
| 4    | ZONOS3-Mini              | 3 (BF16, Q8_0, F32)    | 1 (F32)        |     3      |      n      |
| 5    | Qwen3-TTS-12Hz-1.7B-Base | 3 (BF16, Q4_K_M, Q8_0) | 2 (BF16, Q8_0) |     3      |      n      |

Note: quant/mmpproj counts come from the user's HF survey — re-verify before
downloading. When a model gets integrated, flip its row to `y`.