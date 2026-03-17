import "dotenv/config";

export type EnvConfig = {
  nodeEnv: string;
  host: string;
  port: number;
  appBaseUrl: string;
  persistenceMode: "memory" | "postgres";
  databaseUrl: string | null;
  temporalMode: "mock" | "temporal";
  temporalAddress: string;
  temporalNamespace: string;
  temporalTaskQueue: string;
  thinkingBaseUrl: string | null;
  thinkingServiceToken: string | null;
  lemApiBaseUrl: string | null;
  lemApiServiceToken: string | null;
};

function parseNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function loadEnv(): EnvConfig {
  return {
    nodeEnv: process.env.NODE_ENV ?? "development",
    host: process.env.HOST ?? "0.0.0.0",
    port: parseNumber(process.env.PORT, 3020),
    appBaseUrl: process.env.APP_BASE_URL ?? "http://localhost:3020",
    persistenceMode: process.env.PERSISTENCE_MODE === "postgres" ? "postgres" : "memory",
    databaseUrl: process.env.DATABASE_URL ?? null,
    temporalMode: process.env.TEMPORAL_MODE === "temporal" ? "temporal" : "mock",
    temporalAddress: process.env.TEMPORAL_ADDRESS ?? "localhost:7233",
    temporalNamespace: process.env.TEMPORAL_NAMESPACE ?? "default",
    temporalTaskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "workflow-control",
    thinkingBaseUrl: process.env.THINKING_BASE_URL ?? null,
    thinkingServiceToken: process.env.THINKING_SERVICE_TOKEN ?? null,
    lemApiBaseUrl: process.env.LEM_API_BASE_URL ?? null,
    lemApiServiceToken: process.env.LEM_API_SERVICE_TOKEN ?? null
  };
}
