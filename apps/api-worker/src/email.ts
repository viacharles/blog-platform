import type { Env } from './types';

export async function sendPasswordResetEmail(env: Env, recipient: string, token: string): Promise<void> {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM) {
    throw new Error('Resend is not configured.');
  }

  const url = `${env.ADMIN_WEB_ORIGIN.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(token)}`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: env.RESEND_FROM,
      to: [recipient],
      subject: 'Reset your blog admin password',
      text: `Reset your password using this link: ${url}\n\nThis link expires soon and can only be used once.`,
      html: `<p>Reset your password using the link below:</p><p><a href="${url}">Reset password</a></p><p>This link expires soon and can only be used once.</p>`
    })
  });
  if (!response.ok) throw new Error(`Resend returned ${response.status}.`);
}
