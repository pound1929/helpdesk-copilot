import type {
  Identity,
  KnowledgeSource,
  ReplayScenario,
} from "@/lib/domain";
import { canAccessSource } from "@/lib/core/policy";

function normalize(input: string) {
  return input.toLocaleLowerCase().trim();
}

export function matchReplayScenario(
  question: string,
  scenarios: ReplayScenario[],
) {
  const normalized = normalize(question);
  return scenarios.find((scenario) =>
    scenario.keywords.some((keyword) => normalized.includes(normalize(keyword))),
  );
}

export function authorizedReplaySources(
  identity: Identity,
  scenario: ReplayScenario,
  sources: KnowledgeSource[],
) {
  return sources.filter(
    (source) =>
      scenario.sourceIds.includes(source.id) &&
      canAccessSource(identity, source),
  );
}
