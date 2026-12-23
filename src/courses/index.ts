import type { CourseId } from "@/domain/languages";
import { EN_FOR_ES } from "./en_for_es";
import { ES_FOR_EN } from "./es_for_en";
import type { CourseContent, ErrorTypeDef } from "./types";

// Every course with content, by id. Server-side: it carries the prompts and explanations.
export const COURSE_CONTENT: Partial<Record<CourseId, CourseContent>> = {
  es_for_en: ES_FOR_EN,
  en_for_es: EN_FOR_ES,
};

export function courseContent(id: string): CourseContent {
  const content = COURSE_CONTENT[id as CourseId];
  if (!content) throw new Error(`No content for course ${id}`);
  return content;
}

// An error type's name, as the learner reads it.
export function errorTypeName(courseId: string, typeId: string) {
  return courseContent(courseId).errorTypes.find((e: ErrorTypeDef) => e.id === typeId)?.name ?? typeId;
}
