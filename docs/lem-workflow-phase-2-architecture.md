# LEM-WORKFLOW Phase 2 Architecture

## 1. Executive Summary

`lem-workflow` should be the durable execution backbone for long-running, multi-step, retry-safe platform actions in LEM.ONE. It should use Temporal to orchestrate work, preserve explicit privacy scope, maintain audit trails, and support preview-first AI flows. It should not own semantic reasoning. That remains in `lem-thinking`.

For Phase 2, `lem-workflow` should be introduced as a dedicated TypeScript service with Temporal workflows and workers, a PostgreSQL-backed workflow metadata store for API-friendly querying and audit access, and stable domain contracts exposed through `lem-api`. The default model should be async durable execution, with preview-first results for AI-generated changes and later follow-up apply workflows for accepted results.

## 2. Role of `lem-workflow` in the Thinking OS

`lem-workflow` sits between the public API layer and downstream services that perform reasoning or state mutation.

- `lem-api` remains the public entrypoint.
- `lem-api` validates auth, organization/team/canvas permissions, and request scope.
- `lem-api` starts workflow runs through a domain-facing workflow client, not Temporal SDK details exposed to the browser.
- `lem-workflow` owns orchestration, retries, timeout handling, workflow state transitions, step recording, and audit references.
- `lem-thinking` remains a reusable semantic engine that accepts scoped requests and returns structured outputs.
- `lem-web-app` consumes workflow status and results, including reviewable previews.
- `lem-collab` may subscribe to workflow events to show shared status badges or surface accepted changes after apply workflows complete.

Boundary rule: `lem-workflow` decides how work is executed over time. `lem-thinking` decides what the semantic result should be.

## 3. Recommended System Architecture

Recommended Phase 2 shape:

- `lem-api`: public REST surface, auth, authorization, idempotency, workflow start/status/result/review endpoints.
- `lem-workflow`: Temporal client, Temporal workers, workflow registry, activity implementations, workflow metadata persistence, audit/event emission.
- `lem-thinking`: semantic processing over already-scoped data.
- PostgreSQL: workflow request/run/result/review/audit records for domain querying and supportability.
- Temporal: authoritative durable execution runtime and workflow event history.

Recommended `lem-workflow` modules:

- `src/workflows`: Temporal workflow definitions and shared workflow-state helpers.
- `src/activities`: side-effecting activity implementations.
- `src/modules/workflow-runs`: request intake, metadata persistence, status projection, review handling.
- `src/modules/workflow-types`: workflow type definitions, policy, retry/time budget defaults.
- `src/integrations/lem-api`: internal service endpoints or RPC entrypoints for start/query/review commands.
- `src/integrations/lem-thinking`: typed client adapter.
- `src/integrations/lem-collab`: optional event/status publication.
- `src/platform/persistence`: PostgreSQL repositories.
- `src/platform/events`: domain event publisher.

Phase 2 recommendation: keep Temporal and workflow metadata in separate stores.

- Temporal persistence is the source of truth for execution durability.
- PostgreSQL projection tables are the source of truth for UI/API listing, audit summaries, filtering, and support tooling.

## 4. Temporal Architecture

### 4.1 Workflow categories

- Preview workflows: generate summaries, analysis, suggestions, previews, or recommendations only.
- Apply workflows: apply an already approved result back into platform state.
- System workflows: later use for template publishing, asset processing, multi-canvas jobs, and agents.

### 4.2 Phase 2 workflows

- `SummarizeContextFrameWorkflow`
- `AnalyzeContextFrameWorkflow`
- `SuggestFrameStructureWorkflow`
- `AlignNotesInFrameWorkflow`
- `PrepareClusterPreviewWorkflow`

### 4.3 Future workflows to design now, build later

- `ApplyFrameStructureWorkflow`
- `ApplyClusterResultWorkflow`
- `MultiFrameClusterWorkflow`
- `RoadmapGenerationWorkflow`
- `TimelineGenerationWorkflow`
- `AgentAnalysisWorkflow`
- `TemplateGenerationWorkflow`
- `TemplatePublishingWorkflow`

### 4.4 Activities

Shared activities:

