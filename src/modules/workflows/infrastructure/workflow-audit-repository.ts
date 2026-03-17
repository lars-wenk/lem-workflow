import type { WorkflowAuditRecord } from "../domain/workflow-types.js";

export interface WorkflowAuditRepository {
  save(record: WorkflowAuditRecord): Promise<WorkflowAuditRecord>;
  findLatestIdByRunId(runId: string): Promise<string | null>;
}
