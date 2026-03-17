import type { EnvConfig } from "../../config/env.js";
import type { WorkflowRuntime } from "../../modules/workflows/infrastructure/workflow-runtime.js";
import { MockWorkflowRuntime } from "../../modules/workflows/infrastructure/in-memory/mock-workflow-runtime.js";
import { TemporalWorkflowRuntime } from "../../integrations/temporal/temporal-workflow-runtime.js";

export function createWorkflowRuntime(env: EnvConfig): WorkflowRuntime {
  return env.temporalMode === "temporal"
    ? new TemporalWorkflowRuntime({
        address: env.temporalAddress,
        namespace: env.temporalNamespace,
        taskQueue: env.temporalTaskQueue
      })
    : new MockWorkflowRuntime({
        taskQueue: env.temporalTaskQueue
      });
}
