import { useEffect, useState } from "react";
import {
  Comparison, GROUPS, Group, HARNESSES, HARNESS_LABEL, HARNESS_SHORT, MILESTONES, MODELS,
  MODEL_FULL, MODEL_LABEL, OUTCOMES, comparisons, fmtInt, gradeColor, gradeLabel, groupLabel, harnessSwitchComparison,
  isCore, laneIndex, laneLabel, laneSuccesses, n, pairedHref, progress, slots, taskHref, taskName,
} from "../data";
import { Figure } from "../components/ui";
import { SlotMatrix } from "../components/SlotMatrix";
import { ProgressCells } from "./Control";

const ALL_TASKS = slots.tasks.map((_, index) => index);
const SUCCESSES = slots.grade.map((row) => [...row].filter((code) => code === "s").length);
const TRACE_LABEL: Record<string, string> = {
  a: "Matched capture", d: "Capture from a different attempt or outcome", m: "No captured trajectory",
};

function useAnchorQuery(id: string) {
  const read = () => {
    const [anchor, query] = window.location.hash.slice(1).split("?", 2);
    return new URLSearchParams(anchor === id ? query : "");
  };
  const [params, setParams] = useState(read);
  useEffect(() => {
    const update = () => {
      setParams(read());
      if (window.location.hash.startsWith(`#${id}?`)) {
        document.getElementById(id)?.scrollIntoView();
      }
    };
    window.addEventListener("hashchange", update);
    update();
    return () => window.removeEventListener("hashchange", update);
  }, [id]);
  return params;
}

function TaskPicker({ candidates, selected, onSelect, searchId }: {
  candidates: number[]; selected: number | undefined; onSelect: (index: number) => void; searchId: string;
}) {
  return (
    <div className="tasklist" aria-label="Matching issues" id={searchId}>
      {candidates.map((index) => (
        <button key={index} className={selected === index ? "on" : undefined} aria-pressed={selected === index}
          onClick={() => onSelect(index)}>
          <span>{taskName(slots.tasks[index].id)}</span>
          <span className="mono" title="Lanes solving this issue">{SUCCESSES[index]}/20</span>
        </button>
      ))}
      {candidates.length === 0 && <p className="note empty-results">No issues match this search.</p>}
    </div>
  );
}

function taskMatches(index: number, query: string) {
  const { id, repo, language } = slots.tasks[index];
  const normalized = query.trim().toLowerCase();
  return [id, repo, language].some((field) => field.toLowerCase().includes(normalized));
}

function RunCard({ task, lane, showEdit }: { task: number; lane: number; showEdit: boolean }) {
  const { model, harness } = slots.lanes[lane];
  const grade = slots.grade[task][lane];
  const trace = slots.trace[task][lane];
  const edit = slots.edit[task][lane];
  const executed = slots.executed[task][lane];
  return (
    <div className="run-card">
      <h4>{HARNESS_LABEL[harness]}</h4>
      <div className="note">{MODEL_FULL[model]}</div>
      <dl>
        <div><dt>Grade</dt><dd><span className="sw grade-dot" style={{ background: gradeColor(grade) }} /> {gradeLabel(grade)}</dd></div>
        <div><dt>Trace</dt><dd>{TRACE_LABEL[trace]}</dd></div>
        {showEdit && edit !== "x" && <div><dt>Executable edit attempt</dt><dd>{edit === "y" ? "Recorded" : "None recorded"}</dd></div>}
        {executed !== null && <div><dt>Coded executable actions</dt><dd>{fmtInt(executed)}</dd></div>}
      </dl>
    </div>
  );
}

const comparisonLabel = (pair: Comparison) => {
  const [a, b] = pair.lanes.map((lane) => slots.lanes[lane]);
  return `${MODEL_LABEL[a.model]} · ${HARNESS_LABEL[a.harness]} / ${HARNESS_LABEL[b.harness]}`;
};

