type WorkflowEvent = {
  type: string;
  payload: Record<string, unknown>;
};

export interface WorkflowEventPublisher {
  publish(event: WorkflowEvent): Promise<void>;
}
