export class InMemoryWorkflowAuditRepository {
    auditRecordsByRunId = new Map();
    async save(record) {
        const existing = this.auditRecordsByRunId.get(record.workflow_run_id) ?? [];
        existing.push(record);
        this.auditRecordsByRunId.set(record.workflow_run_id, existing);
        return record;
    }
    async findLatestIdByRunId(runId) {
        const records = this.auditRecordsByRunId.get(runId);
        if (records === undefined || records.length === 0) {
            return null;
        }
        return records[records.length - 1]?.id ?? null;
    }
}
