import { useMemo, useState } from "react";
import {
  GROUPS, HARNESSES, HARNESS_LABEL, HARNESS_SHORT, MODEL_COLOR, MODEL_LABEL,
  fmtInt, groupLabel, harnessSwitch, pairedHref, slots,
  type Comparison, type Harness, type Model,
} from "../data";
import { Figure, useWidth } from "./ui";

type SwitchRow = { model: Model; left: number; right: number; lost: number; gained: number };

const DASHES = [undefined, "6 4", "2 3", "8 3 2 3"];
const y = (count: number) => 185 - (count / 120) * 150;

function SlopeChart({ rows, from, to }: { rows: SwitchRow[]; from: Harness; to: Harness }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const left = Math.max(117, width * .21);
  const right = width - Math.max(94, width * .21);
  const summary = rows.map(({ model, left, right }) => `${MODEL_LABEL[model]}: ${left} to ${right}`).join(". ");
  return (
    <div ref={ref} className="chart-wrap switch-slope">
      <svg width={width} height="217" role="img"
        aria-label={`Issues solved from ${HARNESS_LABEL[from]} to ${HARNESS_LABEL[to]}. ${summary}.`}>
        <g className="axis">
          <text x="0" y="15">Issues solved</text>
          {[0, 40, 80, 120].map((count) => (
            <g key={count}>
              <text x="20" textAnchor="end" y={y(count) + 4}>{count}</text>
              <line x1="31" x2={width - 1} y1={y(count)} y2={y(count)} />
            </g>
          ))}
        </g>
        {rows.map(({ model, left: a, right: b }, index) => (
          <g key={model} stroke={MODEL_COLOR[model]}>
            <line x1={left} y1={y(a)} x2={right} y2={y(b)} strokeWidth="2.7" strokeDasharray={DASHES[index]} />
            <circle cx={left} cy={y(a)} r="3.6" fill={MODEL_COLOR[model]} />
            <circle cx={right} cy={y(b)} r="3.6" fill={MODEL_COLOR[model]} />
          </g>
        ))}
        {(["left", "right"] as const).map((side) => {
          const isLeft = side === "left";
          const x = isLeft ? left : right;
          const edge = x + (isLeft ? -1 : 1) * 10;
          const labels = rows.map(({ model, [side]: count }) => ({ model, count, labelY: y(count) }))
            .sort((a, b) => a.labelY - b.labelY);
          // Place labels in score order and keep them separated, including ties.
          for (let i = 1; i < labels.length; i++) {
            labels[i].labelY = Math.max(labels[i].labelY, labels[i - 1].labelY + 16);
          }
          let limit = 186;
          for (const label of [...labels].reverse()) {
            label.labelY = Math.min(label.labelY, limit);
            limit = label.labelY - 16;
          }
          return labels.map(({ model, count, labelY }) => (
            <g key={`${side}-${model}`}>
              <line x1={x} y1={y(count)} x2={edge} y2={labelY} stroke={MODEL_COLOR[model]} />
              <text className="rank-label halo" x={edge + (isLeft ? -3 : 3)} y={labelY}
                dominantBaseline="central" textAnchor={isLeft ? "end" : "start"}>
                {MODEL_LABEL[model]} {count}
              </text>
            </g>
          ));
        })}
        <text x={left - 5} y="210" textAnchor="middle" className="lbl">{HARNESS_SHORT[from]}</text>
        <text x={right + 5} y="210" textAnchor="middle" className="lbl">{HARNESS_SHORT[to]}</text>
      </svg>
    </div>
  );
}

function SwitchBars({ rows }: { rows: SwitchRow[] }) {
  return (
    <table className="switch-bars">
      <caption>Changes in solved issues</caption>
      <thead>
        <tr><th scope="col">Model</th><th scope="col">Lost</th><th scope="col">Gained</th><th scope="col">Net</th></tr>
      </thead>
      <tbody>
        {rows.map(({ model, lost, gained }) => {
          const net = gained - lost;
          return (
            <tr key={model}>
              <th scope="row">{MODEL_LABEL[model]}</th>
              <td><div className="switch-bar is-lost">
                <span>{lost}</span><i aria-hidden="true"><b style={{ width: `${lost}%` }} /></i>
              </div></td>
              <td><div className="switch-bar is-gained">
                <i aria-hidden="true"><b style={{ width: `${gained}%` }} /></i><span>{gained}</span>
              </div></td>
              <td>{net > 0 ? `+${net}` : net < 0 ? `−${-net}` : 0}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function OutcomeDetails({ pairs }: { pairs: Comparison[] }) {
  return (
    <details className="switch-details">
      <summary>Paired outcome counts</summary>
      <div className="table-scroll">
        <table className="dtable outcome-table">
          <caption>Select a count to inspect the runs.</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              {["Both", "From only", "To only", "Neither"].map((label) => <th key={label} scope="col">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {pairs.map((pair) => {
              const model = MODEL_LABEL[slots.lanes[pair.lanes[0]].model];
              return (
                <tr key={pair.id}>
                  <th scope="row">{model}</th>
                  {GROUPS.map((group) => {
                    const count = pair.groups[group].tasks.length;
                    return <td key={group}>{count > 0
                      ? <a href={pairedHref(pair.id, group)} aria-label={`${count} issues, ${model}, ${groupLabel(pair, group)}`}>{count}</a>
                      : count}</td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

export function HarnessSwitch() {
  const [from, setFrom] = useState<Harness>("mini-swe-agent");
  const [to, setTo] = useState<Harness>("swe-agent");
  const pairs = useMemo(() => harnessSwitch(from, to), [from, to]);
  const rows = pairs.map(({ lanes, groups }) => {
    const both = groups.both.tasks.length;
    const lost = groups["a-only"].tasks.length;
    const gained = groups["b-only"].tasks.length;
    return { model: slots.lanes[lanes[0]].model, left: both + lost, right: both + gained, lost, gained };
  });
  return (
    <div id="harness-switch">
      <Figure title="What changes when you switch harnesses?">
        <div className="switch-controls">
          {([
            { label: "From", value: from, exclude: to, change: setFrom },
            { label: "To", value: to, exclude: from, change: setTo },
          ]).map(({ label, value, exclude, change }) => (
            <label key={label} className="select-label">
              {label}
              <select value={value} title={HARNESS_LABEL[value]} onChange={(event) => change(event.target.value as Harness)}>
                {HARNESSES.map((harness) => (
                  <option key={harness} value={harness} disabled={harness === exclude}>{HARNESS_SHORT[harness]}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <p className="switch-cohort" aria-live="polite">
          <strong>{fmtInt(pairs[0].count)} issues</strong> graded for all four models in both harnesses
        </p>
        <SlopeChart rows={rows} from={from} to={to} />
        <SwitchBars rows={rows} />
        <OutcomeDetails pairs={pairs} />
      </Figure>
    </div>
  );
}
