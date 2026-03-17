import type { WorkflowRequestRecord } from "../domain/workflow-types.js";

export interface WorkflowRequestRepository {
  save(request: WorkflowRequestRecord): Promise<WorkflowRequestRecord>;
  findById(requestId: string): Promise<WorkflowRequestRecord | null>;
  findByIdempotencyKey(idempotencyKey: string): Promise<WorkflowRequestRecord | null>;
}
