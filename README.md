# LEM Workflow

`lem-workflow` is the durable workflow orchestration service for LEM.ONE.

Current implementation status:

- Fastify internal service scaffold
- workflow request and run contracts
- workflow type registry for Phase 2
- in-memory repositories
- mock workflow runtime with Temporal seam

Planned next:

- PostgreSQL persistence
- Temporal client and worker integration
- real workflow/activity definitions
- integration with `lem-thinking`
