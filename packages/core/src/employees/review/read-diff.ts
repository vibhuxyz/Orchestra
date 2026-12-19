import { keepHeadAndTail, type CutText } from "../../shared/index.ts";
import { runGit } from "../../worktree/index.ts";
import { MAX_REVIEW_DIFF_BYTES } from "./constants.ts";

export interface DiffRange {
  readonly worktreePath: string;
  readonly baseCommit: string;
  readonly commit: string;
}

export type DiffRead = { readonly ok: true; readonly diff: CutText } | { readonly ok: false; readonly reason: string };

export async function readChangeDiff(range: DiffRange): Promise<DiffRead> {
  const span = `${range.baseCommit}..${range.commit}`;
  const result = await runGit(range.worktreePath, ["diff", "--no-color", "--no-ext-diff", span]);
  if (!result.ok) return { ok: false, reason: `Cannot read the diff ${span} in ${range.worktreePath}: ${result.output.trim()}` };
  return { ok: true, diff: keepHeadAndTail(result.output, MAX_REVIEW_DIFF_BYTES) };
}
