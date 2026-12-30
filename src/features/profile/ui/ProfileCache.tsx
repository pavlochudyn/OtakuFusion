'use client';
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '@/context/AuthContext';

export type Pane = 'stats' | 'lists' | 'history' | 'favorites' | 'awards';
type Entry = { host: HTMLDivElement; content: ReactNode };
type Cache = Partial<Record<Pane, Entry>>;
const Panels = createContext<Cache>({});
const Register = createContext<
  (pane: Pane, owner: string, content: ReactNode) => void
>(() => {});

// Keep the three most recently visited panels. Route layouts and router state
// stay with Next, while each panel keeps a stable React tree and DOM container.
export function ProfileCache({ children }: { children: ReactNode }) {
  const owner = useAuth().user?.id;
  const [cache, save] = useState<{ owner?: string; entries: Cache }>({
    owner,
    entries: {},
  });
  if (cache.owner !== owner) save({ owner, entries: {} });
  const register = useCallback(
    (pane: Pane, id: string, content: ReactNode) => {
      if (!owner || id !== owner) return;

      save((old) => {
        if (old.owner !== id) return old;
        const entry = old.entries[pane];
        const keys = Object.keys(old.entries) as Pane[];
        const latest = keys.at(-1) === pane;
        if (latest && entry && (pane !== 'awards' || entry.content === content))
          return old;
        return {
          owner,
          entries: {
            ...Object.fromEntries(
              keys
                .filter((k) => k !== pane)
                .slice(-2)
                .map((k) => [k, old.entries[k]])
            ),
            [pane]:
              entry && pane !== 'awards'
                ? entry
                : {
                    host: entry?.host ?? document.createElement('div'),
                    content,
                  },
          },
        };
      });
    },
    [owner]
  );
  return (
    <Register.Provider value={register}>
      <Panels.Provider value={cache.entries}>
        {children}
        {Object.entries(cache.entries).map(([pane, entry]) =>
          createPortal(entry.content, entry.host, pane)
        )}
      </Panels.Provider>
    </Register.Provider>
  );
}
export function Visit({
  pane,
  owner,
  children,
}: {
  pane: Pane;
  owner: string;
  children: ReactNode;
}) {
  const register = useContext(Register);
  useLayoutEffect(
    () => register(pane, owner, children),
    [register, pane, owner, children]
  );
  return null;
}
export function ProfileSlot({
  pane,
  fallback,
}: {
  pane: Pane;
  fallback: ReactNode;
}) {
  const host = useContext(Panels)[pane]?.host;
  const slot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!host || !slot.current) return;
    slot.current.appendChild(host);
    return () => host.remove();
  }, [host]);
  return (
    <>
      {!host && fallback}
      <div ref={slot} />
    </>
  );
}
