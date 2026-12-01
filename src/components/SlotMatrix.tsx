import { useEffect, useMemo, useRef, useState } from "react";
import { HARNESS_SHORT, HARNESSES, MODELS, MODEL_LABEL, OUTCOMES, gradeColor, gradeLabel, laneIndex, slots, successLegend, taskHref, taskName } from "../data";
import { Legend, Seg, TipRows, useTheme, useTip, useWidth } from "./ui";

const LANES = MODELS.flatMap((model) => HARNESSES.map((harness) => ({ model, harness, index: laneIndex(model, harness) })));
const ROW_HEIGHT = 15;

export function SlotMatrix() {
  const [mode, setMode] = useState<"outcomes" | "success">("outcomes");
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [theme] = useTheme();
  const tip = useTip();
  const order = useMemo(() => {
    const counts = slots.grade.map((row) => [...row].filter((code) => code === "s").length);
    return slots.tasks.map((_, i) => i).sort((a, b) => counts[b] - counts[a] || a - b);
  }, []);
  const cell = width / order.length;
  const height = LANES.length * ROW_HEIGHT;

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    const ratio = Math.max(window.devicePixelRatio || 1, order.length / width);
    element.width = Math.round(width * ratio);
    element.height = Math.round(height * ratio);
    const style = getComputedStyle(document.documentElement);
    LANES.forEach(({ index }, row) => {
      order.forEach((task, col) => {
        const actual = slots.grade[task][index];
        const color = mode === "success"
          ? (actual === "s" ? "--task-rate-high" : "--o-empty")
          : gradeColor(actual).slice(4, -1);
        ctx.fillStyle = style.getPropertyValue(color).trim();
        const left = Math.floor(col * cell * ratio);
        const right = Math.floor((col + 1) * cell * ratio);
        ctx.fillRect(left, row * ROW_HEIGHT * ratio, right - left, (ROW_HEIGHT - 2) * ratio);
      });
    });
  }, [width, height, theme, order, cell, mode]);

  const cellAt = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const row = Math.floor((event.clientY - bounds.top) / ROW_HEIGHT);
    const col = Math.floor((event.clientX - bounds.left) / cell);
    return { task: order[col], lane: LANES[row] };
  };

  return (
    <>
      <div className="matrix-controls">
        <Seg label="Matrix colours" value={mode} onChange={setMode} options={[["outcomes", "All outcomes"], ["success", "Successes only"]]} />
        <Legend items={mode === "outcomes"
          ? OUTCOMES.map(([grade, label]) => [gradeColor(grade), label])
          : successLegend} />
      </div>
      <div className="matrix">
        <div aria-hidden="true">
          {LANES.map(({ model, harness }) => (
            <div className="matrix-label" key={`${model}:${harness}`}>
              {MODEL_LABEL[model]} · {HARNESS_SHORT[harness]}
            </div>
          ))}
        </div>
        <div className="chart-wrap" ref={ref}>
          <canvas ref={canvas} style={{ width, height }} role="img"
            aria-label="Assigned outcome matrix. Issues sorted from most successes to fewest. Use the task explorer for each issue’s grades."
            onMouseMove={(event) => {
              const { task, lane } = cellAt(event);
              if (task === undefined || !lane) return tip.hide();
              tip.show(event, <TipRows title={taskName(slots.tasks[task].id)} rows={[
                ["Lane", `${MODEL_LABEL[lane.model]} · ${HARNESS_SHORT[lane.harness]}`],
                ["Grade", gradeLabel(slots.grade[task][lane.index])],
              ]} />);
            }} onMouseLeave={tip.hide}
            onClick={(event) => {
              const { task } = cellAt(event);
              if (task !== undefined) window.location.hash = taskHref(slots.tasks[task].id);
            }} />
        </div>
      </div>
      <p className="note">Columns are issues, sorted by how many lanes solved them.</p>
      {tip.node}
    </>
  );
}
