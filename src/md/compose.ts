import type { StudyModule } from "../catalog/types";
import { bodyAfterHeading, extractHits, headingForParagraph, hitTable, inventDek, inventTitle, tidyHeading } from "./brief";
import { figuresFromNote } from "./figures";
import { collectPlateLinks, linkifyMarkdown } from "./linkify";
import { stripNoise } from "./strip";
import { BRIEF_VERSION, type BriefBlock, type InlineSpan, type LabBrief } from "./types";

function allSpans(dek: string, blocks: BriefBlock[], modules: StudyModule[]): InlineSpan[] {
  const spans: InlineSpan[] = [...linkifyMarkdown(dek, modules)];
  for (const block of blocks) {
    if (block.kind === "heading") spans.push(...linkifyMarkdown(block.text, modules));
    if (block.kind === "paragraph") spans.push(...block.spans);
    if (block.kind === "list") spans.push(...block.items.flat());
    if (block.kind === "table") {
      for (const row of block.rows) {
        for (const cell of row) spans.push(...linkifyMarkdown(cell, modules));
      }
    }
  }
  return spans;
}

const LIST_LINE = /^\s*(?:[-*+]|\d+[.)])\s+/;

/** Headings and lists don't need blank lines around them, so split there as well. */
function splitParagraphs(text: string): string[] {
  const out: string[] = [];
  let open: "text" | "list" | null = null;
  for (const line of text.split("\n")) {
    const kind = !line.trim() ? null : /^\s{0,3}#{1,6}\s/.test(line) ? "heading" : LIST_LINE.test(line) ? "list" : "text";
    if (kind === null || kind === "heading") {
      open = null;
      if (kind === "heading") out.push(line.trim());
      continue;
    }
    if (open === kind) out[out.length - 1] += `\n${line.trim()}`;
    else if (open === "list" && kind === "text" && /^\s/.test(line)) out[out.length - 1] += ` ${line.trim()}`;
    else {
      out.push(line.trim());
      open = kind;
    }
  }
  return out;
}

export function composeBrief(raw: string, modules: StudyModule[]): LabBrief {
  const stripped = stripNoise(raw);
  const hits = extractHits(stripped);
  const title = inventTitle(stripped, hits);
  const dek = inventDek(stripped, hits);
  const figures = figuresFromNote(stripped, hits);
  const blocks: BriefBlock[] = [];

  if (hits.length) {
    const table = hitTable(hits);
    blocks.push({ kind: "heading", level: 2, text: "Results" });
    blocks.push({
      kind: "table",
      caption: "Genes and statistics found in these notes",
      columns: table.columns,
      rows: table.rows,
    });
    const hitFig = figures.find((figure) => figure.slot === "hits");
    if (hitFig) blocks.push({ kind: "figure", spec: hitFig.spec, kicker: hitFig.kicker });
  }

  const paras = splitParagraphs(stripped);
  let jointFigurePending = figures.some((figure) => figure.slot === "joint");

  for (const para of paras) {
    const marked = para.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (marked) {
      const text = tidyHeading(marked[1]);
      if (text && text !== title) blocks.push({ kind: "heading", level: /^#{1,2}\s/.test(para) ? 2 : 3, text });
      continue;
    }
    if (LIST_LINE.test(para)) {
      blocks.push({
        kind: "list",
        items: para.split("\n").map((line) => linkifyMarkdown(line.replace(LIST_LINE, "").trim(), modules)),
      });
      continue;
    }
    const heading = headingForParagraph(para);
    const body = heading && /^\*\*[^*]+\*\*/.test(para) ? bodyAfterHeading(para) : para;
    if (heading) blocks.push({ kind: "heading", level: 2, text: heading });
    if (body) blocks.push({ kind: "paragraph", spans: linkifyMarkdown(body, modules) });
    if (jointFigurePending && heading && /joint/i.test(heading)) {
      const joint = figures.find((figure) => figure.slot === "joint");
      if (joint) {
        blocks.push({ kind: "figure", spec: joint.spec, kicker: joint.kicker });
        jointFigurePending = false;
      }
    }
  }

  if (jointFigurePending) {
    const joint = figures.find((figure) => figure.slot === "joint");
    if (joint) blocks.push({ kind: "figure", spec: joint.spec, kicker: joint.kicker });
  }

  if (!blocks.some((block) => block.kind === "paragraph") && stripped) {
    blocks.push({ kind: "paragraph", spans: linkifyMarkdown(stripped, modules) });
  }

  const links = collectPlateLinks(allSpans(dek, blocks, modules));
  return { version: BRIEF_VERSION, title, dek, stripped, blocks, hits, links };
}
