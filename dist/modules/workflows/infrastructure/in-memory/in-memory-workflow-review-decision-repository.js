export class InMemoryWorkflowReviewDecisionRepository {
    decisionsByRunId = new Map();
    async save(decision) {
        const existing = this.decisionsByRunId.get(decision.workflow_run_id) ?? [];
        existing.push(decision);
        this.decisionsByRunId.set(decision.workflow_run_id, existing);
        return decision;
    }
    async findLatestByRunId(runId) {
        const records = this.decisionsByRunId.get(runId);
        return records?.[records.length - 1] ?? null;
    }
}
