import rateLimit from 'express-rate-limit';

const standard = (windowMs, max, message) => rateLimit({
  windowMs,
  max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: { code: 'RATE_LIMITED', message } },
});

export const apiLimiter = standard(15 * 60 * 1000, 600, 'Too many requests, please try again later');
export const authLimiter = standard(15 * 60 * 1000, 20, 'Too many authentication attempts, please try again later');
export const paymentLimiter = standard(15 * 60 * 1000, 30, 'Too many payment attempts, please try again later');
export const uploadLimiter = standard(60 * 60 * 1000, 60, 'Upload limit reached');
