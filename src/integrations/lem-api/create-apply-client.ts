import type { EnvConfig } from "../../config/env.js";
import {
  HttpLemApiApplyClient,
  NullLemApiApplyClient,
  type LemApiApplyClient
} from "./apply-client.js";

export function createLemApiApplyClient(env: EnvConfig): LemApiApplyClient {
  if (env.lemApiBaseUrl === null) {
    return new NullLemApiApplyClient();
  }

  return new HttpLemApiApplyClient(env.lemApiBaseUrl, env.lemApiServiceToken);
}
