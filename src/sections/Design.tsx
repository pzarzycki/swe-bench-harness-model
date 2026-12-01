import { n } from "../data";

export function Design() {
  return (
    <section id="design" className="col">
      <span id="caveats" aria-hidden="true" />
      <h2>Study scope</h2>
      <p>
        The full grid crosses four models and five harnesses on the same {n("nTasks")} SWE-bench-Live MultiLang issues
        from {n("nRepos")} repositories. We also check key findings in a block of three models and four harnesses
        that share a collection cohort and serving route.
      </p>
      <details className="evidence">
        <summary>Grading, trace coverage, and uncertainty</summary>
        <p>
          Each slot represents one retained execution. The agent deadline was {n("agentDeadline")} seconds. The grader counts
          success when at least one listed fail-to-pass test passes and no listed test fails. Grader timeouts count as
          nonsuccesses in the eligible outcome sample.
          The common-cohort block has {n("nCoreSlots")} assigned slots, {n("coopOutcomeRows")} eligible grades, and
          {" "}{n("coopBehaviorRows")} eligible grades with matching captures. Captures can omit context or call boundaries.
        </p>
        <p>
          The figures compare configured pairings. Prompts, tools, adapters, and continuation rules vary together.
          The separately run Gemma-4 and DeepSeek configurations also differ in feedback, timing, and grading.
          Workflow shares also depend on how each harness records actions. Task-bootstrap intervals measure variation
          across tasks with selected executions held fixed. The case comparisons illustrate observed paths.
        </p>
      </details>
    </section>
  );
}
