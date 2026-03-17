import type { WorkflowRequestRecord } from "../../domain/workflow-types.js";
import type { WorkflowRequestRepository } from "../workflow-request-repository.js";

export class InMemoryWorkflowRequestRepository implements WorkflowRequestRepository {
  private readonly requests = new Map<string, WorkflowRequestRecord>();
  private readonly requestsByIdempotencyKey = new Map<string, WorkflowRequestRecord>();

  async save(request: WorkflowRequestRecord): Promise<WorkflowRequestRecord> {
    this.requests.set(request.id, request);
    this.requestsByIdempotencyKey.set(request.idempotency_key, request);
    return request;
  }

  async findById(requestId: string): Promise<WorkflowRequestRecord | null> {
    return this.requests.get(requestId) ?? null;
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<WorkflowRequestRecord | null> {
    return this.requestsByIdempotencyKey.get(idempotencyKey) ?? null;
  }
}
