import type { WorkflowReviewDecisionRecord } from "../../domain/workflow-types.js";
import type { WorkflowReviewDecisionRepository } from "../workflow-review-decision-repository.js";

export class InMemoryWorkflowReviewDecisionRepository implements WorkflowReviewDecisionRepository {
  private readonly decisionsByRunId = new Map<string, WorkflowReviewDecisionRecord[]>();

  async save(decision: WorkflowReviewDecisionRecord): Promise<WorkflowReviewDecisionRecord> {
    const existing = this.decisionsByRunId.get(decision.workflow_run_id) ?? [];
    existing.push(decision);
    this.decisionsByRunId.set(decision.workflow_run_id, existing);
    return decision;
  }

  async findLatestByRunId(runId: string): Promise<WorkflowReviewDecisionRecord | null> {
    const records = this.decisionsByRunId.get(runId);
    return records?.[records.length - 1] ?? null;
  }
}
