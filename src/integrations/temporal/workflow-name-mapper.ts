import type { WorkflowType } from "../../modules/workflows/domain/workflow-types.js";

const workflowNames: Record<WorkflowType, string> = {
  FRAME_SUMMARY_WORKFLOW: "SummarizeContextFrameWorkflow",
  FRAME_ANALYSIS_WORKFLOW: "AnalyzeContextFrameWorkflow",
  FRAME_STRUCTURE_SUGGESTION_WORKFLOW: "SuggestFrameStructureWorkflow",
  ALIGN_NOTES_IN_FRAME_WORKFLOW: "AlignNotesInFrameWorkflow",
  PREPARE_CLUSTER_PREVIEW_WORKFLOW: "PrepareClusterPreviewWorkflow",
  APPLY_FRAME_STRUCTURE_WORKFLOW: "ApplyFrameStructureWorkflow",
  APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW: "ApplyAlignNotesInFrameWorkflow",
  APPLY_CLUSTER_RESULT_WORKFLOW: "ApplyClusterResultWorkflow",
  CURATED_LEARNING_DATASET_INDEX_WORKFLOW: "CuratedLearningDatasetIndexWorkflow",
  CURATED_LEARNING_DATASET_DELETE_WORKFLOW: "CuratedLearningDatasetDeleteWorkflow"
};

export function getTemporalWorkflowName(workflowType: WorkflowType): string {
  return workflowNames[workflowType];
}
