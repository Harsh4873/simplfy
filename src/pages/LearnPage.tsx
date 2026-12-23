import { useEffect, useRef, useState } from "react";
import { VisualPlate } from "../visuals/VisualPlate";
import { lessonFromModule } from "../lesson/fromModule";
import type { StudyModule } from "../catalog/types";
import type { Route, LessonStep } from "../app/routes";
import { LESSON_STEPS, STEP_META, toHash } from "../app/routes";
import type { StudioApi } from "../studio/useStudio";
import { CheckCard } from "../quiz/CheckCard";
import { sayBackItem } from "../lesson/fromModule";
import { PapersBoard } from "../papers/PapersBoard";
import { cx } from "../ui/cx";
import { onTabListKeyDown } from "../ui/tablist";
import { ExternalLink } from "../ui/ExternalLink";
import { textKey } from "../ui/textKey";

function StepNav({
  id,
  step,
  navigate,
}: {
  id: string;
  step: LessonStep;
  navigate: (route: Route) => void;
}) {
  return (
    <div className="step-track" role="tablist" aria-label="Lesson steps" onKeyDown={onTabListKeyDown}>
      {LESSON_STEPS.map((item) => (
        <a
          key={item}
          id={`lesson-tab-${item}`}
          role="tab"
          aria-selected={item === step}
          aria-controls="lesson-panel"
          tabIndex={item === step ? 0 : -1}
          className={cx("step-tab", item === step && "is-active")}
          href={toHash({ name: "learn", id, step: item })}
          onClick={(event) => {
            event.preventDefault();
            navigate({ name: "learn", id, step: item });
          }}
        >
          <span className="step-n">{STEP_META[item].n}</span>
          {STEP_META[item].label}
        </a>
      ))}
    </div>
  );
}

