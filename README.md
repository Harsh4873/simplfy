# Simplfy

Short lessons on statistics and tuberculosis biology, plus flashcards from your own notes and papers.

https://harsh.bet/simplfy/

## What it does

- 186 topics. Each one has the idea, a worked example, practice questions, a prompt to explain it in your own words, the full notes, and papers to read.
- Questions you miss are added to your flashcards.
- **My material** turns pasted notes, text files and PDFs with selectable text into flashcards. You can group files by class.
- Everything you add is saved in your browser. Sync is only set up for the site owner. Uploaded files themselves never leave the device; only their text is synced.

There is no AI model behind it. Lessons are written in advance and flashcards come from the headings, bold words and paragraphs in your notes.

## Run it

```bash
npm install
npm run dev
```

Checks before publishing:

```bash
npm test
npm run typecheck
npm run build
```

## Where things are

| Path | What it holds |
| --- | --- |
| `content/modules/*.json` | One file per topic, see [content/README.md](content/README.md) |
| `src/lesson/overlays.ts` | Hand-written lesson scripts for the main topics |
| `src/lesson/fromModule.ts` | Builds the lesson steps for every other topic |
| `src/papers/corpus.ts` | Papers and background reading, matched to topics |
| `src/library/` | Notes, classes and flashcards in IndexedDB |
| `src/useSimplfySync.ts` | Owner sync through Firestore |

`firestore.rules` is shared by several apps in the same Firebase project. Deploying it replaces the rules for all of them, so keep it identical across those repositories.

## Deploy

A push to `main` runs the tests, type check and build, then publishes to GitHub Pages.
