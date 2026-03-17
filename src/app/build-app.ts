import Fastify, { type FastifyInstance } from "fastify";
import { type EnvConfig, loadEnv } from "../config/env.js";
import { registerPlugins } from "./register-plugins.js";
import { registerRoutes } from "./register-routes.js";
import { registerErrorHandler } from "../platform/errors/error-handler.js";
import { createApplicationServices } from "../platform/persistence/create-application-services.js";

export async function buildApp(env: EnvConfig = loadEnv()): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.nodeEnv === "development" ? "debug" : "info"
    }
  });

  const services = await createApplicationServices(env);

  await registerPlugins({ app, env });
  await registerRoutes({ app, services });
  registerErrorHandler(app);

  return app;
}
