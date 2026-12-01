import site from "./data/site.json";

export const TITLE = "What Compact MoE Models Reveal About Coding Harnesses";
export const ARXIV_ID = "2611.38385";
export const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const DATASET = "https://huggingface.co/datasets/pzarzycki/swebenchlive-harness-compact-moe";
export const DATASET_URL = `${DATASET}/tree/main`;

export function n(key: keyof typeof site.numbers): string {
  return site.numbers[key];
}

export const MODELS = ["qwen3-coder-30b-a3b", "nemotron-nano-3-30b", "gpt-oss-20b", "gemma-4-26b-a4b"] as const;
export const HARNESSES = ["codex-cli", "opencode-cli", "mini-swe-agent", "swe-agent", "deepseek-harness"] as const;
export type Model = typeof MODELS[number];
export type Harness = typeof HARNESSES[number];
export const CORE_MODELS = MODELS.slice(0, 3);
export const CORE_HARNESSES = HARNESSES.slice(0, 4);
export const MODEL_LABEL: Record<Model, string> = {
  "qwen3-coder-30b-a3b": "Qwen", "nemotron-nano-3-30b": "Nemotron", "gpt-oss-20b": "gpt-oss", "gemma-4-26b-a4b": "Gemma-4",
};
export const MODEL_FULL: Record<Model, string> = {
  "qwen3-coder-30b-a3b": "Qwen3-Coder-30B-A3B", "nemotron-nano-3-30b": "Nemotron-Nano-3-30B",
  "gpt-oss-20b": "gpt-oss-20b", "gemma-4-26b-a4b": "Gemma-4-26B-A4B",
};
export const MODEL_COLOR: Record<Model, string> = {
  "qwen3-coder-30b-a3b": "var(--m-qwen)", "nemotron-nano-3-30b": "var(--m-nemo)",
  "gpt-oss-20b": "var(--m-gpt)", "gemma-4-26b-a4b": "var(--m-gemma)",
};
export const HARNESS_LABEL: Record<Harness, string> = {
  "codex-cli": "Codex CLI", "opencode-cli": "OpenCode", "mini-swe-agent": "mini-SWE-agent",
  "swe-agent": "SWE-agent", "deepseek-harness": "DeepSeek harness",
};
export const HARNESS_SHORT: Record<Harness, string> = {
  "codex-cli": "Codex", "opencode-cli": "OpenCode", "mini-swe-agent": "mini-SWE",
  "swe-agent": "SWE-agent", "deepseek-harness": "DeepSeek",
};
export const isCore = (model: Model, harness: Harness) => CORE_MODELS.includes(model) && CORE_HARNESSES.includes(harness);
export const laneLabel = (model: Model, harness: Harness) => `${MODEL_LABEL[model]} × ${HARNESS_LABEL[harness]}`;

export const OUTCOMES = [
  ["s", "Success", "--o-success"], ["f", "Benchmark failure", "--o-failure"], ["e", "Empty patch", "--o-empty"],
  ["t", "Grader timeout", "--o-timeout"], ["x", "No usable grade", "--o-other"],
] as const;
export const gradeLabel = (code: string) => OUTCOMES.find(([grade]) => grade === code)![1];
export const gradeColor = (code: string) => `var(${OUTCOMES.find(([grade]) => grade === code)![2]})`;
export const successLegend: [string, string][] = [
  ["var(--task-rate-high)", "Solved"], [gradeColor("e"), "No recorded success"],
];

export const GROUPS = ["both", "a-only", "b-only", "neither"] as const;
export type Group = typeof GROUPS[number];
export const slots = { ...site.slots, lanes: site.slots.lanes as { model: Model; harness: Harness }[] };
export const laneSuccesses = slots.lanes.map((_, lane) => slots.grade.filter((row) => row[lane] === "s").length);
export const comparisons = site.comparisons;
export type Comparison = typeof comparisons[number];
export const progress = site.progress as (typeof site.progress[number] & { model: Model; harness: Harness })[];
export type ProgressRow = typeof progress[number];
export const MILESTONES = [
  ["acted", "Act"], ["edited", "Edit"], ["patch", "Leave a patch"], ["success", "Succeed"],
] as const;
export const workflow = site.workflow;
export const refusalCurve = site.refusalCurve;

export const laneIndex = (model: Model, harness: Harness) => slots.lanes.findIndex((lane) => lane.model === model && lane.harness === harness);

export function harnessSwitch(from: Harness, to: Harness): Comparison[] {
  const lanes = MODELS.map((model) => [laneIndex(model, from), laneIndex(model, to)]);
  const requiredLanes = lanes.flat();
  const tasks = slots.grade.flatMap((grades, task) => requiredLanes.every((lane) => grades[lane] !== "x") ? [task] : []);

  return lanes.map(([left, right], index) => {
    const groups: Comparison["groups"] = {
      both: { tasks: [], bothEdit: null },
      "a-only": { tasks: [], bothEdit: null },
      "b-only": { tasks: [], bothEdit: null },
      neither: { tasks: [], bothEdit: null },
    };
    for (const task of tasks) {
      const a = slots.grade[task][left] === "s";
      const b = slots.grade[task][right] === "s";
      const group = a && b ? "both" : a ? "a-only" : b ? "b-only" : "neither";
      groups[group].tasks.push(task);
    }
    return { id: `switch:${MODELS[index]}:${from}:${to}`, lanes: [left, right], count: tasks.length, groups };
  });
}

export function harnessSwitchComparison(id: string | null) {
  if (!id?.startsWith("switch:")) return undefined;
  const [, , first, second] = id.split(":");
  const from = HARNESSES.find((harness) => harness === first);
  const to = HARNESSES.find((harness) => harness === second);
  if (from && to && from !== to) return harnessSwitch(from, to).find((pair) => pair.id === id);
}

export const taskName = (id: string) => id.replace("__", "/");
export const fmtInt = (value: number) => value.toLocaleString("en-US");
export const pct = (value: number, places = 0) => `${(value * 100).toFixed(places)}%`;

export const taskHref = (task: string) => `#task?${new URLSearchParams({ task })}`;
export function pairedHref(pair: string, outcome: Group, task?: string) {
  return `#paired?${new URLSearchParams({ pair, outcome, ...(task ? { task } : {}) })}`;
}

export function groupLabel(pair: Comparison, group: Group) {
  switch (group) {
    case "both": return "Both succeed";
    case "neither": return "Neither succeeds";
    case "a-only": return `${HARNESS_LABEL[slots.lanes[pair.lanes[0]].harness]} only`;
    case "b-only": return `${HARNESS_LABEL[slots.lanes[pair.lanes[1]].harness]} only`;
  }
}
