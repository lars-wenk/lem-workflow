import type { JSONValue, Sql } from "postgres";
import type { WorkflowResultRecord } from "../../domain/workflow-types.js";
import type { WorkflowResultRepository } from "../workflow-result-repository.js";

export class PostgresWorkflowResultRepository implements WorkflowResultRepository {
  constructor(private readonly sql: Sql) {}

  async save(result: WorkflowResultRecord): Promise<WorkflowResultRecord> {
    await this.sql`
      insert into workflow_results (
        id,
        workflow_run_id,
        result_kind,
        version,
        review_state,
        result_payload_json,
        payload_json,
        created_at
      )
      values (
        ${result.id},
        ${result.workflow_run_id},
        ${result.result_kind},
        ${result.version},
        ${result.review_state},
        ${this.sql.json(result.result_payload as unknown as JSONValue)},
        ${this.sql.json(result as unknown as JSONValue)},
        ${result.created_at}
      )
      on conflict (id)
      do update set
        result_kind = excluded.result_kind,
        version = excluded.version,
        review_state = excluded.review_state,
        result_payload_json = excluded.result_payload_json,
        payload_json = excluded.payload_json,
        created_at = excluded.created_at
    `;

    return result;
  }

  async findLatestByRunId(runId: string): Promise<WorkflowResultRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowResultRecord }>>`
      select payload_json
      from workflow_results
      where workflow_run_id = ${runId}
      order by version desc, created_at desc
      limit 1
    `;

    return rows[0]?.payload_json ?? null;
  }

  async findById(resultId: string): Promise<WorkflowResultRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowResultRecord }>>`
      select payload_json
      from workflow_results
      where id = ${resultId}
      limit 1
    `;

    return rows[0]?.payload_json ?? null;
  }
}
