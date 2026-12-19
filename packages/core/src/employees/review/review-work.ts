import type { Employee } from "../model/index.ts";
import { buildCodeReviewPrompt, buildRepairPrompt } from "./prompt.ts";
import { parseCodeReview } from "./parse-verdict.ts";
import { readChangeDiff } from "./read-diff.ts";
import type { OpenReviewTurn, ReviewOutcome, ReviewTurnRunner } from "./types.ts";

export interface ReviewWorkInput {
  readonly taskId: string;
  readonly taskPrompt: string;
  readonly worktreePath: string;
  readonly baseCommit: string;
  readonly commit: string | null;
  readonly files: readonly string[];
  readonly authorName: string;
  readonly reviewer: Employee;
  readonly openTurn: OpenReviewTurn;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

async function askWithRepair(run: ReviewTurnRunner, prompt: string): Promise<ReviewOutcome> {
  const first = parseCodeReview(await run(prompt));
  const parsed = first.ok ? first : parseCodeReview(await run(buildRepairPrompt(first.issues)));
  if (!parsed.ok) return { kind: "unreviewed", reason: `The review reply was invalid twice: ${parsed.issues.join("; ")}` };
  return parsed.verdict === "block" ? { kind: "blocked", findings: parsed.findings } : { kind: "approved", findings: parsed.findings };
}

async function askReviewer(input: ReviewWorkInput, prompt: string): Promise<ReviewOutcome> {
  const turn = input.openTurn(input.worktreePath);
  try {
    return await askWithRepair(turn.run, prompt);
  } catch (error: unknown) {
    if (isAbortError(error) || !(error instanceof Error)) throw error;
    return { kind: "unreviewed", reason: `${input.reviewer.name} could not answer: ${error.message}` };
  } finally {
    turn.close();
  }
}

export async function reviewWork(input: ReviewWorkInput): Promise<ReviewOutcome> {
  if (input.commit === null) return { kind: "skipped", reason: "the task committed no changes" };
  const read = await readChangeDiff({ worktreePath: input.worktreePath, baseCommit: input.baseCommit, commit: input.commit });
  if (!read.ok) return { kind: "unreviewed", reason: read.reason };
  if (read.diff.text.trim() === "") return { kind: "skipped", reason: "the diff is empty" };
  const prompt = buildCodeReviewPrompt({
    taskId: input.taskId, taskPrompt: input.taskPrompt, authorName: input.authorName, reviewer: input.reviewer, files: input.files, diff: read.diff,
  });
  return askReviewer(input, prompt);
}
