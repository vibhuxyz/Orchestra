import { frameworksOf, layerOf, renderProjectContext, type ProjectAnswer } from "../context/index.ts";
import { briefOf } from "../handoff/index.ts";
import { keepHeadAndTail, type CutText } from "../shared/index.ts";
import { pickSkills, renderSkills, type SkillPick } from "../skills/index.ts";
import { TASK_NOTES_INSTRUCTION } from "../state/index.ts";
import { MAX_LISTED_TEAMMATES, MAX_TASK_BYTES, MAX_WORKER_CONTEXT_BYTES, SECTION_BUDGETS, SECTION_SEPARATOR } from "./constants.ts";
import { fitSections } from "./fit-sections.ts";
import type { ContextSection, ContextSources, PromptCut, RenderedSection, WorkerContext, WorkerTask } from "./types.ts";

function escaped(text: string, tag: string): string {
  return text.replaceAll(`</${tag}>`, `<\\/${tag}>`);
}

function wrapEntries(tag: string, entries: readonly string[], maxBytes: number): { readonly text: string; readonly isCut: boolean } {
  const kept: string[] = [];
  let bytes = 0;
  for (const entry of entries.map((value) => escaped(value, tag))) {
    const size = Buffer.byteLength(`${entry}\n\n`, "utf8");
    if (bytes + size > maxBytes) break;
    kept.push(entry);
    bytes += size;
  }
  const cut = entries.length - kept.length;
  if (kept.length === 0 && cut === 0) return { text: "", isCut: false };
  return { text: [`<${tag}>`, ...kept, ...(cut > 0 ? [`(${cut} more left out to stay under ${maxBytes} bytes)`] : []), `</${tag}>`].join("\n\n"), isCut: cut > 0 };
}

export interface SkillSelectionInput {
  readonly model: ContextSources["model"];
  readonly answer: ProjectAnswer;
  readonly registry: ContextSources["skills"];
  readonly text: string;
  readonly allowedPaths?: readonly string[];
  readonly requested?: readonly string[];
}

export function selectSkills(input: SkillSelectionInput): SkillPick {
  const { model, answer } = input;
  const paths = [...answer.files.map((file) => file.path), ...(input.allowedPaths ?? [])];
  const touched = new Set([answer.application?.name, ...answer.files.map((file) => file.workspace)]);
  const workspaces = [...model.applications, ...model.packages].filter((workspace) => touched.has(workspace.name));
  const packages = workspaces.length > 0 ? [...new Set(workspaces.flatMap((workspace) => workspace.dependencies))] : model.dependencies.external.map((entry) => entry.name);
  return pickSkills(input.registry.skills, {
    text: input.text,
    paths,
    languages: model.stack.languages,
    frameworks: workspaces.length > 0 ? frameworksOf(packages) : model.stack.frameworks,
    packages,
    layers: [...new Set(answer.files.map((file) => layerOf(file.path, "source")))],
  }, input.requested ?? []);
}

const PRODUCER_COPY_NOTE = "Those workers may have worked in their own copy of the repository, where their file edits stay until Weave merges the team's work. Rely on what they published, not on finding their edits on disk.";

function dependencyLines(task: ContextSources["task"]): readonly string[] {
  const dependencies = task.dependencies ?? [];
  if (dependencies.length === 0) return [];
  const needed = dependencies.filter((dependency) => dependency.requiredOutputs.length > 0);
  const whole = dependencies.filter((dependency) => dependency.requiredOutputs.length === 0);
  return [
    ...(needed.length > 0
      ? [`${needed.map((dependency) => `${dependency.requiredOutputs.join(", ")} from ${dependency.task}`).join("; ")} is already published: what was shared is in the weave-inbox. Use it. Do not invent a second copy.`]
      : []),
    ...(whole.length > 0 ? [`${whole.map((dependency) => dependency.task).join(", ")} finished before you started.`] : []),
    PRODUCER_COPY_NOTE,
  ];
}

function milestoneLines(task: ContextSources["task"]): readonly string[] {
  const subtasks = task.subtasks ?? [];
  if (subtasks.length === 0) return [];
  const done = new Set(task.subtasksDone ?? []);
  const listed = subtasks.map((subtask, index) => `${index + 1}. ${subtask}${done.has(subtask) ? " — already reported as done" : ""}`);
  return [
    "Milestones Weave tracks for you. Report each one with a subtask.completed event the moment it is done, wording it exactly as listed here:",
    ...listed,
  ];
}

const SIZE_CAP_RULE = /250 lines per file|Functions under 40 lines|more than 8 source files/;

function withoutSizeCapRules(text: string): string {
  return text.split(/\r?\n/).filter((line) => !SIZE_CAP_RULE.test(line)).join("\n");
}

function rulesSection(rules: ContextSources["rules"]): RenderedSection {
  const bodies = rules.flatMap((rule) => {
    const body = withoutSizeCapRules(rule.body).trim();
    return body.length === 0 ? [] : [`## ${rule.name} (${rule.sourcePath})\n${body}`];
  });
  return { name: "rules", ...wrapEntries("project-rules", bodies, SECTION_BUDGETS.rules) };
}

