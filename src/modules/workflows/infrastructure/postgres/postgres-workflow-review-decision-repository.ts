import type { JSONValue, Sql } from "postgres";
import type { WorkflowReviewDecisionRecord } from "../../domain/workflow-types.js";
import type { WorkflowReviewDecisionRepository } from "../workflow-review-decision-repository.js";

export class PostgresWorkflowReviewDecisionRepository implements WorkflowReviewDecisionRepository {
  constructor(private readonly sql: Sql) {}

  async save(decision: WorkflowReviewDecisionRecord): Promise<WorkflowReviewDecisionRecord> {
    await this.sql`
      insert into workflow_review_decisions (
        id,
        workflow_run_id,
        workflow_result_id,
        decision,
        decided_by_user_id,
        decided_at,
        comment,
        payload_json
      )
      values (
        ${decision.id},
        ${decision.workflow_run_id},
        ${decision.workflow_result_id},
        ${decision.decision},
        ${decision.decided_by_user_id},
        ${decision.decided_at},
        ${decision.comment ?? null},
        ${this.sql.json(decision as unknown as JSONValue)}
      )
      on conflict (id)
      do update set
        decision = excluded.decision,
        decided_by_user_id = excluded.decided_by_user_id,
        decided_at = excluded.decided_at,
        comment = excluded.comment,
        payload_json = excluded.payload_json
    `;

    return decision;
  }

  async findLatestByRunId(runId: string): Promise<WorkflowReviewDecisionRecord | null> {
    const rows = await this.sql<Array<{ payload_json: WorkflowReviewDecisionRecord }>>`
      select payload_json
      from workflow_review_decisions
      where workflow_run_id = ${runId}
      order by decided_at desc
      limit 1
    `;

    return rows[0]?.payload_json ?? null;
  }
}
