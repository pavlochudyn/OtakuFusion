import 'server-only';

/** Email verification stays hidden until a working mailbox is configured. */
export function emailEnabled() {
  return (
    process.env.EMAIL_VERIFICATION === 'on' &&
    !!process.env.SMTP_HOST?.trim() &&
    !!process.env.SMTP_USER?.trim() &&
    !!process.env.SMTP_PASS?.trim()
  );
}
