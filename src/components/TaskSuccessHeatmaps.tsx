import { useRef } from "react";
import { HARNESSES, HARNESS_SHORT, MODELS, MODEL_LABEL, laneIndex, slots } from "../data";
import { Figure } from "./ui";
import { useTaskStrips } from "./useTaskStrips";

const RATE_COLORS = ["--task-rate-low", "--task-rate-mid", "--task-rate-high"] as const;
const HARNESS_ROWS = HARNESSES.map((harness) => ({
  label: HARNESS_SHORT[harness],
  lanes: MODELS.map((model) => laneIndex(model, harness)),
}));
const MODEL_ROWS = MODELS.map((model) => ({
  label: MODEL_LABEL[model],
  lanes: HARNESSES.map((harness) => laneIndex(model, harness)),
}));
const RATES = [...HARNESS_ROWS, ...MODEL_ROWS].map(({ lanes }) =>
  slots.grade.map((row) => lanes.filter((lane) => row[lane] === "s").length / lanes.length),
);

export function TaskSuccessHeatmaps() {
  const ref = useRef<HTMLDivElement>(null);
  useTaskStrips(ref, RATES, RATE_COLORS, 9);
  const panels = [
    { title: "By harness", unit: "Share of four models", rows: HARNESS_ROWS, offset: 0 },
    { title: "By model", unit: "Share of five harnesses", rows: MODEL_ROWS, offset: HARNESS_ROWS.length },
  ];
  return (
    <Figure title="Task success across models and harnesses" sub="Same task order as the fingerprints.">
      <div ref={ref} className="task-heatmaps">
        {panels.map(({ title, unit, rows, offset }) => (
          <section className="task-heatmap" key={title} aria-label={title}>
            <h3>{title} <span>{unit} that solved each task</span></h3>
            {rows.map(({ label }, row) => {
              const index = offset + row;
              const solved = RATES[index].filter((rate) => rate > 0).length;
              const summary = `${label}. ${solved} of ${RATES[index].length} tasks have at least one recorded success.`;
              return (
                <div className="task-heatmap-row" key={label}>
                  <span>{label}</span>
                  <canvas data-task-strip={index} role="img" aria-label={summary} title={summary} />
                </div>
              );
            })}
          </section>
        ))}
        <div className="task-heatmap-scale" aria-label="Share solved from zero to one hundred percent">
          <span className="task-heatmap-gradient" aria-hidden="true" />
          <div className="task-heatmap-ticks">
            {[0, 25, 50, 75, 100].map((percent) => <span key={percent}>{percent}%</span>)}
          </div>
        </div>
      </div>
    </Figure>
  );
}
