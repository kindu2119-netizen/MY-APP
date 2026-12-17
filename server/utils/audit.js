import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({
  actor = null,
  actorEmail = '',
  actorRole = 'System',
  action,
  targetType = '',
  targetId = '',
  details = '',
  ipAddress = '',
  status = 'SUCCESS',
}) {
  try {
    await AuditLog.create({
      actor,
      actorEmail,
      actorRole,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
      ipAddress,
      status,
    });
  } catch (err) {
    console.error('Audit log write failed:', err.message);
  }
}
