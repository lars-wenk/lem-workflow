import type { WorkflowRunRecord } from "../../domain/workflow-types.js";
import type { WorkflowRunRepository } from "../workflow-run-repository.js";

export class InMemoryWorkflowRunRepository implements WorkflowRunRepository {
  private readonly runs = new Map<string, WorkflowRunRecord>();
  private readonly runsByRequestId = new Map<string, WorkflowRunRecord>();

  async save(run: WorkflowRunRecord): Promise<WorkflowRunRecord> {
    this.runs.set(run.id, run);
    this.runsByRequestId.set(run.workflow_request_id, run);
    return run;
  }

  async findById(runId: string): Promise<WorkflowRunRecord | null> {
    return this.runs.get(runId) ?? null;
  }

  async findByRequestId(requestId: string): Promise<WorkflowRunRecord | null> {
    return this.runsByRequestId.get(requestId) ?? null;
  }
}
