import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { catalogPage } from '@/lib/api/web-catalog';

/** Opens a random popular title. */
export function useRandomAnime(onOpened: () => void) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  async function random() {
    setBusy(true);
    setFailed(false);
    try {
      const items = (
        await catalogPage({
          sort: ['POPULARITY_DESC'],
          perPage: 50,
          page: 1 + Math.floor(Math.random() * 5),
        })
      )?.media;
      if (!items?.length) throw Error();
      router.push(
        '/watch/' + items[Math.floor(Math.random() * items.length)].id
      );
      onOpened();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return { open: random, busy, failed, reset: () => setFailed(false) };
}
