import type { WorkflowEventPublisher } from "../workflow-event-publisher.js";

export class ConsoleWorkflowEventPublisher implements WorkflowEventPublisher {
  async publish(event: { type: string; payload: Record<string, unknown> }): Promise<void> {
    console.info("[lem-workflow:event]", event.type, JSON.stringify(event.payload));
  }
}
