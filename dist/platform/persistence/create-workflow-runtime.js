import { MockWorkflowRuntime } from "../../modules/workflows/infrastructure/in-memory/mock-workflow-runtime.js";
import { TemporalWorkflowRuntime } from "../../integrations/temporal/temporal-workflow-runtime.js";
export function createWorkflowRuntime(env) {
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
