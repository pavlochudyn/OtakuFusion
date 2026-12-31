export type EmbeddedLang = 'ja' | 'en' | 'ru';
const names: Record<EmbeddedLang, string[]> = {
  ja: ['ja', 'jpn', 'japanese'],
  en: ['en', 'eng', 'english'],
  ru: ['ru', 'rus', 'russian'],
};
type AudioSource = {
  audioTracks: ReadonlyArray<{ lang?: string; name?: string }>;
  audioTrack: number;
};
export function embeddedIndex(source: AudioSource | null, lang: EmbeddedLang) {
  if (!source || source.audioTracks.length < 2) return -1;
  return source.audioTracks.findIndex((track) =>
    names[lang].includes(
      (track.lang || track.name || '').trim().toLowerCase().split(/[-_]/)[0]
    )
  );
}
export function switchEmbedded(source: AudioSource | null, lang: EmbeddedLang) {
  const index = embeddedIndex(source, lang);
  if (!source || index < 0) return false;
  try {
    if (source.audioTrack !== index) source.audioTrack = index;
    return source.audioTrack === index;
  } catch {
    return false;
  }
}
export function shouldPrepareNext(
  time: number,
  duration: number,
  rate: number
) {
  return (
    Number.isFinite(duration) &&
    duration > 0 &&
    time > 0 &&
    time < duration &&
    duration - time <= Math.min(duration * 0.25, 90 * Math.min(1, rate))
  );
}
