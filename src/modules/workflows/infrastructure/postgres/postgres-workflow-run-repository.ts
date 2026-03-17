import type { JSONValue, Sql } from "postgres";
import type { WorkflowRunRecord } from "../../domain/workflow-types.js";
import type { WorkflowRunRepository } from "../workflow-run-repository.js";

export class PostgresWorkflowRunRepository implements WorkflowRunRepository {
  constructor(private readonly sql: Sql) {}

  async save(run: WorkflowRunRecord): Promise<WorkflowRunRecord> {
    await this.sql`
      insert into workflow_runs (
        id,
        workflow_request_id,
        workflow_type,
        temporal_workflow_id,
        temporal_run_id,
        status,
        started_at,
        updated_at,
        completed_at,
        current_step,
        retry_count,
        failure_code,
        failure_message,
        payload_json
      )
      values (
        ${run.id},
        ${run.workflow_request_id},
        ${run.workflow_type},
        ${run.temporal_workflow_id},
        ${run.temporal_run_id ?? null},
        ${run.status},
        ${run.started_at ?? null},
        ${run.updated_at},
        ${run.completed_at ?? null},
        ${run.current_step ?? null},
        ${run.retry_count},
        ${run.failure_code ?? null},
        ${run.failure_message ?? null},
        ${this.sql.json(run as unknown as JSONValue)}
      )
      on conflict (id)
      do update set
        temporal_run_id = excluded.temporal_run_id,
        status = excluded.status,
        started_at = excluded.started_at,
        updated_at = excluded.updated_at,
        completed_at = excluded.completed_at,
        current_step = excluded.current_step,
        retry_count = excluded.retry_count,
        failure_code = excluded.failure_code,
        failure_message = excluded.failure_message,
        payload_json = excluded.payload_json
    `;

    return run;
  }

  async findById(runId: string): Promise<WorkflowRunRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowRunRecord }>>`
      select payload_json
      from workflow_runs
      where id = ${runId}
    `;

    return rows[0]?.payload_json ?? null;
  }

  async findByRequestId(requestId: string): Promise<WorkflowRunRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowRunRecord }>>`
      select payload_json
      from workflow_runs
      where workflow_request_id = ${requestId}
      order by updated_at desc
      limit 1
    `;

    return rows[0]?.payload_json ?? null;
  }
}
