export function fetchWithRefresh(url: string, options: RequestInit = {}) {
  return fetch(url, { ...options, credentials: 'include' });
}
