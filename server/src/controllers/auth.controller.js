import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Address, AdminUser } from '../models/index.js';
import { env } from '../config/env.js';
import { signAccess, signRefresh } from '../middleware/auth.js';
import { AppError, unauthorized, conflict, notFound } from '../utils/AppError.js';
import { ok, created } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { mergeGuestCart } from '../services/cart.service.js';
import { sendPasswordReset } from '../services/mail.service.js';

const COOKIE = { httpOnly: true, sameSite: 'lax', secure: env.isProd, maxAge: 30 * 24 * 3600 * 1000 };

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    avatar: user.avatar,
  };
}

async function session(res, user) {
  const accessToken = signAccess(user);
  const refreshToken = signRefresh(user);
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 8);
  await user.save();
  res.cookie('refreshToken', refreshToken, COOKIE);
  res.cookie('accessToken', accessToken, { ...COOKIE, maxAge: 7 * 24 * 3600 * 1000 });
  return { accessToken, user: publicUser(user) };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (await User.exists({ email })) throw conflict('An account with this email already exists');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), phone });
  await mergeGuestCart(req.cookies?.cartToken, user._id);
  res.clearCookie('cartToken');
  created(res, await session(res, user));
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(req.body.password))) throw unauthorized('Invalid email or password');
  if (!user.isActive) throw unauthorized('This account is inactive');
  user.lastLoginAt = new Date();
  await mergeGuestCart(req.cookies?.cartToken, user._id);
  res.clearCookie('cartToken');
  ok(res, await session(res, user));
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw unauthorized('No refresh token');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    throw unauthorized('Refresh token expired');
  }
  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user?.refreshTokenHash || !(await bcrypt.compare(token, user.refreshTokenHash))) throw unauthorized('Invalid refresh token');
  ok(res, await session(res, user));
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    const user = await User.findById(req.user._id).select('+refreshTokenHash');
    if (user) { user.refreshTokenHash = undefined; await user.save(); }
  }
  res.clearCookie('refreshToken');
  ok(res, { loggedOut: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+resetTokenHash');
  if (!user) return ok(res, { sent: true }); // do not disclose account existence
  const token = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = await bcrypt.hash(token, 8);
  user.resetTokenExpiresAt = String(Date.now() + 30 * 60 * 1000);
  await user.save();
  await sendPasswordReset(user.email, `${env.publicUrl}/reset-password/${token}`);
  ok(res, { sent: true });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+resetTokenHash +resetTokenExpiresAt');
  if (!user?.resetTokenHash || Number(user.resetTokenExpiresAt) < Date.now() || !(await bcrypt.compare(req.body.token, user.resetTokenHash))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Reset link is invalid or expired');
  }
  user.passwordHash = await bcrypt.hash(req.body.password, 12);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save();
  ok(res, { reset: true });
});

export const me = asyncHandler(async (req, res) => {
  const admin = await AdminUser.findOne({ userId: req.user._id, isActive: true }).lean();
  ok(res, { ...publicUser(req.user), permissions: admin?.permissions || [] });
});

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone', 'avatar'];
  const user = await User.findById(req.user._id);
  for (const key of allowed) if (req.body[key] !== undefined) user[key] = req.body[key];
  await user.save();
  ok(res, publicUser(user));
});

export const listAddresses = asyncHandler(async (req, res) => {
  ok(res, await Address.find({ userId: req.user._id }).sort({ isDefault: -1, createdAt: -1 }).lean());
});

export const createAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) await Address.updateMany({ userId: req.user._id }, { isDefault: false });
  const count = await Address.countDocuments({ userId: req.user._id });
  const address = await Address.create({ ...req.body, userId: req.user._id, isDefault: req.body.isDefault ?? count === 0 });
  created(res, address);
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, userId: req.user._id });
  if (!address) throw notFound('Address not found');
  if (req.body.isDefault) await Address.updateMany({ userId: req.user._id }, { isDefault: false });
  Object.assign(address, req.body);
  await address.save();
  ok(res, address);
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const result = await Address.deleteOne({ _id: req.params.id, userId: req.user._id });
  if (!result.deletedCount) throw notFound('Address not found');
  ok(res, { deleted: true });
});
