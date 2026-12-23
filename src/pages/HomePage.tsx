import { FEATURED_IDS, STUDY_PATHS } from "../lesson/paths";
import type { StudyModule } from "../catalog/types";
import { resumeLearnRoute, resumeStepFromCanvas, type Route } from "../app/routes";
import type { StudioApi } from "../studio/useStudio";
import { ModuleCard } from "./ModuleCard";
import { SourceCard } from "./SourceCard";

export function HomePage({
  api,
  navigate,
}: {
  api: StudioApi;
  navigate: (route: Route) => void;
}) {
  const open = (module: StudyModule) => {
    void api.touchLesson(module, "teach");
    navigate({ name: "learn", id: module.id, step: "teach" });
  };

  const resumeRoute = resumeLearnRoute(
    api.continueNote?.id,
    api.continueModule?.id,
    resumeStepFromCanvas(api.studios, api.continueNote?.id, api.continueModule?.id),
  );
  const hasResume = Boolean(api.continueNote || api.continueModule);
  const resume = () => navigate(resumeRoute);

  const featured = FEATURED_IDS.map((id) => api.byId.get(id)).filter((row): row is StudyModule => Boolean(row));
  const pinned = api.studios.filter(
    (row) => row.pinned && (row.kind === "note" || row.kind === "class" || row.kind === "papers"),
  );
  const collectionName = (id: string | undefined) =>
    id ? api.collections.find((row) => row.id === id)?.name : undefined;

  return (
    <div className="page home-page">
      <section className="hero">
        <h1>Statistics and tuberculosis biology, one topic at a time</h1>
        <p className="lede">
          Each lesson explains one idea, works through an example, gives you a few questions, and
          points you to the papers.
        </p>
        <div className="step-nav">
          {hasResume ? (
            <button type="button" className="solid" onClick={resume}>
              Continue where you left off
            </button>
          ) : null}
          <button type="button" className={hasResume ? "ghost" : "solid"} onClick={() => navigate({ name: "shelf" })}>
            Browse all {api.modules.length} topics
          </button>
        </div>
      </section>

      {pinned.length ? (
        <section className="continue-strip" aria-labelledby="pinned-heading">
          <h2 id="pinned-heading" className="section-title">
            Pinned
          </h2>
          <ul className="desk-grid">
            {pinned.map((canvas) => (
              <SourceCard
                key={canvas.id}
                canvas={canvas}
                api={api}
                navigate={navigate}
                collectionName={collectionName(canvas.collectionId)}
              />
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="paths-heading">
        <h2 id="paths-heading" className="section-title">
          Pick a path
        </h2>
        <div className="path-grid">
          {STUDY_PATHS.map((path) => {
            const modules = path.ids.map((id) => api.byId.get(id)).filter((row): row is StudyModule => Boolean(row));
            return (
              <article key={path.id} className="path-card">
                <h3>{path.title}</h3>
                <p className="hit-dek">{path.dek}</p>
                <ol className="path-rail">
                  {modules.map((module, index) => (
                    <li key={module.id}>
                      <button type="button" className="text-btn" onClick={() => open(module)}>
                        <span className="path-n">{index + 1}.</span>
                        <span>{module.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="featured-heading">
        <h2 id="featured-heading" className="section-title">
          Good first lessons
        </h2>
        <div className="card-grid">
          {featured.map((module) => (
            <ModuleCard key={module.id} module={module} onOpen={open} />
          ))}
        </div>
      </section>

      <p className="section-dek">
        Studying something else? Add your own notes or papers under{" "}
        <button type="button" className="text-btn" onClick={() => navigate({ name: "desk" })}>
          My material
        </button>{" "}
        and turn them into flashcards.
      </p>
    </div>
  );
}
