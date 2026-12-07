import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env') });

const str = (key, fallback = '') => process.env[key] || fallback;
const num = (key, fallback) => Number(process.env[key] || fallback);

export const env = {
  nodeEnv: str('NODE_ENV', 'development'),
  isProd: process.env.NODE_ENV === 'production',
  port: num('PORT', 5000),
  publicUrl: str('PUBLIC_URL', 'http://localhost:5173'),
  mongoUri: str('MONGO_URI', 'mongodb://127.0.0.1:27017/aurelia'),
  jwtSecret: str('JWT_SECRET', 'dev-only-change-me'),
  jwtRefreshSecret: str('JWT_REFRESH_SECRET', 'dev-only-change-me-too'),
  jwtExpires: str('JWT_EXPIRES', '7d'),
  jwtRefreshExpires: str('JWT_REFRESH_EXPIRES', '30d'),
  currency: str('CURRENCY', 'INR'),
  locale: str('CURRENCY_LOCALE', 'en-IN'),
  razorpay: {
    keyId: str('RAZORPAY_KEY_ID'),
    keySecret: str('RAZORPAY_KEY_SECRET'),
    webhookSecret: str('RAZORPAY_WEBHOOK_SECRET'),
    enabled: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  },
  cloudinary: {
    cloudName: str('CLOUDINARY_CLOUD_NAME'),
    apiKey: str('CLOUDINARY_API_KEY'),
    apiSecret: str('CLOUDINARY_API_SECRET'),
    enabled: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
  },
  smtp: {
    host: str('SMTP_HOST'),
    port: num('SMTP_PORT', 587),
    user: str('SMTP_USER'),
    pass: str('SMTP_PASS'),
    from: str('MAIL_FROM', 'Devartsnjewels <no-reply@devartsnjewels.example>'),
    enabled: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
  },
  whatsappNumber: str('WHATSAPP_NUMBER', '918000000000'),
};

if (env.isProd && env.jwtSecret.startsWith('dev-only')) {
  console.warn('[security] JWT_SECRET is still the development default. Set a strong secret in production.');
}
