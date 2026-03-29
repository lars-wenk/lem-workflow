export class MockWorkflowRuntime {
    input;
    constructor(input) {
        this.input = input;
    }
    async start(_) {
        const timestamp = new Date().toISOString();
        return {
            status: "queued",
            temporal_run_id: `mock-${crypto.randomUUID()}`,
            started_at: timestamp,
            updated_at: timestamp,
            current_step: `queued:${this.input.taskQueue}`
        };
    }
}
