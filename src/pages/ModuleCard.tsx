import type { StudyModule } from "../catalog/types";
import { cx } from "../ui/cx";

export function ModuleCard({
  module,
  onOpen,
}: {
  module: StudyModule;
  onOpen: (module: StudyModule) => void;
}) {
  return (
    <button type="button" className="module-card" onClick={() => onOpen(module)}>
      <span className={cx("domain", module.domain)}>{module.domain === "tb" ? "TB" : "Statistics"}</span>
      <span className="hit-title">{module.title}</span>
      <span className="hit-meta">{module.dek}</span>
    </button>
  );
}
