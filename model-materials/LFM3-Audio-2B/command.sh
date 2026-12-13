#!/usr/bin/env bash
set -euo pipefail

# ---------- Paths ----------
LLAMA_TTS="$HOME/Projects/Applications/llama.cpp/build/bin/llama-tts"
MODEL_NAME="LFM3-Audio-2B"
MODEL_DIR="$HOME/.cache/huggingface/hub/models--LiquidAI--$MODEL_NAME-GGUF/snapshots/16545e15b5d3a32fb419bc7a35a5874eff7ff830"
OUT_DIR="./void/$MODEL_NAME/output"

# ---------- Start from a clean output folder ----------
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# ---------- Generate one clip ----------
# $1 = quant   $2 = voice
generate() {
    local quant="$1"
    local voice="$2"
    local model_file="$MODEL_DIR/$MODEL_NAME-$quant.gguf"
    local model_mmproj="$MODEL_DIR/mmproj-$MODEL_NAME-$quant.gguf"
    local out_file="$OUT_DIR/$MODEL_NAME-$voice-$quant.wav"
    local prompt="Hello, This is a quick test of $MODEL_NAME text to speech model. This is the $voice Voice you're hearing. This is the $quant quantized model."

    echo "==> [Start] $out_file"
    "$LLAMA_TTS" \
        -m "$model_file" \
        -mm "$model_mmproj" \
        -p "$prompt" \
        --tts-voice "$voice"\
        --output "$out_file"
    echo "==> [Done] $out_file"
}

generate_Q4() {
    local voice="$1"
    local model_file="$MODEL_DIR/$MODEL_NAME-Q4_K_M.gguf"
    local model_mmproj="$MODEL_DIR/mmproj-$MODEL_NAME-Q4_0.gguf"
    local out_file="$OUT_DIR/$MODEL_NAME-$voice-Q4_K_M.wav"
    local prompt="Hello, This is a quick test of $MODEL_NAME text to speech model. This is the $voice Voice you're hearing. This is the Q4_K_M quantized model with Q4_0 quant."

    echo "==> [Start] $out_file"
    "$LLAMA_TTS" \
        -m "$model_file" \
        -mm "$model_mmproj" \
        -p "$prompt" \
        --tts-voice "$voice"\
        --output "$out_file"
    echo "==> [Done] $out_file"
}

# ---------- Run the tests ----------
generate "BF16" "male"
generate "BF16" "female"
generate "Q8_0" "male"
generate "Q8_0" "female"
generate_Q4 "male"
generate_Q4 "female"
