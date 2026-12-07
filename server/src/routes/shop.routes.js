import { Router } from 'express';
import { z } from 'zod';
import {
  getCart, addToCart, updateCartItem, removeCartItem, applyCoupon, removeCoupon,
  getWishlist, toggleWishlist, checkoutQuote, createOrder, getOrder, listMyOrders,
  cancelMyOrder, createRazorpay, verifyRazorpay, confirmCod, createReview, myReviews,
  returnOrder, myReturns, notifications, markNotificationRead,
} from '../controllers/shop.controller.js';
import { handleWebhook } from '../services/payment.service.js';
import { validate, cartItemSchema, checkoutQuoteSchema, orderSchema, reviewSchema, returnSchema } from '../utils/validators.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paymentLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/cart', optionalAuth, getCart);
router.post('/cart/items', optionalAuth, validate(cartItemSchema), addToCart);
router.patch('/cart/items/:id', optionalAuth, validate(z.object({ quantity: z.coerce.number().int().min(1).max(20) })), updateCartItem);
router.delete('/cart/items/:id', optionalAuth, removeCartItem);
router.post('/cart/coupon', optionalAuth, validate(z.object({ code: z.string().min(2).max(30) })), applyCoupon);
router.delete('/cart/coupon', optionalAuth, removeCoupon);

router.get('/users/me/wishlist', requireAuth, getWishlist);
router.post('/users/me/wishlist/:productId', requireAuth, toggleWishlist);
router.delete('/users/me/wishlist/:productId', requireAuth, toggleWishlist);
router.get('/users/me/orders', requireAuth, listMyOrders);
router.get('/users/me/reviews', requireAuth, myReviews);
router.get('/users/me/returns', requireAuth, myReturns);
router.get('/notifications', requireAuth, notifications);
router.patch('/notifications/:id/read', requireAuth, markNotificationRead);

router.post('/checkout/quote', optionalAuth, validate(checkoutQuoteSchema), checkoutQuote);
router.post('/orders', optionalAuth, validate(orderSchema), createOrder);
router.get('/orders/:id', optionalAuth, getOrder);
router.post('/orders/:id/cancel', requireAuth, cancelMyOrder);
router.post('/orders/:id/return', requireAuth, validate(returnSchema), returnOrder);
router.post('/reviews', requireAuth, validate(reviewSchema), createReview);

router.post('/payments/razorpay/create', paymentLimiter, requireAuth, createRazorpay);
router.post('/payments/razorpay/verify', paymentLimiter, requireAuth, validate(z.object({
  orderId: z.string().regex(/^[a-f\d]{24}$/i), paymentId: z.string().min(4), signature: z.string().min(4),
})), verifyRazorpay);
router.post('/payments/cod/:id', paymentLimiter, requireAuth, confirmCod);
router.post('/payments/webhook/razorpay', paymentLimiter, asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  await handleWebhook(req.rawBody?.toString() || '', signature);
  res.json({ received: true });
}));

export default router;
