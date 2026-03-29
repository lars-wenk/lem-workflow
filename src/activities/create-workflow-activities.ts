import type { ApplicationServices } from "../platform/persistence/application-services.js";
import { AppError } from "../platform/errors/app-error.js";
import type { ThinkingRequestContract } from "../integrations/lem-thinking/thinking-contracts.js";
import type { WorkflowActivities } from "./workflow-activity-types.js";
import type { WorkflowRequestRecord } from "../modules/workflows/domain/workflow-types.js";

export function createWorkflowActivities(
  services: Omit<ApplicationServices, "workflowService">
): WorkflowActivities {
  return {
    async loadWorkflowRequest(requestId) {
      return services.workflowRequestRepository.findById(requestId);
    },
    async markWorkflowStatus(input) {
      const nextRun = {
        ...input.run,
        status: input.status,
        current_step: input.current_step,
        failure_code: input.failure_code,
        failure_message: input.failure_message,
        completed_at: input.completed_at,
        updated_at: new Date().toISOString()
      };

      return services.workflowRunRepository.save(nextRun);
    },
    async persistWorkflowResult(input) {
      return services.workflowResultRepository.save(input.result);
    },
    async emitWorkflowEvent(input) {
      await services.workflowEventPublisher.publish(input);
    },
    async executeThinkingOperation(input) {
      const request = buildThinkingRequest(input.request);

      switch (input.request.workflow_type) {
        case "FRAME_SUMMARY_WORKFLOW":
          return services.thinkingClient.summarizeFrame(request);
        case "FRAME_ANALYSIS_WORKFLOW":
          return services.thinkingClient.analyzeFrame(request);
        case "FRAME_STRUCTURE_SUGGESTION_WORKFLOW":
          return services.thinkingClient.prepareStructure(request);
        case "ALIGN_NOTES_IN_FRAME_WORKFLOW":
          return services.thinkingClient.getFrameInsights({
            ...request,
            thinking_goal: input.request.parameters.analysis_goal ?? "Recommend a reviewable note alignment plan for this frame."
          });
        case "PREPARE_CLUSTER_PREVIEW_WORKFLOW":
          return services.thinkingClient.getFrameInsights({
            ...request,
            thinking_goal: input.request.parameters.cluster_goal ?? "Prepare a reviewable clustering preview for the scoped notes."
          });
        default:
          throw new AppError({
            statusCode: 400,
            code: "unsupported_thinking_workflow",
            message: `Workflow type ${input.request.workflow_type} does not support thinking execution.`
          });
      }
    },
    async executeApplyOperation(input) {
      switch (input.request.workflow_type) {
        case "CURATED_LEARNING_DATASET_INDEX_WORKFLOW":
          return services.thinkingClient.indexCuratedLearningDataset({
            learning_dataset_id: String(input.request.parameters.learning_dataset_id ?? ""),
            learning_dataset_version_id: String(input.request.parameters.learning_dataset_version_id ?? "") || null,
            learning_dataset_scope: typeof input.request.parameters.learning_dataset_scope === "string" ? input.request.parameters.learning_dataset_scope : null,
            learning_dataset_type: typeof input.request.parameters.learning_dataset_type === "string" ? input.request.parameters.learning_dataset_type : null,
            learning_dataset_category: typeof input.request.parameters.learning_dataset_category === "string" ? input.request.parameters.learning_dataset_category : null,
            learning_dataset_title: typeof input.request.parameters.learning_dataset_title === "string" ? input.request.parameters.learning_dataset_title : null,
            learning_dataset_description:
              typeof input.request.parameters.learning_dataset_description === "string" || input.request.parameters.learning_dataset_description === null
                ? input.request.parameters.learning_dataset_description
                : null,
            learning_dataset_keywords: Array.isArray(input.request.parameters.learning_dataset_keywords)
              ? input.request.parameters.learning_dataset_keywords.filter((entry): entry is string => typeof entry === "string")
              : [],
            learning_dataset_payload:
              input.request.parameters.learning_dataset_payload && typeof input.request.parameters.learning_dataset_payload === "object"
                ? input.request.parameters.learning_dataset_payload as Record<string, unknown>
                : null,
            organization_id: input.request.organization_id,
            canvas_id: input.request.canvas_id,
            selected_node_ids: input.request.selected_node_ids
          });
        case "CURATED_LEARNING_DATASET_DELETE_WORKFLOW":
          return services.thinkingClient.deleteCuratedLearningDataset({
            learning_dataset_id: String(input.request.parameters.learning_dataset_id ?? ""),
            learning_dataset_version_id: String(input.request.parameters.learning_dataset_version_id ?? "") || null,
            organization_id: input.request.organization_id,
            canvas_id: input.request.canvas_id,
            selected_node_ids: input.request.selected_node_ids
          });
        default:
          break;
      }

      if (input.request.source_workflow_result_id === undefined) {
        throw new AppError({
          statusCode: 400,
          code: "source_result_missing",
          message: "Apply workflows require a source workflow result reference."
        });
      }

      const sourceResult = await services.workflowResultRepository.findById(input.request.source_workflow_result_id);

      if (sourceResult === null) {
        throw new AppError({
          statusCode: 404,
          code: "source_result_not_found",
          message: "Source workflow result could not be found."
        });
      }

      switch (input.request.workflow_type) {
        case "APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW": {
          const preview = readAlignmentPayload(sourceResult.result_payload);
          return services.lemApiApplyClient.applyAlignmentResult({
            canvas_id: input.request.canvas_id,
            initiated_by_user_id: input.request.initiated_by_user_id,
            workflow_run_id: input.request.id,
            workflow_result_id: sourceResult.id,
            proposed_positions: preview.proposed_positions
          });
        }
        case "APPLY_FRAME_STRUCTURE_WORKFLOW": {
          const preview = readGroupingPayload(sourceResult.result_payload, "structure");
          return services.lemApiApplyClient.applyStructureResult({
            canvas_id: input.request.canvas_id,
            initiated_by_user_id: input.request.initiated_by_user_id,
            workflow_run_id: input.request.id,
            workflow_result_id: sourceResult.id,
            frames_to_create: preview.frames_to_create
          });
        }
        case "APPLY_CLUSTER_RESULT_WORKFLOW": {
          const preview = readGroupingPayload(sourceResult.result_payload, "cluster");
          return services.lemApiApplyClient.applyClusterResult({
            canvas_id: input.request.canvas_id,
            initiated_by_user_id: input.request.initiated_by_user_id,
            workflow_run_id: input.request.id,
            workflow_result_id: sourceResult.id,
            frames_to_create: preview.frames_to_create
          });
        }
        default:
          throw new AppError({
            statusCode: 400,
            code: "unsupported_apply_workflow",
            message: `Workflow type ${input.request.workflow_type} does not support apply execution.`
          });
      }
    }
  };
}

