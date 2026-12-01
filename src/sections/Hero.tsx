import { ARXIV_ID, DATASET_URL, HARNESSES, HARNESS_LABEL, MODELS, MODEL_FULL, PAPER_URL, TITLE, n } from "../data";

export function Hero() {
  return (
    <header className="hero col">
      <h1>{TITLE}</h1>
      <p className="lede">
        We evaluated four compact open-weight MoE models across five coding harnesses on the same {n("nTasks")} SWE-bench-Live issues.
        Changing the harness reversed model rankings and changed which issues a model solved,
        often even when both runs attempted edits.
      </p>
      <dl className="hero-meta">
        <div>
          <dt>Author</dt>
          <dd>Pawel Zarzycki</dd>
        </div>
        <div>
          <dt>Published</dt>
          <dd><time dateTime="2026-11">Nov 2026</time></dd>
        </div>
        <div>
          <dt>Paper</dt>
          <dd><a className="hero-paper" href={PAPER_URL} target="_blank" rel="noopener">arXiv:{ARXIV_ID}</a></dd>
        </div>
        <div>
          <dt>Dataset</dt>
          <dd><a href={DATASET_URL} target="_blank" rel="noopener" aria-label="Hugging Face dataset">Hugging Face</a></dd>
        </div>
      </dl>
      <nav className="hero-links" aria-label="Study sections">
        <a href="#interaction">Results</a>
        <a href="#explorer">Explorer</a>
      </nav>
    </header>
  );
}

export function StudyIntro() {
  return (
    <div className="col study-intro">
      <p>
        Switching coding harnesses can help one model and hurt another. On the same {n("coopTasks")} issues,
        Qwen solved more with SWE-agent than with mini-SWE-agent, and Nemotron solved fewer.
        A leaderboard built with one harness can therefore point to a different model than the one you would choose
        for another. Even when the total barely changes, switching harnesses can change which issues a model solves.
        We studied this on {n("nTasks")} tasks from{" "}
        <a href="https://huggingface.co/datasets/SWE-bench-Live/MultiLang" target="_blank" rel="noopener">SWE-bench-Live MultiLang</a>,
        which grades patches for real GitHub issues across several programming languages.
        Comparing runs on the same issue reveals where they diverge, from cases where one run never executes a tool action
        to cases where both attempt edits and still earn different grades.
      </p>
      <dl>
        <dt>Models</dt>
        <dd>{MODELS.map((model) => MODEL_FULL[model]).join(", ")}</dd>
        <dt>Harnesses</dt>
        <dd>{HARNESSES.map((harness) => HARNESS_LABEL[harness]).join(", ")}</dd>
      </dl>
    </div>
  );
}
