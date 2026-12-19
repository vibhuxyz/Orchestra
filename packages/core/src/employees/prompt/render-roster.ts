import { capLines, flatten } from "../../shared/index.ts";
import { CODE_REVIEW_CAPABILITY, type Employee, type ReviewPolicy } from "../model/index.ts";
import { isUnrestricted } from "../resolver/index.ts";

export const MAX_ROSTER_BYTES = 4_000;
const MAX_LISTED_RESPONSIBILITIES = 6;

const REVIEW_NOTES: Readonly<Record<ReviewPolicy, string>> = {
  always: "every change is code-reviewed",
  risky: "risky changes are code-reviewed",
  off: "not code-reviewed",
};

function line(employee: Employee): string {
  const write = employee.permissions.filesystem.write;
  const scope = isUnrestricted(write) ? "any path" : write.join(", ");
  const owns = employee.responsibilities.slice(0, MAX_LISTED_RESPONSIBILITIES).join(", ");
  return `- ${employee.id}: ${flatten(employee.name)} — ${flatten(owns)}; writes ${scope}; ${REVIEW_NOTES[employee.verification.review]}`;
}

export function renderRoster(employees: readonly Employee[]): string {
  const builders = employees.filter((employee) => !employee.capabilities.includes(CODE_REVIEW_CAPABILITY));
  return capLines(builders.map(line), MAX_ROSTER_BYTES);
}
