import type { Sql } from "postgres";

export async function ensureWorkflowSchema(sql: Sql): Promise<void> {
  await sql`
    create table if not exists workflow_requests (
      id text primary key,
      workflow_type text not null,
      organization_id text not null,
      team_id text,
      canvas_id text not null,
      scope_type text not null,
      requested_action text not null,
      initiated_by_user_id text not null,
      request_correlation_id text not null,
      idempotency_key text not null unique,
      requested_at timestamptz not null,
      payload_json jsonb not null,
      created_at timestamptz not null default now()
    )
  `;

  await sql`
    create table if not exists workflow_runs (
      id text primary key,
      workflow_request_id text not null references workflow_requests(id) on delete cascade,
      workflow_type text not null,
      temporal_workflow_id text not null unique,
      temporal_run_id text,
      status text not null,
      started_at timestamptz,
      updated_at timestamptz not null,
      completed_at timestamptz,
      current_step text,
      retry_count integer not null default 0,
      failure_code text,
      failure_message text,
      payload_json jsonb not null
    )
  `;

  await sql`
    create table if not exists workflow_results (
      id text primary key,
      workflow_run_id text not null references workflow_runs(id) on delete cascade,
      result_kind text not null,
      version integer not null,
      review_state text not null,
      result_payload_json jsonb not null,
      payload_json jsonb not null,
      created_at timestamptz not null
    )
  `;

  await sql`
    create table if not exists workflow_audit_records (
      id text primary key,
      workflow_run_id text not null references workflow_runs(id) on delete cascade,
      organization_id text not null,
      team_id text,
      canvas_id text not null,
      actor_user_id text not null,
      action text not null,
      reference_type text not null,
      reference_id text not null,
      metadata_json jsonb not null,
      payload_json jsonb not null,
      created_at timestamptz not null
    )
  `;

  await sql`
    create table if not exists workflow_review_decisions (
      id text primary key,
      workflow_run_id text not null references workflow_runs(id) on delete cascade,
      workflow_result_id text not null references workflow_results(id) on delete cascade,
      decision text not null,
      decided_by_user_id text not null,
      decided_at timestamptz not null,
      comment text,
      payload_json jsonb not null
    )
  `;

  await sql`
    create table if not exists workflow_step_records (
      id text primary key,
      workflow_run_id text not null references workflow_runs(id) on delete cascade,
      step_name text not null,
      step_kind text not null,
      attempt_number integer not null,
      status text not null,
      started_at timestamptz not null,
      completed_at timestamptz,
      duration_ms integer,
      payload_json jsonb not null
    )
  `;

  await sql`
    create index if not exists workflow_requests_org_requested_idx
    on workflow_requests (organization_id, requested_at desc)
  `;
  await sql`
    create index if not exists workflow_runs_request_status_idx
    on workflow_runs (workflow_request_id, status, updated_at desc)
  `;
  await sql`
    create index if not exists workflow_results_run_created_idx
    on workflow_results (workflow_run_id, created_at desc)
  `;
  await sql`
    create index if not exists workflow_audit_run_created_idx
    on workflow_audit_records (workflow_run_id, created_at desc)
  `;
  await sql`
    create index if not exists workflow_review_run_decided_idx
    on workflow_review_decisions (workflow_run_id, decided_at desc)
  `;
}
