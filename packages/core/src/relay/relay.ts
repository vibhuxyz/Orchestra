import type { CheckpointReason, TaskState, WeaveEvent } from "@weave/protocol";
import { writeCheckpoint } from "../checkpoint/index.ts";
import { reportedSubtasks } from "../coordination/index.ts";
import { briefOf } from "../handoff/index.ts";
import { isNotFound, readLedger } from "../shared/index.ts";
import { foldTaskState } from "../state/index.ts";
import { buildWorkerContext } from "../worker-context/index.ts";
import { afterAttempt } from "./lifecycle.ts";
import { liveTask } from "./live-task.ts";
import { steerFor } from "./steer.ts";
import type { AttemptOutcome, AttemptRecord, NextMove, RelayOptions, RelayResult } from "./types.ts";

const DEFAULT_MAX_ATTEMPTS = 4;
const FALLBACK_BRIEF_BYTES = 4_000;
const PACE = [
  "Edit the files that already implement this behavior. Make that edit before you open another file.",
  "A line cap or a folder file-count cap is not a reason to split folders, move files, or add files. Leave the layout as it is.",
  "Do not add tests unless the task asks for tests.",
  "When the requested behavior is in those files, stop. Do not start a cleanup pass for unused helpers, imports, or line counts.",
].join("\n");
const CONTINUE_AFTER_TURN_LIMIT = [
  "The turn limit stopped this session before the edit was finished. The files you already read are enough.",
  "The next tool call writes the requested behavior into those files. Do not read another file. Do not list directories.",
  "",
  PACE,
].join("\n");
const PLAN_CHANGED_NOTE =
  "Weave's team plan changed your task while you were working. The task above is now your whole task: write only inside the paths it lists, and publish the outputs it lists before anything else. Other workers own the rest of the request, so stop changing files outside your paths.";
const STEERED: { readonly move: NextMove; readonly reason: CheckpointReason } = { move: "same-engine", reason: "explicit_handoff" };

interface Resume {
  readonly sessionId: string | null;
  readonly note: string | null;
}

const FRESH: Resume = { sessionId: null, note: null };

function resumeAfter(move: NextMove, sessionId: string, isSteered: boolean): Resume {
  const isResumable = move === "same-engine" && sessionId !== "";
  if (isSteered) return { sessionId: isResumable ? sessionId : null, note: PLAN_CHANGED_NOTE };
  return isResumable ? { sessionId, note: CONTINUE_AFTER_TURN_LIMIT } : FRESH;
}

function withContinuation(prompt: string, note: string | null): string {
  return note === null ? prompt : `${prompt}\n\n${note}`;
}

function withPace(prompt: string): string {
  return `${prompt}\n\n${PACE}`;
}

function promptToSend(full: string, resume: Resume): string {
  if (resume.sessionId && resume.note === CONTINUE_AFTER_TURN_LIMIT) return CONTINUE_AFTER_TURN_LIMIT;
  return withContinuation(withPace(full), resume.note);
}

function withLiveTask(options: RelayOptions): RelayOptions {
  return { ...options, task: liveTask(options.task, options.contract?.()) };
}

async function taskEvents(options: RelayOptions): Promise<readonly WeaveEvent[]> {
  const { task, ledger, weaveDir } = options;
  const events = await readLedger(weaveDir, ledger.runId).catch((error: unknown): readonly WeaveEvent[] => {
    if (isNotFound(error)) return [];
    throw error;
  });
  return events.filter((event: WeaveEvent) => event.taskId === task.id);
}

function stateFrom(options: RelayOptions, events: readonly WeaveEvent[]): TaskState {
  const { task, model } = options;
  const dependencies = (task.dependencies ?? []).map((dependency) => ({ task: dependency.task, requiredOutputs: [...(dependency.requiredOutputs ?? [])] }));
  return foldTaskState(events, task.prompt, task.id, { dependencies, contextVersion: model?.revision ?? null });
}

async function currentState(options: RelayOptions): Promise<TaskState> {
  const current = withLiveTask(options);
  return stateFrom(current, await taskEvents(current));
}

interface AttemptContext {
  readonly state: TaskState | null;
  readonly subtasksDone: readonly string[];
  readonly engineId: string;
}