- `loadWorkflowRequest`
- `validateWorkflowScope`
- `fetchScopedCanvasSnapshot`
- `fetchScopedFrameMetadata`
- `buildThinkingRequest`
- `callThinkingOperation`
- `validateStructuredThinkingResult`
- `persistWorkflowResult`
- `projectWorkflowStatus`
- `recordWorkflowStep`
- `emitWorkflowEvent`
- `persistUsageSummary`
- `markAwaitingReview`
- `markCompleted`
- `markFailed`
- `markCancelled`

Apply-oriented activities for later:

- `loadApprovedResult`
- `validateResultStillApplicable`
- `applyCanvasMutation`
- `emitCanvasMutationEvent`

### 4.5 Task queues and workers

Use separate Temporal task queues to isolate latency and scaling behavior.

- `workflow-control`: workflow coordination and lightweight orchestration.
- `thinking-requests`: AI/semantic activities that call `lem-thinking`.
- `canvas-projection`: persistence, projection, result storage, event emission.
- `apply-actions`: future queue for mutating accepted results back into platform state.

Worker topology for Phase 2:

- one workflow worker pool for workflow definitions
- one activity worker pool for shared lightweight activities
- one activity worker pool for `lem-thinking` calls with tighter concurrency controls

### 4.6 Retry strategy

Workflow-level principle: retry activities, not whole workflows, unless the workflow code itself is safe to continue from deterministic state.

Default retry policy for network/service activities:

- initial interval: 2 seconds
- backoff coefficient: 2.0
- maximum interval: 60 seconds
- maximum attempts: 5

Retryable failures:

- `lem-thinking` unavailable
- transient downstream HTTP 429/502/503/504
- temporary DB connectivity issues
- event publication transport issues

Non-retryable failures:

- invalid scope
- permission mismatch detected after request intake
- unsupported workflow type
- structured result schema invalid after repeated normalization attempt
- insufficient data for requested operation
- result rejected by explicit business validation

### 4.7 Timeout strategy

Per activity:

- short DB/projection activities: 5 to 15 seconds
- `lem-thinking` activities: start-to-close 60 to 180 seconds based on operation
- event emission activities: 10 seconds

Per workflow:

- summary/analyze/suggest/align preview workflows: 5 minutes
- cluster preview workflows: 10 minutes
- future multi-frame workflows: 15 to 30 minutes

On timeout:

- mark run as `timed_out`
- preserve last successful step records
- preserve partial result if safe and valid
- emit `workflow.timed_out`

### 4.8 What belongs where

Temporal workflow definition:

- sequence of steps
- branching by workflow type and preview/apply mode
- timer/wait handling
- retry orchestration
- cancellation handling
- deterministic state transitions

Temporal activities:

- database reads/writes
- HTTP calls to `lem-thinking` or `lem-api`
- result validation and persistence
- event publication
- audit record writes

Downstream services:

- `lem-thinking`: semantic generation and structured AI output
- `lem-api`: permission and request intake boundary, user-facing query API
- canvas/domain services: apply accepted state mutations later

## 5. Workflow Types for Phase 2

### A. Summarize Context Frame

Purpose:
- generate a scoped, non-destructive frame summary for display

Main steps:

- validate scope and access facts from request
- fetch only frame-scoped nodes, edges, and frame metadata
- call `lem-thinking` with `FRAME_SUMMARY`
- validate result schema
- persist result
- transition to `completed`

Terminal state:
- `completed`

Review state:
- optional direct completion; no review gate required unless product wants approval for persistence to shared artifacts

### B. Analyze Context Frame

Purpose:
- generate structured analysis for one frame

Main steps:

- validate scope
- fetch scoped snapshot
- call `lem-thinking` with `FRAME_ANALYSIS`
- validate analysis schema and confidence fields
- persist result and usage summary

Terminal state:
- `completed`

Review state:
- result is reviewable in UI but not blocked on explicit approval

### C. Suggest Frame Structure

Purpose:
- propose note grouping, ordering, or frame structure changes without applying them

Main steps:

- validate scope
- fetch scoped notes and relevant edges
- call `lem-thinking` with `STRUCTURE_SUGGESTION`
- normalize into reviewable suggestion payload
- persist preview result
- transition to `awaiting_result_review`

