import type { WorkflowPolicy, WorkflowType } from "../domain/workflow-types.js";

const workflowPolicies: Record<WorkflowType, WorkflowPolicy> = {
  FRAME_SUMMARY_WORKFLOW: {
    review_required: false,
    result_kind: "summary",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 5
  },
  FRAME_ANALYSIS_WORKFLOW: {
    review_required: false,
    result_kind: "analysis",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 5
  },
  FRAME_STRUCTURE_SUGGESTION_WORKFLOW: {
    review_required: true,
    result_kind: "suggestion_preview",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 5
  },
  ALIGN_NOTES_IN_FRAME_WORKFLOW: {
    review_required: true,
    result_kind: "layout_preview",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 5
  },
  PREPARE_CLUSTER_PREVIEW_WORKFLOW: {
    review_required: true,
    result_kind: "cluster_preview",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 600,
    max_attempts: 5
  },
  APPLY_FRAME_STRUCTURE_WORKFLOW: {
    review_required: false,
    result_kind: "apply_operation",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 3
  },
  APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW: {
    review_required: false,
    result_kind: "apply_operation",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 3
  },
  APPLY_CLUSTER_RESULT_WORKFLOW: {
    review_required: false,
    result_kind: "apply_operation",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 600,
    max_attempts: 3
  },
  CURATED_LEARNING_DATASET_INDEX_WORKFLOW: {
    review_required: false,
    result_kind: "apply_operation",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 600,
    max_attempts: 3
  },
  CURATED_LEARNING_DATASET_DELETE_WORKFLOW: {
    review_required: false,
    result_kind: "apply_operation",
    execution_mode_default: "ASYNC_DURABLE",
    default_timeout_seconds: 300,
    max_attempts: 3
  }
};

export function getWorkflowPolicy(workflowType: WorkflowType): WorkflowPolicy {
  return workflowPolicies[workflowType];
}
