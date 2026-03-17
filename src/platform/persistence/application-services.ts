import type { WorkflowService } from "../../modules/workflows/application/workflow-service.js";
import type { WorkflowRequestRepository } from "../../modules/workflows/infrastructure/workflow-request-repository.js";
import type { WorkflowRunRepository } from "../../modules/workflows/infrastructure/workflow-run-repository.js";
import type { WorkflowResultRepository } from "../../modules/workflows/infrastructure/workflow-result-repository.js";
import type { WorkflowAuditRepository } from "../../modules/workflows/infrastructure/workflow-audit-repository.js";
import type { WorkflowEventPublisher } from "../../modules/workflows/infrastructure/workflow-event-publisher.js";
import type { WorkflowRuntime } from "../../modules/workflows/infrastructure/workflow-runtime.js";
import type { ThinkingClient } from "../../integrations/lem-thinking/thinking-client.js";
import type { WorkflowReviewDecisionRepository } from "../../modules/workflows/infrastructure/workflow-review-decision-repository.js";
import type { LemApiApplyClient } from "../../integrations/lem-api/apply-client.js";

export type ApplicationServices = {
  workflowService: WorkflowService;
  workflowRequestRepository: WorkflowRequestRepository;
  workflowRunRepository: WorkflowRunRepository;
  workflowResultRepository: WorkflowResultRepository;
  workflowReviewDecisionRepository: WorkflowReviewDecisionRepository;
  workflowAuditRepository: WorkflowAuditRepository;
  workflowEventPublisher: WorkflowEventPublisher;
  workflowRuntime: WorkflowRuntime;
  thinkingClient: ThinkingClient;
  lemApiApplyClient: LemApiApplyClient;
};

export type PersistenceServices = Omit<ApplicationServices, "workflowService" | "thinkingClient" | "lemApiApplyClient">;
