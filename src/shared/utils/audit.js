import { models } from '../../database/model-registry.js';

// Records a platform audit entry. Failures are logged but never break the caller's operation.
export async function recordAudit({ actorId = null, action, entityType, entityId = null, summary = null, request = null }) {
  try {
    await models.AuditLogs.create({
      actor_id: actorId === undefined ? null : actorId,
      action,
      entity_type: entityType,
      entity_id: entityId === null ? null : Number(entityId),
      summary,
      ip_address: request?.ip || null,
      user_agent: request?.headers?.['user-agent'] || null,
      created_at: new Date(),
    });
  } catch {
    // Audit persistence must not fail the primary operation.
  }
}
