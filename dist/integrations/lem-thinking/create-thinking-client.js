import { HttpThinkingClient, NullThinkingClient } from "./thinking-client.js";
export function createThinkingClient(env) {
    if (env.thinkingBaseUrl === null) {
        return new NullThinkingClient();
    }
    return new HttpThinkingClient(env.thinkingBaseUrl, env.thinkingServiceToken);
}
