// @ts-nocheck
import { Field, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { prettyVoice, voiceGender, voiceLocale } from "@/lib/voices"
import { Mars, Venus } from "lucide-react"
import { useState } from "react"

export function VoicePicker({ model, voice, onVoiceChange }) {
  const [gender, setGender] = useState(
    voiceGender(model.defaultVoice ?? model.voices?.[0] ?? "af_heart")
  )
  const voicesByGender = {
    female: (model.voices ?? []).filter((v) => voiceGender(v) === "female"),
    male: (model.voices ?? []).filter((v) => voiceGender(v) === "male"),
  }

  return (
    <Field>
      <FieldLabel>Voice</FieldLabel>
      <Tabs value={gender} onValueChange={setGender}>
        <TabsList>
          <TabsTrigger value="female">
            <Venus /> Female ({voicesByGender.female.length})
          </TabsTrigger>
          <TabsTrigger value="male">
            <Mars /> Male ({voicesByGender.male.length})
          </TabsTrigger>
        </TabsList>
        {["female", "male"].map((g) => (
          <TabsContent
            key={g}
            value={g}
            className="flex flex-col gap-3"
          >
            {["American", "British"].map((locale) => {
              const group = voicesByGender[g].filter(
                (v) => voiceLocale(v) === locale
              )
              if (group.length === 0) return null
              return (
                <div key={locale} className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {locale} ({group.length})
                  </span>
                  <RadioGroup
                    value={voice}
                    onValueChange={onVoiceChange}
                    className="grid grid-cols-4 gap-2"
                  >
                    {group.map((v) => (
                      <label
                        key={v}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent has-[[data-checked]]:border-primary has-[[data-checked]]:bg-accent"
                      >
                        <RadioGroupItem value={v} />
                        {prettyVoice(v)}
                      </label>
                    ))}
                  </RadioGroup>
                </div>
              )
            })}
          </TabsContent>
        ))}
      </Tabs>
    </Field>
  )
}