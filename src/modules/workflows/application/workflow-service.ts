import { AppError } from "../../../platform/errors/app-error.js";
import type {
  StartWorkflowResult,
  WorkflowRequestInput,
  WorkflowRequestRecord,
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

type WorkflowServiceInput = {
  workflowRequestRepository: WorkflowRequestRepository;
  workflowRunRepository: WorkflowRunRepository;
  workflowResultRepository: WorkflowResultRepository;
  workflowAuditRepository: WorkflowAuditRepository;
  workflowEventPublisher: WorkflowEventPublisher;
  workflowRuntime: WorkflowRuntime;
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

    return this.buildOutput(request, run);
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

    if (input.requested_action === "apply") {
      throw new AppError({
        statusCode: 400,
        code: "apply_not_supported",
        message: "Apply workflows are designed but not yet enabled in Phase 2."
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
      }
    };
  }
}
