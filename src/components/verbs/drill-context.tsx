"use client";

import { createContext, useContext, type ReactNode } from "react";
import { verbDrill } from "@/courses/verb-drills";
import { TargetLanguage } from "@/i18n/target-context";

const DrillContext = createContext<string>("es_for_en");

// Every Verbs screen sits in one: the course whose verbs it drills, and its language.
export function VerbsScope({ courseId, children }: { courseId: string; children: ReactNode }) {
  return (
    <DrillContext value={courseId}>
      <TargetLanguage language={verbDrill(courseId).to}>{children}</TargetLanguage>
    </DrillContext>
  );
}

export const useVerbDrill = () => verbDrill(useContext(DrillContext));
