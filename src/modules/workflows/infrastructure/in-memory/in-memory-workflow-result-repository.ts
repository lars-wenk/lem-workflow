import type { WorkflowResultRecord } from "../../domain/workflow-types.js";
import type { WorkflowResultRepository } from "../workflow-result-repository.js";

export class InMemoryWorkflowResultRepository implements WorkflowResultRepository {
  private readonly resultsByRunId = new Map<string, WorkflowResultRecord>();
  private readonly resultsById = new Map<string, WorkflowResultRecord>();

  async save(result: WorkflowResultRecord): Promise<WorkflowResultRecord> {
    this.resultsByRunId.set(result.workflow_run_id, result);
    this.resultsById.set(result.id, result);
    return result;
  }

  async findLatestByRunId(runId: string): Promise<WorkflowResultRecord | null> {
    return this.resultsByRunId.get(runId) ?? null;
  }

  async findById(resultId: string): Promise<WorkflowResultRecord | null> {
    return this.resultsById.get(resultId) ?? null;
  }
}
