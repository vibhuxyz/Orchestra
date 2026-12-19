import { MAX_DESCRIPTION_CHARS, MAX_LISTED_AGENTS, STOPPED_AGENTS_TAG } from "./constants.ts";
import type { BackgroundAgent } from "./types.ts";

const CLOSING_TAG = `</${STOPPED_AGENTS_TAG}>`;
const ESCAPED_CLOSING_TAG = `<\\/${STOPPED_AGENTS_TAG}>`;

function agentLine(agent: BackgroundAgent): string {
  const flat = agent.description.replace(/\s+/g, " ").trim().slice(0, MAX_DESCRIPTION_CHARS);
  return `- ${flat.replaceAll(CLOSING_TAG, ESCAPED_CLOSING_TAG)}`;
}

function agentList(agents: readonly BackgroundAgent[]): string {
  const lines = agents.slice(0, MAX_LISTED_AGENTS).map(agentLine);
  const hiddenCount = agents.length - MAX_LISTED_AGENTS;
  return (hiddenCount > 0 ? [...lines, `(+${hiddenCount} more)`] : lines).join("\n");
}

function stoppedAgentsNote(agents: readonly BackgroundAgent[]): string {
  return [
    "The user stopped your previous turn. The background agents you started in it were stopped too and will never send their results:",
    `<${STOPPED_AGENTS_TAG}>`,
    agentList(agents),
    CLOSING_TAG,
    "Do not wait for them. If you have not received an agent's result and still need it, do that work again now.",
  ].join("\n");
}

export function appendStoppedAgentsNote(preamble: string | null, agents: readonly BackgroundAgent[]): string | null {
  if (agents.length === 0) return preamble;
  return [preamble, stoppedAgentsNote(agents)].filter((part) => part !== null).join("\n\n");
}
