import { applyConfigOptions, configWritesFor, promptBlocks, setAwakeTimeout, type AwakeTimeout, type PromptBlock, type PromptImage } from "@weave/agent";
import type { RunConfig, SessionConfigOption, TaskComplexity, Usage } from "@weave/protocol";
import { agentConfigFrom } from "@weave/protocol";
import type { RunTaskTracker } from "./sink.ts";
import type { RunTaskContext, Session } from "./types.ts";

const EFFORT_BY_COMPLEXITY = { low: "low", medium: "medium", high: "high" } as const satisfies Record<TaskComplexity, string>;
const DEFAULT_TASK_COMPLEXITY: TaskComplexity = "medium";

function effortForTask(complexity: TaskComplexity | undefined, advertised: readonly SessionConfigOption[]): Record<string, string> {
  if (advertised.length === 0) return {};
  return { effort: EFFORT_BY_COMPLEXITY[complexity ?? DEFAULT_TASK_COMPLEXITY] };
}

export async function applyWantedConfigOptions(
  ctx: RunTaskContext,
  session: Session,
  config: RunConfig | undefined,
): Promise<void> {
  const wanted = { ...effortForTask(ctx.task.complexity, session.configOptions), ...(config ? agentConfigFrom(config) : {}) };
  const writes = configWritesFor(wanted, session.configOptions);
  if (Object.keys(writes).length === 0) return;
  const { refused } = await applyConfigOptions(
    (configId, value) => session.setConfigOption(configId, value),
    writes,
  );
  for (const [configId, message] of Object.entries(refused)) {
    ctx.emit(
      ctx.ledger.append("error", { taskId: ctx.task.id, where: `setConfigOption(${configId})`, message }),
    );
  }
}

interface DeadlineSession {
  prompt(blocks: PromptBlock[]): Promise<{ stopReason: string; usage?: Usage | null }>;
  cancel(): Promise<void>;
}

export async function promptWithDeadline(
  session: DeadlineSession,
  prompt: string,
  timeoutMs: number,
  tracker: RunTaskTracker,
  images?: readonly PromptImage[],
): Promise<{ stopReason: string; usage?: Usage | null }> {
  let timer: AwakeTimeout | undefined;
  const deadline = new Promise<{ stopReason: string; usage?: Usage | null }>((done) => {
    timer = setAwakeTimeout(() => {
      if (!tracker.stopped) tracker.stopped = "timeoutMs";
      void session.cancel().catch(() => {});
      done({ stopReason: "timeout" });
    }, timeoutMs);
  });

  return Promise.race([session.prompt([...promptBlocks(prompt, images)]), deadline]).finally(() =>
    timer?.clear(),
  );
}
