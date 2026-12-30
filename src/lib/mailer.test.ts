import { it, expect, vi } from 'vitest';
import nodemailer from 'nodemailer';
import { buildPasswordResetEmail, buildVerificationEmailHtml } from './mailer';
vi.mock('@/lib/env', () => ({ env: {} }));
it('renders verification mail locally without SMTP', async () => {
  const smtp = nodemailer.createTransport({ jsonTransport: true });
  const info = await smtp.sendMail({
    to: 'user@example.com',
    html: buildVerificationEmailHtml('123456'),
  });
  expect(String(info.message)).toContain('123456');
  expect(String(info.message)).toContain('Aniway');
});
it.each(['en', 'uk', 'de'] as const)(
  'puts the reset link into %s mail',
  (lang) => {
    const link = 'https://aniway.example/auth/reset-password#token';
    const mail = buildPasswordResetEmail(link, lang);
    expect(mail.html).toContain('href="' + link + '"');
    expect(mail.text).toContain(link);
  }
);
