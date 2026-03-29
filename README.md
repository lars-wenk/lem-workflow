# LEM Workflow

`lem-workflow` is the durable workflow orchestration service for LEM.ONE.

Current implementation status:

- Fastify internal service scaffold
- workflow request and run contracts
- workflow type registry for Phase 2
- in-memory repositories
- PostgreSQL repositories with schema bootstrap
- mock runtime and real Temporal client seam
- Temporal worker bootstrap and initial activity exports

Planned next:

- real workflow/activity execution logic
- integration with `lem-thinking`

## Docker / VPS

### Files

- [Dockerfile](/Users/Q460346/Documents/Projects/ideas/lem-workflow/Dockerfile)
- [docker-compose.yml](/Users/Q460346/Documents/Projects/ideas/lem-workflow/docker-compose.yml)
- [.env.docker.example](/Users/Q460346/Documents/Projects/ideas/lem-workflow/.env.docker.example)

### Build

```bash
npm run build
docker build -t lem-workflow:latest .
```

### Compose

1. Copy `.env.docker.example` to `.env.docker`
2. Set `DATABASE_URL`, `TEMPORAL_ADDRESS`, `THINKING_BASE_URL`, `LEM_API_BASE_URL` and optional service tokens
3. Start the stack:

```bash
docker compose up -d --build
```

This compose file starts:

- `lem-workflow`: the HTTP app on port `3020`
- `lem-workflow-worker`: the Temporal worker process

### Recommended VPS topology

For production, run `lem-workflow` with:

- `PERSISTENCE_MODE=postgres`
- `TEMPORAL_MODE=temporal`

`memory` + `mock` is only suitable for local development.

### Subdomain recommendation

If `lem-workflow` is only called by other services on the same VPS, a dedicated public subdomain is not required.

Preferred setup:

- keep `lem-workflow` on the internal Docker/VPS network
- call it internally from `lem-api` using a service URL such as `http://lem-workflow:3020`
- do not expose port `3020` publicly unless you need direct operational access

Use a dedicated subdomain only if at least one of these is true:

- you want direct external access for operations or debugging
- you terminate TLS separately per service
- you want strict ingress isolation and service-specific routing at the edge

For the current LEM.ONE setup, internal-only service discovery on the VPS is the cleaner default.
