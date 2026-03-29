export class PostgresWorkflowAuditRepository {
    sql;
    constructor(sql) {
        this.sql = sql;
    }
    async save(record) {
        await this.sql `
      insert into workflow_audit_records (
        id,
        workflow_run_id,
        organization_id,
        team_id,
        canvas_id,
        actor_user_id,
        action,
        reference_type,
        reference_id,
        metadata_json,
        payload_json,
        created_at
      )
      values (
        ${record.id},
        ${record.workflow_run_id},
        ${record.organization_id},
        ${record.team_id ?? null},
        ${record.canvas_id},
        ${record.actor_user_id},
        ${record.action},
        ${record.reference_type},
        ${record.reference_id},
        ${this.sql.json(record.metadata)},
        ${this.sql.json(record)},
        ${record.created_at}
      )
      on conflict (id)
      do update set
        action = excluded.action,
        metadata_json = excluded.metadata_json,
        payload_json = excluded.payload_json,
        created_at = excluded.created_at
    `;
        return record;
    }
    async findLatestIdByRunId(runId) {
        const rows = await this.sql `
      select id
      from workflow_audit_records
      where workflow_run_id = ${runId}
      order by created_at desc
      limit 1
    `;
        return rows[0]?.id ?? null;
    }
}
