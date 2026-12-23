import { FEATURED_IDS } from "../lesson/paths";

export const LESSON_STEPS = ["teach", "example", "practice", "say-back", "shelf", "papers"] as const;
export const FILE_LESSON_STEPS = ["teach", "example", "practice", "say-back"] as const;

export type LessonStep = (typeof LESSON_STEPS)[number];

export type SourceTab = "decks" | "classes" | "papers";

export type Route =
  | { name: "home" }
  | { name: "desk" }
  | { name: "learn"; id: string; step: LessonStep; kind?: "file" }
  | { name: "shelf"; id?: string }
  | { name: "papers"; q?: string }
  | { name: "recall"; classId?: string; noteId?: string }
  | { name: "notes"; id?: string; classId?: string };

export const STEP_META: Record<LessonStep, { n: number; label: string; hint: string }> = {
  teach: { n: 1, label: "The idea", hint: "What it means, with a figure" },
  example: { n: 2, label: "Example", hint: "One problem, step by step" },
  practice: { n: 3, label: "Practice", hint: "A few questions" },
  "say-back": { n: 4, label: "Explain it", hint: "In your own words" },
  shelf: { n: 5, label: "Full notes", hint: "Formulas and details" },
  papers: { n: 6, label: "Papers", hint: "What to read next" },
};

export function isSourcesRoute(route: Route): boolean {
  return route.name === "desk" || route.name === "notes" || route.name === "papers";
}

export function sourcesRoute(tab: SourceTab): Route {
  if (tab === "decks") return { name: "desk" };
  if (tab === "papers") return { name: "papers" };
  return { name: "notes" };
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, "").replace(/^\/+/, "");
  const parts = raw.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  const [head, id, step] = parts;
  if (head === "learn") {
    if (id === "file" && parts[2]) {
      const fileId = decodeURIComponent(parts[2] ?? "");
      const raw = parts[3] ?? "";
      const next = (FILE_LESSON_STEPS as readonly string[]).includes(raw) ? (raw as LessonStep) : "teach";
      return { name: "learn", id: fileId, step: next, kind: "file" };
    }
    if (id) {
      const next = LESSON_STEPS.includes(step as LessonStep) ? (step as LessonStep) : "teach";
      return { name: "learn", id, step: next };
    }
    return { name: "shelf" };
  }
  if (head === "shelf") return { name: "shelf", id };
  if (head === "sources") {
    const tab = id || "decks";
    if (tab === "classes" || tab === "notes") {
      if (step === "c" && parts[3]) {
        const rest = parts.slice(4).map((part) => decodeURIComponent(part)).join("/");
        return { name: "notes", classId: decodeURIComponent(parts[3] ?? ""), id: rest || undefined };
      }
      return { name: "notes" };
    }
    if (tab === "papers") {
      const q = parts.slice(2).map((part) => decodeURIComponent(part)).join("/").trim();
      return { name: "papers", q: q || undefined };
    }
    return { name: "desk" };
  }
  if (head === "papers") {
    const q = parts.slice(1).map((part) => decodeURIComponent(part)).join("/").trim();
    return { name: "papers", q: q || undefined };
  }
  if (head === "desk" || head === "decks") return { name: "desk" };
  if (head === "recall") {
    if (id === "c" && step) return { name: "recall", classId: decodeURIComponent(step) };
    if (id === "n" && step) return { name: "recall", noteId: decodeURIComponent(step) };
    return { name: "recall" };
  }
  if (head === "notes" || head === "classes") {
    if (id === "c" && step) {
      const rest = parts.slice(3).map((part) => decodeURIComponent(part)).join("/");
      return { name: "notes", classId: decodeURIComponent(step), id: rest || undefined };
    }
    return { name: "notes", id };
  }
  return { name: "home" };
}

export function toHash(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "desk":
      return "#/sources/decks";
    case "learn":
      return route.kind === "file"
        ? `#/learn/file/${encodeURIComponent(route.id)}/${route.step}`
        : `#/learn/${route.id}/${route.step}`;
    case "shelf":
      return route.id ? `#/shelf/${route.id}` : "#/shelf";
    case "papers":
      return route.q ? `#/sources/papers/${encodeURIComponent(route.q)}` : "#/sources/papers";
    case "recall":
      if (route.noteId) return `#/recall/n/${encodeURIComponent(route.noteId)}`;
      return route.classId ? `#/recall/c/${encodeURIComponent(route.classId)}` : "#/recall";
    case "notes":
      if (route.classId) {
        return route.id
          ? `#/sources/classes/c/${encodeURIComponent(route.classId)}/${encodeURIComponent(route.id)}`
          : `#/sources/classes/c/${encodeURIComponent(route.classId)}`;
      }
      return route.id ? `#/notes/${route.id}` : "#/sources/classes";
  }
}

export function isLessonStep(value: string): value is LessonStep {
  return LESSON_STEPS.includes(value as LessonStep);
}

export function isFileLessonStep(value: string): value is (typeof FILE_LESSON_STEPS)[number] {
  return (FILE_LESSON_STEPS as readonly string[]).includes(value);
}

export function resumeStepFromCanvas(
  canvases: { id: string; step?: string }[],
  continueNoteId?: string,
  continueModuleId?: string,
): string | undefined {
  const id = continueNoteId ? `note:${continueNoteId}` : continueModuleId ? `lesson:${continueModuleId}` : "";
  if (!id) return undefined;
  return canvases.find((row) => row.id === id)?.step;
}

export function libraryNoteRoute(id: string, collectionId?: string): Route {
  return collectionId ? { name: "notes", classId: collectionId, id } : { name: "notes", id };
}

export function recallNoteRoute(noteId: string): Route {
  return { name: "recall", noteId };
}

export function learnFileRoute(noteId: string, step: LessonStep = "teach"): Route {
  return { name: "learn", id: noteId, step, kind: "file" };
}

export function routeDocumentTitle(route: Route, detail?: string): string {
  const name = detail?.trim();
  let page = "Simplfy";
  switch (route.name) {
    case "home":
      page = "Home";
      break;
    case "desk":
      page = "Notes";
      break;
    case "learn":
      page = name || "Lesson";
      break;
    case "shelf":
      page = name || "All topics";
      break;
    case "papers":
      page = name ? `Papers: ${name}` : "Papers";
      break;
    case "recall":
      page = name || "Flashcards";
      break;
    case "notes":
      page = name || "Classes";
      break;
  }
  return page === "Home" ? "Simplfy: statistics and TB biology lessons" : `${page} - Simplfy`;
}

export function resumeLearnRoute(continueNoteId?: string, continueModuleId?: string, step?: string): Route {
  if (continueNoteId) {
    const next = step && isFileLessonStep(step) ? step : "teach";
    return learnFileRoute(continueNoteId, next);
  }
  if (continueModuleId) {
    const next = step && isLessonStep(step) ? step : "teach";
    return { name: "learn", id: continueModuleId, step: next };
  }
  return { name: "shelf" };
}

export function learnNavRoute(continueNoteId?: string, continueModuleId?: string, step?: string): Route {
  if (continueNoteId || continueModuleId) return resumeLearnRoute(continueNoteId, continueModuleId, step);
  return { name: "learn", id: FEATURED_IDS[0], step: "teach" };
}
