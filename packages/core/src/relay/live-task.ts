import type { TaskContract } from "@weave/protocol";

export function liveTask(running: TaskContract, contract: TaskContract | undefined): TaskContract {
  if (!contract) return running;
  return {
    ...running,
    ...contract,
    id: running.id,
    cwd: running.cwd,
    ...(running.sharedWith ? { sharedWith: running.sharedWith } : {}),
  };
}
