import { HarnessSwitch } from "../components/HarnessSwitch";
import { TaskFingerprints } from "../components/TaskFingerprints";
import { TaskSuccessHeatmaps } from "../components/TaskSuccessHeatmaps";
import { MODELS, laneIndex, n, slots } from "../data";

const COVERED_TASKS = slots.grade.filter((row) => row.includes("s")).length;
const DEEPSEEK = laneIndex(MODELS[0], "deepseek-harness");
const SWE = laneIndex(MODELS[0], "swe-agent");
const QWEN_PAIRED_GRADES = slots.grade.filter((row) => row[DEEPSEEK] !== "x" && row[SWE] !== "x");
const DEEPSEEK_SOLVES = QWEN_PAIRED_GRADES.filter((row) => row[DEEPSEEK] === "s").length;
const SWE_SOLVES = QWEN_PAIRED_GRADES.filter((row) => row[SWE] === "s").length;
const SHARED_SOLVES = QWEN_PAIRED_GRADES.filter((row) => row[DEEPSEEK] === "s" && row[SWE] === "s").length;
const CHANGED_OUTCOMES = DEEPSEEK_SOLVES + SWE_SOLVES - 2 * SHARED_SOLVES;

export function Interaction() {
  return (
    <section id="interaction" className="col opening-result">
      <h2>Which issues get solved?</h2>
      <p>
        At least one pairing solved <strong>{COVERED_TASKS} of {n("nTasks")} issues</strong>.
        Each model solved issues that no other model did. Each harness solved issues that no other harness did.
      </p>
      <TaskFingerprints />
      <p>
        The heatmaps show how consistently each issue was solved.
        At the blue end of the scale, all four models succeeded under that harness, or the same model succeeded under all five harnesses.
      </p>
      <TaskSuccessHeatmaps />
      <p>
        Switching harnesses can change which model leads. The slope chart shows the ranking on a shared set of issues, and the bars show how many solves each model gains and loses.
      </p>
      <HarnessSwitch />
      <aside className="inline-case">
        <h3>Nearly equal totals, {CHANGED_OUTCOMES} different outcomes</h3>
        <p>
          Looking at Qwen alone, {QWEN_PAIRED_GRADES.length} issues had usable grades in both harnesses.
          DeepSeek solved <strong>{DEEPSEEK_SOLVES}</strong> and SWE-agent solved <strong>{SWE_SOLVES}</strong>,
          with <strong>{SHARED_SOLVES} shared successes</strong>.
        </p>
      </aside>
    </section>
  );
}
