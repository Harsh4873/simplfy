import { useMemo, useState } from "react";
import { lessonFromModule } from "../lesson/fromModule";
import { libraryNoteRoute, recallNoteRoute, type Route } from "../app/routes";
import type { StudioApi } from "../studio/useStudio";
import type { RecallCard } from "../library/db";
import { cx } from "../ui/cx";
import { onTabListKeyDown } from "../ui/tablist";

export function recallCursorAfterMiss(ids: string[], index: number): string | null {
  if (!ids.length) return null;
  const current = Math.min(Math.max(index, 0), ids.length - 1);
  return ids[(current + 1) % ids.length] ?? null;
}

export function recallCursorAfterKnown(ids: string[], index: number): string | null {
  if (ids.length <= 1) return null;
  const current = Math.min(Math.max(index, 0), ids.length - 1);
  return ids[(current + 1) % ids.length] ?? null;
}

function cardAnswer(api: StudioApi, card: RecallCard): { title: string; answer: string; why: string } {
  if (card.answer) {
    const note = card.noteId ? api.library.find((item) => item.id === card.noteId) : undefined;
    const label = note?.relPath?.split("/").pop() || note?.name || "From notes";
    return { title: label, answer: card.answer, why: "" };
  }
  const module = api.byId.get(card.moduleId);
  if (!module) return { title: "Unknown topic", answer: "This topic is no longer available.", why: "" };
  if (card.checkId === "say-back") {
    const overlay = lessonFromModule(module).overlay;
    return { title: module.title, answer: overlay.sayBackModel, why: overlay.sayBackPrompt };
  }
  const item = module.check.find((row) => row.id === card.checkId);
  return {
    title: module.title,
    answer: item?.answer ?? "There’s no answer saved for this question.",
    why: item?.why ?? "",
  };
}

