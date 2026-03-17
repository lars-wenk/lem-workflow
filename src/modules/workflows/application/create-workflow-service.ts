import { WorkflowService } from "./workflow-service.js";
import type { PersistenceServices } from "../../../platform/persistence/application-services.js";
import type { LemApiApplyClient } from "../../../integrations/lem-api/apply-client.js";

export function createWorkflowService(
  services: PersistenceServices,
  lemApiApplyClient: LemApiApplyClient
): WorkflowService {
  return new WorkflowService({
    workflowRequestRepository: services.workflowRequestRepository,
    workflowRunRepository: services.workflowRunRepository,
    workflowResultRepository: services.workflowResultRepository,
    workflowReviewDecisionRepository: services.workflowReviewDecisionRepository,
    workflowAuditRepository: services.workflowAuditRepository,
    workflowEventPublisher: services.workflowEventPublisher,
    workflowRuntime: services.workflowRuntime,
    lemApiApplyClient
  });
}
