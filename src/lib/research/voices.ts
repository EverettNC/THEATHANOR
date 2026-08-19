export interface TtsVoice {
  id: string;
  name: string;
  tone: string;
  gender?: "female" | "male" | "neutral";
}

export interface LanguageOption {
  code: string;
  label: string;
  browserLang?: string;
}

export const TTS_VOICES: TtsVoice[] = [
  { id: "eve", name: "Eve", tone: "Calm & balanced", gender: "female" },
  { id: "ara", name: "Ara", tone: "Warm & conversational", gender: "female" },
  { id: "luna", name: "Luna", tone: "Gentle & precise", gender: "female" },
  { id: "sal", name: "Sal", tone: "Clear & articulate", gender: "female" },
  { id: "leo", name: "Leo", tone: "Authoritative & deep", gender: "male" },
  { id: "rex", name: "Rex", tone: "Direct & commanding", gender: "male" },
  { id: "rigel", name: "Rigel", tone: "Technical & crisp", gender: "male" },
  { id: "atlas", name: "Atlas", tone: "Steady & resonant", gender: "male" },
  { id: "orion", name: "Orion", tone: "Narrative & warm", gender: "male" },
];

export const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", browserLang: "en-US" },
  { code: "es", label: "Spanish (Español)", browserLang: "es-ES" },
  { code: "fr", label: "French (Français)", browserLang: "fr-FR" },
  { code: "de", label: "German (Deutsch)", browserLang: "de-DE" },
  { code: "it", label: "Italian (Italiano)", browserLang: "it-IT" },
  { code: "pt", label: "Portuguese (Português)", browserLang: "pt-BR" },
  { code: "zh", label: "Chinese (中文)", browserLang: "zh-CN" },
  { code: "ja", label: "Japanese (日本語)", browserLang: "ja-JP" },
  { code: "ko", label: "Korean (한국어)", browserLang: "ko-KR" },
  { code: "ar", label: "Arabic (العربية)", browserLang: "ar-SA" },
  { code: "hi", label: "Hindi (हिन्दी)", browserLang: "hi-IN" },
];

export function voiceMeta(voiceId: string): TtsVoice {
  const normalized = (voiceId || "").toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const found = TTS_VOICES.find((v) => v.id.toLowerCase() === normalized);
  if (found) return found;
  return {
    id: voiceId,
    name: voiceId ? voiceId.charAt(0).toUpperCase() + voiceId.slice(1) : "Voice",
    tone: "Custom",
    gender: "neutral",
  };
}

export function browserLangFor(languageCode: string): string {
  const match = LANGUAGES.find((l) => l.code.toLowerCase() === languageCode.toLowerCase());
  if (match?.browserLang) return match.browserLang;
  if (languageCode.length === 2) return `${languageCode.toLowerCase()}-${languageCode.toUpperCase()}`;
  return languageCode || "en-US";
}
