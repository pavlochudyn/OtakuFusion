let ready = false;
export const progressReady = () => ready;
let owner: string | null = null;
export const currentOwner = () => owner;
export const scopeKey = (key: string) =>
  'way:' + (owner ? 'user:' + owner : 'guest') + ':' + key;
export function switchOwner(id: string | null) {
  ready = true;
  owner = id;
  window.dispatchEvent(new Event('continueWatchingUpdated'));
  window.dispatchEvent(new Event('watchActivityUpdated'));
}
export function clearProgress() {
  const prefix = scopeKey('');
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of Object.keys(storage))
      if (key.startsWith(prefix)) storage.removeItem(key);
  }
}
