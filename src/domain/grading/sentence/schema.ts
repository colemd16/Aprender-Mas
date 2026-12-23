import { z } from "zod";
import type { CourseContent } from "@/courses/types";

// The exact shape the model must answer in (enforced by structured outputs). Error
// types are limited to the course's catalog.
export function gradingOutput(course: Pick<CourseContent, "errorTypes">) {
  const errorTypeIds = course.errorTypes.map((e) => e.id) as [string, ...string[]];
  return z.object({
    corrected: z.string(),
    errors: z.array(
      z.object({
        type: z.enum(errorTypeIds),
        wrong: z.string(),
        right: z.string(),
        explanation: z.string(),
        skill_id: z.string().nullable(),
      }),
    ),
    // A remark that isn't a mistake (style, a more common alternative). Never fails an answer.
    tip: z.string().nullable(),
  });
}

export type GradingOutput = z.infer<ReturnType<typeof gradingOutput>>;
