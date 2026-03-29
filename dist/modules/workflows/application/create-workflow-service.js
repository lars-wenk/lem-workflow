import { WorkflowService } from "./workflow-service.js";
export function createWorkflowService(services, lemApiApplyClient) {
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
