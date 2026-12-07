import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema, model } = mongoose;

const addressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  label: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
  line1: { type: String, required: true },
  line2: String,
  city: { type: String, required: true },
  state: { type: String, required: true },
  postalCode: { type: String, required: true },
  country: { type: String, default: 'India' },
  phone: { type: String, required: true },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  phone: String,
  avatar: String,
  role: { type: String, enum: ['customer', 'staff', 'admin', 'superadmin'], default: 'customer', index: true },
  permissions: [String],
  isActive: { type: Boolean, default: true, index: true },
  emailVerifiedAt: Date,
  resetTokenHash: { type: String, select: false },
  resetTokenExpiresAt: { type: String, select: false },
  refreshTokenHash: { type: String, select: false },
  lastLoginAt: Date,
}, { timestamps: true });

userSchema.index({ createdAt: -1 });
userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

const adminUserSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  role: { type: String, enum: ['staff', 'admin', 'superadmin'], default: 'staff' },
  permissions: { type: [String], default: [] },
  isActive: { type: Boolean, default: true },
  invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  lastLoginAt: Date,
}, { timestamps: true });

const auditLogSchema = new Schema({
  actorId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  actorModel: String,
  action: { type: String, required: true },
  entity: { type: String, required: true, index: true },
  entityId: String,
  before: Schema.Types.Mixed,
  after: Schema.Types.Mixed,
  ip: String,
  userAgent: String,
}, { timestamps: true, minimize: false });
auditLogSchema.index({ actorId: 1, createdAt: -1 });

const notificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['order', 'payment', 'return', 'promo'], default: 'order' },
  title: String,
  body: String,
  href: String,
  readAt: Date,
  channel: { type: String, enum: ['inapp', 'email', 'whatsapp'], default: 'inapp' },
}, { timestamps: true });

export const User = model('User', userSchema);
export const Address = model('Address', addressSchema);
export const AdminUser = model('AdminUser', adminUserSchema);
export const AuditLog = model('AuditLog', auditLogSchema);
export const Notification = model('Notification', notificationSchema);