Terminal state:
- `awaiting_result_review` until user acts

### D. Align Notes In Frame

Purpose:
- generate layout recommendation or alignment plan for notes in one frame

Main steps:

- validate note/frame scope
- optionally call semantic preparation for grouping hints
- run layout recommendation activity
- persist alignment preview
- transition to `awaiting_result_review`

Important boundary:
- Phase 2 should return a layout proposal, not auto-mutate note positions

### E. Prepare Cluster Preview

Purpose:
- produce cluster candidates or cluster metadata preview for selected notes or a frame

Main steps:

- validate explicit selection scope
- fetch scoped notes and edges only
- call `lem-thinking` for cluster preparation
- validate cluster proposal schema
- persist preview result
- transition to `awaiting_result_review`

Critical rule:
- no cluster application in the preview workflow

## 6. Input / Output Contracts

### 6.1 Workflow input contract

```ts
type WorkflowScopeType = "FRAME_SCOPE" | "SELECTION_SCOPE" | "MULTI_FRAME_SCOPE";

type WorkflowType =
  | "FRAME_SUMMARY_WORKFLOW"
  | "FRAME_ANALYSIS_WORKFLOW"
  | "FRAME_STRUCTURE_SUGGESTION_WORKFLOW"
  | "ALIGN_NOTES_IN_FRAME_WORKFLOW"
  | "PREPARE_CLUSTER_PREVIEW_WORKFLOW";

type WorkflowExecutionMode = "SYNC_SHORT_ACTION" | "ASYNC_DURABLE" | "FUTURE_STREAMING";

type WorkflowRequestInput = {
  workflow_request_id: string;
  workflow_type: WorkflowType;
  organization_id: string;
  team_id?: string;
  canvas_id: string;
  scope_type: WorkflowScopeType;
  frame_ids: string[];
  selected_node_ids: string[];
  initiated_by_user_id: string;
  requested_action: "preview" | "apply";
  parameters: {
    summary_style?: "concise" | "detailed" | "bullet";
    analysis_goal?: string;
    alignment_strategy?: "semantic_groups" | "grid" | "timeline" | "manual_assist";
    cluster_goal?: "theme_detection" | "dedupe" | "synthesis";
    include_edges?: boolean;
    review_mode?: "required" | "optional";
  };
  privacy_scope: {
    scope_hash: string;
    scope_reason: "single_frame" | "selected_nodes" | "multi_frame";
    include_node_ids: string[];
    include_edge_ids?: string[];
    include_frame_ids: string[];
  };
  requested_at: string;
  request_correlation_id: string;
  execution_mode: WorkflowExecutionMode;
  idempotency_key: string;
};
```

Contract rules:

- `workflow_request_id` is generated by `lem-api`.
- `idempotency_key` is required for user-triggered starts.
- `privacy_scope` is explicit and frozen at request time.
- `requested_action` should be `preview` for all Phase 2 AI change-oriented workflows.

### 6.2 Workflow output contract

```ts
type WorkflowStatus =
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

type WorkflowRunOutput = {
  workflow_run_id: string;
  workflow_type: WorkflowType;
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
    result_kind: "summary" | "analysis" | "suggestion_preview" | "layout_preview" | "cluster_preview";
    expires_at?: string;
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
  usage_summary?: {
    provider?: string;
    model?: string;
    input_tokens?: number;
    output_tokens?: number;
    latency_ms?: number;
    thinking_request_id?: string;
  };
};
```

UI rule:
- `result_payload` should be optimized for UI rendering and should avoid leaking Temporal internals.

## 7. Workflow State Model

Canonical lifecycle:

- `requested`: accepted by `lem-api`, request stored, workflow not yet queued
- `queued`: Temporal start accepted, awaiting worker execution
- `running`: at least one execution step active
- `retrying`: an activity failed with a retryable error and is scheduled for another attempt
- `awaiting_result_review`: preview result persisted and waiting for user decision
- `partial_success`: some sub-results are valid but final workflow goal was not fully satisfied
- `completed`: workflow reached intended end state
- `failed`: terminal non-retryable error or retries exhausted
- `cancelled`: user/system cancellation acknowledged
- `timed_out`: workflow or critical activity exceeded time budget

