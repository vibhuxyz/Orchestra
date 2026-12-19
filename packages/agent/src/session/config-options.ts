import type { SessionConfigOption } from "@weave/protocol";

const EFFORT_OPTION_IDS = ["effort", "reasoningEffort", "model_reasoning_effort", "reasoning_effort"] as const;

export interface ApplyConfigResult {
  applied: Record<string, string>;
  refused: Record<string, string>;
}

function isEffortId(configId: string): boolean {
  return (EFFORT_OPTION_IDS as readonly string[]).includes(configId);
}

function selectValues(option: SessionConfigOption): readonly string[] {
  if (option.type !== "select") return [];
  return option.options.flatMap((entry) => ("group" in entry ? entry.options : [entry])).map((item) => item.value);
}

function acceptsValue(option: SessionConfigOption, value: string): boolean {
  if (option.type === "boolean") return value === "true" || value === "false";
  return selectValues(option).includes(value);
}

function currentValueOf(option: SessionConfigOption): string {
  return option.type === "boolean" ? String(option.currentValue) : option.currentValue;
}

function effortOption(byId: ReadonlyMap<string, SessionConfigOption>): SessionConfigOption | undefined {
  for (const id of EFFORT_OPTION_IDS) {
    const option = byId.get(id);
    if (option) return option;
  }
  return undefined;
}

function targetFor(
  configId: string,
  byId: ReadonlyMap<string, SessionConfigOption>,
): SessionConfigOption | undefined {
  const exact = byId.get(configId);
  if (exact) return exact;
  if (!isEffortId(configId)) return undefined;
  return effortOption(byId);
}

export function configWritesFor(
  wanted: Readonly<Record<string, string>>,
  advertised: readonly SessionConfigOption[],
): Record<string, string> {
  if (advertised.length === 0) return { ...wanted };
  const byId = new Map(advertised.map((option) => [option.id, option]));
  const writes: Record<string, string> = {};
  for (const [configId, value] of Object.entries(wanted)) {
    const option = targetFor(configId, byId);
    if (!option || !acceptsValue(option, value)) continue;
    writes[option.id] = value;
  }
  for (const configId of Object.keys(writes)) {
    const option = byId.get(configId);
    const value = writes[configId];
    if (option && value !== undefined && currentValueOf(option) === value) delete writes[configId];
  }
  return writes;
}

export async function applyConfigOptions(
  set: (configId: string, value: string) => Promise<void>,
  wanted: Record<string, string>,
): Promise<ApplyConfigResult> {
  const applied: Record<string, string> = {};
  const refused: Record<string, string> = {};

  for (const [configId, value] of Object.entries(wanted)) {
    try {
      await set(configId, value);
      applied[configId] = value;
    } catch (error) {
      refused[configId] =
        error instanceof Error ? error.message : String(error);
    }
  }

  return { applied, refused };
}
