"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { LanguageCode } from "@/domain/languages";
import { TARGET_VOICE } from "./target";

const TargetContext = createContext<LanguageCode>("es");

// The language being practiced, for everything inside a practice screen.
export function TargetLanguage({ language, children }: { language: LanguageCode; children: ReactNode }) {
  return <TargetContext value={language}>{children}</TargetContext>;
}

export const useTargetLanguage = () => useContext(TargetContext);
export const useTargetVoice = () => TARGET_VOICE[useContext(TargetContext)];
