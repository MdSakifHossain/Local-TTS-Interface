#!/usr/bin/env bash
set -euo pipefail

# ---------- Paths ----------
MODEL_NAME="tiny-voca"
LLAMA_TTS="$HOME/Projects/Applications/llama.cpp/build/bin/llama-tts"
MODEL_DIR="$HOME/.cache/huggingface/hub/models--ggml-org--$MODEL_NAME-GGUF/snapshots/cd50a37f77b8b75923624e1d70f9ea202fe4e969"
MODEL_FILE="$MODEL_DIR/$MODEL_NAME-F32.gguf"
MMPROJ="$MODEL_DIR/mmproj-$MODEL_NAME-F32.gguf"
OUT_DIR="./void/$MODEL_NAME/output"

# ---------- Start from a clean output folder ----------
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# ---------- Generate one clip ----------
# $1 = model file   $2 = output file   $3 = voice to use
generate() {
    local model_file="$1"
    local out_file="$2-$3.wav"
    local voice="$3"
    local prompt="Hello, This is a quick test of $MODEL_NAME text to speech model. This is the $voice Voice you're hearing."

    echo "==> [Start] $out_file"
    "$LLAMA_TTS" \
        -m "$model_file" \
        -mm "$MMPROJ" \
        -p "$prompt" \
        --tts-voice "$voice"\
        --output "$out_file"
    echo "==> [Done] $out_file"
}

# ---------- Run the tests ----------
generate "$MODEL_FILE" "$OUT_DIR/$MODEL_NAME" "M2"
generate "$MODEL_FILE" "$OUT_DIR/$MODEL_NAME" "F2"
