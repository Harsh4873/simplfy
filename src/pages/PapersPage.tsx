import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { PapersBoard } from "../papers/PapersBoard";
import { libraryNoteRoute, type Route } from "../app/routes";
import { filesFromDataTransfer } from "../library/drop";
import { isPaperItem } from "../library/paperText";
import type { StudioApi } from "../studio/useStudio";
import { cx } from "../ui/cx";
import { SourceCard } from "./SourceCard";

export function PapersPage({
  api,
  q,
  navigate,
}: {
  api: StudioApi;
  q?: string;
  navigate: (route: Route) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(q ?? "");

  useEffect(() => {
    setDraft(q ?? "");
  }, [q]);

  useEffect(() => {
    if (!api.ready || !q?.trim()) return;
    void api.touchPapers(q, `Papers about ${q}`);
  }, [api.ready, api.touchPapers, q]);

  const filed = api.studios.filter((canvas) => {
    if (canvas.kind !== "note" || !canvas.noteId || canvas.collectionId) return false;
    const item = api.library.find((row) => row.id === canvas.noteId);
    return item ? isPaperItem(item) : false;
  });
  const lookups = api.studios.filter((canvas) => canvas.kind === "papers" && Boolean(canvas.papersQuery));

  const ingest = async (files: File[]) => {
    const last = await api.addFiles(files, { intent: "paper" });
    if (last) navigate(libraryNoteRoute(last.id, last.collectionId));
  };

  const onPaste = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("note") ?? "");
    const item = await api.addNote(body, undefined, "paper");
    form.reset();
    if (item) navigate(libraryNoteRoute(item.id, item.collectionId));
  };

  const onLookup = (event: FormEvent) => {
    event.preventDefault();
    const next = draft.trim();
    navigate({ name: "papers", q: next || undefined });
  };

  const lookupForm = (
    <form className="paste lookup-form" onSubmit={onLookup}>
      <label htmlFor="paper-q">Gene, drug or method</label>
      <div className="search-row">
        <input
          id="paper-q"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="rpoB, TnSeq, granuloma"
          autoComplete="off"
        />
        <button type="submit" className="solid">
          Search
        </button>
      </div>
    </form>
  );

  if (q?.trim()) {
    return (
      <div className="page">
        <header className="page-head">
          <p className="back-row">
            <button type="button" className="text-btn" onClick={() => navigate({ name: "papers" })}>
              Back to Papers
            </button>
          </p>
          <h1>Papers about {q.trim()}</h1>
        </header>
        {lookupForm}
        <PapersBoard query={q} />
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Papers</h1>
        <p className="lede">
          Add a paper to get a short lesson and flashcards from it.
        </p>
      </header>
      <form className="paste" onSubmit={(event) => void onPaste(event)}>
        <label htmlFor="paper-note">Paste the text of a paper</label>
        <textarea
          id="paper-note"
          name="note"
          rows={5}
          placeholder="Title, Abstract, Introduction…"
        />
        <button type="submit" className="solid" disabled={!api.ready}>
          Save
        </button>
      </form>
      <div
        className={cx("drop drop-large", api.busy && "is-busy")}
        onDragOver={(event: DragEvent) => event.preventDefault()}
        onDrop={(event: DragEvent) => {
          event.preventDefault();
          void filesFromDataTransfer(event.dataTransfer).then((files) => ingest(files));
        }}
      >
        <p>Or drop a PDF or text file</p>
        <p className="hint">The PDF needs selectable text. Scanned pages don’t work.</p>
        <button type="button" className="solid" onClick={() => fileRef.current?.click()} disabled={!api.ready || api.busy}>
          Choose files
        </button>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          multiple
          accept=".pdf,.md,.markdown,.txt,application/pdf,text/markdown,text/plain"
          aria-label="Choose paper files"
          disabled={!api.ready || api.busy}
          onChange={(event) => {
            void ingest([...(event.target.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
      </div>
      {filed.length ? (
        <ul className="desk-grid">
          {filed.map((canvas) => (
            <SourceCard key={canvas.id} canvas={canvas} api={api} navigate={navigate} />
          ))}
        </ul>
      ) : (
        <p className="hint">No papers yet.</p>
      )}
      <section>
        <h2 className="section-title">Find papers by topic</h2>
        <p className="lede">Search the reading lists that come with the lessons.</p>
        {lookupForm}
        {lookups.length ? (
          <ul className="desk-grid">
            {lookups.map((canvas) => (
              <SourceCard key={canvas.id} canvas={canvas} api={api} navigate={navigate} />
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
