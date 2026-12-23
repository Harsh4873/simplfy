# Topics

Each file in `modules/` is one topic. The app loads every `content/modules/*.json` at build time, so adding a file is enough to add a topic. The format is `StudyModule` in `src/catalog/types.ts`.

- `id`: stable, lowercase, with dashes. Used in links and flashcards.
- `title`, `dek`, `domain` (`tb` or `stats`)
- `aliases`, `tags`: words people might search for
- `story`: the main explanation
- `deepTitle`, `deep`: the detail shown under Full notes
- `visual`: the figure
- `example`: the worked example
- `check`: practice questions, with at least one about the concept and one with numbers
- `related`: ids of other topics
- `sources`: public or openly licensed material, with title, link and license

Write for someone meeting the topic for the first time. Cite WHO, NCBI Bookshelf, OpenStax or Wikipedia (CC BY-SA), and don't paste text from copyrighted books.
