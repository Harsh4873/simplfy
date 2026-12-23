import { VisualPlate } from "../visuals/VisualPlate";
import { composeBrief } from "../md/compose";
import { linkifyMarkdown } from "../md/linkify";
import type { InlineSpan, LabBrief } from "../md/types";
import type { StudyModule } from "../catalog/types";
import type { LibraryItem } from "../library/db";
import { catalogForItem } from "../library/hydrate";

function renderSpans(
  spans: InlineSpan[],
  modules: StudyModule[],
  onOpen: (module: StudyModule) => void,
) {
  const byId = new Map(modules.map((module) => [module.id, module]));
  return spans.map((span, index) => {
    if (span.kind === "plate") {
      const module = byId.get(span.moduleId);
      if (!module) {
        return (
          <span key={`${span.text}-${index}`} className={span.strong ? "em" : undefined}>
            {span.text}
          </span>
        );
      }
      return (
        <button
          key={`${span.moduleId}-${index}`}
          type="button"
          className="plate-link"
          onClick={() => onOpen(module)}
        >
          {span.strong ? <strong>{span.text}</strong> : span.text}
        </button>
      );
    }
    if (span.strong) {
      return <strong key={`s-${index}`}>{span.text}</strong>;
    }
    return <span key={`t-${index}`}>{span.text}</span>;
  });
}

function BriefBody({
  brief,
  modules,
  onOpen,
}: {
  brief: LabBrief;
  modules: StudyModule[];
  onOpen: (module: StudyModule) => void;
}) {
  return (
    <div className="brief">
      {brief.blocks.map((block, index) => {
        if (block.kind === "heading") {
          const Tag = block.level === 3 ? "h3" : "h2";
          return (
            <Tag key={`h-${index}`}>{renderSpans(linkifyMarkdown(block.text, modules), modules, onOpen)}</Tag>
          );
        }
        if (block.kind === "paragraph") {
          return <p key={`p-${index}`}>{renderSpans(block.spans, modules, onOpen)}</p>;
        }
        if (block.kind === "list") {
          return (
            <ul key={`l-${index}`}>
              {block.items.map((spans, row) => (
                <li key={row}>{renderSpans(spans, modules, onOpen)}</li>
              ))}
            </ul>
          );
        }
        if (block.kind === "table") {
          return (
            <div key={`t-${index}`} className="brief-table-wrap">
              {block.caption ? <p className="kicker">{block.caption}</p> : null}
              <table className="brief-table">
                <thead>
                  <tr>
                    {block.columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className={cellIndex >= 2 ? "mono" : undefined}>
                          {renderSpans(linkifyMarkdown(cell, modules), modules, onOpen)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <VisualPlate key={`f-${index}`} spec={block.spec} kicker={block.kicker} />;
      })}
    </div>
  );
}

export function FieldNoteDoc({
  item,
  modules,
  onOpen,
}: {
  item: LibraryItem;
  modules: StudyModule[];
  onOpen: (module: StudyModule) => void;
}) {
  const brief = item.brief ?? (item.text.trim() ? composeBrief(item.text, catalogForItem(item, modules)) : null);
  const catalog = catalogForItem(item, modules);
  return (
    <>
      <header className="stage-head">
        <h1>{brief?.title ?? item.name}</h1>
        {brief?.hits.length ? (
          <p className="dek">{renderSpans(linkifyMarkdown(brief.dek, catalog), catalog, onOpen)}</p>
        ) : null}
      </header>
      {brief ? (
        <BriefBody brief={brief} modules={catalog} onOpen={onOpen} />
      ) : (
        <p className="dek">There’s no text to read in this file.</p>
      )}
      {item.text ? (
        <details className="raw-dump">
          <summary>Original text</summary>
          <pre>{item.text}</pre>
        </details>
      ) : null}
    </>
  );
}
