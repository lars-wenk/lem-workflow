export class InMemoryWorkflowResultRepository {
    resultsByRunId = new Map();
    resultsById = new Map();
    async save(result) {
        this.resultsByRunId.set(result.workflow_run_id, result);
        this.resultsById.set(result.id, result);
        return result;
    }
    async findLatestByRunId(runId) {
        return this.resultsByRunId.get(runId) ?? null;
    }
    async findById(resultId) {
        return this.resultsById.get(resultId) ?? null;
    }
}
