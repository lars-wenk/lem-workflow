import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
export async function registerPlugins(input) {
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
