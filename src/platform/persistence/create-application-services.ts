import type { EnvConfig } from "../../config/env.js";
import { createLemApiApplyClient } from "../../integrations/lem-api/create-apply-client.js";
import { createThinkingClient } from "../../integrations/lem-thinking/create-thinking-client.js";
import { createWorkflowService } from "../../modules/workflows/application/create-workflow-service.js";
import type { ApplicationServices } from "./application-services.js";
import { createMemoryServices } from "./memory/create-memory-services.js";
import { createPostgresServices } from "./postgres/create-postgres-services.js";

export async function createApplicationServices(env: EnvConfig): Promise<ApplicationServices> {
  const persistenceServices = env.persistenceMode === "postgres"
    ? await createPostgresServices(env)
    : createMemoryServices(env);
  const thinkingClient = createThinkingClient(env);
  const lemApiApplyClient = createLemApiApplyClient(env);

  return {
    ...persistenceServices,
    thinkingClient,
    lemApiApplyClient,
    workflowService: createWorkflowService(persistenceServices, lemApiApplyClient)
  };
}
