import type { WorkflowReviewDecisionRecord } from "../domain/workflow-types.js";

export interface WorkflowReviewDecisionRepository {
  save(decision: WorkflowReviewDecisionRecord): Promise<WorkflowReviewDecisionRecord>;
  findLatestByRunId(runId: string): Promise<WorkflowReviewDecisionRecord | null>;
}
