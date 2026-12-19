import type { HarvestInspection, InspectHarvest } from "../../pool/index.ts";
import type { Ledger } from "../../shared/index.ts";
import type { Employee, VerificationPolicy } from "../model/index.ts";
import { againstBaseline } from "./against-baseline.ts";
import { createBaselineCheck, type BaselineCheck } from "./baseline.ts";
import { verifyEmployeeWork, type WorkVerification } from "./verify-work.ts";

export interface InspectorInput {
  readonly employeesByTask: ReadonlyMap<string, Employee>;
  readonly ledger: Ledger;
  readonly repoRoot: string;
  readonly weaveDir: string;
  readonly next?: InspectHarvest;
}

async function judgedWork(harvest: HarvestInspection, policy: VerificationPolicy, baseline: BaselineCheck): Promise<WorkVerification> {
  const verified = await verifyEmployeeWork(harvest.worktreePath, policy);
  if (verified.ok) return verified;
  const failedRungs = verified.checks.filter((check) => !check.ok).map((check) => check.rung);
  return againstBaseline(verified, await baseline(harvest.baseCommit, failedRungs));
}

export function employeeInspector(input: InspectorInput): InspectHarvest {
  const baseline = createBaselineCheck(input);
  return async (harvest) => {
    const earlier = input.next ? await input.next(harvest) : null;
    if (earlier) return earlier;
    const employee = input.employeesByTask.get(harvest.task.id);
    const policy = employee?.verification;
    if (!employee || !policy || policy.required.length + policy.preferred.length === 0) return null;
    const verified = await judgedWork(harvest, policy, baseline);
    input.ledger.append("employee.verified", {
      taskId: harvest.task.id,
      employeeId: employee.id,
      ok: verified.ok,
      verdict: verified.verdict,
      rungs: verified.checks.map(({ rung, ok, wallMs }) => ({ rung, ok, wallMs })),
      detail: verified.detail,
    });
    return verified.ok ? null : `${employee.name} verification policy failed: ${verified.detail}`;
  };
}
