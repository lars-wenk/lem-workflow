import type { EnvConfig } from "../../../config/env.js";
import type { PersistenceServices } from "../application-services.js";
import postgres from "postgres";
import { ConsoleWorkflowEventPublisher } from "../../../modules/workflows/infrastructure/in-memory/console-workflow-event-publisher.js";
import { PostgresWorkflowRequestRepository } from "../../../modules/workflows/infrastructure/postgres/postgres-workflow-request-repository.js";
import { PostgresWorkflowRunRepository } from "../../../modules/workflows/infrastructure/postgres/postgres-workflow-run-repository.js";
import { PostgresWorkflowResultRepository } from "../../../modules/workflows/infrastructure/postgres/postgres-workflow-result-repository.js";
import { PostgresWorkflowReviewDecisionRepository } from "../../../modules/workflows/infrastructure/postgres/postgres-workflow-review-decision-repository.js";
import { PostgresWorkflowAuditRepository } from "../../../modules/workflows/infrastructure/postgres/postgres-workflow-audit-repository.js";
import { createWorkflowRuntime } from "../create-workflow-runtime.js";
import { ensureWorkflowSchema } from "./ensure-workflow-schema.js";

export async function createPostgresServices(
  env: EnvConfig
): Promise<PersistenceServices> {
  if (env.databaseUrl === null) {
    throw new Error("DATABASE_URL is required when PERSISTENCE_MODE=postgres.");
  }

  const sql = postgres(env.databaseUrl, {
    max: 5
  });

  await ensureWorkflowSchema(sql);

  return {
    workflowRequestRepository: new PostgresWorkflowRequestRepository(sql),
    workflowRunRepository: new PostgresWorkflowRunRepository(sql),
    workflowResultRepository: new PostgresWorkflowResultRepository(sql),
    workflowReviewDecisionRepository: new PostgresWorkflowReviewDecisionRepository(sql),
    workflowAuditRepository: new PostgresWorkflowAuditRepository(sql),
    workflowEventPublisher: new ConsoleWorkflowEventPublisher(),
    workflowRuntime: createWorkflowRuntime(env)
  };
}
