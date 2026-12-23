import { ExternalLink } from "../ui/ExternalLink";
import { furtherLinks, readingList } from "./lookup";
import type { Paper } from "./corpus";
import type { StudyModule } from "../catalog/types";

function PaperList({ title, papers }: { title: string; papers: Paper[] }) {
  if (!papers.length) return null;
  return (
    <section className="ring-block">
      <h3>{title}</h3>
      <ul className="paper-list">
        {papers.map((paper) => (
          <li key={paper.id} className="paper-card">
            <ExternalLink href={paper.url}>{paper.title}</ExternalLink>
            <p className="paper-meta">
              {paper.authors[0] === paper.venue
                ? paper.venue
                : `${paper.authors.slice(0, 6).join(", ")}${paper.authors.length > 6 ? " et al." : ""} (${paper.year}). ${paper.venue}`}
            </p>
            <p className="hit-dek">{paper.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PapersBoard({
  query,
  module,
}: {
  query: string;
  module?: StudyModule;
}) {
  const { papers, background } = readingList(query, module);
  const links = furtherLinks(query, module);

  return (
    <div className="papers-board">
      {!papers.length && !background.length ? (
        <p className="lede">
          {query.trim() ? `None of the papers here are about ${query.trim()}.` : "No papers are listed for this topic yet."} Try one of these searches.
        </p>
      ) : null}
      <PaperList title="Papers" papers={papers} />
      <PaperList title="Background reading" papers={background} />
      <section>
        <h3>Search for more</h3>
        <ul className="look-links">
          {links.map((link) => (
            <li key={link.href}>
              <ExternalLink href={link.href}>{link.label}</ExternalLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
