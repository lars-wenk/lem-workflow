import { Client, Connection } from "@temporalio/client";
import { getTemporalWorkflowName } from "./workflow-name-mapper.js";
export class TemporalWorkflowRuntime {
    input;
    clientPromise = null;
    constructor(input) {
        this.input = input;
    }
    async start(input) {
        const client = await this.getClient();
        const timestamp = new Date().toISOString();
        const handle = await client.workflow.start(getTemporalWorkflowName(input.request.workflow_type), {
            args: [
                {
                    request: input.request,
                    run: input.run,
                    policy: input.policy
                }
            ],
            workflowId: input.run.temporal_workflow_id,
            taskQueue: this.input.taskQueue,
            memo: {
                workflow_type: input.request.workflow_type,
                organization_id: input.request.organization_id,
                canvas_id: input.request.canvas_id
            }
        });
        return {
            status: "queued",
            temporal_run_id: handle.firstExecutionRunId,
            started_at: timestamp,
            updated_at: timestamp,
            current_step: `queued:${this.input.taskQueue}`
        };
    }
    async getClient() {
        if (this.clientPromise === null) {
            this.clientPromise = this.createClient();
        }
        return this.clientPromise;
    }
    async createClient() {
        const connection = await Connection.connect({
            address: this.input.address
        });
        return new Client({
            connection,
            namespace: this.input.namespace
        });
    }
}
