import type { EnvConfig } from "../../../config/env.js";
import type { ApplicationServices } from "../application-services.js";
import { createMemoryServices } from "../memory/create-memory-services.js";

export async function createPostgresServices(
  env: EnvConfig
): Promise<Omit<ApplicationServices, "workflowService">> {
  return createMemoryServices(env);
}
