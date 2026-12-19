import { ASYNC_LAUNCHED_STATUS } from "./constants.ts";
import type { BackgroundAgent } from "./types.ts";

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

function fieldOf(value: unknown, key: string): unknown {
  return isRecord(value) ? value[key] : undefined;
}

export function readAgentLaunch(update: unknown): BackgroundAgent | null {
  if (fieldOf(update, "sessionUpdate") !== "tool_call_update") return null;
  const response = fieldOf(fieldOf(fieldOf(update, "_meta"), "claudeCode"), "toolResponse");
  if (fieldOf(response, "status") !== ASYNC_LAUNCHED_STATUS) return null;
  const agentId = fieldOf(response, "agentId");
  const description = fieldOf(response, "description");
  if (typeof agentId !== "string" || typeof description !== "string") return null;
  return { agentId, description };
}
