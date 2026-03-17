import type { JSONValue, Sql } from "postgres";
import type { WorkflowRequestRecord } from "../../domain/workflow-types.js";
import type { WorkflowRequestRepository } from "../workflow-request-repository.js";

export class PostgresWorkflowRequestRepository implements WorkflowRequestRepository {
  constructor(private readonly sql: Sql) {}

  async save(request: WorkflowRequestRecord): Promise<WorkflowRequestRecord> {
    await this.sql`
      insert into workflow_requests (
        id,
        workflow_type,
        organization_id,
        team_id,
        canvas_id,
        scope_type,
        requested_action,
        initiated_by_user_id,
        request_correlation_id,
        idempotency_key,
        requested_at,
        payload_json
      )
      values (
        ${request.id},
        ${request.workflow_type},
        ${request.organization_id},
        ${request.team_id ?? null},
        ${request.canvas_id},
        ${request.scope_type},
        ${request.requested_action},
        ${request.initiated_by_user_id},
        ${request.request_correlation_id},
        ${request.idempotency_key},
        ${request.requested_at},
        ${this.sql.json(request as unknown as JSONValue)}
      )
      on conflict (id)
      do update set
        workflow_type = excluded.workflow_type,
        scope_type = excluded.scope_type,
        requested_action = excluded.requested_action,
        requested_at = excluded.requested_at,
        payload_json = excluded.payload_json
    `;

    return request;
  }

  async findById(requestId: string): Promise<WorkflowRequestRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowRequestRecord }>>`
      select payload_json
      from workflow_requests
      where id = ${requestId}
    `;

    return rows[0]?.payload_json ?? null;
  }

  async findByIdempotencyKey(idempotencyKey: string): Promise<WorkflowRequestRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowRequestRecord }>>`
      select payload_json
      from workflow_requests
      where idempotency_key = ${idempotencyKey}
    `;

    return rows[0]?.payload_json ?? null;
  }
}
