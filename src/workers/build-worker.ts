import { NativeConnection, Worker } from "@temporalio/worker";
import { fileURLToPath } from "node:url";
import type { EnvConfig } from "../config/env.js";
import { createApplicationServices } from "../platform/persistence/create-application-services.js";
import { createWorkflowActivities } from "../activities/create-workflow-activities.js";

export async function buildWorker(env: EnvConfig): Promise<Worker> {
  if (env.temporalMode !== "temporal") {
    throw new Error("Temporal workers require TEMPORAL_MODE=temporal.");
  }

  const services = await createApplicationServices(env);
  const activities = createWorkflowActivities(services);
  const connection = await NativeConnection.connect({
    address: env.temporalAddress
  });

  return Worker.create({
    workflowsPath: fileURLToPath(new URL("../workflows/definitions/index.js", import.meta.url)),
    activities,
    taskQueue: env.temporalTaskQueue,
    connection
  });
}
