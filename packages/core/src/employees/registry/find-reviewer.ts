import { CODE_REVIEW_CAPABILITY, type Employee } from "../model/index.ts";
import type { EmployeeRegistry } from "./types.ts";

export function findReviewer(registry: EmployeeRegistry): Employee | null {
  return registry.employees.find((employee) => employee.capabilities.includes(CODE_REVIEW_CAPABILITY)) ?? null;
}
