import type { PreviewWorkflowInput } from "./preview-workflow-types.js";

async function queueOnlyPreviewWorkflow(_: PreviewWorkflowInput): Promise<{
  status: "running";
  current_step: "awaiting_activities";
}> {
  return {
    status: "running",
    current_step: "awaiting_activities"
  };
}

export async function SummarizeContextFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<{ status: "running"; current_step: "awaiting_activities" }> {
  return queueOnlyPreviewWorkflow(input);
}

export async function AnalyzeContextFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<{ status: "running"; current_step: "awaiting_activities" }> {
  return queueOnlyPreviewWorkflow(input);
}

export async function SuggestFrameStructureWorkflow(
  input: PreviewWorkflowInput
): Promise<{ status: "running"; current_step: "awaiting_activities" }> {
  return queueOnlyPreviewWorkflow(input);
}

export async function AlignNotesInFrameWorkflow(
  input: PreviewWorkflowInput
): Promise<{ status: "running"; current_step: "awaiting_activities" }> {
  return queueOnlyPreviewWorkflow(input);
}

export async function PrepareClusterPreviewWorkflow(
  input: PreviewWorkflowInput
): Promise<{ status: "running"; current_step: "awaiting_activities" }> {
  return queueOnlyPreviewWorkflow(input);
}
