import type { ReviewPolicy } from "../model/index.ts";
import type { FINDING_SEVERITIES, REVIEW_VERDICTS } from "./constants.ts";

export type ReviewTurnRunner = (prompt: string, signal?: AbortSignal) => Promise<string>;

export interface ReviewTurn {
  readonly run: ReviewTurnRunner;
  readonly close: () => void;
}

export type OpenReviewTurn = (cwd: string) => ReviewTurn;

export interface ReviewSubject {
  readonly employeeId: string | null;
  readonly name: string;
  readonly policy: ReviewPolicy;
}

export type ReviewVerdict = (typeof REVIEW_VERDICTS)[number];
export type FindingSeverity = (typeof FINDING_SEVERITIES)[number];

export interface ReviewFinding {
  readonly severity: FindingSeverity;
  readonly file: string;
  readonly scenario: string;
}

export type ParsedReview =
  | { readonly ok: true; readonly verdict: ReviewVerdict; readonly findings: readonly ReviewFinding[] }
  | { readonly ok: false; readonly issues: readonly string[] };

export type ReviewOutcome =
  | { readonly kind: "skipped"; readonly reason: string }
  | { readonly kind: "unreviewed"; readonly reason: string }
  | { readonly kind: "approved"; readonly findings: readonly ReviewFinding[] }
  | { readonly kind: "blocked"; readonly findings: readonly ReviewFinding[] };