async function promptFor(options: RelayOptions, attempt: AttemptContext): Promise<string> {
  const { task, model } = options;
  const { state, subtasksDone, engineId } = attempt;
  if (!model) return state ? `${task.prompt}\n\n<task-state>\n${briefOf(state, FALLBACK_BRIEF_BYTES, engineId)}\n</task-state>` : task.prompt;
  const context = await buildWorkerContext({
    root: task.cwd,
    model,
    state,
    engineId,
    task: { id: task.id, goal: task.prompt, allowedPaths: task.allowedPaths, readOnlyPaths: task.readOnlyPaths, produces: task.produces, subtasks: task.subtasks, subtasksDone, skills: task.skills, verify: task.verify, verifyRung: task.verifyRung, sharedWith: task.sharedWith, dependencies: task.dependencies?.map((dependency) => ({ task: dependency.task, requiredOutputs: [...(dependency.requiredOutputs ?? [])] })) },
  });
  if (state === null && context.unknownSkills.length > 0) {
    options.ledger.append("error", { where: "worker-context.skills", message: `Task ${task.id} asked for unknown skills: ${context.unknownSkills.join(", ")}` });
  }
  for (const cut of context.cuts) options.ledger.append("prompt.cut", { taskId: task.id, ...cut });
  return context.prompt;
}

function withBriefing(prompt: string, briefing: string | undefined): string {
  return briefing ? `${prompt}\n\n${briefing}` : prompt;
}

function finish(status: RelayResult["status"], attempts: readonly AttemptRecord[], state: TaskState, last: AttemptOutcome | null): RelayResult {
  return { status, attempts, state, finalMessage: last?.finalMessage ?? "", error: last?.error ?? null };
}

interface AttemptRun {
  readonly last: AttemptOutcome;
  readonly prompt: string;
  readonly isSteered: boolean;
}

async function runOneAttempt(options: RelayOptions, engineId: string, attemptIndex: number, resume: Resume): Promise<AttemptRun> {
  const steer = steerFor(options.signal, options.onRetarget);
  try {
    const current = withLiveTask(options);
    const { task, ledger } = current;
    const events = await taskEvents(current);
    const resumed = attemptIndex === 0 ? null : stateFrom(current, events);
    const full = withBriefing(
      await promptFor(current, { state: resumed, subtasksDone: reportedSubtasks(events, task.id), engineId }),
      options.briefing,
    );
    const prompt = promptToSend(full, resume);
    ledger.append("attempt.started", { taskId: task.id, attemptIndex, engineId, sessionId: resume.sessionId ?? "" });
    const last = await options.runAttempt({ engineId, attemptIndex, task: { ...task, prompt }, ledger, signal: steer.signal, resumeSessionId: resume.sessionId });
    return { last, prompt, isSteered: steer.wasSteered() && last.status !== "ok" };
  } finally {
    steer.dispose();
  }
}

export async function relayTask(options: RelayOptions): Promise<RelayResult> {
  const { task, engines, ledger, weaveDir } = options;
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  const attempts: AttemptRecord[] = [];
  let engineCursor = 0;
  let last: AttemptOutcome | null = null;
  let resume = FRESH;
  for (let attemptIndex = 0; attemptIndex < maxAttempts; attemptIndex += 1) {
    const engineId = engines[engineCursor];
    if (!engineId) break;
    const run = await runOneAttempt(options, engineId, attemptIndex, resume);
    last = run.last;
    const { move, reason } = run.isSteered ? STEERED : afterAttempt(last);
    attempts.push({ engineId, status: last.status, endedBy: reason, contextBytes: Buffer.byteLength(run.prompt, "utf8") });
    if (move === "done") return finish("ok", attempts, await currentState(options), last);
    ledger.append("attempt.ended", { taskId: task.id, attemptIndex, endedBy: reason ?? "explicit_handoff" });
    const state = await currentState(options);
    if (reason) await writeCheckpoint(weaveDir, task.id, state, reason);
    if (move === "stop") return finish("cancelled", attempts, state, last);
    resume = resumeAfter(move, last.sessionId, run.isSteered);
    if (move === "next-engine") engineCursor += 1;
  }
  return finish("failed", attempts, await currentState(options), last);
}
