export class InMemoryWorkflowRunRepository {
    runs = new Map();
    runsByRequestId = new Map();
    async save(run) {
        this.runs.set(run.id, run);
        this.runsByRequestId.set(run.workflow_request_id, run);
        return run;
    }
    async findById(runId) {
        return this.runs.get(runId) ?? null;
    }
    async findByRequestId(requestId) {
        return this.runsByRequestId.get(requestId) ?? null;
    }
}
