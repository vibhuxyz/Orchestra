# Employees

The product split between personas, employees, skills, and plugins is [PRODUCT](PRODUCT.md). This file is the employee config and what a team run does with it.

Built as Phase 6 (commit `95580cf`). The desktop Employees screen is part of the current app, not a later phase.

An employee is a **configuration**, not a class: identity, responsibilities, skills, rules, memory,
permissions, capabilities, engine policy and verification policy. Weave assigns each planned task to
the employee that fits it, runs the task inside that employee's permissions, checks the work against
that employee's verification policy, has the Reviewer read the diff, and remembers what the employee learned.

Code: `packages/core/src/employees/`. Enable it with `planAndRun({ employees: {} })`.

## Where employees come from

| Source | Location | Precedence |
|---|---|---|
| project | `.weave/employees/*.yaml`, `*.yml`, `*.json` | highest |
| user | `employees.userDir` passed to `planAndRun` | middle |
| built-in | `backend-engineer`, `frontend-engineer`, `database-engineer`, `devops-engineer`, `qa-engineer`, `security-engineer`, `ai-engineer`, `system-designer`, `reviewer` | lowest |

A project file with the same `id` as a built-in replaces it. `extends: <id>` inherits every field
and overrides only the ones you write (maps merge; lists replace). `id: backend-engineer` with
`extends: backend-engineer` edits the built-in in place. Invalid files, duplicate ids, `extends`
cycles and symlinks that leave the directory are skipped and reported as `error` events in the run
ledger. Nothing is dropped silently.

The desktop server calls `loadEmployeeRegistry({ projectRoot })` and does not pass `employees.userDir`. On the Employees screen the list is project files plus the nine built-ins until a project is open, then the project registry. Customize writes a project file that replaces the built-in and keeps the same id. Reset deletes that file. Skills on the form are a checklist of discovered `SKILL.md` skills, plus names already saved on the employee that discovery does not know.

A persona is not an employee. Personas are how an engine replies. They are documented in [PRODUCT](PRODUCT.md).

## Built-in employees

| id | Hire for | Writes | Code review |
|---|---|---|---|
| `backend-engineer` | API endpoints, services, integrations | any path | risky changes |
| `frontend-engineer` | UI, client state, accessibility | any path | risky changes |
| `database-engineer` | schema, migrations, queries, indexes | migrations, ORM, `*.sql`, `*.repo.ts` | every change |
| `devops-engineer` | CI, containers, infra, release prep (never deploys) | CI, Docker, infra, deploy, scripts | risky changes |
| `qa-engineer` | unit, integration and e2e tests | test files and fixtures | risky changes |
| `security-engineer` | auth, input validation, secrets | any path, no network | every change |
| `ai-engineer` | LLM calls, prompts, structured output, retrieval, evals | any path | every change |
| `system-designer` | architecture, module boundaries, contracts, design docs | `docs/**`, `*.md`, contracts, `types.ts`, `schema.ts` | risky changes |
| `reviewer` | reviews other employees' diffs; never builds | nothing | — |

Instruction text for backend, frontend, database, devops, AI and reviewer comes from
`packages/core/src/agents/`. QA, security and system designer carry their own text. Two builtin
skills back the newer roles: `system-design` and `deployment` (DevOps). `ai-features` and the
`principle-*` skills come from the skill library, not from core.

## Format

```yaml
id: senior-backend-engineer          # kebab-case, unique
name: Senior Backend Engineer
description: Owns the payments API.  # optional
extends: backend-engineer            # optional

responsibilities:                    # matched against task text to assign work
  - API development
  - backend architecture
skills: [typescript, nodejs, postgres]
rules:
  - Money is integer paise, never float.
instructions: |
  Free-form markdown given to the employee on every task.

permissions:
  filesystem:
    read: ["**/*"]                   # shown to the employee; not enforced yet
    write:                           # enforced: tasks outside this are never assigned
      - "apps/api/**"
  deployment: { allowed: false }     # enforced: deploy commands are rejected
  network: { allowed: true }         # enforced when false: curl, git push, npm install…
  git: { commit: false }             # enforced when false

capabilities: [browser]              # engine capabilities this employee needs
engines:
  preferred: [codex]                 # tried first
  allowed: [codex, claude-code]      # anything else is never used

verification:
  required: [typecheck, tests]       # must exist in the project and pass
  preferred: [lint]                  # must pass when the project has them
  review: risky                      # always | risky | off (default risky); see Code review

memory:
  enabled: true
  maxEntries: 200                    # older entries are compacted away
  recallCount: 8                     # entries recalled into each prompt
```

