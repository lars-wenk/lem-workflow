import type { FastifyInstance } from "fastify";
import healthRoutes from "../modules/health/routes/health-routes.js";
import workflowRoutes from "../modules/workflows/routes/workflow-routes.js";
import type { ApplicationServices } from "../platform/persistence/application-services.js";

type RegisterRoutesInput = {
  app: FastifyInstance;
  services: ApplicationServices;
};

export async function registerRoutes(input: RegisterRoutesInput): Promise<void> {
  const { app, services } = input;

  await app.register(healthRoutes, {
    prefix: "/internal"
  });
  await app.register(workflowRoutes, {
    prefix: "/internal/workflows",
    workflowService: services.workflowService
  });
}
