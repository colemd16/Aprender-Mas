"use client";

import { cn } from "@/components/ui/cn";
import { useTargetLanguage } from "@/i18n/target-context";

// Feedback text marks Spanish with *asterisks*; it's shown highlighted and tagged as Spanish.
export function Explanation({ text, className }: { text: string; className?: string }) {
  const lang = useTargetLanguage();
  return (
    <p className={cn("m-0 text-[15px] leading-relaxed whitespace-pre-line text-fg-soft", className)}>
      {text.split(/(\*[^*\n]+\*)/).map((part, i) =>
        part.length > 2 && part.startsWith("*") && part.endsWith("*") ? (
          <em key={i} lang={lang} className="text-fg not-italic">
            {part.slice(1, -1)}
          </em>
        ) : (
          part
        ),
      )}
    </p>
  );
}
