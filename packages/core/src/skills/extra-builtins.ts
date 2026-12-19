import type { BuiltinSkill } from "../builtin-skills/index.ts";

export const nodeSkill: BuiltinSkill = {
  name: "node",
  description: "Server and CLI code running on Node.js.",
  body:
    "Use `node:` imports for built-ins. Never block the event loop with sync I/O in a request path. " +
    "Pass an AbortSignal and a timeout to every outbound call, stream large files instead of reading them whole, " +
    "and handle SIGTERM by finishing in-flight work before exit.",
};

export const postgresSkill: BuiltinSkill = {
  name: "postgres",
  description: "Queries, schema and migrations on PostgreSQL.",
  body:
    "Use parameterised queries only. Keep transactions short and never make a network call inside one. " +
    "Index every foreign key and every hot WHERE + ORDER BY. Create indexes CONCURRENTLY on tables with data, " +
    "store money as bigint minor units or numeric, and use timestamptz in UTC.",
};

export const systemDesignSkill: BuiltinSkill = {
  name: "system-design",
  description: "Deciding module boundaries, data flow and contracts before building.",
  body:
    "Start from the load, data size and change rate the task states; do not design for numbers nobody gave. " +
    "Draw the data flow, name each boundary and its contract, and keep dependencies pointing one way. " +
    "Write the decision, the rejected options and the number that decided it. Prefer one simple service over many until a measured limit says otherwise.",
};

export const deploymentSkill: BuiltinSkill = {
  name: "deployment",
  description: "Preparing safe, repeatable releases and rollbacks.",
  body:
    "Make every release repeatable from CI with pinned tool and image versions. Ship behind health checks (/healthz, /readyz) and graceful shutdown. " +
    "Run schema changes as expand, backfill, switch, contract across separate deploys. Every release has a written rollback step. " +
    "Prepare deployments; a person runs them.",
};
