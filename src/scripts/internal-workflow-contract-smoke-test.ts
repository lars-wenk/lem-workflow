import { buildApp } from "../app/build-app.js";
import { loadEnv } from "../config/env.js";
import { NullLemApiApplyClient } from "../integrations/lem-api/apply-client.js";
import { NullThinkingClient } from "../integrations/lem-thinking/thinking-client.js";
import { createWorkflowService } from "../modules/workflows/application/create-workflow-service.js";
import type { WorkflowRequestInput, WorkflowResultRecord } from "../modules/workflows/domain/workflow-types.js";
import type { ApplicationServices } from "../platform/persistence/application-services.js";
import { createMemoryServices } from "../platform/persistence/memory/create-memory-services.js";

type Json =
  | null
  | boolean
  | number
  | string
  | Json[]
  | { [key: string]: Json };

type JsonObject = { [key: string]: Json };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function parseBody(body: string): Json | null {
  if (!body) {
    return null;
  }

  return JSON.parse(body) as Json;
}

function createWorkflowRequest(overrides: Partial<WorkflowRequestInput> = {}): WorkflowRequestInput {
  const suffix = crypto.randomUUID();

  return {
    workflow_request_id: `wfreq_${suffix}`,
    workflow_type: "ALIGN_NOTES_IN_FRAME_WORKFLOW",
    organization_id: "org_contract",
    team_id: "team_contract",
    canvas_id: "canvas_contract",
    scope_type: "FRAME_SCOPE",
    frame_ids: ["frame_contract"],
    selected_node_ids: [],
    initiated_by_user_id: "user_contract",
    requested_action: "preview",
    parameters: {
      alignment_strategy: "grid",
      review_mode: "required"
    },
    privacy_scope: {
      scope_hash: `scope_${suffix}`,
      scope_reason: "single_frame",
      include_node_ids: ["node_contract_a", "node_contract_b"],
      include_frame_ids: ["frame_contract"]
    },
    requested_at: new Date().toISOString(),
    request_correlation_id: `corr_${suffix}`,
    execution_mode: "ASYNC_DURABLE",
    idempotency_key: `idem_${suffix}`,
    scope_snapshot: {
      nodes: [
        {
          node_id: "node_contract_a",
          text: "Alpha",
          thinking_type: "Action",
          position: { x: 100, y: 100 },
          frame_id: "frame_contract"
        }
      ],
      edges: [],
      frame_metadata: [
        {
          frame_id: "frame_contract",
          frame_title: "Contract Frame"
        }
      ]
    },
    ...overrides
  };
}

