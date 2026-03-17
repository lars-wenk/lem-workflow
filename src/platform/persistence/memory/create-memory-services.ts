import type { EnvConfig } from "../../../config/env.js";
import type { PersistenceServices } from "../application-services.js";
import { InMemoryWorkflowRequestRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-request-repository.js";
import { InMemoryWorkflowRunRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-run-repository.js";
import { InMemoryWorkflowResultRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-result-repository.js";
import { InMemoryWorkflowReviewDecisionRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-review-decision-repository.js";
import { InMemoryWorkflowAuditRepository } from "../../../modules/workflows/infrastructure/in-memory/in-memory-workflow-audit-repository.js";
import { ConsoleWorkflowEventPublisher } from "../../../modules/workflows/infrastructure/in-memory/console-workflow-event-publisher.js";
import { createWorkflowRuntime } from "../create-workflow-runtime.js";

export function createMemoryServices(
  env: EnvConfig
): PersistenceServices {
  return {
    workflowRequestRepository: new InMemoryWorkflowRequestRepository(),
    workflowRunRepository: new InMemoryWorkflowRunRepository(),
    workflowResultRepository: new InMemoryWorkflowResultRepository(),
    workflowReviewDecisionRepository: new InMemoryWorkflowReviewDecisionRepository(),
    workflowAuditRepository: new InMemoryWorkflowAuditRepository(),
    workflowEventPublisher: new ConsoleWorkflowEventPublisher(),
    workflowRuntime: createWorkflowRuntime(env)
  };
}
