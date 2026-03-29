import healthRoutes from "../modules/health/routes/health-routes.js";
import workflowRoutes from "../modules/workflows/routes/workflow-routes.js";
export async function registerRoutes(input) {
    const { app, services } = input;
    await app.register(healthRoutes, {
        prefix: "/internal"
    });
    await app.register(workflowRoutes, {
        prefix: "/internal/workflows",
        workflowService: services.workflowService
    });
}
