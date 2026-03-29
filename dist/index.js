import { buildApp } from "./app/build-app.js";
import { loadEnv } from "./config/env.js";
async function main() {
    const env = loadEnv();
    const app = await buildApp(env);
    try {
        await app.listen({ host: env.host, port: env.port });
        app.log.info(`lem-workflow listening on ${env.host}:${env.port}`);
    }
    catch (error) {
        app.log.error(error, "Failed to start lem-workflow.");
        process.exitCode = 1;
        await app.close();
    }
}
void main();
