// @ts-nocheck
// Kokoro voice ids encode language+gender: a/b = American/British, f/m = gender.
export function voiceGender(voice) {
  return voice[1] === "m" ? "male" : "female"
}

export function voiceLocale(voice) {
  // Kokoro voice id 1st char: a = American, b = British.
  return voice[0] === "b" ? "British" : "American"
}

export function prettyVoice(voice) {
  const name = voice.split("_")[1] ?? voice
  return name.charAt(0).toUpperCase() + name.slice(1)
}