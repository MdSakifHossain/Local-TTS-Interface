#!/usr/bin/env bash
set -euo pipefail

# ---------- Paths ----------
LLAMA_TTS="$HOME/Projects/Applications/llama.cpp/build/bin/llama-tts"
MODEL_NAME="ZONOS3-Mini"
MODEL_DIR="$HOME/.cache/huggingface/hub/models--ggml-org--ZONOS3-Mini-GGUF/snapshots/932e429e3c75b5eda8325bf9c21f6c3d2b3059e2"
MMPROJ_FILE="$MODEL_DIR/mmproj-$MODEL_NAME-F32.gguf"
OUT_DIR="./void/$MODEL_NAME/output"

# ---------- Voice lists ----------
EN_VOICES=(
    "Savannah_en-American_F_1"
    "Wyatt_en-American_M_1"
    "Imogen_en-British_F_1"
    "Rupert_en-British_M_1"
    "Cillian_en-Irish_M_1"
    "Jett_en-energetic_M_1"
    "Morgana_en-witch_F_1"
    "Sakura_en-anime_F_1"
    "Thaddeus_en-announcervoice_M_1"
    "Willow_en-asrm_F_1"
)

ALL_VOICES=(
    "Savannah_en-American_F_1"
    "Ananya_hi_F_1"
    "Arjun_hi_M_1"
    "Chaitanya_te_M_1"
    "Cillian_en-Irish_M_1"
    "Gaspard_fr_M_1"
    "Ginevra_it_F_1"
    "Haoran_zh-energetic_M_1"
    "Imogen_en-British_F_1"
    "Jett_en-energetic_M_1"
    "Leonor_pt_F_1"
    "Liesel_de_F_1"
    "Lorenzo_it_M_1"
    "Meilin_zh-energetic_F_1"
    "Minjun_ko_M_1"
    "Morgana_en-witch_F_1"
    "Rodrigo_es_M_1"
    "Rupert_en-British_M_1"
    "Sakura_en-anime_F_1"
    "Seoyeon_ko_F_1"
    "Sravya_te_F_1"
    "Thaddeus_en-announcervoice_M_1"
    "Thiago_pt_M_1"
    "Willow_en-asrm_F_1"
    "Wolfgang_de_M_1"
    "Wyatt_en-American_M_1"
    "Ximena_es_F_1"
)

# ---------- Start from a clean output folder ----------
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# ---------- Generate one clip ----------
# $1 = quant   $2 = voice
generate() {
    local quant="$1"
    local voice="$2"
    local model_file="$MODEL_DIR/$MODEL_NAME-$quant.gguf"
    local out_file="$OUT_DIR/$MODEL_NAME-$voice-$quant.wav"
    local prompt="Hello, this is a quick test of the $MODEL_NAME text to speech model. You are hearing the $voice voice on the $quant quantization with an F32 mmproj."

    echo "==> [Start] $out_file"
    "$LLAMA_TTS" \
        -m "$model_file" \
        -mm "$MMPROJ_FILE" \
        -p "$prompt" \
        --tts-voice "$voice" \
        --output "$out_file"
    echo "==> [Done] $out_file"
}

run_batch() {
    local quant="$1"
    shift
    local voices=("$@")

    for voice in "${voices[@]}"; do
        generate "$quant" "$voice"
    done
}

# ---------- Run the tests ----------
# Option A: English voices only (uncomment to use)
# run_batch "BF16" "${EN_VOICES[@]}"
# run_batch "Q8_0" "${EN_VOICES[@]}"

# Option B: All 27 voices across both quants
run_batch "BF16" "${ALL_VOICES[@]}"
run_batch "Q8_0" "${ALL_VOICES[@]}"

# Option C: Spot-check a few specific voices
# run_batch "Q8_0" "Savannah_en-American_F_1" "Morgana_en-witch_F_1" "Ananya_hi_F_1"