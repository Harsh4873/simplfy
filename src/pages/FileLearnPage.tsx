import { useEffect, useState } from "react";
import { VisualPlate } from "../visuals/VisualPlate";
import { FILE_LESSON_STEPS, STEP_META, learnFileRoute, libraryNoteRoute, recallNoteRoute, toHash, type LessonStep, type Route } from "../app/routes";
import type { StudioApi } from "../studio/useStudio";
import type { LibraryItem } from "../library/db";
import { lessonFromNote } from "../lesson/fromNote";
import { cx } from "../ui/cx";
import { onTabListKeyDown } from "../ui/tablist";
import { textKey } from "../ui/textKey";

function FileStepNav({
  id,
  step,
  navigate,
}: {
  id: string;
  step: LessonStep;
  navigate: (route: Route) => void;
}) {
  return (
    <div
      className="step-track"
      data-steps={FILE_LESSON_STEPS.length}
      role="tablist"
      aria-label="Lesson steps"
      onKeyDown={onTabListKeyDown}
    >
      {FILE_LESSON_STEPS.map((item) => (
        <a
          key={item}
          id={`file-lesson-tab-${item}`}
          role="tab"
          aria-selected={item === step}
          aria-controls="file-lesson-panel"
          tabIndex={item === step ? 0 : -1}
          className={cx("step-tab", item === step && "is-active")}
          href={toHash(learnFileRoute(id, item))}
          onClick={(event) => {
            event.preventDefault();
            navigate(learnFileRoute(id, item));
          }}
        >
          <span className="step-n">{STEP_META[item].n}</span>
          {STEP_META[item].label}
        </a>
      ))}
    </div>
  );
}

export function FileLearnPage({
  api,
  item,
  step,
  navigate,
}: {
  api: StudioApi;
  item: LibraryItem;
  step: LessonStep;
  navigate: (route: Route) => void;
}) {
  const lesson = lessonFromNote(item);
  const cards = api.recall.filter((card) => card.noteId === item.id);
  const className = item.collectionId
    ? api.collections.find((row) => row.id === item.collectionId)?.name
    : undefined;

  useEffect(() => {
    if (!api.ready) return;
    void api.touchFileLesson({ id: item.id, name: item.name, collectionId: item.collectionId }, step);
  }, [api.ready, api.touchFileLesson, item.id, item.name, item.collectionId, step]);

  const go = (next: LessonStep) => navigate(learnFileRoute(item.id, next));

  return (
    <article className="page learn-page">
      <header className="lesson-head">
        <p className="kicker">
          <span className="pill">{className ? `From ${className}` : "Your file"}</span>
        </p>
        <h1>{lesson.title}</h1>
        <p className="dek">{lesson.dek}</p>
      </header>
      <FileStepNav id={item.id} step={step} navigate={navigate} />
      <div id="file-lesson-panel" role="tabpanel" aria-labelledby={`file-lesson-tab-${step}`}>
      {step === "teach" ? (
        <div className="lesson-body">
          <section>
            {lesson.plain.map((para, index) => (
              <p key={textKey(para, index)} className="prose">
                {para}
              </p>
            ))}
          </section>
          {lesson.figure ? <VisualPlate spec={lesson.figure.spec} kicker={lesson.figure.kicker} /> : null}
          <section>
            <h2>What it covers</h2>
            <ul className="watch-list">
              {lesson.watchFor.map((row, index) => (
                <li key={textKey(row, index)}>{row}</li>
              ))}
            </ul>
          </section>
          <button type="button" className="solid" onClick={() => go("example")}>
            Go through it section by section
          </button>
        </div>
      ) : null}
      {step === "example" ? <FileExample lesson={lesson} onNext={() => go("practice")} /> : null}
      {step === "practice" ? (
        <FilePractice
          item={item}
          cards={cards}
          onNext={() => go("say-back")}
          onStudy={() => navigate(recallNoteRoute(item.id))}
        />
      ) : null}
      {step === "say-back" ? (
        <FileSayBack
          lesson={lesson}
          onSource={() => navigate(libraryNoteRoute(item.id, item.collectionId))}
        />
      ) : null}
      </div>
    </article>
  );
}

