import type { EnvConfig } from "../../../config/env.js";
import type { ApplicationServices } from "../application-services.js";
import { InMemoryWorkflowRequestRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-request-repository.js";
import { InMemoryWorkflowRunRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-run-repository.js";
import { InMemoryWorkflowResultRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-result-repository.js";
import { InMemoryWorkflowAuditRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-audit-repository.js";
import { ConsoleWorkflowEventPublisher } from "../../../modules/workflows/infrastructure/in-memory/console-workflow-event-publisher.js";
import { MockWorkflowRuntime } from "../../../modules/workflows/infrastructure/in-memory/mock-workflow-runtime.js";
import { TemporalWorkflowRuntime } from "../../../integrations/temporal/temporal-workflow-runtime.js";

export function createMemoryServices(
  env: EnvConfig
): Omit<ApplicationServices, "workflowService"> {
  return {
    workflowRequestRepository: new InMemoryWorkflowRequestRepository(),
    workflowRunRepository: new InMemoryWorkflowRunRepository(),
    workflowResultRepository: new InMemoryWorkflowResultRepository(),
    workflowAuditRepository: new InMemoryWorkflowAuditRepository(),
    workflowEventPublisher: new ConsoleWorkflowEventPublisher(),
    workflowRuntime: env.temporalMode === "temporal"
      ? new TemporalWorkflowRuntime({
          address: env.temporalAddress,
          namespace: env.temporalNamespace,
          taskQueue: env.temporalTaskQueue
        })
      : new MockWorkflowRuntime({
          taskQueue: env.temporalTaskQueue
        })
  };
}
