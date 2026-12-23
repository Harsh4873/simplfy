export type AuthorRing = "ioerger" | "coauthor" | "field" | "literature" | "explainer";

export const RING_ORDER: AuthorRing[] = ["ioerger", "coauthor", "field", "literature", "explainer"];

const IOERGER = /\bioerger\b/i;

const COAUTHORS = [
  "sassetti",
  "dejesus",
  "de jesus",
  "rubin",
  "sacchettini",
  "schnappinger",
  "ehrt",
  "fortune",
  "jacobs",
  "parish",
  "rhee",
  "alland",
  "philips",
  "mizrahi",
  "warner",
  "sherman",
  "mckinney",
  "nathan",
  "niederweis",
  "boshoff",
  "dick",
  "barry",
  "ambadipudi",
];

const FIELD = [
  "gagneux",
  "cole",
  "niemann",
  "walker",
  "crook",
  "comas",
  "supply",
  "cryptic",
  "iqbal",
  "farhat",
  "ramakrishnan",
  "bishai",
  "wilkinson",
  "raviglione",
  "dheda",
  "cirillo",
  "telenti",
  "young d",
  "heym",
  "cohen t",
  "murray",
  "gao q",
  "van soolingen",
  "takiff",
  "andries",
  "diacon",
];

function hay(authors: string[]): string {
  return authors.join(" ").toLowerCase();
}

export function ringFor(authors: string[], kind: "paper" | "explainer"): AuthorRing {
  const blob = hay(authors);
  if (IOERGER.test(blob)) return "ioerger";
  if (COAUTHORS.some((name) => blob.includes(name))) return "coauthor";
  if (FIELD.some((name) => blob.includes(name))) return "field";
  if (kind === "explainer") return "explainer";
  return "literature";
}
