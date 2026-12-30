import { localizeMessage } from '@/i18n/localize-message';
import { readApiMessage } from '@/lib/read-api-message';

export const API_ERROR_FALLBACK = 'Something went wrong.';
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

export async function messageFromResponse(res: Response): Promise<string> {
  return localizeMessage(await readApiMessage(res, API_ERROR_FALLBACK));
}

export function validateUsername(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Username is required.';
  if (!USERNAME_PATTERN.test(trimmed)) {
    return 'Use 3–30 characters: letters, numbers, underscores.';
  }
  return null;
}
