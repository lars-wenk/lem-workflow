import { AppError } from "../../platform/errors/app-error.js";

export type AlignmentApplyInput = {
  canvas_id: string;
  initiated_by_user_id: string;
  workflow_run_id: string;
  workflow_result_id: string;
  proposed_positions: Array<{
    node_id: string;
    position: {
      x: number;
      y: number;
    };
  }>;
};

export type AlignmentApplyResult = {
  canvas_id: string;
  workflow_run_id: string;
  workflow_result_id: string;
  applied_node_count: number;
  updated_at: string;
};

export type GroupingApplyInput = {
  canvas_id: string;
  initiated_by_user_id: string;
  workflow_run_id: string;
  workflow_result_id: string;
  frames_to_create: Array<{
    title: string;
    description?: string;
    position: { x: number; y: number };
    size: { width: number; height: number };
    node_positions: Array<{
      node_id: string;
      position: { x: number; y: number };
    }>;
  }>;
};

export type GroupingApplyResult = {
  canvas_id: string;
  workflow_run_id: string;
  workflow_result_id: string;
  created_frame_ids: string[];
  applied_node_count: number;
  updated_at: string;
};

export interface LemApiApplyClient {
  applyAlignmentResult(input: AlignmentApplyInput): Promise<AlignmentApplyResult>;
  applyStructureResult(input: GroupingApplyInput): Promise<GroupingApplyResult>;
  applyClusterResult(input: GroupingApplyInput): Promise<GroupingApplyResult>;
}

export class NullLemApiApplyClient implements LemApiApplyClient {
  async applyAlignmentResult(): Promise<AlignmentApplyResult> {
    throw new AppError({
      statusCode: 503,
      code: "lem_api_not_configured",
      message: "LEM API integration is not configured."
    });
  }

  async applyStructureResult(): Promise<GroupingApplyResult> {
    throw new AppError({
      statusCode: 503,
      code: "lem_api_not_configured",
      message: "LEM API integration is not configured."
    });
  }

  async applyClusterResult(): Promise<GroupingApplyResult> {
    throw new AppError({
      statusCode: 503,
      code: "lem_api_not_configured",
      message: "LEM API integration is not configured."
    });
  }
}

export class HttpLemApiApplyClient implements LemApiApplyClient {
  constructor(
    private readonly baseUrl: string,
    private readonly serviceToken: string | null
  ) {}

  async applyAlignmentResult(input: AlignmentApplyInput): Promise<AlignmentApplyResult> {
    const response = await fetch(
      `${this.baseUrl.replace(/\/$/, "")}/internal/workflow-apply/alignment`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.serviceToken ? { Authorization: `Bearer ${this.serviceToken}` } : {})
        },
        body: JSON.stringify(input)
      }
    );

    if (!response.ok) {
      throw await toAppError(response, "LEM API workflow apply request failed.");
    }

    return (await response.json()) as AlignmentApplyResult;
  }

  async applyStructureResult(input: GroupingApplyInput): Promise<GroupingApplyResult> {
    return this.post("/internal/workflow-apply/structure", input);
  }

  async applyClusterResult(input: GroupingApplyInput): Promise<GroupingApplyResult> {
    return this.post("/internal/workflow-apply/cluster", input);
  }

  private async post<T>(path: string, input: object): Promise<T> {
    const response = await fetch(
      `${this.baseUrl.replace(/\/$/, "")}${path}`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.serviceToken ? { Authorization: `Bearer ${this.serviceToken}` } : {})
        },
        body: JSON.stringify(input)
      }
    );

    if (!response.ok) {
      throw await toAppError(response, "LEM API workflow apply request failed.");
    }

    return (await response.json()) as T;
  }
}

async function toAppError(response: Response, fallbackMessage: string): Promise<AppError> {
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
      code: payload.error?.code ?? "lem_api_apply_failed",
      message: payload.error?.message ?? fallbackMessage,
      details: payload.error?.details
    });
  } catch {
    return new AppError({
      statusCode: response.status >= 500 ? 502 : response.status,
      code: "lem_api_apply_failed",
      message: fallbackMessage
    });
  }
}
