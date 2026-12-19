import type { RunConfig } from "@weave/protocol";
import { choosePlanningEngines, type EngineCandidate, type HistoryRead } from "../adaptive/index.ts";
import { codeReviewInspector, employeeInspector, engineOrderFor, loadEmployeeRegistry, prepareEmployees, recordEmployeeMemories, renderRoster, type Employee, type EmployeeRegistry, type OpenReviewTurn, type PreparedEmployees, type ReviewSubject } from "../employees/index.ts";
import type { PlannedTask } from "../planner/index.ts";
import { enginesFor } from "../run-plan/index.ts";
import type { InspectHarvest, PoolReport } from "../pool/index.ts";
import type { Ledger } from "../shared/index.ts";
import { buildSkillRegistry } from "../skills/index.ts";
import { chainFor, engineTurn } from "./planner-turn.ts";
import type { EmployeesOptions } from "./types.ts";

export interface EmployeeContext {
  readonly repoRoot: string;
  readonly weaveDir: string;
  readonly ledger: Ledger;
}

export async function loadRoster(options: EmployeesOptions, context: EmployeeContext): Promise<{ readonly registry: EmployeeRegistry; readonly roster: string }> {
  const registry = options.registry ?? await loadEmployeeRegistry({ projectRoot: context.repoRoot, userDir: options.userDir ?? null });
  for (const skipped of registry.skipped) context.ledger.append("error", { where: "employees.registry", message: `${skipped.sourcePath}: ${skipped.reason}` });
  return { registry, roster: renderRoster(registry.employees) };
}

export interface EmployeeSetupInput extends EmployeeContext {
  readonly registry: EmployeeRegistry;
  readonly tasks: readonly PlannedTask[];
  readonly configuredEngines: readonly string[];
  readonly history: () => Promise<HistoryRead>;
}

export async function employeeSetup(input: EmployeeSetupInput): Promise<PreparedEmployees<PlannedTask>> {
  const history = await input.history();
  return prepareEmployees({
    tasks: input.tasks, registry: input.registry, ledger: input.ledger, weaveDir: input.weaveDir,
    configuredEngines: input.configuredEngines, history: history.runs, skills: buildSkillRegistry([]),
  });
}

export function employeeRoutes(prepared: PreparedEmployees<PlannedTask>, routeOf: (taskId: string) => readonly string[]): ReadonlyMap<string, readonly string[]> {
  return new Map(prepared.tasks.map((task) => {
    const employee = prepared.employeesByTask.get(task.id);
    const order = routeOf(task.id);
    return [task.id, employee ? engineOrderFor(employee, order) : order];
  }));
}

export interface ReviewEngines {
  readonly config: RunConfig | undefined;
  readonly candidates: readonly EngineCandidate[];
}

function reviewTurnOpener(engines: ReviewEngines, ledger: Ledger): OpenReviewTurn {
  const chain = chainFor(choosePlanningEngines(engines.candidates).reviewerId, enginesFor(engines.config));
  return (cwd) => engineTurn({ messageTaskId: null, cwd, ledger, chain, config: engines.config });
}

export function withEmployeeVerification(prepared: PreparedEmployees<PlannedTask>, context: EmployeeContext, next: InspectHarvest | undefined): InspectHarvest {
  const { repoRoot, weaveDir, ledger } = context;
  return employeeInspector({ employeesByTask: prepared.employeesByTask, ledger, repoRoot, weaveDir, ...(next ? { next } : {}) });
}

export const CONTRACT_EDITOR_SUBJECT: ReviewSubject = { employeeId: null, name: "the contract editor", policy: "always" };

export interface CodeReviewSetup {
  readonly reviewer: () => Employee | null;
  readonly subjectOf: (taskId: string) => ReviewSubject;
  readonly engines: ReviewEngines;
  readonly ledger: Ledger;
}

export function withCodeReview(setup: CodeReviewSetup, next: InspectHarvest | undefined): InspectHarvest {
  const openTurn = reviewTurnOpener(setup.engines, setup.ledger);
  return codeReviewInspector({ reviewer: setup.reviewer, subjectOf: setup.subjectOf, openTurn, ledger: setup.ledger, ...(next ? { next } : {}) });
}

export function rememberRun(prepared: PreparedEmployees<PlannedTask>, report: PoolReport, context: EmployeeContext): Promise<void> {
  return recordEmployeeMemories({
    report, titles: new Map(prepared.tasks.map((task) => [task.id, task.title])), employeesByTask: prepared.employeesByTask,
    weaveDir: context.weaveDir, ledger: context.ledger, now: new Date(),
  });
}
