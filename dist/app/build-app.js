import Fastify from "fastify";
import { loadEnv } from "../config/env.js";
import { registerPlugins } from "./register-plugins.js";
import { registerRoutes } from "./register-routes.js";
import { registerErrorHandler } from "../platform/errors/error-handler.js";
import { createApplicationServices } from "../platform/persistence/create-application-services.js";
export async function buildApp(env = loadEnv(), servicesOverride) {
    const app = Fastify({
        logger: {
            level: env.nodeEnv === "development" ? "debug" : "info"
        }
    });
    const services = servicesOverride ?? await createApplicationServices(env);
    await registerPlugins({ app, env });
    registerErrorHandler(app);
    await registerRoutes({ app, services });
    return app;
}
