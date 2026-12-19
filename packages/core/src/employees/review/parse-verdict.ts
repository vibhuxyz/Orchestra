import { flatten, isRecord, parseJsonBlock, readChoice, readList, readString, type FieldContext } from "../../shared/index.ts";
import { FINDING_SEVERITIES, MAX_FINDING_FILE_CHARS, MAX_FINDING_SCENARIO_CHARS, MAX_RAW_FINDING_CHARS, MAX_REVIEW_FINDINGS, REVIEW_VERDICTS } from "./constants.ts";
import type { ParsedReview, ReviewFinding } from "./types.ts";

function parseFinding(raw: unknown, where: string, issues: string[]): ReviewFinding | null {
  if (!isRecord(raw)) {
    issues.push(`${where} must be an object`);
    return null;
  }
  const ctx: FieldContext = { record: raw, where, issues };
  const severity = readChoice(ctx, "severity", FINDING_SEVERITIES);
  const file = readString(ctx, "file", MAX_FINDING_FILE_CHARS);
  const scenario = readString(ctx, "scenario", MAX_RAW_FINDING_CHARS);
  if (severity === null || file === null || scenario === null) return null;
  return { severity, file: flatten(file), scenario: [...flatten(scenario)].slice(0, MAX_FINDING_SCENARIO_CHARS).join("") };
}

export function parseCodeReview(text: string): ParsedReview {
  const parsed = parseJsonBlock(text);
  if (!parsed.ok) return { ok: false, issues: [parsed.issue] };
  if (!isRecord(parsed.value)) return { ok: false, issues: ["Review must be a JSON object"] };
  const issues: string[] = [];
  const ctx: FieldContext = { record: parsed.value, where: "Review", issues };
  const verdict = readChoice(ctx, "verdict", REVIEW_VERDICTS);
  const findings = readList(ctx, "findings", MAX_REVIEW_FINDINGS, parseFinding);
  const hasBlocking = findings.some((finding) => finding.severity === "blocking");
  if (verdict === "block" && !hasBlocking) issues.push('Review: "block" must list at least one blocking finding');
  if (verdict === "approve" && hasBlocking) issues.push('Review: "approve" must not list a blocking finding');
  if (issues.length > 0 || verdict === null) return { ok: false, issues };
  return { ok: true, verdict, findings };
}