function buildThinkingRequest(request: WorkflowRequestRecord): ThinkingRequestContract {
  const scopeSnapshot = request.scope_snapshot;

  if (scopeSnapshot === undefined) {
    throw new AppError({
      statusCode: 400,
      code: "scope_snapshot_missing",
      message: "A scope snapshot is required to execute this workflow in Phase 2."
    });
  }

  return {
    request_id: request.id,
    organization_id: request.organization_id,
    canvas_id: request.canvas_id,
    scope_type: request.scope_type,
    frame_ids: request.frame_ids,
    selected_node_ids: request.selected_node_ids,
    nodes: scopeSnapshot.nodes,
    edges: request.parameters.include_edges === false ? [] : scopeSnapshot.edges,
    frame_metadata: scopeSnapshot.frame_metadata,
    thinking_goal: resolveThinkingGoal(request),
    thinking_strategy: resolveThinkingStrategy(request),
    initiated_by_user_id: request.initiated_by_user_id,
    requested_at: request.requested_at,
    client_context: {
      source: "lem-workflow",
      surface: "workflow-preview",
      workflow_run_id: request.id,
      request_correlation_id: request.request_correlation_id
    }
  };
}

function resolveThinkingGoal(request: WorkflowRequestRecord): string {
  switch (request.workflow_type) {
    case "FRAME_SUMMARY_WORKFLOW":
      return request.parameters.analysis_goal ?? "Summarize the key themes and signals inside the scoped frame.";
    case "FRAME_ANALYSIS_WORKFLOW":
      return request.parameters.analysis_goal ?? "Analyze themes, patterns, gaps, and tensions inside the scoped frame.";
    case "FRAME_STRUCTURE_SUGGESTION_WORKFLOW":
      return request.parameters.analysis_goal ?? "Suggest a reviewable structure for the scoped notes.";
    case "ALIGN_NOTES_IN_FRAME_WORKFLOW":
      return request.parameters.alignment_strategy ?? "Recommend a reviewable alignment plan for the scoped notes.";
    case "PREPARE_CLUSTER_PREVIEW_WORKFLOW":
      return request.parameters.cluster_goal ?? "Prepare a reviewable cluster preview for the scoped notes.";
    default:
      return request.parameters.analysis_goal ?? "Generate a scoped workflow preview result.";
  }
}

