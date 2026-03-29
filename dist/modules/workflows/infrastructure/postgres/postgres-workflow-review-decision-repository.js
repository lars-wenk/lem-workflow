export class PostgresWorkflowReviewDecisionRepository {
    sql;
    constructor(sql) {
        this.sql = sql;
    }
    async save(decision) {
        await this.sql `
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
        ${this.sql.json(decision)}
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
    async findLatestByRunId(runId) {
        const rows = await this.sql `
      select payload_json
      from workflow_review_decisions
      where workflow_run_id = ${runId}
      order by decided_at desc
      limit 1
    `;
        return rows[0]?.payload_json ?? null;
    }
}
