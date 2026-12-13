#!/bin/bash

# Hardcoded configuration
MODEL_NAME="chatterbox"
TTS_BIN="$HOME/Projects/Applications/llama.cpp/build/bin/llama-tts"
MODEL_DIR="$HOME/.cache/huggingface/hub/models--ggml-org--chatterbox-GGUF/snapshots/a5c19d4a1377a265a3488d13d9ef53314cc06e81"
MM_PROJ="$MODEL_DIR/mmproj-chatterbox-F16.gguf"
OUTPUT_DIR="./void/${MODEL_NAME}/output"
TEMP=0

# Re-run proof: delete if exists (silently ignores if missing), then create fresh
rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR"



# Prompt template (matches Soprano structure)
PROMPT_BASE="Hello, This is a quick test of ${MODEL_NAME} text to speech model. This is "
PROMPT_SUFFIX=" Quant with an F16 multi-media projection."

# Output filename template
OUTPUT_BASE="${MODEL_NAME}-test-"
OUTPUT_EXT=".wav"

# Aligned arrays: index 0 = Q8_0 run, index 1 = BF16 run
SUFFIXES=("Q8_0" "BF16")
# Custom text for each run, aligned with SUFFIXES
PROMPT_INJECT=("an Q8" "a BF16")

for i in "${!SUFFIXES[@]}"; do
    MODEL_FILE="$MODEL_DIR/${MODEL_NAME}-${SUFFIXES[$i]}.gguf"
    OUTPUT_FILE="$OUTPUT_DIR/${OUTPUT_BASE}${SUFFIXES[$i]}${OUTPUT_EXT}"
    
    # Inject custom prompt text
    PROMPT="${PROMPT_BASE}${PROMPT_INJECT[$i]}${PROMPT_SUFFIX}"

    echo "Running: ${OUTPUT_FILE}"
    "$TTS_BIN" \
        -m "$MODEL_FILE" \
        -mm "$MM_PROJ" \
        --tts-lang en \
        -p "$PROMPT" \
        --output "$OUTPUT_FILE"
    echo "Finished: ${OUTPUT_FILE}"
done
