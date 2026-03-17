import type { WorkflowResultRecord } from "../domain/workflow-types.js";

export interface WorkflowResultRepository {
  save(result: WorkflowResultRecord): Promise<WorkflowResultRecord>;
  findLatestByRunId(runId: string): Promise<WorkflowResultRecord | null>;
  findById(resultId: string): Promise<WorkflowResultRecord | null>;
}
