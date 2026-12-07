import { AuditLog } from '../models/index.js';

export async function audit(req, action, entity, entityId, before, after) {
  try {
    await AuditLog.create({
      actorId: req.user?._id,
      actorModel: req.user?.role === 'superadmin' || req.user?.role === 'admin' ? 'AdminUser' : 'User',
      action,
      entity,
      entityId,
      before: before ? JSON.parse(JSON.stringify(before)) : undefined,
      after: after ? JSON.parse(JSON.stringify(after)) : undefined,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
  } catch (err) {
    console.warn('[audit] failed to write log', err.message);
  }
}
