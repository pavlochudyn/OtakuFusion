type Lang = 'ja' | 'en';
type AudioSource = {
  audioTracks: ReadonlyArray<{ lang?: string; name?: string }>;
  audioTrack: number;
};
export function embeddedIndex(source: AudioSource | null, lang: Lang) {
  if (!source || source.audioTracks.length < 2) return -1;
  const aliases =
    lang === 'ja' ? ['ja', 'jpn', 'japanese'] : ['en', 'eng', 'english'];
  return source.audioTracks.findIndex((track) =>
    aliases.includes(
      (track.lang || track.name || '').trim().toLowerCase().split(/[-_]/)[0]
    )
  );
}
export function switchEmbedded(source: AudioSource | null, lang: Lang) {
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