The file format is a strict subset of YAML: maps, lists, inline `[a, b]` lists, quoted and plain
scalars, `|` blocks and comments. Anchors, flow maps and lists of maps are rejected with a line
number. Quote globs that start with `*`. JSON files with the same fields also work.

## What happens on a run

1. **Planner.** The roster is added to the planner prompt, and a task may name an `employee`.
2. **Assignment.** A task goes to the employee the plan named, if its permissions allow it.
   Otherwise the resolver scores every employee on component match, responsibilities, skills, a
   write scope that fits exactly, and past success (5 tasks or more). An employee whose write
   permission does not cover the task, or none of whose allowed engines is configured, is never
   chosen. If the best score is under 2, the task stays unassigned. Logged as `employee.assigned`.
3. **Compilation.** The task gets the employee's write scope as `allowedPaths` (when it had none) and
   its permissions as `TaskContract.policy`, which the runner enforces.
4. **Engine policy.** `allowed` filters the fallback chain, including an adaptive route, and
   `preferred` goes first.
5. **Prompt.** The employee brief (`<employee>`) and recalled memories (`<employee-memory>`) come
   before the coordination briefing. Both are bounded and escaped.
6. **Verification.** After the task finishes, its worktree runs the required and preferred rungs.
   A failure fails the task before merge. Logged as `employee.verified`.
7. **Code review.** When the checks pass and the review policy asks for it, the Reviewer reads
   the task's diff and approves or blocks it. A block fails the task before merge. Logged as
   `employee.reviewed`. See below.
8. **Memory.** The outcome, plus any `taskNotes` decisions and discoveries, is appended to
   `.weave/employee-memory/<id>.ndjson`. Logged as `employee.memory.recorded`.

## Code review

The Reviewer is the employee whose `capabilities` include `code-review`. The built-in `reviewer`
has it; a project file with the same id (keeping that capability) replaces its instructions and
rules. The resolver never assigns it a task, and the planner roster leaves it out.

**When a review runs.** After the task's own checks pass, on the diff between the task's base commit
and the commit its work was harvested into. Which jobs are reviewed:

| Job | Policy used |
|---|---|
| Task with an employee | that employee's `verification.review` |
| Task no employee fits, including the quick-start task of a progressive run | `risky` |
| Contract edit (`contract-v<n>`) | `always` |
| Merge-conflict fix, solo chat, background agents | not reviewed |

`always` reviews every change. `risky` reviews a change that touches more than 8 files, or a path
under `auth/`, `security/`, `payment(s)/`, `billing/`, `migration(s)/`, `.github/`, `infra/`,
`deploy/`, a `Dockerfile` or a `*.sql` file. `off` never reviews. A task that committed nothing is
not reviewed. Review needs employees on (`employees: {}`); without a registry there is no Reviewer.

**Who reviews.** One fresh engine session per review, with no tools. The engine is the plan
reviewer's choice: the first engine other than the planner's that can plan, else the planner's,
then the run's fallback engines. Its messages are not shown in the run view.

**What it sees.** The Reviewer's instructions and rules, the task prompt (4 KB, head and tail),
up to 40 changed files, and the diff (60 KB, head and tail; the prompt says how much was cut and not
to block on unseen code). The task, file list and diff are wrapped in tags and treated as data.

**What it answers.** Only JSON: `{"verdict":"approve"|"block","findings":[{"severity":"blocking"|"minor","file","scenario"}]}`,
at most 20 findings. `block` needs a blocking finding and `approve` may not have one. An invalid
reply gets one repair prompt.

**Outcome.**

- `approved` — the task goes on to merge. Minor findings are recorded.
- `blocked` — the task fails with `Reviewer blocked the change: [blocking] <file>: <scenario>; …`.
- `unreviewed` — the engine failed or replied invalidly twice. The task is **not** blocked.

`employee.reviewed` carries `taskId`, `employeeId` (null when no employee did the work),
`reviewerId`, `outcome`, `findings` and a 2 KB `detail`. The desktop lane shows "review approved
by …", "review blocked by …: N blocking findings" or "not reviewed", with the detail on hover. The
employee editor sets the policy under **Verification before merge → Code review by the reviewer**.

A review that is already running is not stopped when the run is cancelled; it finishes first.
