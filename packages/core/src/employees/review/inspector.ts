import type { InspectHarvest } from "../../pool/index.ts";
import { capBytes, type Ledger } from "../../shared/index.ts";
import { DEFAULT_REVIEW_POLICY, type Employee } from "../model/index.ts";
import { MAX_REVIEW_DETAIL_BYTES } from "./constants.ts";
import { needsReview } from "./needs-review.ts";
import { reviewWork } from "./review-work.ts";
import type { OpenReviewTurn, ReviewFinding, ReviewOutcome, ReviewSubject } from "./types.ts";

const UNASSIGNED_AUTHOR_NAME = "the worker";

export interface ReviewInspectorInput {
  readonly reviewer: () => Employee | null;
  readonly subjectOf: (taskId: string) => ReviewSubject;
  readonly openTurn: OpenReviewTurn;
  readonly ledger: Ledger;
  readonly next?: InspectHarvest;
}

type ReportedOutcome = Exclude<ReviewOutcome, { readonly kind: "skipped" }>;

export function employeeSubject(employee: Employee | undefined): ReviewSubject {
  if (!employee) return { employeeId: null, name: UNASSIGNED_AUTHOR_NAME, policy: DEFAULT_REVIEW_POLICY };
  return { employeeId: employee.id, name: employee.name, policy: employee.verification.review };
}

function describeFindings(findings: readonly ReviewFinding[]): string {
  return findings.map((finding) => `[${finding.severity}] ${finding.file}: ${finding.scenario}`).join("; ");
}

function detailOf(outcome: ReportedOutcome): string {
  const text = outcome.kind === "unreviewed" ? outcome.reason : describeFindings(outcome.findings);
  return capBytes(text, MAX_REVIEW_DETAIL_BYTES);
}

function blockingProblem(reviewer: Employee, findings: readonly ReviewFinding[]): string {
  const blocking = findings.filter((finding) => finding.severity === "blocking");
  return capBytes(`${reviewer.name} blocked the change: ${describeFindings(blocking)}`, MAX_REVIEW_DETAIL_BYTES);
}

export function codeReviewInspector(input: ReviewInspectorInput): InspectHarvest {
  return async (harvest) => {
    const earlier = input.next ? await input.next(harvest) : null;
    if (earlier) return earlier;
    const reviewer = input.reviewer();
    const subject = input.subjectOf(harvest.task.id);
    if (!reviewer || !needsReview(subject.policy, harvest.files)) return null;
    const outcome = await reviewWork({
      taskId: harvest.task.id, taskPrompt: harvest.task.prompt, worktreePath: harvest.worktreePath, baseCommit: harvest.baseCommit,
      commit: harvest.commit, files: harvest.files, authorName: subject.name, reviewer, openTurn: input.openTurn,
    });
    if (outcome.kind === "skipped") return null;
    input.ledger.append("employee.reviewed", {
      taskId: harvest.task.id,
      employeeId: subject.employeeId,
      reviewerId: reviewer.id,
      outcome: outcome.kind,
      findings: outcome.kind === "unreviewed" ? [] : [...outcome.findings],
      detail: detailOf(outcome),
    });
    return outcome.kind === "blocked" ? blockingProblem(reviewer, outcome.findings) : null;
  };
}
