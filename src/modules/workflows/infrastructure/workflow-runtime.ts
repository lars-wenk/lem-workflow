import type {
  WorkflowPolicy,
  WorkflowRequestRecord,
  WorkflowRunRecord,
  WorkflowStatus
} from "../domain/workflow-types.js";

export type WorkflowRuntimeStartInput = {
  request: WorkflowRequestRecord;
  run: WorkflowRunRecord;
  policy: WorkflowPolicy;
};

export type WorkflowRuntimeStartResult = {
  status: WorkflowStatus;
  temporal_run_id?: string;
  started_at: string;
  updated_at: string;
  current_step?: string;
};

export interface WorkflowRuntime {
  start(input: WorkflowRuntimeStartInput): Promise<WorkflowRuntimeStartResult>;
}
