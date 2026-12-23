import { useRef, type DragEvent, type FormEvent } from "react";
import type { Route } from "../app/routes";
import { libraryNoteRoute } from "../app/routes";
import { filesFromDataTransfer } from "../library/drop";
import { isPaperItem } from "../library/paperText";
import type { StudioApi } from "../studio/useStudio";
import { cx } from "../ui/cx";
import { SourceCard } from "./SourceCard";

export function DeskPage({
  api,
  navigate,
}: {
  api: StudioApi;
  navigate: (route: Route) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const dumps = api.studios.filter((canvas) => {
    if (canvas.kind !== "note" || !canvas.noteId || canvas.collectionId) return false;
    const item = api.library.find((row) => row.id === canvas.noteId);
    return item ? !isPaperItem(item) : true;
  });

  const ingest = async (files: File[]) => {
    const last = await api.addFiles(files, { intent: "deck" });
    if (last) navigate(libraryNoteRoute(last.id, last.collectionId));
  };

  const onPaste = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = String(new FormData(form).get("note") ?? "");
    const item = await api.addNote(body, undefined, "deck");
    form.reset();
    if (item) navigate(libraryNoteRoute(item.id, item.collectionId));
  };

  return (
    <div className="page">
      <header className="page-head">
        <h1>Notes</h1>
        <p className="lede">
          Paste your notes or add a text file. Headings and bold words become flashcards.
        </p>
      </header>
      <form className="paste" onSubmit={(event) => void onPaste(event)}>
        <label htmlFor="note">Your notes</label>
        <textarea id="note" name="note" rows={5} placeholder="Paste your notes here" />
        <button type="submit" className="solid" disabled={!api.ready}>
          Save
        </button>
      </form>
      <div
        className={cx("drop", api.busy && "is-busy")}
        onDragOver={(event: DragEvent) => event.preventDefault()}
        onDrop={(event: DragEvent) => {
          event.preventDefault();
          void filesFromDataTransfer(event.dataTransfer).then((files) => ingest(files));
        }}
      >
        <p>Or add text files</p>
        <p className="hint">Each file gets its own set of flashcards.</p>
        <button type="button" className="ghost" onClick={() => fileRef.current?.click()} disabled={!api.ready || api.busy}>
          Choose files
        </button>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          multiple
          accept=".md,.markdown,.txt,.tex,text/markdown,text/plain"
          aria-label="Choose files"
          disabled={!api.ready || api.busy}
          onChange={(event) => {
            void ingest([...(event.target.files ?? [])]);
            event.currentTarget.value = "";
          }}
        />
      </div>
      {dumps.length === 0 ? (
        <p className="hint">No notes yet.</p>
      ) : (
        <ul className="desk-grid">
          {dumps.map((canvas) => (
            <SourceCard key={canvas.id} canvas={canvas} api={api} navigate={navigate} />
          ))}
        </ul>
      )}
    </div>
  );
}
