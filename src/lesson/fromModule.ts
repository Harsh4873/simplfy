import type { StudyModule } from "../catalog/types";
import { FEATURED_IDS } from "./paths";
import { LESSON_OVERLAYS } from "./overlays";
import type { Lesson, LessonOverlay } from "./types";

function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.+?[.](?=\s|$)/);
  return (match ? match[0] : trimmed).trim();
}

function deriveOverlay(module: StudyModule): LessonOverlay {
  const watchFor = module.deep.slice(0, 3).map((para) => firstSentence(para));
  return {
    plain: module.story.length ? module.story : [module.dek],
    watchFor,
    sayBackPrompt: `Explain this topic to someone who hasn’t seen it: ${module.title}.`,
    sayBackModel: module.story.join(" "),
  };
}

export function lessonFromModule(module: StudyModule): Lesson {
  const authored = LESSON_OVERLAYS[module.id];
  return {
    module,
    overlay: authored ?? deriveOverlay(module),
    featured: FEATURED_IDS.includes(module.id as (typeof FEATURED_IDS)[number]),
  };
}

export function sayBackItem(module: StudyModule) {
  const lesson = lessonFromModule(module);
  return {
    id: "say-back",
    kind: "conceptual" as const,
    prompt: lesson.overlay.sayBackPrompt,
    choices: ["(say-back)"],
    answer: lesson.overlay.sayBackModel,
    why: lesson.overlay.sayBackModel,
  };
}
