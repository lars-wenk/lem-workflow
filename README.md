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
