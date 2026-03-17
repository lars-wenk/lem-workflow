import type { WorkflowRunRecord } from "../domain/workflow-types.js";

export interface WorkflowRunRepository {
  save(run: WorkflowRunRecord): Promise<WorkflowRunRecord>;
  findById(runId: string): Promise<WorkflowRunRecord | null>;
  findByRequestId(requestId: string): Promise<WorkflowRunRecord | null>;
}
