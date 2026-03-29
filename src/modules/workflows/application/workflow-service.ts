import { AppError } from "../../../platform/errors/app-error.js";
import type {
  StartWorkflowResult,
  WorkflowApplyRequest,
  WorkflowApplyResponse,
  WorkflowRequestInput,
  WorkflowRequestRecord,
  WorkflowReviewDecisionRecord,
  WorkflowRunRecord,
  WorkflowRunOutput
} from "../domain/workflow-types.js";
import { getWorkflowPolicy } from "./workflow-type-registry.js";
import type { WorkflowRequestRepository } from "../infrastructure/workflow-request-repository.js";
import type { WorkflowRunRepository } from "../infrastructure/workflow-run-repository.js";
import type { WorkflowResultRepository } from "../infrastructure/workflow-result-repository.js";
import type { WorkflowAuditRepository } from "../infrastructure/workflow-audit-repository.js";
import type { WorkflowEventPublisher } from "../infrastructure/workflow-event-publisher.js";
import type { WorkflowRuntime } from "../infrastructure/workflow-runtime.js";
import type { WorkflowReviewDecisionRepository } from "../infrastructure/workflow-review-decision-repository.js";
import type { LemApiApplyClient } from "../../../integrations/lem-api/apply-client.js";

type WorkflowServiceInput = {
  workflowRequestRepository: WorkflowRequestRepository;
  workflowRunRepository: WorkflowRunRepository;
  workflowResultRepository: WorkflowResultRepository;
  workflowReviewDecisionRepository: WorkflowReviewDecisionRepository;
  workflowAuditRepository: WorkflowAuditRepository;
  workflowEventPublisher: WorkflowEventPublisher;
  workflowRuntime: WorkflowRuntime;
  lemApiApplyClient: LemApiApplyClient;
};

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export class WorkflowService {
  constructor(private readonly dependencies: WorkflowServiceInput) {}

  async startWorkflow(input: WorkflowRequestInput): Promise<StartWorkflowResult> {
    this.validateInput(input);

    const existingRequest = await this.dependencies.workflowRequestRepository.findByIdempotencyKey(
      input.idempotency_key
    );

    if (existingRequest !== null) {
      const existingRun = await this.dependencies.workflowRunRepository.findByRequestId(existingRequest.id);

      if (existingRun === null) {
        throw new AppError({
          statusCode: 409,
          code: "duplicate_request_without_run",
          message: "A duplicate workflow request exists without an associated run."
        });
      }

      return {
        request: existingRequest,
        run: existingRun,
        output: await this.buildOutput(existingRequest, existingRun)
      };
    }

    const request: WorkflowRequestRecord = {
      id: input.workflow_request_id,
      ...input
    };

    await this.dependencies.workflowRequestRepository.save(request);

    const startTime = new Date().toISOString();
    const temporalWorkflowId = `lem-workflow-${input.workflow_type.toLowerCase()}-${crypto.randomUUID()}`;
    const run = await this.dependencies.workflowRunRepository.save({
      id: createId("wfrun"),
      workflow_request_id: request.id,
      workflow_type: request.workflow_type,
      temporal_workflow_id: temporalWorkflowId,
      status: "requested",
      updated_at: startTime,
      retry_count: 0
    });

    const requestAudit = await this.dependencies.workflowAuditRepository.save({
      id: createId("wfaudit"),
      workflow_run_id: run.id,
      organization_id: request.organization_id,
      team_id: request.team_id,
      canvas_id: request.canvas_id,
      actor_user_id: request.initiated_by_user_id,
      action: "workflow.requested",
      reference_type: "request",
      reference_id: request.id,
      metadata: {
        workflow_type: request.workflow_type,
        scope_type: request.scope_type
      },
      created_at: startTime
    });

    await this.dependencies.workflowEventPublisher.publish({
      type: "workflow.requested",
      payload: {
        workflow_run_id: run.id,
        workflow_request_id: request.id,
        workflow_type: request.workflow_type,
        organization_id: request.organization_id,
        team_id: request.team_id,
        canvas_id: request.canvas_id,
        status: run.status,
        initiated_by_user_id: request.initiated_by_user_id,
        scope_type: request.scope_type,
        frame_ids: request.frame_ids,
        selected_node_ids: request.selected_node_ids,
        occurred_at: startTime,
        request_correlation_id: request.request_correlation_id
      }
    });

    const runtimeRun = await this.dependencies.workflowRuntime.start({
      request,
      run,
      policy: getWorkflowPolicy(request.workflow_type)
    });

    const updatedRun = await this.dependencies.workflowRunRepository.save({
      ...run,
      status: runtimeRun.status,
      temporal_run_id: runtimeRun.temporal_run_id,
      started_at: runtimeRun.started_at,
      updated_at: runtimeRun.updated_at,
      current_step: runtimeRun.current_step
    });

    return {
      request,
      run: updatedRun,
      output: await this.buildOutput(request, updatedRun, requestAudit.id)
    };
  }

  async getWorkflowRun(workflowRunId: string): Promise<WorkflowRunOutput> {
    const { request, run } = await this.getRunWithRequest(workflowRunId);
    return this.buildOutput(request, run);
  }

  async getWorkflowResult(workflowRunId: string) {
    await this.getRunWithRequest(workflowRunId);
    const result = await this.dependencies.workflowResultRepository.findLatestByRunId(workflowRunId);

    if (result === null) {
      throw new AppError({
        statusCode: 404,
        code: "workflow_result_not_found",
        message: "Workflow result was not found."
      });
    }

    return result;
  }

  async submitReviewDecision(input: {
    workflow_run_id: string;
    workflow_result_id: string;
    decision: "accept" | "reject" | "apply_later";
    decided_by_user_id: string;
    decided_at: string;
    comment?: string;
  }): Promise<WorkflowRunOutput> {
    const { request, run } = await this.getRunWithRequest(input.workflow_run_id);
    const result = await this.dependencies.workflowResultRepository.findById(input.workflow_result_id);

    if (result === null || result.workflow_run_id !== run.id) {
      throw new AppError({
        statusCode: 404,
        code: "workflow_result_not_found",
        message: "Workflow result was not found for the requested run."
      });
    }

    const nextReviewState = input.decision === "accept"
      ? "accepted"
      : input.decision === "reject"
        ? "rejected"
        : "pending";

    await this.dependencies.workflowResultRepository.save({
      ...result,
      review_state: nextReviewState
    });

    const reviewDecision: WorkflowReviewDecisionRecord = {
      id: createId("wfreview"),
      workflow_run_id: run.id,
      workflow_result_id: result.id,
      decision: input.decision,
      decided_by_user_id: input.decided_by_user_id,
      decided_at: input.decided_at,
      comment: input.comment
    };

    await this.dependencies.workflowReviewDecisionRepository.save(reviewDecision);

    await this.dependencies.workflowAuditRepository.save({
      id: createId("wfaudit"),
      workflow_run_id: run.id,
      organization_id: request.organization_id,
      team_id: request.team_id,
      canvas_id: request.canvas_id,
      actor_user_id: input.decided_by_user_id,
      action: input.decision === "accept"
        ? "workflow.result.accepted"
        : input.decision === "reject"
          ? "workflow.result.rejected"
          : "workflow.result.apply_later",
      reference_type: "review",
      reference_id: reviewDecision.id,
      metadata: {
        workflow_result_id: result.id,
        decision: input.decision,
        comment: input.comment
      },
      created_at: input.decided_at
    });

    await this.dependencies.workflowEventPublisher.publish({
      type: input.decision === "accept"
        ? "workflow.result.accepted"
        : input.decision === "reject"
          ? "workflow.result.rejected"
          : "workflow.result.apply_later",
      payload: {
        workflow_run_id: run.id,
        workflow_result_id: result.id,
        decision: input.decision,
        decided_by_user_id: input.decided_by_user_id,
        decided_at: input.decided_at
      }
    });

    return this.buildOutput(request, run);
  }

  async requestApply(input: WorkflowApplyRequest): Promise<WorkflowApplyResponse> {
    const { request, run } = await this.getRunWithRequest(input.workflow_run_id);
    const result = await this.dependencies.workflowResultRepository.findById(input.workflow_result_id);

    if (result === null || result.workflow_run_id !== run.id) {
      throw new AppError({
        statusCode: 404,
        code: "workflow_result_not_found",
        message: "Workflow result was not found for the requested run."
      });
    }

    if (result.review_state !== "accepted") {
      throw new AppError({
        statusCode: 409,
        code: "workflow_result_not_accepted",
        message: "Workflow result must be accepted before apply can be requested."
      });
    }

    await this.dependencies.workflowAuditRepository.save({
      id: createId("wfaudit"),
      workflow_run_id: run.id,
      organization_id: request.organization_id,
      team_id: request.team_id,
      canvas_id: request.canvas_id,
      actor_user_id: input.requested_by_user_id,
      action: "workflow.apply.requested",
      reference_type: "result",
      reference_id: result.id,
      metadata: {
        requested_at: input.requested_at
      },
      created_at: input.requested_at
    });

    await this.dependencies.workflowEventPublisher.publish({
      type: "workflow.apply.requested",
      payload: {
        workflow_run_id: run.id,
        workflow_result_id: result.id,
        requested_by_user_id: input.requested_by_user_id,
        requested_at: input.requested_at
      }
    });

    const applyWorkflowRequestId = createId("wfreq");
    const applyRun = await this.startWorkflow({
      workflow_request_id: applyWorkflowRequestId,
      workflow_type: mapPreviewToApplyWorkflow(run.workflow_type),
      organization_id: request.organization_id,
      team_id: request.team_id,
      canvas_id: request.canvas_id,
      scope_type: request.scope_type,
      frame_ids: request.frame_ids,
      selected_node_ids: request.selected_node_ids,
      initiated_by_user_id: input.requested_by_user_id,
      requested_action: "apply",
      parameters: {
        ...request.parameters,
        review_mode: "optional"
      },
      privacy_scope: request.privacy_scope,
      requested_at: input.requested_at,
      request_correlation_id: `${request.request_correlation_id}:apply:${result.id}`,
      execution_mode: "ASYNC_DURABLE",
      idempotency_key: `${request.idempotency_key}:apply:${result.id}`,
      scope_snapshot: request.scope_snapshot,
      source_workflow_run_id: run.id,
      source_workflow_result_id: result.id
    });

    return {
      workflow_run_id: run.id,
      workflow_result_id: result.id,
      apply_workflow_run_id: applyRun.run.id,
      apply_status: "queued",
      message: `Apply workflow ${applyRun.run.id} was started.`
    };
  }

  private validateInput(input: WorkflowRequestInput): void {
    if (input.frame_ids.length === 0 && input.selected_node_ids.length === 0) {
      throw new AppError({
        statusCode: 400,
        code: "scope_invalid",
        message: "At least one frame id or selected node id is required."
      });
    }

    if (input.privacy_scope.include_frame_ids.length === 0 && input.privacy_scope.include_node_ids.length === 0) {
      throw new AppError({
        statusCode: 400,
        code: "privacy_scope_invalid",
        message: "Privacy scope must include at least one scoped frame or node."
      });
    }

    const directApplyWorkflow =
      input.workflow_type === "CURATED_LEARNING_DATASET_INDEX_WORKFLOW" ||
      input.workflow_type === "CURATED_LEARNING_DATASET_DELETE_WORKFLOW";

    if (input.requested_action === "apply" && !input.workflow_type.startsWith("APPLY_") && !directApplyWorkflow) {
      throw new AppError({
        statusCode: 400,
        code: "apply_not_supported",
        message: "Apply workflows are designed but not yet enabled in Phase 2."
      });
    }

    if (input.workflow_type.startsWith("APPLY_") && input.source_workflow_result_id === undefined) {
      throw new AppError({
        statusCode: 400,
        code: "source_result_missing",
        message: "Apply workflows require a source workflow result reference."
      });
    }
  }

  private async buildOutput(
    request: WorkflowRequestRecord,
    run: WorkflowRunRecord,
    auditId?: string
  ): Promise<WorkflowRunOutput> {
    const result = await this.dependencies.workflowResultRepository.findLatestByRunId(run.id);
    const latestAudit = auditId ?? await this.dependencies.workflowAuditRepository.findLatestIdByRunId(run.id);

    return {
      workflow_run_id: run.id,
      workflow_type: run.workflow_type,
      requested_action: request.requested_action,
      status: run.status,
      started_at: run.started_at,
      updated_at: run.updated_at,
      completed_at: run.completed_at,
      initiated_by_user_id: request.initiated_by_user_id,
      scope_reference: {
        organization_id: request.organization_id,
        team_id: request.team_id,
        canvas_id: request.canvas_id,
        scope_type: request.scope_type,
        frame_ids: request.frame_ids,
        selected_node_ids: request.selected_node_ids,
        privacy_scope_hash: request.privacy_scope.scope_hash
      },
      result_reference: result === null
        ? undefined
        : {
            workflow_result_id: result.id,
            version: result.version,
            result_kind: result.result_kind
          },
      result_payload: result?.result_payload,
      warnings: [],
      audit_reference: {
        workflow_audit_id: latestAudit ?? "",
        temporal_workflow_id: run.temporal_workflow_id,
        temporal_run_id: run.temporal_run_id,
        request_correlation_id: request.request_correlation_id
      },
      source_reference: request.source_workflow_run_id || request.source_workflow_result_id
        ? {
            workflow_run_id: request.source_workflow_run_id,
            workflow_result_id: request.source_workflow_result_id
          }
        : undefined
    };
  }

  private async getRunWithRequest(workflowRunId: string): Promise<{
    request: WorkflowRequestRecord;
    run: WorkflowRunRecord;
  }> {
    const run = await this.dependencies.workflowRunRepository.findById(workflowRunId);

    if (run === null) {
      throw new AppError({
        statusCode: 404,
        code: "workflow_run_not_found",
        message: "Workflow run was not found."
      });
    }

    const request = await this.dependencies.workflowRequestRepository.findById(run.workflow_request_id);

    if (request === null) {
      throw new AppError({
        statusCode: 500,
        code: "workflow_request_missing",
        message: "Workflow request record is missing for the run."
      });
    }

    return { request, run };
  }
}

function mapPreviewToApplyWorkflow(previewWorkflowType: WorkflowRunRecord["workflow_type"]): WorkflowRunRecord["workflow_type"] {
  switch (previewWorkflowType) {
    case "ALIGN_NOTES_IN_FRAME_WORKFLOW":
      return "APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW";
    case "FRAME_STRUCTURE_SUGGESTION_WORKFLOW":
      return "APPLY_FRAME_STRUCTURE_WORKFLOW";
    case "PREPARE_CLUSTER_PREVIEW_WORKFLOW":
      return "APPLY_CLUSTER_RESULT_WORKFLOW";
    default:
      throw new AppError({
        statusCode: 409,
        code: "apply_not_supported_for_workflow",
        message: `Workflow type ${previewWorkflowType} does not support apply.`
      });
  }
}
