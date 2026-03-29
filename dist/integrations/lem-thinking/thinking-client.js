import { AppError } from "../../platform/errors/app-error.js";
export class NullThinkingClient {
    async summarizeFrame() {
        throw this.createError();
    }
    async analyzeFrame() {
        throw this.createError();
    }
    async prepareStructure() {
        throw this.createError();
    }
    async getFrameInsights() {
        throw this.createError();
    }
    createError() {
        return new AppError({
            statusCode: 503,
            code: "thinking_not_configured",
            message: "lem-thinking integration is not configured."
        });
    }
}
export class HttpThinkingClient {
    baseUrl;
    serviceToken;
    constructor(baseUrl, serviceToken) {
        this.baseUrl = baseUrl;
        this.serviceToken = serviceToken;
    }
    async summarizeFrame(request) {
        return this.post("/internal/thinking/summarize-frame", request);
    }
    async analyzeFrame(request) {
        return this.post("/internal/thinking/analyze-frame", request);
    }
    async prepareStructure(request) {
        return this.post("/internal/thinking/prepare-structure", request);
    }
    async getFrameInsights(request) {
        return this.post("/internal/thinking/frame-insights", request);
    }
    async post(path, body) {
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
        return (await response.json());
    }
}
async function toThinkingAppError(response, fallbackMessage) {
    const details = {
        downstream_service: "lem-thinking",
        downstream_status: response.status
    };
    try {
        const payload = (await response.json());
        return new AppError({
            statusCode: response.status >= 500 ? 502 : response.status,
            code: payload.error?.code ?? "downstream_error",
            message: payload.error?.message ?? fallbackMessage,
            details: {
                ...details,
                ...(payload.error?.details ?? {})
            }
        });
    }
    catch {
        return new AppError({
            statusCode: response.status >= 500 ? 502 : response.status,
            code: "downstream_error",
            message: fallbackMessage,
            details
        });
    }
}
