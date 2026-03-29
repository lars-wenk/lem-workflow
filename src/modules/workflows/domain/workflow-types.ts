export type WorkflowScopeType = "FRAME_SCOPE" | "SELECTION_SCOPE" | "MULTI_FRAME_SCOPE";

export type WorkflowType =
  | "FRAME_SUMMARY_WORKFLOW"
  | "FRAME_ANALYSIS_WORKFLOW"
  | "FRAME_STRUCTURE_SUGGESTION_WORKFLOW"
  | "ALIGN_NOTES_IN_FRAME_WORKFLOW"
  | "PREPARE_CLUSTER_PREVIEW_WORKFLOW"
  | "APPLY_FRAME_STRUCTURE_WORKFLOW"
  | "APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW"
  | "APPLY_CLUSTER_RESULT_WORKFLOW"
  | "CURATED_LEARNING_DATASET_INDEX_WORKFLOW"
  | "CURATED_LEARNING_DATASET_DELETE_WORKFLOW";

export type WorkflowExecutionMode = "SYNC_SHORT_ACTION" | "ASYNC_DURABLE" | "FUTURE_STREAMING";

export type WorkflowStatus =
  | "requested"
  | "queued"
  | "running"
  | "retrying"
  | "awaiting_result_review"
  | "partial_success"
  | "completed"
  | "failed"
  | "cancelled"
  | "timed_out";

export type WorkflowRequestedAction = "preview" | "apply";

export type WorkflowResultKind =
  | "summary"
  | "analysis"
  | "suggestion_preview"
  | "layout_preview"
  | "cluster_preview"
  | "apply_operation";

export type WorkflowParameters = {
  summary_style?: "concise" | "detailed" | "bullet";
  analysis_goal?: string;
  alignment_strategy?: "semantic_groups" | "grid" | "timeline" | "manual_assist";
  cluster_goal?: "theme_detection" | "dedupe" | "synthesis";
  include_edges?: boolean;
  review_mode?: "required" | "optional";
  operation?: "index" | "delete" | "update";
  learning_dataset_id?: string;
  learning_dataset_version_id?: string;
  learning_dataset_scope?: string;
  learning_dataset_type?: string;
  learning_dataset_category?: string;
  learning_dataset_title?: string;
  learning_dataset_description?: string | null;
  learning_dataset_keywords?: string[];
  learning_dataset_payload?: Record<string, unknown>;
};

export type WorkflowScopeSnapshot = {
  nodes: Array<{
    node_id: string;
    text: string;
    thinking_type: string;
    position: {
      x: number;
      y: number;
    };
    frame_id: string | null;
  }>;
  edges: Array<{
    edge_id: string;
    source_node_id: string;
    target_node_id: string;
    relationship?: string;
  }>;
  frame_metadata: Array<{
    frame_id: string;
    frame_title: string;
    frame_description?: string;
  }>;
};

export type WorkflowPrivacyScope = {
  scope_hash: string;
  scope_reason: "single_frame" | "selected_nodes" | "multi_frame";
  include_node_ids: string[];
  include_edge_ids?: string[];
  include_frame_ids: string[];
};

export type WorkflowRequestInput = {
  workflow_request_id: string;
  workflow_type: WorkflowType;
  organization_id: string;
  team_id?: string;
  canvas_id: string;
  scope_type: WorkflowScopeType;
  frame_ids: string[];
  selected_node_ids: string[];
  initiated_by_user_id: string;
  requested_action: WorkflowRequestedAction;
  parameters: WorkflowParameters;
  privacy_scope: WorkflowPrivacyScope;
  requested_at: string;
  request_correlation_id: string;
  execution_mode: WorkflowExecutionMode;
  idempotency_key: string;
  scope_snapshot?: WorkflowScopeSnapshot;
  source_workflow_run_id?: string;
  source_workflow_result_id?: string;
};

export type WorkflowRequestRecord = WorkflowRequestInput & {
  id: string;
};

export type WorkflowPolicy = {
  review_required: boolean;
  result_kind: WorkflowResultKind;
  execution_mode_default: WorkflowExecutionMode;
  default_timeout_seconds: number;
  max_attempts: number;
};

export type WorkflowRunRecord = {
  id: string;
  workflow_request_id: string;
  workflow_type: WorkflowType;
  temporal_workflow_id: string;
  temporal_run_id?: string;
  status: WorkflowStatus;
  started_at?: string;
  updated_at: string;
  completed_at?: string;
  current_step?: string;
  retry_count: number;
  failure_code?: string;
  failure_message?: string;
};

export type WorkflowResultRecord = {
  id: string;
  workflow_run_id: string;
  result_kind: WorkflowResultKind;
  version: number;
  review_state: "not_required" | "pending" | "accepted" | "rejected";
  result_payload: Record<string, unknown>;
  created_at: string;
};

export type WorkflowReviewDecisionRecord = {
  id: string;
  workflow_run_id: string;
  workflow_result_id: string;
  decision: "accept" | "reject" | "apply_later";
  decided_by_user_id: string;
  decided_at: string;
  comment?: string;
};

export type WorkflowAuditRecord = {
  id: string;
  workflow_run_id: string;
  organization_id: string;
  team_id?: string;
  canvas_id: string;
  actor_user_id: string;
  action: string;
  reference_type: "request" | "run" | "result" | "review";
  reference_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type WorkflowRunOutput = {
  workflow_run_id: string;
  workflow_type: WorkflowType;
  requested_action: WorkflowRequestedAction;
  status: WorkflowStatus;
  started_at?: string;
  updated_at: string;
  completed_at?: string;
  initiated_by_user_id: string;
  scope_reference: {
    organization_id: string;
    team_id?: string;
    canvas_id: string;
    scope_type: WorkflowScopeType;
    frame_ids: string[];
    selected_node_ids: string[];
    privacy_scope_hash: string;
  };
  result_reference?: {
    workflow_result_id: string;
    version: number;
    result_kind: WorkflowResultKind;
  };
  result_payload?: Record<string, unknown>;
  warnings: Array<{
    code: string;
    message: string;
  }>;
  audit_reference: {
    workflow_audit_id: string;
    temporal_workflow_id: string;
    temporal_run_id?: string;
    request_correlation_id: string;
  };
  source_reference?: {
    workflow_run_id?: string;
    workflow_result_id?: string;
  };
  usage_summary?: {
    provider?: string;
    model?: string;
    input_tokens?: number;
    output_tokens?: number;
    latency_ms?: number;
    thinking_request_id?: string;
  };
};

export type StartWorkflowResult = {
  request: WorkflowRequestRecord;
  run: WorkflowRunRecord;
  output: WorkflowRunOutput;
};

export type WorkflowApplyRequest = {
  workflow_run_id: string;
  workflow_result_id: string;
  requested_by_user_id: string;
  requested_at: string;
};

export type WorkflowApplyResponse = {
  workflow_run_id: string;
  workflow_result_id: string;
  apply_workflow_run_id: string;
  apply_status: "queued";
  message: string;
};
