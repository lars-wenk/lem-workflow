import { AppError } from "../../platform/errors/app-error.js";
import type { ThinkingRequestContract, ThinkingResultContract } from "./thinking-contracts.js";

export interface ThinkingClient {
  summarizeFrame(request: ThinkingRequestContract): Promise<ThinkingResultContract>;
  analyzeFrame(request: ThinkingRequestContract): Promise<ThinkingResultContract>;
  prepareStructure(request: ThinkingRequestContract): Promise<ThinkingResultContract>;
  getFrameInsights(request: ThinkingRequestContract): Promise<ThinkingResultContract>;
}

export class NullThinkingClient implements ThinkingClient {
  async summarizeFrame(): Promise<ThinkingResultContract> {
    throw this.createError();
  }

  async analyzeFrame(): Promise<ThinkingResultContract> {
    throw this.createError();
  }

  async prepareStructure(): Promise<ThinkingResultContract> {
    throw this.createError();
  }

  async getFrameInsights(): Promise<ThinkingResultContract> {
    throw this.createError();
  }

  private createError(): AppError {
    return new AppError({
      statusCode: 503,
      code: "thinking_not_configured",
      message: "lem-thinking integration is not configured."
    });
  }
}

export class HttpThinkingClient implements ThinkingClient {
  constructor(
    private readonly baseUrl: string,
    private readonly serviceToken: string | null
  ) {}

  async summarizeFrame(request: ThinkingRequestContract): Promise<ThinkingResultContract> {
    return this.post("/internal/thinking/summarize-frame", request);
  }

  async analyzeFrame(request: ThinkingRequestContract): Promise<ThinkingResultContract> {
    return this.post("/internal/thinking/analyze-frame", request);
  }

  async prepareStructure(request: ThinkingRequestContract): Promise<ThinkingResultContract> {
    return this.post("/internal/thinking/prepare-structure", request);
  }

  async getFrameInsights(request: ThinkingRequestContract): Promise<ThinkingResultContract> {
    return this.post("/internal/thinking/frame-insights", request);
  }

  private async post(
    path: string,
    body: ThinkingRequestContract
  ): Promise<ThinkingResultContract> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(this.serviceToken ? { Authorization: `Bearer ${this.serviceToken}` } : {})
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw await toThinkingAppError(response, "lem-thinking request failed.");
    }

    return (await response.json()) as ThinkingResultContract;
  }
}

async function toThinkingAppError(response: Response, fallbackMessage: string): Promise<AppError> {
  const details: Record<string, unknown> = {
    downstream_service: "lem-thinking",
    downstream_status: response.status
  };

  try {
    const payload = (await response.json()) as {
      error?: {
        code?: string;
        message?: string;
        details?: Record<string, unknown>;
      };
    };

    return new AppError({
      statusCode: response.status >= 500 ? 502 : response.status,
      code: payload.error?.code ?? "downstream_error",
      message: payload.error?.message ?? fallbackMessage,
      details: {
        ...details,
        ...(payload.error?.details ?? {})
      }
    });
  } catch {
    return new AppError({
      statusCode: response.status >= 500 ? 502 : response.status,
      code: "downstream_error",
      message: fallbackMessage,
      details
    });
  }
}
