import type { PlannedTask } from "../../planner/index.ts";
import { flatten } from "../../shared/index.ts";
import { DIRECT_TASK_ID, START_NOTE } from "./constants.ts";

const MAX_TITLE_CHARS = 120;

export function directTask(request: string, cwd: string): PlannedTask {
  const trimmed = request.trim();
  const title = flatten(trimmed).slice(0, MAX_TITLE_CHARS) || "Do the requested work";
  return { id: DIRECT_TASK_ID, title, prompt: trimmed || title, cwd, complexity: "medium" };
}

export function startBriefing(existing: string | undefined, warnings: readonly string[]): string {
  const notice = warnings.length === 0 ? [] : [warnings.join("\n")];
  return [...(existing ? [existing] : []), START_NOTE, ...notice].join("\n\n");
}
