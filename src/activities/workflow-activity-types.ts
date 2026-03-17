import type {
  WorkflowRequestRecord,
  WorkflowResultRecord,
  WorkflowRunRecord,
  WorkflowStatus
} from "../modules/workflows/domain/workflow-types.js";
import type { ThinkingResultContract } from "../integrations/lem-thinking/thinking-contracts.js";

export type PersistStatusUpdateInput = {
  run: WorkflowRunRecord;
  status: WorkflowStatus;
  current_step?: string;
  failure_code?: string;
  failure_message?: string;
  completed_at?: string;
};

export type PersistResultInput = {
  result: WorkflowResultRecord;
};

export type EmitWorkflowEventInput = {
  type: string;
  payload: Record<string, unknown>;
};

export type ExecuteThinkingOperationInput = {
  request: WorkflowRequestRecord;
};

export type ExecuteApplyOperationInput = {
  request: WorkflowRequestRecord;
};

export type WorkflowActivities = {
  loadWorkflowRequest(requestId: string): Promise<WorkflowRequestRecord | null>;
  markWorkflowStatus(input: PersistStatusUpdateInput): Promise<WorkflowRunRecord>;
  persistWorkflowResult(input: PersistResultInput): Promise<WorkflowResultRecord>;
  emitWorkflowEvent(input: EmitWorkflowEventInput): Promise<void>;
  executeThinkingOperation(input: ExecuteThinkingOperationInput): Promise<ThinkingResultContract>;
  executeApplyOperation(input: ExecuteApplyOperationInput): Promise<Record<string, unknown>>;
};
