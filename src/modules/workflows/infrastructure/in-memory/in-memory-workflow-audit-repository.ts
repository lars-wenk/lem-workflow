import type { WorkflowAuditRecord } from "../../domain/workflow-types.js";
import type { WorkflowAuditRepository } from "../workflow-audit-repository.js";

export class InMemoryWorkflowAuditRepository implements WorkflowAuditRepository {
  private readonly auditRecordsByRunId = new Map<string, WorkflowAuditRecord[]>();

  async save(record: WorkflowAuditRecord): Promise<WorkflowAuditRecord> {
    const existing = this.auditRecordsByRunId.get(record.workflow_run_id) ?? [];
    existing.push(record);
    this.auditRecordsByRunId.set(record.workflow_run_id, existing);
    return record;
  }

  async findLatestIdByRunId(runId: string): Promise<string | null> {
    const records = this.auditRecordsByRunId.get(runId);

    if (records === undefined || records.length === 0) {
      return null;
    }

    return records[records.length - 1]?.id ?? null;
  }
}
