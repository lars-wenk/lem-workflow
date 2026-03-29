import { AppError } from "../../platform/errors/app-error.js";
export class NullLemApiApplyClient {
    async applyAlignmentResult() {
        throw new AppError({
            statusCode: 503,
            code: "lem_api_not_configured",
            message: "LEM API integration is not configured."
        });
    }
    async applyStructureResult() {
        throw new AppError({
            statusCode: 503,
            code: "lem_api_not_configured",
            message: "LEM API integration is not configured."
        });
    }
    async applyClusterResult() {
        throw new AppError({
            statusCode: 503,
            code: "lem_api_not_configured",
            message: "LEM API integration is not configured."
        });
    }
}
export class HttpLemApiApplyClient {
    baseUrl;
    serviceToken;
    constructor(baseUrl, serviceToken) {
        this.baseUrl = baseUrl;
        this.serviceToken = serviceToken;
    }
    async applyAlignmentResult(input) {
        const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}/internal/workflow-apply/alignment`, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                ...(this.serviceToken ? { Authorization: `Bearer ${this.serviceToken}` } : {})
            },
            body: JSON.stringify(input)
        });
        if (!response.ok) {
            throw await toAppError(response, "LEM API workflow apply request failed.");
        }
        return (await response.json());
    }
    async applyStructureResult(input) {
        return this.post("/internal/workflow-apply/structure", input);
    }
    async applyClusterResult(input) {
        return this.post("/internal/workflow-apply/cluster", input);
    }
    async post(path, input) {
        const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}${path}`, {
            method: "POST",
            headers: {
                "content-type": "application/json",
                ...(this.serviceToken ? { Authorization: `Bearer ${this.serviceToken}` } : {})
            },
            body: JSON.stringify(input)
        });
        if (!response.ok) {
            throw await toAppError(response, "LEM API workflow apply request failed.");
        }
        return (await response.json());
    }
}
async function toAppError(response, fallbackMessage) {
    try {
        const payload = (await response.json());
        return new AppError({
            statusCode: response.status >= 500 ? 502 : response.status,
            code: payload.error?.code ?? "lem_api_apply_failed",
            message: payload.error?.message ?? fallbackMessage,
            details: payload.error?.details
        });
    }
    catch {
        return new AppError({
            statusCode: response.status >= 500 ? 502 : response.status,
            code: "lem_api_apply_failed",
            message: fallbackMessage
        });
    }
}
