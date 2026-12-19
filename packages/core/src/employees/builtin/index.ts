import type { RawEmployee } from "../config/index.ts";
import { AI_ENGINEER } from "./ai.ts";
import { SYSTEM_DESIGNER } from "./design.ts";
import { BACKEND_ENGINEER, DATABASE_ENGINEER, FRONTEND_ENGINEER } from "./engineering.ts";
import { DEVOPS_ENGINEER, QA_ENGINEER, SECURITY_ENGINEER } from "./operations.ts";
import { REVIEWER } from "./review.ts";

export { BUILTIN_EMPLOYEE_SUMMARIES } from "./summaries.ts";
export type { EmployeeSummary } from "./summaries.ts";

const BUILTIN_CONFIGS: readonly Readonly<Record<string, unknown>>[] = [
  BACKEND_ENGINEER, FRONTEND_ENGINEER, DEVOPS_ENGINEER, QA_ENGINEER, SECURITY_ENGINEER, DATABASE_ENGINEER,
  AI_ENGINEER, SYSTEM_DESIGNER, REVIEWER,
];

export function builtinEmployees(): readonly RawEmployee[] {
  return BUILTIN_CONFIGS.map((raw) => ({ raw: structuredClone(raw), source: "builtin", sourcePath: null }));
}
