import type { ReviewPolicy } from "../model/index.ts";
import { RISKY_FILE_COUNT, RISKY_PATH_PATTERN } from "./constants.ts";

function isRiskyChange(files: readonly string[]): boolean {
  return files.length > RISKY_FILE_COUNT || files.some((path) => RISKY_PATH_PATTERN.test(path));
}

export function needsReview(policy: ReviewPolicy, files: readonly string[]): boolean {
  if (files.length === 0) return false;
  switch (policy) {
    case "always":
      return true;
    case "risky":
      return isRiskyChange(files);
    case "off":
      return false;
    default: {
      const unreachable: never = policy;
      return unreachable;
    }
  }
}