function TeachStep({ module, onNext }: { module: StudyModule; onNext: () => void }) {
  const { overlay } = lessonFromModule(module);
  return (
    <div className="lesson-body">
      <section>
        {overlay.plain.map((para, index) => (
          <p key={textKey(para, index)} className="prose">
            {para}
          </p>
        ))}
      </section>
      {overlay.analogy ? (
        <aside className="callout analogy">
          <h2>{overlay.analogy.title}</h2>
          <p>{overlay.analogy.body}</p>
        </aside>
      ) : null}
      <VisualPlate spec={module.visual} />
      {overlay.whyItMatters ? (
        <section>
          <h2>Why it matters</h2>
          <p className="prose">{overlay.whyItMatters}</p>
        </section>
      ) : null}
      {overlay.watchFor.length ? (
        <section>
          <h2>Common mistakes</h2>
          <ul className="watch-list">
            {overlay.watchFor.map((item, index) => (
              <li key={textKey(item, index)}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {module.aliases.length ? (
        <p className="also">Also called {module.aliases.slice(0, 8).join(", ")}</p>
      ) : null}
      <button type="button" className="solid" onClick={onNext}>
        See a worked example
      </button>
    </div>
  );
}

function ExampleStep({ module, onNext }: { module: StudyModule; onNext: () => void }) {
  const [step, setStep] = useState(0);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    setStep(0);
    setShowAll(false);
  }, [module.id]);

  const current = module.example.steps[step];
  return (
    <div className="lesson-body">
      <h2>{module.example.title}</h2>
      <p className="prose">{module.example.setup}</p>
      <div className="step-nav">
        <button type="button" className="ghost" onClick={() => setShowAll((value) => !value)}>
          {showAll ? "One at a time" : "Show all steps"}
        </button>
      </div>
      {showAll ? (
        <ol className="worked-all">
          {module.example.steps.map((row) => (
            <li key={row.title} className="step">
              <h3>{row.title}</h3>
              <p>{row.body}</p>
              {row.expression ? <div className="formula-eq">{row.expression}</div> : null}
            </li>
          ))}
        </ol>
      ) : (
        <div className="step">
          <p className="kicker">
            Step {step + 1} of {module.example.steps.length}
          </p>
          <h3>{current.title}</h3>
          <p>{current.body}</p>
          {current.expression ? <div className="formula-eq">{current.expression}</div> : null}
        </div>
      )}
      {!showAll ? (
        <div className="step-nav">
          <button type="button" className="ghost" disabled={step === 0} onClick={() => setStep((n) => n - 1)}>
            Back
          </button>
          <button
            type="button"
            className="ghost"
            disabled={step >= module.example.steps.length - 1}
            onClick={() => setStep((n) => n + 1)}
          >
            Next step
          </button>
        </div>
      ) : null}
      {showAll || step >= module.example.steps.length - 1 ? (
        <p className="takeaway">{module.example.takeaway}</p>
      ) : null}
      <button type="button" className="solid" onClick={onNext}>
        Practice
      </button>
    </div>
  );
}

function PracticeStep({
  module,
  api,
  onNext,
}: {
  module: StudyModule;
  api: StudioApi;
  onNext: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [scratch, setScratch] = useState("");

  useEffect(() => {
    setIndex(0);
    setScratch("");
  }, [module.id]);

  const item = module.check[index] ?? module.check[0];
  return (
    <div className="lesson-body">
      <p className="kicker">
        Question {index + 1} of {module.check.length}
      </p>
      <h2>Practice questions</h2>
      <p className="section-dek">
        Pick an answer. Questions you miss are added to your flashcards.
      </p>
      <label className="scratch">
        Notes
        <textarea
          rows={4}
          value={scratch}
          onChange={(event) => setScratch(event.target.value)}
          placeholder="Work it out here if you like"
        />
      </label>
      <CheckCard moduleId={module.id} item={item} onMiss={(id, check) => void api.missCheck(id, check)} />
      <div className="step-nav">
        <button
          type="button"
          className="ghost"
          disabled={index === 0}
          onClick={() => {
            setIndex((n) => n - 1);
            setScratch("");
          }}
        >
          Previous
        </button>
        <button
          type="button"
          className="ghost"
          disabled={index >= module.check.length - 1}
          onClick={() => {
            setIndex((n) => n + 1);
            setScratch("");
          }}
        >
          Next question
        </button>
      </div>
      <button type="button" className="solid" onClick={onNext}>
        Explain it in your own words
      </button>
    </div>
  );
}

function SayBackStep({
  module,
  api,
  onNext,
}: {
  module: StudyModule;
  api: StudioApi;
  onNext: () => void;
}) {
  const lesson = lessonFromModule(module);
  const [draft, setDraft] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [parkedId, setParkedId] = useState<string | null>(null);
  const [parkNote, setParkNote] = useState<string | null>(null);
  const [parking, setParking] = useState(false);
  const parkGeneration = useRef(0);
  const onDeck = Boolean(
    parkedId || api.recall.some((row) => row.moduleId === module.id && row.checkId === "say-back" && !row.noteId),
  );

  useEffect(() => {
    parkGeneration.current += 1;
    setDraft("");
    setRevealed(false);
    setParkedId(null);
    setParkNote(null);
    setParking(false);
  }, [module.id]);

  return (
    <div className="lesson-body">
      <h2>Explain it in your own words</h2>
      <p className="prompt">{lesson.overlay.sayBackPrompt}</p>
      <label className="scratch">
        Your words
        <textarea
          rows={7}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a few sentences."
        />
      </label>
      <div className="step-nav">
        <button type="button" className="ghost" onClick={() => setRevealed(true)} disabled={revealed}>
          Show a sample answer
        </button>
        <button
          type="button"
          className="ghost"
          disabled={parking || onDeck}
          onClick={() => {
            if (parking || onDeck) return;
            const generation = parkGeneration.current;
            setParking(true);
            void api.parkCheck(module.id, sayBackItem(module)).then((id) => {
              if (generation !== parkGeneration.current || !id) return;
              setParkedId(id);
              setParkNote("Added to your flashcards.");
            }).finally(() => {
              if (generation === parkGeneration.current) setParking(false);
            });
          }}
        >
          {onDeck ? "In your flashcards" : "Add to flashcards"}
        </button>
        {onDeck ? (
          <button
            type="button"
            className="ghost"
            disabled={parking}
            onClick={() => {
              const card = api.recall.find((row) => row.moduleId === module.id && row.checkId === "say-back" && !row.noteId);
              const id = card?.id ?? parkedId;
              setParkedId(null);
              setParkNote(null);
              if (id) void api.clearRecall(id);
            }}
          >
            Remove from flashcards
          </button>
        ) : null}
      </div>
      {parkNote ? <p className="hint" role="status">{parkNote}</p> : null}
      {revealed ? (
        <aside className="callout model">
          <p className="kicker">Sample answer</p>
          <p>{lesson.overlay.sayBackModel}</p>
        </aside>
      ) : null}
      <button type="button" className="solid" onClick={onNext}>
        Read the full notes
      </button>
    </div>
  );
}

function formulas(module: StudyModule) {
  return module.formulas ?? [];
}

function RelatedTopics({
  module,
  api,
  onOpen,
}: {
  module: StudyModule;
  api: StudioApi;
  onOpen: (module: StudyModule) => void;
}) {
  const related = module.related.map((id) => api.byId.get(id)).filter((row): row is StudyModule => Boolean(row));
  if (!related.length) return null;
  return (
    <section className="related">
      <h3>Related topics</h3>
      <ul className="map-list">
        {related.map((row) => (
          <li key={row.id}>
            <button type="button" className="text-btn" onClick={() => onOpen(row)}>
              {row.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ShelfStep({
  module,
  api,
  onOpen,
  onPapers,
}: {
  module: StudyModule;
  api: StudioApi;
  onOpen: (module: StudyModule) => void;
  onPapers: () => void;
}) {
  return (
    <div className="lesson-body shelf-step">
      <h2>{module.deepTitle}</h2>
      <div className="story">
        {module.story.map((para, index) => (
          <p key={textKey(para, index)}>{para}</p>
        ))}
      </div>
      <div className="deep">
        {module.deep.map((para, index) => (
          <p key={textKey(para, index)}>{para}</p>
        ))}
      </div>
      {formulas(module).map((formula) => (
        <figure className="formula" key={formula.id}>
          <figcaption>{formula.label}</figcaption>
          <div className="formula-eq">{formula.expression}</div>
          <p>{formula.note}</p>
        </figure>
      ))}
      <RelatedTopics module={module} api={api} onOpen={onOpen} />
      <footer className="sources">
        <h3>Sources</h3>
        <ul>
          {module.sources.map((source) => (
            <li key={source.title}>
              {source.url ? (
                <ExternalLink href={source.url}>{source.title}</ExternalLink>
              ) : (
                <span>{source.title}</span>
              )}
              <span className="muted"> ({source.license})</span>
            </li>
          ))}
        </ul>
      </footer>
      {module.domain === "tb" ? (
        <p className="hint">For study only. Follow current WHO or CDC guidance when treating patients.</p>
      ) : null}
      <button type="button" className="solid" onClick={onPapers}>
        Papers for this topic
      </button>
    </div>
  );
}

function PapersStep({
  module,
  onLookup,
}: {
  module: StudyModule;
  onLookup: (q: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const gene = module.visual.kind === "gene-track" ? module.visual.gene : "";
  return (
    <div className="lesson-body">
      <h2>Papers for this topic</h2>
      <form
        className="paste lookup-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) onLookup(draft.trim());
        }}
      >
        <label htmlFor="lesson-paper-q">Search papers by gene, drug or method</label>
        <div className="search-row">
          <input
            id="lesson-paper-q"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={gene || "rpoB, bedaquiline, TnSeq"}
          />
          <button type="submit" className="ghost">
            Search
          </button>
        </div>
      </form>
      <PapersBoard query="" module={module} />
    </div>
  );
}

export function LearnPage({
  api,
  id,
  step,
  navigate,
}: {
  api: StudioApi;
  id: string;
  step: LessonStep;
  navigate: (route: Route) => void;
}) {
  const module = api.byId.get(id);

  useEffect(() => {
    if (!api.ready || !module) return;
    void api.touchLesson(module, step);
  }, [api.ready, api.touchLesson, module, step]);

  if (!module) {
    return (
      <div className="page">
        <h1>Lesson not found</h1>
        <p className="lede">That lesson doesn’t exist. Search for a topic or browse them all.</p>
        <button type="button" className="solid" onClick={() => navigate({ name: "shelf" })}>
          Browse all topics
        </button>
      </div>
    );
  }

  const go = (next: LessonStep) => navigate({ name: "learn", id: module.id, step: next });
  const openRelated = (related: StudyModule) => {
    void api.remember(`module:${related.id}`);
    navigate({ name: "learn", id: related.id, step: "teach" });
  };

  return (
    <article className="page learn-page">
      <header className="lesson-head">
        <p className="kicker">
          <span className={cx("domain", module.domain)}>{module.domain === "tb" ? "TB" : "Statistics"}</span>
        </p>
        <h1>{module.title}</h1>
        <p className="dek">{module.dek}</p>
      </header>
      <StepNav id={module.id} step={step} navigate={navigate} />
      <div id="lesson-panel" role="tabpanel" aria-labelledby={`lesson-tab-${step}`}>
      {step === "teach" ? <TeachStep module={module} onNext={() => go("example")} /> : null}
      {step === "example" ? <ExampleStep module={module} onNext={() => go("practice")} /> : null}
      {step === "practice" ? <PracticeStep module={module} api={api} onNext={() => go("say-back")} /> : null}
      {step === "say-back" ? <SayBackStep module={module} api={api} onNext={() => go("shelf")} /> : null}
      {step === "shelf" ? (
        <ShelfStep module={module} api={api} onOpen={openRelated} onPapers={() => go("papers")} />
      ) : null}
      {step === "papers" ? (
        <PapersStep
          module={module}
          onLookup={(q) => {
            void api.touchPapers(q);
            navigate({ name: "papers", q });
          }}
        />
      ) : null}
      </div>
    </article>
  );
}
