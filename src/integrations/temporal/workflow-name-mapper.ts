import type { WorkflowType } from "../../modules/workflows/domain/workflow-types.js";

const workflowNames: Record<WorkflowType, string> = {
  FRAME_SUMMARY_WORKFLOW: "SummarizeContextFrameWorkflow",
  FRAME_ANALYSIS_WORKFLOW: "AnalyzeContextFrameWorkflow",
  FRAME_STRUCTURE_SUGGESTION_WORKFLOW: "SuggestFrameStructureWorkflow",
  ALIGN_NOTES_IN_FRAME_WORKFLOW: "AlignNotesInFrameWorkflow",
  PREPARE_CLUSTER_PREVIEW_WORKFLOW: "PrepareClusterPreviewWorkflow"
};

export function getTemporalWorkflowName(workflowType: WorkflowType): string {
  return workflowNames[workflowType];
}
