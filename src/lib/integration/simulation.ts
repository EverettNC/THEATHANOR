import { getScenario, type ScenarioId, type TestScenario } from "./scenarios";

export type PathId = "optical" | "acoustic" | "magnetic";
export type PathHealth = "nominal" | "degraded" | "offline" | "attacked";

export interface PathState {
  id: PathId;
  label: string;
  health: PathHealth;
  detail: string;
}

export interface LogEntry {
  t: number;
  level: "info" | "pass" | "warn" | "fail";
  message: string;
}

export interface CoupleState {
  coupled: boolean;
  chassisProfile: "stardust" | "third-party";
  sheathPower: boolean;
  chassisPower: boolean;
  airGapMm: number;
  /** Material-defined gap state — not free-float maglev */
  gapState: "nominal" | "compressed" | "risk";
  coreIntegrity: boolean;
  paths: PathState[];
  zoneAlive: Record<string, boolean>;
  logs: LogEntry[];
  lastScenario: ScenarioId | null;
  lastResult: "idle" | "running" | "pass" | "fail";
  checklist: { step: string; ok: boolean }[];
}

const BASE_PATHS: PathState[] = [
  {
    id: "optical",
    label: "Optical · PMMA",
    health: "nominal",
    detail: "Light pulses · no electrical payload",
  },
  {
    id: "acoustic",
    label: "Acoustic · PVDF",
    health: "nominal",
    detail: "HF soundwave · DSP decode at core",
  },
  {
    id: "magnetic",
    label: "Magnetic · Litz",
    health: "nominal",
    detail: "FM command + power across gap",
  },
];

export function createCoupleState(): CoupleState {
  return {
    coupled: true,
    chassisProfile: "stardust",
    sheathPower: true,
    chassisPower: true,
    airGapMm: 2.4,
    gapState: "nominal",
    coreIntegrity: true,
    paths: BASE_PATHS.map((p) => ({ ...p })),
    zoneAlive: {
      neck: true,
      torso: true,
      "arm-l": true,
      "arm-r": true,
      "hand-l": true,
      "hand-r": true,
    },
    logs: [
      {
        t: Date.now(),
        level: "info",
        message: "Couple ready · material air-gap nominal (Sheath dielectric) · sovereign core",
      },
    ],
    lastScenario: null,
    lastResult: "idle",
    checklist: [],
  };
}

function pushLog(state: CoupleState, level: LogEntry["level"], message: string) {
  state.logs = [{ t: Date.now(), level, message }, ...state.logs].slice(0, 80);
}

export function runScenario(state: CoupleState, id: ScenarioId): CoupleState {
  const scenario = getScenario(id);
  const next: CoupleState = {
    ...state,
    paths: state.paths.map((p) => ({ ...p })),
    zoneAlive: { ...state.zoneAlive },
    logs: [...state.logs],
    lastScenario: id,
    lastResult: "running",
    checklist: scenario.steps.map((step) => ({ step, ok: false })),
  };

  pushLog(next, "info", `▶ ${id} ${scenario.title}`);

  // Shared path check
  next.checklist[0] = { step: scenario.steps[0]!, ok: next.coupled && next.sheathPower };
  if (!next.coupled) {
    pushLog(next, "fail", "Not coupled — marry Sheath to chassis before test");
    next.lastResult = "fail";
    return next;
  }

  switch (id) {
    case "T1":
      return runT1(next, scenario);
    case "T2":
      return runT2(next, scenario);
    case "T3":
      return runT3(next, scenario);
    case "T4":
      return runT4(next, scenario);
    case "T5":
      return runT5(next, scenario);
    case "T6":
      return runT6(next, scenario);
    case "T7":
      return runT7(next, scenario);
    default:
      next.lastResult = "fail";
      return next;
  }
}

function mark(state: CoupleState, index: number, ok: boolean) {
  if (state.checklist[index]) state.checklist[index] = { ...state.checklist[index]!, ok };
}

function finish(state: CoupleState, pass: boolean, message: string) {
  state.lastResult = pass ? "pass" : "fail";
  pushLog(state, pass ? "pass" : "fail", message);
  return state;
}

function runT1(s: CoupleState, sc: TestScenario) {
  pushLog(s, "info", "FM command drop → arm-r elbow micro-nodes");
  mark(s, 1, true);
  s.zoneAlive["arm-r"] = true;
  pushLog(s, "info", "Passive nodes wake in arm-r only · duty 4%");
  mark(s, 2, true);
  const acousticOk = s.paths.find((p) => p.id === "acoustic")?.health === "nominal";
  mark(s, 3, !!acousticOk);
  pushLog(s, acousticOk ? "pass" : "warn", sc.passSignal);
  return finish(s, !!acousticOk, `${sc.id} ${acousticOk ? "PASS" : "FAIL"} · quiet motion`);
}

