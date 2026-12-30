import nodemailer from 'nodemailer';

import { env } from '@/lib/env';

let transporter: ReturnType<typeof createMailer> | null = null;
let transporterVerified = false;

function createMailer() {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS)
    throw Error('SMTP not configured');
  return nodemailer.createTransport({
    disableFileAccess: true,
    disableUrlAccess: true,
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}
function getTransporter() {
  return (transporter ??= createMailer());
}

async function ensureTransporterReady() {
  const smtp = getTransporter();
  if (transporterVerified) return smtp;

  await smtp.verify();
  transporterVerified = true;
  return smtp;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildVerificationEmailHtml(code: string) {
  return `
  <div style="
    width: 100%;
    background: #0d0d0d;
    padding: 40px 0;
    font-family: 'Inter', Arial, sans-serif;
  ">
    <div style="
      max-width: 480px;
      margin: 0 auto;
      background: #141414;
      border: 1px solid #1f1f1f;
      border-radius: 14px;
      padding: 32px;
      color: #e5e5e5;
    ">

      <div style="text-align: center; margin-bottom: 24px;">
        <img src="https://gachiakuta-anime.com/assets/img/chara/chara_list/chara_list_21.png" alt="Aniway" width="50" style="opacity: 0.9;" />
      </div>

      <h2 style="
        font-size: 24px;
        font-weight: 700;
        text-align: center;
        margin: 0 0 12px 0;
        color: #ff7b00;
      ">
        Verify your email
      </h2>

      <p style="
        font-size: 15px;
        line-height: 1.6;
        text-align: center;
        color: #c7c7c7;
        margin-bottom: 24px;
      ">
        Use the verification code below to complete your registration on <strong>Aniway</strong>.
      </p>

      <div style="
        background: #1c1c1c;
        padding: 18px 0;
        border-radius: 10px;
        text-align: center;
        margin-bottom: 24px;
        border: 1px solid #2a2a2a;
      ">
        <span style="
          font-size: 36px;
          font-weight: 700;
          letter-spacing: 10px;
          color: #ff7b00;
          font-family: 'Courier New', monospace;
        ">
          ${code}
        </span>
      </div>

      <p style="
        font-size: 14px;
        color: #a1a1a1;
        text-align: center;
        margin-bottom: 30px;
      ">
        This code will expire in <strong>10 minutes</strong>.
      </p>

      <div style="
        height: 1px;
        background: #1f1f1f;
        margin: 24px 0;
      "></div>

      <p style="
        font-size: 13px;
        color: #6f6f6f;
        text-align: center;
        line-height: 1.5;
      ">
        If you didn’t request this email, you can safely ignore it.<br/>
        This message was sent automatically by Aniway.
      </p>

    </div>
  </div>
`;
}

const RESET_TEXT = {
  en: {
    subject: 'Reset your Aniway password',
    title: 'Reset your password',
    text: 'Open the link to choose a new password. It works once, for 30 minutes.',
    button: 'Choose a new password',
    ignore: 'If you did not ask for this, ignore this email. Your password stays the same.',
  },
  uk: {
    subject: 'Відновлення пароля Aniway',
    title: 'Відновлення пароля',
    text: 'Відкрий посилання, щоб вибрати новий пароль. Воно діє один раз, 30 хвилин.',
    button: 'Вибрати новий пароль',
    ignore: 'Якщо це був не ти, просто не зважай на лист. Пароль залишиться тим самим.',
  },
  de: {
    subject: 'Aniway-Passwort zurücksetzen',
    title: 'Passwort zurücksetzen',
    text: 'Öffne den Link, um ein neues Passwort zu wählen. Er gilt einmal, 30 Minuten lang.',
    button: 'Neues Passwort wählen',
    ignore: 'Wenn du das nicht warst, ignoriere diese E-Mail. Dein Passwort bleibt gleich.',
  },
};
export type MailLanguage = keyof typeof RESET_TEXT;

export function buildPasswordResetEmail(link: string, lang: MailLanguage) {
  const x = RESET_TEXT[lang];
  return {
    subject: x.subject,
    text: [x.title, x.text, link, x.ignore].join('\n\n'),
    html: `
  <div style="background:#0b0e18;padding:40px 16px;font-family:Inter,Arial,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#151b2b;border-radius:14px;padding:32px;color:#f2f4ff;text-align:center;">
      <p style="font-size:20px;font-weight:700;margin:0 0 20px;color:#b9acff;">Aniway</p>
      <h2 style="font-size:22px;margin:0 0 12px;">${x.title}</h2>
      <p style="font-size:15px;line-height:1.6;color:#c8d0e3;margin:0 0 24px;">${x.text}</p>
      <a href="${link}" style="display:inline-block;background:#6144cc;color:#ffffff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:10px;">${x.button}</a>
      <p style="font-size:13px;line-height:1.5;color:#a1abc2;margin:28px 0 0;">${x.ignore}</p>
    </div>
  </div>`,
  };
}

export function sendPasswordResetEmail(
  email: string,
  link: string,
  lang: MailLanguage
) {
  return send(email, buildPasswordResetEmail(link, lang));
}

export function sendVerificationEmail(email: string, code: string) {
  return send(email, {
    subject: 'Your Aniway verification code',
    html: buildVerificationEmailHtml(code),
  });
}

async function send(
  email: string,
  content: { subject: string; html: string; text?: string }
) {
  const smtp = await ensureTransporterReady();
  const mail = {
    from: `"Aniway" <${env.SMTP_USER}>`,
    to: email,
    ...content,
  };

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await smtp.sendMail(mail);
      return;
    } catch (error) {
      lastError = error;
      transporterVerified = false;
      if (attempt === 0) await sleep(400);
    }
  }

  throw lastError;
}
