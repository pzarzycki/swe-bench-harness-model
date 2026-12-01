import { useState } from "react";
import { CaseStudy } from "../components/CaseStudy";
import { Figure, Legend, Seg, useWidth } from "../components/ui";
import {
  CORE_MODELS, CORE_HARNESSES, HARNESS_LABEL, MILESTONES, MODEL_COLOR, MODEL_LABEL,
  Model, ProgressRow, fmtInt, n, pairedHref, pct, progress, workflow,
} from "../data";

export function ProgressCells({ row }: { row: ProgressRow }) {
  return (
    <>
      {MILESTONES.map(([key]) => {
        const share = row[key] / row.count;
        return (
          <td key={key} title={`${row[key]} of ${row.count}`}>
            <span>{pct(share, 1)}</span>
            <span className="minibar" aria-hidden="true">
              <i style={{ width: pct(share, 3), background: MODEL_COLOR[row.model] }} />
            </span>
          </td>
        );
      })}
    </>
  );
}

function ProgressProfiles() {
  const [model, setModel] = useState<Model>(CORE_MODELS[0]);
  const rows = CORE_HARNESSES.map((harness) => progress.find((r) => r.model === model && r.harness === harness)!);
  return (
    <Figure title="Progress across harnesses" sub={`${n("coopBehaviorRows")} eligible slots with matched captures in the common-cohort block`}
      controls={<Seg value={model} onChange={setModel} label="Model for progress profiles"
        options={CORE_MODELS.map((id) => [id, MODEL_LABEL[id]])} />}
      caption="Each percentage uses the eligible matched slots shown for that lane. A retained patch can imply acting or editing.">
      <div className="table-scroll">
        <table className="dtable progress-table" aria-label={`${MODEL_LABEL[model]} progress profiles`}>
          <thead><tr><th scope="col">Harness</th>{MILESTONES.map(([key, label]) => <th scope="col" key={key}>{label}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.harness}>
                <th scope="row">{HARNESS_LABEL[row.harness]} <small>{fmtInt(row.count)} slots</small></th>
                <ProgressCells row={row} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Figure>
  );
}

const COMPONENTS = [
  ["model", "Model and serving", "var(--c-model)"],
  ["harness", "Harness", "var(--c-harness)"],
  ["inter", "Pairing", "var(--c-inter)"],
] as const;
const FEATURES: Record<string, string> = { sh_edit: "Editing", sh_plan: "Planning", sh_read: "Reading", sh_search: "Searching" };

function WorkflowChart() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const upper = Math.max(...workflow.flatMap((row) => COMPONENTS.map(([component]) => row[`sd_${component}_hi`])));
  const domain = Math.ceil(upper * 4) / 4;
  const left = 80;
  const x = (value: number) => left + value / domain * (width - left - 18);
  return (
    <Figure title="Task-adjusted variation in workflow"
      sub="Common-cohort block · standard deviations for action shares on the logit scale"
      caption="Bars show pointwise 95% task-bootstrap intervals. Compare the components within each feature. They describe variation across the observed configurations."
      table={{
        head: ["Action share", "Slots", "Component", "SD", "95% interval"],
        rows: workflow.flatMap((row) => COMPONENTS.map(([component, label]) => [
          FEATURES[row.feature], fmtInt(row.n), label, row[`sd_${component}`].toFixed(2),
          `${row[`sd_${component}_lo`].toFixed(2)}–${row[`sd_${component}_hi`].toFixed(2)}`,
        ])),
      }}>
      <Legend items={COMPONENTS.map(([, label, color]) => [color, label])} />
      <div ref={ref} className="chart-wrap">
        <svg width={width} height="212" role="img" aria-label="In the common-cohort block, the harness estimate is largest for editing and planning. The pairing estimate is largest for reading and searching.">
          <g className="axis">
            {Array.from({ length: 5 }, (_, i) => domain * i / 4).map((value) => (
              <g key={value}>
                <line x1={x(value)} x2={x(value)} y1="6" y2="186" />
                <text x={x(value)} y="204" textAnchor="middle">{value.toFixed(2)}</text>
              </g>
            ))}
          </g>
          {workflow.map((row, index) => (
            <g key={row.feature}>
              <text className="lbl" y={19 + index * 46}>{FEATURES[row.feature]}</text>
              <text className="lbl-m small-label" y={34 + index * 46}>{fmtInt(row.n)} slots</text>
              {COMPONENTS.map(([component, label, color], offset) => {
                const y = 11 + index * 46 + offset * 12;
                const estimate = row[`sd_${component}`];
                const lo = row[`sd_${component}_lo`], hi = row[`sd_${component}_hi`];
                return (
                  <g key={component}>
                    <title>{`${FEATURES[row.feature]}, ${label}: ${estimate.toFixed(2)} (${lo.toFixed(2)}–${hi.toFixed(2)})`}</title>
                    <line x1={x(lo)} x2={x(hi)} y1={y} y2={y} stroke={color} strokeWidth="2" />
                    <circle cx={x(estimate)} cy={y} r="4" fill={color} />
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>
    </Figure>
  );
}

const TANSTACK = "TanStack__router-4629";

export function Control() {
  return (
    <section id="control" className="col">
      <span id="funnel" aria-hidden="true" />
      <h2>From action to patch</h2>
      <p>
        Some runs diverge before executing an action. On {n("pathNCodMiniRawNoExecB")} of the {n("pathNCodMiniRawStratumB")} issues
        Nemotron solved only with mini-SWE-agent, its Codex run recorded no executable action.
        Of those runs, {n("pathNCodMiniZeroRequestsB")} produced no structured request in their main model calls and
        {" "}{n("pathNCodMiniRejectedOnlyB")} produced only explicitly rejected requests.
      </p>
      <ProgressProfiles />
      <p>
        Across all 20 configurations, planning share varied most with the harness, while editing and reading varied most with the model–harness pairing.
        In the common-cohort block shown below, harness differences accounted for the largest estimated variation in both planning and editing.
      </p>
      <WorkflowChart />
      <CaseStudy task={TANSTACK} title="Scratch writes and a retained source change"
        href={pairedHref("qwen-mini-swe", "b-only", TANSTACK)}
        runs={[
          {
            harness: "mini-SWE-agent", grade: "Empty patch",
            summary: "The run wrote explanatory files. It left an empty patch for grading.",
            conversation: "79040dcc8f183974c6aec60487fcb390673e792b31f2c511330a54d5ab389dbc",
            calls: "Scratch writes at calls 3 and 6, messages 8–9 and 14–15.",
          },
          {
            harness: "SWE-agent", grade: "Success",
            summary: "The run changed router source. Local checks hit a missing script and missing pnpm. The retained patch passed benchmark grading.",
            conversation: "2a2a103c473bad51fcf17ad0bb092bc3887fa26cae61d195014abf3edc4a5030",
            calls: "Source edit at call 27, messages 56–57. Local checks at calls 28 and 30.",
          },
        ]} />
    </section>
  );
}
