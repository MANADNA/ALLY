import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/** Actions sensibles tracées (liste à compléter au fil des étapes). */
export type AuditAction =
  | "organization.validate"
  | "organization.request_info"
  | "organization.reject"
  | "organization.suspend"
  | "professional.validate"
  | "professional.reject"
  | "encashment.share_changed"
  | "post.hide"
  | "organization.profile_updated"
  | "organization.project_created"
  | "organization.project_status"
  | "organization.post_published"
  | "organization.post_withdrawn"
  | "organization.tax_receipts_requested"
  | "organization.tax_receipts_stopped"
  | "payout.manual_retry"
  | "role.granted"
  | "role.revoked";

export interface AuditEntry {
  actorId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}

/** Ajoute une ligne au journal d'audit (ajout seulement : la base refuse modification et suppression). */
export async function writeAudit(entry: AuditEntry): Promise<void> {
  const { error } = await createSupabaseAdminClient()
    .from("audit_log")
    .insert({
      actor_id: entry.actorId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      before: entry.before ?? null,
      after: entry.after ?? null,
    });
  if (error) throw new Error(`Échec d'écriture du journal d'audit : ${error.message}`);
}
