import type { Ledger } from "@weave/core";
import type { WeaveEvent } from "@weave/protocol";
import { readAgentLaunch } from "./read-launch.ts";
import type { BackgroundAgent } from "./types.ts";

export interface BackgroundAgentWatch {
  readonly launched: () => readonly BackgroundAgent[];
  readonly close: () => void;
}

export function watchBackgroundAgents(ledger: Ledger, taskId: string): BackgroundAgentWatch {
  const agentsById = new Map<string, BackgroundAgent>();
  const unsubscribe = ledger.subscribe((event: WeaveEvent) => {
    if (event.type !== "agent.message" || event.taskId !== taskId) return;
    const launch = readAgentLaunch(event.update);
    if (launch && !agentsById.has(launch.agentId)) agentsById.set(launch.agentId, launch);
  });
  return {
    launched: () => [...agentsById.values()],
    close: unsubscribe,
  };
}
