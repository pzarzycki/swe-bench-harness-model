import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dataPath = new URL("../src/data/site.json", import.meta.url);
const payload = readFileSync(dataPath, "utf8");
const { numbers, slots, comparisons, progress, workflow, refusalCurve } = JSON.parse(payload);
const integer = (key) => Number(numbers[key].replaceAll(",", ""));

for (const entry of readdirSync(new URL("../src", import.meta.url), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.tsx?$/.test(entry.name)) continue;
  const source = readFileSync(`${entry.parentPath}/${entry.name}`, "utf8");
  for (const [, key] of source.matchAll(/\bn\("([A-Za-z0-9]+)"\)/g)) {
    assert(Object.hasOwn(numbers, key), `${entry.name} uses missing number ${key}`);
  }
}

assert(!/\b(?:export_id|provider_model_id|unit_id|provenance|trace_path_or_uri)\b|final-20261019|\.(?:csv|parquet)\b/.test(payload),
  "Private provenance or source fields in public data");
assert.equal(slots.tasks.length, integer("nTasks"));
assert.equal(slots.lanes.length, 20);
assert.equal(slots.grade.join("").length, integer("nSlots"));
assert.equal([...slots.trace.join("")].filter((trace) => trace !== "m").length, integer("nCaptured"));
for (let task = 0; task < slots.tasks.length; task++) {
  assert.match(slots.grade[task], /^[sfetx]{20}$/);
  assert.match(slots.trace[task], /^[adm]{20}$/);
  assert.match(slots.edit[task], /^[ynx]{20}$/);
  assert.equal(slots.executed[task].length, slots.lanes.length);
  for (let lane = 0; lane < slots.lanes.length; lane++) {
    if (slots.trace[task][lane] !== "a") {
      assert.equal(slots.executed[task][lane], null, "Action counts require a matched capture");
      assert.equal(slots.edit[task][lane], "x", "Edit flags require a matched capture");
    }
  }
}

const kinds = { both: [true, true], "a-only": [true, false], "b-only": [false, true], neither: [false, false] };
const [qwen, nemotron, coverage] = comparisons;
const cohort = (pair) => Object.values(pair.groups).flatMap((group) => group.tasks).sort((a, b) => a - b);
assert.equal(comparisons.length, 3);
assert.deepEqual(comparisons.map(({ id }) => id), ["qwen-mini-swe", "nemotron-mini-swe", "qwen-codex-mini"]);
assert.deepEqual(cohort(qwen), cohort(nemotron), "The rank reversal requires one shared four-way cohort");
for (const pair of comparisons) {
  assert.equal(new Set(cohort(pair)).size, pair.count);
  assert.equal(cohort(pair).length, pair.count);
  assert.deepEqual(Object.keys(pair.groups), Object.keys(kinds));
  for (const [kind, expected] of Object.entries(kinds)) {
    const { tasks, bothEdit } = pair.groups[kind];
    let edited = 0;
    for (const task of tasks) {
      const grades = pair.lanes.map((lane) => slots.grade[task][lane]);
      assert(!grades.includes("x"), "Ineligible outcome in paired comparison");
      assert.deepEqual(grades.map((grade) => grade === "s"), expected);
      if (bothEdit !== null) {
        const edits = pair.lanes.map((lane) => slots.edit[task][lane]);
        assert(!edits.includes("x"), "Paired edit counts require two observed flags");
        if (edits.every((edit) => edit === "y")) edited++;
      }
    }
    if (bothEdit !== null) assert.equal(edited, bothEdit);
  }
}
for (const [pair, code] of [[qwen, "Q"], [nemotron, "N"]]) {
  const { both, "a-only": mini, "b-only": swe } = pair.groups;
  assert.equal(pair.count, integer("coopTasks"));
  assert.equal(both.tasks.length + mini.tasks.length, integer(`coop${code}Mini`));
  assert.equal(both.tasks.length + swe.tasks.length, integer(`coop${code}Swe`));
  assert.equal(mini.tasks.length + swe.tasks.length, integer(`coop${code}Discordant`));
  assert.equal(mini.bothEdit + swe.bothEdit, integer(`coop${code}DiscordantBothEdit`));
}
assert.equal(coverage.count, integer("covQCodMiniN"));
assert.equal(coverage.groups.both.tasks.length, integer("covQCodMiniBoth"));
assert.equal(coverage.groups.both.tasks.length + coverage.groups["a-only"].tasks.length, integer("covQCodMiniA"));
assert.equal(coverage.groups.both.tasks.length + coverage.groups["b-only"].tasks.length, integer("covQCodMiniB"));
assert.equal(coverage.groups["a-only"].tasks.length + coverage.groups["b-only"].tasks.length, integer("covQCodMiniDiscordant"));

assert.equal(progress.length, 12);
assert.equal(progress.reduce((total, row) => total + row.count, 0), integer("coopBehaviorRows"));
for (const { count, acted, edited, patch, success } of progress) {
  assert(count >= acted && acted >= edited && edited >= patch && patch >= success && success >= 0);
}
assert.deepEqual(workflow.map((row) => row.feature), ["sh_edit", "sh_plan", "sh_read", "sh_search"]);
assert(workflow.every((row) => row.scale === "logit"));
assert.equal(refusalCurve.length, 40);
for (const [model, code] of [["qwen3-coder-30b-a3b", "Q"], ["gpt-oss-20b", "G"]]) {
  for (const event of ["edit_attempt", "offered_executed"]) {
    const rows = refusalCurve.filter((row) => row.model_id === model && row.event === event);
    assert.deepEqual(rows.map((row) => row.call_distance).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert(rows.every((row) => row.slots === integer(`seq${code}Slots`)));
    if (event === "edit_attempt") {
      const three = rows.find((row) => row.call_distance === 3);
      assert.equal(`${(100 * three.fraction).toFixed(1)}%`, numbers[`seq${code}EditThreePct`]);
    }
  }
}
console.log("Site data checks passed for the paired cohorts, graded slots, workflow and refusal curves.");
