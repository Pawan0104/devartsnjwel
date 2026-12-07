import { mailer } from '../config/mail.js';
import { env } from '../config/env.js';
import { formatMoney } from '../utils/money.js';

const wrap = (title, body) => `
<div style="font-family:Georgia,serif;color:#1C1917;max-width:600px;margin:auto;padding:32px;border:1px solid #EAE3D9">
  <p style="letter-spacing:.2em;text-transform:uppercase;color:#B08D57;font-size:11px">Devartsnjewels</p>
  <h1 style="font-size:32px;font-weight:400">${title}</h1>
  <div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.7;color:#4B443E">${body}</div>
  <p style="margin-top:32px;font-size:12px;color:#7A7168">Fine jewellery, made personal.</p>
</div>`;

export async function sendMail(to, subject, html) {
  if (!mailer) {
    console.info(`[mail:dev] ${subject} → ${to}`);
    return false;
  }
  await mailer.sendMail({ from: env.smtp.from, to, subject, html });
  return true;
}

export const sendOrderConfirmation = (email, order) => sendMail(
  email,
  `Order ${order.orderNumber} confirmed`,
  wrap('Your order is confirmed', `<p>Thank you for shopping with Devartsnjewels.</p><p><strong>Order:</strong> ${order.orderNumber}<br/><strong>Total:</strong> ${formatMoney(order.pricing.totalMinor)}</p><p>We will notify you when your pieces are on their way.</p>`),
);

export const sendPaymentReceipt = (email, order) => sendMail(
  email,
  `Payment received — ${order.orderNumber}`,
  wrap('Payment received', `<p>We have received ${formatMoney(order.pricing.totalMinor)} for order ${order.orderNumber}.</p>`),
);

export const sendPasswordReset = (email, link) => sendMail(
  email,
  'Reset your Devartsnjewels password',
  wrap('Password reset', `<p>Use the link below within 30 minutes to choose a new password.</p><p><a href="${link}" style="color:#B08D57">Reset password</a></p>`),
);
