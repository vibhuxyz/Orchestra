import type { VerificationRung } from "@weave/protocol";
import { intake } from "../../intake/index.ts";
import type { Ledger } from "../../shared/index.ts";
import { runDetectedRung } from "../../verify/index.ts";
import { createWorktree, installWorktree, removeWorktree } from "../../worktree/index.ts";

const BASELINE_WORKTREE_PREFIX = "baseline";

export interface BaselineContext {
  readonly repoRoot: string;
  readonly weaveDir: string;
  readonly ledger: Ledger;
}

export type BaselineCheck = (baseCommit: string, rungs: readonly VerificationRung[]) => Promise<ReadonlyMap<VerificationRung, boolean>>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function keyOf(baseCommit: string, rung: VerificationRung): string {
  return `${baseCommit}:${rung}`;
}

async function runRungs(path: string, rungs: readonly VerificationRung[]): Promise<ReadonlyMap<VerificationRung, boolean>> {
  const installed = await installWorktree(path);
  if (installed.status === "failed") return new Map();
  const detected = await intake(path);
  const results = new Map<VerificationRung, boolean>();
  for (const rung of rungs) {
    const entry = detected.detected.find((candidate) => candidate.rung === rung);
    if (entry) results.set(rung, (await runDetectedRung(entry, path, {})).ok);
  }
  return results;
}

async function checkOnBase(context: BaselineContext, baseCommit: string, rungs: readonly VerificationRung[], worktreeId: string): Promise<ReadonlyMap<VerificationRung, boolean>> {
  const { repoRoot, weaveDir, ledger } = context;
  try {
    const worktree = await createWorktree({ repoRoot, weaveDir, taskId: worktreeId, runId: ledger.runId, baseRef: baseCommit });
    try {
      return await runRungs(worktree.path, rungs);
    } finally {
      await removeWorktree(repoRoot, worktree, { deleteBranch: true });
    }
  } catch (error: unknown) {
    ledger.append("error", { where: "employee.baseline", message: `Cannot check ${rungs.join(", ")} on base ${baseCommit}: ${messageOf(error)}` });
    return new Map();
  }
}

export function createBaselineCheck(context: BaselineContext): BaselineCheck {
  const cache = new Map<string, Promise<boolean | undefined>>();
  return async (baseCommit, rungs) => {
    const missing = [...new Set(rungs)].filter((rung) => !cache.has(keyOf(baseCommit, rung)));
    if (missing.length > 0) {
      const checked = checkOnBase(context, baseCommit, missing, `${BASELINE_WORKTREE_PREFIX}-${cache.size}`);
      for (const rung of missing) cache.set(keyOf(baseCommit, rung), checked.then((results) => results.get(rung)));
    }
    const known = await Promise.all(rungs.map(async (rung) => [rung, await cache.get(keyOf(baseCommit, rung))] as const));
    return new Map(known.flatMap(([rung, passed]) => (passed === undefined ? [] : [[rung, passed] as const])));
  };
}
