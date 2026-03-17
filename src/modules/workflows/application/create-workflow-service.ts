import { WorkflowService } from "./workflow-service.js";
import type { ApplicationServices } from "../../../platform/persistence/application-services.js";

export function createWorkflowService(
  services: Omit<ApplicationServices, "workflowService">
): WorkflowService {
  return new WorkflowService({
    workflowRequestRepository: services.workflowRequestRepository,
    workflowRunRepository: services.workflowRunRepository,
    workflowResultRepository: services.workflowResultRepository,
    workflowAuditRepository: services.workflowAuditRepository,
    workflowEventPublisher: services.workflowEventPublisher,
    workflowRuntime: services.workflowRuntime
  });
}