function FileExample({
  lesson,
  onNext,
}: {
  lesson: ReturnType<typeof lessonFromNote>;
  onNext: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    setIndex(0);
    setShowAll(false);
  }, [lesson.title]);
  const current = lesson.steps[Math.min(index, lesson.steps.length - 1)];
  return (
    <div className="lesson-body">
      <h2>{lesson.title}</h2>
            <div className="step-nav">
        <button type="button" className="ghost" onClick={() => setShowAll((value) => !value)}>
          {showAll ? "One at a time" : "Show all sections"}
        </button>
      </div>
      {showAll ? (
        <ol className="worked-all">
          {lesson.steps.map((row) => (
            <li key={row.title} className="step">
              <h3>{row.title}</h3>
              <p>{row.body}</p>
            </li>
          ))}
        </ol>
      ) : current ? (
        <div className="step">
          <p className="kicker">
            Section {index + 1} of {lesson.steps.length}
          </p>
          <h3>{current.title}</h3>
          <p>{current.body}</p>
        </div>
      ) : null}
      {!showAll && lesson.steps.length > 1 ? (
        <div className="step-nav">
          <button type="button" className="ghost" disabled={index === 0} onClick={() => setIndex((n) => n - 1)}>
            Back
          </button>
          <button
            type="button"
            className="ghost"
            disabled={index >= lesson.steps.length - 1}
            onClick={() => setIndex((n) => n + 1)}
          >
            Next section
          </button>
        </div>
      ) : null}
      {showAll || index >= lesson.steps.length - 1 ? <p className="takeaway">{lesson.takeaway}</p> : null}
      <button type="button" className="solid" onClick={onNext}>
        Practice
      </button>
    </div>
  );
}

function FilePractice({
  item,
  cards,
  onNext,
  onStudy,
}: {
  item: LibraryItem;
  cards: StudioApi["recall"];
  onNext: () => void;
  onStudy: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [item.id]);
  const card = cards[Math.min(index, Math.max(cards.length - 1, 0))];
  if (!card) {
    return (
      <div className="lesson-body">
        <p className="kicker">Practice</p>
        <h2>No flashcards yet</h2>
        <p className="lede">
          Add headings or longer paragraphs to this file to get practice questions.
        </p>
        <button type="button" className="solid" onClick={onNext}>
          Explain it in your own words
        </button>
      </div>
    );
  }
  return (
    <div className="lesson-body">
      <p className="kicker">
        Question {index + 1} of {cards.length}
      </p>
      <h2>From this file</h2>
      <p className="prompt">{card.prompt}</p>
      {flipped ? <p className="prose">{card.answer}</p> : <p className="hint">Answer it yourself, then check.</p>}
      <div className="step-nav">
        <button type="button" className="ghost" onClick={() => setFlipped((value) => !value)}>
          {flipped ? "Hide the answer" : "Show the answer"}
        </button>
        <button
          type="button"
          className="ghost"
          disabled={index === 0}
          onClick={() => {
            setIndex((n) => n - 1);
            setFlipped(false);
          }}
        >
          Previous
        </button>
        <button
          type="button"
          className="ghost"
          disabled={index >= cards.length - 1}
          onClick={() => {
            setIndex((n) => n + 1);
            setFlipped(false);
          }}
        >
          Next card
        </button>
        <button type="button" className="ghost" onClick={onStudy}>
          Study all the flashcards
        </button>
      </div>
      <button type="button" className="solid" onClick={onNext}>
        Explain it in your own words
      </button>
    </div>
  );
}

function FileSayBack({
  lesson,
  onSource,
}: {
  lesson: ReturnType<typeof lessonFromNote>;
  onSource: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    setDraft("");
    setRevealed(false);
  }, [lesson.title]);
  return (
    <div className="lesson-body">
      <h2>Explain this file in your own words</h2>
      <p className="prompt">{lesson.sayBackPrompt}</p>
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
        <button type="button" className="solid" onClick={onSource}>
          Back to the file
        </button>
      </div>
      {revealed ? <p className="prose">{lesson.sayBackModel}</p> : null}
    </div>
  );
}
