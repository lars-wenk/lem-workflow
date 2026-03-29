export class InMemoryWorkflowRequestRepository {
    requests = new Map();
    requestsByIdempotencyKey = new Map();
    async save(request) {
        this.requests.set(request.id, request);
        this.requestsByIdempotencyKey.set(request.idempotency_key, request);
        return request;
    }
    async findById(requestId) {
        return this.requests.get(requestId) ?? null;
    }
    async findByIdempotencyKey(idempotencyKey) {
        return this.requestsByIdempotencyKey.get(idempotencyKey) ?? null;
    }
}