function PairedExplorer() {
  const params = useAnchorQuery("paired");
  const id = params.get("pair");
  const selectedSwitch = harnessSwitchComparison(id);
  const pair = selectedSwitch ?? comparisons.find((item) => item.id === id) ?? comparisons[0];
  const options = selectedSwitch ? [selectedSwitch, ...comparisons] : comparisons;
  const cohort = selectedSwitch ? "shared by all four models in the selected harnesses"
    : pair.id === "qwen-codex-mini" ? "two-configuration cohort" : "four-configuration cohort";
  const group = GROUPS.find((item) => item === params.get("outcome")) ?? "b-only";
  return (
    <div id="paired">
      <Figure title="Compare two configurations" sub={`${pair.count} jointly eligible issues · ${cohort}`}>
        <label className="select-label">
          Comparison
          <select value={pair.id} onChange={(event) => { window.location.hash = pairedHref(event.target.value, "both"); }}>
            {options.map((item) => <option key={item.id} value={item.id}>{comparisonLabel(item)}</option>)}
          </select>
        </label>
        <nav className="comparison-groups" aria-label="Paired outcome">
          {GROUPS.map((key) => (
            <a key={key} href={pairedHref(pair.id, key)} aria-current={key === group ? "true" : undefined}>
              {groupLabel(pair, key)} <strong>{pair.groups[key].tasks.length}</strong>
            </a>
          ))}
        </nav>
        <PairedTasks key={`${pair.id}:${group}:${params.get("task") ?? ""}`} pair={pair} group={group} task={params.get("task")} />
      </Figure>
    </div>
  );
}

function PairedTasks({ pair, group, task }: { pair: Comparison; group: Group; task: string | null }) {
  const { tasks, bothEdit } = pair.groups[group];
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState(tasks.find((index) => slots.tasks[index].id === task));
  const candidates = tasks.filter((index) => taskMatches(index, search));
  const selected = chosen !== undefined && candidates.includes(chosen) ? chosen : candidates[0];
  return (
    <div className="explorer">
      <div>
        <label className="field-label" htmlFor="paired-search">Search this outcome group</label>
        <input id="paired-search" className="search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <TaskPicker candidates={candidates} selected={selected} onSelect={setChosen} searchId="paired-issues" />
        <p className="note">{fmtInt(candidates.length)} matching issues. Counts at right show successes across all 20 lanes.</p>
      </div>
      <div aria-live="polite">
        {selected !== undefined && (
          <>
            <p className="task-heading">{taskName(slots.tasks[selected].id)}</p>
            <div className="case-runs">
              {pair.lanes.map((lane) => <RunCard key={lane} task={selected} lane={lane} showEdit={bothEdit !== null} />)}
            </div>
            <p className="note"><a href={taskHref(slots.tasks[selected].id)}>See all lanes for this issue →</a></p>
          </>
        )}
        {bothEdit !== null && <p className="note">{bothEdit} of {tasks.length} issues in this outcome group have a recorded executable edit attempt in both runs.</p>}
      </div>
    </div>
  );
}

