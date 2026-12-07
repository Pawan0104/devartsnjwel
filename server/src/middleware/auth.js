import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, AdminUser } from '../models/index.js';
import { unauthorized, forbidden } from '../utils/AppError.js';

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return req.cookies?.accessToken || null;
}

export async function verifyToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(payload.sub).lean();
  if (!user || !user.isActive) throw unauthorized('Account is inactive or no longer exists');
  return user;
}

export const requireAuth = async (req, _res, next) => {
  try {
    const token = readToken(req);
    if (!token) return next(unauthorized());
    req.user = await verifyToken(token);
    next();
  } catch (err) {
    next(err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' ? unauthorized('Invalid or expired session') : err);
  }
};

export const optionalAuth = async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    req.user = await verifyToken(token);
  } catch {
    // expired optional token is treated as guest
  }
  next();
};

export const requireAdmin = async (req, _res, next) => {
  try {
    if (!req.user) return next(unauthorized());
    const roles = ['admin', 'superadmin', 'staff'];
    if (!roles.includes(req.user.role)) return next(forbidden('Admin access required'));
    const admin = await AdminUser.findOne({ userId: req.user._id, isActive: true }).lean();
    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
};

export const requirePermission = (permission) => async (req, res, next) => {
  await requireAdmin(req, res, (err) => {
    if (err) return next(err);
    if (req.user.role === 'superadmin') return next();
    const permissions = req.admin?.permissions || [];
    if (!permissions.includes(permission) && !permissions.includes('*')) {
      return next(forbidden(`Missing permission: ${permission}`));
    }
    next();
  });
};

export const signAccess = (user) => jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpires });
export const signRefresh = (user) => jwt.sign({ sub: user._id.toString() }, env.jwtRefreshSecret, { expiresIn: env.jwtRefreshExpires });
