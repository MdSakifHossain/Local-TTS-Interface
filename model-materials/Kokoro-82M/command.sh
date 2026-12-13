#!/usr/bin/env bash
set -euo pipefail

# ---------- Paths ----------
LLAMA_TTS="$HOME/Projects/Applications/llama.cpp/build/bin/llama-tts"
MODEL_NAME="Kokoro-82M"
QUANT="F32"
MODEL_DIR="$HOME/.cache/huggingface/hub/models--ggml-org--Kokoro-82M-GGUF/snapshots/ed4a98eab16351c7d803ff011e88267a5b036666"
MODEL_FILE="$MODEL_DIR/$MODEL_NAME-$QUANT.gguf"
MMPROJ_FILE="$MODEL_DIR/mmproj-$MODEL_NAME-F16.gguf"
OUT_DIR="./void/$MODEL_NAME/output"

# ---------- Voice lists ----------
# American (af_, am_) and British (bf_, bm_) English voices
EN_VOICES=(
    "af_heart"
    "af_alloy"
    "af_aoede"
    "af_bella"
    "af_jessica"
    "af_kore"
    "af_nicole"
    "af_nova"
    "af_river"
    "af_sarah"
    "af_sky"
    "am_adam"
    "am_echo"
    "am_eric"
    "am_fenrir"
    "am_liam"
    "am_michael"
    "am_onyx"
    "am_puck"
    "am_santa"
    "bf_alice"
    "bf_emma"
    "bf_isabella"
    "bf_lily"
    "bm_daniel"
    "bm_fable"
    "bm_george"
    "bm_lewis"
)

# All 54 voices from props_2.json
ALL_VOICES=(
    "af_heart"
    "af_alloy"
    "af_aoede"
    "af_bella"
    "af_jessica"
    "af_kore"
    "af_nicole"
    "af_nova"
    "af_river"
    "af_sarah"
    "af_sky"
    "am_adam"
    "am_echo"
    "am_eric"
    "am_fenrir"
    "am_liam"
    "am_michael"
    "am_onyx"
    "am_puck"
    "am_santa"
    "bf_alice"
    "bf_emma"
    "bf_isabella"
    "bf_lily"
    "bm_daniel"
    "bm_fable"
    "bm_george"
    "bm_lewis"
    "ef_dora"
    "em_alex"
    "em_santa"
    "ff_siwis"
    "hf_alpha"
    "hf_beta"
    "hm_omega"
    "hm_psi"
    "if_sara"
    "im_nicola"
    "jf_alpha"
    "jf_gongitsune"
    "jf_nezumi"
    "jf_tebukuro"
    "jm_kumo"
    "pf_dora"
    "pm_alex"
    "pm_santa"
    "zf_xiaobei"
    "zf_xiaoni"
    "zf_xiaoxiao"
    "zf_xiaoyi"
    "zm_yunjian"
    "zm_yunxi"
    "zm_yunxia"
    "zm_yunyang"
)

# ---------- Start from a clean output folder ----------
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR"

# ---------- Generate one clip ----------
# $1 = voice
generate() {
    local voice="$1"
    local out_file="$OUT_DIR/$MODEL_NAME-$voice-$QUANT.wav"
    local prompt="Hello, this is a quick test of the $MODEL_NAME text to speech model. You are hearing the $voice voice on the $QUANT model with an F16 mmproj."

    echo "==> [Start] $out_file"
    "$LLAMA_TTS" \
        -m "$MODEL_FILE" \
        -mm "$MMPROJ_FILE" \
        -p "$prompt" \
        --tts-voice "$voice" \
        --output "$out_file"
    echo "==> [Done] $out_file"
}

run_batch() {
    local voices=("$@")

    for voice in "${voices[@]}"; do
        generate "$voice"
    done
}

# ---------- Run the tests ----------
# Option A: English voices only (28 voices)
# run_batch "${EN_VOICES[@]}"

# Option B: All 54 voices
run_batch "${ALL_VOICES[@]}"

# Option C: Spot-check a few specific voices
# run_batch "af_heart" "bm_george" "jf_alpha"