function LaneExplorer() {
  const [selected, setSelected] = useState(laneIndex(MODELS[0], "swe-agent"));
  const lane = slots.lanes[selected];
  const row = progress.find((item) => item.model === lane.model && item.harness === lane.harness);
  return (
    <Figure title="Lane explorer" sub="Successful grades out of all assigned issues per lane.">
      <div className="explorer lane-explorer">
        <div>
          <div className="heat lane-grid">
            <div />
            {HARNESSES.map((harness) => <div key={harness} className="hd">{HARNESS_SHORT[harness]}</div>)}
            {MODELS.map((model) => (
              <div className="lane-grid-row" key={model}>
                <div className="rl">{MODEL_LABEL[model]}</div>
                {HARNESSES.map((harness) => {
                  const index = laneIndex(model, harness);
                  const successes = laneSuccesses[index];
                  const extension = !isCore(model, harness);
                  return (
                    <button key={harness} className={`cell${selected === index ? " on" : ""}${extension ? " ext" : ""}`}
                      aria-pressed={selected === index} aria-label={`${laneLabel(model, harness)}, ${successes} successes${extension ? ", extension" : ""}`}
                      onClick={() => setSelected(index)} style={{ backgroundColor: `color-mix(in srgb, var(--c-model) ${8 + successes * .32}%, var(--heat0))` }}>
                      {successes}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="note">Hatching marks separately run extensions.</p>
        </div>
        <div aria-live="polite">
          <p className="task-heading">{laneLabel(lane.model, lane.harness)}</p>
          <p className="note">{isCore(lane.model, lane.harness) ? "Primary block" : "Separate extension"} · {n("nTasks")} assigned slots</p>
          <dl className="grade-counts">
            {OUTCOMES.map(([grade, label]) => (
              <div key={grade}>
                <dt><span className="sw grade-dot" style={{ background: gradeColor(grade) }} /> {label}</dt>
                <dd>{slots.grade.filter((grades) => grades[selected] === grade).length}</dd>
              </div>
            ))}
          </dl>
          {row && (
            <div className="table-scroll">
              <table className="dtable progress-table">
                <caption>Progress on {row.count} eligible slots with matched captures</caption>
                <thead><tr>{MILESTONES.map(([key, label]) => <th scope="col" key={key}>{label}</th>)}</tr></thead>
                <tbody><tr><ProgressCells row={row} /></tr></tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Figure>
  );
}

function TaskExplorer() {
  const params = useAnchorQuery("task");
  return (
    <div id="task">
      <Figure title="Task explorer" sub={`Look up any of the ${n("nTasks")} issues by repository, instance ID, or language.`}>
        <TaskSelection key={params.get("task") ?? ""} taskId={params.get("task")} />
      </Figure>
    </div>
  );
}

function TaskSelection({ taskId }: { taskId: string | null }) {
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState(ALL_TASKS.find((index) => slots.tasks[index].id === taskId));
  const candidates = ALL_TASKS.filter((index) => taskMatches(index, search));
  const selected = chosen !== undefined && candidates.includes(chosen) ? chosen : candidates[0];
  const task = selected === undefined ? undefined : slots.tasks[selected];
  const pull = task?.id.match(/-(\d+)$/)?.[1];
  return (
    <div className="explorer">
      <div>
        <label className="field-label" htmlFor="task-search">Search all issues</label>
        <input id="task-search" className="search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <TaskPicker candidates={candidates} selected={selected} onSelect={setChosen} searchId="all-issues" />
      </div>
      {task && selected !== undefined && (
        <div aria-live="polite">
          <p className="task-heading">{taskName(task.id)}</p>
          <p className="note">{task.language} · Issue created {task.created} · Solved by {SUCCESSES[selected]} of 20 lanes</p>
          <p className="note">
            Gold patch {task.goldFiles} {task.goldFiles === 1 ? "file" : "files"}, {task.goldLines} lines
            {pull && <> · <a href={`https://github.com/${task.repo}/pull/${pull}`} target="_blank" rel="noopener">Benchmark pull request ↗</a></>}
          </p>
          <div className="table-scroll" role="region" tabIndex={0} aria-label="All lane outcomes for this issue">
            <table className="dtable task-outcomes">
              <thead><tr><th scope="col">Model</th>{HARNESSES.map((harness) => <th key={harness} scope="col">{HARNESS_SHORT[harness]}</th>)}</tr></thead>
              <tbody>
                {MODELS.map((model) => (
                  <tr key={model}>
                    <th scope="row">{MODEL_LABEL[model]}</th>
                    {HARNESSES.map((harness) => {
                      const lane = laneIndex(model, harness);
                      const grade = slots.grade[selected][lane];
                      const executed = slots.executed[selected][lane];
                      return (
                        <td key={harness} className={isCore(model, harness) ? undefined : "extension-cell"}>
                          <span className="sw grade-dot" style={{ background: gradeColor(grade) }} /> {gradeLabel(grade)}
                          {slots.trace[selected][lane] !== "a" && <small>{TRACE_LABEL[slots.trace[selected][lane]]}</small>}
                          {executed !== null && <small>{fmtInt(executed)} coded executable actions</small>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note">Shaded cells mark separately run extensions.</p>
        </div>
      )}
    </div>
  );
}

export function Explorer() {
  const [showMatrix, setShowMatrix] = useState(false);
  return (
    <section id="explorer" className="wide">
      <div className="col"><h2>Explore the runs</h2></div>
      <PairedExplorer />
      <LaneExplorer />
      <TaskExplorer />
      <details id="common" className="evidence matrix-details" onToggle={(event) => setShowMatrix(event.currentTarget.open)}>
        <summary>Outcome matrix across all 20 lanes</summary>
        {showMatrix && <SlotMatrix />}
      </details>
    </section>
  );
}
