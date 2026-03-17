import type { EnvConfig } from "../../config/env.js";
import { createWorkflowService } from "../../modules/workflows/application/create-workflow-service.js";
import type { ApplicationServices } from "./application-services.js";
import { createMemoryServices } from "./memory/create-memory-services.js";
import { createPostgresServices } from "./postgres/create-postgres-services.js";

export async function createApplicationServices(env: EnvConfig): Promise<ApplicationServices> {
  const persistenceServices = env.persistenceMode === "postgres"
    ? await createPostgresServices(env)
    : createMemoryServices(env);

  return {
    workflowService: createWorkflowService(persistenceServices),
    ...persistenceServices
  };
}
