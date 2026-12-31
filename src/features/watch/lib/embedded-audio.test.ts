import { expect, it } from 'vitest';
import { switchEmbedded, shouldPrepareNext } from './embedded-audio';
it('changes only the HLS audio index on shared manifests', () => {
  const source = {
    audioTrack: 0,
    audioTracks: [{ lang: 'jpn' }, { lang: 'en-US' }],
    currentTime: 104,
  };
  expect(switchEmbedded(source, 'en')).toBe(true);
  expect(source.audioTrack).toBe(1);
  expect(switchEmbedded(source, 'ja')).toBe(true);
  expect(source.audioTrack).toBe(0);
  expect(source.currentTime).toBe(104);
});
it('leaves separate and unsupported tracks to the normal resolver', () => {
  expect(switchEmbedded(null, 'en')).toBe(false);
  expect(
    switchEmbedded({ audioTrack: 0, audioTracks: [{ lang: 'ja' }] }, 'en')
  ).toBe(false);
  expect(
    switchEmbedded(
      { audioTrack: 0, audioTracks: [{ lang: 'ja' }, { lang: 'fr' }] },
      'en'
    )
  ).toBe(false);
});
it('finds a Russian track inside the same stream', () => {
  const source = {
    audioTrack: 0,
    audioTracks: [{ lang: 'ja' }, { name: 'Russian' }],
  };
  expect(switchEmbedded(source, 'ru')).toBe(true);
  expect(source.audioTrack).toBe(1);
});
it('prepares only near the end, accounting for short clips and slow playback', () => {
  expect(shouldPrepareNext(1330, 1400, 1)).toBe(true);
  expect(shouldPrepareNext(1330, 1400, 0.5)).toBe(false);
  expect(shouldPrepareNext(10, 60, 1)).toBe(false);
  expect(shouldPrepareNext(46, 60, 1)).toBe(true);
  expect(shouldPrepareNext(2, Infinity, 1)).toBe(false);
});