function resolveThinkingStrategy(request: WorkflowRequestRecord): ThinkingRequestContract["thinking_strategy"] {
  switch (request.workflow_type) {
    case "FRAME_SUMMARY_WORKFLOW":
      return "FRAME_SUMMARY";
    case "FRAME_ANALYSIS_WORKFLOW":
      return "FRAME_ANALYSIS";
    case "FRAME_STRUCTURE_SUGGESTION_WORKFLOW":
      return "STRUCTURE_SUGGESTION";
    case "ALIGN_NOTES_IN_FRAME_WORKFLOW":
      return "FRAME_INSIGHTS";
    case "PREPARE_CLUSTER_PREVIEW_WORKFLOW":
      return "FRAME_INSIGHTS";
    default:
      return "FRAME_INSIGHTS";
  }
}

function readAlignmentPayload(payload: Record<string, unknown>): {
  proposed_positions: Array<{
    node_id: string;
    position: { x: number; y: number };
  }>;
} {
  const applyPayload = payload.apply_payload;

  if (
    applyPayload === null ||
    typeof applyPayload !== "object" ||
    (applyPayload as { type?: unknown }).type !== "alignment"
  ) {
    throw new AppError({
      statusCode: 409,
      code: "invalid_alignment_apply_payload",
      message: "Alignment apply payload is missing or invalid."
    });
  }

  const proposedPositions = (applyPayload as { proposed_positions?: unknown }).proposed_positions;

  if (!Array.isArray(proposedPositions)) {
    throw new AppError({
      statusCode: 409,
      code: "invalid_alignment_apply_payload",
      message: "Alignment apply payload does not contain positions."
    });
  }

  return {
    proposed_positions: proposedPositions as Array<{
      node_id: string;
      position: { x: number; y: number };
    }>
  };
}

function readGroupingPayload(
  payload: Record<string, unknown>,
  expectedType: "structure" | "cluster"
): {
  frames_to_create: Array<{
    title: string;
    description?: string;
    position: { x: number; y: number };
    size: { width: number; height: number };
    node_positions: Array<{
      node_id: string;
      position: { x: number; y: number };
    }>;
  }>;
} {
  const applyPayload = payload.apply_payload;

  if (
    applyPayload === null ||
    typeof applyPayload !== "object" ||
    (applyPayload as { type?: unknown }).type !== expectedType
  ) {
    throw new AppError({
      statusCode: 409,
      code: "invalid_grouping_apply_payload",
      message: `${expectedType} apply payload is missing or invalid.`
    });
  }

  const framesToCreate = (applyPayload as { frames_to_create?: unknown }).frames_to_create;

  if (!Array.isArray(framesToCreate)) {
    throw new AppError({
      statusCode: 409,
      code: "invalid_grouping_apply_payload",
      message: `${expectedType} apply payload does not contain frames.`
    });
  }

  return {
    frames_to_create: framesToCreate as Array<{
      title: string;
      description?: string;
      position: { x: number; y: number };
      size: { width: number; height: number };
      node_positions: Array<{
        node_id: string;
        position: { x: number; y: number };
      }>;
    }>
  };
}

