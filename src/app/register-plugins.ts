import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import type { EnvConfig } from "../config/env.js";

type RegisterPluginsInput = {
  app: FastifyInstance;
  env: EnvConfig;
};

export async function registerPlugins(input: RegisterPluginsInput): Promise<void> {
  const { app, env } = input;

  await app.register(cors, {
    origin: true
  });
  await app.register(sensible);
  await app.register(swagger, {
    openapi: {
      info: {
        title: "LEM Workflow Internal API",
        version: "0.1.0"
      },
      servers: [{ url: env.appBaseUrl }]
    }
  });
  await app.register(swaggerUi, {
    routePrefix: "/docs"
  });
}
