import { Type, type Static } from "@sinclair/typebox";
import fp from "fastify-plugin";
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
  ]))
});

const workflowStartBodySchema = Type.Object({
  workflow_request_id: Type.String(),
  workflow_type: Type.Union([
    Type.Literal("FRAME_SUMMARY_WORKFLOW"),
    Type.Literal("FRAME_ANALYSIS_WORKFLOW"),
    Type.Literal("FRAME_STRUCTURE_SUGGESTION_WORKFLOW"),
    Type.Literal("ALIGN_NOTES_IN_FRAME_WORKFLOW"),
    Type.Literal("PREPARE_CLUSTER_PREVIEW_WORKFLOW")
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
  idempotency_key: Type.String()
});

type WorkflowStartBody = Static<typeof workflowStartBodySchema>;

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
};

export default fp(workflowRoutes);