export function RecallPage({
  api,
  classId,
  noteId,
  navigate,
}: {
  api: StudioApi;
  classId?: string;
  noteId?: string;
  navigate: (route: Route) => void;
}) {
  const deckKey = `${noteId ?? ""}|${classId ?? ""}`;
  const [cursor, setCursor] = useState<{ deck: string; id: string | null }>({ deck: deckKey, id: null });
  const [flipped, setFlipped] = useState(false);
  if (cursor.deck !== deckKey) {
    setCursor({ deck: deckKey, id: null });
    setFlipped(false);
  }
  const cards = noteId
    ? api.recall.filter((card) => card.noteId === noteId)
    : classId
      ? api.recall.filter((card) => card.collectionId === classId && card.noteId)
      : api.recall;
  const cursorId = cursor.deck === deckKey ? cursor.id : null;
  const found = cursorId ? cards.findIndex((row) => row.id === cursorId) : 0;
  const index = found >= 0 ? found : 0;
  const card = cards[index];
  const currentClass = classId ? api.collections.find((row) => row.id === classId) : undefined;
  const currentNote = noteId ? api.library.find((item) => item.id === noteId) : undefined;
  const noteDecks = api.library.filter((item) => api.recall.some((card) => card.noteId === item.id));

  const face = useMemo(() => (card ? cardAnswer(api, card) : null), [api, card]);
  const scopeLabel = currentNote?.name ?? currentClass?.name;
  const noteHead = noteDecks.slice(0, 8);
  const selectedNote = noteId ? noteDecks.find((item) => item.id === noteId) : undefined;
  const visibleNotes =
    selectedNote && !noteHead.some((item) => item.id === selectedNote.id) ? [...noteHead, selectedNote] : noteHead;
  const hasDeckTabs = api.collections.length > 0 || noteDecks.length > 0;
  const selectedTabId = !hasDeckTabs
    ? undefined
    : noteId && visibleNotes.some((item) => item.id === noteId)
      ? `recall-tab-n-${encodeURIComponent(noteId)}`
      : classId && api.collections.some((row) => row.id === classId)
        ? `recall-tab-c-${encodeURIComponent(classId)}`
        : !noteId && !classId
          ? "recall-tab-all"
          : undefined;

  if (!card || !face) {
    return (
      <div className="page">
        <h1>{scopeLabel ? currentNote ? `No flashcards left in ${scopeLabel}` : `No flashcards in ${scopeLabel} yet` : "No flashcards yet"}</h1>
        <p className="lede">
          {currentNote
            ? "If you’ve been through them all, start again with the full set. Notes without headings or full paragraphs don’t make any."
            : currentClass
              ? "Add files to this class and they become flashcards."
              : "Miss a practice question or add your own notes, and the cards show up here."}
        </p>
        {currentNote ? (
          <button type="button" className="solid" onClick={() => void api.restoreDeck(currentNote.id)}>
            Start again
          </button>
        ) : null}{" "}
        <button
          type="button"
          className={currentNote ? "ghost" : "solid"}
          onClick={() => navigate(currentNote ? libraryNoteRoute(currentNote.id, currentNote.collectionId) : { name: "desk" })}
        >
          {currentNote ? "Open the notes" : "Add your own notes"}
        </button>
      </div>
    );
  }

  const ids = cards.map((row) => row.id);

  return (
    <div className="page recall-page">
      <h1>Flashcards</h1>
      <p className="kicker">
        {scopeLabel ? `${scopeLabel}: ` : ""}card {index + 1} of {cards.length}
      </p>
      {hasDeckTabs ? (
        <div className="chips" role="tablist" aria-label="Decks" onKeyDown={onTabListKeyDown}>
          <button
            id="recall-tab-all"
            type="button"
            role="tab"
            aria-selected={!classId && !noteId}
            aria-controls="recall-panel"
            tabIndex={!classId && !noteId ? 0 : -1}
            className={cx("chip", !classId && !noteId && "is-active")}
            onClick={() => navigate({ name: "recall" })}
          >
            All
          </button>
          {visibleNotes.map((item) => (
            <button
              key={item.id}
              id={`recall-tab-n-${encodeURIComponent(item.id)}`}
              type="button"
              role="tab"
              aria-selected={noteId === item.id}
              aria-controls="recall-panel"
              tabIndex={noteId === item.id ? 0 : -1}
              className={cx("chip", noteId === item.id && "is-active")}
              onClick={() => navigate(recallNoteRoute(item.id))}
            >
              {item.name}
            </button>
          ))}
          {api.collections.map((row) => (
            <button
              key={row.id}
              id={`recall-tab-c-${encodeURIComponent(row.id)}`}
              type="button"
              role="tab"
              aria-selected={classId === row.id && !noteId}
              aria-controls="recall-panel"
              tabIndex={classId === row.id && !noteId ? 0 : -1}
              className={cx("chip", classId === row.id && !noteId && "is-active")}
              onClick={() => navigate({ name: "recall", classId: row.id })}
            >
              {row.name}
            </button>
          ))}
        </div>
      ) : null}
      <div id={hasDeckTabs ? "recall-panel" : undefined} role={hasDeckTabs ? "tabpanel" : undefined} aria-labelledby={selectedTabId}>
      <p className="lede">
        Try to answer before you flip. “Knew it” takes the card out of the set. “Not yet” keeps it.
      </p>
      <button
        type="button"
        className={flipped ? "flip-card is-flipped" : "flip-card"}
        onClick={() => setFlipped((value) => !value)}
        aria-pressed={flipped}
      >
        <p className="kicker">
          {face.title}{card.misses > 0 ? `, missed ${card.misses} ${card.misses === 1 ? "time" : "times"}` : ""}
        </p>
        {flipped ? (
          <>
            <p className="prompt">{face.answer}</p>
            {face.why ? <p className="hint">{face.why}</p> : null}
            <p className="muted">Hide the answer</p>
          </>
        ) : (
          <>
            <p className="prompt">{card.prompt}</p>
            <p className="muted">Show the answer</p>
          </>
        )}
      </button>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {flipped ? `Answer. ${face.answer}${face.why ? ` ${face.why}` : ""}` : ""}
      </p>
      <div className="step-nav">
        <button
          type="button"
          className="solid quiet"
          onClick={() => {
            setCursor({ deck: deckKey, id: recallCursorAfterKnown(ids, index) });
            setFlipped(false);
            void api.clearRecall(card.id);
          }}
        >
          Knew it
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            setCursor({ deck: deckKey, id: recallCursorAfterMiss(ids, index) });
            setFlipped(false);
            void api.bumpRecall(card.id);
          }}
        >
          Not yet
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            if (card.noteId) {
              const note = api.library.find((item) => item.id === card.noteId);
              navigate(note ? libraryNoteRoute(note.id, note.collectionId) : { name: "notes", id: card.noteId });
              return;
            }
            const module = api.byId.get(card.moduleId);
            if (module) navigate({ name: "learn", id: module.id, step: "teach" });
          }}
        >
          {card.noteId ? "Open the notes" : "Open the lesson"}
        </button>
      </div>
      </div>
    </div>
  );
}