Use `partial_success` when:

- summary generated but one optional enrichment step failed
- cluster preview produced partial clusters with validation warnings
- usage metadata or secondary event emission failed after result persistence

Use `retrying` when:

- next attempt is scheduled and user should still see progress rather than failure

State transition rule:
- only preview workflows can transition to `awaiting_result_review`
- apply workflows should transition from `running` to `completed`, `failed`, `cancelled`, or `partial_success`

## 8. Preview vs Apply Pattern

Phase 2 should be preview-first by default.

Preview workflows:

- produce proposals only
- persist reviewable result payloads
- never mutate canvas state directly
- can enter `awaiting_result_review`

Apply workflows:

- require approved result reference
- revalidate scope and result applicability
- perform explicit domain mutation
- write audit links back to original preview run

Recommended review decision contract:

```ts
type WorkflowReviewDecisionInput = {
  workflow_run_id: string;
  workflow_result_id: string;
  decision: "accept" | "reject" | "apply_later";
  decided_by_user_id: string;
  decided_at: string;
  comment?: string;
};
```

Recommended pattern:

- `SuggestFrameStructureWorkflow` produces preview
- user accepts
- later `ApplyFrameStructureWorkflow` is started with approved result reference

This keeps AI generation and domain mutation separate, which is important for safety, auditability, and predictable retries.

## 9. Event Model

Recommended domain events:

- `workflow.requested`
- `workflow.queued`
- `workflow.started`
- `workflow.retrying`
- `workflow.awaiting_review`
- `workflow.completed`
- `workflow.partial_success`
- `workflow.failed`
- `workflow.cancelled`
- `workflow.timed_out`
- `workflow.result.accepted`
- `workflow.result.rejected`
- `workflow.apply.requested`
- `workflow.apply.completed`

Suggested event payload shape:

```ts
type WorkflowEventPayload = {
  workflow_run_id: string;
  workflow_request_id: string;
  workflow_type: string;
  organization_id: string;
  team_id?: string;
  canvas_id: string;
  status: string;
  initiated_by_user_id: string;
  scope_type: string;
  frame_ids: string[];
  selected_node_ids: string[];
  occurred_at: string;
  request_correlation_id: string;
  audit_reference: string;
};
```

Consumption model:

- `lem-api`: update read models, power status endpoints, attach activity entries to user-visible action logs
- `lem-web-app`: poll or subscribe through `lem-api`/collab for live progress and review states
- `lem-collab`: surface shared status indicators in canvas presence or activity sidebars
- analytics/audit systems: measure latency, failure rates, adoption, and approval/rejection patterns

## 10. Data Model

Core entities:

- `WorkflowRequest`
- `WorkflowRun`
- `WorkflowStepRecord`
- `WorkflowResult`
- `WorkflowReviewDecision`
- `WorkflowAuditRecord`
- `WorkflowTypeDefinition`

Recommended fields:

### `WorkflowRequest`

- id
- workflow_type
- organization_id
- team_id nullable
- canvas_id
- scope_type
- frame_ids_json
- selected_node_ids_json
- initiated_by_user_id
- requested_action
- parameters_json
- privacy_scope_json
- request_correlation_id
- idempotency_key
- requested_at

### `WorkflowRun`

- id
- workflow_request_id
- temporal_workflow_id
- temporal_run_id nullable
- workflow_type
- status
- started_at nullable
- updated_at
- completed_at nullable
- failure_code nullable
- failure_message nullable
- retry_count
- current_step nullable

### `WorkflowStepRecord`

- id
- workflow_run_id
- step_name
- step_kind
- attempt_number
- status
- started_at
- completed_at nullable
- duration_ms nullable
- input_reference nullable
- output_reference nullable
- warning_json nullable
- error_json nullable

### `WorkflowResult`

- id
- workflow_run_id
- result_kind
- version
- review_state
- result_payload_json
- summary_json
- expires_at nullable
- created_at

### `WorkflowReviewDecision`

