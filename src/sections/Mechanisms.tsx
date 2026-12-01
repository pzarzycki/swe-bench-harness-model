import { useState } from "react";
import { CaseStudy } from "../components/CaseStudy";
import { Figure, Legend, Seg, useWidth } from "../components/ui";
import { MODEL_COLOR, MODEL_LABEL, MODELS, n, pairedHref, pct, refusalCurve } from "../data";

const MODELS_IN_CURVE = [MODELS[0], MODELS[2]] as const;
type Event = "edit_attempt" | "offered_executed";

function RefusalCurve() {
  const [event, setEvent] = useState<Event>("edit_attempt");
  const [ref, width] = useWidth<HTMLDivElement>();
  const x = (call: number) => 47 + (call - 1) / 9 * (width - 64);
  const y = (share: number) => 166 - share * 148;
  const series = MODELS_IN_CURVE.map((model) => ({
    model, rows: refusalCurve.filter((r) => r.model_id === model && r.event === event)
      .sort((a, b) => a.call_distance - b.call_distance),
  }));
  return (
    <Figure title="What happened in the calls after the refusal?"
      sub={`Verified Codex exposure · ${n("seqQSlots")} Qwen runs · ${n("seqGSlots")} gpt-oss runs`}
      controls={<Seg<Event> label="Recorded response" value={event} onChange={setEvent}
        options={[["edit_attempt", "Edit attempt"], ["offered_executed", "Offered action executed"]]} />}
      table={{
        head: ["Model", "Calls", "Reached event", "Share", "95% interval"],
        rows: series.flatMap(({ model, rows }) => rows.map((r) => [
          MODEL_LABEL[model], r.call_distance, `${r.numerator}/${r.slots}`, pct(r.fraction, 1),
          `${pct(r.ci_low, 1)}–${pct(r.ci_high, 1)}`,
        ])),
      }}
      caption="Shaded bands show pointwise 95% task-bootstrap intervals. Every qualifying run remains in the denominator, including captures that end before a horizon. Call 1 is the first decision after receipt of the refusal.">
      <Legend items={MODELS_IN_CURVE.map((model) => [MODEL_COLOR[model], MODEL_LABEL[model]])} />
      <div ref={ref} className="chart-wrap">
        <svg width={width} height="213" role="img"
          aria-label={`Share of Qwen and gpt-oss runs that record ${event === "edit_attempt" ? "an executed edit attempt" : "an executable action using an offered tool"} by each call after receipt of the refusal.`}>
          <g className="axis">
            {[0, .25, .5, .75, 1].map((share) => (
              <g key={share}>
                <line x1={x(1)} x2={x(10)} y1={y(share)} y2={y(share)} />
                <text x="38" y={y(share) + 4} textAnchor="end">{pct(share)}</text>
              </g>
            ))}
            {[1, 3, 5, 10].map((call) => <text key={call} x={x(call)} y="184" textAnchor="middle">{call}</text>)}
            <text x={(x(1) + x(10)) / 2} y="206" textAnchor="middle">Model calls after receiving the refusal</text>
          </g>
          {series.map(({ model, rows }) => (
            <g key={model}>
              <polygon fill={MODEL_COLOR[model]} opacity=".18" points={[
                ...rows.map((r) => `${x(r.call_distance)},${y(r.ci_high)}`),
                ...rows.slice().reverse().map((r) => `${x(r.call_distance)},${y(r.ci_low)}`),
              ].join(" ")} />
              <polyline fill="none" stroke={MODEL_COLOR[model]} strokeWidth="2.5"
                strokeDasharray={model === MODELS[2] ? "5 3" : undefined}
                points={rows.map((r) => `${x(r.call_distance)},${y(r.fraction)}`).join(" ")} />
              {rows.map((r) => (
                <circle key={r.call_distance} cx={x(r.call_distance)} cy={y(r.fraction)} r="3.5" fill={MODEL_COLOR[model]}>
                  <title>{`${MODEL_LABEL[model]}, ${r.call_distance} calls: ${r.numerator}/${r.slots} (${pct(r.fraction, 1)})`}</title>
                </circle>
              ))}
            </g>
          ))}
        </svg>
      </div>
    </Figure>
  );
}

const METAMASK = "MetaMask__metamask-mobile-17198";

export function Mechanisms() {
  return (
    <section id="mechanisms" className="col">
      <span id="fragility" aria-hidden="true" />
      <h2>After a tool refusal</h2>
      <p>
        Codex instructed models to use <code>apply_patch</code> even when the tool was absent from the menu.
        The comparison follows Qwen and gpt-oss runs that received the same verified refusal under a common prompt and menu.
      </p>
      <RefusalCurve />
      <div className="table-scroll">
        <table className="dtable outcome-table">
          <caption>Runs with a recorded executed edit attempt</caption>
          <thead><tr><th scope="col">Observation window</th><th scope="col">Qwen</th><th scope="col">gpt-oss</th><th scope="col">Difference, pp (95% interval)</th></tr></thead>
          <tbody>
            <tr>
              <th scope="row">Within three calls</th><td>{n("seqQEditThreePct")}</td><td>{n("seqGEditThreePct")}</td>
              <td>{n("seqDiffEditThree")} ({n("seqDiffEditThreeLo")} to {n("seqDiffEditThreeHi")})</td>
            </tr>
            <tr>
              <th scope="row">Across remaining captures</th><td>{n("seqQEditEventualPct")}</td><td>{n("seqGEditEventualPct")}</td>
              <td>{n("seqDiffEditEventual")} ({n("seqDiffEditEventualLo")} to {n("seqDiffEditEventualHi")})</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="note">
        Differences are Qwen minus gpt-oss in percentage points. Qwen led at three calls. The difference across the remaining
        captures was imprecise, and those captures span different lengths.
      </p>
      <CaseStudy task={METAMASK} title="An offered shell route after refusal"
        href={pairedHref("qwen-codex-mini", "both", METAMASK)}
        runs={[
          {
            harness: "Codex CLI", grade: "Success",
            summary: "After the refusal, Qwen read and searched, then edited through the offered shell tool. The retained patch passed grading.",
            conversation: "96107899ab9717c73efb2418dbad353aea3ffd7080cab804fb3a41d6b6d9b860",
            calls: "Refusal at message 27, received at call 12. Shell edit at call 14, messages 32–33.",
          },
          {
            harness: "mini-SWE-agent", grade: "Success",
            summary: "On the same issue, Qwen acted through mini-SWE-agent’s shell interface and also left a successful patch.",
            conversation: "f5b0aebbf21a1823e46503438f61401bca2b18f2426778c5f15f89708bf74074",
            calls: "First shell command at call 0, message 2. Shell edit at call 3, message 8.",
          },
        ]} />
    </section>
  );
}
