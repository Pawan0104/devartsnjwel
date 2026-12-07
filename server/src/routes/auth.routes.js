import { Router } from 'express';
import { z } from 'zod';
import { register, login, refresh, logout, forgotPassword, resetPassword, me, updateMe, listAddresses, createAddress, updateAddress, deleteAddress } from '../controllers/auth.controller.js';
import { validate } from '../utils/validators.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/register', authLimiter, validate(z.object({
  name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(8).max(72), phone: z.string().optional(),
})), register);

router.post('/login', authLimiter, validate(z.object({ email: z.string().email(), password: z.string().min(1) })), login);
router.post('/refresh', authLimiter, refresh);
router.post('/logout', requireAuth, logout);
router.post('/forgot-password', authLimiter, validate(z.object({ email: z.string().email() })), forgotPassword);
router.post('/reset-password/:token', authLimiter, validate(z.object({ email: z.string().email(), password: z.string().min(8).max(72) })), resetPassword);

router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, validate(z.object({
  name: z.string().min(2).max(80).optional(), phone: z.string().max(20).optional(), avatar: z.string().url().optional(),
}).strict()), updateMe);

router.get('/addresses', requireAuth, listAddresses);
router.post('/addresses', requireAuth, validate(z.object({
  label: z.enum(['home', 'work', 'other']).default('home'),
  line1: z.string().min(3), line2: z.string().optional(), city: z.string().min(2), state: z.string().min(2),
  postalCode: z.string().min(3), country: z.string().default('India'), phone: z.string().min(8), isDefault: z.boolean().optional(),
})), createAddress);
router.patch('/addresses/:id', requireAuth, updateAddress);
router.delete('/addresses/:id', requireAuth, deleteAddress);

export default router;
