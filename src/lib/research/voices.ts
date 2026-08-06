/** Voice + language catalog for lab specialists (xAI TTS + browser fallback). */

export interface TtsVoiceOption {
  id: string;
  name: string;
  tone: string;
}

export interface LanguageOption {
  /** BCP-47 for xAI TTS (`en`, `zh`, `auto`, …) */
  code: string;
  label: string;
  /** Browser SpeechSynthesis lang tag */
  browserLang: string;
}

/** Built-in neural voices (xAI TTS). Custom IDs also allowed in settings. */
export const TTS_VOICES: TtsVoiceOption[] = [
  { id: "eve", name: "Eve", tone: "Energetic, upbeat" },
  { id: "ara", name: "Ara", tone: "Warm, friendly" },
  { id: "leo", name: "Leo", tone: "Authoritative, strong" },
  { id: "rex", name: "Rex", tone: "Confident, clear" },
  { id: "sal", name: "Sal", tone: "Smooth, balanced" },
  { id: "rigel", name: "Rigel", tone: "Precise, professional" },
  { id: "luna", name: "Luna", tone: "Gentle, patient" },
  { id: "atlas", name: "Atlas", tone: "Confident, reassuring" },
  { id: "orion", name: "Orion", tone: "Rich, cinematic narrator" },
  { id: "carina", name: "Carina", tone: "Soft, empathetic" },
  { id: "helix", name: "Helix", tone: "Bold, dynamic" },
  { id: "zagan", name: "Zagan", tone: "Powerful, dramatic" },
  { id: "iris", name: "Iris", tone: "Friendly, upbeat" },
  { id: "altair", name: "Altair", tone: "Elegant, refined" },
  { id: "zenith", name: "Zenith", tone: "Sharp, focused" },
  { id: "perseus", name: "Perseus", tone: "Strong, confident" },
  { id: "helios", name: "Helios", tone: "Upbeat, energetic" },
  { id: "lux", name: "Lux", tone: "Grounded, calm" },
  { id: "kepler", name: "Kepler", tone: "Inventive, charismatic" },
  { id: "cosmo", name: "Cosmo", tone: "Bright, curious" },
  { id: "celeste", name: "Celeste", tone: "Compassionate, reassuring" },
  { id: "ursa", name: "Ursa", tone: "Friendly, warm" },
  { id: "sirius", name: "Sirius", tone: "Quick-witted, playful" },
  { id: "lumen", name: "Lumen", tone: "Warm, engaging" },
  { id: "castor", name: "Castor", tone: "Charismatic, easygoing" },
  { id: "naksh", name: "Naksh", tone: "Warm, thoughtful" },
];

export const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", browserLang: "en-US" },
  { code: "en-GB", label: "English (UK)", browserLang: "en-GB" },
  { code: "es", label: "Spanish", browserLang: "es-ES" },
  { code: "es-MX", label: "Spanish (Mexico)", browserLang: "es-MX" },
  { code: "fr", label: "French", browserLang: "fr-FR" },
  { code: "de", label: "German", browserLang: "de-DE" },
  { code: "it", label: "Italian", browserLang: "it-IT" },
  { code: "pt", label: "Portuguese", browserLang: "pt-BR" },
  { code: "pt-PT", label: "Portuguese (Portugal)", browserLang: "pt-PT" },
  { code: "zh", label: "Chinese", browserLang: "zh-CN" },
  { code: "ja", label: "Japanese", browserLang: "ja-JP" },
  { code: "ko", label: "Korean", browserLang: "ko-KR" },
  { code: "hi", label: "Hindi", browserLang: "hi-IN" },
  { code: "ar", label: "Arabic", browserLang: "ar-SA" },
  { code: "ru", label: "Russian", browserLang: "ru-RU" },
  { code: "nl", label: "Dutch", browserLang: "nl-NL" },
  { code: "pl", label: "Polish", browserLang: "pl-PL" },
  { code: "tr", label: "Turkish", browserLang: "tr-TR" },
  { code: "vi", label: "Vietnamese", browserLang: "vi-VN" },
  { code: "th", label: "Thai", browserLang: "th-TH" },
  { code: "id", label: "Indonesian", browserLang: "id-ID" },
  { code: "auto", label: "Auto-detect", browserLang: "en-US" },
];

export function languageMeta(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]!;
}

export function voiceMeta(id: string): TtsVoiceOption {
  return (
    TTS_VOICES.find((v) => v.id === id) ?? {
      id,
      name: id,
      tone: "Custom voice",
    }
  );
}

export function browserLangFor(code: string): string {
  return languageMeta(code).browserLang;
}