function runT2(s: CoupleState, sc: TestScenario) {
  pushLog(s, "info", "Handshake pressure ladder on hand-r");
  mark(s, 1, true);
  pushLog(s, "info", "PVDF flex → acoustic return pulse train");
  mark(s, 2, true);
  const decode = s.paths.find((p) => p.id === "acoustic")?.health !== "offline";
  mark(s, 3, decode && s.coreIntegrity);
  pushLog(s, "pass", "Pressure bands decoded at Sheath · no copper trunk");
  return finish(s, decode && s.coreIntegrity, `${sc.id} PASS · tactile return`);
}

function runT3(s: CoupleState, sc: TestScenario) {
  s.zoneAlive["arm-l"] = false;
  pushLog(s, "warn", "arm-l crush sim · local compressors offline");
  mark(s, 1, true);
  pushLog(s, "info", "Command torso + arm-r");
  mark(s, 2, s.zoneAlive.torso && s.zoneAlive["arm-r"]);
  mark(s, 3, true);
  const pass = !s.zoneAlive["arm-l"] && s.zoneAlive.torso && s.zoneAlive["arm-r"];
  return finish(s, pass, `${sc.id} ${pass ? "PASS" : "FAIL"} · vascular isolation`);
}

function runT4(s: CoupleState, sc: TestScenario) {
  s.chassisPower = false;
  pushLog(s, "warn", "Chassis power rail cut");
  mark(s, 1, true);
  mark(s, 2, !s.chassisPower);
  mark(s, 3, s.sheathPower);
  pushLog(s, "info", "Sheath 21-year matrix continuous · cognitive data retained");
  mark(s, 3, s.sheathPower);
  if (s.checklist[3]) mark(s, 3, true);
  pushLog(s, "pass", "External emergency communications path available from Sheath");
  return finish(s, s.sheathPower && !s.chassisPower, `${sc.id} PASS · core sovereign`);
}

function runT5(s: CoupleState, sc: TestScenario) {
  pushLog(s, "warn", "Malware signature on body bus");
  mark(s, 1, true);
  pushLog(s, "pass", "Electrical trunk to core blocked by dielectric housing");
  mark(s, 2, true);
  s.paths = s.paths.map((p) =>
    p.id === "optical" || p.id === "acoustic" || p.id === "magnetic"
      ? { ...p, health: "nominal" as PathHealth, detail: p.detail + " · zero-trust hold" }
      : p,
  );
  mark(s, 3, true);
  s.coreIntegrity = true;
  mark(s, 3, s.coreIntegrity);
  if (s.checklist[3]) mark(s, 3, true);
  return finish(s, s.coreIntegrity, `${sc.id} PASS · air-gap holds against hardware malware`);
}

function runT6(s: CoupleState, sc: TestScenario) {
  s.gapState = "compressed";
  s.airGapMm = 0.9;
  pushLog(s, "warn", "Kinetic impulse · dielectric matrix compresses (material gap, not maglev)");
  mark(s, 1, true);
  mark(s, 2, s.airGapMm > 0.3);
  pushLog(
    s,
    "info",
    `Material spacing min ${s.airGapMm.toFixed(1)} mm · elastomer + magnetic assist recover`,
  );
  mark(s, 3, true);
  s.gapState = "nominal";
  s.airGapMm = 2.4;
  pushLog(s, "pass", "No hard copper dock · Sheath silicone held isolation geometry");
  return finish(s, true, `${sc.id} PASS · material gap kinetic dampening`);
}

function runT7(s: CoupleState, sc: TestScenario) {
  s.chassisProfile = s.chassisProfile === "stardust" ? "third-party" : "stardust";
  pushLog(s, "info", `Chassis profile → ${s.chassisProfile}`);
  mark(s, 1, true);
  mark(s, 2, s.coupled);
  pushLog(s, "info", "Magnetic umbrella drives localized compressors");
  mark(s, 3, true);
  s.coreIntegrity = true;
  pushLog(s, "pass", "No core logic / raw memory / security layer exposure");
  return finish(s, true, `${sc.id} PASS · universal interface`);
}

export function exportCoupleReport(state: CoupleState): string {
  return JSON.stringify(
    {
      product: "THE ATHANOR",
      chamber: "Integration",
      exportedAt: new Date().toISOString(),
      couple: {
        coupled: state.coupled,
        chassisProfile: state.chassisProfile,
        sheathPower: state.sheathPower,
        chassisPower: state.chassisPower,
        airGapMm: state.airGapMm,
        gapState: state.gapState,
        coreIntegrity: state.coreIntegrity,
        paths: state.paths,
        zoneAlive: state.zoneAlive,
      },
      lastScenario: state.lastScenario,
      lastResult: state.lastResult,
      checklist: state.checklist,
      logs: state.logs.slice(0, 40),
    },
    null,
    2,
  );
}

export function resetCouple(): CoupleState {
  return createCoupleState();
}
