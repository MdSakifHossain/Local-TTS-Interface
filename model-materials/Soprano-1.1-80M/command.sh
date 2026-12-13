#!/usr/bin/env bash
set -euo pipefail

# ---------- Paths ----------
MODEL_NAME="Soprano-1.1-80M"
LLAMA_TTS="$HOME/Projects/Applications/llama.cpp/build/bin/llama-tts"
MODEL_DIR="$HOME/.cache/huggingface/hub/models--ggml-org--$MODEL_NAME-GGUF/snapshots/29f9f7b1871033ff9f35aa08cc6c44d2f324809a"
MMPROJ="$MODEL_DIR/mmproj-$MODEL_NAME-F16.gguf"
OUT_DIR="./void/$MODEL_NAME/output"
TEMP=0

# ---------- Start from a clean output folder ----------
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# ---------- Generate one clip ----------
# $1 = model file   $2 = output file   $3 = phrase to inject into the prompt
generate() {
    local model_file="$1"
    local out_file="$2"
    local phrase="$3"
    local prompt="Hello, This is a quick test of $MODEL_NAME text to speech model. This is $phrase Quant with an F16 multi-media projection."

    echo "==>   $out_file"
    "$LLAMA_TTS" \
        -m "$model_file" \
        -mm "$MMPROJ" \
        -p "$prompt" \
        --temp "$TEMP" \
        --output "$out_file"
    echo "==>   Done: $out_file"
}

# ---------- Run the tests ----------
generate "$MODEL_DIR/$MODEL_NAME-F32.gguf"  "$OUT_DIR/$MODEL_NAME-F32.wav"  "an F32"
generate "$MODEL_DIR/$MODEL_NAME-Q8_0.gguf" "$OUT_DIR/$MODEL_NAME-Q8_0.wav" "a Q8"