function verificationLine(task: ContextSources["task"]): readonly string[] {
  if (task.verify) return [`Your work must pass ${task.verifyRung ?? "verification"}: run ${task.verify} before you finish.`];
  return task.verifyRung ? [`Your work must pass ${task.verifyRung} before it can merge.`] : [];
}

function teamLine(task: WorkerTask): string {
  const teammates = task.sharedWith ?? [];
  if (teammates.length === 0) {
    return `You are worker ${task.id} on this run's team. Other workers may be changing their own copies of this repository at the same time; the paths and outputs below are how you stay out of their way.`;
  }
  const listed = teammates.slice(0, MAX_LISTED_TEAMMATES).map((mate) => `${mate.id} (${mate.allowedPaths.join(", ") || "any path"})`);
  const more = teammates.length > MAX_LISTED_TEAMMATES ? ` and ${teammates.length - MAX_LISTED_TEAMMATES} more` : "";
  return `You are worker ${task.id} on this run's team, and you share this folder with the other workers running at the same time: ${listed.join("; ")}${more}. Their edits appear on disk and in git status while you work; that is expected. Leave their files alone: do not edit, revert, commit or investigate them.`;
}

function taskSection(sources: ContextSources, goal: CutText): RenderedSection {
  const { task } = sources;
  const lines = [
    "<task>",
    teamLine(task),
    escaped(goal.text, "task"),
    ...(task.allowedPaths?.length ? [`You may write only: ${task.allowedPaths.join(", ")}`] : []),
    ...(task.readOnlyPaths?.length ? [`Read but never edit: ${task.readOnlyPaths.join(", ")}`] : []),
    ...dependencyLines(task),
    ...(task.produces?.length ? [`Publish these outputs as soon as each one exists, before the rest of your task: ${task.produces.join(", ")}`] : []),
    ...milestoneLines(task),
    ...verificationLine(task),
    TASK_NOTES_INSTRUCTION,
    "</task>",
  ];
  return { name: "task", text: lines.join("\n"), isCut: goal.cutBytes > 0 };
}

function stateSection(sources: ContextSources): RenderedSection {
  if (!sources.state) return { name: "state", text: "", isCut: false };
  const brief = escaped(briefOf(sources.state, SECTION_BUDGETS.state - 200, sources.engineId), "task-state");
  const cut = keepHeadAndTail(`<task-state>\nRecorded by Weave for this task so far. The files on disk are authoritative.\n\n${brief}\n</task-state>`, SECTION_BUDGETS.state);
  return { name: "state", text: cut.text, isCut: cut.cutBytes > 0 };
}

function goalCuts(goal: string, cut: CutText): readonly PromptCut[] {
  if (cut.cutBytes === 0) return [];
  const bytes = Buffer.byteLength(goal, "utf8");
  return [{ section: "task", bytes, keptBytes: bytes - cut.cutBytes }];
}

function reportOf(section: RenderedSection, kept: RenderedSection | undefined): ContextSection {
  if (!kept) return { name: section.name, bytes: 0, isCut: true, isDropped: true };
  return { name: kept.name, bytes: Buffer.byteLength(kept.text, "utf8"), isCut: kept.isCut, isDropped: false };
}

export function renderWorkerContext(sources: ContextSources): WorkerContext {
  const { answer } = sources;
  const { chosen: skills, unknown: unknownSkills } = selectSkills({ model: sources.model, answer, registry: sources.skills, text: sources.task.goal, allowedPaths: sources.task.allowedPaths, requested: sources.task.skills });
  const code = wrapEntries("code-excerpts", sources.snippets.map((snippet) => `### ${snippet.path}:${snippet.startLine} (${snippet.symbol})\n\`\`\`\n${snippet.text}\n\`\`\``), SECTION_BUDGETS.code);
  const rules = rulesSection(sources.rules);
  const project = renderProjectContext(answer, SECTION_BUDGETS.project - 200);
  const skillsText = renderSkills(skills, SECTION_BUDGETS.skills);
  const goal = keepHeadAndTail(sources.task.goal, MAX_TASK_BYTES);
  const candidates: readonly RenderedSection[] = [
    { name: "project", text: project, isCut: project.includes("more lines cut") },
    { name: "code", ...code },
    rules,
    { name: "skills", text: skillsText, isCut: skillsText.includes("more skills left out") },
    stateSection(sources),
    taskSection(sources, goal),
  ];
  const sections = candidates.filter((section) => section.text.length > 0);
  const fitted = fitSections(sections, MAX_WORKER_CONTEXT_BYTES);
  const prompt = fitted.kept.map((section) => section.text).join(SECTION_SEPARATOR);
  const keptByName = new Map(fitted.kept.map((section) => [section.name, section]));
  const report: readonly ContextSection[] = sections.map((section) => reportOf(section, keptByName.get(section.name)));
  const cuts = [...goalCuts(sources.task.goal, goal), ...fitted.cuts];
  return { prompt, contextVersion: sources.model.revision, skills: skills.map((resolved) => resolved.skill.id), unknownSkills, sections: report, cuts };
}
