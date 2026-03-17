import type { EnvConfig } from "../../config/env.js";
import { HttpThinkingClient, NullThinkingClient, type ThinkingClient } from "./thinking-client.js";

export function createThinkingClient(env: EnvConfig): ThinkingClient {
  if (env.thinkingBaseUrl === null) {
    return new NullThinkingClient();
  }

  return new HttpThinkingClient(env.thinkingBaseUrl, env.thinkingServiceToken);
}