- id
- workflow_result_id
- workflow_run_id
- decision
- decided_by_user_id
- comment nullable
- decided_at

### `WorkflowAuditRecord`

- id
- workflow_run_id
- organization_id
- team_id nullable
- canvas_id
- actor_user_id
- action
- reference_type
- reference_id
- metadata_json
- created_at

### `WorkflowTypeDefinition`

- workflow_type
- version
- execution_mode_default
- review_required
- result_kind
- retry_policy_json
- timeout_policy_json
- enabled

Ownership and retention:

- every record is organization-scoped
- team scoping is optional but explicit when present
- all records link back to canvas and actor
- retain audit summaries longer than raw result payloads if privacy requirements demand payload expiry
- result payload TTL can be shorter than audit metadata TTL

## 11. Integration with `lem-api`

`lem-api` should expose stable domain endpoints and hide Temporal internals.

Recommended endpoints:

- `POST /api/v1/workflows`
- `GET /api/v1/workflows/:workflowRunId`
- `GET /api/v1/workflows/:workflowRunId/result`
- `POST /api/v1/workflows/:workflowRunId/cancel`
- `POST /api/v1/workflows/:workflowRunId/review-decisions`
- `POST /api/v1/workflows/:workflowRunId/apply`
- `GET /api/v1/canvases/:canvasId/workflows`

Behavior:

- validate auth and scope before start
- generate `workflow_request_id`, `request_correlation_id`, `idempotency_key`
- persist `WorkflowRequest`
- call `lem-workflow` internal start method
- return `202 Accepted` with `workflow_run_id` for async durable actions
- expose projected status/result documents from PostgreSQL

Important rule:
- frontend never sees Temporal workflow IDs as the public primary identifier

## 12. Integration with `lem-thinking`

`lem-thinking` should remain reusable and Temporal-agnostic.

Recommended contract approach:

- `lem-workflow` builds a scoped `ThinkingRequestContract`
- `lem-thinking` accepts the request and returns a structured result
- `lem-thinking` does not know whether the caller is synchronous API code, Temporal, or future agent runtime

Keep coupling low by:

- reusing existing request/result schema patterns
- avoiding workflow-state concepts in thinking contracts
- treating `lem-thinking` as a pure semantic service with clear input scope and output schema

Recommended internal mapping:

- `FRAME_SUMMARY_WORKFLOW` -> `FRAME_SUMMARY`
- `FRAME_ANALYSIS_WORKFLOW` -> `FRAME_ANALYSIS`
- `FRAME_STRUCTURE_SUGGESTION_WORKFLOW` -> `STRUCTURE_SUGGESTION`
- `PREPARE_CLUSTER_PREVIEW_WORKFLOW` -> new structured strategy in `lem-thinking`

## 13. Privacy and Scope Enforcement

This boundary must be strict.

Rules:

- `lem-api` validates that the user may act on the requested frame IDs or selected node IDs
- `lem-api` freezes explicit scope into `privacy_scope`
- `lem-workflow` validates that fetched data matches the frozen scope before calling downstream services
- `lem-thinking` receives only scoped nodes, edges, and frame metadata
- no workflow may silently widen frame scope, selection scope, or organization boundary

Implementation guidance:

- store `privacy_scope.scope_hash` on request and run
- re-check fetched node/frame IDs against the scope hash before semantic processing
- reject any downstream result that references out-of-scope node IDs
- include only scoped references in result payloads and audits

GDPR/data minimization:

- store minimal prompt context needed for reproducibility
- prefer references and summaries in audit records, not full raw prompts, unless governance requires it
- support result payload expiry while preserving audit metadata

## 14. Failure Handling Strategy

Categories:

- retryable infrastructure failure
- non-retryable validation failure
- scope violation
- insufficient input data
- downstream semantic failure
- structured output validation failure
- cancellation
- duplicate request

Concrete handling:

- downstream unavailable: mark `retrying`, then `failed` after retry exhaustion
- invalid scope: fail immediately as non-retryable
- insufficient data: fail immediately with user-facing `insufficient_data`
- structured output invalid: one normalization retry, then fail non-retryably
- user cancellation: request Temporal cancellation, project `cancelled`, preserve completed steps
- duplicate requests: use idempotency key to return existing active/recent run when equivalent request matches

