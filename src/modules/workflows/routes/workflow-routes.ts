import { Type, type Static } from "@sinclair/typebox";
import type { FastifyPluginAsync } from "fastify";
import type { WorkflowService } from "../application/workflow-service.js";

const workflowParametersSchema = Type.Object({
  summary_style: Type.Optional(Type.Union([
    Type.Literal("concise"),
    Type.Literal("detailed"),
    Type.Literal("bullet")
  ])),
  analysis_goal: Type.Optional(Type.String()),
  alignment_strategy: Type.Optional(Type.Union([
    Type.Literal("semantic_groups"),
    Type.Literal("grid"),
    Type.Literal("timeline"),
    Type.Literal("manual_assist")
  ])),
  cluster_goal: Type.Optional(Type.Union([
    Type.Literal("theme_detection"),
    Type.Literal("dedupe"),
    Type.Literal("synthesis")
  ])),
  include_edges: Type.Optional(Type.Boolean()),
  review_mode: Type.Optional(Type.Union([
    Type.Literal("required"),
    Type.Literal("optional")
  ])),
  operation: Type.Optional(Type.Union([
    Type.Literal("index"),
    Type.Literal("delete"),
    Type.Literal("update")
  ])),
  learning_dataset_id: Type.Optional(Type.String()),
  learning_dataset_version_id: Type.Optional(Type.String()),
  learning_dataset_scope: Type.Optional(Type.String()),
  learning_dataset_type: Type.Optional(Type.String()),
  learning_dataset_category: Type.Optional(Type.String()),
  learning_dataset_title: Type.Optional(Type.String()),
  learning_dataset_description: Type.Optional(Type.Union([Type.String(), Type.Null()])),
  learning_dataset_keywords: Type.Optional(Type.Array(Type.String())),
  learning_dataset_payload: Type.Optional(Type.Record(Type.String(), Type.Unknown()))
});

const workflowStartBodySchema = Type.Object({
  workflow_request_id: Type.String(),
  workflow_type: Type.Union([
    Type.Literal("FRAME_SUMMARY_WORKFLOW"),
    Type.Literal("FRAME_ANALYSIS_WORKFLOW"),
    Type.Literal("FRAME_STRUCTURE_SUGGESTION_WORKFLOW"),
    Type.Literal("ALIGN_NOTES_IN_FRAME_WORKFLOW"),
    Type.Literal("PREPARE_CLUSTER_PREVIEW_WORKFLOW"),
    Type.Literal("APPLY_FRAME_STRUCTURE_WORKFLOW"),
    Type.Literal("APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW"),
    Type.Literal("APPLY_CLUSTER_RESULT_WORKFLOW"),
    Type.Literal("CURATED_LEARNING_DATASET_INDEX_WORKFLOW"),
    Type.Literal("CURATED_LEARNING_DATASET_DELETE_WORKFLOW")
  ]),
  organization_id: Type.String(),
  team_id: Type.Optional(Type.String()),
  canvas_id: Type.String(),
  scope_type: Type.Union([
    Type.Literal("FRAME_SCOPE"),
    Type.Literal("SELECTION_SCOPE"),
    Type.Literal("MULTI_FRAME_SCOPE")
  ]),
  frame_ids: Type.Array(Type.String()),
  selected_node_ids: Type.Array(Type.String()),
  initiated_by_user_id: Type.String(),
  requested_action: Type.Union([
    Type.Literal("preview"),
    Type.Literal("apply")
  ]),
  parameters: workflowParametersSchema,
  privacy_scope: Type.Object({
    scope_hash: Type.String(),
    scope_reason: Type.Union([
      Type.Literal("single_frame"),
      Type.Literal("selected_nodes"),
      Type.Literal("multi_frame")
    ]),
    include_node_ids: Type.Array(Type.String()),
    include_edge_ids: Type.Optional(Type.Array(Type.String())),
    include_frame_ids: Type.Array(Type.String())
  }),
  requested_at: Type.String(),
  request_correlation_id: Type.String(),
  execution_mode: Type.Union([
    Type.Literal("SYNC_SHORT_ACTION"),
    Type.Literal("ASYNC_DURABLE"),
    Type.Literal("FUTURE_STREAMING")
  ]),
  idempotency_key: Type.String(),
  source_workflow_run_id: Type.Optional(Type.String()),
  source_workflow_result_id: Type.Optional(Type.String()),
  scope_snapshot: Type.Optional(Type.Object({
    nodes: Type.Array(Type.Object({
      node_id: Type.String(),
      text: Type.String(),
      thinking_type: Type.String(),
      position: Type.Object({
        x: Type.Number(),
        y: Type.Number()
      }),
      frame_id: Type.Union([Type.String(), Type.Null()])
    })),
    edges: Type.Array(Type.Object({
      edge_id: Type.String(),
      source_node_id: Type.String(),
      target_node_id: Type.String(),
      relationship: Type.Optional(Type.String())
    })),
    frame_metadata: Type.Array(Type.Object({
      frame_id: Type.String(),
      frame_title: Type.String(),
      frame_description: Type.Optional(Type.String())
    }))
  }))
});
const reviewDecisionBodySchema = Type.Object({
  workflow_result_id: Type.String(),
  decision: Type.Union([
    Type.Literal("accept"),
    Type.Literal("reject"),
    Type.Literal("apply_later")
  ]),
  decided_by_user_id: Type.String(),
  decided_at: Type.String(),
  comment: Type.Optional(Type.String())
});
const applyRequestBodySchema = Type.Object({
  workflow_result_id: Type.String(),
  requested_by_user_id: Type.String(),
  requested_at: Type.String()
});

type WorkflowStartBody = Static<typeof workflowStartBodySchema>;
type ReviewDecisionBody = Static<typeof reviewDecisionBodySchema>;
type ApplyRequestBody = Static<typeof applyRequestBodySchema>;

type WorkflowRoutesOptions = {
  workflowService: WorkflowService;
};

const workflowRoutes: FastifyPluginAsync<WorkflowRoutesOptions> = async (
  app,
  options
): Promise<void> => {
  app.post<{ Body: WorkflowStartBody }>(
    "/",
    {
      schema: {
        body: workflowStartBodySchema
      }
    },
    async (request, reply) => {
      const result = await options.workflowService.startWorkflow(request.body);
      return reply.status(202).send(result.output);
    }
  );

  app.get<{ Params: { workflowRunId: string } }>(
    "/:workflowRunId",
    async (request) => options.workflowService.getWorkflowRun(request.params.workflowRunId)
  );
  app.get<{ Params: { workflowRunId: string } }>(
    "/:workflowRunId/result",
    async (request) => options.workflowService.getWorkflowResult(request.params.workflowRunId)
  );
  app.post<{ Params: { workflowRunId: string }; Body: ReviewDecisionBody }>(
    "/:workflowRunId/review-decisions",
    { schema: { body: reviewDecisionBodySchema } },
    async (request) =>
      options.workflowService.submitReviewDecision({
        workflow_run_id: request.params.workflowRunId,
        ...request.body
      })
  );
  app.post<{ Params: { workflowRunId: string }; Body: ApplyRequestBody }>(
    "/:workflowRunId/apply",
    { schema: { body: applyRequestBodySchema } },
    async (request, reply) =>
      reply.status(202).send(await options.workflowService.requestApply({
        workflow_run_id: request.params.workflowRunId,
        ...request.body
      }))
  );
};

export default workflowRoutes;
