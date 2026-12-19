import type { VerificationRung } from "@weave/protocol";
import type { WorkVerification } from "./verify-work.ts";

export function againstBaseline(verified: WorkVerification, baseline: ReadonlyMap<VerificationRung, boolean>): WorkVerification {
  const failed = verified.checks.filter((check) => !check.ok);
  const isPreexisting = failed.length > 0 && failed.every((check) => baseline.get(check.rung) === false);
  if (!isPreexisting) return verified;
  const rungs = failed.map((check) => check.rung).join(", ");
  return { ...verified, ok: true, verdict: "unverified", detail: `${rungs} already failed on the run's starting snapshot, so this work is unverified (${verified.detail})` };
}
