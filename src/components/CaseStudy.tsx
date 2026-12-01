import type { ReactNode } from "react";
import { DATASET_URL, taskName } from "../data";

interface CaseRun {
  harness: string;
  grade: string;
  summary: ReactNode;
  conversation: string;
  calls: string;
}

export function CaseStudy({ task, title, runs, href }: { task: string; title: string; runs: CaseRun[]; href: string }) {
  return (
    <aside className="case-study">
      <h3>{title}</h3>
      <p className="note">Qwen on {taskName(task)}</p>
      <div className="case-runs">
        {runs.map((run) => (
          <div key={run.harness}>
            <h4>{run.harness}</h4>
            <p>{run.summary}</p>
            <p className="case-grade"><strong>Benchmark grade</strong> {run.grade}</p>
          </div>
        ))}
      </div>
      <a href={href}>Inspect the run outcomes →</a>
      <details className="case-locators">
        <summary>Public trajectory locators</summary>
        <p className="note">
          Look up each conversation ID in the <a href={`${DATASET_URL}/agent-action-trajectories`} target="_blank" rel="noopener">published trajectories ↗</a>.
          Calls and messages are zero-indexed.
        </p>
        <dl>
          {runs.map((run) => (
            <div key={run.harness}>
              <dt>{run.harness}</dt>
              <dd><code>{run.conversation}</code><br />{run.calls}</dd>
            </div>
          ))}
        </dl>
      </details>
    </aside>
  );
}
