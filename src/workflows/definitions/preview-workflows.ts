import { proxyActivities } from "@temporalio/workflow";
import type { WorkflowActivities } from "../../activities/workflow-activity-types.js";
import type { ThinkingResultContract } from "../../integrations/lem-thinking/thinking-contracts.js";
import type { WorkflowResultRecord } from "../../modules/workflows/domain/workflow-types.js";
import type { PreviewWorkflowInput } from "./preview-workflow-types.js";

const activities = proxyActivities<WorkflowActivities>({
  startToCloseTimeout: "3 minutes"
});

type PreviewWorkflowResult = {
  status: "completed" | "awaiting_result_review";
  current_step: "result_persisted";
  workflow_result_id: string;
};

async function executePreviewWorkflow(input: PreviewWorkflowInput): Promise<PreviewWorkflowResult> {
  await activities.markWorkflowStatus({
    run: input.run,
    status: "running",
    current_step: "thinking_request_started"
  });

  await activities.emitWorkflowEvent({
    type: "workflow.started",
    payload: {
      workflow_run_id: input.run.id,
      workflow_request_id: input.request.id,
      workflow_type: input.request.workflow_type,
      occurred_at: input.request.requested_at
    }
  });

  try {
    const thinkingResult = await activities.executeThinkingOperation({
      request: input.request
    });

    const resultRecord: WorkflowResultRecord = {
      id: `wfres_${input.run.id}`,
      workflow_run_id: input.run.id,
      result_kind: input.policy.result_kind,
      version: 1,
      review_state: input.policy.review_required ? "pending" : "not_required",
      result_payload: buildResultPayload(input, thinkingResult),
      created_at: thinkingResult.created_at
    };

    await activities.persistWorkflowResult({
      result: resultRecord
    });

    const finalStatus = input.policy.review_required ? "awaiting_result_review" : "completed";

    await activities.markWorkflowStatus({
      run: input.run,
      status: finalStatus,
      current_step: "result_persisted",
      completed_at: thinkingResult.created_at
    });

    await activities.emitWorkflowEvent({
      type: input.policy.review_required ? "workflow.awaiting_review" : "workflow.completed",
      payload: {
        workflow_run_id: input.run.id,
        workflow_request_id: input.request.id,
        workflow_type: input.request.workflow_type,
        workflow_result_id: resultRecord.id,
        status: finalStatus,
        occurred_at: thinkingResult.created_at
      }
    });

    return {
      status: finalStatus,
      current_step: "result_persisted",
      workflow_result_id: resultRecord.id
    };
  } catch (error) {
    const appError = error instanceof Error ? error : new Error("Unknown workflow execution failure.");

    await activities.markWorkflowStatus({
      run: input.run,
      status: "failed",
      current_step: "failed",
      failure_code: "workflow_execution_failed",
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

function buildResultPayload(
  input: PreviewWorkflowInput,
  thinkingResult: ThinkingResultContract
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    summary: thinkingResult.summary,
    insights: thinkingResult.insights,
    suggestions: thinkingResult.suggestions,
    confidence: thinkingResult.confidence,
    audit_reference: thinkingResult.audit_reference,
    usage_metadata: thinkingResult.usage_metadata,
    operation: thinkingResult.operation
  };

  if (input.request.workflow_type === "ALIGN_NOTES_IN_FRAME_WORKFLOW") {
    payload.alignment_preview = {
      strategy: input.request.parameters.alignment_strategy ?? "grid",
      proposed_positions: buildAlignmentPreview(input)
    };
    payload.apply_payload = {
      type: "alignment",
      proposed_positions: buildAlignmentPreview(input)
    };
  }

  if (input.request.workflow_type === "FRAME_STRUCTURE_SUGGESTION_WORKFLOW") {
    payload.structure_preview = buildStructurePreview(input);
    payload.apply_payload = {
      type: "structure",
      frames_to_create: buildGroupingFrames(input, "structure")
    };
  }

  if (input.request.workflow_type === "PREPARE_CLUSTER_PREVIEW_WORKFLOW") {
    payload.cluster_preview = buildClusterPreview(input, thinkingResult);
    payload.apply_payload = {
      type: "cluster",
      frames_to_create: buildGroupingFrames(input, "cluster", thinkingResult)
    };
  }

  return payload;
}

function buildStructurePreview(input: PreviewWorkflowInput): Record<string, unknown> {
  return {
    grouping_mode: "thinking_type",
    suggested_groups: buildGroupingFrames(input, "structure").map((frame) => ({
      title: frame.title,
      node_ids: frame.node_positions.map((entry) => entry.node_id)
    }))
  };
}

function buildClusterPreview(
  input: PreviewWorkflowInput,
  thinkingResult: ThinkingResultContract
): Record<string, unknown> {
  return {
    cluster_goal: input.request.parameters.cluster_goal ?? "theme_detection",
    clusters: buildGroupingFrames(input, "cluster", thinkingResult).map((frame) => ({
      title: frame.title,
      node_ids: frame.node_positions.map((entry) => entry.node_id)
    }))
  };
}

function buildGroupingFrames(
  input: PreviewWorkflowInput,
  mode: "structure" | "cluster",
  thinkingResult?: ThinkingResultContract
): Array<{
  title: string;
  description?: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  node_positions: Array<{
    node_id: string;
    position: { x: number; y: number };
  }>;
}> {
  const nodes = input.request.scope_snapshot?.nodes ?? [];
  const groups = mode === "structure"
    ? groupByThinkingType(nodes)
    : groupByInsights(nodes, thinkingResult);

  return groups.map((group, groupIndex) => ({
    title: group.title,
    description: group.description,
    position: {
      x: 100 + (groupIndex % 2) * 720,
      y: 100 + Math.floor(groupIndex / 2) * 520
    },
    size: {
      width: 620,
      height: Math.max(260, 160 + Math.ceil(group.node_ids.length / 3) * 180)
    },
    node_positions: group.node_ids.map((nodeId, index) => ({
      node_id: nodeId,
      position: {
        x: 140 + (groupIndex % 2) * 720 + (index % 3) * 180,
        y: 160 + Math.floor(groupIndex / 2) * 520 + Math.floor(index / 3) * 140
      }
    }))
  }));
}

function groupByThinkingType(
  nodes: Array<{ node_id: string; thinking_type: string }>
): Array<{ title: string; description?: string; node_ids: string[] }> {
  const grouped = new Map<string, string[]>();

  for (const node of nodes) {
    const key = node.thinking_type || "Unknown";
    const entries = grouped.get(key) ?? [];
    entries.push(node.node_id);
    grouped.set(key, entries);
  }

  return [...grouped.entries()].map(([title, node_ids]) => ({
    title: `${title} Notes`,
    node_ids
  }));
}

function groupByInsights(
  nodes: Array<{ node_id: string }>,
  thinkingResult?: ThinkingResultContract
): Array<{ title: string; description?: string; node_ids: string[] }> {
  const nodeIds = new Set(nodes.map((node) => node.node_id));
  const insightGroups = (thinkingResult?.insights ?? [])
    .map((insight) => ({
      title: insight.title,
      description: insight.description,
      node_ids: insight.supporting_node_ids.filter((nodeId) => nodeIds.has(nodeId))
    }))
    .filter((group) => group.node_ids.length > 0);

  if (insightGroups.length > 0) {
    return insightGroups;
  }

  const chunks: Array<{ title: string; node_ids: string[] }> = [];
  const allNodeIds = [...nodeIds];

  for (let index = 0; index < allNodeIds.length; index += 4) {
    chunks.push({
      title: `Cluster ${chunks.length + 1}`,
      node_ids: allNodeIds.slice(index, index + 4)
    });
  }

  return chunks;
}

function buildAlignmentPreview(input: PreviewWorkflowInput): Array<{
  node_id: string;
  position: { x: number; y: number };
}> {
  const nodes = input.request.scope_snapshot?.nodes ?? [];

  return [...nodes]
    .sort((left, right) =>
      left.position.y === right.position.y
        ? left.position.x - right.position.x
        : left.position.y - right.position.y
    )
    .map((node, index) => ({
      node_id: node.node_id,
      position: {
        x: 120 + (index % 3) * 260,
        y: 120 + Math.floor(index / 3) * 180
      }
    }));
}

export async function SummarizeContextFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<PreviewWorkflowResult> {
  return executePreviewWorkflow(input);
}

export async function AnalyzeContextFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<PreviewWorkflowResult> {
  return executePreviewWorkflow(input);
}

export async function SuggestFrameStructureWorkflow(
  input: PreviewWorkflowInput
): Promise<PreviewWorkflowResult> {
  return executePreviewWorkflow(input);
}

export async function AlignNotesInFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<PreviewWorkflowResult> {
  return executePreviewWorkflow(input);
}

export async function PrepareClusterPreviewWorkflow(
  input: PreviewWorkflowInput
): Promise<PreviewWorkflowResult> {
  return executePreviewWorkflow(input);
}