async function main(): Promise<void> {
  process.env.PERSISTENCE_MODE = "memory";
  process.env.TEMPORAL_MODE = "mock";

  const env = loadEnv();
  const persistence = createMemoryServices(env);
  const lemApiApplyClient = new NullLemApiApplyClient();

  const services: ApplicationServices = {
    ...persistence,
    thinkingClient: new NullThinkingClient(),
    lemApiApplyClient,
    workflowService: createWorkflowService(persistence, lemApiApplyClient)
  };

  const app = await buildApp(env, services);

  async function request(
    method: "GET" | "POST",
    url: string,
    payload?: JsonObject
  ): Promise<{ statusCode: number; body: Json | null }> {
    const response = await app.inject({
      method,
      url,
      payload
    });
    const body = parseBody(response.body);

    console.log(`\n${method} ${url} -> ${response.statusCode}`);
    if (body !== null) {
      console.log(JSON.stringify(body, null, 2));
    }

    return { statusCode: response.statusCode, body };
  }

  try {
    const invalidStart = await request("POST", "/internal/workflows", {
      ...createWorkflowRequest(),
      frame_ids: [],
      selected_node_ids: [],
      privacy_scope: {
        scope_hash: "invalid_scope",
        scope_reason: "single_frame",
        include_node_ids: [],
        include_frame_ids: []
      }
    });

    assert(invalidStart.statusCode === 400, "Expected invalid workflow start to return 400.");
    assert(
      (invalidStart.body as { error?: { code?: string } }).error?.code === "scope_invalid",
      "Expected invalid workflow start to return scope_invalid."
    );

    const missingRun = await request("GET", "/internal/workflows/wfrun_missing");
    assert(missingRun.statusCode === 404, "Expected missing workflow run lookup to return 404.");

    const startResponse = await request("POST", "/internal/workflows", createWorkflowRequest());
    assert(startResponse.statusCode === 202, "Expected valid workflow start to return 202.");

    const startedRun = startResponse.body as {
      workflow_run_id: string;
      status: string;
    };
    assert(startedRun.status === "queued", "Expected mock runtime workflow start to remain queued.");

    const seededResult: WorkflowResultRecord = {
      id: `wfres_${startedRun.workflow_run_id}`,
      workflow_run_id: startedRun.workflow_run_id,
      result_kind: "layout_preview",
      version: 1,
      review_state: "pending",
      result_payload: {
        apply_payload: {
          type: "alignment",
          proposed_positions: [
            {
              node_id: "node_contract_a",
              position: { x: 200, y: 100 }
            }
          ]
        }
      },
      created_at: new Date().toISOString()
    };

    await services.workflowResultRepository.save(seededResult);

    const missingReviewResult = await request(
      "POST",
      `/internal/workflows/${startedRun.workflow_run_id}/review-decisions`,
      {
        workflow_result_id: "wfres_missing",
        decision: "accept",
        decided_by_user_id: "user_contract",
        decided_at: new Date().toISOString()
      }
    );

    assert(missingReviewResult.statusCode === 404, "Expected missing review result to return 404.");

    const rejectResult = await request(
      "POST",
      `/internal/workflows/${startedRun.workflow_run_id}/review-decisions`,
      {
        workflow_result_id: seededResult.id,
        decision: "reject",
        decided_by_user_id: "user_contract",
        decided_at: new Date().toISOString(),
        comment: "Keep the current layout."
      }
    );

    assert(rejectResult.statusCode === 200, "Expected review rejection to succeed.");

    const rejectedResult = await request("GET", `/internal/workflows/${startedRun.workflow_run_id}/result`);
    assert(rejectedResult.statusCode === 200, "Expected workflow result lookup to succeed.");
    assert(
      (rejectedResult.body as { review_state?: string }).review_state === "rejected",
      "Expected workflow result review_state to be rejected after review."
    );

    const applyRejected = await request(
      "POST",
      `/internal/workflows/${startedRun.workflow_run_id}/apply`,
      {
        workflow_result_id: seededResult.id,
        requested_by_user_id: "user_contract",
        requested_at: new Date().toISOString()
      }
    );

    assert(applyRejected.statusCode === 409, "Expected apply on rejected result to return 409.");
    assert(
      (applyRejected.body as { error?: { code?: string } }).error?.code === "workflow_result_not_accepted",
      "Expected apply on rejected result to return workflow_result_not_accepted."
    );

    await services.workflowResultRepository.save({
      ...seededResult,
      review_state: "accepted"
    });

    const applyAccepted = await request(
      "POST",
      `/internal/workflows/${startedRun.workflow_run_id}/apply`,
      {
        workflow_result_id: seededResult.id,
        requested_by_user_id: "user_contract",
        requested_at: new Date().toISOString()
      }
    );

    assert(applyAccepted.statusCode === 202, "Expected apply on accepted result to return 202.");

    const applyResponse = applyAccepted.body as {
      apply_workflow_run_id: string;
    };

    const applyRun = await request("GET", `/internal/workflows/${applyResponse.apply_workflow_run_id}`);
    assert(applyRun.statusCode === 200, "Expected follow-up apply run lookup to succeed.");
    assert(
      (applyRun.body as { workflow_type?: string; requested_action?: string; status?: string }).workflow_type
        === "APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW",
      "Expected apply request to create an APPLY_ALIGN_NOTES_IN_FRAME_WORKFLOW run."
    );
    assert(
      (applyRun.body as { requested_action?: string }).requested_action === "apply",
      "Expected follow-up apply run to expose requested_action=apply."
    );
    assert(
      (applyRun.body as { status?: string }).status === "queued",
      "Expected mock runtime apply workflow to remain queued."
    );

    console.log("\nInternal workflow contract smoke test passed.");
  } finally {
    await app.close();
  }
}

void main();