User-facing error categories:

- `scope_invalid`
- `permission_denied`
- `insufficient_data`
- `service_unavailable`
- `result_validation_failed`
- `workflow_timed_out`
- `workflow_cancelled`
- `duplicate_request`

Preserve partial results when:

- persisted result is valid and useful
- failure happened in enrichment or post-processing only

Do not preserve partial results when:

- scope validation failed
- result schema is invalid
- privacy boundary may have been crossed

## 15. Observability and Audit Design

Required observability dimensions:

- workflow run history
- step-level attempt records
- request correlation ID
- organization/team/canvas/user references
- result references and review decisions
- downstream provider/model/usage summary
- latency and retry counts

Recommended telemetry:

- structured logs keyed by `workflow_run_id`, `workflow_request_id`, `request_correlation_id`
- metrics for starts, completions, failures, retries, timeouts, cancellation, review acceptance rate
- tracing across `lem-api` -> `lem-workflow` -> `lem-thinking`

Audit design:

- Temporal history remains execution-level truth
- PostgreSQL `WorkflowAuditRecord` remains support/compliance-friendly read model
- every review decision and future apply action must link to the originating preview result

## 16. Recommended Phase 2 Implementation Plan

1. Establish contracts and boundaries.

- add workflow DTOs to shared contracts package
- add workflow events to contracts-events
- define workflow type registry and policy defaults

2. Stand up `lem-workflow` service.

- Fastify internal admin/service surface if needed
- Temporal client/worker bootstrap
- PostgreSQL repositories and migrations

3. Build shared workflow framework.

- request intake
- status projection
- step recording
- audit/event emission
- idempotency lookup

4. Implement Phase 2 preview workflows.

- frame summary
- frame analysis
- frame structure suggestion
- align notes preview
- cluster preview

5. Integrate `lem-api`.

- start/status/result/review endpoints
- canvas-scoped workflow listing
- polling-friendly response contracts

6. Add web app support.

- trigger actions
- show `queued`/`running`/`retrying`
- render preview results
- accept/reject/apply-later controls

7. Add observability and support tooling.

- workflow list/filter UI later
- metrics and alerting

## 17. What Should Be Designed Now but Built Later

Design now:

- apply workflow contract shape
- review-decision linkage
- streaming/progressive result event model
- multi-frame and agent workflow registry
- org-specific provider policy hooks

Build later:

- `ApplyFrameStructureWorkflow`
- `ApplyClusterResultWorkflow`
- streaming token/result updates
- agent-to-agent workflow orchestration
- cross-canvas roadmap/timeline generation
- automatic result expiration and archival policies beyond simple TTL

## 18. Risks / Tradeoffs

- Temporal plus PostgreSQL projection adds complexity, but it is the right split for durable execution plus product-facing queryability.
- If `lem-workflow` starts owning semantic transforms, it will blur the `lem-thinking` boundary and become harder to evolve.
- Preview-first slows end-to-end automation slightly, but it is the right default for AI-generated structural changes.
- Strict scope freezing adds implementation work, but it is necessary for privacy, compliance, and user trust.
- Too many workflow types too early will create operational overhead. Phase 2 should stay narrow and reuse shared activities aggressively.

## 19. Concrete Next Prompts to Create After This

- Create the TypeScript DTOs and shared contracts for `lem-workflow`, aligned with `lem-api` and `lem-thinking`.
- Design the PostgreSQL schema and migrations for `WorkflowRequest`, `WorkflowRun`, `WorkflowResult`, `WorkflowStepRecord`, and `WorkflowAuditRecord`.
- Scaffold the `lem-workflow` TypeScript service with Temporal worker bootstrap, shared activity interfaces, and a workflow type registry.
- Design the `lem-api` REST endpoints and OpenAPI contracts for starting workflows, querying status, retrieving results, and submitting review decisions.
- Define the `PrepareClusterPreviewWorkflow` request/result schema for `lem-thinking`, including validation rules and out-of-scope reference rejection.
- Design the review UX state model in `lem-web-app` for preview workflows, including accept, reject, and apply-later flows.
