// @ts-nocheck
import { Field, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"

export function VoicePicker({ model, voice, onVoiceChange }) {
  const voices = model.voices ?? []
  // No declared voices: the model speaks with its single built-in voice and
  // llama-tts ignores --tts-voice for it — nothing to pick.
  if (voices.length === 0) return null

  return (
    <Field>
      <FieldLabel>Voice</FieldLabel>
      <RadioGroup
        value={voice}
        onValueChange={onVoiceChange}
        className="grid grid-cols-4 gap-2"
      >
        {voices.map((v) => (
          <label
            key={v}
            className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent has-[[data-checked]]:border-primary has-[[data-checked]]:bg-accent"
          >
            <RadioGroupItem value={v} />
            {v}
          </label>
        ))}
      </RadioGroup>
    </Field>
  )
}