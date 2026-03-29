import { HttpLemApiApplyClient, NullLemApiApplyClient } from "./apply-client.js";
export function createLemApiApplyClient(env) {
    if (env.lemApiBaseUrl === null) {
        return new NullLemApiApplyClient();
    }
    return new HttpLemApiApplyClient(env.lemApiBaseUrl, env.lemApiServiceToken);
}
