import type {
  WorkflowPolicy,
  WorkflowRequestRecord,
  WorkflowRunRecord
} from "../../modules/workflows/domain/workflow-types.js";

export type PreviewWorkflowInput = {
  request: WorkflowRequestRecord;
  run: WorkflowRunRecord;
  policy: WorkflowPolicy;
};
