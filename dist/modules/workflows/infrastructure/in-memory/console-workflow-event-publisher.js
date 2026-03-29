export class ConsoleWorkflowEventPublisher {
    async publish(event) {
        console.info("[lem-workflow:event]", event.type, JSON.stringify(event.payload));
    }
}
