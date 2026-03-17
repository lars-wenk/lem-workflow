import type {
  WorkflowRuntime,
  WorkflowRuntimeStartInput,
  WorkflowRuntimeStartResult
} from "../workflow-runtime.js";

type MockWorkflowRuntimeInput = {
  taskQueue: string;
};

export class MockWorkflowRuntime implements WorkflowRuntime {
  constructor(private readonly input: MockWorkflowRuntimeInput) {}

  async start(_: WorkflowRuntimeStartInput): Promise<WorkflowRuntimeStartResult> {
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
