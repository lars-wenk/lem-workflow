import { buildWorker } from "./workers/build-worker.js";
import { loadEnv } from "./config/env.js";

async function main(): Promise<void> {
  const env = loadEnv();
  const worker = await buildWorker(env);

  await worker.run();
}

void main();
