export type ThinkingScopeType = "FRAME_SCOPE" | "SELECTION_SCOPE" | "MULTI_FRAME_SCOPE";

export type ThinkingStrategy =
  | "FRAME_SUMMARY"
  | "FRAME_ANALYSIS"
  | "NEXT_NOTE_SUGGESTION"
  | "STRUCTURE_SUGGESTION"
  | "FRAME_INSIGHTS";

export type ThinkingRequestContract = {
  request_id: string;
  organization_id: string;
  canvas_id: string;
  scope_type: ThinkingScopeType;
  frame_ids: string[];
  selected_node_ids: string[];
  nodes: Array<{
    node_id: string;
    text: string;
    thinking_type: string;
    position: { x: number; y: number };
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
  thinking_goal: string;
  thinking_strategy: ThinkingStrategy;
  initiated_by_user_id: string;
  requested_at: string;
  client_context?: {
    source?: string;
    surface?: string;
    workflow_run_id?: string;
    request_correlation_id?: string;
  };
};

export type ThinkingResultContract = {
  request_id: string;
  status: "pending" | "running" | "completed" | "failed";
  provider_used: string;
  model_used: string;
  operation: ThinkingStrategy;
  summary: {
    headline: string;
    bullets: string[];
  };
  insights: Array<{
    insight_id: string;
    type: "theme" | "pattern" | "gap" | "tension";
    title: string;
    description: string;
    supporting_node_ids: string[];
    confidence: number;
  }>;
  suggestions: Array<{
    suggestion_id: string;
    suggested_note_text: string;
    suggested_thinking_type: string;
    reasoning: string;
    related_node_ids: string[];
    confidence: number;
  }>;
  confidence: number;
  audit_reference: string;
  usage_metadata: {
    input_tokens: number;
    output_tokens: number;
    latency_ms: number;
  };
  created_at: string;
};
