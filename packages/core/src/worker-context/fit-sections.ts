import { keepHeadAndTail } from "../shared/index.ts";
import { SECTION_KEEP_ORDER, SECTION_SEPARATOR } from "./constants.ts";
import type { ContextSectionName, PromptCut, RenderedSection } from "./types.ts";

export interface FittedSections {
  readonly kept: readonly RenderedSection[];
  readonly cuts: readonly PromptCut[];
}

interface Choice {
  readonly room: number;
  readonly names: ReadonlySet<ContextSectionName>;
}

function bytesOf(text: string): number {
  return Buffer.byteLength(text, "utf8");
}

function withinBudget(section: RenderedSection, maxBytes: number): RenderedSection {
  if (section.name !== "task") return section;
  const cut = keepHeadAndTail(section.text, maxBytes);
  return cut.cutBytes === 0 ? section : { ...section, text: cut.text, isCut: true };
}

function chooseKept(sections: readonly RenderedSection[], maxBytes: number): ReadonlySet<ContextSectionName> {
  const byName = new Map(sections.map((section) => [section.name, section]));
  const separatorBytes = bytesOf(SECTION_SEPARATOR);
  const start: Choice = { room: maxBytes, names: new Set() };
  return SECTION_KEEP_ORDER.reduce((choice: Choice, name) => {
    const section = byName.get(name);
    if (!section) return choice;
    const cost = bytesOf(section.text) + (choice.names.size === 0 ? 0 : separatorBytes);
    if (cost > choice.room) return choice;
    return { room: choice.room - cost, names: new Set([...choice.names, name]) };
  }, start).names;
}

function cutOf(original: RenderedSection, fitted: RenderedSection | undefined): PromptCut | null {
  const bytes = bytesOf(original.text);
  if (!fitted) return { section: original.name, bytes, keptBytes: 0 };
  return fitted.text === original.text ? null : { section: original.name, bytes, keptBytes: bytesOf(fitted.text) };
}

export function fitSections(sections: readonly RenderedSection[], maxBytes: number): FittedSections {
  const bounded = sections.map((section) => withinBudget(section, maxBytes));
  const keptNames = chooseKept(bounded, maxBytes);
  const kept = bounded.filter((section) => keptNames.has(section.name));
  const keptByName = new Map(kept.map((section) => [section.name, section]));
  const cuts = sections.flatMap((section) => cutOf(section, keptByName.get(section.name)) ?? []);
  return { kept, cuts };
}
