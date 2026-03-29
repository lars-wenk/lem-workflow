import { proxyActivities } from "@temporalio/workflow";
import type { WorkflowActivities } from "../../activities/workflow-activity-types.js";
import type { WorkflowResultRecord } from "../../modules/workflows/domain/workflow-types.js";
import type { PreviewWorkflowInput } from "./preview-workflow-types.js";

const activities = proxyActivities<WorkflowActivities>({
  startToCloseTimeout: "5 minutes"
});

type ApplyWorkflowResult = {
  status: "completed";
  current_step: "apply_completed";
  workflow_result_id: string;
};

async function executeApplyWorkflow(input: PreviewWorkflowInput): Promise<ApplyWorkflowResult> {
  await activities.markWorkflowStatus({
    run: input.run,
    status: "running",
    current_step: "apply_started"
  });

  await activities.emitWorkflowEvent({
    type: "workflow.apply.started",
    payload: {
      workflow_run_id: input.run.id,
      workflow_request_id: input.request.id,
      workflow_type: input.request.workflow_type,
      source_workflow_run_id: input.request.source_workflow_run_id,
      source_workflow_result_id: input.request.source_workflow_result_id,
      occurred_at: input.request.requested_at
    }
  });

  try {
    const applyResult = await activities.executeApplyOperation({
      request: input.request
    });

    const resultRecord: WorkflowResultRecord = {
      id: `wfres_${input.run.id}`,
      workflow_run_id: input.run.id,
      result_kind: input.policy.result_kind,
      version: 1,
      review_state: "not_required",
      result_payload: applyResult,
      created_at: new Date().toISOString()
    };

    await activities.persistWorkflowResult({
      result: resultRecord
    });

    await activities.markWorkflowStatus({
      run: input.run,
      status: "completed",
      current_step: "apply_completed",
      completed_at: resultRecord.created_at
    });

    await activities.emitWorkflowEvent({
      type: "workflow.apply.completed",
      payload: {
        workflow_run_id: input.run.id,
        workflow_request_id: input.request.id,
        workflow_type: input.request.workflow_type,
        workflow_result_id: resultRecord.id,
        occurred_at: resultRecord.created_at
      }
    });

    return {
      status: "completed",
      current_step: "apply_completed",
      workflow_result_id: resultRecord.id
    };
  } catch (error) {
    const appError = error instanceof Error ? error : new Error("Unknown apply workflow execution failure.");

    await activities.markWorkflowStatus({
      run: input.run,
      status: "failed",
      current_step: "apply_failed",
      failure_code: "apply_workflow_failed",
      failure_message: appError.message,
      completed_at: input.request.requested_at
    });

    await activities.emitWorkflowEvent({
      type: "workflow.failed",
      payload: {
        workflow_run_id: input.run.id,
        workflow_request_id: input.request.id,
        workflow_type: input.request.workflow_type,
        error_message: appError.message,
        occurred_at: input.request.requested_at
      }
    });

    throw error;
  }
}

export async function ApplyFrameStructureWorkflow(
  input: PreviewWorkflowInput
): Promise<ApplyWorkflowResult> {
  return executeApplyWorkflow(input);
}

export async function ApplyAlignNotesInFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<ApplyWorkflowResult> {
  return executeApplyWorkflow(input);
}

export async function ApplyClusterResultWorkflow(
  input: PreviewWorkflowInput
): Promise<ApplyWorkflowResult> {
  return executeApplyWorkflow(input);
}

export async function CuratedLearningDatasetIndexWorkflow(
  input: PreviewWorkflowInput
): Promise<ApplyWorkflowResult> {
  return executeApplyWorkflow(input);
}

export async function CuratedLearningDatasetDeleteWorkflow(
  input: PreviewWorkflowInput
): Promise<ApplyWorkflowResult> {
  return executeApplyWorkflow(input);
}
