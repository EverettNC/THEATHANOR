import { INTEGRATION_SCENARIOS, type TestScenario } from "@/lib/integration/scenarios";
import { evaluateProduct } from "./evaluate";
import type { ProductIntake } from "./types";

export function intakeFromIntegration(scenario: TestScenario): ProductIntake {
  return {
    name: `Integration ${scenario.id} · ${scenario.title}`,
    vendor: "Christman · THE ATHANOR",
    partNumber: `INT-${scenario.id}`,
    category: "other",
    targetSystem: "chassis",
    useCase: [
      `SCOPE: INTEGRATION. Marriage test ${scenario.id} — mind + body under load.`,
      scenario.summary,
      `Pass signal: ${scenario.passSignal}`,
      `Focus: ${scenario.focus}.`,
      `Do not treat this as a Sheath-only or Stardust-only package — score whether the air-gap marriage holds.`,
    ].join(" "),
    specs: [
      `## SCOPE LOCK`,
      `INTEGRATION TEST ${scenario.id}. Not a single COTS part — the coupled stack.`,
      ``,
      `## Scenario`,
      scenario.summary,
      `Pass: ${scenario.passSignal}`,
      ``,
      `## Steps`,
      ...scenario.steps.map((s) => `- ${s}`),
      ``,
      `## Constraints`,
      `- Command / power cross the Sheath material air-gap only`,
      `- No copper mind bus`,
      `- Localized micro-compressors; no shop-air trunk`,
      `- Empirical 0 until an instrumented run logs the pass signal`,
    ].join("\n"),
    datasheetNote: `Integration scenarios · ${scenario.id} · docs + src/lib/integration/scenarios.ts`,
    claims: {
      cotsAvailable: false,
      datasheetInHand: true,
      traumaAwareCompliance: true,
      decentralizedFriendly: true,
      offlineEdgeOk: true,
      isolationSafe: true,
    },
  };
}

export function runTestFromIntegration(id: TestScenario["id"]) {
  const scenario =
    INTEGRATION_SCENARIOS.find((s) => s.id === id) ?? INTEGRATION_SCENARIOS[0]!;
  return { evaluation: evaluateProduct(intakeFromIntegration(scenario)) };
}
