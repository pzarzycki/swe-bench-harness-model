import { useRef, type ReactNode } from "react";
import {
  HARNESSES, HARNESS_LABEL, MODEL_FULL, MODEL_LABEL, MODELS, laneIndex, laneLabel, laneSuccesses, n, slots, successLegend, type Harness,
} from "../data";
import { Figure, Legend } from "./ui";
import { useTaskStrips } from "./useTaskStrips";

const TASK_COUNT = slots.tasks.length;
const OUTCOME_COLORS = ["--o-empty", "--task-rate-high"] as const;
const STRIPS = slots.lanes.map((_, lane) => slots.grade.map((row) => Number(row[lane] === "s")));
const HEADINGS: Record<Harness, ReactNode> = {
  "codex-cli": HARNESS_LABEL["codex-cli"],
  "opencode-cli": <>Open<wbr />Code</>,
  "mini-swe-agent": <>mini-SWE-<wbr />agent</>,
  "swe-agent": HARNESS_LABEL["swe-agent"],
  "deepseek-harness": <>Deep<wbr />Seek</>,
};

export function TaskFingerprints() {
  const ref = useRef<HTMLTableElement>(null);
  useTaskStrips(ref, STRIPS, OUTCOME_COLORS, 5);

  return (
    <Figure title="Task fingerprints across all 20 pairings"
      sub={`One strip per issue. All ${n("nTasks")} issues appear in the same order in every cell.`}>
      <table ref={ref} className="fingerprint-grid" aria-label="Task fingerprints for four models and five harnesses">
        <thead>
          <tr>
            <th scope="col">Model</th>
            {HARNESSES.map((harness) => (
              <th scope="col" key={harness} aria-label={HARNESS_LABEL[harness]}>{HEADINGS[harness]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MODELS.map((model) => (
            <tr key={model}>
              <th scope="row" aria-label={MODEL_FULL[model]}>{MODEL_LABEL[model]}</th>
              {HARNESSES.map((harness) => {
                const lane = laneIndex(model, harness);
                const summary = `${laneLabel(model, harness)} · ${laneSuccesses[lane]} of ${TASK_COUNT} solved`;
                return (
                  <td key={harness}>
                    <canvas data-task-strip={lane} role="img" aria-label={summary} title={summary} />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <Legend items={successLegend} />
    </Figure>
  );
}
