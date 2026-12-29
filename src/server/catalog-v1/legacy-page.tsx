'use client';
import { useState } from 'react';
import styles from './page.module.css';
const examples = [
  [
    'Browse anime',
    'anime?limit=5&sort=score',
    'Search with q, genre, team, year, uk, anilist_id, anihub_id or mal_id. Sort by title, score or updated.',
  ],
  [
    'Find by AniList ID',
    'anime?anilist_id=1535',
    'External IDs are filters. Use the returned internal id for details and tracks.',
  ],
  [
    'Title details',
    'anime/1',
    'English, Japanese and Ukrainian titles, external IDs, release details and sync times.',
  ],
  [
    'Episode tracks',
    'anime/1/tracks?episode=1',
    'Recorded checks only. An empty list means no checks. The uk filter includes subtitles and does not guarantee dubbed audio.',
  ],
  ['Genres', 'genres', 'Genre names with title counts.'],
  ['Dubbing teams', 'teams', 'Teams credited by AniHub, with title counts.'],
  [
    'Schedule',
    'schedule',
    'Upcoming broadcasts for imported titles. Times are UTC.',
  ],
];
export default function Developers() {
  const [index, select] = useState(0);
  const [query, setQuery] = useState(examples[0][1]);
  const [result, show] = useState(
    'Run a request to inspect the JSON response.'
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Ready');
  async function run() {
    setBusy(true);
    setStatus('Loading');
    try {
      if (
        !/^(anime|genres|teams|schedule)(\/\d+(\/tracks)?)?(\?[^#]*)?$/.test(
          query
        )
      )
        throw Error('Choose a catalog endpoint.');
      const res = await fetch('/api/v1/' + query, {
        signal: AbortSignal.timeout(20000),
      });
      const body = await res.json();
      show(JSON.stringify(body, null, 2));
      setStatus('HTTP ' + res.status);
    } catch (e) {
      setStatus('Request failed');
      show(e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.wrap}>
      <small>OTAKUFUSION　 /　 DEVELOPERS　 /　 V1</small>
      <h1>Anime catalog API</h1>
      <p>
        Read public metadata as JSON. No API key required. Video streams and
        user records are excluded.
      </p>
      <div className={styles.grid}>
        <nav>
          {examples.map(([label, path], i) => (
            <button
              type="button"
              disabled={busy}
              aria-pressed={i === index}
              key={label}
              onClick={() => {
                select(i);
                setQuery(path);
                show('Run a request to inspect the JSON response.');
                setStatus('Ready');
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        <section>
          <h2>{examples[index][0]}</h2>
          <p>{examples[index][2]}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
          >
            <b>GET</b>
            <span>/api/v1/</span>
            <input
              aria-label="Endpoint and query"
              disabled={busy}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setStatus('Ready');
                show('');
              }}
            />
            <button disabled={busy}>Run</button>
          </form>
          <small role="status">{status}</small>
          <pre>{result}</pre>
        </section>
      </div>
      <p>
        Lists start at page=1 with limit=20 (maximum 50). HTTP 400 indicates
        invalid parameters, 404 a missing resource and 503 an unavailable
        database.
      </p>
    </main>
  );
}
