import { ARXIV_ID, DATASET_URL, PAPER_URL, TITLE, n } from "./data";
import { ThemeToggle, useScrollSpy } from "./components/ui";
import { Hero, StudyIntro } from "./sections/Hero";
import { Interaction } from "./sections/Interaction";
import { Control } from "./sections/Control";
import { Mechanisms } from "./sections/Mechanisms";
import { Design } from "./sections/Design";
import { Explorer } from "./sections/Explorer";

const TOC = [
  ["top", "Overview"], ["interaction", "Which issues get solved?"], ["control", "From action to patch"],
  ["mechanisms", "After a tool refusal"], ["design", "Study scope"], ["explorer", "Explorer"], ["about", "Data and citation"],
];
const SECTION_IDS = TOC.map(([id]) => id);

function About() {
  return (
    <footer id="about" className="col resources">
      <h2>Data and citation</h2>
      <p>The public dataset contains {n("nSlots")} retained results and {n("nCaptured")} captured trajectories, with task metadata and patches.</p>
      <p><a href={DATASET_URL} target="_blank" rel="noopener">Open the Hugging Face dataset ↗</a></p>
      <p><a href={PAPER_URL} target="_blank" rel="noopener">Read the paper on arXiv</a></p>
      <pre>{`@misc{zarzycki2026compactmoemodelsreveal,
      title={${TITLE}},
      author={Pawel Zarzycki},
      year={2026},
      eprint={${ARXIV_ID}},
      archivePrefix={arXiv},
      primaryClass={cs.AI},
      url={${PAPER_URL}},
}`}</pre>
    </footer>
  );
}

export default function App() {
  const { active, progress } = useScrollSpy(SECTION_IDS);
  return (
    <>
      <ThemeToggle />
      <div aria-hidden="true" className="progress" style={{ width: `${progress * 100}%` }} />
      <nav className="toc" aria-label="Contents">
        <h4>Contents</h4>
        {TOC.map(([id, label]) => <a key={id} href={`#${id}`} className={active === id ? "on" : undefined}>{label}</a>)}
      </nav>
      <main className="page" id="top">
        <Hero />
        <StudyIntro />
        <Interaction />
        <Control />
        <Mechanisms />
        <Design />
        <Explorer />
        <About />
      </main>
    </>
  );
}
