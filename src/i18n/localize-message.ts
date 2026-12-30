import { tStatic } from './t';

/** Validation and API messages arrive in English. Known ones get a translation. */
const KEYS: Record<string, string> = {
  'Service temporarily unavailable. Please try again.': 'unavailable',
  'Auth unavailable': 'unavailable',
  'Passwords do not match.': 'passwordsDiffer',
  'Use 3–30 letters (a–z), digits or underscores.': 'usernameFormat',
  'Use 3–30 characters: letters, numbers, underscores.': 'usernameFormat',
  'This username is reserved.': 'usernameReserved',
  'Username is required.': 'usernameRequired',
  'Username already taken.': 'usernameTaken',
  'Use at least 12 characters.': 'passwordShort',
  'Password exceeds 72 bytes.': 'passwordLong',
  'Enter your password.': 'passwordRequired',
  'Enter a valid email address.': 'emailInvalid',
  'Enter your email or username.': 'identifierRequired',
  'Sign-in failed. Check your details or try again later.': 'loginFailed',
  'Could not start a session.': 'noSession',
  'Too many attempts. Please wait a minute.': 'tooMany',
  'Please wait a minute.': 'tooMany',
  'Please wait a minute': 'tooMany',
  'This email or username is already in use.': 'accountExists',
  'Registration is temporarily unavailable.': 'registrationDown',
  'This link is invalid or has expired.': 'linkInvalid',
  'Username does not match.': 'usernameMismatch',
  'Old password is incorrect.': 'oldPassword',
  'Invalid old password.': 'oldPassword',
  'File too large': 'fileLarge',
  'Invalid file type. Use JPEG, PNG, WebP or GIF.': 'fileType',
  'Invalid or expired code': 'codeInvalid',
  'Invalid or expired code.': 'codeInvalid',
  'Connect AniList first.': 'connectAniList',
  'Reconnect AniList to sync.': 'reconnectAniList',
  'AniList is busy. Try again in a minute.': 'aniListBusy',
  'Library too large for a complete preview.': 'libraryLarge',
  'Too many local titles for a complete preview.': 'libraryLarge',
  'This entry cannot be synced.': 'entryBlocked',
  'Library changed. Refresh the preview.': 'libraryChanged',
  'Sync could not be confirmed. Refresh the preview.': 'syncUnconfirmed',
};

export function localizeMessage(message: string): string {
  if (message === 'Something went wrong.') return tStatic('toast.generic');
  const key = KEYS[message];
  return key ? tStatic('messages.' + key) : message;
}
