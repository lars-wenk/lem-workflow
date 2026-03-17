import fp from "fastify-plugin";
import type { FastifyPluginAsync } from "fastify";

const healthRoutes: FastifyPluginAsync = async (app): Promise<void> => {
  app.get("/health", async () => ({
    ok: true,
    service: "lem-workflow"
  }));
};

export default fp(healthRoutes);
